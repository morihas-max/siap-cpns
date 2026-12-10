// Mesin sesi latihan / try out + halaman hasil & pembahasan
import { CONFIG } from './config.js';
import { S, reanalyze, modulesFor } from './state.js';
import { esc, md, fmtDur, toast, confirmBox, modal, topbar, optInner, allImgOpts } from './ui.js';
import { scoreAnswer, bestOption, SUBTES } from './analysis.js';
import { queuePending } from './backend.js';
import { genFromId, genId, makeGen } from './gen.js';

const SESSION_KEY = 'cpns_session_v1';
const RESULT_KEY = 'cpns_last_result_v1';
let tick = null;

export function activeSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
function saveSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
export function discardSession() { localStorage.removeItem(SESSION_KEY); stopTick(); }
function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

const ABC = ['A', 'B', 'C', 'D', 'E'];
// Urutan opsi tampilan -> huruf asli. Soal yang pernah dikerjakan (terutama yang salah) diacak
// supaya pengguna tidak menghafal huruf jawabannya.
function makePerm(q, mode) {
  const last = S.an?.lastByQ?.get(q.id);
  if (mode !== 'ulang' && !last) return null;
  for (let t = 0; t < 10; t++) {
    const p = ABC.slice().sort(() => Math.random() - 0.5);
    if (p.join('') !== 'ABCDE' && (!last?.jawaban || p.indexOf(last.jawaban) !== ABC.indexOf(last.jawaban))) return p;
  }
  return ['B', 'C', 'D', 'E', 'A'];
}
const dispOf = (perm, orig) => perm ? ABC[perm.indexOf(orig)] : orig;
const LETTER_REF = /\b[Oo]psi [A-E]\b|\bpilihan [A-E]\b/;

const MODE_LABEL = { harian: 'Latihan Adaptif', latihan: 'Latihan Materi', tryout: 'Try Out SKD', mini: 'Mini Try Out', ulang: 'Ulang Soal Salah', kuis: 'Kuis Modul', diagnostik: 'Tes Diagnostik' };

export function startSession({ mode, judul, subtes = null, materi = null, questions, limitSec = null, instant = false, modul = null }) {
  if (!questions.length) { toast('Belum ada soal untuk pilihan ini'); return; }
  const order = { TWK: 0, TIU: 1, TKP: 2 };
  const qs = (mode === 'tryout' || mode === 'mini' || mode === 'diagnostik') ? questions.slice().sort((a, b) => order[a.subtes] - order[b.subtes]) : questions;
  const s = {
    id: Date.now().toString(36), mode, judul: judul || MODE_LABEL[mode], subtes, materi,
    qids: qs.map(q => q.id), ans: {}, idx: 0, startedAt: new Date().toISOString(),
    perm: Object.fromEntries(qs.map(q => [q.id, makePerm(q, mode)]).filter(([, p]) => p)),
    elapsed: 0, limitSec, instant, modul,
  };
  saveSession(s);
  location.hash = '#/sesi';
}

function qById(id) {
  if (typeof id === 'string' && id.startsWith('g-')) return genFromId(id);
  return S.an?.qmap.get(id) || S.bank.questions.find(q => q.id === id);
}

