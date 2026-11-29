// Halaman-halaman utama untuk pengguna
import { CONFIG } from './config.js';
import { S, isAdmin, reloadBank, reloadHistory, modulesFor } from './state.js';
import { esc, md, toast, modal, topbar, fmtDate, fmtDur, relTime, dayKey, pct, barChart, lineChart, ICON, confirmBox } from './ui.js';
import { SUBTES, SUBTES_NAMA, analyze, spreadPick, pickQuestions, mastery } from './analysis.js';
import { startSession, activeSession, discardSession, resultFromHistory, renderResult } from './quiz.js';
import { isDemo, validPin, getPending } from './backend.js';

const STATUS = {
  kuat: ['ok', 'Kuat'], hampir: ['warn', 'Hampir'], lemah: ['bad', 'Perlu didalami'], sedikit: ['gray', 'Data sedikit'], belum: ['gray', 'Belum dicoba'],
};
const barCls = m => m == null ? '' : m >= 65 ? 'ok' : m >= 50 ? 'warn' : 'bad';

function daysTo(dateStr) {
  const t = new Date((dateStr || CONFIG.SKD_START) + 'T00:00:00+07:00').getTime();
  return Math.ceil((t - Date.now()) / 864e5);
}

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

// ---------------------------------------------------------------- HOME
export function renderHome(root) {
  const an = S.an; const me = S.me; const sess = activeSession();
  const d = daysTo(me.target_date);
  const target = CONFIG.HARIAN.TWK + CONFIG.HARIAN.TIU + CONFIG.HARIAN.TKP;
  const pend = getPending().length;
  const hello = new Date().getHours() < 11 ? 'Selamat pagi' : new Date().getHours() < 15 ? 'Selamat siang' : new Date().getHours() < 19 ? 'Selamat sore' : 'Selamat malam';

  root.innerHTML = `
    ${isDemo() ? '<div class="banner">Mode demo — hubungkan Supabase di js/config.js agar data tersimpan online.</div>' : ''}
    ${topbar(`${hello}, ${(me.full_name || me.username).split(' ')[0]}`, d > 0 ? `${d} hari menuju SKD` : 'SKD sedang/sudah berlangsung', null, `<a class="back" href="#/profil" aria-label="Profil">${ICON.user}</a>`)}
    ${pend ? `<div class="banner">${pend} sesi belum tersinkron. Akan dikirim otomatis saat online.</div>` : ''}
    ${sess ? `<div class="card" style="border:2px solid var(--accent)"><div class="row"><div class="grow"><b>Sesi belum selesai</b><div class="small muted">${esc(sess.judul)} · ${Object.values(sess.ans).filter(a => a.j).length}/${sess.qids.length} terjawab</div></div>
      <a class="btn sm" href="#/sesi">Lanjutkan</a></div><button class="btn line sm block" style="margin-top:8px" data-act="drop">Buang sesi ini</button></div>` : ''}
    <div class="card hero">
      <div class="grid3">
        <div class="stat"><div class="v">${an.streak}</div><div class="l">hari beruntun</div></div>
        <div class="stat"><div class="v">${an.todayCount}</div><div class="l">soal hari ini</div></div>
        <div class="stat"><div class="v">${an.estTotal ?? '—'}</div><div class="l">estimasi SKD</div></div>
      </div>
      <div class="bar warn" style="margin:14px 0 6px;background:rgba(255,255,255,.2)"><i style="width:${Math.min(100, an.todayCount / target * 100)}%"></i></div>
      <div class="small muted">${an.todayCount >= target ? 'Target harian tercapai. Mantap!' : `Target harian ${target} soal`}</div>
      <button class="btn accent block" style="margin-top:12px" data-act="harian">Mulai Latihan Harian (${target} soal)</button>
    </div>

    <div class="section-title">Estimasi nilai SKD</div>
    <div class="card">${SUBTES.map(s => {
      const v = an.est[s]; const pg = CONFIG.PG[s]; const max = CONFIG.TRYOUT[s] * 5;
      return `<div class="pg-row"><span class="chip ${s}">${s}</span><div class="grow"><div class="bar ${v == null ? '' : v >= pg ? 'ok' : 'bad'}"><i style="width:${v == null ? 0 : v / max * 100}%"></i></div>
        <div class="tiny muted">ambang batas ${pg}</div></div><b>${v ?? '—'}</b></div>`;
    }).join('')}
    <p class="tiny muted" style="margin:8px 0 0">Dihitung dari akurasi semua latihanmu, dengan komposisi soal SKD 30/35/45.</p></div>

    <div class="section-title">Perlu didalami</div>
    ${an.recs.length ? an.recs.slice(0, 3).map(recCard).join('') : '<div class="card small muted">Semua materi sudah di atas target. Pertahankan dengan try out mingguan.</div>'}

    <div class="section-title">Menu cepat</div>
    <div class="grid2">
      <a class="btn ghost" href="#/latihan">Latihan materi</a>
      <a class="btn ghost" href="#/belajar">Modul belajar</a>
      <button class="btn ghost" data-act="mini">Mini try out</button>
      <button class="btn ghost" data-act="tryout">Try out penuh</button>
    </div>`;
  bindRecs(root);
  root.querySelector('[data-act=harian]').onclick = startHarian;
  root.querySelector('[data-act=mini]').onclick = () => startTryout(true);
  root.querySelector('[data-act=tryout]').onclick = () => startTryout(false);
  const drop = root.querySelector('[data-act=drop]');
  if (drop) drop.onclick = async () => { if (await confirmBox('Buang sesi?', 'Jawaban di sesi ini tidak disimpan.', 'Buang', true)) { discardSession(); renderHome(root); } };
}

