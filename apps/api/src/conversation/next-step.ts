import type { ToolCall } from '../agent/chat-model.js';
import { isClosed, type ConversationState } from './state.js';

export type Step =
  | { type: 'run_tool'; call: ToolCall }
  | { type: 'check_price' }
  | { type: 'request_approval' }
  | { type: 'book_visit' }
  | { type: 'ask_model' }
  | { type: 'give_up' };

const MAX_MODEL_TURNS = 7;
const MAX_REJECTED_REPLIES = 2;

/**
 * Decides what happens next from recorded facts alone. The model chooses tools
 * and words; the way from a proposal to a booking is fixed here.
 * Null means it is someone else's turn: the customer's, or staff's.
 */
export function nextStep(state: ConversationState): Step | null {
  if (isClosed(state)) return null;

  // Before the other tools the model asked for, because one of them may explain the price.
  if (state.proposal && !state.proposal.price) return { type: 'check_price' };

  const [call] = state.pendingCalls;
  if (call) return { type: 'run_tool', call };

  if (state.proposal && !state.proposal.slot) return { type: 'request_approval' };
  if (state.approved) return { type: 'book_visit' };

  if (!state.owesAnswer) return null;
  if (state.modelTurns >= MAX_MODEL_TURNS || state.rejectedReplies >= MAX_REJECTED_REPLIES) {
    return { type: 'give_up' };
  }
  return { type: 'ask_model' };
}
