# DuwekkuSu

Website pencatatan keuangan multiakun dan bot WhatsApp yang dijalankan sendiri.

## Website

Ikuti PANDUAN.txt untuk menyiapkan Supabase Auth dan RLS, lalu unggah isi htdocs/ ke InfinityFree. Jalankan setup.sql pada proyek Supabase kosong. Uji pemisahan data menggunakan dua akun sebelum merilis website.

## Bot WhatsApp

Setiap pengguna memasang bot untuk nomor dan grup privatnya sendiri. Bot menggunakan Baileys dan membutuhkan Node.js 24 atau lebih baru. Jalankan satu proses bot per sesi WhatsApp. Di Termux pastikan Node.js dan npm tersedia.

1. Masuk ke folder bot.
2. Jalankan npm ci --ignore-scripts dan npm test.
3. Salin .env.example menjadi .env. Isi OWNER_WA dengan nomor sendiri dalam format 62.
4. Jalankan npm start dengan MODE=demo. Pindai QR dari WhatsApp dan kirim kode penautan ke grup beranggota satu. Untuk Termux di HP yang sama, tampilkan QR pada layar lain secara privat agar bisa dipindai.
5. Uji menu. Hentikan proses, lalu isi DU_SUPABASE_URL dan DU_SUPABASE_PUBLISHABLE_KEY dengan konfigurasi proyek website. Isi DU_EMAIL dan DU_PASSWORD dengan login akun DuwekkuSu sendiri, ubah MODE=live, dan jalankan ulang. Cek saldo semua.
6. Lihat MENU.txt untuk daftar perintah.

Untuk Windows bisa gunakan MULAI.cmd. Untuk Termux simpan bot di direktori privat aplikasi. Unggah hanya isi htdocs/ ke InfinityFree. Simpan .env dan sesi WhatsApp di perangkat yang menjalankan bot. Di mode live, Supabase Auth dan RLS membatasi bot ke akun yang digunakan untuk login.

Baileys menggunakan koneksi WhatsApp Web tidak resmi. Perubahan WhatsApp dapat memengaruhi kompatibilitas dan membatasi akun.
