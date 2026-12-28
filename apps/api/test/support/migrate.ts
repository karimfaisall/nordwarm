import { runner } from 'node-pg-migrate';
import { databaseUrl } from './database-url.js';

export default async function migrate(): Promise<void> {
  await runner({
    databaseUrl,
    dir: 'migrations',
    migrationsTable: 'pgmigrations',
    direction: 'up',
    log: () => undefined,
  });
}
