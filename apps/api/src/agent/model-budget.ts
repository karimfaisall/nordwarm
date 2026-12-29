import { Injectable } from '@nestjs/common';
import { Database } from '../database/database.js';
import type { ModelTurn } from './chat-model.js';

export interface BudgetSettings {
  dailyUnits: number;
  unitsPerMillionInputTokens: number;
  unitsPerMillionOutputTokens: number;
  usdPerUnit: number;
}

/**
 * Keeps the demo inside the free daily allowance. The count lives in the
 * database, because several server instances share one allowance.
 */
@Injectable()
export class ModelBudget {
  constructor(
    private readonly database: Database,
    private readonly settings: BudgetSettings,
  ) {}

  async isUsedUp(): Promise<boolean> {
    const { rows } = await this.database.query<{ units: string }>(
      `SELECT units FROM model_usage WHERE day = (now() AT TIME ZONE 'utc')::date`,
    );
    return Number(rows[0]?.units ?? 0) >= this.settings.dailyUnits;
  }

  /** Counts a model call against the allowance and returns what it would cost beyond it. */
  async charge({ inputTokens, outputTokens }: ModelTurn['usage']): Promise<number> {
    const { unitsPerMillionInputTokens, unitsPerMillionOutputTokens, usdPerUnit } = this.settings;
    const units =
      (inputTokens * unitsPerMillionInputTokens + outputTokens * unitsPerMillionOutputTokens) / 1e6;
    await this.database.query(
      `INSERT INTO model_usage (day, units) VALUES ((now() AT TIME ZONE 'utc')::date, $1)
       ON CONFLICT (day) DO UPDATE SET units = model_usage.units + excluded.units`,
      [units],
    );
    return units * usdPerUnit;
  }
}
