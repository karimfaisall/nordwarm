import type { IncomingMessage } from 'node:http';
import { context, propagation, type TextMapGetter } from '@opentelemetry/api';

/**
 * Reads the standard headers, but `traceparent` under another name, because hosting
 * platforms may set that one themselves.
 */
const getter: TextMapGetter<IncomingMessage> = {
  keys: ({ headers }) => Object.keys(headers),
  get: ({ headers }, key) => headers[key === 'traceparent' ? 'x-trace-parent' : key],
};

/** Lets the test run put the agent's turns below its own trace. */
export function continueTrace(request: IncomingMessage, _response: unknown, next: () => void) {
  context.with(propagation.extract(context.active(), request, getter), next);
}
