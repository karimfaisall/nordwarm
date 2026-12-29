import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { ModelUnavailable } from '../src/agent/chat-model.js';
import { OpenAiCompatibleModel } from '../src/agent/openai-compatible.model.js';

const hang: RequestListener = () => undefined;
const fail =
  (status: number): RequestListener =>
  (_, response) =>
    response.writeHead(status).end();
const answer: RequestListener = (_, response) =>
  response.end(
    JSON.stringify({
      choices: [{ message: { content: 'Hello!' } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  );

let server: Server;
let requests: number;
afterEach(() => {
  server.closeAllConnections();
  server.close();
});

/** A model that treats each request the way the list says. */
async function modelThat(...behaviours: RequestListener[]): Promise<OpenAiCompatibleModel> {
  requests = 0;
  server = createServer((request, response) => behaviours[requests++]!(request, response));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://localhost:${port}`;
  return new OpenAiCompatibleModel({ baseUrl, apiKey: '', model: 'test', timeoutMs: 100 });
}

it('asks again when a request hangs or the server fails', async () => {
  const model = await modelThat(hang, fail(502), answer);

  expect((await model.complete([], [])).text).toBe('Hello!');
});

it('gives up after three attempts', async () => {
  const model = await modelThat(hang, hang, hang, answer);

  await expect(model.complete([], [])).rejects.toThrow(ModelUnavailable);
  expect(requests).toBe(3);
});

it('does not repeat a request the model refused', async () => {
  const model = await modelThat(fail(429), answer);

  await expect(model.complete([], [])).rejects.toThrow('HTTP 429');
  expect(requests).toBe(1);
});
