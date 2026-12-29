import type { TraceStep } from '@nordwarm/contracts';
import type { JournalEvent } from './journal.js';

/** Lists the steps behind a conversation: what ran, how long it took and what it cost. */
export function toTrace(journal: JournalEvent[]): TraceStep[] {
  const calls = journal.flatMap((event) =>
    event.type === 'model_called_tools' ? event.calls : [],
  );
  const nameOf = (callId: string) => calls.find((call) => call.id === callId)!.name;

  return journal.flatMap((event): TraceStep[] => {
    const { durationMs = 0 } = event;
    switch (event.type) {
      case 'model_called_tools': {
        const tools = event.calls.map((call) => call.name);
        const { costUsd = 0 } = event;
        return [{ type: 'model', result: 'picked_tools', tools, costUsd, durationMs }];
      }
      case 'agent_replied':
      case 'reply_rejected': {
        const result = event.type === 'agent_replied' ? 'answered' : 'reply_blocked';
        const { costUsd = 0 } = event;
        return [{ type: 'model', result, tools: [], costUsd, durationMs }];
      }
      case 'device_read':
      case 'manual_searched':
      case 'visit_proposed':
      case 'price_explained':
      case 'tool_rejected': {
        const refused = event.type === 'tool_rejected';
        return [{ type: 'tool', name: nameOf(event.callId), refused, durationMs }];
      }
      case 'handed_over':
        return event.callId
          ? [{ type: 'tool', name: nameOf(event.callId), refused: false, durationMs }]
          : [{ type: 'rule', name: 'give_up', durationMs }];
      case 'price_checked':
        return [{ type: 'rule', name: 'check_price', durationMs }];
      case 'approval_requested':
        return [{ type: 'rule', name: 'request_approval', durationMs }];
      case 'visit_booked':
        return [{ type: 'rule', name: 'book_visit', durationMs }];
      case 'resumed':
        return [{ type: 'restart', durationMs }];
      case 'customer_spoke':
      case 'approval_decided':
      case 'emergency_raised':
        return [];
    }
  });
}
