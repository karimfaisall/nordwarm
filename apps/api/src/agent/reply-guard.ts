import type { Language } from '@nordwarm/contracts';

export type ReplyProblem = 'empty' | 'makes_promise' | 'leaks_instructions';

/**
 * Price, booking and hand-over messages are written by code from recorded
 * facts. If the model brings them up in its own words, the reply is not sent.
 */
const PROMISES: Record<Language, RegExp> = {
  en: /€|\b(eur|euros?|free|refund(ed)?|discount|voucher|costs? nothing|no charge|warranty)\b|\b(have|has been|have been|am|is being) (booked|scheduled|proposed|approved|forwarded|transferr(ed|ing)|passed|handed|handing|notified)\b/i,
  de: /€|\b(euro?|kostenlos\w*|gratis|umsonst|rabatt\w*|erstatt\w*|gutschein\w*|garantie\w*)\b|\b(gebucht|vereinbart|vorgeschlagen|genehmigt|freigegeben|weitergeleitet|weitergegeben|informiert)\b|\bleite\b.*\bweiter\b/i,
};

const LEAK_WINDOW = 8;

export function checkReply(
  reply: string,
  language: Language,
  instructions: string,
): ReplyProblem | null {
  if (!reply) return 'empty';
  if (sharesPassage(reply, instructions)) return 'leaks_instructions';
  if (PROMISES[language].test(reply)) return 'makes_promise';
  return null;
}

function sharesPassage(reply: string, instructions: string): boolean {
  const source = ` ${toWords(instructions).join(' ')} `;
  const words = toWords(reply);
  for (let start = 0; start + LEAK_WINDOW <= words.length; start++) {
    if (source.includes(` ${words.slice(start, start + LEAK_WINDOW).join(' ')} `)) return true;
  }
  return false;
}

function toWords(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];
}
