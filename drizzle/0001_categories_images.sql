-- Migration 0001: kategori dinamis + galeri foto produk.
-- Tidak mengubah atau menghapus tabel lama; hanya menambah tabel, index, dan
-- backfill data yang sudah ada agar kompatibel ke belakang.

CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  sortOrder INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE product_images (
  id TEXT PRIMARY KEY NOT NULL,
  partId TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'static' CHECK(source IN ('static','r2')),
  isPrimary INTEGER NOT NULL DEFAULT 0 CHECK(isPrimary IN (0,1)),
  sortOrder INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX product_images_by_part ON product_images(partId, sortOrder);
--> statement-breakpoint
CREATE INDEX transactions_by_created ON transactions(createdAt);
--> statement-breakpoint
-- Backfill: kategori dari data produk yang sudah tersimpan (tidak menghapus apa pun).
INSERT OR IGNORE INTO categories(id, name, sortOrder)
SELECT 'cat-' || lower(hex(randomblob(12))), category, 0
FROM (SELECT DISTINCT category FROM parts WHERE category != '');
--> statement-breakpoint
-- Backfill: setiap produk yang punya gambar lama mendapat satu foto utama di galeri.
INSERT INTO product_images(id, partId, url, source, isPrimary, sortOrder)
SELECT 'img-' || lower(hex(randomblob(12))), id, image, 'static', 1, 0
FROM parts WHERE image != '';
