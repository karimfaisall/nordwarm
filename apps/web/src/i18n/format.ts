import type { Language } from '@nordwarm/contracts';

/** `date` is a plain calendar day, so it must not shift with the visitor's time zone. */
export function weekday(date: string, language: Language): string {
  return new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  );
}
