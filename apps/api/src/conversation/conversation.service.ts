import { Injectable } from '@nestjs/common';
import type { ConversationView, Language } from '@nordwarm/contracts';
import { ModelBudget } from '../agent/model-budget.js';
import { findDevice } from '../heating/devices.js';
import { mentionsGasSmell } from '../heating/gas-alarm.js';
import { TurnTracer } from '../tracing/turn-tracer.js';
import {
  ConversationRepository,
  JournalConflict,
  type StoredConversation,
} from './conversation.repository.js';
import {
  ConversationNotFound,
  DailyLimitReached,
  NotPossibleNow,
  UnknownDevice,
  VisitorLimitReached,
} from './errors.js';
import type { JournalEvent } from './journal.js';
import { nextStep } from './next-step.js';
import { isAwaitingApproval, isClosed, replay } from './state.js';
import { StepRunner } from './step-runner.js';
import { toView } from './view.js';
import { VisitorLimit, type VisitorClaim } from './visitor-limit.js';

const MAX_CUSTOMER_MESSAGES = 10;
const KEEP_DAYS = 7;

@Injectable()
export class ConversationService {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly steps: StepRunner,
    private readonly budget: ModelBudget,
    private readonly visitors: VisitorLimit,
    private readonly tracer: TurnTracer,
  ) {}

  async start(
    input: { language: Language; message: string; device: string },
    visitor: VisitorClaim,
  ): Promise<ConversationView> {
    if (!findDevice(input.device)) throw new UnknownDevice();
    const events = hear(input.message);
    // A gas alarm needs no model, so no limit may stand in its way.
    if (!replay(events).emergency) {
      if (await this.budget.isUsedUp()) throw new DailyLimitReached();
      if (!(await this.visitors.admit(visitor))) throw new VisitorLimitReached();
    }

    await this.conversations.deleteOlderThan(KEEP_DAYS);
    const id = crypto.randomUUID();
    await this.conversations.create(
      { id, language: input.language, deviceId: input.device },
      events,
    );
    return this.viewAfter(id, events.length);
  }

  async get(id: string): Promise<ConversationView> {
    return toView(await this.load(id));
  }

  async say(id: string, message: string): Promise<ConversationView> {
    if (mentionsGasSmell(message)) return this.raiseAlarm(id, message);

    const { journal } = await this.load(id);
    const state = replay(journal);
    if (isClosed(state) || nextStep(state)) throw new NotPossibleNow();
    if (state.customerMessages >= MAX_CUSTOMER_MESSAGES) throw new NotPossibleNow();
    return this.append(id, journal, hear(message));
  }

  async decide(id: string, approved: boolean): Promise<ConversationView> {
    const { journal } = await this.load(id);
    if (!isAwaitingApproval(replay(journal))) throw new NotPossibleNow();
    return this.append(id, journal, [{ type: 'approval_decided', approved }]);
  }

  /** Plays a server crash. See `ConversationRepository.stopWorker`. */
  async crash(id: string): Promise<ConversationView> {
    const { journal } = await this.load(id);
    if (isClosed(replay(journal))) throw new NotPossibleNow();
    await this.conversations.stopWorker(id);
    return this.get(id);
  }

  /**
   * Does at most one step. Everything it needs comes from the journal, so it
   * makes no difference whether the previous step ran in this process.
   */
  async advance(id: string): Promise<ConversationView> {
    const worker = crypto.randomUUID();
    const startedAt = performance.now();
    const claim = await this.conversations.claim(id, worker, this.leaseSeconds);
    if (!claim) return this.get(id);

    try {
      const conversation = await this.load(id);
      const events: JournalEvent[] = claim.tookOver
        ? [{ type: 'resumed' }]
        : await this.runNextStep(conversation);
      const durationMs = Math.round(performance.now() - startedAt);
      await this.conversations.commit(
        id,
        worker,
        conversation.journal.length,
        events.map((event) => ({ ...event, durationMs })),
      );
      if (events.length > 0) {
        return await this.viewAfter(id, conversation.journal.length + events.length);
      }
    } catch (error) {
      await this.conversations.release(id, worker);
      if (!(error instanceof JournalConflict)) throw error;
    }
    return this.get(id);
  }

  /** Longer than any step, so a worker that is still alive never loses its lease. */
  private get leaseSeconds(): number {
    return this.steps.longestStepMs / 1000 + 5;
  }

  private async runNextStep(conversation: StoredConversation): Promise<JournalEvent[]> {
    const { journal, language, deviceId } = conversation;
    const state = replay(journal);
    const step = nextStep(state);
    if (!step) return [];
    return this.steps.run(step, { state, journal, language, device: findDevice(deviceId)! });
  }

  /**
   * An alarm never has to wait for its turn. It may interrupt a running step, which then
   * loses its result, and if that step is saved first, the alarm goes in right behind it.
   */
  private async raiseAlarm(id: string, message: string): Promise<ConversationView> {
    const { journal } = await this.load(id);
    if (replay(journal).emergency) return this.get(id);
    const events = hear(message);
    try {
      await this.conversations.append(id, journal.length, events);
    } catch (error) {
      if (error instanceof JournalConflict) return this.raiseAlarm(id, message);
      throw error;
    }
    return this.viewAfter(id, journal.length + events.length);
  }

  private async append(
    id: string,
    journal: JournalEvent[],
    events: JournalEvent[],
  ): Promise<ConversationView> {
    try {
      await this.conversations.append(id, journal.length, events);
    } catch (error) {
      throw error instanceof JournalConflict ? new NotPossibleNow() : error;
    }
    return this.viewAfter(id, journal.length + events.length);
  }

  /**
   * What to show after a write that made the journal `length` long. If that write ended the
   * agent's turn, the turn is traced. Each write is saved once, so each turn is sent once.
   */
  private async viewAfter(id: string, length: number): Promise<ConversationView> {
    const conversation = await this.load(id);
    const journal = conversation.journal.slice(0, length);
    if (!nextStep(replay(journal))) await this.tracer.trace({ ...conversation, journal });
    return toView(conversation);
  }

  private async load(id: string): Promise<StoredConversation> {
    const conversation = await this.conversations.find(id);
    if (!conversation) throw new ConversationNotFound();
    return conversation;
  }
}

function hear(message: string): JournalEvent[] {
  const spoken: JournalEvent = { type: 'customer_spoke', text: message };
  return mentionsGasSmell(message) ? [spoken, { type: 'emergency_raised' }] : [spoken];
}
