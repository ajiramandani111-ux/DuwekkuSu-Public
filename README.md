## Persyaratan penggunaan

DuwekkuSu bisa digunakan lewat website untuk mencatat pemasukan dan pengeluaran, mengelola buku kas, serta melihat laporan. Bot WhatsApp bersifat opsional dan memungkinkan pengguna mencatat transaksi dari grup WhatsApp pribadi

| Peran | Yang dibutuhkan |
|---|---|
| Pengguna website | Browser, koneksi internet, dan email aktif untuk mendaftar serta menerima tautan verifikasi. |
| Pengelola website | Proyek Supabase, URL proyek, publishable key, konfigurasi pengiriman email, dan hosting statis seperti InfinityFree. |
| Pengguna bot | Akun DuwekkuSu, WhatsApp aktif, grup yang hanya berisi akun sendiri, serta perangkat yang bisa menjalankan Node.js 24 atau lebih baru. |

## Menggunakan website

1. Buka alamat website DuwekkuSu.
2. Pilih **Buat akun**, isi email dan kata sandi, lalu buka tautan verifikasi dari email.
3. Masuk dengan akun yang sudah diverifikasi. Buku **Pribadi** dan **Kas** dibuat saat pertama kali masuk.
4. Pilih buku, lalu catat pemasukan atau pengeluaran. Setiap akun hanya dapat mengakses buku dan transaksi miliknya.

## Memasang website

1. Buat proyek Supabase untuk website publik. Jalankan `setup.sql` sekali pada proyek yang masih kosong.
2. Aktifkan pendaftaran dan konfirmasi email di Supabase Auth. Siapkan SMTP untuk mengirim email verifikasi kepada pengguna publik.
3. Atur alamat HTTPS website pada **Site URL** dan daftarkan URL lengkap `index.html` pada **Redirect URLs** di Supabase Auth.
4. Isi `htdocs/config.js` dengan URL dan **publishable key** proyek Supabase. Simpan kunci admin atau `service_role` di luar kode website.
5. Unggah **isi** folder `htdocs/` ke folder `htdocs` di InfinityFree. Pastikan file utama berada di `htdocs/index.html`.
6. Sebelum membagikan URL, uji pendaftaran dengan dua akun. Pastikan email verifikasi sampai dan masing-masing akun hanya dapat melihat serta mengubah datanya sendiri.

## Menjalankan bot WhatsApp

Bot bisa dijalankan di Termux, komputer, atau server. Gunakan grup WhatsApp khusus dengan satu anggota, yaitu nomor yang kamu tautkan ke bot.

1. Buka folder `bot/` dan jalankan:

   ```bash
   npm ci --ignore-scripts
   npm test
   ```

2. Salin `.env.example` menjadi `.env`. Isi `OWNER_WA` dengan nomor WhatsApp sendiri dalam format `62`, tanpa tanda `+` atau spasi. Biarkan `MODE=demo` untuk percobaan.
3. Jalankan `npm start`. Pindai QR lewat **WhatsApp → Perangkat tertaut → Tautkan perangkat**. Jika bot dan WhatsApp ada di HP yang sama, tampilkan QR di layar lain secara privat.
4. Kirim `hubungkan` diikuti kode yang muncul di terminal ke grup pilihanmu. Setelah grup tertaut, kirim `menu` untuk melihat daftar perintah.
5. Untuk mengakses data asli, hentikan bot lalu lengkapi `.env`:

   | Pengaturan | Nilai |
   |---|---|
   | `MODE` | `live` |
   | `DU_SUPABASE_URL` | URL proyek Supabase yang dipakai website |
   | `DU_SUPABASE_PUBLISHABLE_KEY` | Publishable key proyek yang sama |
   | `DU_EMAIL` | Email akun DuwekkuSu milikmu |
   | `DU_PASSWORD` | Kata sandi akun DuwekkuSu milikmu |

6. Jalankan kembali `npm start`, kirim `saldo semua`, lalu cocokkan hasilnya dengan website. Untuk mencatat transaksi, coba `kemarin makan 15k`, periksa draf, lalu balas `simpan` atau `batal`.

Daftar perintah lengkap tersedia di `bot/MENU.txt`.

## Privasi dan batasan

- Simpan `.env`, QR, kode penautan, dan berkas sesi WhatsApp di perangkat yang menjalankan bot. Untuk hosting web, unggah hanya isi `htdocs/`.
- Jalankan satu proses bot per sesi WhatsApp. Jika perangkat mati atau kehilangan internet, pesan yang dikirim selama bot offline bisa terlewat. Cek riwayat di website sebelum mengulang transaksi yang statusnya belum jelas.
- Mode `demo` menyimpan data simulasi di memori. Mode `live` membaca dan menyimpan transaksi lewat akun DuwekkuSu yang diatur pada perangkat.
- Bot menggunakan Baileys, integrasi WhatsApp Web tidak resmi. Perubahan pada WhatsApp dapat mengganggu koneksi dan penggunaan akun dapat dibatasi.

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