function recCard(m) {
  const mod = modulesFor(m.subtes, m.materi)[0];
  return `<div class="card tight"><div class="row"><span class="chip ${m.subtes}">${m.subtes}</span><b class="grow">${esc(m.materi)}</b></div>
    <div class="small muted" style="margin:6px 0 10px">${esc(m.reason)}</div>
    <div class="grid2">${mod ? `<a class="btn line sm" href="#/modul/${encodeURIComponent(mod.kode)}">Baca modul</a>` : '<span></span>'}
    <button class="btn sm" data-drill="${m.subtes}|${esc(m.materi)}">Latihan 10 soal</button></div></div>`;
}
function bindRecs(root) {
  root.querySelectorAll('[data-drill]').forEach(b => b.onclick = () => {
    const [sub, mat] = b.dataset.drill.split('|'); drill(sub, mat, 10, true);
  });
}

export function drill(subtes, materi, n, instant) {
  const pool = S.bank.questions.filter(q => q.subtes === subtes && (!materi || q.materi === materi));
  startSession({ mode: 'latihan', judul: materi ? `Latihan ${materi}` : `Latihan ${subtes}`, subtes, materi, questions: pickQuestions(pool, n, S.an), instant });
}

export function startHarian() {
  const an = S.an; const qs = [];
  for (const s of SUBTES) {
    const weights = {};
    an.materi.filter(m => m.subtes === s).forEach(m => {
      const gap = m.n < 5 ? 25 : Math.max(0, (s === 'TKP' ? 80 : 65) - m.mastery);
      weights[m.materi] = 1 + gap / 15;
    });
    qs.push(...spreadPick(S.bank.questions, s, CONFIG.HARIAN[s], an, weights));
  }
  startSession({ mode: 'harian', judul: `Latihan Harian ${fmtDate(new Date().toISOString())}`, questions: qs, instant: false });
}

// Hitung komposisi mini try out dari durasi: tempo SKD = 110 soal / 100 menit, proporsi 30:35:45
export function miniPlan(menit) {
  const n = Math.max(5, Math.round(menit * 110 / 100));
  const twk = Math.max(1, Math.round(n * 30 / 110));
  const tiu = Math.max(1, Math.round(n * 35 / 110));
  return { n, TWK: twk, TIU: tiu, TKP: n - twk - tiu, MENIT: menit };
}

export async function startTryout(mini) {
  if (mini) return chooseMini();
  const C = CONFIG.TRYOUT;
  const n = C.TWK + C.TIU + C.TKP;
  const ok = await confirmBox('Mulai try out SKD?',
    `${n} soal (TWK ${C.TWK}, TIU ${C.TIU}, TKP ${C.TKP}) dalam ${C.MENIT} menit. Pembahasan muncul setelah selesai. Sesi tersimpan otomatis jika aplikasi tertutup.`, 'Mulai');
  if (!ok) return;
  const qs = SUBTES.flatMap(s => spreadPick(S.bank.questions, s, C[s], S.an));
  startSession({ mode: 'tryout', judul: 'Try Out SKD', questions: qs, limitSec: C.MENIT * 60, instant: false });
}

