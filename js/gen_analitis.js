// Generator soal penalaran analitis. Setiap soal dibangun dari susunan acak yang benar,
// lalu syarat ditambah sampai jawabannya tunggal. Semua kemungkinan susunan diperiksa
// (brute force), jadi kunci dijamin benar dan tidak ambigu.

const NAMA = ['Ani', 'Budi', 'Citra', 'Dodi', 'Eka', 'Fajar', 'Gita', 'Hadi', 'Indah', 'Joko', 'Kiki', 'Lina', 'Mira', 'Nanda', 'Oki', 'Putri', 'Rani', 'Sari', 'Tono', 'Umar', 'Vina', 'Wati', 'Yoga', 'Zaki'];
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// ---------------------------------------------------------------- konteks linear
// pos 1..n. "kecil" = kiri / depan / bawah / lebih dulu / lebih tinggi nilainya
const CTX = {
  kursi: n => ({
    intro: (xs) => `${list(xs)} duduk berjajar pada ${n} kursi bernomor 1–${n} dari kiri ke kanan.`,
    at: (x, k) => `${x} duduk di kursi nomor ${k}`, notAt: (x, k) => `${x} tidak duduk di kursi nomor ${k}`,
    first: x => `${x} duduk di ujung kiri`, last: x => `${x} duduk di ujung kanan`,
    notEnd: x => `${x} tidak duduk di ujung`,
    imm: (x, y) => `${x} duduk tepat di sebelah kiri ${y}`,
    before: (x, y) => `${x} duduk di sebelah kiri ${y} (tidak harus bersebelahan)`,
    adj: (x, y) => `${x} duduk bersebelahan dengan ${y}`, notAdj: (x, y) => `${x} tidak duduk bersebelahan dengan ${y}`,
    ask: k => `Siapa yang duduk di kursi nomor ${k}?`, askWho: 'duduk di kursi nomor', posName: k => `kursi ${k}`, sep: ' – ',
  }),
  antre: n => ({
    intro: (xs) => `${list(xs)} mengantre di satu loket. Urutan 1 adalah yang paling depan.`,
    at: (x, k) => `${x} berada di urutan ke-${k}`, notAt: (x, k) => `${x} tidak berada di urutan ke-${k}`,
    first: x => `${x} paling depan`, last: x => `${x} paling belakang`,
    notEnd: x => `${x} tidak paling depan maupun paling belakang`,
    imm: (x, y) => `${x} tepat di depan ${y}`,
    before: (x, y) => `${x} berada di depan ${y} (tidak harus langsung)`,
    adj: (x, y) => `${x} dan ${y} berdiri berurutan langsung`, notAdj: (x, y) => `${x} dan ${y} tidak berdiri berurutan langsung`,
    ask: k => `Siapa yang berada di urutan ke-${k}?`, posName: k => `urutan ${k}`, sep: ' – ',
  }),
  lantai: n => ({
    intro: (xs) => `Kantor ${list(xs.map(x => 'bagian ' + x))} menempati gedung ${n} lantai, satu bagian per lantai (lantai 1 paling bawah).`,
    at: (x, k) => `Bagian ${x} di lantai ${k}`, notAt: (x, k) => `Bagian ${x} tidak di lantai ${k}`,
    first: x => `Bagian ${x} di lantai paling bawah`, last: x => `Bagian ${x} di lantai paling atas`,
    notEnd: x => `Bagian ${x} tidak di lantai paling bawah maupun paling atas`,
    imm: (x, y) => `Bagian ${x} tepat satu lantai di bawah bagian ${y}`,
    before: (x, y) => `Bagian ${x} berada di bawah bagian ${y} (tidak harus langsung)`,
    adj: (x, y) => `Bagian ${x} dan bagian ${y} berada di lantai yang berurutan`, notAdj: (x, y) => `Bagian ${x} dan bagian ${y} tidak berada di lantai yang berurutan`,
    ask: k => `Bagian apa yang menempati lantai ${k}?`, posName: k => `lantai ${k}`, sep: ' – ', label: 'bagian',
  }),
  jadwal: n => ({
    intro: (xs) => `Rapat ${n} bidang (${xs.join(', ')}) dijadwalkan ${HARI[0]}–${HARI[n - 1]}, satu bidang per hari.`,
    at: (x, k) => `Bidang ${x} rapat hari ${HARI[k - 1]}`, notAt: (x, k) => `Bidang ${x} tidak rapat hari ${HARI[k - 1]}`,
    first: x => `Bidang ${x} rapat paling awal`, last: x => `Bidang ${x} rapat paling akhir`,
    notEnd: x => `Bidang ${x} tidak rapat pada hari pertama maupun terakhir`,
    imm: (x, y) => `Bidang ${x} rapat tepat sehari sebelum bidang ${y}`,
    before: (x, y) => `Bidang ${x} rapat lebih dulu daripada bidang ${y}`,
    adj: (x, y) => `Bidang ${x} dan ${y} rapat pada hari yang berurutan`, notAdj: (x, y) => `Bidang ${x} dan ${y} tidak rapat pada hari yang berurutan`,
    ask: k => `Bidang yang rapat hari ${HARI[k - 1]} adalah ...`, posName: k => HARI[k - 1], sep: ' – ', label: 'bidang',
  }),
  nilai: n => ({
    intro: (xs) => `Nilai try out ${list(xs)} semuanya berbeda. Peringkat 1 adalah nilai tertinggi.`,
    at: (x, k) => `${x} berada di peringkat ${k}`, notAt: (x, k) => `${x} tidak berada di peringkat ${k}`,
    first: x => `Nilai ${x} paling tinggi`, last: x => `Nilai ${x} paling rendah`,
    notEnd: x => `Nilai ${x} bukan yang tertinggi maupun terendah`,
    imm: (x, y) => `${x} tepat satu peringkat di atas ${y}`,
    before: (x, y) => `Nilai ${x} lebih tinggi daripada ${y}`,
    adj: (x, y) => `Peringkat ${x} dan ${y} berurutan`, notAdj: (x, y) => `Peringkat ${x} dan ${y} tidak berurutan`,
    ask: k => `Siapa yang berada di peringkat ${k}?`, posName: k => `peringkat ${k}`, sep: ' > ',
  }),
};
const BIDANG = ['Keuangan', 'Umum', 'Program', 'Hukum', 'SDM', 'Humas', 'Data'];
const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ', dan ' + xs[xs.length - 1];

