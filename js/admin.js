// Panel admin: progres semua pengguna, kelola akun, bank soal
import { S, isOwner, reloadBank } from './state.js';
import { esc, toast, modal, topbar, relTime, confirmBox, ICON, pct } from './ui.js';
import { renderProgres } from './views.js';
import { validUsername, validPin } from './backend.js';
import { SUBTES } from './analysis.js';
import { reviewCard } from './quiz.js';
import { genFromId } from './gen.js';

const ROLE = { owner: ['Admin utama', ''], coadmin: ['Co-admin', 'warn'], user: ['User', 'gray'] };
let overview = [];
let tab = 'users';
let laporBaru = 0;

function tabs() {
  return `<div class="seg" id="atab"><button data-t="users" class="${tab === 'users' ? 'on' : ''}">Pengguna</button><button data-t="soal" class="${tab === 'soal' ? 'on' : ''}">Bank soal</button><button data-t="lapor" class="${tab === 'lapor' ? 'on' : ''}">Laporan${laporBaru ? ` (${laporBaru})` : ''}</button></div>`;
}
function bindTabs(root) {
  root.querySelectorAll('#atab button').forEach(b => b.onclick = () => { tab = b.dataset.t; renderAdmin(root); });
}

export async function renderAdmin(root) {
  root.innerHTML = `${topbar('Admin', S.me.role === 'owner' ? 'Admin utama' : 'Co-admin')}${tabs()}<div id="ac" style="margin-top:12px"><div class="empty">Memuat…</div></div>`;
  bindTabs(root);
  const box = root.querySelector('#ac');
  if (tab === 'soal') return renderSoal(box);
  if (tab === 'lapor') return renderLaporan(box, root);
  S.backend.listReports().then(r => { const n = r.filter(x => x.status === 'baru').length; if (n !== laporBaru) { laporBaru = n; const t = root.querySelector('#atab [data-t=lapor]'); if (t) t.textContent = `Laporan${n ? ` (${n})` : ''}`; } }).catch(() => {});
  try { overview = await S.backend.adminOverview(); } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const pending = overview.filter(u => !u.approved);
  const act = overview.filter(u => u.approved);
  const aktif7 = act.filter(u => u.hari_aktif_7 > 0).length;
  box.innerHTML = `
    <div class="grid3">
      <div class="stat"><div class="v">${act.length}</div><div class="l">akun aktif</div></div>
      <div class="stat"><div class="v">${aktif7}</div><div class="l">aktif 7 hari</div></div>
      <div class="stat"><div class="v">${act.reduce((t, u) => t + Number(u.soal_dikerjakan || 0), 0)}</div><div class="l">total jawaban</div></div>
    </div>
    <button class="btn block" id="add" style="margin-top:12px">+ Tambah pengguna</button>
    ${pending.length ? `<div class="section-title">Menunggu aktivasi</div>${pending.map(u => `<div class="item" style="cursor:default"><div class="ico">?</div><div class="grow"><div class="t">${esc(u.full_name || u.username)}</div><div class="d">@${esc(u.username)} · daftar ${relTime(u.created_at)}</div></div>
      <button class="btn sm" data-ok="${u.id}">Aktifkan</button></div>`).join('')}` : ''}
    <div class="section-title">Progres pengguna</div>
    ${act.map(u => {
      const [rl, rc] = ROLE[u.role];
      return `<a class="item" href="#/admin/user/${u.id}"><div class="ico">${esc((u.full_name || u.username).slice(0, 2).toUpperCase())}</div>
      <div class="grow"><div class="t">${esc(u.full_name || u.username)} <span class="chip ${rc}">${rl}</span></div>
      <div class="d">${u.last_active ? 'Aktif ' + relTime(u.last_active) : 'Belum pernah latihan'} · ${u.hari_aktif_7}/7 hari · ${u.soal_dikerjakan} soal · ${u.modul_tuntas ?? 0} modul tuntas</div>
      <div class="d">TWK ${pct(u.akurasi_twk)} · TIU ${pct(u.akurasi_tiu)} · TKP ${u.rata_tkp ?? '—'} · TO ${u.tryout_terakhir ?? '—'}${u.tryout_terbaik ? ` (terbaik ${u.tryout_terbaik})` : ''}</div></div>${ICON.chev}</a>`;
    }).join('')}`;
  box.querySelector('#add').onclick = () => addUser(() => renderAdmin(root));
  box.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => {
    try { await S.backend.updateProfile(b.dataset.ok, { approved: true }); toast('Akun diaktifkan'); renderAdmin(root); } catch (e) { toast(e.message); }
  });
}

