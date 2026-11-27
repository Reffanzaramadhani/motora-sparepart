import { seedDemo } from './seed.mjs';

class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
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
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== value) throw new InputError('Tanggal tidak valid.');
  return value;
}
function getImage(value, required = false) {
  const path = stringField(value,'Lokasi gambar',250,required);
  // Gambar bisa berasal dari katalog statis (/media/…) atau unggahan R2 (/api/media/…).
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

/* ---------- Autentikasi admin (opsional) ----------
   Jika secret ADMIN_TOKEN disetel (mis. `wrangler secret put ADMIN_TOKEN`),
   semua endpoint tulis wajib mengirim header `X-Admin-Token` atau
   `Authorization: Bearer …`. Jika belum disetel, perilaku tetap seperti sebelumnya. */
async function tokenDigest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}
function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index++) diff |= a[index] ^ b[index];
  return diff === 0;
}
async function authorized(request, env) {
  const token = env.ADMIN_TOKEN;
  if (!token) return true;
  const given = request.headers.get('X-Admin-Token') ||
    (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!given) return false;
  return equalBytes(await tokenDigest(given), await tokenDigest(token));
}

async function state(db) {
  // A transactional read gives the balance and ledger from the same snapshot.
  const base = [
    db.prepare('SELECT * FROM parts ORDER BY code COLLATE NOCASE'),
    db.prepare('SELECT id,type,date,party FROM transactions ORDER BY date DESC, createdAt DESC, rowid DESC'),
    db.prepare('SELECT * FROM transaction_items ORDER BY rowid'),
    db.prepare('SELECT * FROM suppliers ORDER BY name COLLATE NOCASE')
  ];
  let partsResult, orders, lines, suppliers, categoriesResult, imagesResult, migrated = true;
  try {
    [partsResult,orders,lines,suppliers,categoriesResult,imagesResult] = await db.batch([...base,
      db.prepare('SELECT * FROM categories ORDER BY sortOrder, name COLLATE NOCASE'),
      db.prepare('SELECT * FROM product_images ORDER BY partId, sortOrder, rowid')
    ]);
  } catch (error) {
    // Migrasi 0001 belum dijalankan: kembalikan bentuk data lama agar katalog tetap hidup.
    if (!/no such table/i.test(String(error.message))) throw error;
    [partsResult,orders,lines,suppliers] = await db.batch(base);
    migrated = false;
  }
  const transactions = orders.results.map(row => ({ ...row, items: [], total: 0 }));
  const byId = new Map(transactions.map(row => [row.id,row]));
  for (const {transactionId,...line} of lines.results) {
    const order = byId.get(transactionId);
    order.items.push(line);
    order.total += line.quantity * line.unitPrice;
  }
  const parts = partsResult.results.map(row => ({...row,active:Boolean(row.active)}));
  const images = migrated
    ? imagesResult.results.map(row => ({...row,isPrimary:Boolean(row.isPrimary)}))
    : [];
  // Foto utama yang belum punya baris galeri tetap tampil sebagai foto pertama.
  for (const part of parts) {
    if (part.image && !images.some(image => image.partId === part.id)) {
      images.push({id:'',partId:part.id,url:part.image,source:'static',isPrimary:true,sortOrder:0});
    }
  }
  const categoryNames = migrated
    ? categoriesResult.results
    : [...new Set(parts.map(part => part.category).filter(Boolean))]
      .sort((a,b) => a.localeCompare(b,'id'))
      .map(name => ({id:'',name,description:'',image:'',sortOrder:0}));
  return {parts,transactions,suppliers:suppliers.results,categories:categoryNames,images,migrated};
}

/* ---------- Foto produk ----------
   `parts.image` tetap disimpan sebagai salinan foto utama agar perilaku lama
   (daftar admin, kartu katalog) tidak berubah. Galeri sebenarnya ada di
   tabel product_images. */
