import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { ConversationView } from '@nordwarm/contracts';
import request from 'supertest';
import { ChatModel, type ChatMessage, type ModelTurn } from '../../src/agent/chat-model.js';
import { AppModule } from '../../src/app.module.js';
import { loadConfig } from '../../src/config.js';
import { databaseUrl } from './database-url.js';

interface Call {
  tool: string;
  input?: Record<string, unknown>;
}
type Reply = string | Call | Call[];

/** Gives the listed replies in order and remembers what it was shown. */
export class FakeModel extends ChatModel {
  readonly name = 'fake';
  readonly timeoutMs = 1_000;
  readonly seen: ChatMessage[][] = [];
  /** Runs while the "model" is thinking. */
  whileThinking: () => Promise<unknown> = async () => undefined;

  private readonly replies: Reply[];

  constructor(replies: Reply[]) {
    super();
    this.replies = [...replies];
  }

  willReply(...replies: Reply[]): void {
    this.replies.push(...replies);
  }

  async complete(messages: ChatMessage[]): Promise<ModelTurn> {
    this.seen.push(messages);
    await this.whileThinking();
    const reply = this.replies.shift();
    if (reply === undefined) throw new Error('The test gave the model no reply for this turn.');
    const usage = { inputTokens: 1_000, outputTokens: 100 };
    if (typeof reply === 'string') return { text: reply, toolCalls: [], usage };
    const toolCalls = [reply].flat().map(({ tool, input = {} }) => ({
      id: crypto.randomUUID(),
      name: tool,
      arguments: input,
    }));
    return { text: '', toolCalls, usage };
  }
}

export const findsBlockedPump: Reply[] = [
  { tool: 'read_device' },
  { tool: 'search_manual', input: { query: 'K21' } },
  { tool: 'propose_visit' },
];

export class TestApp {
  private constructor(private readonly app: INestApplication) {}

  static async start(model: ChatModel, env: Record<string, string> = {}): Promise<TestApp> {
    const config = loadConfig({ DATABASE_URL: databaseUrl, MODEL_DAILY_UNITS: '1e12', ...env });
    const module = await Test.createTestingModule({ imports: [AppModule.with(config)] })
      .overrideProvider(ChatModel)
      .useValue(model)
      .compile();
    const app = module.createNestApplication();
    await app.init();
    return new TestApp(app);
  }

  stop(): Promise<void> {
    return this.app.close();
  }

  request() {
    return request(this.app.getHttpServer());
  }

  async post(path: string, body: object = {}): Promise<ConversationView> {
    const response = await this.request().post(path).send(body);
    if (response.status >= 300) throw new Error(`${response.status} ${response.text}`);
    return response.body as ConversationView;
  }

  async get(id: string): Promise<ConversationView> {
    return (await this.request().get(`/conversations/${id}`)).body as ConversationView;
  }

  startConversation(message = 'My heating is off.', device = 'k21'): Promise<ConversationView> {
    return this.post('/conversations', { language: 'en', message, device });
  }

  async settle(view: ConversationView): Promise<ConversationView> {
    while (view.needsAdvance) view = await this.post(`/conversations/${view.id}/advance`);
    return view;
  }
}