function addUser(done) {
  modal(`<h2>Tambah pengguna</h2>
    <label class="f">Nama lengkap</label><input id="fn" class="input" placeholder="mis. Budi Santoso">
    <label class="f">Username (huruf kecil/angka, 3–20)</label><input id="un" class="input" autocapitalize="none" placeholder="mis. budi">
    <label class="f">PIN awal (6 digit)</label><input id="pn" class="input pin" inputmode="numeric" maxlength="6" placeholder="••••••">
    ${isOwner() ? `<label class="f">Peran</label><div class="seg" id="rl"><button data-r="user" class="on">User</button><button data-r="coadmin">Co-admin</button></div>
      <p class="tiny muted">Co-admin bisa melihat progres semua pengguna dan admin lain, menambah user, dan reset PIN user.</p>` : ''}
    <button class="btn block" id="go" style="margin-top:14px">Buat akun</button>`, (el, close) => {
    let role = 'user';
    el.querySelectorAll('#rl button').forEach(b => b.onclick = () => { role = b.dataset.r; el.querySelectorAll('#rl button').forEach(x => x.classList.toggle('on', x === b)); });
    el.querySelector('#go').onclick = async () => {
      const full_name = el.querySelector('#fn').value.trim();
      const username = el.querySelector('#un').value.trim().toLowerCase();
      const pin = el.querySelector('#pn').value.trim();
      if (!validUsername(username)) return toast('Username 3–20 karakter: huruf kecil, angka, titik, garis bawah');
      if (!validPin(pin)) return toast('PIN harus 6 digit angka');
      const b = el.querySelector('#go'); b.disabled = true; b.textContent = 'Membuat…';
      try {
        await S.backend.createUser({ username, full_name: full_name || username, pin, role });
        close(); toast(`Akun ${username} dibuat. Bagikan username & PIN ke orangnya.`); done();
      } catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Buat akun'; }
    };
  });
}

