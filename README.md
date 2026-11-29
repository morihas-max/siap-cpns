# Siap CPNS — Aplikasi Latihan SKD 2026

Aplikasi web (PWA) untuk latihan harian SKD CPNS. Bisa dipasang di HP seperti aplikasi biasa. Datanya tersimpan di **Supabase** (gratis), dan aplikasinya di-hosting di **GitHub Pages** (juga gratis).

## Isi aplikasi

| Menu | Isi |
| --- | --- |
| Beranda | Streak harian, target 15 soal/hari, estimasi nilai SKD per subtes, materi yang perlu didalami |
| Belajar | 22 modul: strategi SKD, 5 materi TWK, 10 materi TIU, 6 aspek TKP (sesuai Kepmen PANRB 674/2026) |
| Latihan | Latihan harian (fokus ke materi lemah), latihan per materi, mini try out 30 soal/27 menit, try out penuh 110 soal/100 menit, ulang soal salah |
| Hasil | Nilai per subtes, cek ambang batas 65/80/166, pembahasan setiap soal, saran materi |
| Progres | Analisis otomatis: akurasi & kecepatan per materi, tren 2 minggu, grafik harian, riwayat try out, riwayat sesi |
| Admin | Progres semua pengguna, tambah/aktifkan/nonaktifkan akun, reset PIN, atur co-admin, kelola & impor bank soal |

**Peran akun**

- **Admin utama (owner):** akun pertama yang dibuat. Bisa melakukan semuanya, termasuk mengangkat co-admin dan menghapus akun.
- **Co-admin:** bisa melihat progres semua user dan admin, menambah user, reset PIN user, dan mengelola bank soal.
- **User:** latihan dan melihat progresnya sendiri.

## Struktur folder

```
index.html, manifest.webmanifest, sw.js, README.md
css/style.css
js/config.js      <- satu-satunya file yang perlu kamu isi
js/main.js, backend.js, state.js, ui.js, analysis.js, quiz.js, views.js, admin.js
icons/            <- ikon aplikasi
data/             <- bank soal untuk mode demo + template_soal.csv
supabase/         <- 3 file SQL untuk database
```

## Coba dulu tanpa server (mode demo)

Selama `SUPABASE_URL` di `js/config.js` masih kosong, aplikasi berjalan dalam mode demo. Data hanya tersimpan di browser.
Akun demo: **falda / 123456** (admin utama) dan **demo / 111111** (user).

## Langkah pemasangan (± 20 menit)

### 1. Buat database di Supabase

1. Daftar di <https://supabase.com> (gratis), lalu **New project**. Pilih region **Southeast Asia (Singapore)** dan simpan database password.
2. Buka **SQL Editor → New query**. Jalankan ketiga file ini **berurutan** (tempel isinya, lalu klik Run):
   1. `supabase/01_schema.sql`
   2. `supabase/02_seed_modules.sql`
   3. `supabase/03_seed_questions_batch1.sql`
3. Buka **Authentication → Sign In / Providers → Email**:
   - **Matikan "Confirm email"** (wajib; akun dibuat admin, tidak ada email verifikasi).
   - Biarkan **"Allow new users to sign up" tetap aktif**. Fitur ini dipakai admin untuk membuat akun dari aplikasi. Akun yang mendaftar sendiri lewat API tidak bisa melihat apa pun sebelum diaktifkan admin.

### 2. Buat akun admin utama (kamu)

Akun **pertama** yang dibuat otomatis menjadi admin utama, jadi lakukan langkah ini segera setelah menjalankan SQL.

1. Tentukan `EMAIL_BASE`, yaitu email asli milikmu, misalnya `emailkamu@gmail.com`. Setiap username dipetakan ke alamat plus, misalnya `emailkamu+budi@gmail.com`. Email tidak pernah dikirim; alamat ini hanya penanda akun, dan kalau Supabase suatu saat mengirim email, emailnya masuk ke kotakmu sendiri.
2. Di Supabase buka **Authentication → Users → Add user → Create new user**:
   - Email: `emailkamu+falda@gmail.com` (ganti `falda` dengan username yang kamu mau)
   - Password: PIN 6 digit, misalnya `482915`
   - Centang **Auto Confirm User**
