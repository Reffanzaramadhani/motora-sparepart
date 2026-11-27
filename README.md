# Motora

Aplikasi inventaris sparepart motor berbahasa Indonesia. Gunakan katalog untuk mencari komponen, mencatat barang masuk dan penjualan, lalu melihat riwayat serta laporan. Data awal merupakan contoh untuk demonstrasi tugas.

Halaman utama adalah **storefront pelanggan** (katalog premium dengan kategori dinamis, pencarian, filter kecocokan motor, dan galeri foto produk). Dashboard operasional (inventaris, transaksi, laporan, kategori) tersedia di `/index.html` atau `/admin`.

## Menjalankan di komputer

1. Pasang Node.js versi 22.13 atau lebih baru.
2. Buka terminal di folder proyek yang berisi `package.json`.
3. Jalankan `npm start` dan buka **http://127.0.0.1:3000** di browser.

Aplikasi memakai modul bawaan Node.js. Pada komputer lokal, data tersimpan di `.data/motora.db`. Jalankan kembali dari folder proyek yang sama untuk melanjutkan menggunakan data tersebut. Server lokal secara bawaan hanya mendengarkan koneksi dari komputer sendiri.

Migrasi baru (`0001_categories_images.sql`) diterapkan otomatis oleh server lokal saat pertama kali dijalankan setelah pembaruan ini. Untuk mengaktifkan autentikasi admin di lokal: `ADMIN_TOKEN=rahasia-kamu npm run dev`.

## Struktur proyek

- `public/` berisi antarmuka, gaya tampilan, dan gambar ilustrasi.
- `server/` berisi API inventaris dan data contoh.
- `drizzle/` berisi skema dan migrasi database.
- `scripts/` berisi server lokal dan proses pembuatan paket Worker.

Perintah `npm run build` menghasilkan Worker di `dist/server/index.js`. Untuk deployment yang memakai Cloudflare D1, sediakan binding `DB` dan terapkan migrasi dalam urutan nama file. Database lokal terpisah dari database pada hosting.

Panduan deployment Cloudflare, autentikasi admin, dan penyimpanan gambar R2: lihat [CLOUDFLARE_DEPLOY.md](CLOUDFLARE_DEPLOY.md).
