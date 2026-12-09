// Mesin mentor: statistik per materi, estimasi SKD yang realistis (dengan rentang & tingkat keyakinan),
// level penguasaan, kesulitan adaptif, jadwal ulang soal salah, misi harian, dan rapor mingguan.
import { CONFIG } from './config.js';
import { dayKey } from './ui.js';
import { GEN_BY_MATERI, makeGen, genId } from './gen.js';

export const SUBTES = ['TWK', 'TIU', 'TKP'];
export const SUBTES_NAMA = { TWK: 'Tes Wawasan Kebangsaan', TIU: 'Tes Intelegensia Umum', TKP: 'Tes Karakteristik Pribadi' };
// Target penguasaan per materi (di atas ambang batas, agar aman saat perankingan)
export const TARGET = { TWK: 0.65, TIU: 0.65, TKP: 4.0 };
// Nilai awal sebelum ada bukti: menebak acak (TWK/TIU 1 dari 5; TKP rata-rata skor acak = 3)
const PRIOR = { TWK: 0.2, TIU: 0.2, TKP: 3.0 };
const K = 10;            // kekuatan prior (setara 10 jawaban)
const WINDOW_DAYS = 45;  // hanya jawaban 45 hari terakhir yang dihitung untuk estimasi
const MAX_PER_MATERI = 60;

export const LEVELS = [
  { n: 0, nama: 'Belum mulai', cls: 'gray' },
  { n: 1, nama: 'Dipelajari', cls: 'gray' },
  { n: 2, nama: 'Berlatih', cls: 'warn' },
  { n: 3, nama: 'Menguasai', cls: 'ok' },
  { n: 4, nama: 'Mahir', cls: 'ok' },
];

// Urutan kurikulum fase fondasi: selang-seling subtes agar tidak bosan
export const CURRICULUM = ['UMUM-01', 'TIU-01', 'TWK-04', 'TKP-01', 'TIU-04', 'TWK-01', 'TKP-02', 'TIU-05', 'TWK-02', 'TKP-03',
  'TIU-02', 'TWK-03', 'TKP-04', 'TIU-06', 'TWK-05', 'TKP-05', 'TIU-07', 'TKP-06', 'TIU-03', 'TIU-08', 'TIU-09', 'TIU-10', 'TIU-11'];

// Modul lanjutan berkode akhiran L (mis. TWK-01L); terbuka setelah modul dasarnya tuntas
export const isLanjut = kode => /L$/.test(kode || '');
export const baseKode = kode => String(kode).replace(/L$/, '');
export const lanjutTerbuka = (an, kode) => !isLanjut(kode) || (an.mp.get(baseKode(kode))?.kuis_skor ?? -1) >= 80;

export function mastery(subtes, s) {
  if (!s || !s.n) return null;
  return subtes === 'TKP' ? (s.skor / s.n) / 5 * 100 : (s.benar / s.n) * 100;
}