function chooseMini() {
  const OPSI = CONFIG.MINI_MENIT || [10, 15, 20, 30, 45, 60];
  let menit = CONFIG.MINI_DEFAULT || 20;
  const plan = () => miniPlan(menit);
  const info = () => { const p = plan(); return `<b>${p.n} soal</b> dalam <b>${p.MENIT} menit</b><br><span class="small muted">TWK ${p.TWK} · TIU ${p.TIU} · TKP ${p.TKP} · tempo sama dengan SKD asli (± 55 detik/soal)</span>`; };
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
    el.querySelector('#go').onclick = () => {
      const p = plan();
      const qs = SUBTES.flatMap(s => spreadPick(S.bank.questions, s, p[s], S.an));
      close();
      startSession({ mode: 'mini', judul: `Mini Try Out ${p.MENIT} menit`, questions: qs, limitSec: p.MENIT * 60, instant: false });
    };
  });
}

// ---------------------------------------------------------------- LATIHAN
let latSub = 'TWK';
export function renderLatihan(root) {
  const an = S.an;
  const wrongN = an.wrongIds.length;
  const mats = an.materi.filter(m => m.subtes === latSub);
  root.innerHTML = `${topbar('Latihan', 'Pilih mode latihan')}
    <button class="item" data-act="harian"><div class="ico" style="background:#FDF1DE;color:#B45309">15</div><div class="grow"><div class="t">Latihan Harian</div><div class="d">Campuran 15 soal, fokus ke materi lemahmu · ±12 menit</div></div>${ICON.chev}</button>
    <button class="item" data-act="mini"><div class="ico">⏱</div><div class="grow"><div class="t">Mini Try Out</div><div class="d">Pilih waktu 5–100 menit, jumlah soal menyesuaikan · format CAT</div></div>${ICON.chev}</button>
    <button class="item" data-act="tryout"><div class="ico" style="background:var(--primary);color:#fff">110</div><div class="grow"><div class="t">Try Out SKD Penuh</div><div class="d">110 soal · 100 menit · dinilai dengan ambang batas 65/80/166</div></div>${ICON.chev}</button>
    <button class="item" data-act="ulang" ${wrongN ? '' : 'disabled style="opacity:.55"'}><div class="ico" style="background:var(--bad-soft);color:var(--bad)">${wrongN}</div><div class="grow"><div class="t">Ulang Soal Salah</div><div class="d">${wrongN ? 'Soal yang jawaban terakhirmu masih salah' : 'Belum ada soal salah'}</div></div>${ICON.chev}</button>

    <div class="section-title">Latihan per materi</div>
    <div class="seg" id="seg">${SUBTES.map(s => `<button data-s="${s}" class="${s === latSub ? 'on' : ''}">${s}</button>`).join('')}</div>
    <p class="small muted" style="margin:8px 4px">${SUBTES_NAMA[latSub]}</p>
    <button class="item" data-mat=""><div class="ico ${latSub}">ALL</div><div class="grow"><div class="t">Semua materi ${latSub}</div><div class="d">${S.bank.questions.filter(q => q.subtes === latSub).length} soal tersedia</div></div>${ICON.chev}</button>
    ${mats.map(m => {
      const [c, l] = STATUS[m.status];
      return `<button class="item" data-mat="${esc(m.materi)}"><div class="ico ${m.subtes}">${m.mastery == null ? '—' : Math.round(m.mastery)}</div>
        <div class="grow"><div class="t">${esc(m.materi)}</div><div class="d">${m.total} soal · ${m.seen} sudah dikerjakan</div>
        <div class="bar ${barCls(m.mastery)}" style="margin-top:6px"><i style="width:${m.mastery ?? 0}%"></i></div></div><span class="chip ${c}">${l}</span></button>`;
    }).join('')}`;
  root.querySelectorAll('#seg button').forEach(b => b.onclick = () => { latSub = b.dataset.s; renderLatihan(root); });
  root.querySelector('[data-act=harian]').onclick = startHarian;
  root.querySelector('[data-act=mini]').onclick = () => startTryout(true);
  root.querySelector('[data-act=tryout]').onclick = () => startTryout(false);
  const ul = root.querySelector('[data-act=ulang]');
  if (wrongN) ul.onclick = () => {
    const qs = an.wrongIds.map(id => an.qmap.get(id)).filter(Boolean).sort(() => Math.random() - .5).slice(0, 20);
    startSession({ mode: 'ulang', judul: 'Ulang Soal Salah', questions: qs, instant: true });
  };
  root.querySelectorAll('[data-mat]').forEach(b => b.onclick = () => chooseDrill(latSub, b.dataset.mat || null));
}

