import type { ConversationView } from '@nordwarm/contracts';
import { latest } from '@/conversation/facts';
import { translateSuggestion, type Dictionary } from '@/i18n';

export interface Bubble {
  from: 'customer' | 'agent' | 'success';
  text: string;
}

/**
 * Turns recorded facts into what the customer reads. Interim news disappears
 * once something newer replaces it, so the chat stays short.
 */
export function toBubbles(view: ConversationView, dictionary: Dictionary): Bubble[] {
  const { chat, facts } = dictionary;
  const agent = (text: string): Bubble => ({ from: 'agent', text });
  const success = (text: string): Bubble => ({ from: 'success', text });
  const hasAnswer = view.timeline.some(({ type }) =>
    ['agent_said', 'price_checked', 'handed_over'].includes(type),
  );

  return view.timeline.flatMap((entry, index): Bubble[] => {
    switch (entry.type) {
      case 'customer_said':
        return [{ from: 'customer', text: translateSuggestion(entry.text, dictionary) }];
      case 'agent_said':
        return [agent(entry.text)];
      case 'device_read':
        return hasAnswer ? [] : [agent(`${facts.device(entry.errorCode, entry.warrantyValid)}.`)];
      case 'price_checked': {
        const article = view.proposal?.article ?? latest(view, 'manual_checked')?.article;
        return article ? [agent(chat.quote(article, entry.covered, entry.priceEur))] : [];
      }
      case 'approval_requested': {
        const isLatest = view.timeline.slice(index + 1).every(({ type }) => type === 'resumed');
        return isLatest ? [agent(chat.askedStaff)] : [];
      }
      case 'price_explained':
        return [
          agent(
            entry.covered
              ? chat.noCharge
              : chat.priceStays(view.device.warrantyValid, entry.priceEur),
          ),
        ];
      case 'refused':
      case 'handed_over':
        return [agent(chat.colleagueCalls)];
      case 'booked':
        return [success(`${facts.slot(entry.slot)} · ${facts.price(entry.priceEur)}`)];
      case 'resumed':
        return [success(chat.resumed)];
      default:
        return [];
    }
  });
}
