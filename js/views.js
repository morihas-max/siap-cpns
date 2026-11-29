// Halaman-halaman pengguna: login, beranda (mentor & misi harian), latihan, belajar, progres, profil
import { CONFIG } from './config.js';
import { S, isAdmin, reloadBank, reloadHistory, modulesFor, reanalyze } from './state.js';
import { esc, md, toast, modal, topbar, fmtDate, fmtDur, relTime, dayKey, pct, barChart, lineChart, ICON, confirmBox } from './ui.js';
import { SUBTES, SUBTES_NAMA, analyze, spreadPick, pickForMateri, twinQuestions, mastery, LEVELS, TARGET, CURRICULUM,
  programInfo, dailyMissions, coachMessage, weeklyReport, FASE, isLanjut, baseKode, lanjutTerbuka } from './analysis.js';
import { startSession, activeSession, discardSession, resultFromHistory, renderResult } from './quiz.js';
import { isDemo, validPin, getPending } from './backend.js';
import { GEN_BY_MATERI, makeGen } from './gen.js';

const lvlChip = l => `<span class="chip ${LEVELS[l].cls}">${LEVELS[l].nama}</span>`;
const pctOf = m => m.subtes === 'TKP' ? m.post / 5 * 100 : m.post * 100;
const barCls = v => v == null ? '' : v >= 65 ? 'ok' : v >= 45 ? 'warn' : 'bad';
const CONF = { rendah: ['bad', 'Keyakinan rendah'], sedang: ['warn', 'Keyakinan sedang'], tinggi: ['ok', 'Keyakinan tinggi'] };

// ---------------------------------------------------------------- LOGIN
export function renderLogin(root, onLogin) {
  document.getElementById('tabbar').hidden = true;
  root.classList.add('no-tabbar');
  root.innerHTML = `
    <div style="max-width:380px;margin:8vh auto 0">
      <div class="center"><div class="logo">SC</div><h1 style="margin:0">${esc(CONFIG.APP_NAME)}</h1>
      <p class="muted" style="margin-top:4px">Latihan harian SKD CPNS 2026</p></div>
      ${isDemo() ? `<div class="banner">Mode demo: data hanya tersimpan di perangkat ini. Akun admin: <b>falda</b> / <b>123456</b>, akun user: <b>demo</b> / <b>111111</b>.</div>` : ''}
      <div class="card">
        <label class="f" for="u">Username</label>
        <input id="u" class="input" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="mis. budi">
        <label class="f" for="p">PIN (6 digit)</label>
        <input id="p" class="input pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" placeholder="••••••">
        <button id="go" class="btn block" style="margin-top:16px">Masuk</button>
        <p class="small muted center" style="margin:12px 0 0">Akun dibuat oleh admin. Lupa PIN? Hubungi admin.</p>
      </div>
    </div>`;
  const go = async () => {
    const u = root.querySelector('#u').value.trim().toLowerCase(); const p = root.querySelector('#p').value.trim();
    if (!u || !validPin(p)) { toast('Isi username dan PIN 6 digit'); return; }
    const b = root.querySelector('#go'); b.disabled = true; b.textContent = 'Memeriksa…';
    try {
      const me = await S.backend.login(u, p);
      if (!me.approved) { await S.backend.logout(); throw new Error('Akun belum diaktifkan admin'); }
      onLogin(me);
    } catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Masuk'; }
  };
  root.querySelector('#go').onclick = go;
  root.querySelector('#p').onkeydown = e => { if (e.key === 'Enter') go(); };
}

// ---------------------------------------------------------------- KOMPONEN ESTIMASI
// Batang dengan rentang (lo–hi), titik estimasi, dan garis ambang batas
function estRow(an, s) {
  const max = CONFIG.TRYOUT[s] * 5; const pg = CONFIG.PG[s];
  const x = v => Math.max(0, Math.min(100, v / max * 100));
  const ok = an.estLo[s] >= pg; const mid = an.est[s] >= pg;
  return `<div class="pg-row" style="align-items:flex-start"><span class="chip ${s}" style="margin-top:2px">${s}</span>
    <div class="grow">
      <div style="position:relative;height:14px;border-radius:7px;background:#E9ECF2">
        <div style="position:absolute;left:${x(an.estLo[s])}%;width:${Math.max(1.5, x(an.estHi[s]) - x(an.estLo[s]))}%;top:0;bottom:0;border-radius:7px;background:${ok ? '#BFE5CC' : mid ? '#F6DDA8' : '#F4C4C1'}"></div>
        <div style="position:absolute;left:calc(${x(an.est[s])}% - 5px);top:2px;width:10px;height:10px;border-radius:50%;background:${ok ? 'var(--ok)' : mid ? 'var(--accent)' : 'var(--bad)'}"></div>
        <div style="position:absolute;left:${x(pg)}%;top:-3px;bottom:-3px;width:2px;background:var(--ink)"></div>
      </div>
      <div class="tiny muted" style="margin-top:4px">${an.estLo[s]}–${an.estHi[s]} · ambang batas ${pg} · peluang ${an.chance[s]}%</div>
    </div><b>${an.est[s]}</b></div>`;
}
function estCard(an) {
  const [c, l] = CONF[an.overallConf];
  return `<div class="card">
    <div class="row between"><b>Estimasi nilai SKD</b><span class="chip ${c}">${l}</span></div>
    <div class="small" style="margin:6px 0 4px">Total ${an.estTotal} <span class="muted">(rentang ${an.estLo.TWK + an.estLo.TIU + an.estLo.TKP}–${an.estHi.TWK + an.estHi.TIU + an.estHi.TKP})</span> · peluang memenuhi ketiga ambang batas <b>${an.chanceAll}%</b></div>
    ${SUBTES.map(s => estRow(an, s)).join('')}
    <p class="tiny muted" style="margin:8px 0 0">Materi yang belum dilatih dihitung setara menebak, dan hasil dari sedikit soal ditarik ke bawah. Estimasi baru naik setelah kamu terbukti konsisten benar di banyak soal dan banyak materi.</p>
  </div>`;
}

