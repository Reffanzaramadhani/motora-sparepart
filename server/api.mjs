class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

function reply(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extraHeaders }
  });
}
function stringField(value, label, limit, required = false) {
  if (value == null) value = '';
  if (typeof value !== 'string' || value.trim().length > limit || (required && !value.trim())) {
    throw new InputError(label + ' tidak valid.');
  }
  return value.trim();
}
function integer(value, label, min = 0, max = 100000000) {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new InputError(label + ' harus bilangan bulat antara ' + min + ' dan ' + max + '.');
  }
  return value;
}
function isoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new InputError('Pilih tanggal transaksi.');
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new InputError('Tanggal tidak valid.');
  return value;
}
function getImage(value, required = false) {
  const path = stringField(value, 'Lokasi gambar', 250, required);
  if (path && !/^\/(?:media|api\/media)\/[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(path)) throw new InputError('Pilih gambar dari katalog.');
  return path;
}
const imageSource = url => url.startsWith('/api/media/') ? 'r2' : 'static';
const partFields = {
  code: value => stringField(value, 'Kode', 40, true).toUpperCase(),
  name: value => stringField(value, 'Nama sparepart', 120, true),
  category: value => stringField(value, 'Kategori', 60, true),
  brand: value => stringField(value, 'Merek', 80),
  compatibility: value => stringField(value, 'Tipe motor', 200),
  price: value => integer(value ?? 0, 'Harga'),
  minStock: value => integer(value ?? 0, 'Stok minimum'),
  image: value => getImage(value)
};

const RBAC_MODULES = [
  'parts',
  'categories',
  'suppliers',
  'transactions',
  'orders',
  'wishlists',
  'reports',
  'users',
  'rbac'
];

const MODULE_LABELS = {
  parts: 'Sparepart',
  categories: 'Kategori',
  suppliers: 'Pemasok',
  transactions: 'Transaksi',
  orders: 'Pesanan & Persetujuan',
  wishlists: 'Wishlist',
  reports: 'Laporan',
  users: 'Pengguna',
  rbac: 'Pengelolaan RBAC'
};

const ACTION_COLUMNS = {
  create: 'canCreate',
  read: 'canRead',
  update: 'canUpdate',
  delete: 'canDelete'
};

const ACTION_LABELS = {
  create: 'Tambah (Create)',
  read: 'Lihat (Read)',
  update: 'Ubah (Update)',
  delete: 'Hapus (Delete)'
};

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
function hexToBytes(hex) {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return new Uint8Array(0);
  return Uint8Array.from(hex.match(/.{2}/g), part => parseInt(part, 16));
}
function randomHex(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}
async function tokenDigest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}
async function sha256Hex(value) {
  return bytesToHex(await tokenDigest(value));
}
function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index++) diff |= a[index] ^ b[index];
  return diff === 0;
}
async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}
async function verifyPassword(password, saltHex, expectedHex) {
  const actualHex = await hashPassword(password, saltHex);
  return equalBytes(hexToBytes(actualHex), hexToBytes(expectedHex));
}

