import { z } from 'zod';

export const languageSchema = z.enum(['en', 'de']);
export type Language = z.infer<typeof languageSchema>;

const messageText = z.string().trim().min(1).max(500);

export const startConversationSchema = z.object({
  language: languageSchema,
  message: messageText,
  /** Which sample heating the customer owns. The website always uses the default. */
  device: z.string().default('k21'),
});
export type StartConversation = z.input<typeof startConversationSchema>;

export const customerMessageSchema = z.object({ message: messageText });
export type CustomerMessage = z.infer<typeof customerMessageSchema>;

export const staffDecisionSchema = z.object({ approved: z.boolean() });
export type StaffDecision = z.infer<typeof staffDecisionSchema>;

export type ArticleId =
  | 'low_pressure'
  | 'pump_blocked'
  | 'sensor_lost'
  | 'flue_gas'
  | 'fan_worn'
  | 'limescale'
  | 'cold_radiator'
  | 'schedule';

/** An appointment on `date` (YYYY-MM-DD), between two full hours. */
export interface Slot {
  date: string;
  fromHour: number;
  toHour: number;
}

export interface DeviceSummary {
  errorCode: string | null;
  pressureBar: number;
  boughtIn: number;
  warrantyValid: boolean;
}

/**
 * Everything a visitor may see, in order. Entries carry facts, not sentences:
 * the website words them in the visitor's language. Only `customer_said` and
 * `agent_said` hold free text.
 */
export type TimelineEntry =
  | { type: 'customer_said'; text: string }
  | { type: 'agent_said'; text: string }
  | { type: 'device_read'; errorCode: string | null; warrantyValid: boolean }
  | { type: 'manual_checked'; article: ArticleId | null; needsTechnician: boolean }
  | { type: 'price_checked'; covered: boolean; priceEur: number }
  | { type: 'approval_requested'; slot: Slot }
  | { type: 'price_explained'; covered: boolean; priceEur: number }
  | { type: 'approved' }
  | { type: 'refused' }
  | { type: 'booked'; slot: Slot; priceEur: number }
  | { type: 'handed_over' }
  | { type: 'emergency' }
  | { type: 'resumed' };

/** One finished step of the agent, with names as they are in the code. */
export type TraceStep = { durationMs: number } & (
  | {
      type: 'model';
      result: 'picked_tools' | 'answered' | 'reply_blocked';
      tools: string[];
      costUsd: number;
    }
  | { type: 'tool'; name: string; refused: boolean }
  | { type: 'rule'; name: 'check_price' | 'request_approval' | 'book_visit' | 'give_up' }
  | { type: 'restart' }
);

export type Phase =
  'working' | 'idle' | 'awaiting_approval' | 'booked' | 'refused' | 'handed_over' | 'emergency';

export const agentSteps = ['device', 'manual', 'price', 'approval', 'booking'] as const;
export type AgentStep = (typeof agentSteps)[number];
export type StepStatus = 'pending' | 'active' | 'waiting' | 'done' | 'refused';

export interface VisitProposal {
  article: ArticleId;
  covered: boolean;
  priceEur: number;
  slot: Slot;
}

export interface ConversationView {
  id: string;
  language: Language;
  phase: Phase;
  /** The server working on this conversation died and nobody has taken over yet. */
  serverStopped: boolean;
  /** True while calling `advance` would get something done. */
  needsAdvance: boolean;
  device: DeviceSummary;
  steps: Record<AgentStep, StepStatus>;
  proposal: VisitProposal | null;
  timeline: TimelineEntry[];
  trace: TraceStep[];
}

export type ErrorCode =
  | 'invalid_request'
  | 'not_found'
  | 'not_possible_now'
  | 'daily_limit_reached'
  | 'visitor_limit_reached'
  | 'model_unavailable';

export interface ApiError {
  code: ErrorCode;
  message: string;
}