export function renderSession(root) {
  const s = activeSession();
  if (!s) { location.hash = '#/'; return; }
  s.qids = s.qids.filter(id => qById(id));
  document.getElementById('tabbar').hidden = true;
  root.classList.add('no-tabbar');

  const paint = () => {
    const q = qById(s.qids[s.idx]);
    const a = s.ans[q.id] || {};
    const locked = s.instant && a.j;
    const perm = (s.perm || {})[q.id] || null;
    const remaining = s.limitSec ? s.limitSec - s.elapsed : null;
    const answered = Object.values(s.ans).filter(x => x.j).length;
    root.innerHTML = `
      <div class="qhead">
        <div class="row between">
          <button class="back" data-act="exit" aria-label="Keluar">✕</button>
          <div class="grow">
            <div class="row" style="gap:6px"><span class="chip ${q.subtes}">${q.subtes}</span><span class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(q.materi)}</span></div>
            <div class="small" style="font-weight:700">Soal ${s.idx + 1} dari ${s.qids.length} · terjawab ${answered}</div>
          </div>
          <div class="timer ${remaining != null && remaining < 300 ? 'low' : ''}" id="timer">${remaining != null ? fmtDur(remaining) : fmtDur(s.elapsed)}</div>
        </div>
        <div class="bar" style="margin-top:10px"><i style="width:${(answered / s.qids.length) * 100}%"></i></div>
      </div>
      <div class="card">
        <div class="qtext md">${md(q.soal)}</div>
        ${perm ? '<div class="tiny muted" style="margin-top:4px">Soal ini pernah kamu kerjakan — urutan pilihan diacak.</div>' : ''}
        <div class="opts ${allImgOpts(q) ? 'imgs' : ''}">${(perm || ABC).map((k, pos) => {
          let cls = a.j === k ? 'sel' : '';
          let sc = '';
          if (locked) {
            const best = bestOption(q);
            if (q.subtes === 'TKP') { sc = `<span class="sc">${q['skor_' + k.toLowerCase()]}</span>`; if (k === best) cls = 'right'; else if (a.j === k) cls = 'wrong'; }
            else if (k === q.kunci) cls = 'right'; else if (a.j === k) cls = 'wrong';
          }
          return `<button class="opt ${cls}" data-opt="${k}" ${locked ? 'disabled' : ''}><span class="k">${ABC[pos]}</span>${optInner(q['opsi_' + k.toLowerCase()])}${sc}</button>`;
        }).join('')}</div>
        ${locked ? feedback(q, a.j, perm) : ''}
      </div>
      <div class="qnav">
        <button class="btn line" data-act="prev" ${s.idx === 0 ? 'disabled' : ''}>‹ Kembali</button>
        <button class="btn ${a.r ? 'accent' : 'ghost'}" data-act="ragu">${a.r ? 'Ragu ✓' : 'Ragu'}</button>
        ${s.idx < s.qids.length - 1
          ? `<button class="btn" data-act="next">Lanjut ›</button>`
          : `<button class="btn ok" data-act="finish">Selesai</button>`}
      </div>
      <div class="grid2" style="margin-top:8px">
        <button class="btn line sm" data-act="grid">Daftar soal</button>
        <button class="btn line sm" data-act="finish">Kumpulkan</button>
      </div>`;

    root.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
      const cur = s.ans[q.id] || { t: 0 };
      cur.j = cur.j === b.dataset.opt && !s.instant ? null : b.dataset.opt;
      s.ans[q.id] = cur; saveSession(s); paint();
    });
    root.querySelector('[data-act=prev]').onclick = () => { s.idx--; saveSession(s); paint(); window.scrollTo(0, 0); };
    const nx = root.querySelector('[data-act=next]');
    if (nx) nx.onclick = () => { s.idx++; saveSession(s); paint(); window.scrollTo(0, 0); };
    root.querySelector('[data-act=ragu]').onclick = () => { const c = s.ans[q.id] || { t: 0 }; c.r = !c.r; s.ans[q.id] = c; saveSession(s); paint(); };
    root.querySelectorAll('[data-act=finish]').forEach(b => b.onclick = () => askFinish(s));
    root.querySelector('[data-act=grid]').onclick = () => showGrid(s, i => { s.idx = i; saveSession(s); paint(); window.scrollTo(0, 0); });
    root.querySelector('[data-act=exit]').onclick = async () => {
      const ok = await confirmBox('Keluar dari sesi?', 'Sesi disimpan. Kamu bisa melanjutkannya dari Beranda.', 'Keluar');
      if (ok) { stopTick(); location.hash = '#/'; }
    };
  };

  paint();
  stopTick();
  let lastSave = Date.now();
  tick = setInterval(() => {
    if (document.hidden) return;
    s.elapsed += 1;
    const id = s.qids[s.idx]; const c = s.ans[id] || { t: 0 }; c.t = (c.t || 0) + 1; s.ans[id] = c;
    const el = document.getElementById('timer');
    if (s.limitSec) {
      const rem = s.limitSec - s.elapsed;
      if (el) { el.textContent = fmtDur(rem); el.classList.toggle('low', rem < 300); }
      if (rem === 300) toast('Sisa waktu 5 menit');
      if (rem <= 0) { saveSession(s); finish(s, true); return; }
    } else if (el) el.textContent = fmtDur(s.elapsed);
    if (Date.now() - lastSave > 5000) { saveSession(s); lastSave = Date.now(); }
  }, 1000);
}