function perms(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  arr.forEach((x, i) => { for (const p of perms(arr.slice(0, i).concat(arr.slice(i + 1)))) out.push([x, ...p]); });
  return out;
}
const PERM_CACHE = {};
const allPerms = n => (PERM_CACHE[n] ||= perms([...Array(n).keys()].map(i => i + 1)));

// ---------------------------------------------------------------- syarat linear
// setiap syarat: {k: jenis, a, b, p, test(pos)}
function linClues(names, hidden, kinds, n) {
  const P = Object.fromEntries(names.map((x, i) => [x, hidden[i]]));
  const C = [];
  for (const a of names) {
    if (kinds.includes('at')) C.push({ k: 'at', a, p: P[a], test: pos => pos[a] === P[a] });
    if (kinds.includes('end')) { if (P[a] === 1) C.push({ k: 'first', a, test: pos => pos[a] === 1 }); if (P[a] === n) C.push({ k: 'last', a, test: pos => pos[a] === n }); }
    if (kinds.includes('notEnd') && P[a] !== 1 && P[a] !== n) C.push({ k: 'notEnd', a, test: pos => pos[a] !== 1 && pos[a] !== n });
    if (kinds.includes('notAt')) for (let k = 1; k <= n; k++) if (P[a] !== k) C.push({ k: 'notAt', a, p: k, test: pos => pos[a] !== k });
    for (const b of names) if (a !== b) {
      if (kinds.includes('imm') && P[b] === P[a] + 1) C.push({ k: 'imm', a, b, test: pos => pos[b] === pos[a] + 1 });
      if (kinds.includes('before') && P[a] < P[b]) C.push({ k: 'before', a, b, test: pos => pos[a] < pos[b] });
      if (a < b && kinds.includes('adj') && Math.abs(P[a] - P[b]) === 1) C.push({ k: 'adj', a, b, test: pos => Math.abs(pos[a] - pos[b]) === 1 });
      if (a < b && kinds.includes('notAdj') && Math.abs(P[a] - P[b]) !== 1) C.push({ k: 'notAdj', a, b, test: pos => Math.abs(pos[a] - pos[b]) !== 1 });
    }
  }
  return C;
}
function linText(ctx, c) {
  switch (c.k) {
    case 'at': return ctx.at(c.a, c.p); case 'notAt': return ctx.notAt(c.a, c.p);
    case 'first': return ctx.first(c.a); case 'last': return ctx.last(c.a); case 'notEnd': return ctx.notEnd(c.a);
    case 'imm': return ctx.imm(c.a, c.b); case 'before': return ctx.before(c.a, c.b);
    case 'adj': return ctx.adj(c.a, c.b); case 'notAdj': return ctx.notAdj(c.a, c.b);
  }
}
const solve = (space, clues) => space.filter(pos => clues.every(c => c.test(pos)));

