---
trigger: always_on
description: Konteks proyek Motora Sparepart (Cloudflare Workers + D1): path, arsitektur, status redesign, dan pekerjaan terbuka.
---

# Motora Sparepart: konteks proyek

Toko dan inventaris sparepart motor, bahasa Indonesia. Repo: https://github.com/Reffanzaramadhani/motora-sparepart. Produksi: https://motora.reffanzaramadhani344.workers.dev/

## Sumber kebenaran

Folder kerja: `C:\Users\reffa\.copilot\repos\motora-sparepart` (satu-satunya repo Git, branch `master`).

Jangan mengedit `C:\Users\reffa\OneDrive\Documents\motora-sparepart`: bukan repo Git dan strukturnya tercampur salinan lama.

## Arsitektur

- Worker entry `dist/server/index.js`, dibuat oleh `scripts/build.mjs` yang meng-embed seluruh `public/` dan menyalin `drizzle/`.
- `server/dispatch.mjs`: `/` ke `storefront.html`, `/admin` dan `/index.html` ke dashboard admin.
- `server/api.mjs`: memakai `env.DB` (D1) dan `env.MEDIA_BUCKET` (R2 opsional).
- `scripts/local.mjs`: server lokal Node, port 3000, database `.data/motora.db`.
- Migrasi: `drizzle/0000_inventory.sql`, `drizzle/0001_categories_images.sql`. Jangan ubah migrasi lama.
- Autentikasi admin opsional lewat secret `ADMIN_TOKEN`.

## Kondisi penting

- `database_id` di `wrangler.jsonc` masih placeholder `REPLACE_WITH_DATABASE_ID`. Deploy produksi belum tentu terhubung ke D1 yang benar.
- Blok `r2_buckets` sedang dikomentari: unggah berkas nonaktif, katalog `/media/*` tetap berjalan.
- Test suite merah (1 lulus, 10 gagal) karena refactor pemisahan seed belum tuntas: `server/api.mjs` masih mengimpor `seedDemo`, dan `scripts/local-db.mjs` menerapkan migrasi pending secara default.
- Folder aset harus bernama huruf kecil `public/media` agar cocok dengan referensi `/media/...`. Windows menyembunyikan perbedaan huruf besar-kecil (`core.ignorecase=true`), Cloudflare Linux tidak.

## Status redesign storefront (2026-11-30)

Arah visual dipilih pengguna: **Katalog teknis**, dial ENERGY 2 / RHYTHM 2 / MOTION 1. Kertas hangat, tinta, satu aksen oranye industri, monospace untuk kode sparepart. Menggantikan desain klon Apple sebelumnya.

Sudah dikerjakan: `public/storefront.css` ditulis ulang, `storefront.html` dan `storefront.js` diperbarui (dimensi gambar, font Inter variable self-hosted, em dash dihapus, target sentuh minimal 44px, kontras lolos AA).

Terverifikasi lewat browser: 11 sparepart tampil, gambar 200, pencarian, filter, dialog detail, Escape menutup dialog, form kecocokan, kategori, mobile 390px tanpa overflow, dashboard admin tetap utuh.

Belum terselesaikan: laporan Delivery Gate antislop, dan verifikasi Tab murni (fokus otomasi terhalang batas alat, bukan cacat halaman).

Jangan menyentuh halaman admin: dinyatakan sudah benar oleh pengguna.
