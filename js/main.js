// Titik masuk aplikasi: inisialisasi, router, tab bar
import { S, isAdmin, reloadBank, reloadHistory, reanalyze } from './state.js';
import { createBackend, flushPending, isDemo } from './backend.js';
import { ICON, esc, toast, modal } from './ui.js';
import { renderLogin, renderHome, renderLatihan, renderBelajar, renderModul, renderProgres, renderProfil } from './views.js';
import { renderSession, renderResult, activeSession } from './quiz.js';
import { renderAdmin, renderAdminUser } from './admin.js';

const root = document.getElementById('app');
const tabbar = document.getElementById('tabbar');

function paintTabbar(active) {
  const tabs = [
    ['#/', 'home', 'Beranda'], ['#/belajar', 'book', 'Belajar'], ['#/latihan', 'pen', 'Latihan'], ['#/progres', 'chart', 'Progres'],
  ];
  if (isAdmin()) tabs.push(['#/admin', 'shield', 'Admin']);
  tabbar.innerHTML = `<div class="in">${tabs.map(([h, ic, l]) => `<a href="${h}" class="${active === h ? 'on' : ''}">${ICON[ic]}<span>${l}</span></a>`).join('')}</div>`;
  tabbar.hidden = false;
  root.classList.remove('no-tabbar');
}

async function route() {
  if (!S.me) return;
  const h = location.hash || '#/';
  const parts = h.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const [p0, p1, p2] = parts;
  // sesi aktif tidak boleh tertimpa tab bar
  if (p0 === 'sesi') { renderSession(root); return; }
  window.scrollTo(0, 0);
  try {
    switch (p0) {
      case '': paintTabbar('#/'); renderHome(root); break;
      case 'latihan': paintTabbar('#/latihan'); renderLatihan(root); break;
      case 'belajar': paintTabbar('#/belajar'); renderBelajar(root); break;
      case 'modul': paintTabbar('#/belajar'); renderModul(root, p1); break;
      case 'progres': paintTabbar('#/progres'); renderProgres(root); break;
      case 'hasil': paintTabbar('#/latihan'); renderResult(root, S.lastResult); break;
      case 'profil': paintTabbar(''); renderProfil(root, onLogout); break;
      case 'admin':
        if (!isAdmin()) { location.hash = '#/'; return; }
        paintTabbar('#/admin');
        if (p1 === 'user' && p2) await renderAdminUser(root, p2); else await renderAdmin(root);
        break;
      default: location.hash = '#/';
    }
  } catch (e) {
    console.error(e);
    root.innerHTML = `<div class="card"><b>Terjadi kesalahan</b><p class="small muted">${esc(e.message)}</p><a class="btn" href="#/">Kembali</a></div>`;
  }
}

async function afterLogin(me) {
  S.me = me;
  root.innerHTML = '<div class="boot"><div class="boot-logo">SC</div><p>Menyiapkan bank soal…</p></div>';
  try {
    await reloadBank();
    try { await flushPending(S.backend); } catch {}
    await reloadHistory();
  } catch (e) {
    toast(e.message);
    reanalyze();
  }
  if (activeSession() && !location.hash.startsWith('#/sesi')) toast('Ada sesi yang belum selesai. Lanjutkan dari Beranda.');
  route();
  // perbarui bank soal di latar belakang (maks. 6 jam sekali)
  setTimeout(() => S.backend.loadBank().then(b => { S.bank = b; reanalyze(); }).catch(() => {}), 4000);
}

function onLogout() {
  S.me = null; S.history = { attempts: [], answers: [] };
  location.hash = '#/';
  renderLogin(root, afterLogin);
}

async function boot() {
  try {
    S.backend = await createBackend();
  } catch (e) {
    root.innerHTML = `<div class="card"><b>Gagal memuat</b><p class="small muted">Periksa koneksi internet lalu muat ulang. (${esc(e.message)})</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  // ketuk gambar soal untuk memperbesar
  document.addEventListener('click', e => {
    const img = e.target.closest && e.target.closest('img.qimg');
    if (!img) return;
    modal(`<img class="zoom" src="${esc(img.currentSrc || img.src)}" alt=""><button class="btn line block" style="margin-top:12px" data-x="c">Tutup</button>`,
      (el, close) => { el.querySelector('[data-x=c]').onclick = close; });
  });
  window.addEventListener('online', async () => {
    const n = await flushPending(S.backend).catch(() => 0);
    if (n) { toast(`${n} sesi tersinkron`); reloadHistory().catch(() => {}); }
  });
  let me = null;
  try { me = await S.backend.currentUser(); } catch {}
  if (me && me.approved) afterLogin(me); else renderLogin(root, afterLogin);

  if ('serviceWorker' in navigator && !isDemo()) navigator.serviceWorker.register('sw.js').catch(() => {});
  if ('serviceWorker' in navigator && isDemo() && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
