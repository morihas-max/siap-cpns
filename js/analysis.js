// Analisis progres: statistik per materi, estimasi nilai SKD, rekomendasi, streak.
import { CONFIG } from './config.js';
import { dayKey } from './ui.js';

export const SUBTES = ['TWK', 'TIU', 'TKP'];
export const SUBTES_NAMA = { TWK: 'Tes Wawasan Kebangsaan', TIU: 'Tes Intelegensia Umum', TKP: 'Tes Karakteristik Pribadi' };
// Target "aman" penguasaan materi (lebih tinggi dari ambang batas agar kuat saat perankingan)
const TARGET = { TWK: 65, TIU: 65, TKP: 80 };

// Skor penguasaan 0-100: TWK/TIU = % benar; TKP = rata-rata skor / 5
export function mastery(subtes, s) {
  if (!s || !s.n) return null;
  return subtes === 'TKP' ? (s.skor / s.n) / 5 * 100 : (s.benar / s.n) * 100;
}

export function analyze(bank, history) {
  const qmap = new Map(bank.questions.map(q => [q.id, q]));
  const answers = history.answers.filter(a => qmap.has(a.question_id));
  const now = Date.now(); const cut14 = now - 14 * 864e5;

  // daftar materi dari bank soal
  const materi = {};
  for (const q of bank.questions) {
    const k = q.subtes + '|' + q.materi;
    if (!materi[k]) materi[k] = { subtes: q.subtes, materi: q.materi, total: 0, n: 0, benar: 0, skor: 0, waktu: 0, seen: new Set(), recent: { n: 0, benar: 0, skor: 0 }, old: { n: 0, benar: 0, skor: 0 } };
    materi[k].total++;
  }
  const sub = Object.fromEntries(SUBTES.map(s => [s, { n: 0, benar: 0, skor: 0, waktu: 0 }]));
  const lastByQ = new Map(); // jawaban terakhir per soal

  for (const a of answers) {
    const q = qmap.get(a.question_id); const k = q.subtes + '|' + q.materi; const m = materi[k];
    m.n++; m.benar += a.benar ? 1 : 0; m.skor += a.skor || 0; m.waktu += a.waktu_detik || 0; m.seen.add(q.id);
    const bucket = new Date(a.created_at).getTime() >= cut14 ? m.recent : m.old;
    bucket.n++; bucket.benar += a.benar ? 1 : 0; bucket.skor += a.skor || 0;
    const s = sub[q.subtes]; s.n++; s.benar += a.benar ? 1 : 0; s.skor += a.skor || 0; s.waktu += a.waktu_detik || 0;
    lastByQ.set(q.id, a);
  }

  const list = Object.values(materi).map(m => {
    const mas = mastery(m.subtes, m);
    const recent = mastery(m.subtes, m.recent); const old = mastery(m.subtes, m.old);
    const avgTime = m.n ? m.waktu / m.n : null;
    let status = 'belum';
    if (m.n >= 5) status = mas >= TARGET[m.subtes] ? 'kuat' : mas >= TARGET[m.subtes] - 15 ? 'hampir' : 'lemah';
    else if (m.n > 0) status = 'sedikit';
    return { ...m, seen: m.seen.size, mastery: mas, recentMastery: recent, oldMastery: old,
      trend: recent != null && old != null && m.recent.n >= 5 && m.old.n >= 5 ? recent - old : null,
      avgTime, slow: avgTime != null && avgTime > CONFIG.TARGET_DETIK[m.subtes] * 1.25, status };
  });

  // Estimasi nilai SKD dari akurasi
  const est = {};
  for (const s of SUBTES) {
    const d = sub[s]; const nSoal = CONFIG.TRYOUT[s];
    if (!d.n) { est[s] = null; continue; }
    est[s] = s === 'TKP' ? Math.round(d.skor / d.n * nSoal) : Math.round(d.benar / d.n * nSoal) * 5;
  }
  const estTotal = SUBTES.every(s => est[s] != null) ? est.TWK + est.TIU + est.TKP : null;

  // Aktivitas harian (14 hari)
  const days = [];
  for (let i = 13; i >= 0; i--) days.push(dayKey(new Date(now - i * 864e5).toISOString()));
  const perDay = Object.fromEntries(days.map(d => [d, { soal: 0, benar: 0, n: 0, menit: 0 }]));
  for (const a of answers) { const d = dayKey(a.created_at); if (perDay[d]) { perDay[d].soal++; } }
  for (const t of history.attempts) { const d = dayKey(t.finished_at); if (perDay[d]) perDay[d].menit += (t.durasi_detik || 0) / 60; }
  const activeDays = new Set(history.attempts.map(t => dayKey(t.finished_at)));
  let streak = 0; const today = dayKey();
  for (let i = 0; i < 400; i++) {
    const d = dayKey(new Date(now - i * 864e5).toISOString());
    if (activeDays.has(d)) streak++; else if (d !== today) break;
  }
  const todayCount = perDay[today]?.soal || 0;
  const tryouts = history.attempts.filter(t => t.mode === 'tryout');

  // Rekomendasi: materi dengan celah terbesar terhadap target
  const recs = [];
  const weighted = list.map(m => {
    let gap; let reason;
    if (m.n < 5) { gap = 40 + (m.total > 10 ? 5 : 0); reason = m.n === 0 ? 'Belum pernah dilatih' : `Baru ${m.n} soal dikerjakan`; }
    else {
      gap = TARGET[m.subtes] - m.mastery;
      reason = m.subtes === 'TKP' ? `Rata-rata skor ${(m.skor / m.n).toFixed(2)} dari 5` : `Akurasi ${Math.round(m.mastery)}%`;
      if (m.trend != null && m.trend < -10) { gap += 10; reason += `, turun ${Math.round(-m.trend)} poin dalam 2 minggu`; }
      if (m.slow) { gap += 8; reason += `, rata-rata ${Math.round(m.avgTime)} detik/soal (target ${CONFIG.TARGET_DETIK[m.subtes]})`; }
    }
    // subtes yang estimasinya di bawah ambang batas diberi bobot lebih
    if (est[m.subtes] != null && est[m.subtes] < CONFIG.PG[m.subtes]) gap += 12;
    return { ...m, gap, reason };
  }).filter(m => m.gap > 0).sort((a, b) => b.gap - a.gap);
  for (const m of weighted.slice(0, 4)) recs.push(m);

  const wrongIds = [...lastByQ.values()].filter(a => !a.benar).map(a => a.question_id);
  const subStats = Object.fromEntries(SUBTES.map(s => [s, { ...sub[s], mastery: mastery(s, sub[s]), avgTime: sub[s].n ? sub[s].waktu / sub[s].n : null }]));

  // Ringkasan naratif
  const notes = [];
  for (const s of SUBTES) {
    if (est[s] == null) { notes.push(`${s}: belum ada data. Mulai dengan latihan ${s} 10 soal.`); continue; }
    const diff = est[s] - CONFIG.PG[s];
    notes.push(diff >= 0
      ? `${s}: estimasi ${est[s]} (aman, ${diff} poin di atas ambang batas ${CONFIG.PG[s]}).`
      : `${s}: estimasi ${est[s]}, masih ${-diff} poin di bawah ambang batas ${CONFIG.PG[s]}.`);
  }
  const slowSub = SUBTES.filter(s => subStats[s].avgTime != null && subStats[s].avgTime > CONFIG.TARGET_DETIK[s] * 1.2);
  if (slowSub.length) notes.push(`Kecepatan: ${slowSub.join(', ')} masih lebih lambat dari target. Total waktu SKD hanya 100 menit untuk 110 soal (± 55 detik/soal).`);
  const last7 = days.slice(-7).filter(d => activeDays.has(d)).length;
  notes.push(last7 >= 5 ? `Konsistensi bagus: aktif ${last7} dari 7 hari terakhir.` : `Konsistensi: baru aktif ${last7} dari 7 hari terakhir. Target minimal 5 hari per minggu.`);

  return { qmap, materi: list, sub: subStats, est, estTotal, days, perDay, streak, todayCount, tryouts, recs, wrongIds, lastByQ, notes, last7, totalAnswered: answers.length };
}

