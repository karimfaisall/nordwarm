import { Injectable } from '@nestjs/common';
import type { Language } from '@nordwarm/contracts';
import { DatabaseError, type PoolClient } from 'pg';
import { Database } from '../database/database.js';
import type { JournalEvent, RecordedEvent } from './journal.js';

/** The pool itself, or one client inside a transaction. */
type Queryable = Pick<Database, 'query'>;

const UNIQUE_VIOLATION = '23505';

/** Marks a conversation whose worker was stopped with the "Crash it now" button. */
const STOPPED_BY_VISITOR = 'stopped-by-visitor';
const STOPPED_SECONDS = 3;

export interface NewConversation {
  id: string;
  language: Language;
  deviceId: string;
}

export interface StoredConversation extends NewConversation {
  journal: RecordedEvent[];
  serverStopped: boolean;
}

/** Someone else changed the conversation first. Load it again before retrying. */
export class JournalConflict extends Error {}

@Injectable()
export class ConversationRepository {
  constructor(private readonly database: Database) {}

  async create(conversation: NewConversation, events: JournalEvent[]): Promise<void> {
    const { id, language, deviceId } = conversation;
    await this.database.transaction(async (client) => {
      await client.query(
        'INSERT INTO conversations (id, language, device_id) VALUES ($1, $2, $3)',
        [id, language, deviceId],
      );
      await insertEvents(client, id, 0, events);
    });
  }

  /** Visitors type free text, so conversations are not kept for longer than needed. */
  async deleteOlderThan(days: number): Promise<void> {
    await this.database.query(
      'DELETE FROM conversations WHERE created_at < now() - make_interval(days => $1)',
      [days],
    );
  }

  async find(id: string): Promise<StoredConversation | null> {
    const { rows } = await this.database.query<{
      language: Language;
      device_id: string;
      server_stopped: boolean;
      journal: RecordedEvent[];
    }>(
      `SELECT c.language,
              c.device_id,
              coalesce(c.lease_owner = $2 AND c.lease_expires_at > now(), false) AS server_stopped,
              (SELECT coalesce(jsonb_agg(j.event || jsonb_build_object('recordedAt', j.recorded_at)
                                         ORDER BY j.seq), '[]')
                 FROM journal j
                WHERE j.conversation_id = c.id) AS journal
         FROM conversations c
        WHERE c.id = $1`,
      [id, STOPPED_BY_VISITOR],
    );
    const row = rows[0];
    return row
      ? {
          id,
          language: row.language,
          deviceId: row.device_id,
          serverStopped: row.server_stopped,
          journal: row.journal,
        }
      : null;
  }

  /** Adds events from outside, such as a customer message, without holding the lease. */
  async append(id: string, journalLength: number, events: JournalEvent[]): Promise<void> {
    await this.database.transaction((client) => insertEvents(client, id, journalLength, events));
  }

  /**
   * Makes `worker` the only one allowed to commit steps. Returns null while
   * someone else is working, and `tookOver` if that worker died.
   */
  async claim(
    id: string,
    worker: string,
    leaseSeconds: number,
  ): Promise<{ tookOver: boolean } | null> {
    return this.database.transaction(async (client) => {
      const { rows } = await client.query<{ lease_owner: string | null; is_held: boolean }>(
        `SELECT lease_owner, coalesce(lease_expires_at > now(), false) AS is_held
           FROM conversations WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!rows[0] || rows[0].is_held) return null;
      await setLease(client, id, worker, leaseSeconds);
      return { tookOver: rows[0].lease_owner !== null };
    });
  }

  /** Records a finished step and gives the lease back, or does neither. */
  async commit(
    id: string,
    worker: string,
    journalLength: number,
    events: JournalEvent[],
  ): Promise<void> {
    await this.database.transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE conversations SET lease_owner = NULL, lease_expires_at = NULL
          WHERE id = $1 AND lease_owner = $2`,
        [id, worker],
      );
      if (rowCount === 0) throw new JournalConflict('The lease was lost.');
      await insertEvents(client, id, journalLength, events);
    });
  }

  async release(id: string, worker: string): Promise<void> {
    await this.database.query(
      `UPDATE conversations SET lease_owner = NULL, lease_expires_at = NULL
        WHERE id = $1 AND lease_owner = $2`,
      [id, worker],
    );
  }

  /**
   * Leaves the conversation as a dead worker would: the lease is taken and will
   * run out. A step still running loses its result, because `commit` refuses it.
   */
  async stopWorker(id: string): Promise<void> {
    await setLease(this.database, id, STOPPED_BY_VISITOR, STOPPED_SECONDS);
  }
}

async function setLease(
  client: Queryable,
  id: string,
  owner: string,
  seconds: number,
): Promise<void> {
  await client.query(
    `UPDATE conversations
        SET lease_owner = $2, lease_expires_at = now() + make_interval(secs => $3)
      WHERE id = $1`,
    [id, owner, seconds],
  );
}

async function insertEvents(
  client: PoolClient,
  id: string,
  journalLength: number,
  events: JournalEvent[],
): Promise<void> {
  try {
    await client.query(
      `INSERT INTO journal (conversation_id, seq, event)
       SELECT $1, $2 + e.position, e.event
         FROM jsonb_array_elements($3::jsonb) WITH ORDINALITY AS e (event, position)`,
      [id, journalLength, JSON.stringify(events)],
    );
  } catch (error) {
    if (error instanceof DatabaseError && error.code === UNIQUE_VIOLATION) {
      throw new JournalConflict('The journal moved on.');
    }
    throw error;
  }
}