3. Cek di **Table Editor → profiles**: baris pertama harus ber-role `owner` dan `approved = true`.

### 3. Hubungkan aplikasi

Buka **Project Settings → API Keys** (atau Data API), lalu isi `js/config.js`:

```js
SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
SUPABASE_KEY: 'sb_publishable_... atau anon key',   // BUKAN service_role / secret
EMAIL_BASE: 'emailkamu@gmail.com',
```

Kunci *publishable/anon* memang aman dipasang di aplikasi publik, karena keamanan data dijaga oleh aturan Row Level Security di database. **Jangan pernah** memasukkan kunci `service_role`/`secret`.

### 4. Hosting di GitHub Pages

1. Buat repo baru di GitHub, misalnya `siap-cpns` (Public).
2. **Add file → Upload files**, lalu unggah seluruh isi folder ini dengan struktur folder tetap sama.
3. Buka **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
4. Tunggu 1–2 menit. Aplikasi akan tersedia di `https://username-github.github.io/siap-cpns/`.

### 5. Pasang di HP

Buka alamat tadi di **Chrome Android**, lalu buka menu **⋮ → Instal aplikasi** (atau "Tambahkan ke layar utama"). Di iPhone, buka di Safari lalu pilih **Bagikan → Tambahkan ke Layar Utama**.

### 6. Tambah pengguna

Masuk dengan akun admin utama, buka **Admin → + Tambah pengguna**, lalu isi nama, username, dan PIN 6 digit. Pilih peran User atau Co-admin, kemudian bagikan username dan PIN ke orangnya.

## Menambah soal mingguan

Soal baru dikirim dalam bentuk file **CSV** dengan format yang sama seperti `data/template_soal.csv`. Cara memasukkannya:

1. Buka **Admin → Bank soal → Impor CSV**.
2. Pilih file atau tempel isinya, klik **Periksa** (baris yang salah format akan ditolak dengan alasannya), lalu klik **Impor**.
3. Soal dengan `kode` yang sama akan diperbarui, bukan diduplikasi.
4. Pengguna mendapat soal baru otomatis (maks. 6 jam), atau langsung lewat **Profil → Perbarui bank soal**.

Kolom CSV: `kode, subtes, kelompok, materi, tingkat, soal, opsi_a … opsi_e, kunci, skor_a … skor_e, pembahasan, batch, aktif`.

- TWK/TIU: isi `kunci` (A–E); skor terisi otomatis.
- TKP: isi `skor_a`–`skor_e` dengan nilai 1–5.
- Nama `materi` harus sama persis dengan yang sudah ada agar masuk ke analisis yang benar.
- Teks soal mendukung **tebal**, tabel `| a | b |` (untuk soal matriks), dan `>` kutipan paragraf.

Cadangan data: **Admin → Bank soal → Ekspor CSV**.

## Memperbarui aplikasi

Setiap kali mengganti file di GitHub, **naikkan versi di `sw.js`** (misalnya `siapcpns-v1` menjadi `siapcpns-v2`). Tanpa langkah ini, HP pengguna tetap memakai versi lama dari cache.

## Catatan batas paket gratis Supabase

- Project gratis **dijeda otomatis jika tidak ada aktivitas selama 7 hari**. Kalau aplikasi dipakai harian, ini tidak akan terjadi. Kalau sempat terjeda, buka dashboard Supabase lalu klik **Restore**.
- Kapasitas 500 MB database jauh lebih dari cukup untuk puluhan pengguna dan ribuan soal.

## Lupa PIN / masalah umum

| Masalah | Solusi |
| --- | --- |
| User lupa PIN | Admin → pilih pengguna → Reset PIN |
| Admin utama lupa PIN | Supabase → Authentication → Users → pilih akun → ubah password; atau jalankan di SQL Editor: `update auth.users set encrypted_password = extensions.crypt('123456', extensions.gen_salt('bf')) where email = 'emailkamu+falda@gmail.com';` |
| "Akun belum aktif: matikan Confirm email" | Langkah 1.3 belum dilakukan |
| Login berhasil tetapi soal kosong | Akun belum di-approve, atau file SQL 02/03 belum dijalankan |
| Hasil latihan offline | Disimpan di HP dan dikirim otomatis saat online kembali |
