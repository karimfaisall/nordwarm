import type { ArticleId, Slot } from '@nordwarm/contracts';
import type { TokenUsage, ToolCall } from '../agent/chat-model.js';
import type { ReplyProblem } from '../agent/reply-guard.js';
import type { DeviceReading } from '../heating/devices.js';

/**
 * Everything that ever happened in a conversation. Events are only appended,
 * and all other state is derived from them (see `state.ts`), so a new process
 * can continue exactly where a dead one stopped.
 */
export type JournalEvent = Measured &
  (
    | { type: 'customer_spoke'; text: string }
    | ({ type: 'model_called_tools'; calls: ToolCall[] } & ModelCall)
    | ({ type: 'agent_replied'; text: string } & ModelCall)
    | ({ type: 'reply_rejected'; text?: string; problem: ReplyProblem } & ModelCall)
    | { type: 'tool_rejected'; callId: string; reason: string }
    | { type: 'device_read'; callId: string; reading: DeviceReading }
    | { type: 'manual_searched'; callId: string; articles: ArticleId[] }
    | { type: 'visit_proposed'; callId: string; article: ArticleId }
    | { type: 'price_checked'; covered: boolean; priceEur: number }
    | { type: 'approval_requested'; slot: Slot }
    | { type: 'price_explained'; callId: string; covered: boolean; priceEur: number }
    | { type: 'approval_decided'; approved: boolean }
    | { type: 'visit_booked' }
    | { type: 'handed_over'; callId?: string }
    | { type: 'emergency_raised' }
    | { type: 'resumed' }
  );

/** An event as it was read back from the database. */
export type RecordedEvent = JournalEvent & { recordedAt: string };

/** Missing on conversations from before these were recorded. */
interface ModelCall {
  model?: string;
  usage?: TokenUsage;
  costUsd?: number;
}

interface Measured {
  /** How long the step took that recorded this. Missing on events from outside. */
  durationMs?: number;
}
