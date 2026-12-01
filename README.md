# Wedding Invitation

Website undangan digital single-event dengan tema midnight navy, putih, dan dusty blue hydrangea. Aplikasi dibuat menggunakan React + Vite + TypeScript, Supabase, dan Vercel.

## Fitur
- Halaman undangan mobile-first pada `/i/:token`
- Sapaan personal berdasarkan token unik, bukan nama di query string
- RSVP dan ucapan tamu
- Dashboard admin di `/admin`
- Kelola daftar tamu, buat/copy link undangan, impor/ekspor CSV
- Ringkasan RSVP dan moderasi ucapan
- Edit konten acara melalui dashboard
- Galeri membaca data dari tabel `gallery_items`

## 1. Persiapan Supabase
1. Buat proyek gratis di https://supabase.com.
2. Buka **SQL Editor**.
3. Jalankan seluruh isi `supabase/schema.sql`.
4. Buka **Project Settings > API**, salin Project URL dan anon/public key.
5. Salin `.env.example` menjadi `.env`, lalu isi:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Jangan pernah memasukkan `service_role` key ke frontend.

## 2. Buat akun admin
1. Di Supabase buka **Authentication > Users**.
2. Tambahkan user admin menggunakan email dan password yang aman.
3. Login melalui `/admin/login`.

Catatan keamanan: kebijakan tabel admin pada starter ini mengizinkan role `authenticated`. Untuk produksi, batasi akses ke email admin tertentu atau gunakan tabel `admin_users` dan policy berbasis `auth.uid()`. Jangan membagikan akun admin kepada tamu.

## 3. Jalankan lokal
```bash
npm install
npm run dev
```
Buka alamat lokal yang ditampilkan Vite. Untuk build:
```bash
npm run build
npm run preview
```

## 4. Deploy ke Vercel
1. Upload project ini ke GitHub.
2. Impor repository ke https://vercel.com.
3. Tambahkan Environment Variables yang sama dengan `.env`.
4. Deploy. File `vercel.json` sudah mengatur fallback route untuk URL `/i/:token` dan `/admin`.

## 5. Membuat link personal
1. Login ke `/admin`.
2. Buka menu **Daftar Tamu**.
3. Tambahkan nama tamu dan label keluarga bila diperlukan.
4. Sistem membuat token acak 12 karakter.
5. Salin link yang muncul. Format: `https://domain-anda.vercel.app/i/TOKEN`.

## 6. Menambahkan foto galeri
Tambahkan URL gambar publik ke tabel `gallery_items` di Supabase, atau kembangkan dashboard untuk upload ke Supabase Storage. Kolom yang digunakan:
- `image_url`
- `caption`
- `sort_order`
- `published`

## 7. Hal yang perlu dikonfigurasi sebelum dipakai
- Ganti nama pengantin, orang tua, tanggal, jam, venue, alamat, dan Google Maps di Admin.
- Masukkan foto galeri.
- Atur rekening hadiah bila digunakan.
- Ganti placeholder demo dan lakukan pengujian RSVP menggunakan token tamu.
- Tambahkan proteksi anti-spam/rate limiting untuk endpoint publik sebelum acara.
- Batasi policy admin ke akun admin yang ditunjuk sebelum produksi.
- Fitur musik saat ini hanya berupa kontrol UI; belum ada file audio yang terpasang. Autoplay tidak digunakan.
