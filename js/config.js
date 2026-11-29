// =====================================================================
// KONFIGURASI — isi 3 nilai pertama setelah membuat project Supabase.
// Selama SUPABASE_URL masih kosong, aplikasi berjalan dalam MODE DEMO
// (data hanya tersimpan di HP/browser ini, akun demo: falda / 123456).
// =====================================================================
export const CONFIG = {
  // Supabase > Project Settings > API > Project URL
  SUPABASE_URL: 'https://yoongobdmuerlgvydfia.supabase.co',
  // Supabase > Project Settings > API Keys > anon / publishable key (BUKAN service_role)
  SUPABASE_KEY: 'sb_publishable_dJQgWzBcFYIuOZ4jdYI7qg_LNlRUblC',
  // Email asli milik admin utama. Setiap username dipetakan ke alamat plus:
  // contoh: emailkamu@gmail.com -> emailkamu+budi@gmail.com (email tidak dikirim, hanya penanda akun)
  EMAIL_BASE: 'falda.morihasian.10@gmail.com',

  APP_NAME: 'Siap CPNS',
  // Perkiraan mulai SKD CPNS 2026 (jadwal resmi: 2–21 Februari 2027). Bisa diubah tiap user di Profil.
  SKD_START: '2027-02-02',
  // Nilai ambang batas SKD formasi umum (Kepmen PANRB 674/2026)
  PG: { TWK: 65, TIU: 80, TKP: 166 },
  // Komposisi soal try out penuh
  TRYOUT: { TWK: 30, TIU: 35, TKP: 45, MENIT: 100 },
  MINI: { TWK: 8, TIU: 10, TKP: 12, MENIT: 27 },
  HARIAN: { TWK: 5, TIU: 5, TKP: 5 },
  // Target waktu per soal (detik) untuk analisis kecepatan
  TARGET_DETIK: { TWK: 40, TIU: 60, TKP: 35 },
};