function feedback(q, j, perm = null) {
  const r = scoreAnswer(q, j);
  const head = q.subtes === 'TKP'
    ? `Skor pilihanmu: <b>${r.skor}</b> dari 5${r.skor === 5 ? ' — pilihan terbaik.' : `. Pilihan terbaik: <b>${dispOf(perm, bestOption(q))}</b>.`}`
    : r.benar ? '<b>Benar.</b>' : `<b>Kurang tepat.</b> Kunci: <b>${dispOf(perm, q.kunci)}</b>.`;
  return `<div class="explain ${r.benar ? 'ok' : 'bad'}"><div>${head}</div>${q.pembahasan ? `<div class="md" style="margin-top:6px">${md(q.pembahasan)}</div>` : ''}${letterNote(q, perm)}${reportBtn(q, j)}</div>`;
}
function letterNote(q, perm) {
  return perm && LETTER_REF.test(q.pembahasan || '') ? '<div class="tiny muted" style="margin-top:6px">Catatan: huruf pilihan di pembahasan mengacu ke urutan asli sebelum diacak.</div>' : '';
}

function showGrid(s, go) {
  const html = `<h2>Daftar soal</h2>
    <div class="legend"><span><i style="background:#2B4FB8;border-color:#2B4FB8"></i>Terjawab</span><span><i style="background:#E8A317;border-color:#E8A317"></i>Ragu-ragu</span><span><i></i>Belum</span></div>
    ${SUBTES.map(sb => {
      const idxs = s.qids.map((id, i) => [id, i]).filter(([id]) => qById(id).subtes === sb);
      if (!idxs.length) return '';
      return `<div class="section-title" style="margin-top:10px">${sb}</div><div class="numgrid">${idxs.map(([id, i]) => {
        const a = s.ans[id] || {}; const c = a.r ? 'ragu' : a.j ? 'ans' : '';
        return `<button class="${c} ${i === s.idx ? 'cur' : ''}" data-i="${i}">${i + 1}</button>`;
      }).join('')}</div>`;
    }).join('')}
    <button class="btn line block" style="margin-top:16px" data-x="close">Tutup</button>`;
  modal(html, (el, close) => {
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { close(); go(Number(b.dataset.i)); });
    el.querySelector('[data-x=close]').onclick = close;
  });
}

async function askFinish(s) {
  const empty = s.qids.filter(id => !s.ans[id]?.j).length;
  const ragu = s.qids.filter(id => s.ans[id]?.r).length;
  let msg = empty ? `${empty} soal belum dijawab (nilainya 0). ` : 'Semua soal sudah dijawab. ';
  if (ragu) msg += `${ragu} soal masih ditandai ragu-ragu.`;
  if (await confirmBox('Kumpulkan jawaban?', msg, 'Kumpulkan')) finish(s, false);
}