// Pilih syarat secara acak sampai `done(sols)` terpenuhi, lalu buang syarat yang mubazir
function chooseClues(R, space, pool, done, maxClues) {
  const cand = R.shuffle(pool); const chosen = []; let sols = space;
  for (const c of cand) {
    const next = sols.filter(c.test);
    if (next.length === sols.length) continue; // tidak menambah informasi
    chosen.push(c); sols = next;
    if (done(sols)) break;
    if (chosen.length > maxClues) return null;
  }
  if (!done(sols)) return null;
  for (let i = chosen.length - 1; i >= 0; i--) {
    const rest = chosen.filter((_, j) => j !== i);
    if (done(solve(space, rest))) chosen.splice(i, 1);
  }
  return chosen.length <= maxClues ? { clues: chosen, sols: solve(space, chosen) } : null;
}

const PRIO = { at: 0, first: 0, last: 0, imm: 1, adj: 2, before: 2, notEnd: 3, notAt: 3, notAdj: 3 };

function arrangement(names, pos, ctx, n) {
  const byPos = []; names.forEach(x => { byPos[pos[x] - 1] = x; });
  return byPos.map((x, i) => ctx.label ? `${ctx.posName(i + 1)}: ${x}` : x).join(ctx.label ? '; ' : ctx.sep);
}