export async function renderAdminUser(root, id) {
  root.innerHTML = '<div class="empty">Memuat…</div>';
  if (!overview.length) { try { overview = await S.backend.adminOverview(); } catch (e) { root.innerHTML = esc(e.message); return; } }
  const u = overview.find(x => x.id === id);
  if (!u) { root.innerHTML = topbar('Pengguna tidak ditemukan', '', '#/admin'); return; }
  let history;
  try { history = await S.backend.history(id); } catch (e) { root.innerHTML = esc(e.message); return; }
  const me = S.me; const canManage = me.role === 'owner' || (u.role === 'user');
  const extra = `<div class="card tight"><div class="row wrap" style="gap:8px">
      <span class="chip ${ROLE[u.role][1]}">${ROLE[u.role][0]}</span>
      ${canManage && u.id !== me.id ? `<button class="btn line sm" data-a="pin">Reset PIN</button>` : ''}
      ${isOwner() && u.role !== 'owner' ? `<button class="btn line sm" data-a="role">${u.role === 'coadmin' ? 'Jadikan user' : 'Jadikan co-admin'}</button>` : ''}
      ${canManage && u.role !== 'owner' && u.id !== me.id ? `<button class="btn line sm" data-a="off">Nonaktifkan</button>` : ''}
      ${isOwner() && u.id !== me.id ? `<button class="btn danger sm" data-a="del">Hapus</button>` : ''}
    </div></div>`;
  renderProgres(root, { target: u, history, backHref: '#/admin', extra });
  const on = (a, f) => { const b = root.querySelector(`[data-a=${a}]`); if (b) b.onclick = f; };
  on('pin', () => modal(`<h2>Reset PIN @${esc(u.username)}</h2><input id="np" class="input pin" inputmode="numeric" maxlength="6" placeholder="PIN baru"><button class="btn block" id="go" style="margin-top:12px">Simpan PIN</button>`, (el, close) => {
    el.querySelector('#go').onclick = async () => {
      const p = el.querySelector('#np').value.trim(); if (!validPin(p)) return toast('PIN harus 6 digit');
      try { await S.backend.resetPin(u.id, p); close(); toast('PIN diganti'); } catch (e) { toast(e.message); }
    };
  }));
  on('role', async () => {
    const to = u.role === 'coadmin' ? 'user' : 'coadmin';
    if (!await confirmBox('Ubah peran?', `@${u.username} akan menjadi ${to === 'coadmin' ? 'co-admin (bisa melihat progres semua orang)' : 'user biasa'}.`, 'Ubah')) return;
    try { await S.backend.updateProfile(u.id, { role: to }); overview = []; toast('Peran diubah'); renderAdminUser(root, id); } catch (e) { toast(e.message); }
  });
  on('off', async () => {
    if (!await confirmBox('Nonaktifkan akun?', 'Pengguna tidak bisa login sampai diaktifkan lagi. Data progres tetap tersimpan.', 'Nonaktifkan', true)) return;
    try { await S.backend.updateProfile(u.id, { approved: false }); overview = []; toast('Akun dinonaktifkan'); location.hash = '#/admin'; } catch (e) { toast(e.message); }
  });
  on('del', async () => {
    if (!await confirmBox('Hapus akun permanen?', 'Akun dan seluruh riwayat latihannya dihapus dan tidak bisa dikembalikan.', 'Hapus', true)) return;
    try { await S.backend.deleteUser(u.id); overview = []; toast('Akun dihapus'); location.hash = '#/admin'; } catch (e) { toast(e.message); }
  });
}

