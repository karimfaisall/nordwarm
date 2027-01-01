export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls: ToolCall[] }
  | { role: 'tool'; toolCallId: string; content: string };

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ModelTurn {
  text: string;
  toolCalls: ToolCall[];
  usage: TokenUsage;
}

/** The port the agent talks to. Adapters sit next to this file. */
export abstract class ChatModel {
  abstract readonly name: string;

  /** After this long, `complete` gives up. */
  abstract readonly timeoutMs: number;

  abstract complete(messages: ChatMessage[], tools: ToolDefinition[]): Promise<ModelTurn>;
}

export class ModelUnavailable extends Error {
  constructor(reason: string) {
    super(`The model did not answer: ${reason}`);
  }
}
