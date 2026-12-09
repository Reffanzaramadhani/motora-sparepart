import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { openLocalDb } from '../scripts/local-db.mjs';
import { handleApi } from './api.mjs';
import { seedDemo } from './seed.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const migrationsDir = join(root, 'drizzle');

function apiReq(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Cookie'] = `motora_session=${encodeURIComponent(token)}`;
  return new Request('https://motora.test' + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

async function loginAs(db, identifier, password) {
  const res = await handleApi(apiReq('/api/auth/login', {
    method: 'POST',
    body: { identifier, password }
  }), { DB: db });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.token);
  return data;
}

test('3-Role authentication, dynamic RBAC matrix, and 6 CRUD modules work end-to-end', async () => {
  const db = openLocalDb(':memory:', migrationsDir, { migrate: true });
  try {
    await seedDemo(db);

    // 1. Tanpa login ditolak 401 saat menulis
    const unauthRes = await handleApi(apiReq('/api/suppliers', {
      method: 'POST',
      body: { name: 'Tanpa Login', contact: '0811' }
    }), { DB: db });
    assert.equal(unauthRes.status, 401);

    // 2. Role 3 (Pelanggan / Member): CRUD Wishlist & Order berhasil, akses Admin ditolak 403
    const member = await loginAs(db, 'pelanggan', 'MemberMotora123!');
    assert.equal(member.user.roleCode, 'member');

    const forbiddenPart = await handleApi(apiReq('/api/parts', {
      method: 'POST',
      token: member.token,
      body: { code: 'MP-999', name: 'Ilegal', category: 'Pengereman', price: 10000 }
    }), { DB: db });
    assert.equal(forbiddenPart.status, 403);

    const wlCreate = await handleApi(apiReq('/api/wishlists', {
      method: 'POST',
      token: member.token,
      body: { partId: 'mp-003', note: 'Servis bulan depan' }
    }), { DB: db });
    assert.equal(wlCreate.status, 201);
    const wlId = (await wlCreate.json()).id;

    const wlUpdate = await handleApi(apiReq('/api/wishlists/' + wlId, {
      method: 'PATCH',
      token: member.token,
      body: { note: 'Servis minggu depan' }
    }), { DB: db });
    assert.equal(wlUpdate.status, 200);

    const ordCreate = await handleApi(apiReq('/api/orders', {
      method: 'POST',
      token: member.token,
      body: { motorInfo: 'Yamaha NMAX 155 2023', notes: 'Ambil sore', items: [{ partId: 'mp-003', quantity: 2 }] }
    }), { DB: db });
    assert.equal(ordCreate.status, 201);
    const ordId = (await ordCreate.json()).id;

    const ordMemberEdit = await handleApi(apiReq('/api/orders/' + ordId, {
      method: 'PATCH',
      token: member.token,
      body: { quantity: 3, motorInfo: 'Yamaha NMAX 155 Connected', notes: 'Ambil jam 4 sore' }
    }), { DB: db });
    assert.equal(ordMemberEdit.status, 200);

    // 3. Role 2 (Manajer / Owner): Setujui pesanan Member, kelola User, namun tidak boleh hapus Sparepart (403)
    const manager = await loginAs(db, 'manajer', 'ManajerMotora123!');
    assert.equal(manager.user.roleCode, 'manager');

    const mgrDeletePart = await handleApi(apiReq('/api/parts/mp-003', {
      method: 'DELETE',
      token: manager.token
    }), { DB: db });
    assert.equal(mgrDeletePart.status, 403);

    const mgrApprove = await handleApi(apiReq('/api/orders/' + ordId, {
      method: 'PATCH',
      token: manager.token,
      body: { status: 'approved', reviewNote: 'Disetujui oleh Manajer, barang disiapkan.' }
    }), { DB: db });
    assert.equal(mgrApprove.status, 200);

    // 4. Role 1 (Admin): CRUD Supplier, CRUD Role & perubahan dinamis Matriks RBAC
    const admin = await loginAs(db, 'admin', 'AdminMotora123!');
    assert.equal(admin.user.roleCode, 'admin');

    const supCreate = await handleApi(apiReq('/api/suppliers', {
      method: 'POST',
      token: admin.token,
      body: { name: 'CV Jaya Motor', contact: '021-5551234' }
    }), { DB: db });
    assert.equal(supCreate.status, 201);
    const supId = (await supCreate.json()).id;

    const supUpdate = await handleApi(apiReq('/api/suppliers/' + supId, {
      method: 'PATCH',
      token: admin.token,
      body: { contact: '021-9998888' }
    }), { DB: db });
    assert.equal(supUpdate.status, 200);

    const supDelete = await handleApi(apiReq('/api/suppliers/' + supId, {
      method: 'DELETE',
      token: admin.token
    }), { DB: db });
    assert.equal(supDelete.status, 200);

    // CRUD Role kustom + verifikasi perubahan RBAC
    const roleCreate = await handleApi(apiReq('/api/roles', {
      method: 'POST',
      token: admin.token,
      body: {
        code: 'gudang',
        name: 'Staf Gudang',
        description: 'Akses khusus stok gudang',
        permissions: { suppliers: { canCreate: true, canRead: true, canUpdate: false, canDelete: false } }
      }
    }), { DB: db });
    assert.equal(roleCreate.status, 201);
    const customRoleId = (await roleCreate.json()).id;

    const userCreate = await handleApi(apiReq('/api/users', {
      method: 'POST',
      token: admin.token,
      body: {
        username: 'staf1',
        fullName: 'Rudi Gudang',
        email: 'staf1@motora.id',
        password: 'Password123!',
        roleId: customRoleId
      }
    }), { DB: db });
    assert.equal(userCreate.status, 201);
    const newUserId = (await userCreate.json()).id;

    const stafLogin = await loginAs(db, 'staf1', 'Password123!');
    const stafCreateSup = await handleApi(apiReq('/api/suppliers', {
      method: 'POST',
      token: stafLogin.token,
      body: { name: 'Pemasok Gudang', contact: '0812' }
    }), { DB: db });
    assert.equal(stafCreateSup.status, 201);

    // Cabut izin suppliers.canCreate pada role gudang lewat PATCH /api/roles/:id -> langsung berefek 403!
    await handleApi(apiReq('/api/roles/' + customRoleId, {
      method: 'PATCH',
      token: admin.token,
      body: { permissions: { suppliers: { canCreate: false, canRead: true, canUpdate: false, canDelete: false } } }
    }), { DB: db });

    const stafCreateSupAfterRevoke = await handleApi(apiReq('/api/suppliers', {
      method: 'POST',
      token: stafLogin.token,
      body: { name: 'Pemasok Kedua', contact: '0813' }
    }), { DB: db });
    assert.equal(stafCreateSupAfterRevoke.status, 403);

    // Admin buat pesanan manual (walk-in) + edit item & detail + verifikasi pembayaran + hapus
    const adminOrderCreate = await handleApi(apiReq('/api/orders', {
      method: 'POST',
      token: admin.token,
      body: {
        customerName: 'Andi Bengkel',
        motorInfo: 'Yamaha NMAX 155 2023',
        notes: 'Ambil jam 16:00',
        deliveryMethod: 'courier',
        shippingAddress: 'Jl. Merdeka No. 12',
        paymentMethod: 'qris',
        status: 'pending',
        items: [{ partId: 'mp-001', quantity: 1 }]
      }
    }), { DB: db });
    assert.equal(adminOrderCreate.status, 201);
    const createdOrderJson = await adminOrderCreate.json();
    const adminOrderId = createdOrderJson.id;
    assert.equal(createdOrderJson.paymentStatus, 'unpaid');

    // Member checkout keranjang lalu konfirmasi pembayaran
    const memberCartOrder = await handleApi(apiReq('/api/orders', {
      method: 'POST',
      token: member.token,
      body: {
        motorInfo: 'Honda Beat 2022',
        deliveryMethod: 'courier',
        shippingAddress: 'Jl. Melati No. 8',
        paymentMethod: 'transfer_bca',
        items: [{ partId: 'mp-001', quantity: 2 }]
      }
    }), { DB: db });
    assert.equal(memberCartOrder.status, 201);
    const memberOrderJson = await memberCartOrder.json();
    const memberPayRes = await handleApi(apiReq('/api/orders/' + memberOrderJson.id, {
      method: 'PATCH',
      token: member.token,
      body: {
        action: 'pay',
        paymentMethod: 'qris',
        paymentProof: 'QRIS Ref 991827'
      }
    }), { DB: db });
    assert.equal(memberPayRes.status, 200);
    assert.equal((await memberPayRes.json()).paymentStatus, 'waiting_verification');

    // Admin verifikasi pembayaran lunas
    const adminVerifyPay = await handleApi(apiReq('/api/orders/' + memberOrderJson.id, {
      method: 'PATCH',
      token: admin.token,
      body: {
        paymentStatus: 'paid',
        reviewNote: 'Pembayaran QRIS valid'
      }
    }), { DB: db });
    assert.equal(adminVerifyPay.status, 200);
    const verifyPayJson = await adminVerifyPay.json();
    assert.equal(verifyPayJson.paymentStatus, 'paid');
    assert.equal(verifyPayJson.status, 'approved');
    assert.equal((await handleApi(apiReq('/api/orders/' + memberOrderJson.id, { method: 'DELETE', token: admin.token }), { DB: db })).status, 200);

    const adminOrderUpdate = await handleApi(apiReq('/api/orders/' + adminOrderId, {
      method: 'PATCH',
      token: admin.token,
      body: {
        customerName: 'Andi Pratama',
        motorInfo: 'Yamaha NMAX Connected 2023',
        items: [{ partId: 'mp-001', quantity: 2 }],
        status: 'approved',
        reviewNote: 'Tambah 1 unit sesuai permintaan'
      }
    }), { DB: db });
    assert.equal(adminOrderUpdate.status, 200);
    assert.equal((await adminOrderUpdate.json()).status, 'approved');
    assert.equal((await handleApi(apiReq('/api/orders/' + adminOrderId, { method: 'DELETE', token: admin.token }), { DB: db })).status, 200);

    // Bersihkan user & role kustom + hapus wishlist
    assert.equal((await handleApi(apiReq('/api/users/' + newUserId, { method: 'DELETE', token: admin.token }), { DB: db })).status, 200);
    assert.equal((await handleApi(apiReq('/api/roles/' + customRoleId, { method: 'DELETE', token: admin.token }), { DB: db })).status, 200);
    assert.equal((await handleApi(apiReq('/api/wishlists/' + wlId, { method: 'DELETE', token: member.token }), { DB: db })).status, 200);
  } finally {
    db.close();
  }
});
