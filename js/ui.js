// Utilitas tampilan: escape, markdown mini, toast, modal, format.
import { CONFIG } from './config.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Alamat gambar soal. "img:NAMA.svg" -> Supabase Storage (bucket "soal"), cadangan: data/img/ di GitHub Pages
export function imgUrl(src) {
  const name = String(src || '').replace(/^img:/, '').trim();
  if (/^(https?:|data:)/.test(name)) return name;
  if (!CONFIG.SUPABASE_URL) return 'data/img/' + name;
  return `${CONFIG.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/soal/${encodeURIComponent(name)}`;
}
function imgTag(src, cls, alt = '') {
  const name = String(src || '').replace(/^img:/, '').trim();
  const fb = /^(https?:|data:)/.test(name) ? '' : ` onerror="this.onerror=null;this.src='data/img/${esc(name)}'"`;
  return `<img class="${cls}" src="${esc(imgUrl(name))}" alt="${esc(alt)}" loading="lazy"${fb}>`;
}
export function isImgOpt(t) { return /^img:/.test(String(t || '').trim()); }
// Isi tombol opsi: gambar bila diawali "img:", selain itu teks biasa
export function optInner(t) { return isImgOpt(t) ? imgTag(t, 'optimg') : `<span>${esc(t)}</span>`; }
export function allImgOpts(q) { return 'abcde'.split('').every(k => isImgOpt(q['opsi_' + k])); }

function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => imgTag(src, 'qimg', alt))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

// Markdown mini: heading, paragraf, list (bertingkat 4 spasi), tabel pipa, blockquote, bold/italic/code
export function md(text) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n');
  let out = ''; let i = 0;
  const isTable = l => /^\s*\|.*\|\s*$/.test(l);
  const isList = l => /^(\s*)([-*]|\d+\.)\s+/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      const lvl = Math.min(4, Math.max(2, m[1].length));
      out += `<h${lvl}>${inline(m[2])}</h${lvl}>`; i++; continue;
    }
    if (isTable(l)) {
      const rows = [];
      while (i < lines.length && isTable(lines[i])) { rows.push(lines[i]); i++; }
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      let html = '<div class="tbl-wrap"><table>';
      const hasHead = rows.length > 1 && /^\s*\|?\s*:?-{2,}/.test(rows[1]);
      rows.forEach((r, k) => {
        if (hasHead && k === 1) return;
        const tag = hasHead && k === 0 ? 'th' : 'td';
        html += '<tr>' + cells(r).map(c => `<${tag}>${inline(c)}</${tag}>`).join('') + '</tr>';
      });
      out += html + '</table></div>'; continue;
    }
    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
      out += `<blockquote>${md(buf.join('\n'))}</blockquote>`; continue;
    }
    if (isList(l)) {
      const buf = [];
      while (i < lines.length && (isList(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && buf.length))) { buf.push(lines[i]); i++; }
      out += renderList(buf); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !isTable(lines[i]) && !isList(lines[i]) && !/^(#{1,4})\s/.test(lines[i]) && !/^>/.test(lines[i])) {
      buf.push(lines[i]); i++;
    }
    out += `<p>${buf.map(inline).join('<br>')}</p>`;
  }
  return out;
}

function renderList(lines) {
  const items = []; // {indent, ordered, text}
  for (const l of lines) {
    const m = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (m) items.push({ indent: m[1].length, ordered: /\d/.test(m[2]), text: m[3] });
    else if (items.length) items[items.length - 1].text += ' ' + l.trim();
  }
  let html = ''; const stack = [];
  for (const it of items) {
    while (stack.length && it.indent < stack[stack.length - 1].indent) { html += `</li></${stack.pop().tag}>`; }
    const top = stack[stack.length - 1];
    if (!top || it.indent > top.indent) {
      const tag = it.ordered ? 'ol' : 'ul';
      stack.push({ indent: it.indent, tag }); html += `<${tag}><li>`;
    } else {
      html += '</li><li>';
    }
    html += inline(it.text);
  }
  while (stack.length) html += `</li></${stack.pop().tag}>`;
  return html;
}

let toastTimer;
export function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// Modal lembar bawah. html = isi; onMount(el, close) untuk memasang event.
export function modal(html, onMount) {
  const m = document.getElementById('modal');
  m.innerHTML = `<div class="sheet" role="dialog">${html}</div>`;
  m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  m.onclick = e => { if (e.target === m) close(); };
  if (onMount) onMount(m.firstElementChild, close);
  return close;
}