function primaryImageStatements(db, partId, url) {
  const id = crypto.randomUUID();
  return [
    db.prepare(`INSERT INTO product_images(id,partId,url,source,isPrimary,sortOrder)
      SELECT ?, ?, ?, ?, 1, COALESCE((SELECT MAX(sortOrder) + 1 FROM product_images WHERE partId = ?), 0)
      WHERE NOT EXISTS (SELECT 1 FROM product_images WHERE partId = ? AND url = ?)`)
      .bind(id,partId,url,imageSource(url),partId,partId,url),
    db.prepare('UPDATE product_images SET isPrimary = 1 WHERE partId = ? AND url = ?').bind(partId,url),
    db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ? AND url != ?').bind(partId,url),
    db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(url,partId)
  ];
}

async function partWrite(db, body, id) {
  const fields = Object.keys(partFields).filter(field => !id || Object.hasOwn(body,field));
  if (!fields.length) throw new InputError('Masukkan perubahan sparepart.');
  const values = fields.map(field => partFields[field](body[field]));
  const imageValue = fields.includes('image') ? values[fields.indexOf('image')] : null;
  if (id) {
    // Periksa keberadaan lebih dulu agar ID yang tidak ditemukan tetap mengembalikan 404
    // (bukan kegagalan foreign key) dan tidak ada perubahan yang sempat berjalan.
    if (!await db.prepare('SELECT id FROM parts WHERE id = ?').bind(id).first()) {
      throw new InputError('Sparepart tidak ditemukan.',404);
    }
    const assignments = fields.map(field => field + ' = ?').join(', ');
    const statements = [db.prepare('UPDATE parts SET ' + assignments + ' WHERE id = ?').bind(...values,id)];
    if (imageValue) {
      // Foto utama diganti lewat field lama: selaraskan galeri.
      statements.push(...primaryImageStatements(db, id, imageValue));
    } else if (imageValue !== null) {
      // Gambar dikosongkan: hanya cabut status "utama", baris galeri tidak dihapus.
      statements.push(db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ?').bind(id));
    }
    await db.batch(statements);
    return {ok:true,id};
  }
  id = crypto.randomUUID();
  const stock = integer(body.stock ?? 0, 'Stok awal');
  const marks = [...fields,'id','stock'].map(() => '?').join(',');
  const statements = [db.prepare('INSERT INTO parts(' + fields.join(',') + ',id,stock) VALUES(' + marks + ')').bind(...values,id,stock)];
  if (imageValue) statements.push(...primaryImageStatements(db, id, imageValue));
  await db.batch(statements);
  return {ok:true,id};
}

async function deletePart(db, id) {
  const part = await db.prepare('SELECT id,name FROM parts WHERE id = ?').bind(id).first();
  if (!part) throw new InputError('Sparepart tidak ditemukan.',404);
  const usage = await db.prepare('SELECT COUNT(*) AS n FROM transaction_items WHERE partId = ?').bind(id).first();
  if (usage.n > 0) {
    // Punya riwayat transaksi: arsipkan (soft delete) agar riwayat tetap utuh.
    await db.prepare('UPDATE parts SET active = 0 WHERE id = ?').bind(id).run();
    return {ok:true,mode:'archived'};
  }
  try {
    await db.batch([
      db.prepare('DELETE FROM product_images WHERE partId = ?').bind(id),
      db.prepare('DELETE FROM parts WHERE id = ?').bind(id)
    ]);
  } catch (error) {
    // Bila transaksi baru masuk di antara pemeriksaan dan penghapusan, foreign key
    // menolak penghapusan. Dalam kasus itu arsipkan saja, jangan gagal.
    const raced = await db.prepare('SELECT COUNT(*) AS n FROM transaction_items WHERE partId = ?').bind(id).first();
    if (!raced.n) throw error;
    await db.prepare('UPDATE parts SET active = 0 WHERE id = ?').bind(id).run();
    return {ok:true,mode:'archived'};
  }
  return {ok:true,mode:'deleted'};
}

async function restorePart(db, id) {
  const result = await db.prepare('UPDATE parts SET active = 1 WHERE id = ?').bind(id).run();
  if (result.meta.changes === 0) throw new InputError('Sparepart tidak ditemukan.',404);
  return {ok:true};
}

/* ---------- Kategori ---------- */
function categoryImage(value) {
  const path = stringField(value,'Gambar kategori',250);
  if (path && !getImage(path)) throw new InputError('Pilih gambar dari katalog.');
  return path;
}
async function createCategory(db, body) {
  const name = stringField(body.name,'Nama kategori',60,true);
  const description = stringField(body.description ?? '', 'Deskripsi kategori', 200);
  const image = categoryImage(body.image ?? '');
  const id = crypto.randomUUID();
  await db.prepare(`INSERT INTO categories(id,name,description,image,sortOrder)
    VALUES(?,?,?,?,COALESCE((SELECT MAX(sortOrder) + 1 FROM categories),0))`)
    .bind(id,name,description,image).run();
  return {ok:true,id};
}
async function updateCategory(db, id, body) {
  const current = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Kategori tidak ditemukan.',404);
  const assignments = [];
  const values = [];
  let renamedTo = null;
  if (Object.hasOwn(body,'name')) {
    const name = stringField(body.name,'Nama kategori',60,true);
    if (name !== current.name) renamedTo = name;
    assignments.push('name = ?'); values.push(name);
  }
  if (Object.hasOwn(body,'description')) { assignments.push('description = ?'); values.push(stringField(body.description ?? '', 'Deskripsi kategori', 200)); }
  if (Object.hasOwn(body,'image')) { assignments.push('image = ?'); values.push(categoryImage(body.image ?? '')); }
  if (Object.hasOwn(body,'sortOrder')) { assignments.push('sortOrder = ?'); values.push(integer(body.sortOrder ?? 0, 'Urutan', 0, 1000)); }
  if (!assignments.length) throw new InputError('Masukkan perubahan kategori.');
  const statements = [db.prepare('UPDATE categories SET ' + assignments.join(', ') + ' WHERE id = ?').bind(...values,id)];
  // Kategori tersimpan sebagai teks pada produk: ganti nama harus ikut menyelaraskan produk.
  if (renamedTo) statements.push(db.prepare('UPDATE parts SET category = ? WHERE category = ?').bind(renamedTo,current.name));
  // Keberadaan kategori sudah diperiksa di atas; jangan andalkan meta dari batch
  // (adapter lokal tidak menyediakannya) demi kompatibilitas D1 maupun lokal.
  await db.batch(statements);
  return {ok:true,renamed:Boolean(renamedTo)};
}
async function deleteCategory(db, id, moveTo) {
  const current = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  if (!current) throw new InputError('Kategori tidak ditemukan.',404);
  const total = await db.prepare('SELECT COUNT(*) AS n FROM categories').first();
  if (total.n <= 1) throw new InputError('Minimal satu kategori harus tersisa.',409);
  const used = await db.prepare('SELECT COUNT(*) AS n FROM parts WHERE category = ?').bind(current.name).first();
  if (used.n > 0) {
    if (!moveTo) {
      throw new InputError('Kategori masih dipakai ' + used.n + ' sparepart. Pilih kategori tujuan untuk memindahkan produknya.',409);
    }
    const target = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(moveTo).first();
    if (!target || target.id === id) throw new InputError('Kategori tujuan pemindahan tidak valid.',400);
    await db.batch([
      db.prepare('UPDATE parts SET category = ? WHERE category = ?').bind(target.name,current.name),
      db.prepare('DELETE FROM categories WHERE id = ?').bind(id)
    ]);
    return {ok:true,moved:used.n};
  }
  await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return {ok:true,moved:0};
}

/* ---------- Galeri foto per produk ---------- */
async function addImage(db, body) {
  const partId = stringField(body.partId,'Sparepart',100,true);
  const part = await db.prepare('SELECT id FROM parts WHERE id = ?').bind(partId).first();
  if (!part) throw new InputError('Sparepart tidak ditemukan.',404);
  const url = getImage(body.url ?? body.image, true);
  const count = await db.prepare('SELECT COUNT(*) AS n FROM product_images WHERE partId = ?').bind(partId).first();
  if (count.n >= 8) throw new InputError('Maksimal 8 foto per sparepart.',409);
  if (await db.prepare('SELECT id FROM product_images WHERE partId = ? AND url = ?').bind(partId,url).first()) {
    throw new InputError('Foto tersebut sudah ada pada sparepart ini.',409);
  }
  const id = crypto.randomUUID();
  const isPrimary = count.n === 0 || body.isPrimary === true;
  const statements = [
    db.prepare(`INSERT INTO product_images(id,partId,url,source,isPrimary,sortOrder)
      VALUES(?,?,?,?,?,COALESCE((SELECT MAX(sortOrder) + 1 FROM product_images WHERE partId = ?),0))`)
      .bind(id,partId,url,imageSource(url),isPrimary ? 1 : 0,partId)
  ];
  if (isPrimary) {
    statements.push(db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ? AND id != ?').bind(partId,id));
    statements.push(db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(url,partId));
  }
  await db.batch(statements);
  return {ok:true,id};
}
async function updateImage(db, id, body) {
  const row = await db.prepare('SELECT * FROM product_images WHERE id = ?').bind(id).first();
  if (!row) throw new InputError('Foto tidak ditemukan.',404);
  if (body.isPrimary === true) {
    await db.batch([
      db.prepare('UPDATE product_images SET isPrimary = 0 WHERE partId = ?').bind(row.partId),
      db.prepare('UPDATE product_images SET isPrimary = 1 WHERE id = ?').bind(id),
      db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(row.url,row.partId)
    ]);
    return {ok:true};
  }
  if (Object.hasOwn(body,'sortOrder')) {
    await db.prepare('UPDATE product_images SET sortOrder = ? WHERE id = ?')
      .bind(integer(body.sortOrder ?? 0, 'Urutan', 0, 1000), id).run();
    return {ok:true};
  }
  throw new InputError('Tidak ada perubahan foto.');
}
async function deleteImage(db, id, env) {
  const row = await db.prepare('SELECT * FROM product_images WHERE id = ?').bind(id).first();
  if (!row) throw new InputError('Foto tidak ditemukan.',404);
  await db.prepare('DELETE FROM product_images WHERE id = ?').bind(id).run();
  if (row.isPrimary) {
    const next = await db.prepare('SELECT * FROM product_images WHERE partId = ? ORDER BY sortOrder, rowid LIMIT 1').bind(row.partId).first();
    if (next) {
      await db.batch([
        db.prepare('UPDATE product_images SET isPrimary = 1 WHERE id = ?').bind(next.id),
        db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind(next.url,row.partId)
      ]);
    } else {
      await db.prepare('UPDATE parts SET image = ? WHERE id = ?').bind('',row.partId).run();
    }
  }
  // Berkas R2 hanya dihapus setelah metadata berhasil dihapus.
  if (row.source === 'r2' && env.MEDIA_BUCKET) {
    try { await env.MEDIA_BUCKET.delete(row.url.split('/').pop()); } catch {}
  }
  return {ok:true};
}

/* ---------- Unggahan gambar (Cloudflare R2) ---------- */
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const UPLOAD_TYPES = { 'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg' };
// MIME type dari klien bisa dipalsukan; cocokkan dengan tanda tangan isi berkas.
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
    throw new InputError('Penyimpanan gambar (R2) belum dikonfigurasi. Tambahkan bucket R2 dengan binding MEDIA_BUCKET pada wrangler.jsonc, atau gunakan gambar dari katalog media.',503);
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
  // Nama berkas dari klien tidak pernah dipakai; kunci dibuat acak dari tipe yang terdeteksi.
  const key = crypto.randomUUID().replaceAll('-','') + UPLOAD_TYPES[type];
  await bucket.put(key, bytes, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' }
  });
  return {ok:true,url:'/api/media/' + key,source:'r2'};
}
async function serveMedia(env, key) {
  const bucket = env.MEDIA_BUCKET;
  if (!bucket || typeof bucket.get !== 'function') return reply({error:'Penyimpanan gambar belum tersedia.'},503);
  if (!/^[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(key)) return reply({error:'Berkas tidak ditemukan.'},404);
  const object = await bucket.get(key);
  if (!object) return reply({error:'Berkas tidak ditemukan.'},404);
  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

async function writeTransaction(db, body) {
  const id = stringField(body.id,'ID transaksi',80,true);
  const { type } = body;
  if (!['in','sale'].includes(type)) throw new InputError('Pilih jenis transaksi.');
  const date = isoDate(body.date);
  const party = stringField(body.party,type === 'in' ? 'Pemasok' : 'Pelanggan',120,type === 'in') || 'Pelanggan umum';
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) throw new InputError('Pilih 1–30 item.');
  const items = body.items.map(line => {
    if (!line || typeof line !== 'object') throw new InputError('Item tidak valid.');
    const partId = stringField(line.partId,'Sparepart',100,true);
    const quantity = integer(line.quantity,'Jumlah',1,10000);
    const unitPrice = type === 'in' ? integer(line.unitPrice ?? 0,'Harga beli') : null;
    return {partId,quantity,unitPrice};
  }).sort((a,b) => a.partId.localeCompare(b.partId));
  if (new Set(items.map(i=>i.partId)).size !== items.length) throw new InputError('Gabungkan jumlah item yang sama.');
  const signature = JSON.stringify({type,date,party,items});
  const header = db.prepare('INSERT INTO transactions(id,type,date,party,signature) VALUES(?,?,?,?,?)');
  const detail = db.prepare(`INSERT INTO transaction_items(transactionId,partId,code,name,quantity,unitPrice)
    VALUES (?, ?, (SELECT code FROM parts WHERE id = ? AND active = 1),
            (SELECT name FROM parts WHERE id = ?), ?, COALESCE(?, (SELECT price FROM parts WHERE id = ?)))`);
  const adjust = db.prepare('UPDATE parts SET stock = stock + ? WHERE id = ?');
  const batch = [header.bind(id,type,date,party,signature)];
  for (const {partId,quantity,unitPrice} of items) {
    batch.push(detail.bind(id,partId,partId,partId,quantity,unitPrice,partId));
    batch.push(adjust.bind(type === 'in' ? quantity : -quantity,partId));
  }
  try {
    await db.batch(batch);
  } catch (error) {
    // The unique transaction ID also handles simultaneous submissions with the same key.
    const prior = await db.prepare('SELECT signature FROM transactions WHERE id = ?').bind(id).first();
    if (prior?.signature === signature) return {ok:true,id};
    if (prior) throw new InputError('ID transaksi sudah dipakai untuk transaksi lain.',409);
    throw error;
  }
  return {ok:true,id};
}

export async function handleApi(request,env) {
  try {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    if (!env.DB) return reply({error:'Koneksi basis data belum tersedia.'},503);
    const db = env.DB;

    if (method === 'GET' || method === 'HEAD') {
      if (path === '/api/state') { await seedDemo(db); return reply(await state(db)); }
      if (path === '/api/auth') return reply({required:Boolean(env.ADMIN_TOKEN),ok:await authorized(request,env)});
      if (path === '/api/uploads/status') return reply({available:Boolean(env.MEDIA_BUCKET && typeof env.MEDIA_BUCKET.put === 'function')});
      const mediaKey = path.match(/^\/api\/media\/([^/]+)$/)?.[1];
      if (mediaKey) return await serveMedia(env,decodeURIComponent(mediaKey));
      return reply({error:'Alamat API tidak ditemukan.'},404);
    }

    // Semua metode tulis memerlukan token admin bila ADMIN_TOKEN disetel.
    if (!await authorized(request,env)) {
      return reply({error:'Autentikasi admin diperlukan. Masuk melalui dashboard admin.'},401);
    }
    if (request.headers.has('Origin') && request.headers.get('Origin') !== url.origin) {
      throw new InputError('Asal permintaan tidak valid.',403);
    }

    if (method === 'POST' && path === '/api/uploads') return reply(await uploadImage(request,env),201);

    const partUpdate = method === 'PATCH' && path.match(/^\/api\/parts\/([^/]+)$/)?.[1];
    const partDelete = method === 'DELETE' && path.match(/^\/api\/parts\/([^/]+)$/)?.[1];
    const partRestore = method === 'POST' && path.match(/^\/api\/parts\/([^/]+)\/restore$/)?.[1];
    const categoryUpdate = method === 'PATCH' && path.match(/^\/api\/categories\/([^/]+)$/)?.[1];
    const categoryDelete = method === 'DELETE' && path.match(/^\/api\/categories\/([^/]+)$/)?.[1];
    const imageUpdate = method === 'PATCH' && path.match(/^\/api\/images\/([^/]+)$/)?.[1];
    const imageDelete = method === 'DELETE' && path.match(/^\/api\/images\/([^/]+)$/)?.[1];
    const isCreate = method === 'POST' && ['/api/parts','/api/transactions','/api/suppliers','/api/categories','/api/images'].includes(path);
    if (!partUpdate && !partDelete && !partRestore && !categoryUpdate && !categoryDelete && !imageUpdate && !imageDelete && !isCreate) {
      return reply({error:'Alamat API tidak ditemukan.'},404);
    }

    let body = {};
    if (method !== 'DELETE') {
      if (!request.headers.get('Content-Type')?.includes('application/json')) throw new InputError('Kirim data dalam format JSON.',415);
      try { body = await request.json(); } catch { throw new InputError('Data JSON tidak valid.'); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('Data tidak valid.');
    }
    await seedDemo(db);

    if (partUpdate) return reply(await partWrite(db,body,decodeURIComponent(partUpdate)));
    if (partDelete) return reply(await deletePart(db,decodeURIComponent(partDelete)));
    if (partRestore) return reply(await restorePart(db,decodeURIComponent(partRestore)));
    if (categoryUpdate) return reply(await updateCategory(db,decodeURIComponent(categoryUpdate),body));
    if (categoryDelete) return reply(await deleteCategory(db,decodeURIComponent(categoryDelete),url.searchParams.get('moveTo')));
    if (imageUpdate) return reply(await updateImage(db,decodeURIComponent(imageUpdate),body));
    if (imageDelete) return reply(await deleteImage(db,decodeURIComponent(imageDelete),env));
    if (path === '/api/parts') return reply(await partWrite(db,body),201);
    if (path === '/api/transactions') return reply(await writeTransaction(db,body),201);
    if (path === '/api/categories') return reply(await createCategory(db,body),201);
    if (path === '/api/images') return reply(await addImage(db,body),201);
    const name = stringField(body.name,'Nama pemasok',120,true);
    const contact = stringField(body.contact,'Kontak pemasok',160);
    const id = crypto.randomUUID();
    await db.prepare('INSERT INTO suppliers(id,name,contact) VALUES(?,?,?)').bind(id,name,contact).run();
    return reply({ok:true,id},201);
  } catch(error) {
    if (error instanceof InputError) return reply({error:error.message},error.status);
    const message = [error.message,error.cause?.message].join(' ');
    if (/no such table: (categories|product_images)/i.test(message)) {
      return reply({error:'Basis data belum dimigrasikan ke versi terbaru. Jalankan migrasi 0001 Categories & Images, lalu coba lagi.'},503);
    }
    if (message.includes('stock_available')) return reply({error:'Stok tidak mencukupi. Periksa kembali jumlah penjualan.'},409);
    if (message.includes('parts.code')) return reply({error:'Kode sparepart sudah digunakan.'},409);
    if (message.includes('suppliers.name')) return reply({error:'Nama pemasok sudah digunakan.'},409);
    if (message.includes('categories.name')) return reply({error:'Nama kategori sudah digunakan.'},409);
    if (message.includes('transaction_items.code')) return reply({error:'Sparepart tidak ditemukan atau sudah diarsipkan.'},400);
    console.error('Kesalahan pada API inventaris:',error.message);
    return reply({error:'Basis data tidak dapat memproses permintaan. Coba lagi.'},500);
  }
}
