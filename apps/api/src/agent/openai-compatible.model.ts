import { z } from 'zod';
import {
  ChatModel,
  ModelUnavailable,
  type ChatMessage,
  type ModelTurn,
  type ToolDefinition,
} from './chat-model.js';

const completionSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullish(),
          tool_calls: z
            .array(
              z.object({
                id: z.string(),
                function: z.object({ name: z.string(), arguments: z.string() }),
              }),
            )
            .nullish(),
        }),
      }),
    )
    .min(1),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

export interface ModelEndpoint {
  baseUrl: string;
  apiKey: string;
  model: string;
  /** How long one attempt may take. */
  timeoutMs: number;
}

const ATTEMPTS = 3;

/** Cloudflare Workers AI, llama.cpp and most hosted models speak this format. */
export class OpenAiCompatibleModel extends ChatModel {
  constructor(private readonly endpoint: ModelEndpoint) {
    super();
  }

  get name(): string {
    return this.endpoint.model;
  }

  get timeoutMs(): number {
    return this.endpoint.timeoutMs * ATTEMPTS;
  }

  async complete(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ModelTurn> {
    const completion = completionSchema.safeParse(
      await this.request({
        model: this.endpoint.model,
        messages: messages.map(toWireMessage),
        tools: tools.map((tool) => ({ type: 'function', function: tool })),
        temperature: 0,
        max_tokens: 400,
        chat_template_kwargs: { enable_thinking: false },
      }),
    );
    if (!completion.success) throw new ModelUnavailable('unexpected response format');

    const { message } = completion.data.choices[0]!;
    return {
      text: message.content?.trim() ?? '',
      toolCalls: (message.tool_calls ?? []).map((call) => ({
        id: call.id,
        name: call.function.name,
        arguments: parseArguments(call.function.arguments),
      })),
      usage: {
        inputTokens: completion.data.usage.prompt_tokens,
        outputTokens: completion.data.usage.completion_tokens,
      },
    };
  }

  /**
   * Hosted models sometimes leave a request hanging while the next one is answered
   * at once, so a few short attempts beat one long wait.
   */
  private async request(body: object, attempt = 1): Promise<unknown> {
    const { baseUrl, apiKey, timeoutMs } = this.endpoint;
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify(body),
      });
      if (response.ok) return await response.json();
      if (response.status < 500) throw new ModelUnavailable(`HTTP ${response.status}`);
    } catch (error) {
      if (error instanceof ModelUnavailable) throw error;
    }
    if (attempt === ATTEMPTS) throw new ModelUnavailable(`no answer in ${ATTEMPTS} attempts`);
    return this.request(body, attempt + 1);
  }
}

export function toWireMessage(message: ChatMessage) {
  switch (message.role) {
    case 'assistant':
      return {
        role: 'assistant',
        content: message.content,
        ...(message.toolCalls.length > 0 && {
          tool_calls: message.toolCalls.map((call) => ({
            id: call.id,
            type: 'function',
            function: { name: call.name, arguments: JSON.stringify(call.arguments) },
          })),
        }),
      };
    case 'tool':
      return { role: 'tool', tool_call_id: message.toolCallId, content: message.content };
    default:
      return message;
  }
}

/** Models sometimes write broken JSON. The tool then reports the missing input. */
function parseArguments(json: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(json || '{}');
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
