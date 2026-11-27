# Motora — Cloudflare Workers + D1

Paket ini harus di-deploy sebagai **Worker berbasis JavaScript**, bukan melalui fitur upload Static Assets. Konfigurasi `main` menunjuk ke `dist/server/index.js`; perintah deploy akan membangun file tersebut lalu mengunggah Worker beserta kode backend.

## Windows (PowerShell)

1. Ekstrak ZIP ini.
2. Buka folder `motora-sparepart` hasil ekstrak. Pastikan di folder itu terlihat `package.json` dan `wrangler.jsonc`.
3. Klik kanan area kosong folder sambil menekan Shift, lalu pilih **Open in Terminal** (atau buka PowerShell dan `cd` ke folder tersebut).
4. Jalankan: `npm install`
5. Login: `npx wrangler@latest login`
6. Buat database D1: `npm run d1:create`
7. Terapkan tabel produksi: `npm run d1:migrate:remote`
8. Deploy backend + frontend: `npm run deploy`

Nama Worker pada konfigurasi ini disetel ke `lively-brook-c18b` agar deployment Wrangler memperbarui Worker yang sudah dibuat, bukan membuat nama baru. Jika nama Worker di akun kamu berbeda, ubah properti `name` di `wrangler.jsonc` sebelum deploy.

## Penting: jangan upload ZIP melalui tombol upload Static Assets

Dashboard upload static assets hanya menerbitkan file statis. Itu menghasilkan Worker tanpa runtime backend dan menyebabkan pesan bahwa bindings tidak dapat ditambahkan. Gunakan perintah `npm run deploy` dari terminal seperti langkah di atas.

## Setelah database dibuat

Perintah `npm run d1:create` seharusnya mengisi `database_id` di `wrangler.jsonc`. Periksa bahwa nilainya sudah berupa UUID dan bukan `REPLACE_WITH_DATABASE_ID`. Binding yang dipakai aplikasi adalah `DB`.

## Verifikasi

Setelah `npm run deploy` selesai, buka URL `workers.dev` yang ditampilkan Wrangler. Endpoint `/api/state` harus mengembalikan JSON; bila D1 belum dimigrasikan atau binding belum benar, endpoint akan mengembalikan error.

## Keamanan

Dashboard operasional dan endpoint tulis belum memiliki autentikasi aplikasi. Sebelum memakai data toko sungguhan, batasi akses dashboard dan endpoint perubahan data dengan Cloudflare Access. Data contoh akan di-seed otomatis pada akses awal ke `/api/state` jika database belum berisi seed demo.