// ------------------------------------------------------------------ inti analisis
export function analyze(bank, history) {
  const qmap = new Map(bank.questions.map(q => [q.id, q]));
  const now = Date.now();
  const modprog = history.modprog || [];
  const mp = new Map(modprog.map(m => [m.kode, m]));

  const meta = a => {
    const q = a.question_id != null ? qmap.get(a.question_id) : null;
    if (q) return { subtes: q.subtes, materi: q.materi, tingkat: q.tingkat || 2 };
    if (a.subtes && a.materi) return { subtes: a.subtes, materi: a.materi, tingkat: a.tingkat || 2 };
    return null;
  };
  const answers = [];
  for (const a of history.answers) { const m = meta(a); if (m) answers.push({ ...a, ...m, ts: new Date(a.created_at).getTime() }); }
  answers.sort((x, y) => x.ts - y.ts);

  // daftar materi: dari bank soal + materi yang punya generator + modul
  const materi = {};
  const ensure = (subtes, m) => (materi[subtes + '|' + m] ||= { subtes, materi: m, total: 0, all: [], recent: [], seen: new Set(), gen: !!GEN_BY_MATERI[m] });
  for (const q of bank.questions) ensure(q.subtes, q.materi).total++;
  for (const md of bank.modules) if (md.subtes !== 'UMUM') ensure(md.subtes, md.materi);
  const lastByQ = new Map();
  const cutoff = now - WINDOW_DAYS * 864e5;
  for (const a of answers) {
    const m = ensure(a.subtes, a.materi);
    m.all.push(a);
    if (a.ts >= cutoff) m.recent.push(a);
    if (a.question_id != null) { m.seen.add(a.question_id); lastByQ.set(a.question_id, a); }
  }

  const sumUp = arr => arr.reduce((t, a) => { t.n++; t.benar += a.benar ? 1 : 0; t.skor += a.skor || 0; t.waktu += a.waktu_detik || 0; return t; }, { n: 0, benar: 0, skor: 0, waktu: 0 });

  const list = Object.values(materi).map(m => {
    const S = m.subtes; const use = m.recent.slice(-MAX_PER_MATERI); const st = sumUp(use); const stAll = sumUp(m.all);
    // estimasi bayes (ditarik ke arah "menebak" bila bukti sedikit)
    const post = S === 'TKP' ? (st.skor + K * PRIOR.TKP) / (st.n + K) : (st.benar + K * PRIOR[S]) / (st.n + K);
    const var_ = S === 'TKP' ? 1.0 / (st.n + K) : post * (1 - post) / (st.n + K);
    const raw = st.n ? (S === 'TKP' ? st.skor / st.n : st.benar / st.n) : null;
    const last15 = m.all.slice(-15); const s15 = sumUp(last15);
    const recentRaw = s15.n ? (S === 'TKP' ? s15.skor / s15.n / 5 : s15.benar / s15.n) : null;
    const avgTime = stAll.n ? stAll.waktu / stAll.n : null;
    const slow = avgTime != null && stAll.n >= 5 && avgTime > CONFIG.TARGET_DETIK[S] * 1.25;
    const hard = m.all.filter(a => (a.tingkat || 2) >= 3); const sh = sumUp(hard);
    const hardAcc = sh.n ? (S === 'TKP' ? sh.skor / sh.n / 5 : sh.benar / sh.n) : null;
    const mods = bank.modules.filter(x => x.subtes === S && x.materi === m.materi && !isLanjut(x.kode));
    const lan = bank.modules.find(x => x.subtes === S && x.materi === m.materi && isLanjut(x.kode));
    const read = mods.some(x => mp.get(x.kode)?.read_at);
    const kuis = Math.max(-1, ...mods.map(x => mp.get(x.kode)?.kuis_skor ?? -1));
    const kuisL = lan ? (mp.get(lan.kode)?.kuis_skor ?? -1) : null;
    const tgt = TARGET[S];
    const meets = S === 'TKP' ? post >= tgt : post >= tgt;
    let level = 0;
    if (read || stAll.n > 0) level = 1;
    if (stAll.n >= 10) level = 2;
    if (stAll.n >= 20 && meets) level = 3;
    if (level === 3 && stAll.n >= 40 && (S === 'TKP' ? post >= 4.3 : post >= tgt + 0.12) && !slow && (hardAcc == null || hardAcc >= 0.6) && (kuisL == null || kuisL >= 80)) level = 4;
    // tren 14 hari vs sebelumnya
    const cut14 = now - 14 * 864e5;
    const sr = sumUp(m.all.filter(a => a.ts >= cut14)), so = sumUp(m.all.filter(a => a.ts < cut14));
    const toPct = s => s.n ? (S === 'TKP' ? s.skor / s.n / 5 * 100 : s.benar / s.n * 100) : null;
    const trend = sr.n >= 5 && so.n >= 5 ? toPct(sr) - toPct(so) : null;
    return { ...m, seen: m.seen.size, n: stAll.n, nRecent: st.n, benar: stAll.benar, skor: stAll.skor, post, var: var_, raw, recentRaw,
      mastery: mastery(S, stAll), avgTime, slow, hardAcc, level, read, kuis, kuisL, lanKode: lan?.kode || null, trend,
      adaptLevel: !s15.n || s15.n < 5 ? 1 : recentRaw < 0.5 ? 1 : recentRaw < 0.75 ? 2 : 3 };
  });

  // ---------------- estimasi SKD per subtes (rata-rata semua materi; materi belum dilatih = level menebak)
  const est = {}; const estLo = {}; const estHi = {}; const chance = {}; const conf = {};
  for (const S of SUBTES) {
    const ms = list.filter(m => m.subtes === S); const w = 1 / ms.length; const N = CONFIG.TRYOUT[S];
    const mean = ms.reduce((t, m) => t + w * m.post, 0);
    const sd = Math.sqrt(ms.reduce((t, m) => t + w * w * m.var, 0));
    const scale = S === 'TKP' ? N : N * 5;
    est[S] = Math.round(mean * scale);
    estLo[S] = Math.max(0, Math.round((mean - 1.28 * sd) * scale));
    estHi[S] = Math.round((mean + 1.28 * sd) * scale);
    const z = (mean * scale - CONFIG.PG[S]) / Math.max(1e-6, sd * scale);
    chance[S] = Math.round(100 * normCdf(z));
    const covered = ms.filter(m => m.nRecent >= 8).length / ms.length;
    const nTot = ms.reduce((t, m) => t + m.nRecent, 0);
    conf[S] = covered >= 1 && nTot >= 150 ? 'tinggi' : covered >= 0.6 && nTot >= 50 ? 'sedang' : 'rendah';
  }
  const estTotal = est.TWK + est.TIU + est.TKP;
  const overallConf = SUBTES.every(s => conf[s] === 'tinggi') ? 'tinggi' : SUBTES.some(s => conf[s] === 'rendah') ? 'rendah' : 'sedang';
  const chanceAll = Math.round(SUBTES.reduce((p, s) => p * chance[s] / 100, 1) * 100);

  // ---------------- aktivitas
  const days = []; for (let i = 13; i >= 0; i--) days.push(dayKey(new Date(now - i * 864e5).toISOString()));
  const perDay = Object.fromEntries(days.map(d => [d, { soal: 0, menit: 0 }]));
  for (const a of answers) { const d = dayKey(a.created_at); if (perDay[d]) perDay[d].soal++; }
  for (const t of history.attempts) { const d = dayKey(t.finished_at); if (perDay[d]) perDay[d].menit += (t.durasi_detik || 0) / 60; }
  const activeDays = new Set(history.attempts.map(t => dayKey(t.finished_at)));
  const today = dayKey();
  let streak = 0;
  for (let i = 0; i < 400; i++) { const d = dayKey(new Date(now - i * 864e5).toISOString()); if (activeDays.has(d)) streak++; else if (d !== today) break; }
  const last7 = days.slice(-7).filter(d => activeDays.has(d)).length;
  const todayCount = perDay[today]?.soal || 0;
  const tryouts = history.attempts.filter(t => t.mode === 'tryout');

  // ---------------- ulang soal salah (jatuh tempo)
  const dueIds = [...lastByQ.values()].filter(a => !a.benar && now - a.ts >= 20 * 3600e3).map(a => a.question_id);
  const wrongIds = [...lastByQ.values()].filter(a => !a.benar).map(a => a.question_id);
  const genWrong = answers.filter(a => a.gen && !a.benar && now - a.ts < 14 * 864e5);

  // ---------------- subtes ringkas
  const sub = {};
  for (const S of SUBTES) {
    const all = answers.filter(a => a.subtes === S); const s = sumUp(all);
    sub[S] = { ...s, mastery: mastery(S, s), avgTime: s.n ? s.waktu / s.n : null };
  }

  // ---------------- rekomendasi (prioritas materi)
  const recs = list.map(m => {
    const tgt = m.subtes === 'TKP' ? TARGET.TKP / 5 : TARGET[m.subtes];
    const p = m.subtes === 'TKP' ? m.post / 5 : m.post;
    let gap = (tgt - p) * 100; let reason;
    if (m.n === 0) reason = 'Belum pernah dilatih';
    else if (m.n < 10) reason = `Baru ${m.n} soal — belum cukup untuk dinilai`;
    else reason = m.subtes === 'TKP' ? `Rata-rata skor ${(m.skor / m.n).toFixed(2)} dari 5` : `Akurasi ${Math.round(m.mastery)}% dari ${m.n} soal`;
    if (m.trend != null && m.trend < -10) { gap += 8; reason += `, turun ${Math.round(-m.trend)} poin dalam 2 minggu`; }
    if (m.slow) { gap += 6; reason += `, ${Math.round(m.avgTime)} detik/soal (target ${CONFIG.TARGET_DETIK[m.subtes]})`; }
    if (est[m.subtes] < CONFIG.PG[m.subtes]) gap += 8;
    return { ...m, gap, reason };
  }).filter(m => m.gap > 0).sort((a, b) => b.gap - a.gap);

  const notes = buildNotes({ est, estLo, estHi, conf, chance, sub, last7, list });
  const totalAnswered = answers.length;
  return { qmap, materi: list, sub, est, estLo, estHi, estTotal, conf, overallConf, chance, chanceAll, days, perDay, streak, todayCount, tryouts,
    recs, wrongIds, dueIds, genWrong, lastByQ, notes, last7, totalAnswered, mp, answers, activeDays };
}

function normCdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }

function buildNotes({ est, estLo, estHi, conf, chance, sub, last7, list }) {
  const notes = [];
  for (const S of SUBTES) {
    const ms = list.filter(m => m.subtes === S); const blank = ms.filter(m => m.n === 0).length;
    let t = `${S}: estimasi ${estLo[S]}–${estHi[S]} (ambang batas ${CONFIG.PG[S]}), peluang memenuhi ${chance[S]}%`;
    if (conf[S] === 'rendah') t += `. Keyakinan rendah: ${blank ? `${blank} dari ${ms.length} materi belum dilatih` : 'jumlah soal masih sedikit'}, jadi angka ini sengaja dibuat konservatif.`;
    else t += '.';
    notes.push(t);
  }
  const slowSub = SUBTES.filter(s => sub[s].avgTime != null && sub[s].n >= 10 && sub[s].avgTime > CONFIG.TARGET_DETIK[s] * 1.2);
  if (slowSub.length) notes.push(`Kecepatan: ${slowSub.join(', ')} masih lebih lambat dari target. SKD hanya memberi ± 55 detik per soal.`);
  notes.push(last7 >= 5 ? `Konsistensi: aktif ${last7}/7 hari minggu ini.` : `Konsistensi: baru ${last7}/7 hari minggu ini. Target minimal 6 hari.`);
  return notes;
}

