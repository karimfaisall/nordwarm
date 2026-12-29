import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Database } from '../database/database.js';

export interface VisitorSettings {
  /** No limit if missing, which suits a computer at home. */
  conversationsPerDay?: number;
  websiteKey: string;
}

/** What the website sends along. Only a request with the right key is believed. */
export interface VisitorClaim {
  address?: string;
  websiteKey?: string;
}

/** Keeps one visitor from using up the model allowance that everybody shares. */
@Injectable()
export class VisitorLimit {
  constructor(
    private readonly database: Database,
    private readonly settings: VisitorSettings,
  ) {}

  /** Counts a new conversation, or returns false if the visitor had enough for today. */
  async admit(claim: VisitorClaim): Promise<boolean> {
    const { conversationsPerDay } = this.settings;
    if (!conversationsPerDay) return true;

    await this.database.query(
      `DELETE FROM visitor_usage WHERE day < (now() AT TIME ZONE 'utc')::date`,
    );
    const { rowCount } = await this.database.query(
      `INSERT INTO visitor_usage (day, visitor, conversations)
       VALUES ((now() AT TIME ZONE 'utc')::date, $1, 1)
       ON CONFLICT (day, visitor) DO UPDATE SET conversations = visitor_usage.conversations + 1
         WHERE visitor_usage.conversations < $2`,
      [this.identify(claim), conversationsPerDay],
    );
    return rowCount === 1;
  }

  /** Everyone who calls the API past the website counts as the same visitor. */
  private identify({ address, websiteKey }: VisitorClaim): string {
    const expected = this.settings.websiteKey;
    if (!address || !expected || !isSame(websiteKey ?? '', expected)) return 'unknown';
    return createHmac('sha256', expected).update(address).digest('hex');
  }
}

function isSame(given: string, expected: string): boolean {
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}