// ---------------------------------------------------------------- BANK SOAL
const COLS = ['kode', 'subtes', 'kelompok', 'materi', 'tingkat', 'soal', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e', 'kunci', 'skor_a', 'skor_b', 'skor_c', 'skor_d', 'skor_e', 'pembahasan', 'batch', 'aktif'];

async function renderSoal(box) {
  let all;
  try { all = await S.backend.allQuestions(); } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const by = {};
  all.forEach(q => { const k = q.subtes + '|' + q.materi; (by[k] ||= { subtes: q.subtes, materi: q.materi, n: 0, off: 0 }); by[k].n++; if (q.aktif === false) by[k].off++; });
  box.innerHTML = `
    <div class="grid3">${SUBTES.map(s => `<div class="stat"><div class="v">${all.filter(q => q.subtes === s && q.aktif !== false).length}</div><div class="l">soal ${s} aktif</div></div>`).join('')}</div>
    <div class="grid2" style="margin-top:12px">
      <button class="btn" id="imp">Impor CSV</button><button class="btn ghost" id="exp">Ekspor CSV</button>
    </div>
    <button class="btn ghost block" id="upl" style="margin-top:8px">Unggah gambar soal (.svg/.png)</button>
    <input type="file" id="uplf" accept=".svg,.png,.jpg,.jpeg,.webp,image/*" multiple hidden>
    <div id="uplinfo" class="small muted" style="margin-top:6px"></div>
    <button class="btn line block" id="new" style="margin-top:8px">+ Tambah satu soal</button>
    <div class="section-title">Cari & edit</div>
    <input id="q" class="input" placeholder="Cari kata di soal / kode / materi">
    <div id="res" style="margin-top:10px"></div>
    <div class="section-title">Sebaran per materi</div>
    <div class="card"><div class="tbl-wrap"><table class="t"><tr><th>Subtes</th><th>Materi</th><th>Soal</th></tr>
      ${Object.values(by).sort((a, b) => (a.subtes + a.materi).localeCompare(b.subtes + b.materi)).map(m => `<tr><td>${m.subtes}</td><td>${esc(m.materi)}</td><td>${m.n}${m.off ? ` <span class="muted">(${m.off} nonaktif)</span>` : ''}</td></tr>`).join('')}
    </table></div></div>`;
  const res = box.querySelector('#res');
  box.querySelector('#q').oninput = e => {
    const t = e.target.value.trim().toLowerCase();
    if (t.length < 2) { res.innerHTML = ''; return; }
    const hits = all.filter(q => (q.soal + ' ' + (q.kode || '') + ' ' + q.materi).toLowerCase().includes(t)).slice(0, 30);
    res.innerHTML = hits.map(q => `<button class="item" data-id="${q.id}"><div class="ico ${q.subtes}">${q.subtes}</div><div class="grow"><div class="t small">${esc(q.soal.slice(0, 90))}${q.soal.length > 90 ? '…' : ''}</div><div class="d">${esc(q.kode || '#' + q.id)} · ${esc(q.materi)}${q.aktif === false ? ' · nonaktif' : ''}</div></div></button>`).join('') || '<div class="empty small">Tidak ditemukan</div>';
    res.querySelectorAll('[data-id]').forEach(b => b.onclick = () => editQuestion(all.find(q => String(q.id) === b.dataset.id), () => renderSoal(box)));
  };
  box.querySelector('#new').onclick = () => editQuestion(null, () => renderSoal(box));
  const uf = box.querySelector('#uplf'); const ui = box.querySelector('#uplinfo');
  box.querySelector('#upl').onclick = () => uf.click();
  uf.onchange = async () => {
    const files = [...uf.files]; if (!files.length) return;
    ui.textContent = `Mengunggah 0/${files.length}…`;
    try {
      const r = await S.backend.uploadImages(files, (d, t) => { ui.textContent = `Mengunggah ${d}/${t}…`; });
      ui.innerHTML = `<b>${r.n} gambar terunggah.</b>${r.failed.length ? `<br><span style="color:var(--bad)">${r.failed.length} gagal:</span><br>${r.failed.slice(0, 5).map(esc).join('<br>')}` : ''}`;
    } catch (e) { ui.textContent = e.message; }
    uf.value = '';
  };
  box.querySelector('#exp').onclick = () => download(`bank_soal_${new Date().toISOString().slice(0, 10)}.csv`, toCSV(all));
  box.querySelector('#imp').onclick = () => importCSV(() => renderSoal(box));
}

function editQuestion(q, done) {
  const isNew = !q;
  q = q ? { ...q } : { subtes: 'TWK', materi: '', tingkat: 2, soal: '', opsi_a: '', opsi_b: '', opsi_c: '', opsi_d: '', opsi_e: '', kunci: 'A', skor_a: 0, skor_b: 0, skor_c: 0, skor_d: 0, skor_e: 0, pembahasan: '', aktif: true };
  const f = (k, label, type = 'input') => type === 'ta'
    ? `<label class="f">${label}</label><textarea class="input" data-k="${k}">${esc(q[k] ?? '')}</textarea>`
    : `<label class="f">${label}</label><input class="input" data-k="${k}" value="${esc(q[k] ?? '')}">`;
  modal(`<h2>${isNew ? 'Tambah soal' : 'Edit soal ' + esc(q.kode || '#' + q.id)}</h2>
    <div class="grid2"><div><label class="f">Subtes</label><select class="input" data-k="subtes">${SUBTES.map(s => `<option ${q.subtes === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div><label class="f">Kunci (TWK/TIU)</label><select class="input" data-k="kunci">${'ABCDE'.split('').map(k => `<option ${q.kunci === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div></div>
    ${f('materi', 'Materi (harus sama persis dengan nama materi yang ada)')}
    ${f('soal', 'Soal (mendukung **tebal**, tabel |a|b|, dan > kutipan)', 'ta')}
    ${'abcde'.split('').map(k => `<div class="row"><div class="grow">${f('opsi_' + k, 'Opsi ' + k.toUpperCase())}</div><div style="width:70px">${f('skor_' + k, 'Skor')}</div></div>`).join('')}
    <p class="tiny muted">TWK/TIU: kolom skor diisi otomatis dari kunci. TKP: isi skor 1–5 untuk setiap opsi.</p>
    ${f('pembahasan', 'Pembahasan / cara cepat', 'ta')}
    <label class="check"><input type="checkbox" data-k="aktif" ${q.aktif !== false ? 'checked' : ''}> Aktif (muncul di latihan)</label>
    <button class="btn block" id="go">Simpan</button>`, (el, close) => {
    el.querySelector('#go').onclick = async () => {
      el.querySelectorAll('[data-k]').forEach(i => { q[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value; });
      const row = normalizeRow(q);
      const err = validateRow(row);
      if (err) return toast(err);
      try { await S.backend.saveQuestion(row); close(); toast('Soal tersimpan'); await reloadBank(true); done(); } catch (e) { toast(e.message); }
    };
  });
}

function normalizeRow(r) {
  const o = {};
  for (const c of COLS) if (r[c] !== undefined && r[c] !== '') o[c] = typeof r[c] === 'string' ? r[c].trim() : r[c];
  if (r.id) o.id = r.id;
  o.subtes = String(o.subtes || '').toUpperCase();
  o.kunci = o.kunci ? String(o.kunci).toUpperCase() : null;
  o.tingkat = Number(o.tingkat || 2);
  o.aktif = !(o.aktif === false || /^(false|0|tidak)$/i.test(String(o.aktif ?? 'true')));
  for (const k of 'abcde') o['skor_' + k] = Number(o['skor_' + k] || 0);
  if (o.subtes !== 'TKP' && o.kunci) for (const k of 'abcde') o['skor_' + k] = k.toUpperCase() === o.kunci ? 5 : 0;
  if (o.subtes === 'TKP') {
    let best = 'a'; for (const k of 'abcde') if (o['skor_' + k] > o['skor_' + best]) best = k;
    o.kunci = best.toUpperCase();
  }
  if (!o.kode) o.kode = `${o.subtes}-M-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  return o;
}
function validateRow(o) {
  if (!SUBTES.includes(o.subtes)) return 'Subtes harus TWK, TIU, atau TKP';
  if (!o.materi) return 'Materi wajib diisi';
  if (!o.soal) return 'Teks soal wajib diisi';
  for (const k of 'abcde') if (!o['opsi_' + k]) return `Opsi ${k.toUpperCase()} kosong`;
  if (o.subtes !== 'TKP' && !/^[A-E]$/.test(o.kunci || '')) return 'Kunci harus A–E';
  if (o.subtes === 'TKP') {
    const sk = 'abcde'.split('').map(k => o['skor_' + k]);
    if (sk.some(v => v < 1 || v > 5)) return 'Skor TKP harus 1–5 untuk setiap opsi';
  }
  return null;
}

function importCSV(done) {
  modal(`<h2>Impor soal dari CSV</h2>
    <p class="small muted">Kolom minimal: subtes, materi, soal, opsi_a–opsi_e, kunci (TWK/TIU) atau skor_a–skor_e (TKP). Baris dengan kode yang sama akan diperbarui. Unduh contoh format di <a href="data/template_soal.csv" download>template_soal.csv</a>.</p>
    <input type="file" id="file" accept=".csv,text/csv" class="input">
    <label class="f">…atau tempel isi CSV</label><textarea id="txt" class="input" style="min-height:120px"></textarea>
    <div id="pv" class="small" style="margin:10px 0"></div>
    <button class="btn block" id="chk">Periksa</button>
    <button class="btn ok block" id="go" style="margin-top:8px" disabled>Impor</button>`, (el, close) => {
    let rows = [];
    el.querySelector('#file').onchange = async e => { const f = e.target.files[0]; if (f) el.querySelector('#txt').value = await f.text(); };
    el.querySelector('#chk').onclick = () => {
      const parsed = parseCSV(el.querySelector('#txt').value);
      if (!parsed.length) { el.querySelector('#pv').textContent = 'CSV kosong atau tidak terbaca.'; return; }
      rows = []; const errs = [];
      parsed.forEach((r, i) => { const o = normalizeRow(r); const e = validateRow(o); if (e) errs.push(`Baris ${i + 2}: ${e}`); else rows.push(o); });
      const cnt = SUBTES.map(s => `${s} ${rows.filter(r => r.subtes === s).length}`).join(' · ');
      el.querySelector('#pv').innerHTML = `<b>${rows.length} baris valid</b> (${cnt})${errs.length ? `<br><span style="color:var(--bad)">${errs.length} baris ditolak:</span><br>${errs.slice(0, 8).map(esc).join('<br>')}` : ''}`;
      el.querySelector('#go').disabled = !rows.length;
    };
    el.querySelector('#go').onclick = async () => {
      const b = el.querySelector('#go'); b.disabled = true; b.textContent = 'Mengimpor…';
      try { const n = await S.backend.importQuestions(rows); close(); toast(`${n} soal diimpor`); await reloadBank(true); done(); }
      catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Impor'; }
    };
  });
}

// CSV parser (mendukung tanda kutip, koma/baris baru di dalam kutip, pemisah , atau ;)
export function parseCSV(text) {
  text = String(text || '').replace(/^﻿/, '');
  if (!text.trim()) return [];
  const firstLine = text.split('\n')[0];
  const sep = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

function toCSV(list) {
  const e = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [COLS.join(','), ...list.map(q => COLS.map(c => e(q[c])).join(','))].join('\n');
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------------------------------------------------------------- LAPORAN SOAL
const ST = { baru: ['Baru', 'bad'], ditinjau: ['Ditinjau', 'warn'], diperbaiki: ['Diperbaiki', 'ok'], ditolak: ['Ditolak', 'gray'] };
let laporFilter = 'baru';
async function renderLaporan(box, root) {
  let all;
  try { all = await S.backend.listReports(); } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message)}. Sudah menjalankan 13_laporan_soal.sql?</div>`; return; }
  laporBaru = all.filter(r => r.status === 'baru').length;
  const list = all.filter(r => laporFilter === 'semua' || r.status === laporFilter);
  box.innerHTML = `
    <div class="seg" id="lf">${['baru', 'ditinjau', 'diperbaiki', 'ditolak', 'semua'].map(f => `<button data-f="${f}" class="${f === laporFilter ? 'on' : ''}">${f === 'semua' ? 'Semua' : ST[f][0]} (${f === 'semua' ? all.length : all.filter(r => r.status === f).length})</button>`).join('')}</div>
    <p class="small muted" style="margin:10px 4px">Soal bank bisa langsung dinonaktifkan dari sini. Soal otomatis (kode berawalan g-) tidak bisa dinonaktifkan satu per satu: salin laporannya dan kirim ke Claude untuk perbaikan pembuat soalnya.</p>
    ${list.some(r => r.status === 'baru' || r.status === 'ditinjau') ? '<button class="btn ghost block" id="copyall">Salin semua laporan terbuka (untuk dikirim ke Claude)</button>' : ''}
    <div style="margin-top:10px">${list.map(r => `<div class="card tight">
      <div class="row between"><b class="small">${esc(r.kode || '-')}</b><span class="chip ${ST[r.status][1]}">${ST[r.status][0]}</span></div>
      <div class="small" style="margin-top:4px"><b>${esc(r.alasan)}</b>${r.catatan ? ` — ${esc(r.catatan)}` : ''}</div>
      <div class="tiny muted">${esc(r.subtes || '')} · ${esc(r.materi || '')} · oleh @${esc(r.pelapor)} · ${relTime(r.created_at)}${r.jawaban ? ` · jawaban pelapor ${esc(r.jawaban)}, kunci ${esc(r.kunci || '?')}` : ''}</div>
      ${r.catatan_admin ? `<div class="tiny" style="margin-top:4px">Catatan admin: ${esc(r.catatan_admin)}</div>` : ''}
      <div class="row wrap" style="gap:6px;margin-top:8px">
        <button class="btn line sm" data-lihat="${r.id}">Lihat soal</button>
        ${r.question_id ? `<button class="btn line sm" data-off="${r.id}">Nonaktifkan soal</button>` : ''}
        <button class="btn line sm" data-st="${r.id}">Ubah status</button>
      </div></div>`).join('') || '<div class="empty">Tidak ada laporan</div>'}</div>`;
  box.querySelectorAll('#lf button').forEach(b => b.onclick = () => { laporFilter = b.dataset.f; renderLaporan(box, root); });
  const byId = id => all.find(r => String(r.id) === String(id));
  const findQ = async r => r.gen || String(r.kode).startsWith('g-') ? genFromId(r.kode) : await S.backend.questionById(r.question_id);
  box.querySelectorAll('[data-lihat]').forEach(b => b.onclick = async () => {
    const r = byId(b.dataset.lihat); const q = await findQ(r).catch(() => null);
    if (!q) { toast('Soal tidak ditemukan (mungkin sudah dihapus)'); return; }
    modal(`<h2>${esc(r.kode)}</h2>${reviewCard(q, { jawaban: r.jawaban, benar: r.jawaban === q.kunci, skor: 0, waktu: 0 }, '')}
      <p class="tiny muted">Kunci saat dilaporkan: ${esc(r.kunci || '?')}${q.kunci !== r.kunci ? ` · kunci sekarang: ${esc(q.kunci)} (sudah berubah)` : ''}</p>`, () => {});
  });
  box.querySelectorAll('[data-off]').forEach(b => b.onclick = async () => {
    const r = byId(b.dataset.off);
    if (!await confirmBox('Nonaktifkan soal?', `Soal ${r.kode} tidak akan muncul lagi di latihan dan try out. Bisa diaktifkan kembali dari tab Bank soal.`, 'Nonaktifkan', true)) return;
    try {
      await S.backend.setQuestionActive(r.question_id, false);
      await S.backend.updateReport(r.id, { status: 'diperbaiki', catatan_admin: 'Soal dinonaktifkan', resolved_at: new Date().toISOString(), resolved_by: S.me.id });
      await reloadBank(true); toast('Soal dinonaktifkan'); renderLaporan(box, root);
    } catch (e) { toast(e.message); }
  });
  box.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
    const r = byId(b.dataset.st);
    modal(`<h2>Status laporan</h2><div class="seg" id="ss">${Object.keys(ST).map(k => `<button data-s="${k}" class="${r.status === k ? 'on' : ''}">${ST[k][0]}</button>`).join('')}</div>
      <label class="f">Catatan admin</label><textarea class="input" id="ca" rows="2">${esc(r.catatan_admin || '')}</textarea>
      <button class="btn block" id="go" style="margin-top:10px">Simpan</button>`, (el, close) => {
      let st = r.status;
      el.querySelectorAll('#ss button').forEach(x => x.onclick = () => { st = x.dataset.s; el.querySelectorAll('#ss button').forEach(y => y.classList.toggle('on', y === x)); });
      el.querySelector('#go').onclick = async () => {
        const done = st === 'diperbaiki' || st === 'ditolak';
        try { await S.backend.updateReport(r.id, { status: st, catatan_admin: el.querySelector('#ca').value.trim() || null, resolved_at: done ? new Date().toISOString() : null, resolved_by: done ? S.me.id : null }); close(); renderLaporan(box, root); }
        catch (e) { toast(e.message); }
      };
    });
  });
  const ca = box.querySelector('#copyall');
  if (ca) ca.onclick = async () => {
    const open = all.filter(r => r.status === 'baru' || r.status === 'ditinjau');
    const txt = 'Laporan soal Siap CPNS\n\n' + open.map((r, i) => `${i + 1}. ${r.kode} (${r.subtes} · ${r.materi})\n   Alasan: ${r.alasan}${r.catatan ? `\n   Catatan: ${r.catatan}` : ''}\n   Jawaban pelapor: ${r.jawaban || '-'} · kunci: ${r.kunci || '-'}\n   Soal: ${r.soal_ringkas || '-'}`).join('\n\n');
    try { await navigator.clipboard.writeText(txt); toast(`${open.length} laporan disalin`); }
    catch { modal(`<h2>Salin teks ini</h2><textarea class="input" rows="12">${esc(txt)}</textarea>`, () => {}); }
  };
}