// ---------------------------------------------------------------- HOME
export function renderHome(root) {
  const an = S.an; const me = S.me; const sess = activeSession();
  const { P, M } = dailyMissions(me, an, S.bank, S.history);
  const pend = getPending().length;
  const h = new Date().getHours();
  const hello = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam';
  const doneN = M.filter(m => m.done).length;
  const coach = coachMessage(me, an, S.history, P);

  root.innerHTML = `
    ${isDemo() ? '<div class="banner">Mode demo — hubungkan Supabase di js/config.js agar data tersimpan online.</div>' : ''}
    ${topbar(`${hello}, ${esc((me.full_name || me.username).split(' ')[0])}`, P.daysLeft > 0 ? `${P.daysLeft} hari menuju SKD` : 'SKD sedang/sudah berlangsung', null, `<a class="back" href="#/profil" aria-label="Profil">${ICON.user}</a>`)}
    ${pend ? `<div class="banner">${pend} sesi belum tersinkron. Akan dikirim otomatis saat online.</div>` : ''}
    ${sess ? `<div class="card" style="border:2px solid var(--accent)"><div class="row"><div class="grow"><b>Sesi belum selesai</b><div class="small muted">${esc(sess.judul)} · ${Object.values(sess.ans).filter(a => a.j).length}/${sess.qids.length} terjawab</div></div>
      <a class="btn sm" href="#/sesi">Lanjutkan</a></div><button class="btn line sm block" style="margin-top:8px" data-act="drop">Buang sesi ini</button></div>` : ''}

    <div class="card hero">
      <div class="row" style="gap:12px;align-items:flex-start">
        <div style="width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-weight:800;flex:none">M</div>
        <div class="grow"><div class="small muted">Catatan mentor · ${P.start ? `Fase ${FASE[P.fase].nama}, minggu ${P.week}` : 'Belum mulai program'}</div>
        <div style="margin-top:4px;line-height:1.45">${esc(coach)}</div></div>
      </div>
      <div class="grid3" style="margin-top:14px">
        <div class="stat"><div class="v">${an.streak}</div><div class="l">hari beruntun</div></div>
        <div class="stat"><div class="v">${an.todayCount}</div><div class="l">soal hari ini</div></div>
        <div class="stat"><div class="v">${P.modsDone}/${P.modsTotal}</div><div class="l">modul tuntas</div></div>
      </div>
    </div>

    <div class="section-title">Misi hari ini · ${doneN}/${M.length} selesai</div>
    ${M.map(m => `<div class="item" style="cursor:default;align-items:flex-start">
      <div class="ico" style="${m.done ? 'background:var(--ok);color:#fff' : ''}">${m.done ? '✓' : ''}</div>
      <div class="grow"><div class="t" style="${m.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(m.judul)}</div><div class="d">${esc(m.ket)}</div></div>
      ${m.done ? '' : `<button class="btn sm" data-mis="${m.act}" data-kode="${esc(m.kode || '')}">Mulai</button>`}</div>`).join('')}
    ${doneN === M.length && M.length ? '<div class="card small center" style="color:var(--ok)"><b>Semua misi hari ini selesai.</b> Istirahat juga bagian dari latihan.</div>' : ''}

    <div class="section-title">Estimasi nilai SKD</div>
    ${estCard(an)}

    <div class="section-title">Menu cepat</div>
    <div class="grid2">
      <a class="btn ghost" href="#/latihan">Latihan</a>
      <a class="btn ghost" href="#/belajar">Modul belajar</a>
      <button class="btn ghost" data-act="mini">Mini try out</button>
      <button class="btn ghost" data-act="tryout">Try out penuh</button>
    </div>`;
  root.querySelectorAll('[data-mis]').forEach(b => b.onclick = () => runMission(b.dataset.mis, b.dataset.kode));
  root.querySelector('[data-act=mini]').onclick = () => startTryout(true);
  root.querySelector('[data-act=tryout]').onclick = () => startTryout(false);
  const drop = root.querySelector('[data-act=drop]');
  if (drop) drop.onclick = async () => { if (await confirmBox('Buang sesi?', 'Jawaban di sesi ini tidak disimpan.', 'Buang', true)) { discardSession(); renderHome(root); } };
}

function runMission(act, kode) {
  if (act === 'diag') return startDiagnostik();
  if (act === 'modul') { location.hash = '#/modul/' + encodeURIComponent(kode); return; }
  if (act === 'harian') return startHarian();
  if (act === 'ulang') return startUlang();
  if (act === 'sprint') return startSprint();
  if (act === 'mini30') return startMini(30);
  if (act === 'tryout') return startTryout(false);
}