function chooseDrill(subtes, materi) {
  let n = 10; let instant = true;
  modal(`<h2>${esc(materi || 'Semua materi ' + subtes)}</h2>
    <label class="f">Jumlah soal</label>
    <div class="seg" id="n">${[5, 10, 20, 35].map(x => `<button data-n="${x}" class="${x === n ? 'on' : ''}">${x}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="ins" checked> Tampilkan pembahasan langsung setelah tiap soal</label>
    <p class="small muted">Matikan opsi ini untuk simulasi ujian: pembahasan baru muncul setelah selesai.</p>
    <button class="btn block" id="go" style="margin-top:8px">Mulai</button>`, (el, close) => {
    el.querySelectorAll('#n button').forEach(b => b.onclick = () => { n = Number(b.dataset.n); el.querySelectorAll('#n button').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('#ins').onchange = e => { instant = e.target.checked; };
    el.querySelector('#go').onclick = () => { close(); drill(subtes, materi, n, instant); };
  });
}

// ---------------------------------------------------------------- BELAJAR
let belSub = 'UMUM';
export function renderBelajar(root) {
  const subs = ['UMUM', ...SUBTES];
  const mods = S.bank.modules.filter(m => m.subtes === belSub).sort((a, b) => a.urutan - b.urutan);
  root.innerHTML = `${topbar('Modul Belajar', 'Ringkasan materi sesuai kisi-kisi Kepmen PANRB 674/2026')}
    <div class="seg" id="seg">${subs.map(s => `<button data-s="${s}" class="${s === belSub ? 'on' : ''}">${s === 'UMUM' ? 'Strategi' : s}</button>`).join('')}</div>
    <div style="margin-top:12px">${mods.map(m => {
      const st = S.an.materi.find(x => x.subtes === m.subtes && x.materi === m.materi);
      return `<a class="item" href="#/modul/${encodeURIComponent(m.kode)}"><div class="ico ${m.subtes}">${m.urutan}</div>
        <div class="grow"><div class="t">${esc(m.judul)}</div><div class="d">${esc(m.ringkas || '')}</div></div>
        ${st && st.mastery != null ? `<span class="chip ${STATUS[st.status][0]}">${Math.round(st.mastery)}%</span>` : ''}${ICON.chev}</a>`;
    }).join('') || '<div class="empty">Belum ada modul</div>'}</div>`;
  root.querySelectorAll('#seg button').forEach(b => b.onclick = () => { belSub = b.dataset.s; renderBelajar(root); });
}

export function renderModul(root, kode) {
  const all = S.bank.modules.slice().sort((a, b) => (a.subtes + a.urutan).localeCompare(b.subtes + b.urutan));
  const m = S.bank.modules.find(x => x.kode === kode);
  if (!m) { root.innerHTML = topbar('Modul tidak ditemukan', '', '#/belajar'); return; }
  belSub = m.subtes;
  const sib = S.bank.modules.filter(x => x.subtes === m.subtes).sort((a, b) => a.urutan - b.urutan);
  const i = sib.indexOf(m);
  const count = S.bank.questions.filter(q => q.subtes === m.subtes && q.materi === m.materi).length;
  root.innerHTML = `${topbar(m.judul, `${m.subtes === 'UMUM' ? 'Strategi' : m.subtes} · ${esc(m.materi)}`, '#/belajar')}
    <div class="card md">${md(m.konten)}</div>
    ${m.subtes !== 'UMUM' && count ? `<button class="btn block" data-act="drill">Latihan ${Math.min(10, count)} soal ${esc(m.materi)}</button>` : ''}
    <div class="grid2" style="margin-top:10px">
      ${i > 0 ? `<a class="btn line sm" href="#/modul/${encodeURIComponent(sib[i - 1].kode)}">‹ ${esc(sib[i - 1].materi)}</a>` : '<span></span>'}
      ${i < sib.length - 1 ? `<a class="btn line sm" href="#/modul/${encodeURIComponent(sib[i + 1].kode)}">${esc(sib[i + 1].materi)} ›</a>` : '<span></span>'}
    </div>`;
  const d = root.querySelector('[data-act=drill]');
  if (d) d.onclick = () => drill(m.subtes, m.materi, 10, true);
  window.scrollTo(0, 0);
  void all;
}

// ---------------------------------------------------------------- PROGRES
// Dipakai untuk diri sendiri dan oleh admin (target = profil pengguna lain)
export function renderProgres(root, { target = S.me, history = S.history, backHref = null, extra = '' } = {}) {
  const an = target === S.me ? S.an : analyze(S.bank, history);
  const totalMenit = history.attempts.reduce((t, a) => t + (a.durasi_detik || 0), 0) / 60;
  const self = target.id === S.me.id;
  const dayData = an.days.map(d => ({ label: d.slice(8), value: an.perDay[d].soal, color: d === dayKey() ? '#E8A317' : '#2B4FB8' }));
  const tos = an.tryouts.map(t => ({ value: t.total, ok: t.lulus }));
  const sessions = history.attempts.slice().reverse().slice(0, 30);

  root.innerHTML = `${topbar(self ? 'Progres Belajar' : (target.full_name || target.username), self ? 'Analisis otomatis dari pola latihanmu' : `@${esc(target.username)} · ${target.last_active ? 'aktif ' + relTime(target.last_active) : 'belum pernah latihan'}`, backHref)}
    ${extra}
    <div class="grid2">
      <div class="stat"><div class="v">${an.totalAnswered}</div><div class="l">soal dikerjakan</div></div>
      <div class="stat"><div class="v">${an.streak}</div><div class="l">hari beruntun</div></div>
      <div class="stat"><div class="v">${an.last7}/7</div><div class="l">hari aktif minggu ini</div></div>
      <div class="stat"><div class="v">${Math.round(totalMenit)}</div><div class="l">menit belajar</div></div>
    </div>

    <div class="section-title">Analisis</div>
    <div class="card"><ul class="md small" style="margin:0;padding-left:18px">${an.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      ${an.recs.length ? `<div class="hr"></div><b class="small">Prioritas berikutnya</b><ol class="small" style="margin:6px 0 0;padding-left:18px">${an.recs.slice(0, 3).map(r => `<li><b>${esc(r.materi)}</b> (${r.subtes}) — ${esc(r.reason)}</li>`).join('')}</ol>` : ''}
    </div>

    <div class="section-title">Soal per hari (14 hari)</div>
    <div class="card">${barChart(dayData, { target: CONFIG.HARIAN.TWK + CONFIG.HARIAN.TIU + CONFIG.HARIAN.TKP })}<p class="tiny muted" style="margin:4px 0 0">Garis putus-putus = target harian.</p></div>

    <div class="section-title">Riwayat try out penuh</div>
    <div class="card">${lineChart(tos, { target: CONFIG.PG.TWK + CONFIG.PG.TIU + CONFIG.PG.TKP })}<p class="tiny muted" style="margin:4px 0 0">Titik hijau = memenuhi ketiga ambang batas. Garis putus-putus = 311.</p></div>

    ${SUBTES.map(s => {
      const st = an.sub[s];
      return `<div class="section-title">${s} · ${st.mastery == null ? 'belum ada data' : (s === 'TKP' ? `rata-rata skor ${(st.skor / st.n).toFixed(2)}` : `akurasi ${pct(st.mastery)}`)}${st.avgTime ? ` · ${Math.round(st.avgTime)} dtk/soal` : ''}</div>
      <div class="card">${an.materi.filter(m => m.subtes === s).map(m => {
        const [c, l] = STATUS[m.status];
        return `<div class="pg-row"><div class="grow"><div class="row between"><span class="small" style="font-weight:650">${esc(m.materi)}</span><span class="chip ${c}">${l}</span></div>
          <div class="bar ${barCls(m.mastery)}" style="margin:6px 0 3px"><i style="width:${m.mastery ?? 0}%"></i></div>
          <div class="tiny muted">${m.n} jawaban · ${m.seen}/${m.total} soal${m.avgTime ? ` · ${Math.round(m.avgTime)} dtk${m.slow ? ' (lambat)' : ''}` : ''}${m.trend != null ? ` · tren ${m.trend >= 0 ? '+' : ''}${Math.round(m.trend)}` : ''}</div></div>
          <b style="min-width:42px;text-align:right">${m.mastery == null ? '—' : Math.round(m.mastery) + '%'}</b></div>`;
      }).join('')}</div>`;
    }).join('')}

    <div class="section-title">Riwayat sesi</div>
    ${sessions.length ? sessions.map(a => `<button class="item" data-att="${esc(a.id)}"><div class="ico">${a.mode === 'tryout' ? 'TO' : a.mode === 'mini' ? 'MT' : a.mode === 'harian' ? 'H' : 'L'}</div>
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
      <p class="tiny muted">Jadwal SKD CPNS 2026: 2–21 Februari 2027. Ganti sesuai jadwal di kartu ujianmu.</p>
      <button class="btn block" id="save" style="margin-top:8px">Simpan</button>
    </div>
    <div class="card">
      <h2>Ganti PIN</h2>
      <input id="pin" class="input pin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN baru">
      <button class="btn ghost block" id="savepin" style="margin-top:10px">Ganti PIN</button>
    </div>
    <div class="card stack">
      <button class="btn line block" id="sync">Perbarui bank soal & modul</button>
      <div class="tiny muted center">${S.bank.questions.length} soal · ${S.bank.modules.length} modul · diperbarui ${relTime(new Date(S.bank.ts || Date.now()).toISOString())}</div>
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
