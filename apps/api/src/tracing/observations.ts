import type { LangfuseGenerationAttributes, LangfuseObservationType } from '@langfuse/tracing';
import { toWireMessage } from '../agent/openai-compatible.model.js';
import { tools } from '../agent/tools.js';
import type { StoredConversation } from '../conversation/conversation.repository.js';
import type { RecordedEvent } from '../conversation/journal.js';
import { toMessage, toTranscript } from '../conversation/transcript.js';
import { toView } from '../conversation/view.js';

export interface Observation extends LangfuseGenerationAttributes {
  type: LangfuseObservationType;
  name: string;
  startedAt: Date;
  endedAt: Date;
}

/**
 * The last turn of a conversation, from the message or decision that started it to the
 * point where the agent waits again. Read from the journal alone, so a turn that one
 * server began and another one finished looks the same as any other.
 */
export function describeTurn(conversation: StoredConversation): {
  turn: Observation;
  steps: Observation[];
} {
  const { journal, language, deviceId } = conversation;
  const first = journal.findLastIndex(
    ({ type }) => type === 'customer_spoke' || type === 'approval_decided',
  );
  const events = journal.slice(first);
  const trigger = events[0]!;
  const reply = events.findLast((event) => event.type === 'agent_replied');
  const { phase, proposal } = toView(conversation);

  return {
    turn: {
      type: 'agent',
      ...(trigger.type === 'approval_decided'
        ? { name: 'carry-out-decision', input: { approved: trigger.approved } }
        : { name: 'answer-customer', input: trigger.type === 'customer_spoke' && trigger.text }),
      output: reply?.text ?? { phase, proposal },
      metadata: { phase, language, deviceId },
      startedAt: new Date(trigger.recordedAt),
      endedAt: new Date(events.at(-1)!.recordedAt),
    },
    steps: events.slice(1).flatMap((event, index) => {
      const endedAt = new Date(event.recordedAt);
      const startedAt = new Date(endedAt.getTime() - (event.durationMs ?? 0));
      const before = journal.slice(0, first + 1 + index);
      return describeStep(event, { ...conversation, journal: before }).map((step) => ({
        ...step,
        startedAt: step.type === 'guardrail' ? endedAt : startedAt,
        endedAt,
      }));
    }),
  };
}

type Step = Omit<Observation, 'startedAt' | 'endedAt'>;

function describeStep(
  event: RecordedEvent,
  { journal, language }: Pick<StoredConversation, 'journal' | 'language'>,
): Step[] {
  switch (event.type) {
    case 'model_called_tools':
    case 'agent_replied':
    case 'reply_rejected': {
      const { model, usage, costUsd = 0 } = event;
      const calls = event.type === 'model_called_tools' ? event.calls : [];
      const text = event.type === 'model_called_tools' ? '' : event.text;
      const generation: Step = {
        type: 'generation',
        name: 'choose-next-step',
        input: {
          messages: toTranscript(journal, language).map(toWireMessage),
          tools: tools.map((tool) => ({ type: 'function', function: tool })),
        },
        output: toWireMessage({ role: 'assistant', content: text ?? '', toolCalls: calls }),
        model,
        usageDetails: usage && { input: usage.inputTokens, output: usage.outputTokens },
        costDetails: { total: costUsd },
      };
      if (event.type !== 'reply_rejected') return [generation];
      return [
        generation,
        {
          type: 'guardrail',
          name: 'check-reply',
          input: text,
          output: { sent: false, problem: event.problem },
          level: 'WARNING',
          statusMessage: event.problem,
        },
      ];
    }
    case 'device_read':
    case 'manual_searched':
    case 'visit_proposed':
    case 'price_explained':
    case 'tool_rejected':
      return [describeTool(event, event.callId, journal)];
    case 'handed_over':
      return [
        event.callId
          ? describeTool(event, event.callId, journal)
          : { type: 'span', name: 'give-up', output: 'A colleague takes over.', level: 'WARNING' },
      ];
    case 'price_checked': {
      const { covered, priceEur } = event;
      return [{ type: 'span', name: 'check-price', output: { covered, priceEur } }];
    }
    case 'approval_requested':
      return [{ type: 'span', name: 'request-approval', output: event.slot }];
    case 'visit_booked':
      return [{ type: 'span', name: 'book-visit', output: 'Booked.' }];
    case 'emergency_raised':
      return [{ type: 'guardrail', name: 'raise-gas-alarm', output: 'Alarm.', level: 'WARNING' }];
    case 'resumed':
      return [
        {
          type: 'span',
          name: 'take-over-from-stopped-server',
          output: 'Continued from the journal.',
          level: 'WARNING',
        },
      ];
    case 'customer_spoke':
    case 'approval_decided':
      return [];
  }
}

/** Shows a tool with what the model asked for and what it was told. */
function describeTool(event: RecordedEvent, callId: string, journal: RecordedEvent[]): Step {
  const call = journal
    .flatMap((earlier) => (earlier.type === 'model_called_tools' ? earlier.calls : []))
    .find(({ id }) => id === callId)!;
  return {
    type: call.name === 'search_manual' ? 'retriever' : 'tool',
    name: call.name,
    input: call.arguments,
    output: toMessage(event)?.content,
    metadata: { callId },
    ...(event.type === 'tool_rejected' && { level: 'WARNING', statusMessage: event.reason }),
  };
}