function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      map[key] = decodeURIComponent(val);
    }
  }
  return map;
}
function sessionCookieHeader(token, requestUrl, maxAge = 604800) {
  const secure = new URL(requestUrl).protocol === 'https:' ? '; Secure' : '';
  return `motora_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
function extractSessionToken(request) {
  const cookies = parseCookies(request);
  if (cookies.motora_session) return cookies.motora_session;
  const bearer = (request.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  return bearer || '';
}

function fullAdminPermissions() {
  const matrix = {};
  for (const mod of RBAC_MODULES) {
    matrix[mod] = { canCreate: true, canRead: true, canUpdate: true, canDelete: true };
  }
  return matrix;
}
function buildPermissionMap(rows) {
  const matrix = {};
  for (const mod of RBAC_MODULES) {
    matrix[mod] = { canCreate: false, canRead: false, canUpdate: false, canDelete: false };
  }
  for (const row of rows || []) {
    if (!RBAC_MODULES.includes(row.module)) continue;
    matrix[row.module] = {
      canCreate: Boolean(row.canCreate),
      canRead: Boolean(row.canRead),
      canUpdate: Boolean(row.canUpdate),
      canDelete: Boolean(row.canDelete)
    };
  }
  return matrix;
}

async function isRbacInitialized(db) {
  try {
    const row = await db.prepare('SELECT COUNT(*) AS n FROM users').first();
    return Boolean(row && Number(row.n) > 0);
  } catch (error) {
    if (/no such table/i.test(String(error.message))) return false;
    throw error;
  }
}

async function resolveActor(request, env, db) {
  if (env.ADMIN_TOKEN) {
    const given = request.headers.get('X-Admin-Token') ||
      (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (given && equalBytes(await tokenDigest(given), await tokenDigest(env.ADMIN_TOKEN))) {
      return {
        mode: 'token',
        user: {
          id: 'token-admin',
          username: 'admin',
          fullName: 'Token Administrator',
          email: 'admin@motora.id',
          roleId: 'role-admin',
          roleCode: 'admin',
          roleName: 'Administrator'
        },
        permissions: fullAdminPermissions()
      };
    }
  }
  const rawToken = extractSessionToken(request);
  if (!rawToken) return null;
  try {
    const tokenHash = await sha256Hex(rawToken);
    const nowIso = new Date().toISOString();
    const row = await db.prepare(
      `SELECT u.id, u.username, u.fullName, u.email, u.roleId, u.active,
              r.code AS roleCode, r.name AS roleName, s.expiresAt
       FROM sessions s
       JOIN users u ON u.id = s.userId
       JOIN roles r ON r.id = u.roleId
       WHERE s.tokenHash = ?`
    ).bind(tokenHash).first();
    if (!row) return null;
    if (!row.active || String(row.expiresAt) <= nowIso) {
      await db.prepare('DELETE FROM sessions WHERE tokenHash = ?').bind(tokenHash).run();
      return null;
    }
    const permResult = await db.prepare(
      'SELECT module, canCreate, canRead, canUpdate, canDelete FROM role_permissions WHERE roleId = ?'
    ).bind(row.roleId).all();
    return {
      mode: 'session',
      tokenHash,
      user: {
        id: row.id,
        username: row.username,
        fullName: row.fullName,
        email: row.email,
        roleId: row.roleId,
        roleCode: row.roleCode,
        roleName: row.roleName
      },
      permissions: buildPermissionMap(permResult?.results || [])
    };
  } catch (error) {
    if (/no such table/i.test(String(error.message))) return null;
    throw error;
  }
}

async function requireAccess(request, env, db, module, action) {
  const actor = await resolveActor(request, env, db);
  if (actor) {
    const col = ACTION_COLUMNS[action];
    if (!actor.permissions?.[module]?.[col]) {
      throw new InputError(
        `Akses ditolak (RBAC): Role "${actor.user.roleName}" tidak memiliki izin ${ACTION_LABELS[action]} pada modul ${MODULE_LABELS[module] || module}.`,
        403
      );
    }
    return actor;
  }
  const rbacActive = await isRbacInitialized(db);
  if (!rbacActive && !env.ADMIN_TOKEN) {
    // Kompatibilitas mundur untuk basis data pra-0002 dan mock pengujian unit.
    return {
      mode: 'legacy',
      user: { id: 'legacy', username: 'system', fullName: 'Sistem', email: '', roleId: 'role-admin', roleCode: 'admin', roleName: 'Administrator' },
      permissions: fullAdminPermissions()
    };
  }
  throw new InputError('Autentikasi diperlukan. Silakan login terlebih dahulu.', 401);
}

/* ---------- Endpoint Autentikasi ---------- */
async function handleLogin(request, db) {
  let body;
  try { body = await request.json(); } catch { throw new InputError('Data JSON tidak valid.'); }
  const identifier = stringField(body?.identifier ?? body?.username ?? body?.email, 'Username atau email', 120, true);
  const password = stringField(body?.password, 'Kata sandi', 120, true);

  const user = await db.prepare(
    `SELECT u.id, u.username, u.fullName, u.email, u.passwordSalt, u.passwordHash, u.roleId, u.active,
            r.code AS roleCode, r.name AS roleName
     FROM users u
     JOIN roles r ON r.id = u.roleId
     WHERE u.username = ? OR u.email = ?`
  ).bind(identifier, identifier).first();

  if (!user || !(await verifyPassword(password, user.passwordSalt, user.passwordHash))) {
    throw new InputError('Username/email atau kata sandi salah.', 401);
  }
  if (!user.active) {
    throw new InputError('Akun ini sedang dinonaktifkan. Hubungi Administrator atau Manajer.', 403);
  }

  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expiresAt <= ?').bind(new Date().toISOString()),
    db.prepare('INSERT INTO sessions(tokenHash, userId, expiresAt) VALUES(?,?,?)').bind(tokenHash, user.id, expiresAt)
  ]);

  const permResult = await db.prepare(
    'SELECT module, canCreate, canRead, canUpdate, canDelete FROM role_permissions WHERE roleId = ?'
  ).bind(user.roleId).all();

  return reply({
    ok: true,
    token: rawToken,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      roleId: user.roleId,
      roleCode: user.roleCode,
      roleName: user.roleName
    },
    permissions: buildPermissionMap(permResult?.results || [])
  }, 200, { 'Set-Cookie': sessionCookieHeader(rawToken, request.url, 604800) });
}

async function handleRegister(request, db) {
  let body;
  try { body = await request.json(); } catch { throw new InputError('Data JSON tidak valid.'); }
  const username = stringField(body?.username, 'Username', 40, true).toLowerCase();
  if (!/^[a-z0-9_.-]{3,40}$/.test(username)) {
    throw new InputError('Username harus 3-40 karakter huruf kecil, angka, titik, atau garis bawah.');
  }
  const fullName = stringField(body?.fullName, 'Nama lengkap', 100, true);
  const email = stringField(body?.email, 'Email', 120, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError('Format email tidak valid.');
  const password = stringField(body?.password, 'Kata sandi', 120, true);
  if (password.length < 6) throw new InputError('Kata sandi minimal 6 karakter.');

  const memberRole = await db.prepare("SELECT id, code, name FROM roles WHERE code = 'member'").first();
  if (!memberRole) throw new InputError('Role member belum tersedia.', 503);

  const id = 'user-' + crypto.randomUUID();
  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  await db.prepare(
    'INSERT INTO users(id, username, fullName, email, passwordSalt, passwordHash, roleId, active) VALUES(?,?,?,?,?,?,?,1)'
  ).bind(id, username, fullName, email, salt, hash, memberRole.id).run();

  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  await db.prepare('INSERT INTO sessions(tokenHash, userId, expiresAt) VALUES(?,?,?)').bind(tokenHash, id, expiresAt).run();

  const permResult = await db.prepare(
    'SELECT module, canCreate, canRead, canUpdate, canDelete FROM role_permissions WHERE roleId = ?'
  ).bind(memberRole.id).all();

  return reply({
    ok: true,
    token: rawToken,
    user: {
      id,
      username,
      fullName,
      email,
      roleId: memberRole.id,
      roleCode: memberRole.code,
      roleName: memberRole.name
    },
    permissions: buildPermissionMap(permResult?.results || [])
  }, 201, { 'Set-Cookie': sessionCookieHeader(rawToken, request.url, 604800) });
}

async function handleLogout(request, db) {
  const rawToken = extractSessionToken(request);
  if (rawToken) {
    try {
      const tokenHash = await sha256Hex(rawToken);
      await db.prepare('DELETE FROM sessions WHERE tokenHash = ?').bind(tokenHash).run();
    } catch {}
  }
  return reply({ ok: true }, 200, { 'Set-Cookie': sessionCookieHeader('', request.url, 0) });
}

/* ---------- State Katalog & Inventaris ---------- */
async function state(db) {
  const base = [
    db.prepare('SELECT * FROM parts ORDER BY code COLLATE NOCASE'),
    db.prepare('SELECT id,type,date,party FROM transactions ORDER BY date DESC, createdAt DESC, rowid DESC'),
    db.prepare('SELECT * FROM transaction_items ORDER BY rowid'),
    db.prepare('SELECT * FROM suppliers ORDER BY name COLLATE NOCASE')
  ];
  let partsResult, orders, lines, suppliers, categoriesResult, imagesResult, migrated = true;
  try {
    [partsResult, orders, lines, suppliers, categoriesResult, imagesResult] = await db.batch([...base,
      db.prepare('SELECT * FROM categories ORDER BY sortOrder, name COLLATE NOCASE'),
      db.prepare('SELECT * FROM product_images ORDER BY partId, sortOrder, rowid')
    ]);
    if (!categoriesResult || !imagesResult) migrated = false;
  } catch (error) {
    if (!/no such table/i.test(String(error.message))) throw error;
    [partsResult, orders, lines, suppliers] = await db.batch(base);
    migrated = false;
  }
  const transactions = orders.results.map(row => ({ ...row, items: [], total: 0 }));
  const byId = new Map(transactions.map(row => [row.id, row]));
  for (const { transactionId, ...line } of lines.results) {
    const order = byId.get(transactionId);
    if (order) {
      order.items.push(line);
      order.total += line.quantity * line.unitPrice;
    }
  }
  const parts = partsResult.results.map(row => ({ ...row, active: Boolean(row.active) }));
  if (!migrated) {
    return { parts, transactions, suppliers: suppliers.results };
  }
  const images = imagesResult.results.map(row => ({ ...row, isPrimary: Boolean(row.isPrimary) }));
  for (const part of parts) {
    if (part.image && !images.some(image => image.partId === part.id)) {
      images.push({ id: '', partId: part.id, url: part.image, source: 'static', isPrimary: true, sortOrder: 0 });
    }
  }
  const categoryNames = categoriesResult.results;
  return { parts, transactions, suppliers: suppliers.results, categories: categoryNames, images, migrated };
}

/* ---------- CRUD 1: Sparepart & Foto Produk ---------- */
function primaryImageStatements(db, partId, url) {
  const id = crypto.randomUUID();
  return [
    db.prepare(`INSERT INTO product_images(id,partId,url,source,isPrimary,sortOrder)
      SELECT ?, ?, ?, ?, 1, COALESCE((SELECT MAX(sortOrder) + 1 FROM product_images WHERE partId = ?), 0)
      WHERE NOT EXISTS (SELECT 1 FROM product_images WHERE partId = ? AND url = ?)`)
      .bind(id, partId, url, imageSource(url), partId, partId, url),
    db.prepare('UPDATE product_images SET isPrimary = 1 WHERE partId = ? AND url = ?').bind(partId, url),
    db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ? AND url != ?').bind(partId, url),
    db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(url, partId)
  ];
}

function parsePartPayload(body, isUpdate) {
  const fields = Object.keys(partFields).filter(field => !isUpdate || Object.hasOwn(body, field));
  if (!fields.length) throw new InputError('Masukkan perubahan sparepart.');
  const values = fields.map(field => partFields[field](body[field]));
  const stock = isUpdate ? null : integer(body.stock ?? 0, 'Stok awal');
  const imageValue = fields.includes('image') ? values[fields.indexOf('image')] : null;
  return { fields, values, stock, imageValue };
}

async function partWrite(db, parsed, id) {
  const { fields, values, stock, imageValue } = parsed;
  if (id) {
    const assignments = fields.map(field => field + ' = ?').join(', ');
    const result = await db.prepare('UPDATE parts SET ' + assignments + ' WHERE id = ?').bind(...values, id).run();
    if (result?.meta?.changes === 0) {
      throw new InputError('Sparepart tidak ditemukan.', 404);
    }
    if (imageValue) {
      await db.batch(primaryImageStatements(db, id, imageValue));
    } else if (imageValue !== null) {
      await db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ?').bind(id).run();
    }
    return { ok: true, id };
  }
  id = crypto.randomUUID();
  const marks = [...fields, 'id', 'stock'].map(() => '?').join(',');
  const statements = [db.prepare('INSERT INTO parts(' + fields.join(',') + ',id,stock) VALUES(' + marks + ')').bind(...values, id, stock)];
  if (imageValue) statements.push(...primaryImageStatements(db, id, imageValue));
  await db.batch(statements);
  return { ok: true, id };
}

async function deletePart(db, id) {
  const part = await db.prepare('SELECT id,name FROM parts WHERE id = ?').bind(id).first();
  if (!part) throw new InputError('Sparepart tidak ditemukan.', 404);
  const usage = await db.prepare('SELECT COUNT(*) AS n FROM transaction_items WHERE partId = ?').bind(id).first();
  let orderUsage = { n: 0 };
  try {
    orderUsage = await db.prepare('SELECT COUNT(*) AS n FROM member_order_items WHERE partId = ?').bind(id).first() || { n: 0 };
  } catch {}
  if (usage.n > 0 || orderUsage.n > 0) {
    await db.prepare('UPDATE parts SET active = 0 WHERE id = ?').bind(id).run();
    return { ok: true, mode: 'archived' };
  }
  try {
    await db.batch([
      db.prepare('DELETE FROM product_images WHERE partId = ?').bind(id),
      db.prepare('DELETE FROM parts WHERE id = ?').bind(id)
    ]);
  } catch (error) {
    const raced = await db.prepare('SELECT COUNT(*) AS n FROM transaction_items WHERE partId = ?').bind(id).first();
    if (!raced.n) throw error;
    await db.prepare('UPDATE parts SET active = 0 WHERE id = ?').bind(id).run();
    return { ok: true, mode: 'archived' };
  }
  return { ok: true, mode: 'deleted' };
}

async function restorePart(db, id) {
  const result = await db.prepare('UPDATE parts SET active = 1 WHERE id = ?').bind(id).run();
  if (result.meta.changes === 0) throw new InputError('Sparepart tidak ditemukan.', 404);
  return { ok: true };
}

/* ---------- CRUD 2: Kategori ---------- */
function categoryImage(value) {
  const path = stringField(value, 'Gambar kategori', 250);
  if (path && !getImage(path)) throw new InputError('Pilih gambar dari katalog.');
  return path;
}
async function createCategory(db, body) {
  const name = stringField(body.name, 'Nama kategori', 60, true);
  const description = stringField(body.description ?? '', 'Deskripsi kategori', 200);
  const image = categoryImage(body.image ?? '');
  const id = crypto.randomUUID();
  await db.prepare(`INSERT INTO categories(id,name,description,image,sortOrder)
    VALUES(?,?,?,?,COALESCE((SELECT MAX(sortOrder) + 1 FROM categories),0))`)
    .bind(id, name, description, image).run();
  return { ok: true, id };
}
async function updateCategory(db, id, body) {
  const current = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Kategori tidak ditemukan.', 404);
  const assignments = [];
  const values = [];
  let renamedTo = null;
  if (Object.hasOwn(body, 'name')) {
    const name = stringField(body.name, 'Nama kategori', 60, true);
    if (name !== current.name) renamedTo = name;
    assignments.push('name = ?'); values.push(name);
  }
  if (Object.hasOwn(body, 'description')) { assignments.push('description = ?'); values.push(stringField(body.description ?? '', 'Deskripsi kategori', 200)); }
  if (Object.hasOwn(body, 'image')) { assignments.push('image = ?'); values.push(categoryImage(body.image ?? '')); }
  if (Object.hasOwn(body, 'sortOrder')) { assignments.push('sortOrder = ?'); values.push(integer(body.sortOrder ?? 0, 'Urutan', 0, 1000)); }
  if (!assignments.length) throw new InputError('Masukkan perubahan kategori.');
  const statements = [db.prepare('UPDATE categories SET ' + assignments.join(', ') + ' WHERE id = ?').bind(...values, id)];
  if (renamedTo) statements.push(db.prepare('UPDATE parts SET category = ? WHERE category = ?').bind(renamedTo, current.name));
  await db.batch(statements);
  return { ok: true, renamed: Boolean(renamedTo) };
}
async function deleteCategory(db, id, moveTo) {
  const current = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Kategori tidak ditemukan.', 404);
  const total = await db.prepare('SELECT COUNT(*) AS n FROM categories').first();
  if (total.n <= 1) throw new InputError('Minimal satu kategori harus tersisa.', 409);
  const used = await db.prepare('SELECT COUNT(*) AS n FROM parts WHERE category = ?').bind(current.name).first();
  if (used.n > 0) {
    if (!moveTo) {
      throw new InputError('Kategori masih dipakai ' + used.n + ' sparepart. Pilih kategori tujuan untuk memindahkan produknya.', 409);
    }
    const target = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(moveTo).first();
    if (!target || target.id === id) throw new InputError('Kategori tujuan pemindahan tidak valid.', 400);
    await db.batch([
      db.prepare('UPDATE parts SET category = ? WHERE category = ?').bind(target.name, current.name),
      db.prepare('DELETE FROM categories WHERE id = ?').bind(id)
    ]);
    return { ok: true, moved: used.n };
  }
  await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return { ok: true, moved: 0 };
}

/* ---------- CRUD 3: Pemasok (Suppliers) ---------- */
function parseSupplierPayload(body, isUpdate = false) {
  const payload = {};
  if (!isUpdate || Object.hasOwn(body, 'name')) payload.name = stringField(body.name, 'Nama pemasok', 120, true);
  if (!isUpdate || Object.hasOwn(body, 'contact')) payload.contact = stringField(body.contact ?? '', 'Kontak pemasok', 160);
  if (!Object.keys(payload).length) throw new InputError('Masukkan perubahan pemasok.');
  return payload;
}
async function createSupplier(db, parsed) {
  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO suppliers(id,name,contact) VALUES(?,?,?)').bind(id, parsed.name, parsed.contact).run();
  return { ok: true, id };
}
async function updateSupplier(db, id, parsed) {
  const current = await db.prepare('SELECT * FROM suppliers WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Pemasok tidak ditemukan.', 404);
  const name = parsed.name ?? current.name;
  const contact = parsed.contact ?? current.contact;
  const statements = [db.prepare('UPDATE suppliers SET name = ?, contact = ? WHERE id = ?').bind(name, contact, id)];
  if (name !== current.name) {
    statements.push(db.prepare("UPDATE transactions SET party = ? WHERE type = 'in' AND party = ?").bind(name, current.name));
  }
  await db.batch(statements);
  return { ok: true, id };
}
async function deleteSupplier(db, id) {
  const current = await db.prepare('SELECT * FROM suppliers WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Pemasok tidak ditemukan.', 404);
  await db.prepare('DELETE FROM suppliers WHERE id = ?').bind(id).run();
  return { ok: true };
}

/* ---------- CRUD 4: Pengguna (Users) ---------- */
async function listUsers(db) {
  const rows = await db.prepare(
    `SELECT u.id, u.username, u.fullName, u.email, u.roleId, u.active, u.createdAt,
            r.code AS roleCode, r.name AS roleName
     FROM users u
     JOIN roles r ON r.id = u.roleId
     ORDER BY r.isSystem DESC, u.createdAt ASC`
  ).all();
  return {
    users: (rows?.results || []).map(row => ({ ...row, active: Boolean(row.active) }))
  };
}
async function createUser(db, body) {
  const username = stringField(body.username, 'Username', 40, true).toLowerCase();
  if (!/^[a-z0-9_.-]{3,40}$/.test(username)) {
    throw new InputError('Username harus 3-40 karakter huruf kecil, angka, titik, atau garis bawah.');
  }
  const fullName = stringField(body.fullName, 'Nama lengkap', 100, true);
  const email = stringField(body.email, 'Email', 120, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError('Format email tidak valid.');
  const password = stringField(body.password, 'Kata sandi', 120, true);
  if (password.length < 6) throw new InputError('Kata sandi minimal 6 karakter.');
  const roleId = stringField(body.roleId, 'Role pengguna', 60, true);
  const role = await db.prepare('SELECT id FROM roles WHERE id = ?').bind(roleId).first();
  if (!role) throw new InputError('Role tidak ditemukan.', 404);
  const active = body.active === false || body.active === 0 ? 0 : 1;

  const id = 'user-' + crypto.randomUUID();
  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  await db.prepare(
    'INSERT INTO users(id, username, fullName, email, passwordSalt, passwordHash, roleId, active) VALUES(?,?,?,?,?,?,?,?)'
  ).bind(id, username, fullName, email, salt, hash, roleId, active).run();
  return { ok: true, id };
}
async function updateUser(db, id, body, actor) {
  const current = await db.prepare(
    'SELECT u.*, r.code AS roleCode FROM users u JOIN roles r ON r.id = u.roleId WHERE u.id = ?'
  ).bind(id).first();
  if (!current) throw new InputError('Pengguna tidak ditemukan.', 404);

  const assignments = [];
  const values = [];
  if (Object.hasOwn(body, 'fullName')) {
    assignments.push('fullName = ?');
    values.push(stringField(body.fullName, 'Nama lengkap', 100, true));
  }
  if (Object.hasOwn(body, 'email')) {
    const email = stringField(body.email, 'Email', 120, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError('Format email tidak valid.');
    assignments.push('email = ?');
    values.push(email);
  }
  let nextRoleId = current.roleId;
  if (Object.hasOwn(body, 'roleId')) {
    nextRoleId = stringField(body.roleId, 'Role pengguna', 60, true);
    const role = await db.prepare('SELECT id, code FROM roles WHERE id = ?').bind(nextRoleId).first();
    if (!role) throw new InputError('Role tidak ditemukan.', 404);
    assignments.push('roleId = ?');
    values.push(nextRoleId);
  }
  let nextActive = current.active;
  if (Object.hasOwn(body, 'active')) {
    nextActive = body.active ? 1 : 0;
    if (actor?.user?.id === id && !nextActive) {
      throw new InputError('Anda tidak dapat menonaktifkan akun yang sedang Anda gunakan.', 409);
    }
    assignments.push('active = ?');
    values.push(nextActive);
  }
  if (body.password) {
    const password = stringField(body.password, 'Kata sandi baru', 120, true);
    if (password.length < 6) throw new InputError('Kata sandi minimal 6 karakter.');
    const salt = randomHex(16);
    const hash = await hashPassword(password, salt);
    assignments.push('passwordSalt = ?', 'passwordHash = ?');
    values.push(salt, hash);
  }
  if (!assignments.length) throw new InputError('Masukkan perubahan pengguna.');

  if (current.roleCode === 'admin' && (nextRoleId !== current.roleId || !nextActive)) {
    const admins = await db.prepare(
      "SELECT COUNT(*) AS n FROM users u JOIN roles r ON r.id = u.roleId WHERE r.code = 'admin' AND u.active = 1 AND u.id != ?"
    ).bind(id).first();
    if (!admins || Number(admins.n) === 0) {
      throw new InputError('Minimal satu akun Administrator aktif harus tetap ada.', 409);
    }
  }
  await db.prepare('UPDATE users SET ' + assignments.join(', ') + ' WHERE id = ?').bind(...values, id).run();
  if (!nextActive) {
    await db.prepare('DELETE FROM sessions WHERE userId = ?').bind(id).run();
  }
  return { ok: true, id };
}
async function deleteUser(db, id, actor) {
  if (actor?.user?.id === id) throw new InputError('Anda tidak dapat menghapus akun yang sedang digunakan.', 409);
  const current = await db.prepare(
    'SELECT u.id, r.code AS roleCode FROM users u JOIN roles r ON r.id = u.roleId WHERE u.id = ?'
  ).bind(id).first();
  if (!current) throw new InputError('Pengguna tidak ditemukan.', 404);
  if (current.roleCode === 'admin') {
    const admins = await db.prepare(
      "SELECT COUNT(*) AS n FROM users u JOIN roles r ON r.id = u.roleId WHERE r.code = 'admin' AND u.active = 1 AND u.id != ?"
    ).bind(id).first();
    if (!admins || Number(admins.n) === 0) {
      throw new InputError('Minimal satu akun Administrator aktif harus tetap ada.', 409);
    }
  }
  await db.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
  return { ok: true };
}

/* ---------- CRUD 5: Role & Pengelolaan Matriks RBAC ---------- */
async function listRoles(db) {
  const [rolesRes, permsRes, countsRes] = await db.batch([
    db.prepare('SELECT * FROM roles ORDER BY isSystem DESC, createdAt ASC'),
    db.prepare('SELECT * FROM role_permissions'),
    db.prepare('SELECT roleId, COUNT(*) AS n FROM users GROUP BY roleId')
  ]);
  const counts = new Map((countsRes?.results || []).map(r => [r.roleId, Number(r.n)]));
  const permsByRole = new Map();
  for (const row of permsRes?.results || []) {
    if (!permsByRole.has(row.roleId)) permsByRole.set(row.roleId, []);
    permsByRole.get(row.roleId).push(row);
  }
  return {
    modules: RBAC_MODULES.map(code => ({ code, label: MODULE_LABELS[code] })),
    roles: (rolesRes?.results || []).map(role => ({
      ...role,
      isSystem: Boolean(role.isSystem),
      userCount: counts.get(role.id) || 0,
      permissions: buildPermissionMap(permsByRole.get(role.id) || [])
    }))
  };
}
function permissionStatements(db, roleId, permissionsObj, isAdminRole = false) {
  const statements = [];
  for (const mod of RBAC_MODULES) {
    const entry = permissionsObj?.[mod] || {};
    let canCreate = entry.canCreate ? 1 : 0;
    let canRead = entry.canRead ? 1 : 0;
    let canUpdate = entry.canUpdate ? 1 : 0;
    let canDelete = entry.canDelete ? 1 : 0;
    if (isAdminRole && (mod === 'rbac' || mod === 'users')) {
      canRead = 1;
      canUpdate = 1;
    }
    statements.push(
      db.prepare(
        `INSERT INTO role_permissions(roleId, module, canCreate, canRead, canUpdate, canDelete)
         VALUES(?,?,?,?,?,?)
         ON CONFLICT(roleId, module) DO UPDATE SET
           canCreate = excluded.canCreate,
           canRead = excluded.canRead,
           canUpdate = excluded.canUpdate,
           canDelete = excluded.canDelete`
      ).bind(roleId, mod, canCreate, canRead, canUpdate, canDelete)
    );
  }
  return statements;
}
async function createRole(db, body) {
  const code = stringField(body.code, 'Kode role', 30, true).toLowerCase();
  if (!/^[a-z0-9_-]{2,30}$/.test(code)) throw new InputError('Kode role harus 2-30 karakter huruf kecil, angka, atau tanda hubung.');
  const name = stringField(body.name, 'Nama role', 60, true);
  const description = stringField(body.description ?? '', 'Deskripsi role', 200);
  const id = 'role-' + crypto.randomUUID();
  const statements = [
    db.prepare('INSERT INTO roles(id, code, name, description, isSystem) VALUES(?,?,?,?,0)').bind(id, code, name, description),
    ...permissionStatements(db, id, body.permissions || {}, false)
  ];
  await db.batch(statements);
  return { ok: true, id };
}
async function updateRole(db, id, body) {
  const current = await db.prepare('SELECT * FROM roles WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Role tidak ditemukan.', 404);
  const name = Object.hasOwn(body, 'name') ? stringField(body.name, 'Nama role', 60, true) : current.name;
  const description = Object.hasOwn(body, 'description') ? stringField(body.description ?? '', 'Deskripsi role', 200) : current.description;
  const statements = [
    db.prepare('UPDATE roles SET name = ?, description = ? WHERE id = ?').bind(name, description, id)
  ];
  if (body.permissions && typeof body.permissions === 'object') {
    statements.push(...permissionStatements(db, id, body.permissions, current.code === 'admin'));
  }
  await db.batch(statements);
  return { ok: true, id };
}
async function deleteRole(db, id) {
  const current = await db.prepare('SELECT * FROM roles WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Role tidak ditemukan.', 404);
  if (current.isSystem) throw new InputError('Role bawaan sistem tidak dapat dihapus.', 409);
  const used = await db.prepare('SELECT COUNT(*) AS n FROM users WHERE roleId = ?').bind(id).first();
  if (used && Number(used.n) > 0) {
    throw new InputError(`Role masih digunakan oleh ${used.n} pengguna. Pindahkan role pengguna terlebih dahulu.`, 409);
  }
  await db.prepare('DELETE FROM roles WHERE id = ?').bind(id).run();
  return { ok: true };
}

/* ---------- CRUD 6A: Wishlist Member ---------- */
async function listWishlists(db, actor) {
  const isStaff = actor.user.roleCode !== 'member';
  const stmt = isStaff
    ? db.prepare(
        `SELECT w.*, p.code AS partCode, p.name AS partName, p.category, p.price, p.stock, p.minStock, p.image, u.fullName AS userName
         FROM wishlists w
         JOIN parts p ON p.id = w.partId
         JOIN users u ON u.id = w.userId
         ORDER BY w.createdAt DESC`
      )
    : db.prepare(
        `SELECT w.*, p.code AS partCode, p.name AS partName, p.category, p.price, p.stock, p.minStock, p.image
         FROM wishlists w
         JOIN parts p ON p.id = w.partId
         WHERE w.userId = ?
         ORDER BY w.createdAt DESC`
      ).bind(actor.user.id);
  const res = await stmt.all();
  return { wishlists: res?.results || [] };
}
async function createWishlist(db, body, actor) {
  const partId = stringField(body.partId, 'Sparepart', 100, true);
  const note = stringField(body.note ?? '', 'Catatan simpan', 200);
  const part = await db.prepare('SELECT id FROM parts WHERE id = ? AND active = 1').bind(partId).first();
  if (!part) throw new InputError('Sparepart tidak ditemukan.', 404);
  const existing = await db.prepare('SELECT id FROM wishlists WHERE userId = ? AND partId = ?').bind(actor.user.id, partId).first();
  if (existing) {
    await db.prepare('UPDATE wishlists SET note = ? WHERE id = ?').bind(note, existing.id).run();
    return { ok: true, id: existing.id, updated: true };
  }
  const id = 'wl-' + crypto.randomUUID();
  await db.prepare('INSERT INTO wishlists(id, userId, partId, note) VALUES(?,?,?,?)').bind(id, actor.user.id, partId, note).run();
  return { ok: true, id };
}
async function updateWishlist(db, id, body, actor) {
  const row = await db.prepare('SELECT * FROM wishlists WHERE id = ?').bind(id).first();
  if (!row) throw new InputError('Item wishlist tidak ditemukan.', 404);
  if (actor.user.roleCode === 'member' && row.userId !== actor.user.id) {
    throw new InputError('Anda hanya dapat mengubah wishlist milik sendiri.', 403);
  }
  const note = stringField(body.note ?? '', 'Catatan simpan', 200);
  await db.prepare('UPDATE wishlists SET note = ? WHERE id = ?').bind(note, id).run();
  return { ok: true, id };
}
async function deleteWishlist(db, id, actor) {
  const row = await db.prepare('SELECT * FROM wishlists WHERE id = ?').bind(id).first();
  if (!row) throw new InputError('Item wishlist tidak ditemukan.', 404);
  if (actor.user.roleCode === 'member' && row.userId !== actor.user.id) {
    throw new InputError('Anda hanya dapat menghapus wishlist milik sendiri.', 403);
  }
  await db.prepare('DELETE FROM wishlists WHERE id = ?').bind(id).run();
  return { ok: true };
}

/* ---------- CRUD 6B: Pesanan Member, Pembayaran & Persetujuan Manajer/Admin ---------- */
const PAYMENT_METHODS = ['transfer_bca', 'qris', 'ewallet_dana', 'cod_bengkel'];
const PAYMENT_STATUSES = ['unpaid', 'waiting_verification', 'paid', 'failed', 'refunded'];
const DELIVERY_METHODS = ['pickup', 'courier'];
const COURIER_FEE = 15000;

function calcShippingFee(deliveryMethod) {
  return deliveryMethod === 'courier' ? COURIER_FEE : 0;
}
function nowWibString() {
  return new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19);
}

async function listOrders(db, actor) {
  const isStaff = actor.user.roleCode !== 'member';
  const ordersStmt = isStaff
    ? db.prepare('SELECT * FROM member_orders ORDER BY createdAt DESC, rowid DESC')
    : db.prepare('SELECT * FROM member_orders WHERE userId = ? ORDER BY createdAt DESC, rowid DESC').bind(actor.user.id);
  const [ordersRes, itemsRes] = await db.batch([
    ordersStmt,
    db.prepare('SELECT * FROM member_order_items ORDER BY rowid ASC')
  ]);
  const orders = (ordersRes?.results || []).map(o => ({ ...o, items: [] }));
  const byId = new Map(orders.map(o => [o.id, o]));
  for (const item of itemsRes?.results || []) {
    const order = byId.get(item.orderId);
    if (order) order.items.push(item);
  }
  return { orders };
}
async function createOrder(db, body, actor) {
  const isStaff = actor.user.roleCode !== 'member';
  const customerName = Object.hasOwn(body, 'customerName') && String(body.customerName ?? '').trim()
    ? stringField(body.customerName, 'Nama pelanggan', 100, true)
    : actor.user.fullName;
  const motorInfo = stringField(body.motorInfo ?? '', 'Tipe & tahun motor', 160, true);
  const notes = stringField(body.notes ?? '', 'Catatan pesanan', 300);

  const deliveryMethod = Object.hasOwn(body, 'deliveryMethod')
    ? stringField(body.deliveryMethod, 'Metode pengambilan', 30, true)
    : 'pickup';
  if (!DELIVERY_METHODS.includes(deliveryMethod)) {
    throw new InputError('Pilih metode Ambil di Bengkel atau Kurir Lokal.');
  }
  const shippingAddress = Object.hasOwn(body, 'shippingAddress')
    ? stringField(body.shippingAddress ?? '', 'Alamat pengiriman', 240, deliveryMethod === 'courier')
    : (deliveryMethod === 'courier' ? (() => { throw new InputError('Masukkan alamat lengkap pengiriman.'); })() : '');
  const shippingFee = calcShippingFee(deliveryMethod);

  const paymentMethod = Object.hasOwn(body, 'paymentMethod')
    ? stringField(body.paymentMethod, 'Metode pembayaran', 30, true)
    : 'transfer_bca';
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new InputError('Metode pembayaran tidak valid.');
  }
  const paymentProof = Object.hasOwn(body, 'paymentProof')
    ? stringField(body.paymentProof ?? '', 'Bukti atau referensi pembayaran', 200)
    : '';
  const payNow = Boolean(body.payNow) || Boolean(paymentProof);

  const initialStatus = isStaff && Object.hasOwn(body, 'status')
    ? stringField(body.status, 'Status pesanan', 30, true)
    : 'pending';
  if (!['pending', 'approved'].includes(initialStatus)) {
    throw new InputError('Status awal pesanan hanya boleh Menunggu atau Disetujui.');
  }
  const reviewNote = isStaff && Object.hasOwn(body, 'reviewNote')
    ? stringField(body.reviewNote ?? '', 'Catatan persetujuan', 300)
    : '';
  const reviewedBy = initialStatus === 'approved' ? actor.user.fullName : '';

  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
    throw new InputError('Pilih 1 sampai 20 item sparepart.');
  }
  const normalizedItems = body.items.map(line => ({
    partId: stringField(line?.partId, 'Sparepart', 100, true),
    quantity: integer(line?.quantity, 'Jumlah', 1, 1000)
  }));
  if (new Set(normalizedItems.map(i => i.partId)).size !== normalizedItems.length) {
    throw new InputError('Gabungkan item sparepart yang sama.');
  }
  let subtotal = 0;
  const resolved = [];
  for (const line of normalizedItems) {
    const part = await db.prepare('SELECT id, code, name, price, stock, active FROM parts WHERE id = ?').bind(line.partId).first();
    if (!part || !part.active) throw new InputError('Sparepart tidak tersedia.', 404);
    if (line.quantity > part.stock) {
      throw new InputError(`Stok ${part.name} tidak mencukupi (tersedia ${part.stock} unit).`, 409);
    }
    subtotal += part.price * line.quantity;
    resolved.push({ ...part, quantity: line.quantity });
  }
  const total = subtotal + shippingFee;

  let paymentStatus = 'unpaid';
  let paymentAmount = 0;
  let paidAt = '';
  if (isStaff && Object.hasOwn(body, 'paymentStatus') && PAYMENT_STATUSES.includes(body.paymentStatus)) {
    paymentStatus = body.paymentStatus;
    if (paymentStatus === 'paid' || paymentStatus === 'waiting_verification') {
      paymentAmount = total;
      paidAt = nowWibString();
    }
  } else if (payNow) {
    if (paymentMethod !== 'cod_bengkel' && !paymentProof) {
      throw new InputError('Masukkan nama pengirim atau nomor referensi pembayaran.');
    }
    paymentStatus = 'waiting_verification';
    paymentAmount = total;
    paidAt = nowWibString();
  }

  const id = 'ord-' + crypto.randomUUID();
  const orderCode = 'ORD-' + new Date().toISOString().slice(0, 10).replaceAll('-', '') + '-' + randomHex(2).toUpperCase();
  const statements = [
    db.prepare(
      `INSERT INTO member_orders(
         id, orderCode, userId, customerName, motorInfo, notes, status, reviewedBy, reviewNote,
         deliveryMethod, shippingAddress, shippingFee, paymentMethod, paymentStatus, paymentProof, paymentAmount, paidAt, total
       ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      id, orderCode, actor.user.id, customerName, motorInfo, notes, initialStatus, reviewedBy, reviewNote,
      deliveryMethod, shippingAddress, shippingFee, paymentMethod, paymentStatus, paymentProof, paymentAmount, paidAt, total
    )
  ];
  for (const item of resolved) {
    statements.push(
      db.prepare(
        'INSERT INTO member_order_items(id, orderId, partId, code, name, quantity, unitPrice) VALUES(?,?,?,?,?,?,?)'
      ).bind('ori-' + crypto.randomUUID(), id, item.id, item.code, item.name, item.quantity, item.price)
    );
  }
  await db.batch(statements);
  return { ok: true, id, orderCode, total, paymentStatus };
}
async function updateOrder(db, id, body, actor) {
  const order = await db.prepare('SELECT * FROM member_orders WHERE id = ?').bind(id).first();
  if (!order) throw new InputError('Pesanan tidak ditemukan.', 404);

  const isMember = actor.user.roleCode === 'member';
  if (isMember) {
    if (order.userId !== actor.user.id) throw new InputError('Anda hanya dapat mengubah pesanan milik sendiri.', 403);
    if (body.action === 'pay') {
      if (!['pending', 'approved'].includes(order.status)) {
        throw new InputError('Pesanan yang dibatalkan, ditolak, atau sudah selesai tidak dapat dibayar.', 409);
      }
      if (order.paymentStatus === 'paid') {
        throw new InputError('Pembayaran pesanan ini sudah terverifikasi lunas.', 409);
      }
      const paymentMethod = Object.hasOwn(body, 'paymentMethod')
        ? stringField(body.paymentMethod, 'Metode pembayaran', 30, true)
        : (order.paymentMethod || 'transfer_bca');
      if (!PAYMENT_METHODS.includes(paymentMethod)) throw new InputError('Metode pembayaran tidak valid.');
      const paymentProof = stringField(
        body.paymentProof ?? '',
        'Bukti atau nomor referensi pembayaran',
        200,
        paymentMethod !== 'cod_bengkel'
      ) || 'Konfirmasi bayar di kasir bengkel';
      const paidAt = nowWibString();
      await db.prepare(
        `UPDATE member_orders
         SET paymentMethod = ?, paymentStatus = 'waiting_verification', paymentProof = ?, paymentAmount = ?, paidAt = ?, updatedAt = CURRENT_TIMESTAMP
         WHERE id = ?`
      ).bind(paymentMethod, paymentProof, order.total, paidAt, id).run();
      return { ok: true, id, paymentStatus: 'waiting_verification', paymentMethod, paidAt };
    }
    if (order.status !== 'pending') throw new InputError('Pesanan yang sudah diproses tidak dapat diubah.', 409);
    if (body.status === 'cancelled') {
      await db.prepare(
        "UPDATE member_orders SET status = 'cancelled', updatedAt = CURRENT_TIMESTAMP WHERE id = ?"
      ).bind(id).run();
      return { ok: true, id, status: 'cancelled' };
    }
    const motorInfo = Object.hasOwn(body, 'motorInfo') ? stringField(body.motorInfo, 'Tipe & tahun motor', 160, true) : order.motorInfo;
    const notes = Object.hasOwn(body, 'notes') ? stringField(body.notes ?? '', 'Catatan pesanan', 300) : order.notes;
    const deliveryMethod = Object.hasOwn(body, 'deliveryMethod') ? stringField(body.deliveryMethod, 'Metode pengambilan', 30, true) : (order.deliveryMethod || 'pickup');
    if (!DELIVERY_METHODS.includes(deliveryMethod)) throw new InputError('Metode pengambilan tidak valid.');
    const shippingAddress = Object.hasOwn(body, 'shippingAddress')
      ? stringField(body.shippingAddress ?? '', 'Alamat pengiriman', 240, deliveryMethod === 'courier')
      : (order.shippingAddress || '');
    const shippingFee = calcShippingFee(deliveryMethod);
    const statements = [];
    let total = order.total;
    if (Object.hasOwn(body, 'quantity')) {
      const itemsRes = await db.prepare('SELECT * FROM member_order_items WHERE orderId = ? ORDER BY rowid ASC').bind(id).all();
      const allItems = itemsRes?.results || [];
      const firstItem = allItems[0];
      if (firstItem) {
        const qty = integer(body.quantity, 'Jumlah unit', 1, 1000);
        const part = await db.prepare('SELECT stock, price FROM parts WHERE id = ?').bind(firstItem.partId).first();
        if (part && qty > part.stock) throw new InputError(`Stok tidak mencukupi (tersedia ${part.stock} unit).`, 409);
        const unitPrice = part ? part.price : firstItem.unitPrice;
        const restTotal = allItems.slice(1).reduce((s, it) => s + Number(it.unitPrice) * Number(it.quantity), 0);
        total = unitPrice * qty + restTotal + shippingFee;
        statements.push(db.prepare('UPDATE member_order_items SET quantity = ?, unitPrice = ? WHERE id = ?').bind(qty, unitPrice, firstItem.id));
      }
    } else if (Object.hasOwn(body, 'deliveryMethod')) {
      const prevFee = Number(order.shippingFee || 0);
      total = Math.max(0, Number(order.total || 0) - prevFee) + shippingFee;
    }
    statements.push(
      db.prepare('UPDATE member_orders SET motorInfo = ?, notes = ?, deliveryMethod = ?, shippingAddress = ?, shippingFee = ?, total = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?')
        .bind(motorInfo, notes, deliveryMethod, shippingAddress, shippingFee, total, id)
    );
    await db.batch(statements);
    return { ok: true, id };
  }

  // Pengaturan & persetujuan penuh oleh Manajer/Owner atau Admin
  const allowedStatuses = ['pending', 'approved', 'rejected', 'completed', 'cancelled'];
  let nextStatus = Object.hasOwn(body, 'status') ? stringField(body.status, 'Status pesanan', 30, true) : order.status;
  if (!allowedStatuses.includes(nextStatus)) throw new InputError('Status pesanan tidak valid.');
  const customerName = Object.hasOwn(body, 'customerName') ? stringField(body.customerName, 'Nama pelanggan', 100, true) : order.customerName;
  const motorInfo = Object.hasOwn(body, 'motorInfo') ? stringField(body.motorInfo, 'Tipe & tahun motor', 160, true) : order.motorInfo;
  const notes = Object.hasOwn(body, 'notes') ? stringField(body.notes ?? '', 'Catatan pesanan', 300) : order.notes;
  const reviewNote = Object.hasOwn(body, 'reviewNote') ? stringField(body.reviewNote ?? '', 'Catatan persetujuan', 300) : order.reviewNote;
  const deliveryMethod = Object.hasOwn(body, 'deliveryMethod') ? stringField(body.deliveryMethod, 'Metode pengambilan', 30, true) : (order.deliveryMethod || 'pickup');
  if (!DELIVERY_METHODS.includes(deliveryMethod)) throw new InputError('Metode pengambilan tidak valid.');
  const shippingAddress = Object.hasOwn(body, 'shippingAddress') ? stringField(body.shippingAddress ?? '', 'Alamat pengiriman', 240) : (order.shippingAddress || '');
  const shippingFee = Object.hasOwn(body, 'deliveryMethod') ? calcShippingFee(deliveryMethod) : Number(order.shippingFee || 0);

  const paymentMethod = Object.hasOwn(body, 'paymentMethod') ? stringField(body.paymentMethod, 'Metode pembayaran', 30, true) : (order.paymentMethod || 'transfer_bca');
  if (!PAYMENT_METHODS.includes(paymentMethod)) throw new InputError('Metode pembayaran tidak valid.');
  const paymentStatus = Object.hasOwn(body, 'paymentStatus') ? stringField(body.paymentStatus, 'Status pembayaran', 30, true) : (order.paymentStatus || 'unpaid');
  if (!PAYMENT_STATUSES.includes(paymentStatus)) throw new InputError('Status pembayaran tidak valid.');
  const paymentProof = Object.hasOwn(body, 'paymentProof') ? stringField(body.paymentProof ?? '', 'Referensi pembayaran', 200) : (order.paymentProof || '');

  if (paymentStatus === 'paid' && !Object.hasOwn(body, 'status') && order.status === 'pending') {
    nextStatus = 'approved';
  }

  const statements = [];
  let total = order.total;
  let effectiveItems = null;

  if (Object.hasOwn(body, 'items')) {
    if (order.status === 'completed') {
      throw new InputError('Item pada pesanan yang sudah selesai tidak dapat diubah lagi.', 409);
    }
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
      throw new InputError('Pilih 1 sampai 20 item sparepart.');
    }
    const normalizedItems = body.items.map(line => ({
      partId: stringField(line?.partId, 'Sparepart', 100, true),
      quantity: integer(line?.quantity, 'Jumlah', 1, 1000)
    }));
    if (new Set(normalizedItems.map(i => i.partId)).size !== normalizedItems.length) {
      throw new InputError('Gabungkan item sparepart yang sama.');
    }
    let subtotal = 0;
    effectiveItems = [];
    for (const line of normalizedItems) {
      const part = await db.prepare('SELECT id, code, name, price, stock, active FROM parts WHERE id = ?').bind(line.partId).first();
      if (!part || !part.active) throw new InputError('Sparepart tidak tersedia.', 404);
      if (line.quantity > part.stock) {
        throw new InputError(`Stok ${part.name} tidak mencukupi (tersedia ${part.stock} unit).`, 409);
      }
      subtotal += part.price * line.quantity;
      effectiveItems.push({ partId: part.id, code: part.code, name: part.name, quantity: line.quantity, unitPrice: part.price });
    }
    total = subtotal + shippingFee;
    statements.push(db.prepare('DELETE FROM member_order_items WHERE orderId = ?').bind(id));
    for (const item of effectiveItems) {
      statements.push(
        db.prepare(
          'INSERT INTO member_order_items(id, orderId, partId, code, name, quantity, unitPrice) VALUES(?,?,?,?,?,?,?)'
        ).bind('ori-' + crypto.randomUUID(), id, item.partId, item.code, item.name, item.quantity, item.unitPrice)
      );
    }
  } else if (Object.hasOwn(body, 'deliveryMethod')) {
    const prevFee = Number(order.shippingFee || 0);
    total = Math.max(0, Number(order.total || 0) - prevFee) + shippingFee;
  }

  const paymentAmount = (paymentStatus === 'paid' || paymentStatus === 'waiting_verification')
    ? total
    : (paymentStatus === 'unpaid' ? 0 : Number(order.paymentAmount || 0));
  const paidAt = paymentStatus === 'paid'
    ? (order.paidAt || nowWibString())
    : (paymentStatus === 'unpaid' ? '' : (order.paidAt || ''));

  statements.push(
    db.prepare(
      `UPDATE member_orders
       SET customerName = ?, motorInfo = ?, notes = ?, deliveryMethod = ?, shippingAddress = ?, shippingFee = ?,
           paymentMethod = ?, paymentStatus = ?, paymentProof = ?, paymentAmount = ?, paidAt = ?,
           total = ?, status = ?, reviewedBy = ?, reviewNote = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).bind(
      customerName, motorInfo, notes, deliveryMethod, shippingAddress, shippingFee,
      paymentMethod, paymentStatus, paymentProof, paymentAmount, paidAt,
      total, nextStatus, actor.user.fullName, reviewNote, id
    )
  );

  // Jika pesanan diselesaikan ('completed') dari status selain 'completed', catat sebagai transaksi penjualan dan kurangi stok.
  if (nextStatus === 'completed' && order.status !== 'completed') {
    const orderItems = effectiveItems || (await db.prepare('SELECT * FROM member_order_items WHERE orderId = ?').bind(id).all())?.results || [];
    for (const item of orderItems) {
      const part = await db.prepare('SELECT name, stock FROM parts WHERE id = ?').bind(item.partId).first();
      if (!part || item.quantity > part.stock) {
        throw new InputError(`Stok ${item.name} tidak mencukupi untuk menyelesaikan pesanan (tersedia ${part?.stock ?? 0} unit).`, 409);
      }
    }
    const txId = 'SALE-' + order.orderCode;
    const txDate = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    statements.push(
      db.prepare('INSERT OR IGNORE INTO transactions(id, type, date, party, signature) VALUES(?,?,?,?,?)')
        .bind(txId, 'sale', txDate, customerName, 'order:' + order.id)
    );
    for (const item of orderItems) {
      statements.push(
        db.prepare('INSERT OR IGNORE INTO transaction_items(transactionId, partId, code, name, quantity, unitPrice) VALUES(?,?,?,?,?,?)')
          .bind(txId, item.partId, item.code, item.name, item.quantity, item.unitPrice),
        db.prepare('UPDATE parts SET stock = stock - ? WHERE id = ?').bind(item.quantity, item.partId)
      );
    }
  }
  await db.batch(statements);
  return { ok: true, id, status: nextStatus, paymentStatus, total };
}
async function deleteOrder(db, id, actor) {
  const order = await db.prepare('SELECT * FROM member_orders WHERE id = ?').bind(id).first();
  if (!order) throw new InputError('Pesanan tidak ditemukan.', 404);
  if (actor.user.roleCode === 'member') {
    if (order.userId !== actor.user.id) throw new InputError('Anda hanya dapat menghapus pesanan milik sendiri.', 403);
    if (!['pending', 'cancelled', 'rejected'].includes(order.status)) {
      throw new InputError('Pesanan yang sudah disetujui/selesai tidak dapat dihapus oleh pelanggan.', 409);
    }
  }
  await db.prepare('DELETE FROM member_orders WHERE id = ?').bind(id).run();
  return { ok: true };
}

/* ---------- Galeri foto per produk ---------- */
async function addImage(db, body) {
  const partId = stringField(body.partId, 'Sparepart', 100, true);
  const part = await db.prepare('SELECT id FROM parts WHERE id = ?').bind(partId).first();
  if (!part) throw new InputError('Sparepart tidak ditemukan.', 404);
  const url = getImage(body.url ?? body.image, true);
  const count = await db.prepare('SELECT COUNT(*) AS n FROM product_images WHERE partId = ?').bind(partId).first();
  if (count.n >= 8) throw new InputError('Maksimal 8 foto per sparepart.', 409);
  if (await db.prepare('SELECT id FROM product_images WHERE partId = ? AND url = ?').bind(partId, url).first()) {
    throw new InputError('Foto tersebut sudah ada pada sparepart ini.', 409);
  }
  const id = crypto.randomUUID();
  const isPrimary = count.n === 0 || body.isPrimary === true;
  const statements = [
    db.prepare(`INSERT INTO product_images(id,partId,url,source,isPrimary,sortOrder)
      VALUES(?,?,?,?,?,COALESCE((SELECT MAX(sortOrder) + 1 FROM product_images WHERE partId = ?),0))`)
      .bind(id, partId, url, imageSource(url), isPrimary ? 1 : 0, partId)
  ];
  if (isPrimary) {
    statements.push(db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ? AND id != ?').bind(partId, id));
    statements.push(db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(url, partId));
  }
  await db.batch(statements);
  return { ok: true, id };
}
async function updateImage(db, id, body) {
  const row = await db.prepare('SELECT * FROM product_images WHERE id = ?').bind(id).first();
  if (!row) throw new InputError('Foto tidak ditemukan.', 404);
  if (body.isPrimary === true) {
    await db.batch([
      db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ?').bind(row.partId),
      db.prepare('UPDATE product_images SET isPrimary = 1 WHERE id = ?').bind(id),
      db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(row.url, row.partId)
    ]);
    return { ok: true };
  }
  if (Object.hasOwn(body, 'sortOrder')) {
    await db.prepare('UPDATE product_images SET sortOrder = ? WHERE id = ?')
      .bind(integer(body.sortOrder ?? 0, 'Urutan', 0, 1000), id).run();
    return { ok: true };
  }
  throw new InputError('Tidak ada perubahan foto.');
}
async function deleteImage(db, id, env) {
  const row = await db.prepare('SELECT * FROM product_images WHERE id = ?').bind(id).first();
  if (!row) throw new InputError('Foto tidak ditemukan.', 404);
  await db.prepare('DELETE FROM product_images WHERE id = ?').bind(id).run();
  if (row.isPrimary) {
    const next = await db.prepare('SELECT * FROM product_images WHERE partId = ? ORDER BY sortOrder, rowid LIMIT 1').bind(row.partId).first();
    if (next) {
      await db.batch([
        db.prepare('UPDATE product_images SET isPrimary = 1 WHERE id = ?').bind(next.id),
        db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(next.url, row.partId)
      ]);
    } else {
      await db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind('', row.partId).run();
    }
  }
  if (row.source === 'r2' && env.MEDIA_BUCKET) {
    try { await env.MEDIA_BUCKET.delete(row.url.split('/').pop()); } catch {}
  }
  return { ok: true };
}

/* ---------- Unggahan gambar (Cloudflare R2) ---------- */
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const UPLOAD_TYPES = { 'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg' };
function detectedImageType(bytes) {
  const length = Math.min(12, bytes.byteLength);
  const hex = Array.from(new Uint8Array(bytes, 0, length), byte => byte.toString(16).padStart(2, '0')).join('');
  if (hex.startsWith('89504e470d0a1a0a')) return 'image/png';
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') return 'image/webp';
  return '';
}
async function uploadImage(request, env) {
  const bucket = env.MEDIA_BUCKET;
  if (!bucket || typeof bucket.put !== 'function') {
    throw new InputError('Penyimpanan gambar (R2) belum dikonfigurasi. Tambahkan bucket R2 dengan binding MEDIA_BUCKET pada wrangler.jsonc, atau gunakan gambar dari katalog media.', 503);
  }
  const form = await request.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') throw new InputError('Pilih berkas gambar untuk diunggah.');
  if (!UPLOAD_TYPES[file.type]) throw new InputError('Format gambar harus WebP, PNG, atau JPG.');
  if (!file.size || file.size > MAX_UPLOAD_BYTES) throw new InputError('Ukuran gambar maksimal 2 MB.');
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new InputError('Ukuran gambar maksimal 2 MB.');
  const type = detectedImageType(bytes);
  if (type !== file.type) throw new InputError('Isi berkas tidak cocok dengan format gambar yang dilaporkan.');
  const key = crypto.randomUUID().replaceAll('-', '') + UPLOAD_TYPES[type];
  await bucket.put(key, bytes, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' }
  });
  return { ok: true, url: '/api/media/' + key, source: 'r2' };
}
async function serveMedia(env, key) {
  const bucket = env.MEDIA_BUCKET;
  if (!bucket || typeof bucket.get !== 'function') return reply({ error: 'Penyimpanan gambar belum tersedia.' }, 503);
  if (!/^[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(key)) return reply({ error: 'Berkas tidak ditemukan.' }, 404);
  const object = await bucket.get(key);
  if (!object) return reply({ error: 'Berkas tidak ditemukan.' }, 404);
  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function parseTransactionPayload(body) {
  const id = stringField(body.id, 'ID transaksi', 80, true);
  const { type } = body;
  if (!['in', 'sale'].includes(type)) throw new InputError('Pilih jenis transaksi.');
  const date = isoDate(body.date);
  const party = stringField(body.party, type === 'in' ? 'Pemasok' : 'Pelanggan', 120, type === 'in') || 'Pelanggan umum';
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) throw new InputError('Pilih 1–30 item.');
  const items = body.items.map(line => {
    if (!line || typeof line !== 'object') throw new InputError('Item tidak valid.');
    const partId = stringField(line.partId, 'Sparepart', 100, true);
    const quantity = integer(line.quantity, 'Jumlah', 1, 10000);
    const unitPrice = type === 'in' ? integer(line.unitPrice ?? 0, 'Harga beli') : null;
    return { partId, quantity, unitPrice };
  }).sort((a, b) => a.partId.localeCompare(b.partId));
  if (new Set(items.map(i => i.partId)).size !== items.length) throw new InputError('Gabungkan jumlah item yang sama.');
  return { id, type, date, party, items };
}

async function writeTransaction(db, parsed) {
  const { id, type, date, party, items } = parsed;
  const signature = JSON.stringify({ type, date, party, items });
  const header = db.prepare('INSERT INTO transactions(id,type,date,party,signature) VALUES(?,?,?,?,?)');
  const detail = db.prepare(`INSERT INTO transaction_items(transactionId,partId,code,name,quantity,unitPrice)
    VALUES (?, ?, (SELECT code FROM parts WHERE id = ? AND active = 1),
            (SELECT name FROM parts WHERE id = ?), ?, COALESCE(?, (SELECT price FROM parts WHERE id = ?)))`);
  const adjust = db.prepare('UPDATE parts SET stock = stock + ? WHERE id = ?');
  const batch = [header.bind(id, type, date, party, signature)];
  for (const { partId, quantity, unitPrice } of items) {
    batch.push(detail.bind(id, partId, partId, partId, quantity, unitPrice, partId));
    batch.push(adjust.bind(type === 'in' ? quantity : -quantity, partId));
  }
  try {
    await db.batch(batch);
  } catch (error) {
    const prior = await db.prepare('SELECT signature FROM transactions WHERE id = ?').bind(id).first();
    if (prior?.signature === signature) return { ok: true, id };
    if (prior) throw new InputError('ID transaksi sudah dipakai untuk transaksi lain.', 409);
    throw error;
  }
  return { ok: true, id };
}

export async function handleApi(request, env) {
  try {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    if (!env.DB) return reply({ error: 'Koneksi basis data belum tersedia.' }, 503);
    const db = env.DB;

    if (request.headers.has('Origin') && method !== 'GET' && method !== 'HEAD' && request.headers.get('Origin') !== url.origin) {
      throw new InputError('Asal permintaan tidak valid.', 403);
    }

    // Endpoint Autentikasi Sesi
    if (method === 'POST' && path === '/api/auth/login') return await handleLogin(request, db);
    if (method === 'POST' && path === '/api/auth/register') return await handleRegister(request, db);
    if (method === 'POST' && path === '/api/auth/logout') return await handleLogout(request, db);

    if (method === 'GET' || method === 'HEAD') {
      if (path === '/api/state') return reply(await state(db));
      if (path === '/api/auth') {
        const actor = await resolveActor(request, env, db);
        const rbacActive = actor ? true : await isRbacInitialized(db);
        const required = Boolean(env.ADMIN_TOKEN) || rbacActive;
        return reply({
          required,
          rbacActive,
          ok: required ? Boolean(actor) : true,
          user: actor?.user || null,
          permissions: actor?.permissions || (required ? {} : fullAdminPermissions())
        });
      }
      if (path === '/api/uploads/status') return reply({ available: Boolean(env.MEDIA_BUCKET && typeof env.MEDIA_BUCKET.put === 'function') });
      if (path === '/api/users') {
        await requireAccess(request, env, db, 'users', 'read');
        return reply(await listUsers(db));
      }
      if (path === '/api/roles') {
        await requireAccess(request, env, db, 'rbac', 'read');
        return reply(await listRoles(db));
      }
      if (path === '/api/wishlists') {
        const actor = await requireAccess(request, env, db, 'wishlists', 'read');
        return reply(await listWishlists(db, actor));
      }
      if (path === '/api/orders') {
        const actor = await requireAccess(request, env, db, 'orders', 'read');
        return reply(await listOrders(db, actor));
      }
      const mediaKey = path.match(/^\/api\/media\/([^/]+)$/)?.[1];
      if (mediaKey) return await serveMedia(env, decodeURIComponent(mediaKey));
      return reply({ error: 'Alamat API tidak ditemukan.' }, 404);
    }

    if (method === 'POST' && path === '/api/uploads') {
      await requireAccess(request, env, db, 'parts', 'update');
      return reply(await uploadImage(request, env), 201);
    }

    const partUpdate = method === 'PATCH' && path.match(/^\/api\/parts\/([^/]+)$/)?.[1];
    const partDelete = method === 'DELETE' && path.match(/^\/api\/parts\/([^/]+)$/)?.[1];
    const partRestore = method === 'POST' && path.match(/^\/api\/parts\/([^/]+)\/restore$/)?.[1];
    const categoryUpdate = method === 'PATCH' && path.match(/^\/api\/categories\/([^/]+)$/)?.[1];
    const categoryDelete = method === 'DELETE' && path.match(/^\/api\/categories\/([^/]+)$/)?.[1];
    const supplierUpdate = method === 'PATCH' && path.match(/^\/api\/suppliers\/([^/]+)$/)?.[1];
    const supplierDelete = method === 'DELETE' && path.match(/^\/api\/suppliers\/([^/]+)$/)?.[1];
    const imageUpdate = method === 'PATCH' && path.match(/^\/api\/images\/([^/]+)$/)?.[1];
    const imageDelete = method === 'DELETE' && path.match(/^\/api\/images\/([^/]+)$/)?.[1];
    const userUpdate = method === 'PATCH' && path.match(/^\/api\/users\/([^/]+)$/)?.[1];
    const userDelete = method === 'DELETE' && path.match(/^\/api\/users\/([^/]+)$/)?.[1];
    const roleUpdate = method === 'PATCH' && path.match(/^\/api\/roles\/([^/]+)$/)?.[1];
    const roleDelete = method === 'DELETE' && path.match(/^\/api\/roles\/([^/]+)$/)?.[1];
    const wishlistUpdate = method === 'PATCH' && path.match(/^\/api\/wishlists\/([^/]+)$/)?.[1];
    const wishlistDelete = method === 'DELETE' && path.match(/^\/api\/wishlists\/([^/]+)$/)?.[1];
    const orderUpdate = method === 'PATCH' && path.match(/^\/api\/orders\/([^/]+)$/)?.[1];
    const orderDelete = method === 'DELETE' && path.match(/^\/api\/orders\/([^/]+)$/)?.[1];
    const isCreate = method === 'POST' && [
      '/api/parts', '/api/transactions', '/api/suppliers', '/api/categories', '/api/images',
      '/api/users', '/api/roles', '/api/wishlists', '/api/orders'
    ].includes(path);

    if (!partUpdate && !partDelete && !partRestore && !categoryUpdate && !categoryDelete &&
        !supplierUpdate && !supplierDelete && !imageUpdate && !imageDelete &&
        !userUpdate && !userDelete && !roleUpdate && !roleDelete &&
        !wishlistUpdate && !wishlistDelete && !orderUpdate && !orderDelete && !isCreate) {
      return reply({ error: 'Alamat API tidak ditemukan.' }, 404);
    }

    let body = {};
    if (method !== 'DELETE') {
      if (!request.headers.get('Content-Type')?.includes('application/json')) throw new InputError('Kirim data dalam format JSON.', 415);
      try { body = await request.json(); } catch { throw new InputError('Data JSON tidak valid.'); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('Data tidak valid.');
    }

    // Validasi input dilakukan sebelum kueri basis data agar kegagalan validasi tidak menyentuh DB.
    if (path === '/api/parts') {
      const parsed = parsePartPayload(body, false);
      await requireAccess(request, env, db, 'parts', 'create');
      return reply(await partWrite(db, parsed), 201);
    }
    if (partUpdate) {
      const parsed = parsePartPayload(body, true);
      await requireAccess(request, env, db, 'parts', 'update');
      return reply(await partWrite(db, parsed, decodeURIComponent(partUpdate)));
    }
    if (partDelete) {
      await requireAccess(request, env, db, 'parts', 'delete');
      return reply(await deletePart(db, decodeURIComponent(partDelete)));
    }
    if (partRestore) {
      await requireAccess(request, env, db, 'parts', 'update');
      return reply(await restorePart(db, decodeURIComponent(partRestore)));
    }

    if (path === '/api/categories') {
      await requireAccess(request, env, db, 'categories', 'create');
      return reply(await createCategory(db, body), 201);
    }
    if (categoryUpdate) {
      await requireAccess(request, env, db, 'categories', 'update');
      return reply(await updateCategory(db, decodeURIComponent(categoryUpdate), body));
    }
    if (categoryDelete) {
      await requireAccess(request, env, db, 'categories', 'delete');
      return reply(await deleteCategory(db, decodeURIComponent(categoryDelete), url.searchParams.get('moveTo')));
    }

    if (path === '/api/suppliers') {
      const parsed = parseSupplierPayload(body, false);
      await requireAccess(request, env, db, 'suppliers', 'create');
      return reply(await createSupplier(db, parsed), 201);
    }
    if (supplierUpdate) {
      const parsed = parseSupplierPayload(body, true);
      await requireAccess(request, env, db, 'suppliers', 'update');
      return reply(await updateSupplier(db, decodeURIComponent(supplierUpdate), parsed));
    }
    if (supplierDelete) {
      await requireAccess(request, env, db, 'suppliers', 'delete');
      return reply(await deleteSupplier(db, decodeURIComponent(supplierDelete)));
    }

    if (path === '/api/transactions') {
      const parsed = parseTransactionPayload(body);
      await requireAccess(request, env, db, 'transactions', 'create');
      return reply(await writeTransaction(db, parsed), 201);
    }

    if (path === '/api/images') {
      await requireAccess(request, env, db, 'parts', 'update');
      return reply(await addImage(db, body), 201);
    }
    if (imageUpdate) {
      await requireAccess(request, env, db, 'parts', 'update');
      return reply(await updateImage(db, decodeURIComponent(imageUpdate), body));
    }
    if (imageDelete) {
      await requireAccess(request, env, db, 'parts', 'update');
      return reply(await deleteImage(db, decodeURIComponent(imageDelete), env));
    }

    if (path === '/api/users') {
      await requireAccess(request, env, db, 'users', 'create');
      return reply(await createUser(db, body), 201);
    }
    if (userUpdate) {
      const actor = await requireAccess(request, env, db, 'users', 'update');
      return reply(await updateUser(db, decodeURIComponent(userUpdate), body, actor));
    }
    if (userDelete) {
      const actor = await requireAccess(request, env, db, 'users', 'delete');
      return reply(await deleteUser(db, decodeURIComponent(userDelete), actor));
    }

    if (path === '/api/roles') {
      await requireAccess(request, env, db, 'rbac', 'create');
      return reply(await createRole(db, body), 201);
    }
    if (roleUpdate) {
      await requireAccess(request, env, db, 'rbac', 'update');
      return reply(await updateRole(db, decodeURIComponent(roleUpdate), body));
    }
    if (roleDelete) {
      await requireAccess(request, env, db, 'rbac', 'delete');
      return reply(await deleteRole(db, decodeURIComponent(roleDelete)));
    }

    if (path === '/api/wishlists') {
      const actor = await requireAccess(request, env, db, 'wishlists', 'create');
      return reply(await createWishlist(db, body, actor), 201);
    }
    if (wishlistUpdate) {
      const actor = await requireAccess(request, env, db, 'wishlists', 'update');
      return reply(await updateWishlist(db, decodeURIComponent(wishlistUpdate), body, actor));
    }
    if (wishlistDelete) {
      const actor = await requireAccess(request, env, db, 'wishlists', 'delete');
      return reply(await deleteWishlist(db, decodeURIComponent(wishlistDelete), actor));
    }

    if (path === '/api/orders') {
      const actor = await requireAccess(request, env, db, 'orders', 'create');
      return reply(await createOrder(db, body, actor), 201);
    }
    if (orderUpdate) {
      const actor = await requireAccess(request, env, db, 'orders', 'update');
      return reply(await updateOrder(db, decodeURIComponent(orderUpdate), body, actor));
    }
    if (orderDelete) {
      const actor = await requireAccess(request, env, db, 'orders', 'delete');
      return reply(await deleteOrder(db, decodeURIComponent(orderDelete), actor));
    }

    return reply({ error: 'Alamat API tidak ditemukan.' }, 404);
  } catch (error) {
    if (error instanceof InputError) return reply({ error: error.message }, error.status);
    const message = [error.message, error.cause?.message].join(' ');
    if (/no such table: (categories|product_images|users|roles|wishlists|member_orders)/i.test(message)) {
      return reply({ error: 'Basis data belum dimigrasikan ke versi terbaru. Jalankan migrasi terbaru, lalu coba lagi.' }, 503);
    }
    if (message.includes('stock_available')) return reply({ error: 'Stok tidak mencukupi. Periksa kembali jumlah penjualan.' }, 409);
    if (message.includes('parts.code')) return reply({ error: 'Kode sparepart sudah digunakan.' }, 409);
    if (message.includes('suppliers.name')) return reply({ error: 'Nama pemasok sudah digunakan.' }, 409);
    if (message.includes('categories.name')) return reply({ error: 'Nama kategori sudah digunakan.' }, 409);
    if (message.includes('users.username')) return reply({ error: 'Username sudah terdaftar.' }, 409);
    if (message.includes('users.email')) return reply({ error: 'Email sudah terdaftar.' }, 409);
    if (message.includes('roles.code')) return reply({ error: 'Kode role sudah digunakan.' }, 409);
    if (message.includes('transaction_items.code')) return reply({ error: 'Sparepart tidak ditemukan atau sudah diarsipkan.' }, 400);
    console.error('Kesalahan pada API inventaris:', error.message);
    return reply({ error: 'Basis data tidak dapat memproses permintaan. Coba lagi.' }, 500);
  }
}
