import type { ConversationView, Language } from '@nordwarm/contracts';
import de from './recordings/de.json';
import en from './recordings/en.json';

/** Real conversations, saved with `scripts/record.ts`. Shown when the model can't be used. */
export const recordings = { en, de } as Record<Language, ConversationView[]>;
