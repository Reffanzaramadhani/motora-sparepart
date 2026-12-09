# Motora Parts

Aplikasi web katalog teknis dan manajemen inventaris suku cadang motor berbahasa Indonesia dengan autentikasi multi-role dan pengelolaan **Role-Based Access Control (RBAC)** dinamis.

## URL Aplikasi (Produksi — Cloudflare Pages)

- **Storefront E-Commerce:** https://motora-sparepart.pages.dev/
- **Menu Pembayaran, Keranjang & Struk Belanja:** https://motora-sparepart.pages.dev/pembayaran
- **Dashboard Admin, Pesanan & RBAC:** https://motora-sparepart.pages.dev/admin
- **Kontak WhatsApp Bengkel:** `085780165134` (https://wa.me/6285780165134)

## Informasi Metode Pembayaran Toko

- **QRIS:** Merchant `PANJEP STORE, DIGITAL & K` (`NMID: ID1026553416755`, tampil di `/pembayaran`)
- **Transfer Bank:** No. Rekening `000451015123` a.n. **Reffanza Ramadhani**
- **GoPay / ShopeePay:** `085780165134` a.n. **Reffanza Ramadhani**
- **Bayar di Bengkel / COD:** Pembayaran langsung saat ambil barang di bengkel atau terima kurir.

## Akun Demo Pengujian (3 Role)

| Role | Username | Email | Kata Sandi | Halaman Login | Hak Akses Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Administrator** (`admin`) | `admin` | `admin@motora.id` | `AdminMotora123!` | `/admin` | Akses penuh (CRUD) katalog sparepart, kategori, pemasok, pesanan, transaksi, laporan, pengguna, dan matriks RBAC |
| **Manajer / Owner** (`manager`) | `manajer` | `manajer@motora.id` | `ManajerMotora123!` | `/admin` | Tinjau/setujui/selesaikan pesanan, catat penjualan, lihat laporan & ekspor CSV, kelola pengguna dan matriks RBAC |
| **Pelanggan / Member** (`member`) | `pelanggan` | `pelanggan@motora.id` | `MemberMotora123!` | `/` (Storefront) | Daftar/masuk member, CRUD daftar simpan (wishlist), dan CRUD pengajuan pesanan suku cadang |

## Fitur Utama

1. **Katalog Sparepart & Galeri Foto (`/api/parts`, `/api/images`):** 80 SKU suku cadang lintas 10 kelompok sistem kendaraan dengan pencarian cepat, filter kecocokan motor, paginasi, dan manajemen foto.
2. **Kelompok Kategori (`/api/categories`):** Tambah, ubah, dan hapus kategori dengan pemindahan produk otomatis.
3. **Mitra Pemasok (`/api/suppliers`):** CRUD data distributor pemasok suku cadang.
4. **Kelola Pesanan & Persetujuan (`/api/orders`):** Buat pesanan bengkel maupun tinjau pesanan storefront, cari & filter status, ubah item/jumlah, serta persetujuan (`pending` -> `approved` -> `completed` otomatis memotong stok dan mencatat transaksi penjualan).
5. **Transaksi & Laporan (`/api/transactions`):** Pencatatan barang masuk, penjualan, riwayat mutasi, rekap per sparepart, dan ekspor CSV.
6. **Manajemen Pengguna & Matriks RBAC (`/api/users`, `/api/roles`):** CRUD akun multi-role (hash PBKDF2-SHA256 + cookie sesi `HttpOnly`) serta pengaturan hak akses `Create`, `Read`, `Update`, `Delete` pada 9 modul secara dinamis.

## Menjalankan di Lokal

1. Pastikan **Node.js 22.13+** terpasang.
2. Jalankan migrasi dan seed awal lokal bila database `.data/motora.db` belum ada:
   ```bash
   npm run seed:local
   ```
3. Jalankan server pengembangan lokal:
   ```bash
   npm start
   ```
   Buka **http://127.0.0.1:3000** (Storefront) atau **http://127.0.0.1:3000/admin** (Dashboard Admin).
4. Jalankan pengujian otomatis:
   ```bash
   node --test
   ```

## Struktur Proyek

- `public/` : Halaman storefront (`storefront.html`, `storefront.css`, `storefront.js`), dashboard admin (`index.html`, `style.css`, `operations.css`, `app.js`, `operations.js`), font, dan foto katalog (`/media/*.webp`).
- `server/` : Router Worker (`dispatch.mjs`), REST API + Auth + RBAC (`api.mjs`), data seed (`seed.mjs`), dan tes otomatis (`api.test.mjs`, `rbac.test.mjs`).
- `drizzle/` : Migrasi SQLite/D1 berurutan (`0000_inventory.sql`, `0001_categories_images.sql`, `0002_auth_rbac_member.sql`).
- `scripts/` : Server lokal Node (`local.mjs`), utilitas DB lokal (`local-db.mjs`), seed (`seed-local.mjs`), dan bundler Worker (`build.mjs`).

Panduan deployment Cloudflare Workers, Cloudflare D1, dan R2 tersedia di [CLOUDFLARE_DEPLOY.md](CLOUDFLARE_DEPLOY.md).
