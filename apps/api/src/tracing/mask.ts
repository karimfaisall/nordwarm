const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
/** Starts with + or 0, so prices, dates and error codes stay readable. */
const PHONE = /(?<![\d:.-])(\+|0)\d[\d /()-]{5,}\d/g;

/** Customers type what they want. Their contact details have no use in a trace. */
export function withoutContactDetails(text: string): string {
  return text.replace(EMAIL, '[email]').replace(PHONE, '[phone]');
}