async function finish(s, timeout) {
  stopTick();
  const items = s.qids.map(id => {
    const q = qById(id); const a = s.ans[id] || {};
    const r = scoreAnswer(q, a.j);
    return { q, jawaban: a.j || null, ragu: !!a.r, waktu: a.t || 0, ...r };
  });
  const per = Object.fromEntries(SUBTES.map(sb => [sb, items.filter(i => i.q.subtes === sb).reduce((t, i) => t + i.skor, 0)]));
  const has = sb => items.some(i => i.q.subtes === sb);
  const total = per.TWK + per.TIU + per.TKP;
  const fullTO = s.mode === 'tryout';
  const lulus = fullTO ? per.TWK >= CONFIG.PG.TWK && per.TIU >= CONFIG.PG.TIU && per.TKP >= CONFIG.PG.TKP : null;
  const attempt = {
    mode: s.mode, judul: s.judul, subtes: s.subtes, materi: s.materi,
    jumlah_soal: items.length, terjawab: items.filter(i => i.jawaban).length, benar: items.filter(i => i.benar).length,
    skor_twk: per.TWK, skor_tiu: per.TIU, skor_tkp: per.TKP, total, lulus,
    durasi_detik: s.elapsed, started_at: s.startedAt, finished_at: new Date().toISOString(),
  };
  const answers = items.map(i => ({ question_id: i.q.gen ? null : i.q.id, jawaban: i.jawaban, benar: i.benar, skor: i.skor, waktu_detik: i.waktu, ragu: i.ragu,
    subtes: i.q.subtes, materi: i.q.materi, tingkat: i.q.tingkat || 2, gen: i.q.gen || null }));
  const result = { attempt, items: items.map(i => ({ qid: i.q.id, jawaban: i.jawaban, ragu: i.ragu, waktu: i.waktu, skor: i.skor, benar: i.benar, perm: (s.perm || {})[i.q.id] || null })), has: SUBTES.filter(has), timeout };

  let saved = true;
  try { await S.backend.submitAttempt(attempt, answers); }
  catch (e) { saved = false; queuePending({ attempt, answers }); }
  // perbarui riwayat lokal agar analisis langsung berubah
  S.history.attempts.push({ ...attempt, id: 'local-' + s.id, user_id: S.me.id });
  answers.forEach(a => S.history.answers.push({ ...a, attempt_id: 'local-' + s.id, created_at: attempt.finished_at }));
  // kuis modul: simpan nilai terbaik
  if (s.mode === 'kuis' && s.modul) {
    const pctv = Math.round(100 * items.reduce((t, i) => t + i.skor, 0) / (items.length * 5));
    result.kuis = { kode: s.modul, pct: pctv };
    const prev = (S.history.modprog || []).find(m => m.kode === s.modul) || { kode: s.modul };
    const rec = { ...prev, read_at: prev.read_at || new Date().toISOString(), kuis_skor: Math.max(prev.kuis_skor ?? 0, pctv), kuis_at: new Date().toISOString() };
    S.history.modprog = (S.history.modprog || []).filter(m => m.kode !== s.modul).concat([rec]);
    try { await S.backend.saveModuleProgress(S.me.id, rec); } catch (e) { console.warn(e); }
  }
  reanalyze();
  result.saved = saved;
  S.lastResult = result;
  localStorage.setItem(RESULT_KEY, JSON.stringify(result));
  discardSession();
  if (timeout) toast('Waktu habis, jawaban otomatis dikumpulkan');
  if (!saved) toast('Offline: hasil disimpan di HP dan akan dikirim otomatis');
  location.hash = '#/hasil';
}

// Bangun objek hasil dari riwayat (untuk membuka pembahasan sesi lama)
export function resultFromHistory(attemptId) {
  const attempt = S.history.attempts.find(a => a.id === attemptId);
  if (!attempt) return null;
  const items = S.history.answers.filter(a => a.attempt_id === attemptId)
    .map(a => ({ qid: a.question_id ?? (a.gen ? genId(a.gen) : null), jawaban: a.jawaban, ragu: a.ragu, waktu: a.waktu_detik, skor: a.skor, benar: a.benar }))
    .filter(i => qById(i.qid));
  const has = SUBTES.filter(sb => items.some(i => qById(i.qid).subtes === sb));
  return { attempt, items, has, saved: true };
}

