import type { ConversationView } from '@nordwarm/contracts';
import { translateSuggestion, type Dictionary } from '@/i18n';

/** Every recorded fact as one line, nothing left out. */
export function toHistory(view: ConversationView, dictionary: Dictionary): string[] {
  const { facts, history } = dictionary;
  return view.timeline.map((entry) => {
    switch (entry.type) {
      case 'customer_said':
        return translateSuggestion(entry.text, dictionary);
      case 'agent_said':
        return entry.text;
      case 'device_read':
        return `${history.device} · ${facts.device(entry.errorCode, entry.warrantyValid)}`;
      case 'manual_checked':
        return `${history.manual} · ${facts.manual(entry.article, entry.needsTechnician)}`;
      case 'price_checked':
        return `${history.price} · ${facts.priceRules(entry.covered, entry.priceEur)}`;
      case 'approval_requested':
        return history.approvalRequested;
      case 'price_explained':
        return `${history.priceExplained} · ${facts.priceRules(entry.covered, entry.priceEur)}`;
      case 'approved':
        return history.approved(view.proposal?.priceEur ?? 0);
      case 'booked':
        return `${history.booked} · ${facts.slot(entry.slot)}`;
      case 'refused':
        return history.refused;
      case 'handed_over':
        return history.handedOver;
      case 'emergency':
        return history.emergency;
      case 'resumed':
        return history.resumed;
    }
  });
}