// ---------------------------------------------------------------- tipe 1: siapa di posisi k
function linearWho(R, l, build, base) {
  const n = l === 1 ? R.pick([4, 5]) : l === 2 ? R.pick([5, 6]) : 6;
  const ctxKey = R.pick(l === 1 ? ['kursi', 'antre', 'nilai'] : ['kursi', 'antre', 'lantai', 'jadwal', 'nilai']);
  const ctx = CTX[ctxKey](n);
  const names = ctxKey === 'jadwal' ? R.sample(BIDANG, n) : ctxKey === 'lantai' ? R.sample(['A', 'B', 'C', 'D', 'E', 'F'], n).sort() : R.sample(NAMA, n).sort();
  const hidden = R.shuffle([...Array(n).keys()].map(i => i + 1));
  const kinds = l === 1 ? ['at', 'end', 'imm', 'before'] : l === 2 ? ['at', 'end', 'imm', 'before', 'adj', 'notAt', 'notEnd'] : ['imm', 'before', 'adj', 'notAdj', 'notAt', 'notEnd', 'end'];
  const pool = linClues(names, hidden, kinds, n);
  const space = allPerms(n).map(p => Object.fromEntries(names.map((x, i) => [x, p[i]])));
  const target = R.int(1, n);
  const ansName = names[hidden.indexOf(target)];
  // jangan menyebut posisi target secara langsung
  const pool2 = pool.filter(c => !(c.a === ansName && (c.k === 'at' || c.k === 'first' || c.k === 'last')) && !(c.k === 'at' && c.p === target));
  const r = chooseClues(R, space, pool2, s => s.length && s.every(p => p[ansName] === target), l === 1 ? 4 : l === 2 ? 5 : 6);
  if (!r || r.clues.length < (l === 1 ? 2 : 3)) return null;
  const clues = r.clues.sort((a, b) => PRIO[a.k] - PRIO[b.k] || R.f() - 0.5);
  const soal = `${ctx.intro(names.slice().sort())} ${clues.map(c => cap(linText(ctx, c)) + '.').join(' ')} ${ctx.ask(target)}`;
  const ds = names.filter(x => x !== ansName);
  const opts = R.shuffle(ds).slice(0, 4);
  while (opts.length < 4) opts.push('Tidak dapat ditentukan');
  const why = `${r.sols.length === 1 ? 'Satu-satunya susunan yang memenuhi semua syarat' : `Ada ${r.sols.length} susunan yang memenuhi; di semuanya ${ctx.posName(target)} sama`}: ${r.sols.slice(0, 3).map(p => arrangement(names, p, ctx, n)).join(' | ')}. ${ctx.posName(target).replace(/^./, c => c.toUpperCase())} = ${ansName}. Strategi: kerjakan dulu syarat posisi pasti dan "tepat di …", baru syarat larangan.`;
  return build(R, base('Analitis', l, soal, why), ansName, opts);
}

// ---------------------------------------------------------------- tipe 2: pernyataan yang PASTI benar
function linearMust(R, l, build, base) {
  const n = R.pick([5, 6]);
  const ctxKey = R.pick(['kursi', 'antre', 'jadwal', 'nilai']);
  const ctx = CTX[ctxKey](n);
  const names = ctxKey === 'jadwal' ? R.sample(BIDANG, n) : R.sample(NAMA, n).sort();
  const hidden = R.shuffle([...Array(n).keys()].map(i => i + 1));
  const pool = linClues(names, hidden, ['imm', 'before', 'adj', 'notAdj', 'notAt', 'notEnd', 'end', 'at'], n);
  const space = allPerms(n).map(p => Object.fromEntries(names.map((x, i) => [x, p[i]])));
  const r = chooseClues(R, space, pool, s => s.length >= 2 && s.length <= 4, 6);
  if (!r) return null;
  const { clues, sols } = r;
  // kandidat pernyataan: posisi tepat, sebelum, bersebelahan
  const stm = [];
  for (const a of names) {
    for (let k = 1; k <= n; k++) stm.push({ t: ctx.at(a, k), f: p => p[a] === k, key: `at${a}${k}` });
    for (const b of names) if (a !== b) {
      stm.push({ t: ctx.before(a, b).replace(/ \(tidak harus[^)]*\)/, ''), f: p => p[a] < p[b], key: `bf${a}${b}` });
      if (a < b) stm.push({ t: ctx.adj(a, b), f: p => Math.abs(p[a] - p[b]) === 1, key: `ad${a}${b}` });
    }
  }
  const clueKeys = new Set(clues.map(c => c.k === 'at' ? `at${c.a}${c.p}` : c.k === 'before' ? `bf${c.a}${c.b}` : c.k === 'adj' ? `ad${c.a}${c.b}` : c.k === 'first' ? `at${c.a}1` : c.k === 'last' ? `at${c.a}${n}` : ''));
  // pernyataan yang cukup disimpulkan dari satu syarat saja terlalu mudah, jadi tidak dipakai sebagai kunci
  const trivial = st => clues.some(c => space.filter(c.test).every(st.f));
  const must = stm.filter(s => !clueKeys.has(s.key) && sols.every(s.f) && !trivial(s));
  const maybe = stm.filter(s => sols.some(s.f) && !sols.every(s.f));
  const never = stm.filter(s => !sols.some(s.f));
  if (!must.length || maybe.length < 3) return null;
  const ans = R.pick(must);
  const ds = R.shuffle(maybe).slice(0, 3).concat(R.shuffle(never).slice(0, 1));
  const soal = `${ctx.intro(names.slice().sort())} ${clues.sort((a, b) => PRIO[a.k] - PRIO[b.k]).map(c => cap(linText(ctx, c)) + '.').join(' ')} Pernyataan yang PASTI benar adalah ...`;
  const why = `Ada ${sols.length} susunan yang memenuhi semua syarat: ${sols.map(p => arrangement(names, p, ctx, n)).join(' | ')}. Hanya "${cap(ans.t)}" yang benar di semua susunan; pilihan lain hanya benar di sebagian susunan atau tidak pernah benar. Cara cepat: cari dua susunan sah, lalu coret pilihan yang gagal di salah satunya.`;
  return build(R, base('Analitis', l, soal, why), cap(ans.t), ds.map(d => cap(d.t)));
}