export function confirmBox(title, text, okLabel = 'Ya', danger = false) {
  return new Promise(res => {
    modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>
      <div class="grid2" style="margin-top:16px"><button class="btn line" data-x="no">Batal</button>
      <button class="btn ${danger ? 'danger' : ''}" data-x="yes">${esc(okLabel)}</button></div>`, (el, close) => {
      el.querySelector('[data-x=no]').onclick = () => { close(); res(false); };
      el.querySelector('[data-x=yes]').onclick = () => { close(); res(true); };
    });
  });
}

export function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const pad = n => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
export function fmtDate(iso, withTime = false) {
  if (!iso) return '—';
  const d = new Date(iso);
  const opt = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' };
  if (withTime) Object.assign(opt, { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('id-ID', opt);
}
export function relTime(iso) {
  if (!iso) return 'belum pernah';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 90) return 'baru saja';
  if (diff < 3600) return `${Math.round(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.round(diff / 3600)} jam lalu`;
  const d = Math.round(diff / 86400);
  return d === 1 ? 'kemarin' : `${d} hari lalu`;
}
// Tanggal lokal WIB (YYYY-MM-DD)
export function dayKey(iso) {
  const d = iso ? new Date(iso) : new Date();
  return new Date(d.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}
export function pct(n) { return n == null || isNaN(n) ? '—' : `${Math.round(n)}%`; }
export function shuffle(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

export const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
};

export function topbar(title, sub = '', backHref = null, right = '') {
  return `<div class="top">${backHref ? `<a class="back" href="${backHref}" aria-label="Kembali">${ICON.back}</a>` : ''}
    <div class="grow"><h1>${esc(title)}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${right}</div>`;
}

// Grafik batang sederhana (SVG). data: [{label, value, color?}], max opsional
export function barChart(data, { max = null, height = 140, suffix = '', target = null } = {}) {
  if (!data.length) return '<div class="empty small">Belum ada data</div>';
  const W = 320, H = height, pad = 22, bw = (W - pad) / data.length;
  const mx = max ?? Math.max(1, ...data.map(d => d.value || 0));
  let svg = `<svg viewBox="0 0 ${W} ${H + 18}" role="img">`;
  if (target != null) {
    const ty = H - (target / mx) * (H - 14);
    svg += `<line x1="${pad}" x2="${W}" y1="${ty}" y2="${ty}" stroke="#E8A317" stroke-dasharray="4 3" stroke-width="1.5"/>`;
  }
  data.forEach((d, i) => {
    const v = d.value || 0; const h = (v / mx) * (H - 14); const x = pad + i * bw + bw * 0.18; const w = bw * 0.64;
    svg += `<rect x="${x}" y="${H - h}" width="${w}" height="${Math.max(h, v ? 2 : 0)}" rx="3" fill="${d.color || '#2B4FB8'}"/>`;
    if (data.length <= 16) svg += `<text x="${x + w / 2}" y="${H + 13}" text-anchor="middle">${esc(d.label)}</text>`;
    if (v && data.length <= 10) svg += `<text x="${x + w / 2}" y="${H - h - 3}" text-anchor="middle" style="font-weight:700;fill:#3A4458">${Math.round(v)}${suffix}</text>`;
  });
  svg += `<text x="0" y="10">${Math.round(mx)}${suffix}</text><text x="0" y="${H}">0</text></svg>`;
  return `<div class="chart">${svg}</div>`;
}

// Grafik garis sederhana
export function lineChart(points, { max = 550, target = null, height = 150 } = {}) {
  if (!points.length) return '<div class="empty small">Belum ada try out</div>';
  const W = 320, H = height, pad = 26;
  const step = points.length > 1 ? (W - pad - 10) / (points.length - 1) : 0;
  const y = v => H - (v / max) * (H - 16) + 2;
  let svg = `<svg viewBox="0 0 ${W} ${H + 18}" role="img">`;
  [0, 0.5, 1].forEach(f => { const yy = y(max * f); svg += `<line x1="${pad}" x2="${W}" y1="${yy}" y2="${yy}" stroke="#E3E7EF"/><text x="0" y="${yy + 3}">${Math.round(max * f)}</text>`; });
  if (target != null) svg += `<line x1="${pad}" x2="${W}" y1="${y(target)}" y2="${y(target)}" stroke="#E8A317" stroke-dasharray="4 3" stroke-width="1.5"/>`;
  const pts = points.map((p, i) => [pad + 5 + i * step, y(p.value)]);
  svg += `<polyline fill="none" stroke="#2B4FB8" stroke-width="2.5" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
  pts.forEach((p, i) => {
    svg += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${points[i].ok ? '#15803D' : '#C9302C'}"/>`;
    if (points.length <= 8) svg += `<text x="${p[0]}" y="${p[1] - 8}" text-anchor="middle" style="font-weight:700;fill:#3A4458">${points[i].value}</text>`;
  });
  svg += '</svg>';
  return `<div class="chart">${svg}</div>`;
}