// ------------------------------------------------------------------ pemilihan soal
export function pickQuestions(pool, n, an, { preferWrong = true, level = null } = {}) {
  const fresh = [], wrong = [], rest = [];
  for (const q of pool) {
    const last = an?.lastByQ.get(q.id);
    if (!last) fresh.push(q); else if (!last.benar && preferWrong) wrong.push(q); else rest.push(q);
  }
  const r = a => a.sort(() => Math.random() - 0.5);
  const byLvl = a => level == null ? r(a) : r(a).sort((x, y) => Math.abs((x.tingkat || 2) - level) - Math.abs((y.tingkat || 2) - level));
  return [...byLvl(fresh), ...byLvl(wrong), ...r(rest)].slice(0, n);
}

// Soal untuk satu materi: campuran bank soal + generator (bila materi punya generator)
export function pickForMateri(bank, an, subtes, materi, n, { genShare = 0.6, level = null } = {}) {
  const pool = bank.questions.filter(q => q.subtes === subtes && q.materi === materi);
  const st = an?.materi.find(m => m.subtes === subtes && m.materi === materi);
  const lvl = level ?? st?.adaptLevel ?? 1;
  if (!GEN_BY_MATERI[materi]) return pickQuestions(pool, n, an, { level: lvl });
  const freshBank = pool.filter(q => !an?.lastByQ.has(q.id) || !an.lastByQ.get(q.id).benar);
  let nBank = Math.min(Math.round(n * (1 - genShare)), freshBank.length);
  const out = pickQuestions(pool, nBank, an, { level: lvl });
  while (out.length < n) { const g = makeGen(materi, lvl); if (g) out.push(g); else break; }
  return out.sort(() => Math.random() - 0.5);
}

