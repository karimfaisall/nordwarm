import type { StoredConversation } from '../conversation/conversation.repository.js';

/** Where finished turns of the agent are reported to. */
export abstract class TurnTracer {
  /** Takes a conversation whose last turn just ended. Never fails: a demo without traces still works. */
  abstract trace(conversation: StoredConversation): Promise<void>;
}

export class NoTracer extends TurnTracer {
  async trace(): Promise<void> {}
}
