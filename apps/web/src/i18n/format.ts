import type { Language } from '@nordwarm/contracts';

/** `date` is a plain calendar day, so it must not shift with the visitor's time zone. */
export function weekday(date: string, language: Language): string {
  return new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  );
}

export function duration(ms: number, language: Language): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toLocaleString(language, { maximumFractionDigits: 1 })} s`;
}

/** One model call costs far less than a cent, so rounding to whole cents would show nothing. */
export function cents(usd: number, language: Language): string {
  return (usd * 100).toLocaleString(language, { maximumSignificantDigits: 2 });
}

export function longDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  );
}