// ---------------------------------------------------------------- tipe 3: meja bundar
function circular(R, l, build, base) {
  const n = R.pick([5, 6]);
  const names = R.sample(NAMA, n).sort();
  const hidden = [0, ...R.shuffle([...Array(n - 1).keys()].map(i => i + 1))]; // orang pertama di kursi 0 (rotasi dianggap sama)
  const H = Object.fromEntries(names.map((x, i) => [x, hidden[i]]));
  const md = (a, b) => ((a - b) % n + n) % n;
  const C = [];
  for (const a of names) for (const b of names) if (a !== b) {
    if (md(H[b], H[a]) === 1) C.push({ k: 'kanan', a, b, test: p => md(p[b], p[a]) === 1 });
    if (a < b && n === 6 && md(H[b], H[a]) === 3) C.push({ k: 'hadap', a, b, test: p => md(p[b], p[a]) === 3 });
    if (a < b && [1, n - 1].includes(md(H[b], H[a]))) C.push({ k: 'sebelah', a, b, test: p => [1, n - 1].includes(md(p[b], p[a])) });
    if (a < b && ![1, n - 1].includes(md(H[b], H[a]))) C.push({ k: 'tidak', a, b, test: p => ![1, n - 1].includes(md(p[b], p[a])) });
  }
  const space = perms([...Array(n - 1).keys()].map(i => i + 1)).map(p => Object.fromEntries(names.map((x, i) => [x, i === 0 ? 0 : p[i - 1]])));
  const asker = R.pick(names);
  const q = n === 6 && R.f() < 0.6 ? 'hadap' : 'kanan';
  const off = q === 'hadap' ? 3 : 1;
  const ans = names.find(x => md(H[x], H[asker]) === off);
  const pool = C.filter(c => !(c.k === q && ((c.a === asker && c.b === ans) || (c.b === asker && c.a === ans))));
  const r = chooseClues(R, space, pool, s => s.length && s.every(p => md(p[ans], p[asker]) === off), 6);
  if (!r || r.clues.length < 3) return null;
  const T = { kanan: c => `${c.b} duduk tepat di sebelah kanan ${c.a}`, hadap: c => `${c.a} duduk berhadapan dengan ${c.b}`, sebelah: c => `${c.a} duduk bersebelahan dengan ${c.b}`, tidak: c => `${c.a} tidak duduk bersebelahan dengan ${c.b}` };
  const order = { hadap: 0, kanan: 1, sebelah: 2, tidak: 3 };
  const soal = `${list(names)} duduk mengelilingi meja bundar dengan jarak yang sama. "Kanan" berarti searah jarum jam. ${r.clues.sort((a, b) => order[a.k] - order[b.k]).map(c => T[c.k](c) + '.').join(' ')} ${q === 'hadap' ? `Siapa yang duduk berhadapan dengan ${asker}?` : `Siapa yang duduk tepat di sebelah kanan ${asker}?`}`;
  const seat = p => { const by = []; names.forEach(x => { by[p[x]] = x; }); return by.join(' → '); };
  const why = `Tetapkan satu orang sebagai patokan, lalu isi kursi searah jarum jam. Susunan yang memenuhi: ${r.sols.slice(0, 2).map(seat).join(' | ')} (lalu kembali ke awal). ${q === 'hadap' ? `Berhadapan dengan ${asker} = kursi ke-3 darinya` : `Tepat di kanan ${asker}`} = ${ans}.`;
  return build(R, base('Analitis', l, soal, why), ans, R.shuffle(names.filter(x => x !== ans && x !== asker)).concat(['Tidak dapat ditentukan']).slice(0, 4));
}

