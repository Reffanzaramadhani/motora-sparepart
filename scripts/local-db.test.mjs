import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { openLocalDb } from './local-db.mjs';

function createMigrationDirectory(root) {
  const migrationsPath = join(root, 'migrations');
  mkdirSync(migrationsPath);
  writeFileSync(
    join(migrationsPath, '0001_probe.sql'),
    'CREATE TABLE migration_probe (id INTEGER PRIMARY KEY); INSERT INTO migration_probe (id) VALUES (1);'
  );
  return migrationsPath;
}

test('opening a local database does not apply pending migrations by default', () => {
  const root = mkdtempSync(join(tmpdir(), 'motora-local-db-'));
  try {
    const migrationsPath = createMigrationDirectory(root);
    const database = openLocalDb(join(root, 'local.db'), migrationsPath);
    try {
      assert.equal(
        database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'migration_probe'").first('name'),
        null
      );
      assert.equal(
        database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'local_migrations'").first('name'),
        null
      );
    } finally {
      database.close();
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('explicit migration applies pending SQL once and records it', () => {
  const root = mkdtempSync(join(tmpdir(), 'motora-local-db-'));
  const databasePath = join(root, 'local.db');
  try {
    const migrationsPath = createMigrationDirectory(root);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const database = openLocalDb(databasePath, migrationsPath, { migrate: true });
      try {
        assert.equal(database.prepare('SELECT COUNT(*) AS count FROM migration_probe').first('count'), 1);
        assert.equal(database.prepare('SELECT COUNT(*) AS count FROM local_migrations').first('count'), 1);
      } finally {
        database.close();
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
