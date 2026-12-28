import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ConversationView } from '@nordwarm/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { databaseUrl } from './support/database-url.js';
import { FakeModel, findsBlockedPump, TestApp } from './support/test-app.js';

const types = (view: ConversationView) => view.timeline.map(({ type }) => type);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('the crash button', () => {
  let app: TestApp;
  afterEach(() => app.stop());

  it('throws away the step that was running and does it again', async () => {
    // The first reply is lost in the crash, so the model is asked for it twice.
    const model = new FakeModel([findsBlockedPump[0]!, ...findsBlockedPump]);
    app = await TestApp.start(model);
    const { id } = await app.startConversation();
    model.whileThinking = async () => {
      model.whileThinking = async () => undefined;
      await app.post(`/conversations/${id}/crash`);
    };

    const stopped = await app.post(`/conversations/${id}/advance`);
    expect(stopped.serverStopped).toBe(true);
    expect(types(stopped)).toEqual(['customer_said']);

    const view = await settleSlowly(app, stopped);
    expect(types(view).filter((type) => type === 'resumed')).toHaveLength(1);
    expect(types(view).filter((type) => type === 'device_read')).toHaveLength(1);
    expect(view.phase).toBe('awaiting_approval');
  });

  it('never books twice, even with many workers at once', async () => {
    app = await TestApp.start(new FakeModel(findsBlockedPump));
    const { id } = await app.settle(await app.startConversation());
    await app.post(`/conversations/${id}/decision`, { approved: true });

    await Promise.all(
      Array.from({ length: 20 }, () => app.request().post(`/conversations/${id}/advance`).send()),
    );

    const view = await app.settle(await app.post(`/conversations/${id}/advance`));
    expect(types(view).filter((type) => type === 'booked')).toHaveLength(1);
  });
});

describe('a real crash', () => {
  const servers: ChildProcess[] = [];
  let model: Server;

  afterEach(() => {
    servers.splice(0).forEach((server) => server.kill('SIGKILL'));
    model.close();
  });

  it('continues in a new process after the old one was killed mid-step', async () => {
    const thinking = Promise.withResolvers<void>();
    model = await startHangingModel(() => thinking.resolve());

    const first = await startApi(servers, model);
    const { id } = await post(first.url, '/conversations', {
      language: 'en',
      message: 'My heating is off.',
    });
    const lost = post(first.url, `/conversations/${id}/advance`).catch(() => 'connection lost');
    await thinking.promise;
    first.process.kill('SIGKILL');
    expect(await lost).toBe('connection lost');

    const second = await startApi(servers);
    let view = await post(second.url, `/conversations/${id}/advance`);
    while (view.phase !== 'awaiting_approval') {
      await sleep(50);
      view = await post(second.url, `/conversations/${id}/advance`);
    }

    expect(types(view)).toContain('resumed');
    expect(types(view).filter((type) => type === 'approval_requested')).toHaveLength(1);
  }, 30_000);
});

async function settleSlowly(app: TestApp, view: ConversationView): Promise<ConversationView> {
  while (view.needsAdvance) {
    await sleep(50);
    view = await app.post(`/conversations/${view.id}/advance`);
  }
  return view;
}

async function startHangingModel(onRequest: () => void): Promise<Server> {
  const server = createServer(() => onRequest()).listen(0);
  await once(server, 'listening');
  return server;
}

/** Without a model server, the API falls back to the scripted model. */
async function startApi(started: ChildProcess[], modelServer?: Server) {
  const port = await freePort();
  const child = spawn('node', ['dist/main.js'], {
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      PORT: String(port),
      MODEL_TIMEOUT_MS: '2000',
      ...(modelServer && {
        MODEL: 'openai-compatible',
        MODEL_BASE_URL: `http://localhost:${(modelServer.address() as AddressInfo).port}`,
        MODEL_NAME: 'hanging',
      }),
    },
  });
  started.push(child);
  const url = `http://localhost:${port}`;
  while (!(await fetch(url).catch(() => null))) await sleep(50);
  return { url, process: child };
}

async function freePort(): Promise<number> {
  const server = createServer().listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  server.close();
  return port;
}

async function post(url: string, path: string, body: object = {}): Promise<ConversationView> {
  const response = await fetch(url + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return (await response.json()) as ConversationView;
}