// Pilih soal: prioritas soal belum pernah dikerjakan, lalu yang terakhir salah, lalu acak
export function pickQuestions(pool, n, an, { preferWrong = true } = {}) {
  const fresh = [], wrong = [], rest = [];
  for (const q of pool) {
    const last = an?.lastByQ.get(q.id);
    if (!last) fresh.push(q); else if (!last.benar && preferWrong) wrong.push(q); else rest.push(q);
  }
  const r = a => a.sort(() => Math.random() - 0.5);
  return [...r(fresh), ...r(wrong), ...r(rest)].slice(0, n);
}

// Ambil n soal subtes tertentu, disebar merata ke semua materi
export function spreadPick(questions, subtes, n, an, weights = null) {
  const pool = questions.filter(q => q.subtes === subtes);
  const byM = {};
  pool.forEach(q => { (byM[q.materi] ||= []).push(q); });
  const mats = Object.keys(byM);
  if (!mats.length) return [];
  const w = mats.map(m => (weights && weights[m]) || 1);
  const sumW = w.reduce((a, b) => a + b, 0);
  const quota = mats.map((m, i) => Math.floor(n * w[i] / sumW));
  let left = n - quota.reduce((a, b) => a + b, 0);
  const order = mats.map((m, i) => i).sort(() => Math.random() - 0.5);
  for (const i of order) { if (left <= 0) break; quota[i]++; left--; }
  let out = [];
  mats.forEach((m, i) => { out = out.concat(pickQuestions(byM[m], quota[i], an)); });
  if (out.length < n) {
    const used = new Set(out.map(q => q.id));
    out = out.concat(pickQuestions(pool.filter(q => !used.has(q.id)), n - out.length, an));
  }
  return out.slice(0, n);
}

export function scoreAnswer(q, jawaban) {
  if (!jawaban) return { skor: 0, benar: false };
  const skor = Number(q['skor_' + jawaban.toLowerCase()]) || 0;
  if (q.subtes === 'TKP') return { skor, benar: skor === 5 };
  return { skor: jawaban === q.kunci ? 5 : 0, benar: jawaban === q.kunci };
}

export function bestOption(q) {
  if (q.subtes !== 'TKP') return q.kunci;
  let best = 'A', v = -1;
  for (const k of 'ABCDE') { const s = Number(q['skor_' + k.toLowerCase()]); if (s > v) { v = s; best = k; } }
  return best;
}
