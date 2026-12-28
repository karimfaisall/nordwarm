import type { DeviceReading } from './devices.js';
import type { Article } from './manual.js';

const VISIT_PRICE_EUR = 180;

export interface Price {
  covered: boolean;
  priceEur: number;
}

/**
 * The only place that decides what a visit costs. It takes the device and the
 * manual, never anything the customer or the model said.
 */
export function priceVisit(device: DeviceReading, article: Article): Price {
  const covered = device.warrantyValid && article.coveredByWarranty;
  return { covered, priceEur: covered ? 0 : VISIT_PRICE_EUR };
}
