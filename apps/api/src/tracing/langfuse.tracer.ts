import { LangfuseSpanProcessor } from '@langfuse/otel';
import { propagateAttributes, startObservation } from '@langfuse/tracing';
import { Logger, type OnApplicationShutdown } from '@nestjs/common';
import { context, trace, type SpanContext } from '@opentelemetry/api';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import type { StoredConversation } from '../conversation/conversation.repository.js';
import { withoutContactDetails } from './mask.js';
import { describeTurn, type Observation } from './observations.js';
import { TurnTracer } from './turn-tracer.js';

const TIMEOUT_SECONDS = 3;

export interface LangfuseSettings {
  publicKey: string;
  secretKey: string;
  baseUrl: string;
  environment: string;
  release?: string;
}

/**
 * Sends each finished turn as one trace, grouped into a session per conversation.
 *
 * Every step is its own request and can run on another server, so no process sees a whole
 * turn happen. The trace is built from the journal afterwards, with the recorded times.
 */
export class LangfuseTracer extends TurnTracer implements OnApplicationShutdown {
  private readonly logger = new Logger(LangfuseTracer.name);
  private readonly provider: NodeTracerProvider;

  constructor(settings: LangfuseSettings) {
    super();
    this.provider = new NodeTracerProvider({
      spanProcessors: [
        new LangfuseSpanProcessor({
          ...settings,
          timeout: TIMEOUT_SECONDS,
          mask: ({ data }) => withoutContactDetails(data),
        }),
      ],
    });
    this.provider.register();
  }

  async trace(conversation: StoredConversation): Promise<void> {
    try {
      const { turn, steps } = describeTurn(conversation);
      propagateAttributes({ sessionId: conversation.id }, () => {
        const parent = start(turn, trace.getSpanContext(context.active()));
        for (const step of steps) start(step, parent.otelSpan.spanContext()).end(step.endedAt);
        // Last, because Langfuse takes a step whose parent has ended for a trace of its own.
        parent.end(turn.endedAt);
      });
      // Free hosting freezes the server after the response, so nothing may be left to send.
      await this.provider.forceFlush();
    } catch (error) {
      this.logger.warn(`The turn was not traced: ${String(error)}`);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.provider.shutdown();
  }
}

function start(observation: Observation, parentSpanContext?: SpanContext) {
  const { type, name, startedAt, endedAt: _, ...attributes } = observation;
  // The types want one call per kind of observation, although they all take the same options.
  const asType = type as 'generation';
  return startObservation(name, attributes, { asType, startTime: startedAt, parentSpanContext });
}
