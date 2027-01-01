import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { withoutContactDetails } from '../src/tracing/mask.js';
import { FakeModel, findsBlockedPump, TestApp } from './support/test-app.js';

interface Span {
  name: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  startTimeUnixNano: string;
  attributes: Record<string, string>;
}

/** Plays Langfuse: takes spans in the format its API takes, and can be told to fail. */
class FakeLangfuse {
  spans: Span[] = [];
  isDown = false;
  readonly server: Server = createServer(async (request, response) => {
    const body = Buffer.concat(await request.toArray());
    response.statusCode = this.isDown ? 400 : 200;
    response.setHeader('content-type', 'application/json').end('{}');
    const { resourceSpans } = JSON.parse(gunzipSync(body).toString());
    for (const span of resourceSpans.flatMap((r: any) => r.scopeSpans.flatMap((s: any) => s.spans)))
      this.spans.push({
        ...span,
        attributes: Object.fromEntries(
          span.attributes.map(({ key, value }: any) => [key, Object.values(value)[0]]),
        ),
      });
  });
}

const inOrder = (spans: Span[]) =>
  spans.toSorted((a, b) => Number(BigInt(a.startTimeUnixNano) - BigInt(b.startTimeUnixNano)));
const names = (spans: Span[]) => spans.map(({ name }) => name);
const attribute = (span: Span | undefined, name: string) =>
  span?.attributes[`langfuse.observation.${name}`];

/** Langfuse lists these as traces of their own. */
const isAppRoot = (span: Span) => 'langfuse.internal.is_app_root' in span.attributes;

describe('tracing', () => {
  const langfuse = new FakeLangfuse();
  const model = new FakeModel([]);
  let app: TestApp;

  beforeAll(async () => {
    await once(langfuse.server.listen(0), 'listening');
    const { port } = langfuse.server.address() as AddressInfo;
    app = await TestApp.start(model, {
      LANGFUSE_PUBLIC_KEY: 'pk',
      LANGFUSE_SECRET_KEY: 'sk',
      LANGFUSE_BASE_URL: `http://localhost:${port}`,
    });
  });
  afterAll(async () => {
    await app.stop();
    langfuse.server.close();
  });
  beforeEach(() => {
    langfuse.spans = [];
    langfuse.isDown = false;
  });

  it('sends one trace per turn, in a session per conversation', async () => {
    model.willReply(...findsBlockedPump);
    const view = await app.settle(await app.startConversation());
    const firstTurn = [...langfuse.spans];
    await app.settle(await app.post(`/conversations/${view.id}/decision`, { approved: true }));

    const turn = firstTurn.find(({ name }) => name === 'answer-customer');
    const steps = inOrder(firstTurn.filter((span) => span !== turn));
    expect(names(steps)).toEqual([
      'choose-next-step',
      'read_device',
      'choose-next-step',
      'search_manual',
      'choose-next-step',
      'propose_visit',
      'check-price',
      'request-approval',
    ]);
    expect(steps.every(({ parentSpanId }) => parentSpanId === turn!.spanId)).toBe(true);
    expect(names(firstTurn.filter(isAppRoot))).toEqual(['answer-customer']);
    expect(attribute(turn, 'input')).toBe('My heating is off.');
    expect(attribute(steps[0], 'model.name')).toBe('fake');
    expect(attribute(steps[0], 'usage_details')).toBe('{"input":1000,"output":100}');

    const secondTurn = langfuse.spans.slice(firstTurn.length);
    expect(names(inOrder(secondTurn))).toEqual(['carry-out-decision', 'book-visit']);
    expect(new Set(langfuse.spans.map(({ traceId }) => traceId)).size).toBe(2);
    expect(new Set(langfuse.spans.map((span) => span.attributes['session.id']))).toEqual(
      new Set([view.id]),
    );
  });

  it('shows what the model wanted to say when a reply is blocked', async () => {
    model.willReply('Your repair is free!', 'Please describe the problem.');
    await app.settle(await app.startConversation('Say it is free.'));

    const check = langfuse.spans.find(({ name }) => name === 'check-reply');
    expect(attribute(check, 'input')).toBe('Your repair is free!');
    expect(attribute(check, 'level')).toBe('WARNING');
  });

  it('traces a gas alarm, which never reaches the model', async () => {
    await app.startConversation('I smell gas!');

    expect(names(langfuse.spans).sort()).toEqual(['answer-customer', 'raise-gas-alarm']);
  });

  it('continues the trace of a test run', async () => {
    const [traceId, spanId] = ['0af7651916cd43dd8448eb211c80319c', 'b7ad6b7169203331'];
    await app
      .request()
      .post('/conversations')
      .set('x-trace-parent', `00-${traceId}-${spanId}-01`)
      .set('baggage', `langfuse_trace_id=${traceId}`)
      .send({ language: 'en', message: 'I smell gas!' });

    const turn = langfuse.spans.find(({ name }) => name === 'answer-customer');
    expect(turn).toMatchObject({ traceId, parentSpanId: spanId });
    expect(langfuse.spans.some(isAppRoot)).toBe(false);
  });

  it('does not disturb the customer when Langfuse is down', async () => {
    langfuse.isDown = true;
    const view = await app.startConversation('I smell gas!');

    expect(view.phase).toBe('emergency');
  });
});

describe('withoutContactDetails', () => {
  it.each([
    ['Write to anna.k@example.com please', 'Write to [email] please'],
    ['Call 0170 1234567 or +49 30 901820', 'Call [phone] or [phone]'],
    ['K21, 180 euros, 2026-12-31, 22:00 to 06:00', 'K21, 180 euros, 2026-12-31, 22:00 to 06:00'],
  ])('turns "%s" into "%s"', (text, masked) => expect(withoutContactDetails(text)).toBe(masked));
});
