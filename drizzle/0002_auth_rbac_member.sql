-- Migration 0002: Autentikasi Multi-Role (3 Role), Matriks RBAC Dinamis, Wishlist Member, dan Pesanan & Persetujuan.
-- Kompatibel penuh dengan migrasi 0000 dan 0001 tanpa mengubah tabel lama.

CREATE TABLE roles (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL COLLATE NOCASE UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  isSystem INTEGER NOT NULL DEFAULT 0 CHECK(isSystem IN (0,1)),
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE role_permissions (
  roleId TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  canCreate INTEGER NOT NULL DEFAULT 0 CHECK(canCreate IN (0,1)),
  canRead INTEGER NOT NULL DEFAULT 0 CHECK(canRead IN (0,1)),
  canUpdate INTEGER NOT NULL DEFAULT 0 CHECK(canUpdate IN (0,1)),
  canDelete INTEGER NOT NULL DEFAULT 0 CHECK(canDelete IN (0,1)),
  PRIMARY KEY(roleId, module)
);
--> statement-breakpoint
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  fullName TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  passwordSalt TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  roleId TEXT NOT NULL REFERENCES roles(id),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE sessions (
  tokenHash TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expiresAt TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX sessions_by_user ON sessions(userId);
--> statement-breakpoint
CREATE TABLE wishlists (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  partId TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(userId, partId)
);
--> statement-breakpoint
CREATE INDEX wishlists_by_user ON wishlists(userId, createdAt DESC);
--> statement-breakpoint
CREATE TABLE member_orders (
  id TEXT PRIMARY KEY NOT NULL,
  orderCode TEXT NOT NULL COLLATE NOCASE UNIQUE,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customerName TEXT NOT NULL,
  motorInfo TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','completed','cancelled')),
  reviewedBy TEXT NOT NULL DEFAULT '',
  reviewNote TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL DEFAULT 0 CHECK(total >= 0),
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX member_orders_by_user ON member_orders(userId, createdAt DESC);
--> statement-breakpoint
CREATE TABLE member_order_items (
  id TEXT PRIMARY KEY NOT NULL,
  orderId TEXT NOT NULL REFERENCES member_orders(id) ON DELETE CASCADE,
  partId TEXT NOT NULL REFERENCES parts(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unitPrice INTEGER NOT NULL CHECK(unitPrice >= 0)
);
--> statement-breakpoint
CREATE INDEX member_order_items_by_order ON member_order_items(orderId);
--> statement-breakpoint
INSERT OR IGNORE INTO roles(id, code, name, description, isSystem) VALUES
  ('role-admin', 'admin', 'Administrator', 'Pengelola penuh katalog sparepart, kategori, pemasok, transaksi, dan konfigurasi RBAC.', 1),
  ('role-manager', 'manager', 'Manajer / Owner', 'Pengelola laporan penjualan, persetujuan pesanan pelanggan, manajemen akun pengguna, dan pengawasan RBAC.', 1),
  ('role-member', 'member', 'Pelanggan / Member', 'Pelanggan terdaftar di storefront yang dapat menyimpan wishlist dan mengajukan pesanan suku cadang.', 1);
--> statement-breakpoint
INSERT OR IGNORE INTO role_permissions(roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES
  ('role-admin', 'parts', 1, 1, 1, 1),
  ('role-admin', 'categories', 1, 1, 1, 1),
  ('role-admin', 'suppliers', 1, 1, 1, 1),
  ('role-admin', 'transactions', 1, 1, 1, 1),
  ('role-admin', 'orders', 1, 1, 1, 1),
  ('role-admin', 'wishlists', 1, 1, 1, 1),
  ('role-admin', 'reports', 1, 1, 1, 1),
  ('role-admin', 'users', 1, 1, 1, 1),
  ('role-admin', 'rbac', 1, 1, 1, 1),
  ('role-manager', 'parts', 0, 1, 0, 0),
  ('role-manager', 'categories', 0, 1, 0, 0),
  ('role-manager', 'suppliers', 0, 1, 0, 0),
  ('role-manager', 'transactions', 1, 1, 0, 0),
  ('role-manager', 'orders', 0, 1, 1, 0),
  ('role-manager', 'wishlists', 0, 1, 0, 0),
  ('role-manager', 'reports', 0, 1, 0, 0),
  ('role-manager', 'users', 1, 1, 1, 1),
  ('role-manager', 'rbac', 0, 1, 1, 0),
  ('role-member', 'parts', 0, 1, 0, 0),
  ('role-member', 'categories', 0, 1, 0, 0),
  ('role-member', 'suppliers', 0, 0, 0, 0),
  ('role-member', 'transactions', 0, 0, 0, 0),
  ('role-member', 'orders', 1, 1, 1, 1),
  ('role-member', 'wishlists', 1, 1, 1, 1),
  ('role-member', 'reports', 0, 0, 0, 0),
  ('role-member', 'users', 0, 0, 0, 0),
  ('role-member', 'rbac', 0, 0, 0, 0);
--> statement-breakpoint
INSERT OR IGNORE INTO users(id, username, fullName, email, passwordSalt, passwordHash, roleId, active) VALUES
  ('user-admin', 'admin', 'Admin Operasional Motora', 'admin@motora.id', 'a1b2c3d4e5f60718293a4b5c6d7e8f90', 'fcec87b4ac27489c3ad87d97c95eba3a623ebe507e280efae3cdaccd44c47e7e', 'role-admin', 1),
  ('user-manager', 'manajer', 'Reffanza Ramadhani (Owner)', 'manajer@motora.id', 'b2c3d4e5f60718293a4b5c6d7e8f90a1', '691011758250f49ebe833968f7c3d910dfa1d35ca94c190199b13a42db8f56c0', 'role-manager', 1),
  ('user-member', 'pelanggan', 'Budi Santoso (Member)', 'pelanggan@motora.id', 'c3d4e5f60718293a4b5c6d7e8f90a1b2', 'ee8bfdcb29c444c1c10846d7acfea90963fa404c95a7e5ba7e03abd24003940a', 'role-member', 1);
--> statement-breakpoint
INSERT OR IGNORE INTO wishlists(id, userId, partId, note)
SELECT 'wl-demo-001', 'user-member', id, 'Cadangan servis rutin bulan depan' FROM parts WHERE id = 'mp-001';
--> statement-breakpoint
INSERT OR IGNORE INTO wishlists(id, userId, partId, note)
SELECT 'wl-demo-002', 'user-member', id, 'Untuk ganti kampas rem depan Vario 125' FROM parts WHERE id = 'mp-002';
--> statement-breakpoint
INSERT OR IGNORE INTO member_orders(id, orderCode, userId, customerName, motorInfo, notes, status, reviewedBy, reviewNote, total)
SELECT 'ord-demo-001', 'ORD-2026-001', 'user-member', 'Budi Santoso (Member)', 'Honda Vario 125 eSP 2022', 'Mohon disiapkan untuk pengambilan Sabtu pagi di bengkel.', 'pending', '', '', price * 2
FROM parts WHERE id = 'mp-002';
--> statement-breakpoint
INSERT OR IGNORE INTO member_order_items(id, orderId, partId, code, name, quantity, unitPrice)
SELECT 'ori-demo-001', 'ord-demo-001', id, code, name, 2, price
FROM parts WHERE id = 'mp-002' AND EXISTS (SELECT 1 FROM member_orders WHERE id = 'ord-demo-001');
--> statement-breakpoint
INSERT OR IGNORE INTO member_orders(id, orderCode, userId, customerName, motorInfo, notes, status, reviewedBy, reviewNote, total)
SELECT 'ord-demo-002', 'ORD-2026-002', 'user-member', 'Budi Santoso (Member)', 'Honda Beat FI 110 2021', 'Paket servis ringan busi iridium.', 'approved', 'Reffanza Ramadhani (Owner)', 'Disetujui, stok sudah disisihkan di rak A2.', price
FROM parts WHERE id = 'mp-001';
--> statement-breakpoint
INSERT OR IGNORE INTO member_order_items(id, orderId, partId, code, name, quantity, unitPrice)
SELECT 'ori-demo-002', 'ord-demo-002', id, code, name, 1, price
FROM parts WHERE id = 'mp-001' AND EXISTS (SELECT 1 FROM member_orders WHERE id = 'ord-demo-002');
