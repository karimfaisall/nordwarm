import { ChatModel, type ChatMessage, type ModelTurn } from './chat-model.js';

/**
 * Stands in for a real model in tests and when no API key is set. It follows
 * the happy path: read the device, search the manual, propose a visit.
 */
export class ScriptedModel extends ChatModel {
  readonly timeoutMs = 5_000;

  constructor(private readonly delayMs = 0) {
    super();
  }

  async complete(messages: ChatMessage[]): Promise<ModelTurn> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    const lastQuestion = messages.findLastIndex((message) => message.role === 'user');
    const called = messages.flatMap((message) =>
      message.role === 'assistant' ? message.toolCalls.map((call) => call.name) : [],
    );

    if (!called.includes('read_device')) return this.call('read_device');
    if (!called.includes('search_manual')) {
      const reading = messages.findLast((message) => message.role === 'tool')!.content;
      return this.call('search_manual', { query: /K\d\d/.exec(reading)?.[0] ?? 'schedule' });
    }
    if (!called.includes('propose_visit')) return this.call('propose_visit');
    if (messages.length - 1 === lastQuestion) return this.call('explain_price');
    return { text: 'Is there anything else?', toolCalls: [], usage: noUsage };
  }

  private call(name: string, args: Record<string, unknown> = {}): ModelTurn {
    return {
      text: '',
      toolCalls: [{ id: crypto.randomUUID(), name, arguments: args }],
      usage: noUsage,
    };
  }
}

const noUsage = { inputTokens: 0, outputTokens: 0 };
