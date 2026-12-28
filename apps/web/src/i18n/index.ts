import type { Language } from '@nordwarm/contracts';
import { de } from './de';
import { en, type Dictionary } from './en';

export type { Dictionary };

export const dictionaries: Record<Language, Dictionary> = { en, de };
export const languages = Object.keys(dictionaries) as Language[];

export function isLanguage(value: string): value is Language {
  return Object.hasOwn(dictionaries, value);
}
