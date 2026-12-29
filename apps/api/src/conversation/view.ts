import type {
  AgentStep,
  ConversationView,
  Phase,
  StepStatus,
  TimelineEntry,
} from '@nordwarm/contracts';
import { findDevice, type DeviceReading } from '../heating/devices.js';
import { getArticle } from '../heating/manual.js';
import type { StoredConversation } from './conversation.repository.js';
import type { JournalEvent } from './journal.js';
import { nextStep } from './next-step.js';
import { isAwaitingApproval, replay, type ConversationState } from './state.js';
import { toTrace } from './trace.js';

export function toView(conversation: StoredConversation): ConversationView {
  const { id, language, deviceId, journal, serverStopped } = conversation;
  const device = findDevice(deviceId)!;
  const state = replay(journal);
  const isWorking = nextStep(state) !== null;
  const { errorCode, pressureBar, boughtIn, warrantyValid } = device;

  return {
    id,
    language,
    phase: phaseOf(state, isWorking),
    serverStopped,
    needsAdvance: isWorking || serverStopped,
    device: { errorCode, pressureBar, boughtIn, warrantyValid },
    steps: stepsOf(state, isWorking),
    proposal: proposalOf(state),
    timeline: journal.flatMap((event) => toEntry(event, state, device) ?? []),
    trace: toTrace(journal),
  };
}

function phaseOf(state: ConversationState, isWorking: boolean): Phase {
  if (state.emergency) return 'emergency';
  if (state.booked) return 'booked';
  if (state.approved === false) return 'refused';
  if (isWorking) return 'working';
  if (isAwaitingApproval(state)) return 'awaiting_approval';
  return state.handedOver ? 'handed_over' : 'idle';
}

function stepsOf(state: ConversationState, isWorking: boolean): Record<AgentStep, StepStatus> {
  const { proposal, approved } = state;
  const status = (isDone: boolean, isNext: boolean): StepStatus =>
    isDone ? 'done' : isNext && isWorking ? 'active' : 'pending';

  return {
    device: status(state.deviceRead, true),
    manual: status(state.articles !== null, state.deviceRead),
    price: status(Boolean(proposal?.price), proposal !== null),
    approval:
      approved === false
        ? 'refused'
        : isAwaitingApproval(state)
          ? 'waiting'
          : status(approved === true, Boolean(proposal?.price)),
    booking: status(state.booked, approved === true),
  };
}

function proposalOf({ proposal }: ConversationState): ConversationView['proposal'] {
  if (!proposal?.price || !proposal.slot) return null;
  return { article: proposal.article, ...proposal.price, slot: proposal.slot };
}

function toEntry(
  event: JournalEvent,
  { proposal }: ConversationState,
  device: DeviceReading,
): TimelineEntry | null {
  switch (event.type) {
    case 'customer_spoke':
      return { type: 'customer_said', text: event.text };
    case 'agent_replied':
      return { type: 'agent_said', text: event.text };
    case 'device_read': {
      const { errorCode, warrantyValid } = device;
      return { type: 'device_read', errorCode, warrantyValid };
    }
    case 'manual_searched': {
      const article = event.articles[0] ?? null;
      const needsTechnician = article !== null && getArticle(article).needsTechnician;
      return { type: 'manual_checked', article, needsTechnician };
    }
    case 'price_checked':
      return { type: 'price_checked', covered: event.covered, priceEur: event.priceEur };
    case 'approval_requested':
      return { type: 'approval_requested', slot: event.slot };
    case 'price_explained':
      return { type: 'price_explained', ...proposal!.price! };
    case 'approval_decided':
      return { type: event.approved ? 'approved' : 'refused' };
    case 'visit_booked':
      return { type: 'booked', slot: proposal!.slot!, priceEur: proposal!.price!.priceEur };
    case 'handed_over':
      return { type: 'handed_over' };
    case 'emergency_raised':
      return { type: 'emergency' };
    case 'resumed':
      return { type: 'resumed' };
    case 'model_called_tools':
    case 'reply_rejected':
    case 'tool_rejected':
    case 'visit_proposed':
      return null;
  }
}
