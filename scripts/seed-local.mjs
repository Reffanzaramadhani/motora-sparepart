import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLocalDb } from './local-db.mjs';
import { seedDemo } from '../server/seed.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const databasePath = join(root, '.data', 'motora.db');
if (!existsSync(databasePath)) throw new Error('Database demo lokal tidak ditemukan: ' + databasePath);
const database = openLocalDb(databasePath, join(root, 'drizzle'), { migrate: true });

try {
  await seedDemo(database);
  console.log('Data demo lokal selesai disiapkan.');
} finally {
  database.close();
}
