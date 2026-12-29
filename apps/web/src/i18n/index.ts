import type { Language } from '@nordwarm/contracts';
import { de } from './de';
import { en, type Dictionary } from './en';

export type { Dictionary };

export const dictionaries: Record<Language, Dictionary> = { en, de };
export const languages = Object.keys(dictionaries) as Language[];

/**
 * The suggested messages exist in every language, so they follow when the visitor
 * switches. Anything typed by hand stays as it was written.
 */
export function translateSuggestion(message: string, { support }: Dictionary): string {
  for (const { support: other } of Object.values(dictionaries)) {
    if (message === other.sampleMessage) return support.sampleMessage;
    if (message === other.trick.message) return support.trick.message;
  }
  return message;
}

export function isLanguage(value: string): value is Language {
  return Object.hasOwn(dictionaries, value);
}
