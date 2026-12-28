import type { Slot } from '@nordwarm/contracts';

const THURSDAY = 4;

/** The technician drives on Thursdays. Same-day visits are not offered. */
export function nextSlot(now: Date): Slot {
  const daysAhead = (THURSDAY - now.getUTCDay() + 7) % 7 || 7;
  const day = new Date(now);
  day.setUTCDate(day.getUTCDate() + daysAhead);
  return { date: day.toISOString().slice(0, 10), fromHour: 9, toHour: 11 };
}