export function renderResult(root, result, backHref = '#/') {
  if (!result) { try { result = JSON.parse(localStorage.getItem(RESULT_KEY) || 'null'); } catch {} }
  if (!result) { location.hash = '#/'; return; }
  const { attempt: at, items } = result;
  const isTO = at.mode === 'tryout';
  const isMini = at.mode === 'mini' || at.mode === 'diagnostik';
  const maxBy = { TWK: 0, TIU: 0, TKP: 0 };
  items.forEach(i => { maxBy[qById(i.qid).subtes] += 5; });
  const wrong = items.filter(i => !i.benar);
  const skorBy = { TWK: at.skor_twk, TIU: at.skor_tiu, TKP: at.skor_tkp };

  // materi terlemah di sesi ini
  const byM = {};
  items.forEach(i => { const q = qById(i.qid); const k = q.subtes + '|' + q.materi; (byM[k] ||= { subtes: q.subtes, materi: q.materi, n: 0, s: 0 }); byM[k].n++; byM[k].s += i.skor; });
  const weak = Object.values(byM).filter(m => m.n >= 2).map(m => ({ ...m, pct: m.s / (m.n * 5) * 100 })).sort((a, b) => a.pct - b.pct)[0];

  let summary;
  if (isTO) {
    summary = `<div class="card hero center">
      <div class="muted small">${esc(at.judul || 'Try Out')} · ${fmtDur(at.durasi_detik)}</div>
      <div class="score-big" style="margin:8px 0">${at.total}<span style="font-size:1rem;opacity:.7"> / 550</span></div>
      <span class="chip ${at.lulus ? 'ok' : 'bad'}" style="font-size:.85rem">${at.lulus ? 'Memenuhi ambang batas' : 'Belum memenuhi ambang batas'}</span>
    </div>
    <div class="card">${SUBTES.map(sb => {
      const v = skorBy[sb]; const pg = CONFIG.PG[sb]; const ok = v >= pg; const max = CONFIG.TRYOUT[sb] * 5;
      return `<div class="pg-row"><span class="chip ${sb}">${sb}</span><div class="grow"><div class="bar ${ok ? 'ok' : 'bad'}"><i style="width:${v / max * 100}%"></i></div>
        <div class="tiny muted">Ambang batas ${pg} · maks ${max}</div></div><b>${v}</b> ${ok ? '✅' : '❌'}</div>`;
    }).join('')}</div>`;
  } else {
    const benar = items.filter(i => i.benar).length;
    summary = `<div class="card hero">
      <div class="muted small">${esc(at.judul || 'Latihan')} · ${fmtDur(at.durasi_detik)}</div>
      <div class="row" style="margin-top:8px"><div class="score-big">${benar}<span style="font-size:1rem;opacity:.7"> / ${items.length}</span></div>
      <div class="grow small">jawaban ${result.has.includes('TKP') && result.has.length === 1 ? 'skor 5' : 'benar/terbaik'}<br>rata-rata ${Math.round(at.durasi_detik / Math.max(1, items.length))} detik/soal</div></div>
    </div>
    <div class="card">${result.has.map(sb => {
      const v = skorBy[sb]; const max = maxBy[sb];
      return `<div class="pg-row"><span class="chip ${sb}">${sb}</span><div class="grow"><div class="bar"><i style="width:${max ? v / max * 100 : 0}%"></i></div></div><b>${v}</b><span class="muted small">/ ${max}</span></div>`;
    }).join('')}
    ${isMini ? miniProjection(skorBy, maxBy) : ''}</div>`;
  }

  const weakMod = weak ? modulesFor(weak.subtes, weak.materi)[0] : null;
  const advice = weak && weak.pct < 70 ? `<div class="card"><h2>Perlu didalami</h2>
    <p class="small" style="margin:0 0 10px"><b>${esc(weak.materi)}</b> (${weak.subtes}) paling lemah di sesi ini: ${Math.round(weak.pct)}% dari skor maksimal.</p>
    <div class="grid2">${weakMod ? `<a class="btn ghost sm" href="#/modul/${encodeURIComponent(weakMod.kode)}">Baca modul</a>` : ''}
    <button class="btn sm" data-act="drill" data-sub="${weak.subtes}" data-mat="${esc(weak.materi)}">Latihan 10 soal</button></div></div>` : '';

  let special = '';
  if (result.kuis) {
    const ok = result.kuis.pct >= 80;
    special = `<div class="card" style="border:2px solid ${ok ? 'var(--ok)' : 'var(--accent)'}"><h2>${ok ? 'Modul tuntas ✓' : 'Belum tuntas'}</h2>
      <p class="small" style="margin:0">Nilai kuis ${result.kuis.pct}% (syarat tuntas 80%). ${ok ? 'Materi ini masuk peta penguasaanmu. Lanjutkan ke misi berikutnya.' : 'Baca ulang bagian yang salah di pembahasan, lalu ulangi kuis. Soalnya akan berbeda.'}</p>
      ${ok ? '' : `<button class="btn block" style="margin-top:10px" data-act="rekuis">Ulangi kuis</button>`}</div>`;
  }
  if (at.mode === 'diagnostik') {
    special = `<div class="card" style="border:2px solid var(--primary-2)"><h2>Titik awalmu sudah terpetakan</h2>
      <p class="small" style="margin:0">Hasil ini bukan vonis, hanya titik berangkat. Mulai besok, misi harian di Beranda disusun dari hasil ini: modul berurutan, latihan adaptif, dan pengulangan soal yang salah. Pantau kenaikannya di menu Progres.</p></div>`;
  }
  root.innerHTML = `${topbar('Hasil & Pembahasan', result.saved === false ? 'Belum tersinkron — akan dikirim saat online' : '', backHref)}
    ${summary}${special}${advice}
    <div class="grid2" style="margin-bottom:6px">
      ${wrong.length ? `<button class="btn accent" data-act="retry">Ulangi ${wrong.length} soal salah</button>` : '<span></span>'}
      <a class="btn line" href="#/">Ke Beranda</a>
    </div>
    <div class="section-title">Pembahasan</div>
    <div class="seg" id="filt"><button data-f="all" class="on">Semua (${items.length})</button><button data-f="wrong">Salah (${wrong.length})</button><button data-f="ragu">Ragu (${items.filter(i => i.ragu).length})</button></div>
    <div id="rev" style="margin-top:12px"></div>`;

  const paintRev = f => {
    const list = items.map((it, n) => ({ it, n })).filter(({ it }) => f === 'all' || (f === 'wrong' && !it.benar) || (f === 'ragu' && it.ragu));
    root.querySelector('#rev').innerHTML = list.length ? list.map(({ it, n }) => reviewCard(qById(it.qid), it, n + 1)).join('') : '<div class="empty">Tidak ada soal</div>';
  };
  paintRev('all');
  root.querySelectorAll('#filt button').forEach(b => b.onclick = () => {
    root.querySelectorAll('#filt button').forEach(x => x.classList.toggle('on', x === b)); paintRev(b.dataset.f);
  });
  const rt = root.querySelector('[data-act=retry]');
  // soal generator yang salah diganti "soal kembar" (pola sama, angka/gambar baru)
  if (rt) rt.onclick = () => startSession({ mode: 'ulang', judul: 'Ulang soal salah', instant: true,
    questions: wrong.map(i => { const q = qById(i.qid); return q.gen ? (makeGen(q.materi, q.gen.l) || q) : q; }) });
  const rk = root.querySelector('[data-act=rekuis]');
  if (rk) rk.onclick = () => import('./views.js').then(v => v.startKuis(result.kuis.kode));
  const dr = root.querySelector('[data-act=drill]');
  if (dr) dr.onclick = () => {
    import('./analysis.js').then(({ pickForMateri }) => {
      startSession({ mode: 'latihan', judul: `Latihan ${dr.dataset.mat}`, subtes: dr.dataset.sub, materi: dr.dataset.mat, questions: pickForMateri(S.bank, S.an, dr.dataset.sub, dr.dataset.mat, 10), instant: true });
    });
  };
}