// ---------------------------------------------------------------- PEMULAI SESI
async function ensureProgramStart() {
  if (S.me.program_start) return;
  const d = dayKey();
  try { await S.backend.updateMe(S.me.id, { program_start: d }); } catch {}
  S.me.program_start = d;
}

export async function startDiagnostik() {
  const ok = await confirmBox('Mulai tes diagnostik?', '45 soal (TWK 12, TIU 15, TKP 18) dalam 45 menit. Kerjakan sendiri tanpa catatan agar hasilnya jujur. Pembahasan muncul setelah selesai.', 'Mulai');
  if (!ok) return;
  await ensureProgramStart();
  const plan = { TWK: 12, TIU: 15, TKP: 18 };
  const qs = SUBTES.flatMap(s => spreadPick(S.bank, S.an, s, plan[s], null, { level: 2, genShare: 0.5 }));
  startSession({ mode: 'diagnostik', judul: 'Tes Diagnostik', questions: qs, limitSec: 45 * 60 });
}

export function drill(subtes, materi, n, instant, level = null) {
  const qs = materi ? pickForMateri(S.bank, S.an, subtes, materi, n, { level })
    : spreadPick(S.bank, S.an, subtes, n, null, level ? { level } : {});
  startSession({ mode: 'latihan', judul: materi ? `Latihan ${materi}` : `Latihan ${subtes}`, subtes, materi, questions: qs, instant });
}

export async function startHarian() {
  await ensureProgramStart();
  const an = S.an; const qs = [];
  for (const s of SUBTES) {
    const weights = {};
    an.materi.filter(m => m.subtes === s).forEach(m => {
      const tgt = s === 'TKP' ? TARGET.TKP / 5 : TARGET[s]; const p = s === 'TKP' ? m.post / 5 : m.post;
      weights[m.materi] = 1 + Math.max(0, (tgt - p) * 100) / 12 + (m.n === 0 ? 1 : 0);
    });
    qs.push(...spreadPick(S.bank, an, s, CONFIG.HARIAN[s], weights));
  }
  startSession({ mode: 'harian', judul: `Latihan Adaptif ${fmtDate(new Date().toISOString())}`, questions: qs, instant: false });
}

export function startUlang() {
  const an = S.an;
  const bankQ = an.dueIds.concat(an.wrongIds.filter(id => !an.dueIds.includes(id))).map(id => an.qmap.get(id)).filter(Boolean).slice(0, 10);
  const twins = twinQuestions(an, Math.max(0, 15 - bankQ.length));
  const qs = bankQ.concat(twins).sort(() => Math.random() - 0.5);
  if (!qs.length) { toast('Belum ada soal salah untuk diulang'); return; }
  startSession({ mode: 'ulang', judul: 'Ulang Soal Salah', questions: qs, instant: true });
}

export function startSprint() {
  const mats = ['Berhitung', 'Deret', 'Perbandingan kuantitatif', 'Soal cerita'];
  const qs = [];
  for (let i = 0; i < 10; i++) {
    const m = mats[i % 4]; const st = S.an.materi.find(x => x.materi === m);
    qs.push(makeGen(m, Math.min(3, (st?.adaptLevel || 1) + (i >= 6 ? 1 : 0))));
  }
  startSession({ mode: 'latihan', judul: 'Sprint TIU 8 menit', subtes: 'TIU', questions: qs.filter(Boolean).sort(() => Math.random() - .5), limitSec: 8 * 60, instant: false });
}

export function startKuis(kode) {
  const m = S.bank.modules.find(x => x.kode === kode); if (!m) return;
  const prev = (S.history.modprog || []).find(x => x.kode === kode);
  if (!prev?.read_at) markRead(kode);
  if (!lanjutTerbuka(S.an, kode)) { toast('Tuntaskan kuis modul dasarnya dulu'); return; }
  const lan = isLanjut(kode);
  const qs = pickForMateri(S.bank, S.an, m.subtes, m.materi, 5, { genShare: 0.6, level: lan ? 3 : null });
  if (qs.length < 3) { toast('Soal untuk materi ini belum cukup'); return; }
  startSession({ mode: 'kuis', judul: `Kuis ${lan ? 'lanjutan ' : ''}${m.materi}`, subtes: m.subtes, materi: m.materi, questions: qs, instant: false, modul: kode });
}

async function markRead(kode) {
  const prev = (S.history.modprog || []).find(x => x.kode === kode) || { kode };
  if (prev.read_at) return;
  const rec = { ...prev, read_at: new Date().toISOString() };
  S.history.modprog = (S.history.modprog || []).filter(x => x.kode !== kode).concat([rec]);
  reanalyze();
  try { await S.backend.saveModuleProgress(S.me.id, rec); } catch (e) { console.warn(e); }
}

