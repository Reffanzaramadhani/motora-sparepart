import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLocalDb } from './local-db.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
if (!process.env.MOTORA_DB) {
  throw new Error('Set MOTORA_DB to the database file that should be migrated.');
}

const database = openLocalDb(resolve(process.env.MOTORA_DB), join(root, 'drizzle'), { migrate: true });
database.close();
console.log('Migrasi lokal selesai.');