// Proyeksi skor mini try out ke skala SKD penuh (30/35/45 soal) untuk dibandingkan dengan ambang batas
function miniProjection(skorBy, maxBy) {
  const rows = SUBTES.filter(sb => maxBy[sb]).map(sb => {
    const proj = Math.round(skorBy[sb] / maxBy[sb] * CONFIG.TRYOUT[sb] * 5);
    const ok = proj >= CONFIG.PG[sb];
    return `<span class="chip ${ok ? 'ok' : 'bad'}">${sb} ≈ ${proj} ${ok ? '✓' : '✗'}</span>`;
  });
  return `<div class="hr"></div><div class="small" style="font-weight:700;margin-bottom:6px">Proyeksi ke skala SKD (ambang batas 65/80/166)</div>
    <div class="row wrap" style="gap:6px">${rows.join('')}</div>
    <p class="tiny muted" style="margin:6px 0 0">Perkiraan kasar karena jumlah soalnya lebih sedikit dari SKD asli. Gunakan try out penuh untuk angka yang lebih akurat.</p>`;
}

export function reviewCard(q, it, no) {
  const best = bestOption(q);
  const status = q.subtes === 'TKP'
    ? `<span class="chip ${it.skor === 5 ? 'ok' : it.skor >= 4 ? 'warn' : 'bad'}">Skor ${it.skor}</span>`
    : !it.jawaban ? '<span class="chip gray">Kosong</span>' : it.benar ? '<span class="chip ok">Benar</span>' : '<span class="chip bad">Salah</span>';
  const mod = modulesFor(q.subtes, q.materi)[0];
  return `<div class="review">
    <div class="meta"><b>#${no}</b><span class="chip ${q.subtes}">${q.subtes}</span>${status}${it.ragu ? '<span class="chip warn">Ragu</span>' : ''}<span class="tiny muted">${esc(q.materi)} · ${it.waktu || 0} dtk</span></div>
    <div class="qtext md small">${md(q.soal)}</div>
    <div class="opts ${allImgOpts(q) ? 'imgs' : ''}">${(it.perm || ABC).map((k, pos) => {
      let cls = '';
      if (k === best) cls = 'right'; else if (it.jawaban === k) cls = 'wrong';
      const sc = q.subtes === 'TKP' ? `<span class="sc">${q['skor_' + k.toLowerCase()]}</span>` : '';
      return `<div class="opt ${cls}" style="cursor:default;padding:9px"><span class="k">${ABC[pos]}</span>${optInner(q['opsi_' + k.toLowerCase()])}${sc}</div>`;
    }).join('')}</div>
    <div class="explain"><div class="small" style="font-weight:700;margin-bottom:4px">Pembahasan</div><div class="md">${md(q.pembahasan || 'Belum ada pembahasan.')}</div>
    ${letterNote(q, it.perm)}
    ${mod ? `<div style="margin-top:6px"><a class="small" href="#/modul/${encodeURIComponent(mod.kode)}">Pelajari modul: ${esc(mod.judul)} ›</a></div>` : ''}${reportBtn(q, it.jawaban)}</div>
  </div>`;
}