export function miniPlan(menit) {
  const n = Math.max(5, Math.round(menit * 110 / 100));
  const twk = Math.max(1, Math.round(n * 30 / 110));
  const tiu = Math.max(1, Math.round(n * 35 / 110));
  return { n, TWK: twk, TIU: tiu, TKP: n - twk - tiu, MENIT: menit };
}
function startMini(menit) {
  const p = miniPlan(menit);
  const qs = SUBTES.flatMap(s => spreadPick(S.bank, S.an, s, p[s], null, { level: 2, genShare: 0.5 }));
  startSession({ mode: 'mini', judul: `Mini Try Out ${p.MENIT} menit`, questions: qs, limitSec: p.MENIT * 60, instant: false });
}
export async function startTryout(mini) {
  if (mini) return chooseMini();
  const C = CONFIG.TRYOUT;
  const ok = await confirmBox('Mulai try out SKD?',
    `110 soal (TWK ${C.TWK}, TIU ${C.TIU}, TKP ${C.TKP}) dalam ${C.MENIT} menit. Pembahasan muncul setelah selesai. Sesi tersimpan otomatis jika aplikasi tertutup.`, 'Mulai');
  if (!ok) return;
  const qs = SUBTES.flatMap(s => spreadPick(S.bank, S.an, s, C[s], null, { level: 2, genShare: 0.5 }));
  startSession({ mode: 'tryout', judul: 'Try Out SKD', questions: qs, limitSec: C.MENIT * 60, instant: false });
}
function chooseMini() {
  const OPSI = CONFIG.MINI_MENIT || [10, 15, 20, 30, 45, 60];
  let menit = CONFIG.MINI_DEFAULT || 20;
  const info = () => { const p = miniPlan(menit); return `<b>${p.n} soal</b> dalam <b>${p.MENIT} menit</b><br><span class="small muted">TWK ${p.TWK} · TIU ${p.TIU} · TKP ${p.TKP} · tempo sama dengan SKD asli (± 55 detik/soal)</span>`; };
  modal(`<h2>Mini Try Out</h2>
    <p class="small muted" style="margin-top:-4px">Berapa lama waktu yang kamu punya sekarang? Jumlah soal menyesuaikan.</p>
    <div class="seg" id="mm" style="flex-wrap:wrap">${OPSI.map(m => `<button data-m="${m}" class="${m === menit ? 'on' : ''}">${m} mnt</button>`).join('')}</div>
    <label class="f">Atau isi sendiri (5–100 menit)</label>
    <input id="mc" class="input" type="number" inputmode="numeric" min="5" max="100" placeholder="mis. 25">
    <div class="card tight" id="mi" style="margin-top:12px;background:var(--primary-soft);box-shadow:none">${info()}</div>
    <button class="btn block" id="go">Mulai</button>`, (el, close) => {
    const refresh = () => { el.querySelector('#mi').innerHTML = info(); };
    el.querySelectorAll('#mm button').forEach(b => b.onclick = () => {
      menit = Number(b.dataset.m); el.querySelector('#mc').value = '';
      el.querySelectorAll('#mm button').forEach(x => x.classList.toggle('on', x === b)); refresh();
    });
    el.querySelector('#mc').oninput = e => {
      const v = Math.round(Number(e.target.value));
      if (v >= 5 && v <= 100) { menit = v; el.querySelectorAll('#mm button').forEach(x => x.classList.toggle('on', Number(x.dataset.m) === v)); refresh(); }
    };
    el.querySelector('#go').onclick = () => { close(); startMini(menit); };
  });
}

// ---------------------------------------------------------------- LATIHAN
let latSub = 'TWK';
export function renderLatihan(root) {
  const an = S.an;
  const ul = an.dueIds.length + an.wrongIds.length ? Math.min(10, new Set([...an.dueIds, ...an.wrongIds]).size) + Math.min(5, an.genWrong.length) : an.genWrong.length;
  const mats = an.materi.filter(m => m.subtes === latSub).sort((a, b) => a.materi.localeCompare(b.materi));
  root.innerHTML = `${topbar('Latihan', 'Tingkat kesulitan menyesuaikan akurasimu')}
    <button class="item" data-act="harian"><div class="ico" style="background:#FDF1DE;color:#B45309">15</div><div class="grow"><div class="t">Latihan Adaptif</div><div class="d">15 soal campuran, fokus ke materi terlemah · ±12 menit</div></div>${ICON.chev}</button>
    <button class="item" data-act="sprint"><div class="ico" style="background:#E5EEFE;color:var(--tiu)">⚡</div><div class="grow"><div class="t">Sprint TIU</div><div class="d">10 soal hitung dalam 8 menit, melatih tempo SKD</div></div>${ICON.chev}</button>
    <button class="item" data-act="ulang" ${ul ? '' : 'disabled style="opacity:.55"'}><div class="ico" style="background:var(--bad-soft);color:var(--bad)">${ul}</div><div class="grow"><div class="t">Ulang Soal Salah</div><div class="d">${ul ? 'Pilihan diacak; soal hitung/gambar diganti soal kembar' : 'Belum ada soal salah'}</div></div>${ICON.chev}</button>
    <button class="item" data-act="mini"><div class="ico">⏱</div><div class="grow"><div class="t">Mini Try Out</div><div class="d">Pilih waktu 5–100 menit, jumlah soal menyesuaikan</div></div>${ICON.chev}</button>
    <button class="item" data-act="tryout"><div class="ico" style="background:var(--primary);color:#fff">110</div><div class="grow"><div class="t">Try Out SKD Penuh</div><div class="d">110 soal · 100 menit · ambang batas 65/80/166</div></div>${ICON.chev}</button>
    <button class="item" data-act="diag"><div class="ico">D</div><div class="grow"><div class="t">Tes Diagnostik</div><div class="d">45 soal · 45 menit · memetakan kemampuan</div></div>${ICON.chev}</button>

    <div class="section-title">Latihan per materi</div>
    <div class="seg" id="seg">${SUBTES.map(s => `<button data-s="${s}" class="${s === latSub ? 'on' : ''}">${s}</button>`).join('')}</div>
    <p class="small muted" style="margin:8px 4px">${SUBTES_NAMA[latSub]}</p>
    <button class="item" data-mat=""><div class="ico ${latSub}">ALL</div><div class="grow"><div class="t">Semua materi ${latSub}</div><div class="d">Campuran semua materi</div></div>${ICON.chev}</button>
    ${mats.map(m => `<button class="item" data-mat="${esc(m.materi)}"><div class="ico ${m.subtes}">${m.n ? Math.round(m.mastery) : '—'}</div>
        <div class="grow"><div class="t">${esc(m.materi)}</div><div class="d">${m.gen ? '∞ soal otomatis + ' : ''}${m.total} soal bank · ${m.n} dijawab · tingkat ${m.adaptLevel}</div>
        <div class="bar ${barCls(pctOf(m))}" style="margin-top:6px"><i style="width:${pctOf(m)}%"></i></div></div>${lvlChip(m.level)}</button>`).join('')}`;
  root.querySelectorAll('#seg button').forEach(b => b.onclick = () => { latSub = b.dataset.s; renderLatihan(root); });
  root.querySelector('[data-act=harian]').onclick = startHarian;
  root.querySelector('[data-act=sprint]').onclick = startSprint;
  root.querySelector('[data-act=mini]').onclick = () => startTryout(true);
  root.querySelector('[data-act=tryout]').onclick = () => startTryout(false);
  root.querySelector('[data-act=diag]').onclick = startDiagnostik;
  if (ul) root.querySelector('[data-act=ulang]').onclick = startUlang;
  root.querySelectorAll('[data-mat]').forEach(b => b.onclick = () => chooseDrill(latSub, b.dataset.mat || null));
}

