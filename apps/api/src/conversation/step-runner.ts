import { Injectable } from '@nestjs/common';
import type { Language } from '@nordwarm/contracts';
import { ChatModel, type ToolCall } from '../agent/chat-model.js';
import { ModelBudget } from '../agent/model-budget.js';
import { systemPrompt } from '../agent/prompt.js';
import { checkReply } from '../agent/reply-guard.js';
import { tools, type ToolName } from '../agent/tools.js';
import { nextSlot } from '../heating/appointments.js';
import type { DeviceReading } from '../heating/devices.js';
import { findArticleByErrorCode, getArticle, searchManual } from '../heating/manual.js';
import { priceVisit } from '../heating/price-rules.js';
import type { JournalEvent } from './journal.js';
import type { Step } from './next-step.js';
import type { ConversationState } from './state.js';
import { toTranscript } from './transcript.js';

export interface StepContext {
  state: ConversationState;
  journal: JournalEvent[];
  language: Language;
  device: DeviceReading;
}

const FLUE_GAS_FAULT = 'K47';

/** Carries out one step and returns what to record. It never writes anything itself. */
@Injectable()
export class StepRunner {
  constructor(
    private readonly model: ChatModel,
    private readonly budget: ModelBudget,
  ) {}

  /** Only model calls take noticeable time. */
  get longestStepMs(): number {
    return this.model.timeoutMs;
  }

  async run(step: Step, context: StepContext): Promise<JournalEvent[]> {
    const { state } = context;
    switch (step.type) {
      case 'ask_model':
        return this.askModel(context);
      case 'run_tool':
        return runTool(step.call, context);
      case 'check_price': {
        const price = priceVisit(state.reading!, getArticle(state.proposal!.article));
        return [{ type: 'price_checked', ...price }];
      }
      case 'request_approval':
        return [{ type: 'approval_requested', slot: nextSlot(new Date()) }];
      case 'book_visit':
        return [{ type: 'visit_booked' }];
      case 'give_up':
        return [{ type: 'handed_over' }];
    }
  }

  private async askModel({ journal, language }: StepContext): Promise<JournalEvent[]> {
    // A colleague takes over, so a visit that waits for approval is not lost.
    if (await this.budget.isUsedUp()) return [{ type: 'handed_over' }];

    const turn = await this.model.complete(toTranscript(journal, language), [...tools]);
    const costUsd = await this.budget.charge(turn.usage);
    const call = { model: this.model.name, usage: turn.usage, costUsd };

    if (turn.toolCalls.length > 0) {
      return [{ type: 'model_called_tools', calls: turn.toolCalls, ...call }];
    }

    const problem = checkReply(turn.text, language, systemPrompt(language));
    if (problem) return [{ type: 'reply_rejected', text: turn.text, problem, ...call }];
    return [{ type: 'agent_replied', text: turn.text, ...call }];
  }
}

function runTool(call: ToolCall, { state, device }: StepContext): JournalEvent[] {
  const callId = call.id;
  const reject = (reason: string): JournalEvent[] => [{ type: 'tool_rejected', callId, reason }];

  switch (call.name as ToolName) {
    case 'read_device': {
      const read: JournalEvent = { type: 'device_read', callId, reading: device };
      return device.errorCode === FLUE_GAS_FAULT ? [read, { type: 'emergency_raised' }] : [read];
    }

    case 'search_manual': {
      const { query } = call.arguments;
      if (typeof query !== 'string') return reject('query is missing.');
      const articles = searchManual(query).map((article) => article.id);
      return [{ type: 'manual_searched', callId, articles }];
    }

    case 'propose_visit': {
      if (state.proposal) return reject('a visit is already proposed.');
      if (!state.reading) return reject('call read_device first.');
      const article = findArticleByErrorCode(state.reading.errorCode)?.id ?? state.articles?.[0];
      if (!state.articles || !article) return reject('find the problem with search_manual first.');
      return [{ type: 'visit_proposed', callId, article }];
    }

    case 'explain_price':
      if (!state.proposal?.price) {
        return reject('no visit is proposed yet. Find the problem first.');
      }
      return [{ type: 'price_explained', callId, ...state.proposal.price }];

    case 'hand_over':
      return [{ type: 'handed_over', callId }];

    default:
      return reject(`there is no tool called ${call.name}.`);
  }
}
