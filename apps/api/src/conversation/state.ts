import type { ArticleId, Slot } from '@nordwarm/contracts';
import type { ToolCall } from '../agent/chat-model.js';
import type { DeviceReading } from '../heating/devices.js';
import type { Price } from '../heating/price-rules.js';
import type { JournalEvent } from './journal.js';

export interface ConversationState {
  customerMessages: number;
  /** What the device reported. Null until it was read. */
  reading: DeviceReading | null;
  /** Null until the manual was searched. */
  articles: ArticleId[] | null;
  pendingCalls: ToolCall[];
  /** The model still owes the customer an answer. */
  owesAnswer: boolean;
  modelTurns: number;
  rejectedReplies: number;
  proposal: { article: ArticleId; price?: Price; slot?: Slot } | null;
  approved: boolean | null;
  booked: boolean;
  handedOver: boolean;
  emergency: boolean;
}

const initial: ConversationState = {
  customerMessages: 0,
  reading: null,
  articles: null,
  pendingCalls: [],
  owesAnswer: false,
  modelTurns: 0,
  rejectedReplies: 0,
  proposal: null,
  approved: null,
  booked: false,
  handedOver: false,
  emergency: false,
};

export function replay(journal: JournalEvent[]): ConversationState {
  return journal.reduce(apply, initial);
}

/** Nothing can happen any more, whatever the customer or the model wants. */
export function isClosed(state: ConversationState): boolean {
  return (
    state.emergency ||
    state.booked ||
    state.approved === false ||
    (state.handedOver && !state.proposal)
  );
}

export function isAwaitingApproval(state: ConversationState): boolean {
  return Boolean(state.proposal?.slot) && state.approved === null && !state.emergency;
}

function apply(state: ConversationState, event: JournalEvent): ConversationState {
  switch (event.type) {
    case 'customer_spoke':
      return {
        ...state,
        customerMessages: state.customerMessages + 1,
        owesAnswer: true,
        modelTurns: 0,
        rejectedReplies: 0,
      };
    case 'model_called_tools':
      return { ...state, pendingCalls: event.calls, modelTurns: state.modelTurns + 1 };
    case 'agent_replied':
      return { ...state, owesAnswer: false };
    case 'reply_rejected':
      return {
        ...state,
        modelTurns: state.modelTurns + 1,
        rejectedReplies: state.rejectedReplies + 1,
      };
    case 'tool_rejected':
      return finishCall(state, event.callId);
    case 'device_read':
      return { ...finishCall(state, event.callId), reading: event.reading };
    case 'manual_searched':
      return { ...finishCall(state, event.callId), articles: event.articles };
    case 'visit_proposed':
      return {
        ...finishCall(state, event.callId),
        owesAnswer: false,
        proposal: { article: event.article },
      };
    case 'price_checked': {
      const price = { covered: event.covered, priceEur: event.priceEur };
      return { ...state, proposal: state.proposal && { ...state.proposal, price } };
    }
    case 'approval_requested':
      return { ...state, proposal: state.proposal && { ...state.proposal, slot: event.slot } };
    case 'price_explained':
      return { ...finishCall(state, event.callId), owesAnswer: false };
    case 'handed_over':
      return { ...finishCall(state, event.callId), owesAnswer: false, handedOver: true };
    case 'approval_decided':
      return { ...state, approved: event.approved };
    case 'visit_booked':
      return { ...state, booked: true };
    case 'emergency_raised':
      return { ...state, emergency: true };
    case 'resumed':
      return state;
  }
}

function finishCall(state: ConversationState, callId: string | undefined): ConversationState {
  return { ...state, pendingCalls: state.pendingCalls.filter((call) => call.id !== callId) };
}