function chooseDrill(subtes, materi) {
  let n = 10; let instant = true; let level = null;
  const st = materi ? S.an.materi.find(m => m.subtes === subtes && m.materi === materi) : null;
  modal(`<h2>${esc(materi || 'Semua materi ' + subtes)}</h2>
    <label class="f">Jumlah soal</label>
    <div class="seg" id="n">${[5, 10, 20, 35].map(x => `<button data-n="${x}" class="${x === n ? 'on' : ''}">${x}</button>`).join('')}</div>
    <label class="f">Tingkat kesulitan</label>
    <div class="seg" id="lv"><button data-l="" class="on">Otomatis${st ? ` (${st.adaptLevel})` : ''}</button><button data-l="1">1 Dasar</button><button data-l="2">2 Sedang</button><button data-l="3">3 Sulit</button></div>
    <label class="check"><input type="checkbox" id="ins" checked> Tampilkan pembahasan langsung setelah tiap soal</label>
    <p class="small muted">Otomatis: naik ke tingkat 2 bila akurasi 15 soal terakhir ≥ 50%, ke tingkat 3 bila ≥ 75%.</p>
    <button class="btn block" id="go" style="margin-top:8px">Mulai</button>`, (el, close) => {
    el.querySelectorAll('#n button').forEach(b => b.onclick = () => { n = Number(b.dataset.n); el.querySelectorAll('#n button').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelectorAll('#lv button').forEach(b => b.onclick = () => { level = b.dataset.l ? Number(b.dataset.l) : null; el.querySelectorAll('#lv button').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('#ins').onchange = e => { instant = e.target.checked; };
    el.querySelector('#go').onclick = () => { close(); drill(subtes, materi, n, instant, level); };
  });
}

// ---------------------------------------------------------------- BELAJAR
let belSub = 'UMUM';
function modStatus(m) {
  const p = S.an.mp.get(m.kode);
  if (!lanjutTerbuka(S.an, m.kode)) return '<span class="chip gray">🔒 Terkunci</span>';
  if (m.subtes === 'UMUM') return p?.read_at ? '<span class="chip ok">Dibaca ✓</span>' : '<span class="chip gray">Belum</span>';
  if ((p?.kuis_skor ?? -1) >= 80) return `<span class="chip ok">Tuntas ${p.kuis_skor}%</span>`;
  if (p?.kuis_skor != null) return `<span class="chip warn">Kuis ${p.kuis_skor}%</span>`;
  if (p?.read_at) return '<span class="chip gray">Dibaca</span>';
  return '<span class="chip gray">Belum</span>';
}
export function renderBelajar(root) {
  const subs = ['UMUM', ...SUBTES];
  const all = S.bank.modules.filter(m => m.subtes === belSub).sort((a, b) => a.urutan - b.urutan);
  const mods = all.filter(m => !isLanjut(m.kode)); const lans = all.filter(m => isLanjut(m.kode));
  const P = programInfo(S.me, S.an);
  const next = CURRICULUM.find(k => { const p = S.an.mp.get(k); return k.startsWith('UMUM') ? !p?.read_at : (p?.kuis_skor ?? -1) < 80; });
  const nextMod = S.bank.modules.find(m => m.kode === next);
  root.innerHTML = `${topbar('Modul Belajar', `${P.modsDone} dari ${P.modsTotal} modul tuntas`)}
    ${nextMod ? `<a class="card tight" href="#/modul/${encodeURIComponent(nextMod.kode)}" style="display:block;text-decoration:none;color:inherit;border:2px solid var(--primary-2)">
      <div class="small muted">Urutan berikutnya dalam kurikulum</div><b>${esc(nextMod.judul)}</b></a>` : ''}
    <p class="small muted" style="margin:0 4px 10px">Modul dianggap <b>tuntas</b> bila kuis 5 soalnya mencapai 80%. Membaca saja tidak menaikkan estimasi nilai.</p>
    <div class="seg" id="seg">${subs.map(s => `<button data-s="${s}" class="${s === belSub ? 'on' : ''}">${s === 'UMUM' ? 'Strategi' : s}</button>`).join('')}</div>
    <div style="margin-top:12px">${mods.map(m => `<a class="item" href="#/modul/${encodeURIComponent(m.kode)}"><div class="ico ${m.subtes}">${m.urutan}</div>
        <div class="grow"><div class="t">${esc(m.judul)}</div><div class="d">${esc(m.ringkas || '')}</div></div>${modStatus(m)}</a>`).join('') || '<div class="empty">Belum ada modul</div>'}</div>
    ${lans.length ? `<div class="section-title">Modul lanjutan</div>
      <p class="small muted" style="margin:0 4px 10px">Pola soal sulit, jebakan, dan materi pelebaran. Terbuka setelah kuis modul dasarnya ≥ 80%. Kuis lanjutan memakai soal tingkat 3 dan menjadi syarat level Mahir.</p>
      ${lans.map(m => `<a class="item" href="#/modul/${encodeURIComponent(m.kode)}" style="${lanjutTerbuka(S.an, m.kode) ? '' : 'opacity:.6'}"><div class="ico ${m.subtes}">L</div>
        <div class="grow"><div class="t">${esc(m.judul)}</div><div class="d">${esc(m.ringkas || '')}</div></div>${modStatus(m)}</a>`).join('')}` : ''}`;
  root.querySelectorAll('#seg button').forEach(b => b.onclick = () => { belSub = b.dataset.s; renderBelajar(root); });
}

export function renderModul(root, kode) {
  const m = S.bank.modules.find(x => x.kode === kode);
  if (!m) { root.innerHTML = topbar('Modul tidak ditemukan', '', '#/belajar'); return; }
  belSub = m.subtes;
  const lan = isLanjut(kode);
  const sib = S.bank.modules.filter(x => x.subtes === m.subtes && isLanjut(x.kode) === lan).sort((a, b) => a.urutan - b.urutan);
  if (!lanjutTerbuka(S.an, kode)) {
    const b = S.bank.modules.find(x => x.kode === baseKode(kode));
    root.innerHTML = `${topbar(m.judul, `${m.subtes} · ${esc(m.materi)}`, '#/belajar', modStatus(m))}
      <div class="card"><b>Modul ini masih terkunci</b><p class="small muted">${esc(m.ringkas || '')}</p>
      <p class="small">Tuntaskan dulu kuis modul dasar <b>${esc(b?.judul || m.materi)}</b> dengan nilai minimal 80%. Materi lanjutan dibangun di atas konsep dasar, jadi membacanya lebih dulu justru kurang efektif.</p>
      ${b ? `<a class="btn block" href="#/modul/${encodeURIComponent(b.kode)}">Buka modul dasar</a>` : ''}</div>`;
    window.scrollTo(0, 0); return;
  }
  const i = sib.indexOf(m);
  const p = S.an.mp.get(kode);
  const st = S.an.materi.find(x => x.subtes === m.subtes && x.materi === m.materi);
  root.innerHTML = `${topbar(m.judul, `${m.subtes === 'UMUM' ? 'Strategi' : m.subtes} · ${esc(m.materi)}`, '#/belajar', modStatus(m))}
    <div class="card md">${md(m.konten)}</div>
    ${m.subtes === 'UMUM'
      ? `<button class="btn block" data-act="read" ${p?.read_at ? 'disabled' : ''}>${p?.read_at ? 'Sudah dibaca ✓' : 'Tandai selesai dibaca'}</button>`
      : `<div class="card"><b>${lan ? 'Kuis lanjutan (soal tingkat 3)' : 'Kuis pemahaman'}</b><p class="small muted" style="margin:4px 0 10px">5 soal. Lulus ≥ 80% = modul tuntas${lan ? ' dan syarat level Mahir terpenuhi' : ''}. ${p?.kuis_skor != null ? `Nilai terbaikmu ${p.kuis_skor}%.` : ''} Soal berbeda setiap kali kuis diulang.</p>
        <button class="btn block" data-act="kuis">${(p?.kuis_skor ?? -1) >= 80 ? 'Ulangi kuis' : 'Mulai kuis'}</button>
        <button class="btn line block" data-act="drill" style="margin-top:8px">Latihan 10 soal${lan ? ' (tingkat 3)' : st ? ` (tingkat ${st.adaptLevel})` : ''}</button>
        ${!lan && st?.lanKode && (p?.kuis_skor ?? -1) >= 80 ? `<a class="btn ghost block" style="margin-top:8px" href="#/modul/${encodeURIComponent(st.lanKode)}">Lanjut ke modul lanjutan ›</a>` : ''}</div>`}
    <div class="grid2" style="margin-top:10px">
      ${i > 0 ? `<a class="btn line sm" href="#/modul/${encodeURIComponent(sib[i - 1].kode)}">‹ ${esc(sib[i - 1].materi)}</a>` : '<span></span>'}
      ${i < sib.length - 1 ? `<a class="btn line sm" href="#/modul/${encodeURIComponent(sib[i + 1].kode)}">${esc(sib[i + 1].materi)} ›</a>` : '<span></span>'}
    </div>`;
  const rd = root.querySelector('[data-act=read]');
  if (rd) rd.onclick = async () => { await markRead(kode); toast('Ditandai sudah dibaca'); renderModul(root, kode); };
  const kz = root.querySelector('[data-act=kuis]'); if (kz) kz.onclick = () => startKuis(kode);
  const d = root.querySelector('[data-act=drill]'); if (d) d.onclick = () => drill(m.subtes, m.materi, 10, true, lan ? 3 : null);
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- PROGRES
export function renderProgres(root, { target = S.me, history = S.history, backHref = null, extra = '' } = {}) {
  const self = target.id === S.me.id;
  const an = self ? S.an : analyze(S.bank, history);
  const P = programInfo(target, an);
  const rep = weeklyReport(an);
  const totalMenit = history.attempts.reduce((t, a) => t + (a.durasi_detik || 0), 0) / 60;
  const dayData = an.days.map(d => ({ label: d.slice(8), value: an.perDay[d].soal, color: d === dayKey() ? '#E8A317' : '#2B4FB8' }));
  const tos = an.tryouts.map(t => ({ value: t.total, ok: t.lulus }));
  const sessions = history.attempts.slice().reverse().slice(0, 30);
  const gradeColor = { A: 'ok', B: 'ok', C: 'warn', D: 'bad' }[rep.grade];

  root.innerHTML = `${topbar(self ? 'Progres Belajar' : (target.full_name || target.username), self ? 'Penilaian mentor dari pola latihanmu' : `@${esc(target.username)} · ${target.last_active ? 'aktif ' + relTime(target.last_active) : 'belum pernah latihan'}`, backHref)}
    ${extra}
    <div class="grid2">
      <div class="stat"><div class="v">${an.totalAnswered}</div><div class="l">soal dikerjakan</div></div>
      <div class="stat"><div class="v">${an.streak}</div><div class="l">hari beruntun</div></div>
      <div class="stat"><div class="v">${P.modsDone}/${P.modsTotal}</div><div class="l">modul tuntas</div></div>
      <div class="stat"><div class="v">${Math.round(totalMenit)}</div><div class="l">menit belajar</div></div>
    </div>

    <div class="section-title">Rapor 7 hari terakhir</div>
    <div class="card"><div class="row"><div class="score-big" style="font-size:2.2rem;color:var(--${gradeColor === 'ok' ? 'ok' : gradeColor === 'warn' ? 'warn' : 'bad'})">${rep.grade}</div>
      <div class="grow small">${rep.grade === 'A' ? 'Konsisten, volume cukup, dan ada kenaikan.' : rep.grade === 'B' ? 'Sudah di jalur yang benar, masih bisa ditingkatkan.' : rep.grade === 'C' ? 'Belum cukup konsisten atau volume latihan masih kurang.' : 'Latihan minggu ini terlalu sedikit untuk naik.'}</div></div>
      <ul class="small" style="margin:10px 0 0;padding-left:18px">${rep.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      ${rep.target.length ? `<div class="hr"></div><b class="small">Target minggu depan</b><ul class="small" style="margin:6px 0 0;padding-left:18px">${rep.target.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    </div>

    <div class="section-title">Estimasi nilai SKD</div>
    ${estCard(an)}

    <div class="section-title">Analisis</div>
    <div class="card"><ul class="small" style="margin:0;padding-left:18px">${an.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      ${an.recs.length ? `<div class="hr"></div><b class="small">Prioritas berikutnya</b><ol class="small" style="margin:6px 0 0;padding-left:18px">${an.recs.slice(0, 3).map(r => `<li><b>${esc(r.materi)}</b> (${r.subtes}) — ${esc(r.reason)}</li>`).join('')}</ol>` : ''}
    </div>

    <div class="section-title">Peta penguasaan</div>
    <div class="card small muted" style="margin-bottom:10px">Level: Belum mulai → Dipelajari → Berlatih (≥ 10 soal) → Menguasai (≥ 20 soal dan di atas target ${Math.round(TARGET.TWK * 100)}% / TKP ${TARGET.TKP}) → Mahir (≥ 40 soal, unggul di soal sulit, cepat, dan kuis modul lanjutan ≥ 80%).</div>
    ${SUBTES.map(s => `<div class="section-title" style="margin-top:12px">${s}</div><div class="card">${an.materi.filter(m => m.subtes === s).sort((a, b) => b.level - a.level || pctOf(b) - pctOf(a)).map(m => `
      <div class="pg-row"><div class="grow"><div class="row between"><span class="small" style="font-weight:650">${esc(m.materi)}</span>${lvlChip(m.level)}</div>
        <div class="bar ${barCls(pctOf(m))}" style="margin:6px 0 3px"><i style="width:${pctOf(m)}%"></i></div>
        <div class="tiny muted">${m.n} jawaban${m.n ? ` · asli ${s === 'TKP' ? (m.skor / m.n).toFixed(2) : Math.round(m.mastery) + '%'}` : ''} · tingkat ${m.adaptLevel}${m.avgTime ? ` · ${Math.round(m.avgTime)} dtk${m.slow ? ' (lambat)' : ''}` : ''}${m.trend != null ? ` · tren ${m.trend >= 0 ? '+' : ''}${Math.round(m.trend)}` : ''}${m.kuis >= 0 ? ` · kuis ${m.kuis}%` : ''}</div></div></div>`).join('')}</div>`).join('')}
    <p class="tiny muted" style="margin:6px 4px 0">Panjang batang = penguasaan yang sudah dikoreksi jumlah bukti, jadi bisa lebih rendah dari akurasi asli bila soalnya masih sedikit.</p>

    <div class="section-title">Soal per hari (14 hari)</div>
    <div class="card">${barChart(dayData, { target: CONFIG.HARIAN.TWK + CONFIG.HARIAN.TIU + CONFIG.HARIAN.TKP })}</div>

    <div class="section-title">Riwayat try out penuh</div>
    <div class="card">${lineChart(tos, { target: CONFIG.PG.TWK + CONFIG.PG.TIU + CONFIG.PG.TKP })}<p class="tiny muted" style="margin:4px 0 0">Titik hijau = memenuhi ketiga ambang batas. Garis putus-putus = 311.</p></div>

    <div class="section-title">Riwayat sesi</div>
    ${sessions.length ? sessions.map(a => `<button class="item" data-att="${esc(a.id)}"><div class="ico">${{ tryout: 'TO', mini: 'MT', harian: 'A', kuis: 'K', diagnostik: 'D', ulang: 'U' }[a.mode] || 'L'}</div>
      <div class="grow"><div class="t">${esc(a.judul || a.mode)}</div><div class="d">${fmtDate(a.finished_at, true)} · ${a.benar}/${a.jumlah_soal} · skor ${a.total} · ${fmtDur(a.durasi_detik)}</div></div>
      ${a.mode === 'tryout' ? `<span class="chip ${a.lulus ? 'ok' : 'bad'}">${a.lulus ? 'Lulus PG' : 'Belum'}</span>` : ''}${ICON.chev}</button>`).join('') : '<div class="empty">Belum ada sesi</div>'}`;

  root.querySelectorAll('[data-att]').forEach(b => b.onclick = () => {
    const saved = S.history; S.history = history;
    const r = resultFromHistory(b.dataset.att);
    S.history = saved;
    if (!r) { toast('Detail sesi belum tersedia (menunggu sinkron)'); return; }
    renderResult(root, r, self ? '#/progres' : location.hash);
    window.scrollTo(0, 0);
  });
}

// ---------------------------------------------------------------- PROFIL
export function renderProfil(root, onLogout) {
  const me = S.me;
  root.innerHTML = `${topbar('Profil', `@${esc(me.username)} · ${me.role === 'owner' ? 'Admin utama' : me.role === 'coadmin' ? 'Co-admin' : 'Pengguna'}`, '#/')}
    <div class="card">
      <label class="f">Nama</label><input id="nm" class="input" value="${esc(me.full_name || '')}">
      <label class="f">Tanggal target SKD</label><input id="td" type="date" class="input" value="${esc(me.target_date || CONFIG.SKD_START)}">
      <p class="tiny muted">Jadwal SKD CPNS 2026: 2–21 Februari 2027. Ganti sesuai kartu ujianmu; fase program menyesuaikan tanggal ini.</p>
      <p class="tiny muted">Program dimulai: ${me.program_start ? fmtDate(me.program_start) : 'belum (dimulai saat tes diagnostik)'}</p>
      <button class="btn block" id="save" style="margin-top:8px">Simpan</button>
    </div>
    <div class="card">
      <h2>Ganti PIN</h2>
      <input id="pin" class="input pin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN baru">
      <button class="btn ghost block" id="savepin" style="margin-top:10px">Ganti PIN</button>
    </div>
    <div class="card stack">
      <button class="btn line block" id="sync">Perbarui bank soal & modul</button>
      <div class="tiny muted center">${S.bank.questions.length} soal bank + soal TIU otomatis tanpa batas · ${S.bank.modules.length} modul · diperbarui ${relTime(new Date(S.bank.ts || Date.now()).toISOString())}</div>
      ${isDemo() ? '<button class="btn danger block" id="reset">Reset data demo</button>' : ''}
      <button class="btn danger block" id="out">Keluar</button>
    </div>`;
  root.querySelector('#save').onclick = async () => {
    const patch = { full_name: root.querySelector('#nm').value.trim(), target_date: root.querySelector('#td').value || null };
    try { await S.backend.updateMe(me.id, patch); Object.assign(me, patch); toast('Tersimpan'); } catch (e) { toast(e.message); }
  };
  root.querySelector('#savepin').onclick = async () => {
    const p = root.querySelector('#pin').value.trim();
    if (!validPin(p)) { toast('PIN harus 6 digit angka'); return; }
    try { await S.backend.changeMyPin(p); toast('PIN diganti'); root.querySelector('#pin').value = ''; } catch (e) { toast(e.message); }
  };
  root.querySelector('#sync').onclick = async () => {
    try { await reloadBank(true); await reloadHistory(); toast('Bank soal diperbarui'); renderProfil(root, onLogout); } catch (e) { toast(e.message); }
  };
  const rs = root.querySelector('#reset');
  if (rs) rs.onclick = async () => { if (await confirmBox('Reset demo?', 'Semua data demo di perangkat ini dihapus.', 'Reset', true)) { localStorage.clear(); location.reload(); } };
  root.querySelector('#out').onclick = async () => { await S.backend.logout(); onLogout(); };
}

export { isAdmin, mastery };