// ---------------------------------------------------------------- tipe 4: pemilihan tim
function team(R, l, build, base) {
  const n = l === 1 ? 5 : R.pick([5, 6]); const k = n === 5 ? 3 : R.pick([3, 4]);
  const P = R.sample(['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W'], n).sort();
  const combos = []; const rec = (i, cur) => { if (cur.length === k) { combos.push(cur.slice()); return; } for (let j = i; j < n; j++) { cur.push(P[j]); rec(j + 1, cur); cur.pop(); } }; rec(0, []);
  const RULES = [
    () => { const x = R.pick(P); return { t: `${x} wajib dipilih`, f: s => s.includes(x) }; },
    () => { const [x, y] = R.sample(P, 2); return { t: `${x} dan ${y} tidak boleh dipilih bersama`, f: s => !(s.includes(x) && s.includes(y)) }; },
    () => { const [x, y] = R.sample(P, 2); return { t: `jika ${x} dipilih, ${y} harus dipilih`, f: s => !s.includes(x) || s.includes(y) }; },
    () => { const [x, y] = R.sample(P, 2); return { t: `${x} hanya boleh dipilih bila ${y} dipilih`, f: s => !s.includes(x) || s.includes(y) }; },
    () => { const [x, y] = R.sample(P, 2); return { t: `minimal salah satu dari ${x} atau ${y} dipilih`, f: s => s.includes(x) || s.includes(y) }; },
    () => { const x = R.pick(P); return { t: `${x} tidak boleh dipilih`, f: s => !s.includes(x) }; },
  ];
  const nr = l === 1 ? 3 : l === 2 ? R.pick([3, 4]) : 4;
  const rules = []; const seen = new Set();
  for (let i = 0; i < 20 && rules.length < nr; i++) { const r = R.pick(l === 3 ? RULES.slice(0, 5) : RULES)(); if (!seen.has(r.t)) { seen.add(r.t); rules.push(r); } }
  const valid = combos.filter(s => rules.every(r => r.f(s)));
  const invalid = combos.filter(s => !rules.every(r => r.f(s)));
  if (valid.length < 1 || valid.length > 4 || invalid.length < 4) return null;
  const mustQ = l === 3 && R.f() < 0.5;
  if (mustQ) {
    // siapa yang pasti dipilih (yang bukan disebut "wajib" secara langsung)
    const wajib = new Set(rules.filter(r => r.t.endsWith('wajib dipilih')).map(r => r.t[0]));
    const must = P.filter(x => !wajib.has(x) && valid.every(s => s.includes(x)));
    const maybe = P.filter(x => !valid.every(s => s.includes(x)));
    if (!must.length || maybe.length < 4 || valid.length < 2) return null;
    const ans = R.pick(must);
    const soal = `Dari ${n} kandidat (${P.join(', ')}) akan dipilih ${k} orang. Syarat: ${rules.map(r => r.t).join('; ')}. Siapa yang PASTI dipilih?`;
    const why = `Hanya ${valid.length} susunan yang memenuhi semua syarat: ${valid.map(s => s.join('')).join(', ')}. ${ans} ada di semuanya; kandidat lain tidak selalu terpilih.`;
    return build(R, base('Analitis', l, soal, why), ans, R.shuffle(maybe).slice(0, 4));
  }
  const ans = R.pick(valid);
  const ds = R.shuffle(invalid).slice(0, 4);
  const soal = `Dari ${n} kandidat (${P.join(', ')}) akan dipilih ${k} orang. Syarat: ${rules.map(r => r.t).join('; ')}. Susunan yang memenuhi syarat adalah ...`;
  const why = 'Cek tiap pilihan terhadap setiap syarat: ' + ds.map(s => `${s.join(', ')} melanggar "${rules.find(r => !r.f(s)).t}"`).join('; ') + `. Hanya ${ans.join(', ')} yang lolos semua syarat.`;
  return build(R, base('Analitis', l, soal, why), ans.join(', '), ds.map(s => s.join(', ')));
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- tipe 5: siapa yang jujur
function jujur(R, l, build, base) {
  const n = l === 3 ? 4 : 3;
  const P = R.sample(['Alya', 'Bima', 'Citra', 'Dewa', 'Eka', 'Fikri', 'Gina', 'Hana'], n);
  const k = R.pick(l === 3 ? [1, 2] : [1]);
  // jenis pernyataan: tentang orang lain
  const mk = me => {
    const others = P.filter(x => x !== me); const [x, y] = R.sample(others, 2);
    return R.pick([
      { t: `"${x} berbohong."`, f: H => !H[x] },
      { t: `"${x} berkata jujur."`, f: H => H[x] },
      { t: `"${x} dan ${y} keduanya berbohong."`, f: H => !H[x] && !H[y] },
      { t: `"Salah satu dari ${x} dan ${y} berbohong."`, f: H => H[x] !== H[y] },
      { t: `"${x} atau ${y} berkata jujur."`, f: H => H[x] || H[y] },
    ]);
  };
  const S = Object.fromEntries(P.map(x => [x, mk(x)]));
  const sols = [];
  for (let m = 0; m < 1 << n; m++) {
    const H = Object.fromEntries(P.map((x, i) => [x, !!(m >> i & 1)]));
    if (P.filter(x => H[x]).length !== k) continue;
    if (P.every(x => S[x].f(H) === H[x])) sols.push(H);
  }
  if (sols.length !== 1) return null;
  const H = sols[0]; const honest = P.filter(x => H[x]);
  const label = xs => xs.length === 0 ? 'Tidak ada yang jujur' : xs.length === 1 ? `${xs[0]} saja` : xs.join(' dan ');
  const ans = label(honest);
  const cand = []; for (let m = 0; m < 1 << n; m++) { const xs = P.filter((x, i) => m >> i & 1); if (xs.length <= 2) cand.push(label(xs)); }
  const ds = R.shuffle(cand.filter(c => c !== ans)).slice(0, 4);
  const soal = `${P.map(x => `${x}: ${S[x].t}`).join(' ')} Jika tepat ${k} orang berkata jujur, siapa ${k === 1 ? 'orang' : 'saja orang'} yang berkata jujur?`;
  const why = `Andaikan tiap kemungkinan ${k === 1 ? 'satu per satu' : 'pasangan'} jujur, lalu cek apakah semua pernyataan konsisten dan jumlah yang jujur tepat ${k}. Hanya ${ans.replace(' saja', '')} yang konsisten: ${P.map(x => `${x} ${H[x] ? 'jujur (pernyataannya benar)' : 'bohong (pernyataannya salah)'}`).join(', ')}. Tips: "X berbohong" berarti pembicara dan X selalu berlawanan.`;
  return build(R, base('Analitis', l, soal, why), ans, ds);
}

export function genAnalitis(R, l, build, base) {
  const kinds = l === 1 ? [linearWho, linearWho, team] : l === 2 ? [linearWho, linearWho, team, circular, jujur] : [linearMust, linearMust, circular, team, linearWho, jujur];
  return R.pick(kinds)(R, l, build, base);
}
