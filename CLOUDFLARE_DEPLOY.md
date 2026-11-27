# Motora — Cloudflare Workers + D1

Paket ini harus di-deploy sebagai **Worker berbasis JavaScript**, bukan melalui fitur upload Static Assets. Konfigurasi `main` menunjuk ke `dist/server/index.js`; perintah deploy akan membangun file tersebut lalu mengunggah Worker beserta kode backend.

## Windows (PowerShell)

1. Buka folder project (yang berisi `package.json` dan `wrangler.jsonc`).
2. Pasang dependensi: `npm install`
3. Login Wrangler (sekali saja): `npx wrangler@latest login`
4. Pastikan `database_id` di `wrangler.jsonc` sudah berupa UUID milik database `motora-db` kamu (diisi otomatis oleh `npm run d1:create` bila belum pernah dibuat). **Jangan mengganti nilai UUID yang sudah ada.**
5. Terapkan migrasi ke database produksi (menambah tabel `categories` dan `product_images`, tidak menghapus data lama): `npm run d1:migrate:remote`
6. Build dan deploy: `npm run deploy`

Nama Worker pada konfigurasi adalah `motora` agar `npm run deploy` memperbarui Worker production di `https://motora.reffanzaramadhani344.workers.dev/`. Jika nama Worker di akun kamu berbeda, ubah properti `name` di `wrangler.jsonc` sebelum deploy.

## Penting: jangan upload ZIP melalui tombol upload Static Assets

Dashboard upload static assets hanya menerbitkan file statis. Gunakan perintah `npm run deploy` dari terminal seperti langkah di atas.

## Fitur baru pada versi ini

- **Storefront premium** — hero animasi, strip statistik dinamis, kartu kategori & produk dari database, skeleton loading, galeri foto di detail produk, indikator stok, animasi reveal mengikuti `prefers-reduced-motion`.
- **Hapus produk dengan aman** — produk dengan riwayat transaksi otomatis **diarsipkan** (soft delete, bisa diaktifkan kembali); produk tanpa riwayat dihapus permanen beserta fotonya. Konfirmasi selalu ditampilkan dengan nama produk.
- **Kategori dinamis** — CRUD kategori di dashboard (halaman Kategori / tombol "Kelola kategori"). Mengganti nama kategori ikut menyelaraskan produk. Menghapus kategori yang masih dipakai wajib memilih kategori tujuan; produk dipindahkan otomatis. Kategori baru langsung muncul di form produk, filter, dan storefront.
- **Multi-foto per produk** — galeri foto per produk: pilih dari katalog media atau unggah berkas; tetapkan foto utama; hapus foto tertentu. Foto utama tampil di katalog, seluruh galeri tampil di detail produk.
- **Autentikasi admin opsional** — set secret `ADMIN_TOKEN` maka seluruh endpoint tulis menuntut header `X-Admin-Token` (atau `Authorization: Bearer`). Dashboard admin meminta token saat dibutuhkan dan menyimpannya di sessionStorage. Tanpa secret, perilaku tetap seperti sebelumnya (mode terbuka).
  - PowerShell: `npx wrangler@latest secret put ADMIN_TOKEN` lalu masukkan token rahasia.
  - Lokal: `ADMIN_TOKEN=rahasia npm run dev`.

## Penyimpanan gambar (opsional, Cloudflare R2)

Foto yang diunggah tersimpan di bucket R2 dengan binding `MEDIA_BUCKET`. Tanpa binding ini, admin tetap bisa memakai gambar dari katalog media statis (`/media/*`); hanya tombol unggah yang nonaktif. Untuk mengaktifkan:

1. `npx wrangler@latest r2 bucket create motora-media`
2. Buka `wrangler.jsonc`, hapus komentar pada blok `r2_buckets` di bagian bawah berkas.
3. `npm run deploy`

Batasan unggah: WebP/PNG/JPG maksimal 2 MB per berkas, maksimal 8 foto per produk. Tipe berkas diverifikasi dari isi berkas (magic bytes), bukan hanya nama/MIME. Pengembangan lokal menyediakan bucket tiruan di `.data/media` sehingga alur unggah bisa diuji tanpa akun R2.

## Migrasi database

`drizzle/0001_categories_images.sql` menambah tabel `categories` dan `product_images` (dengan index), lalu mengisi kategori dan foto utama dari data produk yang sudah ada. Migration lama tidak diubah; tidak ada reset atau penghapusan data. Jalankan pada database lokal (otomatis saat `npm run dev` pertama kali setelah update) dan produksi (`npm run d1:migrate:remote`) sebelum deploy.

## Verifikasi

Setelah deploy, buka URL `workers.dev` yang ditampilkan Wrangler. Endpoint `/api/state` harus mengembalikan JSON berisi `parts`, `categories`, dan `images`; halaman utama adalah storefront pelanggan, dashboard admin di `/index.html` (alias `/admin`).

## Keamanan

Tanpa `ADMIN_TOKEN`, endpoint tulis tetap terbuka — batasi akses dashboard dengan Cloudflare Access, atau set secret `ADMIN_TOKEN` untuk mengaktifkan autentikasi token bawaan. Data contoh akan di-seed otomatis pada akses awal ke `/api/state` jika database belum berisi seed demo.