// ---------------------------------------------------------------- LAPORKAN SOAL
const ALASAN = ['Kunci jawaban salah', 'Ada lebih dari satu jawaban benar', 'Soal atau gambar ambigu / tidak jelas', 'Pembahasan salah', 'Pilihan jawaban kembar', 'Salah ketik', 'Lainnya'];
function reportBtn(q, jawaban) {
  return `<div style="margin-top:8px;text-align:right"><button class="btn line sm" data-report="${esc(q.id)}" data-jaw="${esc(jawaban || '')}">⚑ Laporkan soal</button></div>`;
}
function reportModal(q, jawaban) {
  modal(`<h2>Laporkan soal</h2>
    <p class="small muted" style="margin-top:-4px">Laporan masuk ke admin. Soal yang terbukti salah akan dinonaktifkan atau diperbaiki.</p>
    ${ALASAN.map((a, i) => `<label class="check"><input type="radio" name="al" value="${esc(a)}" ${i === 0 ? 'checked' : ''}> ${esc(a)}</label>`).join('')}
    <label class="f">Jelaskan singkat (opsional, tapi sangat membantu)</label>
    <textarea class="input" id="cat" rows="3" placeholder="mis. selisihnya +8, −2, jadi berikutnya −2 = 21"></textarea>
    <button class="btn block" id="go" style="margin-top:10px">Kirim laporan</button>`, (el, close) => {
    el.querySelector('#go').onclick = async () => {
      const b = el.querySelector('#go'); b.disabled = true;
      const rec = {
        kode: q.gen ? genId(q.gen) : String(q.kode || q.id), question_id: q.gen ? null : (Number.isFinite(Number(q.id)) ? Number(q.id) : null),
        gen: q.gen || null, subtes: q.subtes, materi: q.materi,
        alasan: el.querySelector('input[name=al]:checked').value, catatan: el.querySelector('#cat').value.trim() || null,
        jawaban: jawaban || null, kunci: q.kunci || null,
        soal_ringkas: String(q.soal || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '[gambar]').slice(0, 400),
      };
      try { await S.backend.reportQuestion(rec); close(); toast('Terima kasih, laporan terkirim'); }
      catch (e) { b.disabled = false; toast(e.message); }
    };
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-report]'); if (!b) return;
  const id = /^\d+$/.test(b.dataset.report) ? Number(b.dataset.report) : b.dataset.report;
  const q = qById(id) || qById(b.dataset.report); if (q) reportModal(q, b.dataset.jaw); else toast('Soal tidak ditemukan');
});
