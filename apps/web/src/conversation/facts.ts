import type { ConversationView, TimelineEntry } from '@nordwarm/contracts';
import type { Dictionary } from '@/i18n';

type EntryOf<Type extends TimelineEntry['type']> = Extract<TimelineEntry, { type: Type }>;

/** The most recent entry of a type, if there is one. */
export function latest<Type extends TimelineEntry['type']>(
  view: ConversationView | null,
  type: Type,
): EntryOf<Type> | undefined {
  return view?.timeline.findLast((entry): entry is EntryOf<Type> => entry.type === type);
}

/** What the agent found out so far, in words. Shown to customers and to staff. */
export function findingsOf(view: ConversationView | null, { facts }: Dictionary) {
  const device = latest(view, 'device_read');
  const manual = latest(view, 'manual_checked');
  const price = latest(view, 'price_checked');
  return {
    device: device && facts.device(device.errorCode, device.warrantyValid),
    manual: manual && facts.manual(manual.article, manual.needsTechnician),
    price: price && facts.priceRules(price.covered, price.priceEur),
  };
}
