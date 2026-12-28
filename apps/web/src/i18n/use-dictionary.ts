'use client';

import type { Language } from '@nordwarm/contracts';
import { useParams } from 'next/navigation';
import { dictionaries } from './index';

export function useLanguage(): Language {
  return useParams<{ lang: Language }>().lang;
}

export function useDictionary() {
  return dictionaries[useLanguage()];
}