// n soal satu subtes, disebar ke semua materi (bobot opsional)
export function spreadPick(bank, an, subtes, n, weights = null, opts = {}) {
  const mats = [...new Set([...bank.questions.filter(q => q.subtes === subtes).map(q => q.materi),
    ...Object.keys(GEN_BY_MATERI).filter(m => (bank.modules.find(x => x.materi === m)?.subtes || 'TIU') === subtes)])];
  if (!mats.length) return [];
  const w = mats.map(m => (weights && weights[m]) || 1); const sumW = w.reduce((a, b) => a + b, 0);
  const quota = mats.map((m, i) => Math.floor(n * w[i] / sumW)); let left = n - quota.reduce((a, b) => a + b, 0);
  const order = mats.map((m, i) => i).sort(() => Math.random() - 0.5);
  for (const i of order) { if (left <= 0) break; quota[i]++; left--; }
  let out = [];
  mats.forEach((m, i) => { if (quota[i]) out = out.concat(pickForMateri(bank, an, subtes, m, quota[i], opts)); });
  return out.slice(0, n);
}

// Soal kembar untuk jawaban generator yang salah (pola sama, angka/gambar baru)
export function twinQuestions(an, max = 10) {
  const out = []; const seen = new Set();
  for (const a of an.genWrong.slice().reverse()) {
    const key = a.gen.t + a.gen.l; if (seen.has(key) && out.length >= 4) continue; seen.add(key);
    const g = makeGen(a.materi, a.gen.l); if (g) out.push(g);
    if (out.length >= max) break;
  }
  return out;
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

// ------------------------------------------------------------------ program & misi harian
export function programInfo(me, an) {
  const today = new Date(dayKey() + 'T00:00:00+07:00');
  const start = me.program_start ? new Date(me.program_start + 'T00:00:00+07:00') : null;
  const target = new Date((me.target_date || CONFIG.SKD_START) + 'T00:00:00+07:00');
  const daysLeft = Math.ceil((target - today) / 864e5);
  const dayNo = start ? Math.floor((today - start) / 864e5) + 1 : 0;
  const week = start ? Math.floor((dayNo - 1) / 7) + 1 : 0;
  const totalWeeks = start ? Math.max(1, Math.ceil((target - start) / (7 * 864e5))) : 0;
  const modsDone = CURRICULUM.filter(k => (an.mp.get(k)?.kuis_skor ?? -1) >= 80 || (k.startsWith('UMUM') && an.mp.get(k)?.read_at)).length;
  let fase;
  if (daysLeft <= 14) fase = 'simulasi';
  else if (modsDone < CURRICULUM.length && daysLeft > 28) fase = 'fondasi';
  else fase = 'penguatan';
  return { start, daysLeft, dayNo, week, totalWeeks, fase, modsDone, modsTotal: CURRICULUM.length };
}

export const FASE = {
  fondasi: { nama: 'Fondasi', ket: 'Kuasai konsep setiap materi: 1 modul + kuis per hari, latihan tingkat dasar–menengah.' },
  penguatan: { nama: 'Penguatan', ket: 'Tutup materi lemah, naikkan kesulitan, latih kecepatan, try out mingguan.' },
  simulasi: { nama: 'Simulasi', ket: 'Try out penuh berkala, perbaiki kesalahan, jaga stamina dan strategi waktu.' },
};

// Misi hari ini: daftar tugas + status selesai (dihitung dari riwayat hari ini)
function freshMissions(me, an, bank, history) {
  const P = programInfo(me, an); const today = dayKey();
  const todayAtt = history.attempts.filter(a => dayKey(a.finished_at) === today);
  const done = pred => todayAtt.some(pred);
  const M = [];
  const everDiag = history.attempts.some(a => a.mode === 'diagnostik');
  if (!everDiag) {
    M.push({ id: 'diag', judul: 'Tes diagnostik (45 soal, 45 menit)', ket: 'Memetakan kemampuan awalmu. Semua misi lain disusun dari hasil ini.', done: false, act: 'diag', wajib: true });
    return { P, M };
  }
  // modul berikutnya
  if (P.fase !== 'simulasi') {
    let kode = CURRICULUM.find(k => { const p = an.mp.get(k); return k.startsWith('UMUM') ? !p?.read_at : (p?.kuis_skor ?? -1) < 80; });
    if (P.fase === 'penguatan') {
      const weak = an.materi.filter(m => m.level < 3 && m.n >= 5).sort((a, b) => a.post / (a.subtes === 'TKP' ? 5 : 1) - b.post / (b.subtes === 'TKP' ? 5 : 1))[0];
      if (weak) kode = bank.modules.find(x => x.subtes === weak.subtes && x.materi === weak.materi && !isLanjut(x.kode))?.kode || kode;
    }
    // semua modul dasar tuntas: lanjut ke modul lanjutan materi yang sudah dikuasai paling baik tetapi lanjutannya belum tuntas
    if (!kode) {
      const cand = an.materi.filter(m => m.lanKode && (m.kuis ?? -1) >= 80 && (m.kuisL ?? -1) < 80).sort((a, b) => b.level - a.level || (b.post / (b.subtes === 'TKP' ? 5 : 1)) - (a.post / (a.subtes === 'TKP' ? 5 : 1)));
      if (cand[0]) kode = cand[0].lanKode;
    }
    // modul yang sudah dituntaskan hari ini tetap menjadi misi hari ini (mis. dibuka dari perangkat lain)
    const tuntasHariIni = [...an.mp.values()].find(p => p.kode && (String(p.kode).startsWith('UMUM') ? p.read_at && dayKey(p.read_at) === today : p.kuis_at && dayKey(p.kuis_at) === today && p.kuis_skor >= 80));
    if (tuntasHariIni) kode = tuntasHariIni.kode;
    const mod = bank.modules.find(x => x.kode === kode);
    if (mod) {
      const p = an.mp.get(kode);
      const doneToday = mod.subtes === 'UMUM' ? (p?.read_at && dayKey(p.read_at) === today) : (p?.kuis_at && dayKey(p.kuis_at) === today && p.kuis_skor >= 80);
      M.push({ id: 'modul', judul: mod.subtes === 'UMUM' ? `Baca modul: ${mod.judul}` : `${isLanjut(kode) ? 'Modul lanjutan' : 'Modul'} ${mod.materi} + kuis 5 soal (lulus ≥ 80%)`, ket: mod.ringkas || '', done: !!doneToday, act: 'modul', kode });
    }
  }
  const nH = CONFIG.HARIAN.TWK + CONFIG.HARIAN.TIU + CONFIG.HARIAN.TKP;
  M.push({ id: 'harian', judul: `Latihan adaptif ${nH} soal`, ket: 'Fokus ke materi terlemah; tingkat kesulitan menyesuaikan akurasimu.', done: done(a => a.mode === 'harian'), act: 'harian' });
  const genDue = an.genWrong.filter(x => Date.now() - x.ts >= 20 * 3600e3).length;
  const due = an.dueIds.length + Math.min(genDue, 5);
  if (due >= 3) M.push({ id: 'ulang', judul: `Ulang ${Math.min(10, due)} soal yang pernah salah`, ket: 'Pengulangan berjarak: soal salah muncul lagi besoknya dengan pilihan diacak atau soal kembar.', done: done(a => a.mode === 'ulang'), act: 'ulang' });
  if (P.fase !== 'fondasi') M.push({ id: 'sprint', judul: 'Sprint TIU: 10 soal hitung dalam 8 menit', ket: 'Melatih kecepatan ke tempo SKD (± 48 detik/soal).', done: done(a => (a.judul || '').startsWith('Sprint')), act: 'sprint' });
  // ritual mingguan berdasarkan hari ke-n program
  const d = ((P.dayNo - 1) % 7) + 1;
  if (P.fase === 'fondasi' && d === 7) M.push({ id: 'mini', judul: 'Mini try out 30 menit', ket: 'Evaluasi mingguan fase fondasi.', done: done(a => a.mode === 'mini'), act: 'mini30' });
  if (P.fase === 'penguatan' && d === 4) M.push({ id: 'mini', judul: 'Mini try out 30 menit', ket: 'Cek tengah minggu.', done: done(a => a.mode === 'mini'), act: 'mini30' });
  if ((P.fase === 'penguatan' && d === 7) || (P.fase === 'simulasi' && P.daysLeft % 3 === 0)) M.push({ id: 'to', judul: 'Try out SKD penuh (110 soal, 100 menit)', ket: 'Simulasi ujian sesungguhnya. Kerjakan di tempat tenang tanpa jeda.', done: done(a => a.mode === 'tryout'), act: 'tryout' });
  return { P, M };
}

// Pesan mentor: satu pesan paling penting hari ini, jujur dan spesifik
export function coachMessage(me, an, history, P) {
  const yesterday = dayKey(new Date(Date.now() - 864e5).toISOString());
  const actYesterday = an.activeDays.has(yesterday);
  if (!history.attempts.length) return 'Mulai dengan tes diagnostik. Saya perlu tahu titik awalmu sebelum menyusun latihan, jadi kerjakan dengan jujur tanpa melihat catatan.';
  if (!actYesterday && an.streak === 0) return 'Kemarin terlewat. Tidak apa-apa, tapi jangan dua hari berturut-turut: selesaikan minimal latihan adaptif hari ini.';
  const low = SUBTES.filter(s => an.chance[s] < 50 && an.conf[s] !== 'rendah').sort((a, b) => an.chance[a] - an.chance[b])[0];
  if (low) {
    const weakest = an.materi.filter(m => m.subtes === low && m.n >= 5).sort((a, b) => a.post - b.post)[0];
    return `Titik kritismu sekarang ${low}: peluang memenuhi ambang batas baru ${an.chance[low]}%.${weakest ? ` Mulai dari ${weakest.materi}.` : ''} Subtes ini yang paling menentukan lolos atau tidak.`;
  }
  if (an.overallConf === 'rendah') {
    const untouched = an.materi.filter(m => m.n === 0).length; const thin = an.materi.filter(m => m.n > 0 && m.n < 10).length;
    return `Datamu belum cukup untuk estimasi yang bisa dipercaya: ${untouched ? `${untouched} materi belum disentuh sama sekali` : `${thin} materi baru dilatih kurang dari 10 soal`}. Ikuti misi modul harian sampai setiap materi punya cukup latihan.`;
  }
  const slow = SUBTES.find(s => an.sub[s].avgTime && an.sub[s].n >= 20 && an.sub[s].avgTime > CONFIG.TARGET_DETIK[s] * 1.2);
  if (slow) return `Akurasimu ${slow} cukup, tapi masih lambat (${Math.round(an.sub[slow].avgTime)} detik/soal). Di SKD, soal yang tidak sempat dijawab bernilai 0. Ambil misi Sprint hari ini.`;
  if (an.chanceAll >= 80) return `Peluangmu memenuhi ketiga ambang batas ${an.chanceAll}%. Lolos ambang batas belum cukup karena peserta diranking. Kejar skor total setinggi mungkin, terutama TKP dan TIU tingkat sulit.`;
  return `Fase ${FASE[P.fase].nama}: ${FASE[P.fase].ket}`;
}

// Rapor 7 hari terakhir vs 7 hari sebelumnya
export function weeklyReport(an) {
  const now = Date.now(); const w1 = now - 7 * 864e5, w0 = now - 14 * 864e5;
  const part = (lo, hi) => {
    const r = {}; for (const S of SUBTES) {
      const xs = an.answers.filter(a => a.subtes === S && a.ts >= lo && a.ts < hi);
      r[S] = xs.length ? (S === 'TKP' ? xs.reduce((t, a) => t + a.skor, 0) / xs.length : 100 * xs.filter(a => a.benar).length / xs.length) : null;
      r[S + '_n'] = xs.length;
    } return r;
  };
  const cur = part(w1, now + 1), prev = part(w0, w1);
  const levelUps = an.materi.filter(m => m.level >= 3).length;
  const modsWeek = [...an.mp.values()].filter(p => p.kuis_at && new Date(p.kuis_at).getTime() >= w1 && p.kuis_skor >= 80).length;
  const soal = SUBTES.reduce((t, s) => t + cur[s + '_n'], 0); const soalPrev = SUBTES.reduce((t, s) => t + prev[s + '_n'], 0);
  const lines = [];
  lines.push(`${soal} soal dikerjakan (minggu lalu ${soalPrev}); aktif ${an.last7}/7 hari; ${modsWeek} modul tuntas.`);
  for (const S of SUBTES) {
    if (cur[S] == null) { lines.push(`${S}: tidak dilatih minggu ini.`); continue; }
    const v = S === 'TKP' ? cur[S].toFixed(2) : Math.round(cur[S]) + '%';
    const d = prev[S] == null ? '' : S === 'TKP' ? ` (${cur[S] - prev[S] >= 0 ? '+' : ''}${(cur[S] - prev[S]).toFixed(2)})` : ` (${cur[S] - prev[S] >= 0 ? '+' : ''}${Math.round(cur[S] - prev[S])} poin)`;
    lines.push(`${S}: ${S === 'TKP' ? 'rata-rata skor' : 'akurasi'} ${v}${d} dari ${cur[S + '_n']} soal.`);
  }
  // nilai minggu ini
  let grade = 'C';
  const consist = an.last7 >= 6, volume = soal >= 100, improve = SUBTES.filter(S => cur[S] != null && prev[S] != null && cur[S] > prev[S]).length >= 2;
  if (consist && volume && improve) grade = 'A'; else if ((consist && volume) || (an.last7 >= 5 && improve)) grade = 'B'; else if (an.last7 <= 2) grade = 'D';
  const target = [];
  if (!consist) target.push('aktif minimal 6 hari');
  if (!volume) target.push('minimal 100 soal per minggu');
  const weak = an.recs[0]; if (weak) target.push(`naikkan ${weak.materi} (${weak.subtes}) ke level Menguasai`);
  return { grade, lines, target, levelUps, soal };
}
export { genId };

// Status selesai sebuah misi, dihitung dari riwayat hari ini
function missionDone(m, an, history, today) {
  const todayAtt = history.attempts.filter(a => dayKey(a.finished_at) === today);
  const done = pred => todayAtt.some(pred);
  switch (m.act) {
    case 'diag': return history.attempts.some(a => a.mode === 'diagnostik');
    case 'modul': { const p = an.mp.get(m.kode); return String(m.kode).startsWith('UMUM') ? !!(p?.read_at && dayKey(p.read_at) === today) : !!(p?.kuis_at && dayKey(p.kuis_at) === today && p.kuis_skor >= 80); }
    case 'harian': return done(a => a.mode === 'harian');
    case 'ulang': return done(a => a.mode === 'ulang');
    case 'sprint': return done(a => (a.judul || '').startsWith('Sprint'));
    case 'mini30': return done(a => a.mode === 'mini');
    case 'tryout': return done(a => a.mode === 'tryout');
  }
  return false;
}

// Daftar misi dibekukan sekali per hari (per pengguna, per perangkat) supaya misi yang sudah
// dikerjakan tetap tampil sebagai selesai dan tidak diganti misi baru di hari yang sama.
export function dailyMissions(me, an, bank, history) {
  const today = dayKey();
  const fresh = freshMissions(me, an, bank, history);
  const key = `cpns_misi_${me?.id || 'x'}`;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch {}
  let plan;
  if (saved && saved.day === today && Array.isArray(saved.M) && saved.M.length) {
    plan = saved.M;
    // hari diagnostik: setelah diagnostik selesai, tambahkan misi reguler sekali saja
    if (plan.length === 1 && plan[0].act === 'diag' && fresh.M[0]?.act !== 'diag') {
      plan = [plan[0], ...fresh.M.map(({ done, ...m }) => m)];
    }
  } else {
    plan = fresh.M.map(({ done, ...m }) => m);
  }
  try { localStorage.setItem(key, JSON.stringify({ day: today, M: plan })); } catch {}
  const M = plan.map(m => ({ ...m, done: missionDone(m, an, history, today) }));
  return { P: fresh.P, M };
}
