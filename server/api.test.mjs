import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { handleApi } from './api.mjs';

function createEmptyDatabase() {
  const statements = [];
  const data = { parts: [], transactions: [], transaction_items: [], suppliers: [] };

  function statement(sql, params = []) {
    return {
      sql,
      params,
      bind(...values) {
        return statement(sql, values);
      },
      async first() {
        statements.push({ sql, params });
        return null;
      },
      async run() {
        statements.push({ sql, params });
        return { success: true, meta: { changes: 1 } };
      }
    };
  }

  return {
    statements,
    data,
    prepare(sql) {
      return statement(sql);
    },
    async batch(batchStatements) {
      statements.push(...batchStatements.map(({ sql, params }) => ({ sql, params })));
      if (batchStatements.every(({ sql }) => sql.startsWith('SELECT'))) {
        return [
          { results: data.parts },
          { results: data.transactions },
          { results: data.transaction_items },
          { results: data.suppliers }
        ];
      }
      return [];
    }
  };
}

function jsonRequest(path, method, body) {
  return new Request('https://motora.test' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

test('GET /api/state returns the empty state without seeding', async () => {
  const db = createEmptyDatabase();
  const response = await handleApi(new Request('https://motora.test/api/state'), { DB: db });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { parts: [], transactions: [], suppliers: [] });
  assert.deepEqual(db.data, { parts: [], transactions: [], transaction_items: [], suppliers: [] });
  assert.equal(db.statements.some(({ sql }) => sql.includes('app_meta')), false);
  assert.equal(db.statements.some(({ sql }) => /^(INSERT|UPDATE|DELETE)\b/.test(sql)), false);
});

test('a failed write request leaves an empty database unchanged', async () => {
  const db = createEmptyDatabase();
  const response = await handleApi(
    jsonRequest('/api/parts', 'POST', { code: '', name: 'Part', category: 'Mesin' }),
    { DB: db }
  );

  assert.equal(response.status, 400);
  assert.deepEqual(db.data, { parts: [], transactions: [], transaction_items: [], suppliers: [] });
  assert.deepEqual(db.statements, []);
});

test('write endpoints keep their business operations without calling the demo seed', async t => {
  const cases = [
    ['create part', '/api/parts', 'POST', { code: 'P-1', name: 'Part', category: 'Mesin' }, 201],
    ['edit part', '/api/parts/part-1', 'PATCH', { name: 'Updated part' }, 200],
    ['create supplier', '/api/suppliers', 'POST', { name: 'Supplier', contact: '' }, 201],
    ['stock intake', '/api/transactions', 'POST', {
      id: 'INTAKE-1', type: 'in', date: '2026-11-27', party: 'Supplier',
      items: [{ partId: 'part-1', quantity: 1, unitPrice: 100 }]
    }, 201],
    ['sale', '/api/transactions', 'POST', {
      id: 'SALE-1', type: 'sale', date: '2026-11-27', party: 'Customer',
      items: [{ partId: 'part-1', quantity: 1 }]
    }, 201]
  ];

  for (const [name, path, method, body, expectedStatus] of cases) {
    await t.test(name, async () => {
      const db = createEmptyDatabase();
      const response = await handleApi(jsonRequest(path, method, body), { DB: db });

      assert.equal(response.status, expectedStatus);
      assert.equal(db.statements.some(({ sql }) => sql.includes('app_meta')), false);
      assert.equal(db.statements.some(({ params }) => params?.includes('demo-v1')), false);
      assert.ok(db.statements.some(({ sql }) => /^(INSERT|UPDATE)\b/.test(sql)));
    });
  }
});

test('demo seed is isolated to the explicit local script and omitted from Worker builds', async () => {
  const [api, build, seedScript] = await Promise.all([
    readFile(new URL('./api.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../scripts/build.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../scripts/seed-local.mjs', import.meta.url), 'utf8')
  ]);

  assert.doesNotMatch(api, /seedDemo|seed\.mjs/);
  assert.doesNotMatch(build, /server\/seed\.mjs|seedDemo/);
  assert.match(seedScript, /seedDemo/);
  assert.match(seedScript, /join\(root, ['"]\.data['"], ['"]motora\.db['"]\)/);
});
