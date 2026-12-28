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
  timeoutMs: number;
}

/** Cloudflare Workers AI, llama.cpp and most hosted models speak this format. */
export class OpenAiCompatibleModel extends ChatModel {
  constructor(private readonly endpoint: ModelEndpoint) {
    super();
  }

  get timeoutMs(): number {
    return this.endpoint.timeoutMs;
  }

  async complete(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ModelTurn> {
    const { baseUrl, apiKey, model } = this.endpoint;
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(this.timeoutMs),
      body: JSON.stringify({
        model,
        messages: messages.map(toWireMessage),
        tools: tools.map((tool) => ({ type: 'function', function: tool })),
        temperature: 0,
        max_tokens: 400,
        chat_template_kwargs: { enable_thinking: false },
      }),
    }).catch((error: Error) => {
      throw new ModelUnavailable(error.message);
    });
    if (!response.ok) throw new ModelUnavailable(`HTTP ${response.status}`);

    const completion = completionSchema.safeParse(await response.json().catch(() => null));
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
}

function toWireMessage(message: ChatMessage) {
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
