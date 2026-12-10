// Generator soal TIU otomatis. Setiap soal ditentukan oleh {t: tipe, l: level 1-3, s: seed},
// sehingga soal yang sama selalu bisa dibangun ulang (untuk pembahasan & riwayat).
// Kunci dihitung oleh kode, bukan ditulis manual.
import { genAnalitis } from './gen_analitis.js';
import { genInduktif, genInduktif2 } from './gen_induktif.js';

// ------------------------------------------------------------------ utilitas
function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = {
    f: next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: arr => arr[Math.floor(next() * arr.length)],
    shuffle: arr => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
    sample: (arr, n) => R.shuffle(arr).slice(0, n),
  };
  return R;
}
const fmt = n => {
  if (typeof n !== 'number') return String(n);
  const neg = n < 0; n = Math.abs(n);
  const r = Math.round(n * 1000) / 1000;
  let [i, d] = String(r).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + i + (d ? ',' + d : '');
};
const rp = n => 'Rp' + fmt(n);
const ABC = ['A', 'B', 'C', 'D', 'E'];

// Susun soal pilihan ganda dari jawaban + pengecoh unik
function build(R, base, answer, distractors, key = x => String(x)) {
  const seen = new Set([key(answer)]); const ds = [];
  for (const d of distractors) { const k = key(d); if (!seen.has(k)) { seen.add(k); ds.push(d); } if (ds.length === 4) break; }
  if (ds.length < 4) return null;
  const pos = R.int(0, 4); const opts = ds.slice(); opts.splice(pos, 0, answer);
  const q = { ...base, kunci: ABC[pos] };
  opts.forEach((o, i) => { q['opsi_' + 'abcde'[i]] = base.render ? base.render(o) : String(o); q['skor_' + 'abcde'[i]] = i === pos ? 5 : 0; });
  delete q.render;
  return q;
}
function numDistractors(R, ans, extra = []) {
  const mag = Math.abs(ans) >= 1000 ? (Math.abs(ans) >= 100000 ? 5000 : 50) : Math.abs(ans) >= 100 ? 5 : Math.abs(ans) >= 20 ? 2 : 1;
  const c = [...extra, ans + mag, ans - mag, ans + 2 * mag, ans - 2 * mag, ans + 3 * mag, ans + 10 * mag, ans - 5 * mag];
  return R.shuffle(c.slice(0, extra.length)).concat(R.shuffle(c.slice(extra.length))).filter(x => Number.isFinite(x) && x >= 0);
}

// ------------------------------------------------------------------ CARA CEPAT (dipakai di pembahasan)
// Pembahasan TIU hitung menekankan trik, bukan hafalan hasil kuadrat atau pola bilangan.
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const lcm = (a, b) => a / gcd(a, b) * b;
const rr = x => Math.round(x * 1000) / 1000;
function persenCara(p, n) {
  const T = {
    10: () => `10% = geser koma satu langkah ke kiri: ${fmt(n / 10)}`,
    20: () => `20% = 2 × 10% = 2 × ${fmt(n / 10)} = ${fmt(n / 5)}`,
    25: () => `25% = seperempat: ${fmt(n)} : 4 = ${fmt(n / 4)}`,
    50: () => `50% = separuh: ${fmt(n / 2)}`,
    75: () => `75% = 100% − 25% = ${fmt(n)} − ${fmt(n / 4)} = ${fmt(rr(n * .75))}`,
    12.5: () => `12,5% = separuh dari 25%, yaitu 1/8: ${fmt(n)} : 8 = ${fmt(rr(n / 8))}`,
    15: () => `15% = 10% + 5% (5% = separuh 10%) = ${fmt(n / 10)} + ${fmt(n / 20)} = ${fmt(rr(n * .15))}`,
    35: () => `35% = 25% + 10% = ${fmt(n / 4)} + ${fmt(n / 10)} = ${fmt(rr(n * .35))}`,
    45: () => `45% = 50% − 5% = ${fmt(n / 2)} − ${fmt(n / 20)} = ${fmt(rr(n * .45))}`,
    60: () => `60% = 50% + 10% = ${fmt(n / 2)} + ${fmt(n / 10)} = ${fmt(rr(n * .6))}`,
    37.5: () => `37,5% = 25% + 12,5% = ${fmt(n / 4)} + ${fmt(rr(n / 8))} = ${fmt(rr(n * .375))}`,
    62.5: () => `62,5% = 50% + 12,5% = ${fmt(n / 2)} + ${fmt(rr(n / 8))} = ${fmt(rr(n * .625))}`,
    17.5: () => `17,5% = 10% + 5% + 2,5% = ${fmt(n / 10)} + ${fmt(n / 20)} + ${fmt(rr(n / 40))} = ${fmt(rr(n * .175))}`,
    87.5: () => `87,5% = 100% − 12,5% = ${fmt(n)} − ${fmt(rr(n / 8))} = ${fmt(rr(n * .875))}`,
    22.5: () => `22,5% = 25% − 2,5% = ${fmt(n / 4)} − ${fmt(rr(n / 40))} = ${fmt(rr(n * .225))}`,
  };
  return T[p] ? T[p]() : `${fmt(p)}% × ${fmt(n)} = ${fmt(rr(p * n / 100))}`;
}
// akar dari bilangan kuadrat tanpa hafalan: digit satuan + rentang puluhan
const AKHIR = { 0: [0], 1: [1, 9], 4: [2, 8], 5: [5], 6: [4, 6], 9: [3, 7] };
function akarCara(N) {
  const r = Math.round(Math.sqrt(N)); const t = Math.floor(r / 10);
  const c = AKHIR[N % 10] || [r % 10];
  let s = `√${fmt(N)}: digit satuan ${N % 10} → akar berakhiran ${c.join(' atau ')}. ${t * 10}² = ${fmt(t * t * 100)} dan ${(t + 1) * 10}² = ${fmt((t + 1) * (t + 1) * 100)}, jadi akarnya di antara ${t * 10} dan ${(t + 1) * 10}.`;
  if (c.length > 1) { const mid = t * (t + 1) * 100 + 25; s += ` Pembeda: ${t}5² = ${t} × ${t + 1} lalu tulis 25 = ${fmt(mid)}; ${fmt(N)} ${N > mid ? 'lebih besar' : 'lebih kecil'}, jadi akarnya ${r}.`; }
  else s += ` Jadi ${r}.`;
  return s;
}
// kuadrat tanpa hafalan
function kuadratCara(m) {
  if (m % 10 === 5) { const a = (m - 5) / 10; return `${m}²: ${a} × ${a + 1} = ${a * (a + 1)}, lalu tulis 25 di belakang → ${fmt(m * m)}`; }
  const t = Math.round(m / 10) * 10; const d = Math.abs(m - t);
  if (d === 0) return `${m}² = ${fmt(m * m)}`;
  return `${m}² = (${m} − ${d})(${m} + ${d}) + ${d}² = ${m - d} × ${m + d} + ${d * d} = ${fmt((m - d) * (m + d))} + ${d * d} = ${fmt(m * m)}`;
}
function pangkatCara(a, e) {
  if (a === 5 && e >= 3) return `5^${e} = 10^${e} : 2^${e} = ${fmt(10 ** e)} : ${2 ** e} = ${fmt(5 ** e)}`;
  const ch = []; let v = 1; for (let i = 0; i < e; i++) { v *= a; ch.push(fmt(v)); }
  const verb = a === 2 ? 'gandakan' : `kalikan ${a}`;
  return `${a}^${e}: ${verb} berantai ${ch.join(' → ')}`;
}
const sup = s => s.replace(/\^(\d)/g, (m, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

// ------------------------------------------------------------------ BERHITUNG
function genBerhitung(R, l) {
  const kinds = l === 1 ? ['persen', 'kali', 'pecahan'] : l === 2 ? ['persen', 'kali', 'pecahan', 'akar', 'desimal'] : ['persen', 'kali', 'pecahan', 'akar', 'pangkat', 'desimal'];
  const k = R.pick(kinds);
  let soal, ans, why, extra = [];
  if (k === 'persen') {
    const P = l === 1 ? [10, 20, 25, 50, 75] : l === 2 ? [12.5, 15, 35, 45, 60] : [37.5, 62.5, 17.5, 87.5, 22.5];
    const p1 = R.pick(P), p2 = R.pick(P);
    const n1 = R.pick([80, 120, 160, 240, 320, 400, 480, 640, 800, 960]), n2 = R.pick([40, 80, 120, 160, 200, 400]);
    if (l === 1) { soal = `${fmt(p1)}% dari ${fmt(n1)} = ...`; ans = p1 * n1 / 100; why = `Cara cepat: pecah persen menjadi potongan mudah (10% = geser koma, 50% = separuh, 25% = bagi 4). ${persenCara(p1, n1)}.`; extra = [p1 * n1 / 10, ans + n1 / 10]; }
    else { soal = `${fmt(p1)}% × ${fmt(n1)} + ${fmt(p2)}% × ${fmt(n2)} = ...`; ans = p1 * n1 / 100 + p2 * n2 / 100; why = `**Cara cepat: pecah persen menjadi potongan mudah** (10% = geser koma, 50% = separuh, 25% = bagi 4)\n\n- ${persenCara(p1, n1)}\n- ${persenCara(p2, n2)}\n- Jumlah: ${fmt(rr(p1 * n1 / 100))} + ${fmt(rr(p2 * n2 / 100))} = ${fmt(ans)}`; extra = [p1 * n1 / 100 - p2 * n2 / 100 + (p1 * n1 / 100 > p2 * n2 / 100 ? 0 : 2 * p2 * n2 / 100)]; }
    if (l > 1 && p1 === p2) why = `**Cara cepat: persennya sama, keluarkan sebagai faktor**\n\n- ${fmt(p1)}% × (${fmt(n1)} + ${fmt(n2)}) = ${fmt(p1)}% × ${fmt(n1 + n2)}\n- ${persenCara(p1, n1 + n2)}`;
    if (!Number.isInteger(ans * 10)) return genBerhitung(R, l);
  } else if (k === 'kali') {
    const t = l === 1 ? R.pick(['x25', 'x99']) : l === 2 ? R.pick(['x25', 'x99', 'nm1']) : R.pick(['x998', 'nm1', 'x125']);
    if (t === 'x25') { const a = R.int(12, 96) * 4 + R.int(0, 3); soal = `${fmt(a)} × 25 = ...`; ans = a * 25; why = `Cara cepat: 25 = 100 : 4, jadi kali 100 lalu bagi 4. ${fmt(a * 100)} : 4 = ${fmt(ans)}.`; extra = [a * 20, ans + 25]; }
    if (t === 'x99') { const a = R.int(13, 89); soal = `${a} × 99 = ...`; ans = a * 99; why = `Cara cepat: 99 = 100 − 1. ${a} × 100 − ${a} = ${fmt(a * 100)} − ${a} = ${fmt(ans)}.`; extra = [a * 100, ans - 99]; }
    if (t === 'x998') { const a = R.int(12, 48); soal = `998 × ${a} = ...`; ans = 998 * a; why = `Cara cepat: 998 = 1.000 − 2. ${fmt(1000 * a)} − ${2 * a} = ${fmt(ans)}.`; extra = [1000 * a - a, ans + 2 * a]; }
    if (t === 'x125') { const a = R.int(3, 40) * 8; soal = `${fmt(a)} × 125 = ...`; ans = a * 125; why = `Cara cepat: 125 = 1.000 : 8, jadi bagi 8 lalu kali 1.000. ${fmt(a)} : 8 = ${fmt(a / 8)} → ${fmt(ans)}.`; extra = [a * 120, ans + 125]; }
    if (t === 'nm1') { const n = R.int(14, l === 3 ? 69 : 31); const d = l === 3 ? R.pick([1, 2, 3]) : 1; soal = `${n - d} × ${n + d} = ...`; ans = n * n - d * d; why = `Cara cepat: dua bilangan berjarak sama dari ${n} → (${n} − ${d})(${n} + ${d}) = ${n}² − ${d}². ${kuadratCara(n)}. Hasil: ${fmt(n * n)} − ${d * d} = ${fmt(ans)}.`; extra = [n * n, ans + 2 * d, n * n + d * d]; }
  } else if (k === 'pecahan') {
    const pool = l === 1 ? [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5]] : [[1, 8], [3, 8], [2, 5], [3, 10], [1, 4], [3, 4], [5, 8], [1, 20], [3, 20]];
    const n = l === 3 ? 3 : 2; const fr = R.sample(pool, n);
    ans = fr.reduce((t, [a, b]) => t + a / b, 0);
    if (!Number.isInteger(Math.round(ans * 1000))) return genBerhitung(R, l);
    soal = fr.map(([a, b]) => `${a}/${b}`).join(' + ') + ' = ...';
    const L = fr.reduce((t, [, b]) => lcm(t, b), 1);
    why = `Cara cepat: samakan penyebut ke ${L} (KPK penyebut), jumlahkan pembilangnya, baru ubah ke desimal sekali saja. ` + fr.map(([a, b]) => `${a}/${b} = ${a * L / b}/${L}`).join('; ') + `. Jumlah = ${fr.reduce((t, [a, b]) => t + a * L / b, 0)}/${L} = ${fmt(rr(ans))}.`;
    ans = Math.round(ans * 1000) / 1000;
    const step = 0.05;
    const ds = [ans + step, ans - step, ans + 0.1, ans + 0.25, ans - 0.1, ans + 0.15].map(x => Math.round(x * 1000) / 1000).filter(x => x > 0);
    return build(R, base('Berhitung', l, soal, why), fmt(ans), R.shuffle(ds).map(fmt));
  } else if (k === 'akar') {
    const r = R.int(l === 2 ? 14 : 21, l === 2 ? 30 : 45); const m = R.int(11, l === 2 ? 20 : 25);
    soal = `√${fmt(r * r)} + ${m}² = ...`; ans = r + m * m;
    why = `**Cara cepat (tanpa hafalan)**\n\n- ${akarCara(r * r)}\n- ${kuadratCara(m)} (geser ke puluhan terdekat).\n- Hasil: ${r} + ${fmt(m * m)} = ${fmt(ans)}.\n\nBila waktu mepet: cek digit satuan dan perkiraan besarnya untuk membuang pilihan.`;
    extra = [r * r + m, ans + 10, ans - 10, (r + 1) + m * m];
  } else if (k === 'pangkat') {
    const a = R.pick([2, 3]), b = R.pick([3, 4, 5]), c = R.pick([4, 5, 6]);
    const ea = a === 2 ? R.int(5, 8) : R.int(3, 5), eb = R.int(2, 4), ec = R.int(2, 3);
    ans = a ** ea + b ** eb - c ** ec; if (ans <= 0) return genBerhitung(R, l);
    soal = `${a}^${ea} + ${b}^${eb} − ${c}^${ec} = ...`.replace(/\^(\d)/g, (m, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
    why = sup(`**Cara cepat: hitung berantai, jangan menghafal**\n\n- ${pangkatCara(a, ea)}\n- ${pangkatCara(b, eb)}\n- ${pangkatCara(c, ec)}\n- Hasil: ${fmt(a ** ea)} + ${fmt(b ** eb)} − ${fmt(c ** ec)} = ${fmt(ans)}`);
    extra = [a ** ea + b ** eb + c ** ec, ans + 2, ans - 2];
  } else {
    const d = R.pick(l === 2 ? [0.12, 0.15, 0.25, 0.4] : [0.125, 0.075, 0.045, 0.36]);
    ans = R.int(4, 60); const num = Math.round(ans * d * 1000) / 1000;
    soal = `${fmt(num)} : ${fmt(d)} = ...`;
    why = `Cara cepat: geser koma kedua bilangan sama banyak (kali ${l === 2 ? 100 : 1000}) agar desimal hilang: ${fmt(Math.round(num * (l === 2 ? 100 : 1000)))} : ${fmt(Math.round(d * (l === 2 ? 100 : 1000)))} = ${ans}.`;
    extra = [ans * 10, ans / 10, ans + 1];
  }
  return build(R, base('Berhitung', l, soal, why), fmt(ans), numDistractors(R, ans, extra).map(fmt));
}

// ------------------------------------------------------------------ DERET
function genDeret(R, l) {
  const kinds = l === 1 ? ['aritmetika', 'geometri', 'huruf1'] : l === 2 ? ['tingkat2', 'selang', 'kuadrat', 'fibo', 'huruf2'] : ['kali_tambah', 'campur', 'tingkat2b', 'huruf3', 'selang2'];
  const k = R.pick(kinds);
  let terms, ans, why, extra = [], isLetter = false;
  const L = n => String.fromCharCode(64 + ((n - 1) % 26 + 26) % 26 + 1);
  if (k === 'aritmetika') { const a = R.int(2, 30), d = R.pick([3, 4, 6, 7, 9, 11, -3, -4, -6]); terms = [0, 1, 2, 3, 4].map(i => a + i * d + (d < 0 ? 60 : 0)); ans = terms[4] + d; why = `Cara cepat: tulis selisih antarsuku. Selisih tetap ${d > 0 ? '+' : ''}${d}, jadi ${terms[4]} ${d > 0 ? '+' : '−'} ${Math.abs(d)} = ${ans}.`; extra = [ans + d, ans - 1]; }
  if (k === 'geometri') { const a = R.int(1, 5), r = R.pick([2, 3]); terms = [0, 1, 2, 3].map(i => a * r ** i); ans = terms[3] * r; why = `Cara cepat: selisihnya membesar cepat (${terms.slice(1).map((t, i) => t - terms[i]).join(', ')}), tanda ada perkalian. Bagi suku dengan suku sebelumnya: selalu ×${r}. ${terms[3]} × ${r} = ${ans}.`; extra = [terms[3] + (terms[3] - terms[2]), ans + r]; }
  if (k === 'huruf1') { const a = R.int(1, 8), d = R.pick([2, 3, 4]); const idx = [0, 1, 2, 3, 4].map(i => a + i * d); terms = idx.map(L); ans = L(idx[4] + d); why = `Cara cepat: ubah huruf ke angka memakai patokan kelipatan 5 (E = 5, J = 10, O = 15, T = 20, Y = 25), lalu hitung maju/mundur dari patokan terdekat. ${idx.join(', ')} → selalu +${d}, jadi ${idx[4] + d} = ${ans}.`; extra = [L(idx[4] + d + 1), L(idx[4] + d - 1), L(idx[4] + 2 * d)]; isLetter = true; }
  if (k === 'tingkat2' || k === 'tingkat2b') {
    const a = R.int(2, 20), d0 = R.int(1, 5), c = k === 'tingkat2' ? R.pick([1, 2, 3]) : R.pick([2, 3, 4]);
    terms = [a]; let d = d0; for (let i = 1; i < (k === 'tingkat2' ? 5 : 6); i++) { terms.push(terms[i - 1] + d); d += c; }
    ans = terms[terms.length - 1] + d;
    why = `Cara cepat: tulis selisih di bawah deret: ${terms.slice(1).map((t, i) => t - terms[i]).join(', ')}. Selisihnya sendiri naik ${c} setiap langkah, jadi selisih berikutnya ${d}: ${terms[terms.length - 1]} + ${d} = ${ans}.`;
    extra = [ans - c, ans + c, terms[terms.length - 1] + d - 1];
  }
  if (k === 'selang') { const a = R.int(2, 20), p = R.int(4, 9), m = R.int(1, p - 1); terms = [a]; for (let i = 1; i < 6; i++) terms.push(terms[i - 1] + (i % 2 ? p : -m)); ans = terms[5] - m; why = `Cara cepat: deret naik-turun → tulis selisihnya: +${p}, −${m}, +${p}, −${m}, +${p}. Langkah terakhir +${p}, jadi berikutnya −${m}: ${terms[5]} − ${m} = ${ans}. Jebakan: mengulang langkah +${p} (hasilnya ${terms[5] + p}).`; extra = [terms[5] + p, ans - 1, ans + 1]; }
  if (k === 'kuadrat') { const s = R.int(1, 6), c = R.pick([0, 1, -1, 2, 3]); terms = [0, 1, 2, 3, 4].map(i => (s + i) ** 2 + c); ans = (s + 5) ** 2 + c; why = `Cara cepat (tanpa mengenali bilangan kuadrat): tulis selisihnya ${terms.slice(1).map((t, i) => t - terms[i]).join(', ')}. Selisih naik 2 setiap langkah, jadi selisih berikutnya ${terms[4] - terms[3] + 2}: ${terms[4]} + ${terms[4] - terms[3] + 2} = ${ans}.`; extra = [ans + 1, ans - 2, terms[4] + (terms[4] - terms[3])]; }
  if (k === 'fibo') { const a = R.int(1, 5), b = R.int(a, a + 5); terms = [a, b]; for (let i = 2; i < 7; i++) terms.push(terms[i - 1] + terms[i - 2]); ans = terms[6] + terms[5]; why = `Cara cepat: tulis selisihnya (${terms.slice(1).map((t, i) => t - terms[i]).join(', ')}). Selisih ikut membesar dan isinya angka-angka dari deret itu sendiri, misalnya ${terms[6]} − ${terms[5]} = ${terms[4]}. Artinya setiap suku = jumlah dua suku sebelumnya: ${terms[5]} + ${terms[6]} = ${ans}.`; extra = [ans - terms[4], ans + 1, terms[6] * 2]; }
  if (k === 'huruf2') { const a = R.int(1, 4); const idx = [a]; for (let i = 1; i < 5; i++) idx.push(idx[i - 1] + i + 1); terms = idx.map(L); const nx = idx[4] + 6; ans = L(nx); why = `Cara cepat: ubah ke angka dengan patokan E = 5, J = 10, O = 15, T = 20, Y = 25: ${idx.join(', ')}. Selisihnya 2, 3, 4, 5, jadi berikutnya +6 = ${nx} = ${ans}.`; extra = [L(nx + 1), L(nx - 1), L(idx[4] + 5)]; isLetter = true; }
  if (k === 'kali_tambah') { const a = R.int(1, 6), m = R.pick([2, 3]), c = R.pick([1, -1, 2, 3]); terms = [a]; for (let i = 1; i < 5; i++) terms.push(terms[i - 1] * m + c); ans = terms[4] * m + c; why = `Cara cepat: tulis selisihnya: ${terms.slice(1).map((t, i) => t - terms[i]).join(', ')}. Setiap selisih = selisih sebelumnya × ${m}, jadi selisih berikutnya ${(terms[4] - terms[3]) * m}: ${terms[4]} + ${(terms[4] - terms[3]) * m} = ${ans}. (Rumus aslinya: suku × ${m} ${c > 0 ? '+ ' + c : '− ' + -c}, tetapi trik selisih ini cukup.)`; extra = [terms[4] * m, ans + 2 * c, terms[4] + (terms[4] - terms[3]) * m]; }
  if (k === 'campur') { const a = R.int(2, 6), d = R.pick([2, 3]); terms = [a]; for (let i = 1; i < 6; i++) terms.push(i % 2 ? terms[i - 1] * d : terms[i - 1] + d); ans = terms[5] + d; why = `Cara cepat: selisihnya tidak teratur tetapi ada yang kecil tetap (+${d}) berselang-seling dengan lompatan besar → dua operasi bergantian: ×${d}, +${d}, ×${d}, +${d}, ×${d}. Langkah terakhir ×${d}, jadi berikutnya +${d}: ${terms[5]} + ${d} = ${ans}. Jebakan: mengulang ×${d} (hasilnya ${terms[5] * d}).`; extra = [terms[5] * d, ans + 1, ans - 1]; }
  if (k === 'selang2') { const a = R.int(2, 9), b = R.int(30, 60), p = R.pick([2, 3]), m = R.int(3, 7); terms = []; for (let i = 0; i < 4; i++) { terms.push(a * p ** i); terms.push(b - i * m); } terms = terms.slice(0, 7); ans = b - 3 * m; why = `Cara cepat: deret panjang yang naik-turun tidak beraturan → pisahkan suku ganjil dan genap. Suku ganjil: ${terms.filter((x, i) => i % 2 === 0).join(', ')} (×${p}); suku genap: ${terms.filter((x, i) => i % 2).join(', ')} (−${m}). Suku ke-8 adalah suku genap: ${ans}.`; extra = [a * p ** 4, terms[6] * p, ans - m]; }
  if (k === 'huruf3') { const a = R.int(20, 26), b = R.int(1, 4); const idx = []; for (let i = 0; i < 3; i++) { idx.push(a - 2 * i); idx.push(b + 3 * i); } const nx = a - 6; terms = idx.map(L); ans = L(nx); why = `Cara cepat: huruf melompat maju-mundur → pisahkan suku ganjil dan genap, ubah ke angka dengan patokan E = 5, J = 10, O = 15, T = 20, Y = 25. Dua deret: ${idx.filter((x, i) => i % 2 === 0).map(L).join(', ')} (mundur 2) dan ${idx.filter((x, i) => i % 2).map(L).join(', ')} (maju 3). Berikutnya giliran deret pertama: ${ans}.`; extra = [L(b + 9), L(nx - 1), L(nx + 2)]; isLetter = true; }
  const soal = `${terms.join(', ')}, ...`;
  const ds = isLetter ? extra.concat([L(1), L(26)]) : numDistractors(R, ans, extra);
  return build(R, base('Deret', l, soal, why), isLetter ? ans : fmt(ans), isLetter ? R.shuffle(ds) : ds.map(fmt));
}

// ------------------------------------------------------------------ PERBANDINGAN KUANTITATIF
const PK_OPTS = ['P > Q', 'P < Q', 'P = Q', 'Hubungan P dan Q tidak dapat ditentukan', 'Q = 2P'];
function genPK(R, l) {
  const kinds = l === 1 ? ['persen', 'pangkat', 'pecahan'] : l === 2 ? ['akar', 'kuadrat', 'harga', 'pecahan'] : ['ineq', 'aljabar', 'stat', 'kuadrat'];
  const k = R.pick(kinds);
  let P, Q, txt, rel, why;
  if (k === 'persen') { const a = R.pick([20, 30, 40, 60, 80]), b = R.pick([25, 35, 45, 70, 90]); const same = R.f() < .5; const b2 = same ? b : b + R.pick([5, 10]); P = a * b / 100; Q = b2 * a / 100; txt = `P = ${a}% dari ${b}; Q = ${b2}% dari ${a}`; why = same ? `Cara cepat: tidak perlu dihitung. a% dari b = a × b : 100 = b% dari a, jadi P = Q.` : `Cara cepat: tidak perlu dihitung tuntas. P = ${a}% dari ${b} = ${b}% dari ${a}. Q = ${b2}% dari ${a}. Keduanya persen dari ${a}, jadi cukup bandingkan ${b} dengan ${b2}: Q lebih besar.`; }
  if (k === 'pangkat') { const a = R.pick([2, 3]), b = R.pick([4, 5, 6]); P = a ** b; Q = b ** a; txt = `P = ${a}^${b}; Q = ${b}^${a}`; why = sup(`Cara cepat: hitung berantai. ${pangkatCara(a, b)}; ${pangkatCara(b, a)}.`); }
  if (k === 'pecahan') { const a = R.int(2, 9), b = a + R.int(1, 4), c = R.int(2, 9), d = c + R.int(1, 4); P = a / b; Q = c / d; if (Math.abs(P - Q) < 1e-9) return genPK(R, l); txt = `P = ${a}/${b}; Q = ${c}/${d}`; why = `Cara cepat: kali silang, tanpa menyamakan penyebut. ${a} × ${d} = ${a * d} (untuk P) dan ${c} × ${b} = ${c * b} (untuk Q); yang hasil silangnya lebih besar, pecahannya lebih besar.`; }
  if (k === 'akar') { const n = R.int(5, 14); const off = R.pick([-1, 1, 2, -2]); P = Math.sqrt(n * n + off); Q = n; txt = `P = √${n * n + off}; Q = ${n}`; why = `Cara cepat: jangan mencari nilai akarnya; kuadratkan kedua sisi. P² = ${n * n + off}, Q² = ${n}² = ${n * n}. Bandingkan ${n * n + off} dengan ${n * n}.`; }
  if (k === 'kuadrat') { const n = R.int(3, 12); const pos = R.f() < .4; txt = pos ? `x² = ${n * n} dan x > 0; P = x; Q = ${n}` : `x² = ${n * n}; P = x; Q = ${n}`; P = pos ? n : null; Q = n; why = pos ? `x > 0, jadi x = ${n}.` : `x bisa ${n} atau −${n}, jadi hubungannya tidak dapat ditentukan.`; }
  if (k === 'harga') { const a = R.int(2, 5), pa = R.int(3, 9) * 500, b = R.int(2, 5), pb = R.int(3, 9) * 500; P = pa; Q = pb; txt = `Harga ${a} pensil ${rp(a * pa)} dan harga ${b} buku ${rp(b * pb)}. P = harga 1 pensil; Q = harga 1 buku`; why = `Cara cepat: bagi saja harga dengan jumlah barang. P = ${rp(a * pa)} : ${a} = ${rp(pa)}; Q = ${rp(b * pb)} : ${b} = ${rp(pb)}.`; }
  if (k === 'ineq') { const c = R.int(2, 9), m = R.int(2, 5); const strict = R.f() < .5; const lim = c; txt = `${m}x − ${m * c - c} ${strict ? '>' : '≥'} ${c}; P = x; Q = ${lim}`; P = strict ? lim + 1 : null; Q = lim; why = strict ? `${m}x > ${m * c}, jadi x > ${lim}: P selalu lebih besar.` : `${m}x ≥ ${m * c}, jadi x ≥ ${lim}: x bisa sama dengan ${lim} atau lebih besar, maka tidak dapat ditentukan.`; }
  if (k === 'aljabar') { const x = R.int(2, 6) * R.pick([1, -1]), y = R.int(1, 5) * R.pick([1, -1]); P = (x + y) ** 2; Q = x * x + y * y; if (P === Q || Q === 2 * P) return genPK(R, l); txt = `x = ${fmt(x)}, y = ${fmt(y)}; P = (x + y)²; Q = x² + y²`; why = `(x + y)² = x² + y² + 2xy. Karena 2xy = ${2 * x * y} ${x * y > 0 ? 'positif, P > Q' : 'negatif, P < Q'}.`; }
  if (k === 'stat') { const a = R.int(2, 10); const arr = [a, a + 2, a + 4, a + 6 + R.pick([0, 2, 4])]; const mean = arr.reduce((s, v) => s + v, 0) / arr.length; const b = R.int(2, 12); const med = [b, b + R.int(1, 5), b + 10]; P = mean; Q = med[1]; txt = `P = rata-rata dari ${arr.join(', ')}; Q = median dari ${med.join(', ')}`; why = `Cara cepat: rata-rata pakai patokan ${a}: kelebihannya 0, 2, 4, ${arr[3] - a} → rata-rata kelebihan ${fmt((arr[3] - a + 6) / 4)}, jadi rata-rata = ${fmt(mean)}. Median = nilai tengah data terurut = ${med[1]}.`; }
  if (P === null) rel = 3; else if (Math.abs(P - Q) < 1e-9) rel = 2; else rel = P > Q ? 0 : 1;
  if (P !== null && Math.abs(Q - 2 * P) < 1e-9) return genPK(R, l);
  txt = txt.replace(/\^(\d)/g, (m, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const q = { ...base('Perbandingan kuantitatif', l, txt, why), kunci: ABC[rel] };
  PK_OPTS.forEach((o, i) => { q['opsi_' + 'abcde'[i]] = o; q['skor_' + 'abcde'[i]] = i === rel ? 5 : 0; });
  return q;
}

// ------------------------------------------------------------------ SOAL CERITA
const NAMA = ['Andi', 'Budi', 'Sari', 'Rina', 'Dodi', 'Maya', 'Tono', 'Lina', 'Yusuf', 'Dewi'];
function genCerita(R, l) {
  const kinds = l === 1 ? ['diskon1', 'kerja2', 'waktu', 'rasio2', 'untung'] : l === 2 ? ['diskon2', 'kerja3', 'papasan', 'rasio3', 'rata', 'himpunan', 'pekerja'] : ['diskon3', 'kerjaStop', 'susul', 'usia', 'rataKeluar', 'bunga'];
  const k = R.pick(kinds); const [n1, n2, n3] = R.sample(NAMA, 3);
  let soal, ans, why, extra = [], money = false, unit = '';
  if (k === 'diskon1') { const h = R.int(4, 40) * 10000, d = R.pick([10, 15, 20, 25, 30]); ans = h * (100 - d) / 100; soal = `Harga sebuah tas ${rp(h)} dan mendapat diskon ${d}%. Harga yang dibayar adalah ...`; why = `Cara cepat: yang dibayar ${100 - d}%. Hitung 10% dulu (${rp(h / 10)}), lalu kalikan ${fmt((100 - d) / 10)}: ${rp(ans)}.`; extra = [h * d / 100, ans - 10000]; money = true; }
  if (k === 'diskon2') { const h = R.int(10, 50) * 10000, d1 = R.pick([10, 20, 25]), d2 = R.pick([10, 20]); ans = h * (100 - d1) / 100 * (100 - d2) / 100; soal = `Harga baju ${rp(h)}. Toko memberi diskon ${d1}%, lalu diskon tambahan ${d2}% dari harga setelah diskon pertama. Harga yang dibayar adalah ...`; why = `Cara cepat: kalikan sisa persennya. ${100 - d1}% × ${100 - d2}% = ${fmt((100 - d1) * (100 - d2) / 100)}%, jadi bayar ${rp(h)} × ${fmt((100 - d1) * (100 - d2) / 100)}% = ${rp(ans)}. Jebakan: diskon bertingkat bukan diskon ${d1 + d2}%.`; extra = [h * (100 - d1 - d2) / 100, ans + h * d2 / 100]; money = true; }
  if (k === 'diskon3') { const h = R.int(20, 80) * 10000, d = R.pick([20, 25, 30]), pj = R.pick([10, 11]), kup = R.pick([10000, 20000, 25000]); ans = (h * (100 - d) / 100 - kup) * (100 + pj) / 100; if (!Number.isInteger(ans)) return genCerita(R, l); soal = `Harga sepatu ${rp(h)}. Mendapat diskon ${d}%, lalu memakai kupon potongan ${rp(kup)}, kemudian dikenakan pajak ${pj}% dari harga akhir. Total yang dibayar adalah ...`; why = `(${rp(h)} × ${(100 - d) / 100} − ${rp(kup)}) × ${(100 + pj) / 100} = ${rp(ans)}. Cara cepat: kerjakan berurutan sesuai cerita, dan bulatkan dulu untuk membuang pilihan yang jauh.`; extra = [(h * (100 - d) / 100) * (100 + pj) / 100 - kup, h * (100 - d) / 100 - kup, ans + kup]; money = true; }
  if (k === 'kerja2') { const pairs = [[6, 3, 2], [12, 6, 4], [10, 15, 6], [20, 30, 12], [12, 4, 3], [8, 24, 6]]; const [a, b, c] = R.pick(pairs); ans = c; unit = 'hari'; soal = `${n1} dapat menyelesaikan suatu pekerjaan dalam ${a} hari, sedangkan ${n2} dalam ${b} hari. Jika bekerja bersama, pekerjaan selesai dalam ... hari.`; why = `Cara cepat: anggap total pekerjaan = ${lcm(a, b)} unit (KPK ${a} dan ${b}). ${n1} ${lcm(a, b) / a} unit/hari, ${n2} ${lcm(a, b) / b} unit/hari → bersama ${lcm(a, b) / a + lcm(a, b) / b} unit/hari. ${lcm(a, b)} : ${lcm(a, b) / a + lcm(a, b) / b} = ${c} hari.`; extra = [(a + b) / 2, Math.min(a, b) - 1, c + 1]; }
  if (k === 'kerja3') { const sets = [[6, 12, 4, 2], [10, 15, 30, 5], [12, 18, 36, 6], [20, 30, 60, 10]]; const [a, b, c, t] = R.pick(sets); ans = t; unit = 'hari'; soal = `${n1}, ${n2}, dan ${n3} masing-masing dapat menyelesaikan pekerjaan dalam ${a}, ${b}, dan ${c} hari. Jika bertiga bekerja bersama, pekerjaan selesai dalam ... hari.`; why = `Cara cepat: anggap total pekerjaan = ${lcm(lcm(a, b), c)} unit (KPK). Per hari: ${lcm(lcm(a, b), c) / a} + ${lcm(lcm(a, b), c) / b} + ${lcm(lcm(a, b), c) / c} = ${lcm(lcm(a, b), c) / t} unit. ${lcm(lcm(a, b), c)} : ${lcm(lcm(a, b), c) / t} = ${t} hari.`; extra = [t + 1, t - 1, (a + b + c) / 3]; }
  if (k === 'kerjaStop') { const a = R.pick([10, 12, 15]), b = R.pick([15, 20, 30]); const d = R.int(2, 4); const rem = 1 - d * (1 / a + 1 / b); const t = rem * b; if (rem <= 0 || !Number.isInteger(Math.round(t * 2) / 2) || Math.abs(t * 2 - Math.round(t * 2)) > 1e-9) return genCerita(R, l); ans = t; unit = 'hari'; soal = `${n1} dapat menyelesaikan pekerjaan dalam ${a} hari dan ${n2} dalam ${b} hari. Mereka bekerja bersama selama ${d} hari, lalu ${n1} berhenti. Sisa pekerjaan diselesaikan ${n2} sendiri dalam ... hari.`; why = `Cara cepat: total pekerjaan = ${lcm(a, b)} unit (KPK). ${n1} ${lcm(a, b) / a} unit/hari, ${n2} ${lcm(a, b) / b} unit/hari. Bersama ${d} hari = ${d * (lcm(a, b) / a + lcm(a, b) / b)} unit. Sisa ${lcm(a, b) - d * (lcm(a, b) / a + lcm(a, b) / b)} unit dikerjakan ${n2}: ${lcm(a, b) - d * (lcm(a, b) / a + lcm(a, b) / b)} : ${lcm(a, b) / b} = ${fmt(t)} hari.`; extra = [t + 1, t - 1, b - d]; }
  if (k === 'waktu') { const s = R.pick([40, 50, 60, 80]), mnt = R.pick([30, 45, 75, 90, 105]); const dist = s * mnt / 60; const h0 = R.int(6, 9); const end = h0 * 60 + mnt; ans = `${String(Math.floor(end / 60)).padStart(2, '0')}.${String(end % 60).padStart(2, '0')}`; soal = `Jarak dua kota ${fmt(dist)} km. Sebuah mobil berangkat pukul ${String(h0).padStart(2, '0')}.00 dengan kecepatan rata-rata ${s} km/jam. Mobil tiba pukul ...`; why = `Cara cepat: langsung hitung dalam menit agar tidak tersandung desimal jam. Waktu = jarak × 60 : kecepatan = ${fmt(dist)} × 60 : ${s} = ${mnt} menit, jadi tiba pukul ${ans}.`; const tm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`; return build(R, base('Soal cerita', l, soal, why), ans, [tm(end + 15), tm(end - 15), tm(end + 10), tm(h0 * 60 + Math.round(dist / s * 100) % 100), tm(end + 30)]); }
  if (k === 'papasan') { const d = R.pick([180, 240, 300, 360]), v1 = R.pick([40, 50, 60]), v2 = R.pick([50, 60, 70, 80]); const t = d / (v1 + v2); if (!Number.isInteger(t * 4)) return genCerita(R, l); ans = t * 60; unit = 'menit'; soal = `Kota A dan B berjarak ${d} km. ${n1} berangkat dari A ke B dengan kecepatan ${v1} km/jam dan ${n2} dari B ke A dengan kecepatan ${v2} km/jam pada saat yang sama. Mereka berpapasan setelah ... menit.`; why = `Cara cepat: berlawanan arah → kecepatan dijumlahkan. Waktu = jarak / (v1 + v2) = ${d} / ${v1 + v2} = ${fmt(t)} jam = ${ans} menit.`; extra = [d / Math.abs(v2 - v1 || 10) * 60, ans + 30, ans - 15]; }
  if (k === 'susul') { const v1 = R.pick([40, 50]), v2 = v1 + R.pick([10, 20, 30]), lag = R.pick([30, 60, 90]); const t = v1 * lag / 60 / (v2 - v1); if (!Number.isInteger(t * 60)) return genCerita(R, l); ans = t * 60; unit = 'menit'; soal = `${n1} berangkat naik motor dengan kecepatan ${v1} km/jam. ${lag} menit kemudian ${n2} menyusul dari tempat yang sama dengan kecepatan ${v2} km/jam. ${n2} menyusul ${n1} setelah berkendara ... menit.`; why = `Cara cepat: searah → pakai selisih kecepatan. Jarak awal = ${v1} × ${fmt(lag / 60)} = ${fmt(v1 * lag / 60)} km. Selisih kecepatan ${v2 - v1} km/jam, jadi waktu menyusul = ${fmt(v1 * lag / 60)} / ${v2 - v1} = ${fmt(t)} jam = ${ans} menit.`; extra = [ans + lag, ans - 10, lag * 2]; }
  if (k === 'rasio2') { const a = R.int(2, 5), b = R.int(a + 1, 9), u = R.int(2, 9) * 10000; const tot = (a + b) * u; ans = b * u; soal = `Perbandingan uang ${n1} dan ${n2} adalah ${a} : ${b}. Jumlah uang mereka ${rp(tot)}. Uang ${n2} adalah ...`; why = `Cara cepat: cari nilai satu bagian dulu. Satu bagian = ${rp(tot)} : ${a + b} = ${rp(u)}; uang ${n2} = ${b} × ${rp(u)} = ${rp(ans)}.`; extra = [a * u, tot / 2, ans + u]; money = true; }
  if (k === 'rasio3') { const a = R.int(1, 4), b = R.int(2, 5), c = R.int(3, 7), u = R.int(2, 8) * 5000; const tot = (a + b + c) * u; ans = (c - a) * u; soal = `Uang ${n1}, ${n2}, dan ${n3} berbanding ${a} : ${b} : ${c} dengan jumlah ${rp(tot)}. Selisih uang ${n3} dan ${n1} adalah ...`; why = `Cara cepat: tidak perlu menghitung uang masing-masing. Satu bagian = ${rp(tot)} : ${a + b + c} = ${rp(u)}. Selisih = (${c} − ${a}) × ${rp(u)} = ${rp(ans)}.`; extra = [c * u, (c - b) * u, ans + u]; money = true; if (ans <= 0) return genCerita(R, l); }
  if (k === 'untung') { const beli = R.int(4, 20) * 10000, p = R.pick([10, 20, 25, 40, 50]); const jual = beli * (100 + p) / 100; ans = p; unit = '%'; soal = `Barang dibeli ${rp(beli)} dan dijual ${rp(jual)}. Persentase keuntungannya adalah ...`; why = `Cara cepat: untung ${rp(jual - beli)} dibandingkan harga BELI ${rp(beli)} = ${p}%.`; extra = [Math.round((jual - beli) / jual * 1000) / 10, p + 5, p - 5]; }
  if (k === 'rata') { const n = R.int(4, 9), m = R.int(60, 75), m2 = m + R.int(1, 4); const x = (n + 1) * m2 - n * m; ans = x; soal = `Rata-rata nilai ${n} peserta adalah ${m}. Setelah 1 peserta baru bergabung, rata-ratanya menjadi ${m2}. Nilai peserta baru adalah ...`; why = `Cara cepat: peserta baru harus menutup kenaikan rata-rata untuk semua orang. Nilainya = rata-rata baru + (peserta lama × kenaikan) = ${m2} + ${n} × ${m2 - m} = ${x}.`; extra = [m2 + (m2 - m), x + n, x - 1]; }
  if (k === 'rataKeluar') { const n = R.int(8, 15), m = R.int(70, 80), x = R.int(40, 95); const tot = n * m; const m2 = (tot - x) / (n - 1); if (!Number.isInteger(m2 * 10)) return genCerita(R, l); ans = x; soal = `Rata-rata nilai ${n} pegawai adalah ${m}. Satu pegawai dipindahkan sehingga rata-rata ${n - 1} pegawai sisanya menjadi ${fmt(m2)}. Nilai pegawai yang dipindahkan adalah ...`; why = `Cara cepat: nilai yang keluar = rata-rata lama − (sisa pegawai × perubahan rata-rata) = ${m} − ${n - 1} × (${fmt(m2)} − ${m}) = ${x}. Cara biasa: ${n} × ${m} − ${n - 1} × ${fmt(m2)} = ${x}.`; extra = [x + n - 1, x - 2, Math.round(m2)]; }
  if (k === 'himpunan') { const N = R.int(30, 60), a = R.int(12, 30), b = R.int(10, 25), ab = R.int(3, Math.min(a, b) - 2); const none = N - (a + b - ab); if (none < 0) return genCerita(R, l); ans = none; unit = 'orang'; soal = `Dari ${N} pegawai, ${a} orang mahir Excel, ${b} orang mahir PowerPoint, dan ${ab} orang mahir keduanya. Banyak pegawai yang tidak mahir keduanya adalah ...`; why = `Cara cepat: yang mahir minimal satu = ${a} + ${b} − ${ab} (irisan terhitung dua kali). Tidak mahir keduanya = ${N} − (${a} + ${b} − ${ab}) = ${N} − ${a + b - ab} = ${none}.`; extra = [N - a - b, none + ab, ab]; }
  if (k === 'pekerja') { const w = R.pick([6, 8, 10, 12, 15]), d = R.pick([12, 15, 18, 20, 24]); const d2 = R.pick([6, 8, 9, 10, 12].filter(x => (w * d) % x === 0 && x < d)); if (!d2) return genCerita(R, l); ans = w * d / d2 - w; unit = 'pekerja'; soal = `Sebuah proyek dapat diselesaikan ${w} pekerja dalam ${d} hari. Agar selesai dalam ${d2} hari, dibutuhkan tambahan ... pekerja.`; why = `Cara cepat: pekerja × hari selalu tetap. ${w} × ${d} = ${w * d} hari-kerja; ${w * d} / ${d2} = ${w * d / d2} pekerja, jadi tambah ${ans}.`; extra = [w * d / d2, d - d2, ans + 1]; }
  if (k === 'usia') { const a = R.int(6, 15), m = R.pick([3, 4]), y = R.pick([4, 5, 6]); const m2 = (m * a + y) / (a + y); if (!Number.isInteger(m2)) return genCerita(R, l); ans = m * a; unit = 'tahun'; soal = `Usia ayah sekarang ${m} kali usia anaknya. ${y} tahun lagi, usia ayah ${m2} kali usia anaknya. Usia ayah sekarang adalah ... tahun.`; why = `Cara cepat: uji pilihan jawaban. Usia ayah harus habis dibagi ${m}; ambil ${ans} → anak ${a}. ${y} tahun lagi: ${ans + y} dan ${a + y}, dan ${ans + y} = ${m2} × ${a + y}. Cocok.`; extra = [ans + y, ans - m, a * m2]; }
  if (k === 'bunga') { const M = R.int(2, 12) * 1000000, b = R.pick([6, 9, 12]), bl = R.pick([4, 6, 8, 10]); const bg = M * b / 100 * bl / 12; ans = M + bg; soal = `Tabungan ${rp(M)} mendapat bunga tunggal ${b}% per tahun. Setelah ${bl} bulan, saldonya menjadi ...`; why = `Cara cepat: ubah dulu bunga tahunan ke bunga periode: ${b}% × ${bl}/12 = ${fmt(b * bl / 12)}%. ${fmt(b * bl / 12)}% dari ${rp(M)} = ${rp(bg)}; saldo = ${rp(ans)}.`; extra = [M + M * b / 100, M + bg * 2, M + bg / 2]; money = true; }
  if (!Number.isFinite(ans)) return genCerita(R, l);
  const f = money ? rp : (x => fmt(x));
  return build(R, base('Soal cerita', l, soal, why), f(ans), numDistractors(R, ans, extra).map(f));
}

// ------------------------------------------------------------------ SILOGISME
const RANTAI = [
  ['rajin mengerjakan latihan harian', 'akurasi TIU meningkat', 'nilai SKD naik'],
  ['kantor menerapkan antrean daring', 'waktu tunggu warga berkurang', 'kepuasan warga meningkat'],
  ['hujan turun deras', 'jalan tergenang', 'lalu lintas macet'],
  ['harga bahan bakar naik', 'ongkos angkut naik', 'harga sayur naik'],
  ['pegawai mengikuti pelatihan', 'pegawai menguasai aplikasi baru', 'laporan selesai tepat waktu'],
  ['listrik padam', 'server tidak menyala', 'layanan daring terhenti'],
];
const KATEGORI = [
  ['ASN', 'wajib menjaga netralitas', 'pegawai Dinas Pendidikan'],
  ['peserta yang lolos SKD', 'mengikuti SKB', 'pelamar formasi umum'],
  ['dokter di puskesmas itu', 'memiliki STR aktif', 'tenaga kesehatan'],
  ['pustakawan di perpustakaan daerah', 'mengikuti pelatihan katalogisasi', 'pegawai baru'],
  ['karyawan divisi data', 'mahir Excel', 'karyawan baru'],
  ['atlet pelatnas', 'menjalani tes kebugaran', 'pelari'],
];
const NEGKAT = [
  ['orang disiplin', 'terbiasa datang terlambat', 'peserta pelatihan'],
  ['pegawai berintegritas', 'menerima suap', 'pejabat pengadaan'],
  ['kendaraan listrik', 'menghasilkan asap knalpot', 'kendaraan dinas'],
  ['makanan segar', 'mengandung pengawet', 'menu kantin'],
  ['atlet profesional', 'malas berlatih', 'anggota klub olahraga'],
];
const DISJ = [
  ['kereta tiba pukul 07.00', 'apel pagi ditunda'],
  ['server kembali normal', 'layanan dialihkan ke loket manual'],
  ['anggaran disetujui bulan ini', 'program dimulai tahun depan'],
  ['peserta membawa KTP asli', 'peserta membawa surat keterangan dari Dukcapil'],
  ['laporan dikirim hari ini', 'tim lembur besok'],
  ['cuaca cerah', 'upacara dipindah ke aula'],
];
const SYARAT = [
  ['ketua tim', 'berpengalaman minimal dua tahun', 'memiliki sertifikat manajemen proyek'],
  ['penguji SKB', 'berpendidikan S2', 'memiliki sertifikat asesor'],
  ['bendahara kegiatan', 'berlatar belakang akuntansi', 'pernah mengikuti pelatihan keuangan negara'],
  ['instruktur pelatihan', 'pernah menjadi widyaiswara', 'memiliki sertifikat pelatih'],
];
const BIIMP = [
  ['sertifikat', 'hadir minimal 80% sesi', 'lulus ujian akhir'],
  ['tunjangan kinerja penuh', 'datang tepat waktu setiap hari bulan ini', 'menyelesaikan semua target'],
  ['beasiswa', 'memiliki IPK minimal 3,5', 'aktif berorganisasi'],
  ['izin praktik', 'memiliki STR aktif', 'terdaftar di dinas kesehatan'],
];
function genSilogisme(R, l) {
  const kinds = l === 1 ? ['mp', 'mt', 'kategoris', 'disjungsi'] : l === 2 ? ['rantai', 'disjungsi', 'sebagian', 'mt', 'akibat', 'sebab', 'biimp', 'ingkaranSebagian', 'negPartikular'] : ['ingkaranJika', 'ingkaranSemua', 'kontraposisi', 'tidakAda', 'tdk', 'disjJika', 'disjTegas', 'akibat', 'ingkaranAtau'];
  const k = R.pick(kinds); const nm = R.pick(NAMA);
  let soal, ans, ds, why;
  const ng = s => 'tidak benar bahwa ' + s;
  if (k === 'akibat' || k === 'sebab') {
    const [p, q] = R.pick(RANTAI);
    if (k === 'akibat') { soal = `Jika ${p}, maka ${q}. Diketahui ${q}. Simpulan yang tepat adalah ...`; ans = `Tidak dapat dipastikan apakah ${p}`; ds = [cap(p), cap(ng(p)), `${cap(p)} dan ${q}`, `Jika ${ng(p)}, maka ${ng(q)}`]; why = 'Pola "menegaskan akibat" (p → q; q; maka p) tidak sah. Akibat q bisa muncul dari penyebab lain, jadi p tidak dapat dipastikan. Jebakan favorit: memilih p.'; }
    else { soal = `Jika ${p}, maka ${q}. Diketahui ${ng(p)}. Simpulan yang tepat adalah ...`; ans = `Tidak dapat dipastikan apakah ${q}`; ds = [cap(ng(q)), cap(q), `${cap(ng(p))} dan ${ng(q)}`, `Jika ${q}, maka ${p}`]; why = 'Pola "menyangkal sebab" (p → q; ~p; maka ~q) tidak sah. q bisa terjadi karena sebab lain. Yang sah hanya modus tollens: ~q, maka ~p.'; }
    return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
  }
  if (k === 'disjTegas' || k === 'ingkaranAtau') {
    const [p, q] = R.pick(DISJ);
    if (k === 'disjTegas') { soal = `${cap(p)} atau ${q}. Ternyata ${p}. Simpulan yang tepat adalah ...`; ans = `Tidak dapat dipastikan apakah ${q}`; ds = [cap(ng(q)), cap(q), cap(ng(p)), `Jika ${p}, maka ${ng(q)}`]; why = '"Atau" dalam logika bersifat inklusif: minimal satu benar, boleh keduanya. Bila satu bagian terbukti benar, bagian lain tetap tidak diketahui. "q pasti salah" hanya sah bila soal menulis "salah satu saja" atau "tetapi tidak keduanya".'; }
    else { soal = `Ingkaran dari "${cap(p)} atau ${q}" adalah ...`; ans = `${cap(ng(p))} dan ${ng(q)}`; ds = [`${cap(ng(p))} atau ${ng(q)}`, `Jika ${ng(p)}, maka ${q}`, `${cap(p)} dan ${q}`, `Jika ${p}, maka ${ng(q)}`]; why = 'Ingkaran p ∨ q adalah ~p ∧ ~q: kedua bagian salah sekaligus. Pilihan "jika tidak p maka q" justru setara dengan pernyataan awal.'; }
    return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
  }
  if (k === 'disjJika') {
    const [role, c1, c2] = R.pick(SYARAT);
    soal = `Setiap pegawai yang menjadi ${role} harus ${c1} atau ${c2}. ${nm} menjadi ${role} dan tidak ${c1}. Simpulan yang tepat adalah ...`;
    ans = `${nm} ${c2}`; ds = [`${nm} tidak memenuhi syarat sebagai ${role}`, `${nm} bukan pegawai`, `${nm} mungkin ${c2}`, 'Tidak dapat disimpulkan'];
    why = `Dua langkah. Modus ponens: ${nm} ${role}, jadi ${nm} ${c1} atau ${c2}. Silogisme disjungtif: ${nm} tidak ${c1}, jadi ${nm} pasti ${c2}. Jebakan: menganggap "atau" berarti kedua syarat wajib dipenuhi.`;
    return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
  }
  if (k === 'biimp') {
    const [x, c1, c2] = R.pick(BIIMP); const neg = R.f() < 0.4;
    if (!neg) { soal = `Seorang peserta memperoleh ${x} jika dan hanya jika ia ${c1} dan ${c2}. ${nm} memperoleh ${x}. Simpulan yang tepat adalah ...`; ans = `${nm} ${c1} dan ${c2}`; ds = [`${nm} ${c1}, tetapi belum tentu ${c2}`, `${nm} ${c2}, tetapi belum tentu ${c1}`, `${nm} cukup memenuhi salah satu syarat`, 'Tidak dapat disimpulkan']; why = 'Biimplikasi berlaku dua arah: memperoleh hasil → kedua syarat (yang dihubungkan "dan") pasti terpenuhi.'; }
    else { soal = `Seorang peserta memperoleh ${x} jika dan hanya jika ia ${c1} dan ${c2}. ${nm} tidak ${c1}. Simpulan yang tepat adalah ...`; ans = `${nm} tidak memperoleh ${x}`; ds = [`${nm} memperoleh ${x} bila ${c2}`, `${nm} mungkin memperoleh ${x}`, `${nm} tidak ${c2}`, 'Tidak dapat disimpulkan']; why = 'Biimplikasi: syarat tidak terpenuhi → hasil tidak diperoleh. Satu syarat gagal sudah cukup karena kedua syarat dihubungkan "dan". Tentang syarat kedua, tidak ada informasi.'; }
    return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
  }
  if (k === 'negPartikular' || k === 'tidakAda') {
    const [A, B, C] = R.pick(NEGKAT);
    if (k === 'negPartikular') { soal = `Tidak ada ${A} yang ${B}. Sebagian ${C} ${B}. Simpulan yang tepat adalah ...`; ans = `Sebagian ${C} bukan ${A}`; ds = [`Semua ${C} bukan ${A}`, `Sebagian ${A} adalah ${C}`, `Tidak ada ${C} yang ${B}`, `Semua ${C} ${B}`]; why = 'Aturan kuantor: ada premis negatif → kesimpulan negatif; ada premis partikular ("sebagian") → kesimpulan partikular. Jadi bentuknya "sebagian … bukan …". Pilihan "semua … bukan" terlalu umum.'; }
    else { soal = `Tidak ada ${A} yang ${B}. Semua ${C} adalah ${A}. Simpulan yang tepat adalah ...`; ans = `Tidak ada ${C} yang ${B}`; ds = [`Sebagian ${C} ${B}`, `Semua ${C} ${B}`, `Sebagian yang ${B} adalah ${C}`, 'Tidak dapat disimpulkan']; why = 'Premis umum dan negatif → kesimpulan umum dan negatif. Lingkaran C di dalam A, dan A terpisah dari B, jadi C juga terpisah dari B.'; }
    return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
  }
  if (k === 'ingkaranSebagian') {
    const [A, B] = R.pick(KATEGORI);
    soal = `Ingkaran dari "Sebagian ${A} ${B}" adalah ...`; ans = `Tidak ada ${A} yang ${B}`;
    ds = [`Sebagian ${A} tidak ${B}`, `Semua ${A} ${B}`, `Hanya satu ${A} yang ${B}`, `Mayoritas ${A} tidak ${B}`];
    why = 'Ingkaran "ada/sebagian" adalah "tidak ada". Uji negasi: "sebagian tidak" bisa sama-sama benar dengan pernyataan awal, jadi bukan ingkaran.';
    return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
  }
  if (['mp', 'mt', 'rantai', 'ingkaranJika', 'kontraposisi'].includes(k)) {
    const [p, q, r] = R.pick(RANTAI);
    const neg = s => 'tidak benar bahwa ' + s;
    if (k === 'mp') { soal = `Jika ${p}, maka ${q}. Diketahui ${p}. Simpulan yang tepat adalah ...`; ans = cap(q); ds = [cap(neg(q)), 'Mungkin ' + q, cap(neg(p)), 'Tidak dapat disimpulkan']; why = 'Modus ponens: p → q, p benar, maka q pasti benar (tanpa kata "mungkin").'; }
    if (k === 'mt') { soal = `Jika ${p}, maka ${q}. Kenyataannya ${neg(q)}. Simpulan yang tepat adalah ...`; ans = cap(neg(p)); ds = [cap(p), 'Mungkin ' + p, cap(q), 'Tidak dapat disimpulkan']; why = 'Modus tollens: p → q dan q salah, maka p salah.'; }
    if (k === 'rantai') { soal = `Jika ${p}, maka ${q}. Jika ${q}, maka ${r}. Simpulan yang tepat adalah ...`; ans = `Jika ${p}, maka ${r}`; ds = [`Jika ${r}, maka ${p}`, `Jika ${neg(p)}, maka ${neg(r)}`, cap(r), `Jika ${r}, maka ${q}`]; why = 'Silogisme berantai: p → q, q → r, maka p → r. Konvers (r → p) dan invers (bukan p → bukan r) tidak sah.'; }
    if (k === 'ingkaranJika') { soal = `Ingkaran dari pernyataan "Jika ${p}, maka ${q}" adalah ...`; ans = `${cap(p)} dan ${neg(q)}`; ds = [`Jika ${neg(p)}, maka ${neg(q)}`, `Jika ${q}, maka ${p}`, `${cap(neg(p))} dan ${q}`, `${cap(neg(p))} atau ${q}`]; why = 'Ingkaran p → q adalah p ∧ ~q ("p dan bukan q"). Pilihan "bukan p atau q" justru setara dengan pernyataan awal.'; }
    if (k === 'kontraposisi') { soal = `Pernyataan yang setara dengan "Jika ${p}, maka ${q}" adalah ...`; ans = `Jika ${neg(q)}, maka ${neg(p)}`; ds = [`Jika ${neg(p)}, maka ${neg(q)}`, `Jika ${q}, maka ${p}`, `${cap(p)} dan ${neg(q)}`, `${cap(p)} atau ${q}`]; why = 'Setara = kontraposisi (~q → ~p), atau ~p ∨ q. Invers (~p → ~q) dan konvers (q → p) tidak setara.'; }
  } else {
    const [A, B, C] = R.pick(KATEGORI);
    if (k === 'kategoris') { soal = `Semua ${A} ${B}. ${nm} adalah ${A}. Simpulan yang tepat adalah ...`; ans = `${nm} ${B}`; ds = [`${nm} mungkin ${B}`, `${nm} tidak ${B}`, `Sebagian ${A} tidak ${B}`, 'Tidak dapat disimpulkan']; why = 'Semua A adalah B dan x adalah A, maka x pasti B.'; }
    if (k === 'disjungsi') { const [x, y] = R.sample(['Medan', 'Padang', 'Pekanbaru', 'Palembang', 'Batam'], 2); soal = `${nm} ditugaskan ke ${x} atau ke ${y}. Ternyata ${nm} tidak ditugaskan ke ${x}. Simpulan yang tepat adalah ...`; ans = `${nm} ditugaskan ke ${y}`; ds = [`${nm} mungkin ditugaskan ke ${y}`, `${nm} tidak ditugaskan ke mana pun`, `${nm} ditugaskan ke ${x} dan ${y}`, 'Tidak dapat disimpulkan']; why = 'Silogisme disjungtif: baca "p atau q" sebagai "kalau tidak p, maka q". Diketahui tidak p, jadi q pasti benar (tanpa "mungkin").'; }
    if (k === 'sebagian') { soal = `Semua ${A} ${B}. Sebagian ${C} adalah ${A}. Simpulan yang tepat adalah ...`; ans = `Sebagian ${C} ${B}`; ds = [`Semua ${C} ${B}`, `Sebagian ${C} tidak ${B}`, `Semua yang ${B} adalah ${C}`, 'Tidak dapat disimpulkan']; why = 'Semua A adalah B; sebagian C adalah A, maka sebagian C (yang termasuk A) adalah B.'; }
    if (k === 'ingkaranSemua') { soal = `Ingkaran dari "Semua ${A} ${B}" adalah ...`; ans = `Ada ${A} yang tidak ${B}`; ds = [`Semua ${A} tidak ${B}`, `Tidak ada ${A} yang ${B}`, `Sebagian ${A} ${B}`, `Semua yang ${B} adalah ${A}`]; why = 'Ingkaran "semua" adalah "ada yang tidak" (cukup satu pengecualian).'; }
    if (k === 'tdk') { soal = `Semua ${A} ${B}. Sebagian orang yang ${B} adalah ${C}. Simpulan yang paling tepat adalah ...`; ans = `Tidak dapat dipastikan apakah ada ${A} yang merupakan ${C}`; ds = [`Sebagian ${A} adalah ${C}`, `Semua ${A} adalah ${C}`, `Tidak ada ${A} yang merupakan ${C}`, `Semua ${C} ${B}`]; why = '"Sebagian" pada premis kedua tidak menjamin irisan dengan A. Ini jebakan favorit: jawaban "sebagian" terlihat masuk akal tetapi tidak sah.'; }
  }
  return build(R, base('Silogisme', l, soal, why), ans, R.shuffle(ds));
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Deduktif "cek aturan": aturan umum (hanya / otomatis / harus) diterapkan ke beberapa skenario
const ATURAN = [
  { x: 'sertifikat', A: ['memiliki pengalaman kerja', 'tidak memiliki pengalaman kerja'], B: ['menyelesaikan praktikum', 'tanpa praktikum'] },
  { x: 'izin praktik', A: ['memiliki STR aktif', 'tidak memiliki STR aktif'], B: ['lulus uji kompetensi ulang', 'tanpa uji kompetensi ulang'] },
  { x: 'tunjangan khusus', A: ['bertugas di daerah terpencil', 'tidak bertugas di daerah terpencil'], B: ['menjalani masa kerja minimal 2 tahun', 'dengan masa kerja kurang dari 2 tahun'] },
  { x: 'beasiswa lanjutan', A: ['aktif berorganisasi', 'tidak aktif berorganisasi'], B: ['lulus wawancara', 'tanpa mengikuti wawancara'] },
];
function genAturan(R, l) {
  const S = R.pick(ATURAN); const T = R.pick([70, 75, 80]); const hi = () => T + R.int(1, 12), lo = () => T - R.int(1, 8);
  const rules = `1. ${cap(S.x)} hanya dapat diberikan kepada peserta dengan nilai minimal ${T}.\n2. Peserta bernilai minimal ${T} yang ${S.A[0]} otomatis memperoleh ${S.x}.\n3. Peserta bernilai minimal ${T} yang ${S.A[1]} harus ${S.B[0]} agar memperoleh ${S.x}.`;
  const sc = (n, a, b, get) => ({ t: `Peserta bernilai ${n}, ${a ? S.A[0] : S.A[1]}, ${b ? S.B[0] : S.B[1]}, ${get ? 'memperoleh' : 'tidak memperoleh'} ${S.x}.`, ok: n >= T ? (a ? get : (get ? b : true)) : !get,
    why: n < T && get ? `melanggar aturan 1 (nilai ${n} < ${T})` : n >= T && a && !get ? 'melanggar aturan 2 (seharusnya otomatis memperoleh)' : n >= T && !a && !b && get ? `melanggar aturan 3 (belum ${S.B[0]})` : 'tidak melanggar' });
  const good = [() => sc(hi(), true, R.f() < .5, true), () => sc(hi(), false, true, true), () => sc(lo(), R.f() < .5, R.f() < .5, false), () => sc(hi(), false, false, false)];
  const bad = [() => sc(lo(), true, R.f() < .5, true), () => sc(lo(), false, true, true), () => sc(hi(), true, R.f() < .5, false), () => sc(hi(), false, false, true)];
  const askOk = R.f() < .6;
  const ans = R.pick(askOk ? good : bad)(); const ds = R.shuffle(askOk ? bad : good).map(f => f());
  const soal = `Sebuah lembaga menetapkan ketentuan berikut.\n\n${rules}\n\nSkenario yang ${askOk ? 'TIDAK melanggar' : 'MELANGGAR'} ketentuan tersebut adalah ...`;
  const why = 'Ini soal deduktif (aturan umum → kasus), jadi jawabannya pasti. Cek syarat mutlak dulu (aturan "hanya": nilai minimal), lalu cabangnya (otomatis = wajib memperoleh; harus = syarat yang diperlukan). ' +
    [ans, ...ds].map(x => `"${x.t}" ${x.why}`).join('; ') + '.';
  return build(R, base('Silogisme', l, soal, why), ans.t, ds.map(d => d.t));
}

// ------------------------------------------------------------------ FIGURAL (SVG)
const INK = '#1F2937';
const DEFS = `<defs><pattern id="st" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="${INK}" stroke-width="2.2"/></pattern></defs>`;
const svgDoc = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${DEFS}${body}</svg>`;
const dataUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg).replace(/[()'!*~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const polyPts = (n, r, rot = -90, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((rot + 360 * i / n) * Math.PI / 180), cy + r * Math.sin((rot + 360 * i / n) * Math.PI / 180)]);
const ptsStr = p => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
function starPts(r, cx = 0, cy = 0) { return Array.from({ length: 10 }, (_, i) => { const rr = i % 2 ? r * 0.45 : r; const a = (-90 + 36 * i) * Math.PI / 180; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; }); }
function shape(kind, r, fill, cx = 0, cy = 0, sw = 3) {
  const f = { empty: 'none', solid: INK, white: '#FFFFFF', stripe: 'url(#st)' }[fill];
  const st = `fill="${f}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"`;
  if (kind === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${(r * 0.92).toFixed(1)}" ${st}/>`;
  if (kind === 'square') { const s = r * 0.82; return `<rect x="${(cx - s).toFixed(1)}" y="${(cy - s).toFixed(1)}" width="${(2 * s).toFixed(1)}" height="${(2 * s).toFixed(1)}" ${st}/>`; }
  if (kind === 'diamond') return `<polygon points="${ptsStr(polyPts(4, r, -90, cx, cy))}" ${st}/>`;
  if (kind === 'star') return `<polygon points="${ptsStr(starPts(r, cx, cy))}" ${st}/>`;
  const n = { triangle: 3, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 }[kind];
  return `<polygon points="${ptsStr(polyPts(n, r, -90, cx, cy + (n === 3 ? r * 0.12 : 0)))}" ${st}/>`;
}
const SIDES = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon' };
const SN = { circle: 'lingkaran', square: 'persegi', triangle: 'segitiga', diamond: 'belah ketupat', star: 'bintang', pentagon: 'segi lima', hexagon: 'segi enam', heptagon: 'segi tujuh', octagon: 'segi delapan' };
const GLYPHS = ['flag', 'hook', 'key', 'boot'];
function glyph(kind, angle = 0, mirror = false) {
  const t = `rotate(${angle}) scale(${mirror ? -1 : 1},1)`;
  let b = '';
  if (kind === 'flag') b = `<line x1="0" y1="30" x2="0" y2="-30" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><polygon points="0,-30 24,-21 0,-11" fill="${INK}"/><circle cx="0" cy="30" r="5" fill="${INK}"/>`;
  if (kind === 'hook') b = `<polyline points="-14,-28 -14,26 20,26" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-14" cy="-28" r="6" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="20" cy="26" r="4" fill="${INK}"/>`;
  if (kind === 'key') b = `<circle cx="0" cy="-20" r="10" fill="none" stroke="${INK}" stroke-width="4"/><line x1="0" y1="-10" x2="0" y2="30" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><line x1="0" y1="18" x2="12" y2="18" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><line x1="0" y1="28" x2="8" y2="28" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  if (kind === 'boot') b = `<polygon points="-10,-30 6,-30 6,14 24,14 24,30 -10,30" fill="${INK}"/><circle cx="-2" cy="-20" r="4" fill="#FFFFFF"/>`;
  return `<g transform="${t}">${b}</g>`;
}
const tile = inner => `<rect x="2" y="2" width="96" height="96" rx="10" fill="#FFFFFF" stroke="#CBD2DC" stroke-width="2"/><g transform="translate(50,50)">${inner}</g>`;
const QM = `<text x="0" y="14" text-anchor="middle" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#9AA3B2">?</text>`;
function strip(frames) { const g = 12; return svgDoc(frames.length * 100 + (frames.length - 1) * g, 100, frames.map((f, i) => `<g transform="translate(${i * (100 + g)},0)">${tile(f ?? QM)}</g>`).join('')); }
function analogSvg(a, b, c) {
  const at = (i, inner) => `<g transform="translate(${i * 144},0)">${tile(inner)}</g>`;
  const sep = (x, t) => `<text x="${x}" y="62" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="${INK}">${t}</text>`;
  return svgDoc(532, 100, at(0, a) + sep(122, ':') + at(1, b) + sep(266, '=') + at(2, c) + sep(410, ':') + at(3, QM));
}
function matrixSvg(cells) { const g = 6; let b = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b += `<g transform="translate(${c * (100 + g)},${r * (100 + g)})">${tile(cells[r][c] ?? QM)}</g>`; return svgDoc(312, 312, b); }

const POS8 = [[-26, -26], [0, -26], [26, -26], [26, 0], [26, 26], [0, 26], [-26, 26], [-26, 0]];
const POSN = ['kiri-atas', 'atas', 'kanan-atas', 'kanan', 'kanan-bawah', 'bawah', 'kiri-bawah', 'kiri'];
function gridPos(n) { const cols = n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4; const rows = Math.ceil(n / cols); const step = 72 / Math.max(cols, rows); return { pts: Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), c = i % cols; return [-(cols - 1) * step / 2 + c * step, -(rows - 1) * step / 2 + r * step]; }), step }; }
const SEGS = { T: [-30, -30, 30, -30], B: [-30, 30, 30, 30], L: [-30, -30, -30, 30], R: [30, -30, 30, 30], D1: [-30, -30, 30, 30], D2: [30, -30, -30, 30], H: [-30, 0, 30, 0], V: [0, -30, 0, 30] };
function render(s) {
  switch (s.t) {
    case 'glyph': return glyph(s.g, s.a, !!s.m);
    case 'dots': { let o = `<rect x="-36" y="-36" width="72" height="72" fill="none" stroke="#CBD2DC" stroke-width="2" stroke-dasharray="4 4"/>`; const [x, y] = POS8[s.p1]; o += `<circle cx="${x}" cy="${y}" r="8" fill="${INK}"/>`; if (s.p2 != null) { const [x2, y2] = POS8[s.p2]; o += `<circle cx="${x2}" cy="${y2}" r="8" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>`; } return o; }
    case 'count': { const { pts, step } = gridPos(s.n); const r = Math.min(11, step * 0.38); return pts.map(([x, y]) => shape(s.k, r, 'solid', x, y, 2)).join(''); }
    case 'poly': return shape(SIDES[s.n], 32, s.f);
    case 'quad': { const q = [[-30, -30], [0, -30], [0, 0], [-30, 0]]; return q.map(([x, y], i) => `<rect x="${x}" y="${y}" width="30" height="30" fill="${s.on.includes(i) ? INK : '#FFFFFF'}" stroke="${INK}" stroke-width="2.5"/>`).join(''); }
    case 'nest': return shape(s.o, 36, s.fo) + shape(s.i, 15, s.fo === 'solid' && s.fi === 'empty' ? 'white' : s.fi);
    case 'lines': return '<circle cx="0" cy="0" r="2.5" fill="#CBD2DC"/>' + s.set.slice().sort().map(k => { const [x1, y1, x2, y2] = SEGS[k]; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`; }).join('');
    case 'sf': return shape(s.k, 32, s.f);
  }
}
function canon(s) { const c = { ...s }; if (c.t === 'glyph') { c.a = ((c.a % 360) + 360) % 360; c.m = !!c.m; } if (c.set) c.set = c.set.slice().sort(); if (c.on) c.on = c.on.slice().sort(); return JSON.stringify(c, Object.keys(c).sort()); }
const rotName = d => { d = ((d % 360) + 360) % 360; return d === 0 ? '0°' : d <= 180 ? `${d}° searah jarum jam` : `${360 - d}° berlawanan arah jarum jam`; };

function figQ(R, materi, l, svg, prompt, ans, ds, why) {
  const b = base(materi, l, `${prompt}\n\n![soal](${dataUrl(svg)})`, why);
  b.render = s => 'img:' + dataUrl(svgDoc(100, 100, tile(render(s))));
  return build(R, b, ans, ds, canon);
}

function genSerial(R, l) {
  const kinds = l === 1 ? ['rot90', 'quad', 'poly'] : l === 2 ? ['rot45', 'count', 'dots1', 'poly'] : ['rot135', 'dots2', 'count3', 'rotFill'];
  const k = R.pick(kinds); const P = 'Gambar manakah yang melanjutkan pola berikut?';
  if (k.startsWith('rot') && k !== 'rotFill') {
    const g = R.pick(GLYPHS), a0 = R.int(0, 7) * 45; const step = k === 'rot90' ? R.pick([90, -90]) : k === 'rot45' ? R.pick([45, -45]) : R.pick([135, -135]);
    const fr = [0, 1, 2, 3].map(i => ({ t: 'glyph', g, a: a0 + i * step })); const ans = { t: 'glyph', g, a: a0 + 4 * step };
    const ds = R.shuffle([{ ...ans, m: true }, { t: 'glyph', g, a: a0 + 5 * step }, { t: 'glyph', g, a: a0 + 3 * step }, { t: 'glyph', g, a: ans.a + 180 }, { t: 'glyph', g, a: ans.a + 90 }, { t: 'glyph', g, a: ans.a - 90 }]);
    return figQ(R, 'Serial', l, strip([...fr.map(render), null]), P, ans, ds, `Gambar berputar ${rotName(step)} setiap langkah. Gambar ke-5 = gambar ke-4 diputar ${rotName(step)} lagi. Pilihan yang dicerminkan bukan hasil rotasi.`);
  }
  if (k === 'rotFill') {
    const sides = R.int(3, 5), fills = R.shuffle(['solid', 'empty']);
    const fr = [0, 1, 2, 3].map(i => ({ t: 'poly', n: sides + i, f: fills[i % 2] }));
    const n5 = sides + 4; const ans = { t: 'poly', n: n5, f: fills[0] };
    const ds = [{ t: 'poly', n: n5, f: fills[1] }, { t: 'poly', n: n5 - 1, f: fills[0] }, { t: 'poly', n: n5 - 1, f: fills[1] }, { t: 'poly', n: sides, f: fills[0] }, { t: 'poly', n: 3, f: fills[1] }];
    return figQ(R, 'Serial', l, strip([...fr.map(render), null]), P, ans, ds, `Jumlah sisi +1 setiap langkah dan warna bergantian. Gambar ke-5: ${n5} sisi, warna sama dengan gambar ke-1.`);
  }
  if (k === 'quad') {
    const base0 = R.pick([[0], [0, 1]]), step = R.pick([1, -1]), off = R.int(0, 3);
    const st = i => ({ t: 'quad', on: base0.map(b => (((b + off + i * step) % 4) + 4) % 4) });
    const all = [];
    for (let a = 0; a < 4; a++) { all.push({ t: 'quad', on: [a] }); for (let b = a + 1; b < 4; b++) all.push({ t: 'quad', on: [a, b] }); }
    return figQ(R, 'Serial', l, strip([0, 1, 2, 3].map(i => render(st(i))).concat([null])), P, st(4), R.shuffle(all).sort((x, y) => (x.on.length !== base0.length) - (y.on.length !== base0.length)), `Kotak hitam berpindah satu kotak ${step > 0 ? 'searah' : 'berlawanan arah'} jarum jam. Polanya berulang setiap 4 gambar, jadi gambar ke-5 sama dengan gambar ke-1.`);
  }
  if (k === 'poly') {
    const s0 = R.pick([3, 4]), fills = R.shuffle(['solid', 'empty']);
    const fr = [0, 1, 2, 3].map(i => ({ t: 'poly', n: s0 + i, f: fills[i % 2] })); const n5 = s0 + 4; const ans = { t: 'poly', n: n5, f: fills[0] };
    const ds = [{ t: 'poly', n: n5, f: fills[1] }, { t: 'poly', n: n5 - 1, f: fills[0] }, { t: 'poly', n: n5 - 1, f: fills[1] }, { t: 'poly', n: s0, f: fills[0] }];
    return figQ(R, 'Serial', l, strip([...fr.map(render), null]), P, ans, ds, `Jumlah sisi +1 setiap langkah (${SN[SIDES[n5]]} berikutnya), warna bergantian.`);
  }
  if (k === 'count' || k === 'count3') {
    const kinds2 = R.sample(['circle', 'square', 'triangle', 'star'], 2);
    const ns = k === 'count' ? (() => { const d = R.pick([1, 2]), s = R.pick([1, 2]); return [0, 1, 2, 3, 4].map(i => s + i * d); })() : [1, 2, 4, 7, 11];
    const fr = [0, 1, 2, 3].map(i => ({ t: 'count', n: ns[i], k: kinds2[i % 2] })); const ans = { t: 'count', n: ns[4], k: kinds2[0] };
    const ds = R.shuffle([{ t: 'count', n: ns[4], k: kinds2[1] }, { t: 'count', n: ns[4] + 1, k: kinds2[0] }, { t: 'count', n: ns[4] - 1, k: kinds2[0] }, { t: 'count', n: ns[4] + 1, k: kinds2[1] }, { t: 'count', n: ns[3], k: kinds2[0] }]);
    return figQ(R, 'Serial', l, strip([...fr.map(render), null]), P, ans, ds, `Dua aturan: jumlah bentuk ${ns.slice(0, 4).join(', ')} → ${ns[4]}, dan bentuk bergantian ${SN[kinds2[0]]}–${SN[kinds2[1]]}.`);
  }
  // dots
  const two = k === 'dots2'; const s1 = R.pick([1, 2, -1]), s2 = two ? R.pick([-1, -2, 2]) : null;
  let p1 = R.int(0, 7), p2 = R.int(0, 7), seq;
  for (let t = 0; t < 50; t++) { seq = [0, 1, 2, 3, 4].map(i => [(((p1 + i * s1) % 8) + 8) % 8, two ? (((p2 + i * s2) % 8) + 8) % 8 : null]); if (!two || seq.every(([a, b]) => a !== b)) break; p1 = R.int(0, 7); p2 = R.int(0, 7); }
  const mk = ([a, b]) => two ? { t: 'dots', p1: a, p2: b } : { t: 'dots', p1: a };
  const [a1, a2] = seq[4]; const ans = mk(seq[4]);
  const cand = two ? [[a1, (a2 + 1) % 8], [(a1 + 1) % 8, a2], [a2, a1], [(a1 - s1 + 8) % 8, a2], [a1, (a2 - s2 + 8) % 8], [(a1 + 2) % 8, (a2 + 2) % 8]].filter(([x, y]) => x !== y) : [[(a1 + 1) % 8], [(a1 + 7) % 8], [(a1 + 4) % 8], [(a1 + 2) % 8], [(a1 + 6) % 8]];
  const dirT = s => `${Math.abs(s)} langkah ${s > 0 ? 'searah' : 'berlawanan arah'} jarum jam`;
  return figQ(R, 'Serial', l, strip([...seq.slice(0, 4).map(x => render(mk(x))), null]), P, ans, R.shuffle(cand.map(mk)),
    two ? `Titik hitam bergeser ${dirT(s1)}, lingkaran putih ${dirT(s2)} (8 posisi di tepi kotak). Gambar ke-5: hitam di ${POSN[a1]}, putih di ${POSN[a2]}.` : `Titik bergeser ${dirT(s1)} pada 8 posisi di tepi kotak, jadi berikutnya di ${POSN[a1]}.`);
}

function genAnalogi(R, l) {
  const kinds = l === 1 ? ['invert', 'rot90'] : l === 2 ? ['mirror', 'swap', 'rot90'] : ['rot45', 'mirror', 'rotInvert'];
  const k = R.pick(kinds); const P = 'Hubungan gambar pertama dengan kedua sama dengan hubungan gambar ketiga dengan gambar ...';
  if (k === 'rot90' || k === 'rot45') {
    const [g1, g2] = R.sample(GLYPHS, 2); const r = k === 'rot90' ? R.pick([90, -90, 180]) : R.pick([45, -45, 135]);
    const a1 = R.int(0, 7) * 45, a2 = R.int(0, 7) * 45; const ans = { t: 'glyph', g: g2, a: a2 + r };
    const ds = R.shuffle([{ ...ans, m: true }, { t: 'glyph', g: g2, a: a2 - r }, { t: 'glyph', g: g2, a: a2 + r + 90 }, { t: 'glyph', g: g2, a: a2 }, { t: 'glyph', g: g1, a: a2 + r }, { t: 'glyph', g: g2, a: a2 + r + 180 }]);
    return figQ(R, 'Analogi figural', l, analogSvg(glyph(g1, a1), glyph(g1, a1 + r), glyph(g2, a2)), P, ans, ds, `Gambar 1 → 2 diputar ${rotName(r)}. Terapkan putaran yang sama ke gambar 3.`);
  }
  if (k === 'mirror') {
    const [g1, g2] = R.sample(GLYPHS, 2); const a1 = R.pick([0, 45, 90, 315]), a2 = R.pick([0, 90, 135, 270]);
    const ans = { t: 'glyph', g: g2, a: -a2, m: true };
    const ds = R.shuffle([{ t: 'glyph', g: g2, a: a2 + 180 }, { t: 'glyph', g: g2, a: 180 - a2, m: true }, { t: 'glyph', g: g2, a: a2 }, { t: 'glyph', g: g2, a: -a2 + 90, m: true }, { t: 'glyph', g: g2, a: a2 + 90 }]);
    return figQ(R, 'Analogi figural', l, analogSvg(glyph(g1, a1), glyph(g1, -a1, true), glyph(g2, a2)), P, ans, ds, 'Gambar 2 adalah cermin kiri-kanan gambar 1. Terapkan ke gambar 3. Rotasi 180° dan cermin atas-bawah adalah jebakan.');
  }
  if (k === 'invert' || k === 'rotInvert') {
    const [o1, i1, o2, i2] = R.sample(['circle', 'square', 'triangle', 'diamond', 'hexagon'], 4);
    let A = { t: 'nest', o: o1, i: i1, fo: 'empty', fi: 'solid' }, B = { t: 'nest', o: o1, i: i1, fo: 'solid', fi: 'empty' };
    if (R.f() < .5) [A, B] = [B, A];
    const C = { t: 'nest', o: o2, i: i2, fo: A.fo, fi: A.fi }; const ans = { t: 'nest', o: o2, i: i2, fo: B.fo, fi: B.fi };
    if (k === 'rotInvert') {
      // pembalikan warna + tukar posisi sekaligus
      const B2 = { t: 'nest', o: i1, i: o1, fo: B.fo, fi: B.fi }; const ans2 = { t: 'nest', o: i2, i: o2, fo: B.fo, fi: B.fi };
      const ds = R.shuffle([ans, { t: 'nest', o: i2, i: o2, fo: A.fo, fi: A.fi }, C, { t: 'nest', o: o2, i: o2, fo: B.fo, fi: B.fi }, { t: 'nest', o: i2, i: o2, fo: 'solid', fi: 'solid' }]);
      return figQ(R, 'Analogi figural', l, analogSvg(render(A), render(B2), render(C)), P, ans2, ds, 'Dua perubahan sekaligus: bentuk luar dan dalam bertukar tempat, DAN warnanya dibalik. Pilihan yang hanya memenuhi satu perubahan adalah jebakan.');
    }
    const ds = R.shuffle([C, { t: 'nest', o: i2, i: o2, fo: B.fo, fi: B.fi }, { t: 'nest', o: o2, i: i2, fo: 'solid', fi: 'solid' }, { t: 'nest', o: o2, i: i2, fo: 'empty', fi: 'empty' }, { t: 'nest', o: i2, i: o2, fo: A.fo, fi: A.fi }]);
    return figQ(R, 'Analogi figural', l, analogSvg(render(A), render(B), render(C)), P, ans, ds, 'Bentuk tetap, warna dibalik (hitam ↔ putih).');
  }
  // swap
  const [o1, i1, o2, i2] = R.sample(['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon'], 4); const f = R.pick(['empty', 'solid']); const nf = f === 'empty' ? 'solid' : 'empty';
  const C = { t: 'nest', o: o2, i: i2, fo: 'empty', fi: f }; const ans = { t: 'nest', o: i2, i: o2, fo: 'empty', fi: f };
  const ds = R.shuffle([C, { t: 'nest', o: i2, i: o2, fo: 'empty', fi: nf }, { t: 'nest', o: i2, i: i2, fo: 'empty', fi: f }, { t: 'nest', o: o2, i: o2, fo: 'empty', fi: f }, { t: 'nest', o: i2, i: o2, fo: 'solid', fi: 'empty' }]);
  return figQ(R, 'Analogi figural', l, analogSvg(render({ t: 'nest', o: o1, i: i1, fo: 'empty', fi: f }), render({ t: 'nest', o: i1, i: o1, fo: 'empty', fi: f }), render(C)), P, ans, ds, `Bentuk luar dan dalam bertukar tempat; warna bentuk dalam tetap. Jadi ${SN[i2]} di luar dan ${SN[o2]} di dalam.`);
}

function genMatriks(R, l) {
  const kinds = l === 1 ? ['latin1', 'countSum'] : l === 2 ? ['latin2', 'countProd', 'rot'] : ['latin2', 'xor', 'or', 'rot'];
  const k = R.pick(kinds); const P = 'Gambar manakah yang tepat untuk mengisi tanda tanya?';
  if (k.startsWith('latin')) {
    const kinds3 = R.sample(['circle', 'square', 'triangle', 'diamond', 'star'], 3);
    const fills = k === 'latin1' ? ['solid', 'solid', 'solid'] : R.sample(['empty', 'solid', 'stripe'], 3);
    const ks = R.pick([1, 2]), fs = ks === 1 ? 2 : 1;
    const cell = (r, c) => ({ t: 'sf', k: kinds3[(c + r * ks) % 3], f: fills[(c + r * fs) % 3] });
    const cells = [0, 1, 2].map(r => [0, 1, 2].map(c => render(cell(r, c)))); cells[2][2] = null; const ans = cell(2, 2);
    let ds = [];
    for (const kk of kinds3) for (const ff of ['empty', 'solid', 'stripe']) if (!(kk === ans.k && ff === ans.f)) ds.push({ t: 'sf', k: kk, f: ff });
    ds = R.shuffle(ds).sort((a, b) => ((b.k === ans.k) + (b.f === ans.f)) - ((a.k === ans.k) + (a.f === ans.f)));
    return figQ(R, 'Penalaran matriks', l, matrixSvg(cells), P, ans, ds, k === 'latin1' ? 'Setiap baris dan kolom memuat ketiga bentuk masing-masing sekali.' : 'Setiap baris dan kolom memuat ketiga bentuk DAN ketiga jenis isian (kosong, hitam, arsir) masing-masing sekali. Cari kombinasi yang belum ada di baris 3.');
  }
  if (k === 'countSum' || k === 'countProd') {
    const kk = R.pick(['circle', 'square', 'star']); const b0 = R.pick([1, 2]);
    const val = k === 'countSum' ? (r, c) => b0 + r + c : (r, c) => (r + 1) * (c + 1);
    const cells = [0, 1, 2].map(r => [0, 1, 2].map(c => render({ t: 'count', n: val(r, c), k: kk }))); cells[2][2] = null;
    const n = val(2, 2);
    return figQ(R, 'Penalaran matriks', l, matrixSvg(cells), P, { t: 'count', n, k: kk }, [n - 1, n + 1, n - 2, n + 2, n + 3].filter(x => x > 0).map(x => ({ t: 'count', n: x, k: kk })), `Hitung bentuknya: ${k === 'countSum' ? 'bertambah 1 ke kanan dan ke bawah' : 'nomor baris × nomor kolom'}, jadi ${n}.`);
  }
  if (k === 'rot') {
    const gs = R.sample(GLYPHS, 3), r = R.pick(l === 2 ? [90, -90] : [45, 135, -45]), a0 = R.pick([0, 45, 90, 180]);
    const cell = (R2, C) => ({ t: 'glyph', g: gs[R2], a: a0 + C * r });
    const cells = [0, 1, 2].map(x => [0, 1, 2].map(y => render(cell(x, y)))); cells[2][2] = null; const ans = cell(2, 2);
    const ds = R.shuffle([{ ...ans, m: true }, { t: 'glyph', g: gs[2], a: a0 + r }, { t: 'glyph', g: gs[2], a: a0 + 3 * r }, { t: 'glyph', g: gs[1], a: a0 + 2 * r }, { t: 'glyph', g: gs[2], a: a0 + 2 * r + 180 }]);
    return figQ(R, 'Penalaran matriks', l, matrixSvg(cells), P, ans, ds, `Tiap baris satu bentuk; ke kanan berputar ${rotName(r)} per kolom.`);
  }
  const keys = Object.keys(SEGS); let rows;
  for (let t = 0; t < 400; t++) {
    rows = [0, 1, 2].map(() => { const a = new Set(R.sample(keys, R.pick([2, 3]))), b = new Set(R.sample(keys, R.pick([2, 3]))); const c = k === 'xor' ? new Set([...a, ...b].filter(x => !(a.has(x) && b.has(x)))) : new Set([...a, ...b]); return [a, b, c]; });
    const inter = ([a, b]) => [...a].some(x => b.has(x));
    if (inter(rows[0]) && inter(rows[1]) && inter(rows[2]) && rows.every(r => r[2].size >= 2 && r[2].size <= 5)) break;
  }
  const cells = rows.map(r => r.map(s => render({ t: 'lines', set: [...s] }))); cells[2][2] = null;
  const [a, b, c] = rows[2]; const ans = { t: 'lines', set: [...c] };
  const alt = k === 'xor' ? new Set([...a, ...b]) : new Set([...a, ...b].filter(x => !(a.has(x) && b.has(x))));
  const ds = R.shuffle([{ t: 'lines', set: [...alt] }, { t: 'lines', set: [...a] }, { t: 'lines', set: [...b] }, { t: 'lines', set: [...a].filter(x => b.has(x)) }])
    .concat(keys.filter(x => !c.has(x)).map(x => ({ t: 'lines', set: [...c, x] }))).concat([...c].map(x => ({ t: 'lines', set: [...c].filter(y => y !== x) })));
  return figQ(R, 'Penalaran matriks', l, matrixSvg(cells), P, ans, ds.filter(d => d.set.length), k === 'xor' ? 'Kolom 3 = gabungan garis kolom 1 dan 2, tetapi garis yang ada di keduanya HILANG (cek di baris 1 dan 2).' : 'Kolom 3 = gabungan semua garis kolom 1 dan 2; garis yang ada di keduanya tetap digambar satu kali.');
}


// ------------------------------------------------------------------ FIGURAL KOMPOSIT (banyak aturan sekaligus)
// Satu gambar = bingkai statis (pengecoh) + bentuk utama (berputar, bisa berganti ukuran) + titik hitam & titik putih
// yang bergerak di 8 posisi bingkai. Setiap pilihan jebakan melanggar TEPAT satu aturan.
const P8 = [[-37, -37], [0, -37], [37, -37], [37, 0], [37, 37], [0, 37], [-37, 37], [-37, 0]];
const md8 = x => ((x % 8) + 8) % 8;
const md360 = x => ((x % 360) + 360) % 360;
function comp(s) {
  let o = s.fr ? `<rect x="-37" y="-37" width="74" height="74" fill="none" stroke="${INK}" stroke-width="2.5"/>` : '';
  o += `<g transform="scale(${s.sz === 0 ? 0.5 : 0.85})">${glyph(s.g, s.a, !!s.m)}</g>`;
  if (s.p1 != null) { const [x, y] = P8[s.p1]; o += `<circle cx="${x}" cy="${y}" r="${s.r1 || 6.5}" fill="${INK}"/>`; }
  if (s.p2 != null) { const [x, y] = P8[s.p2]; o += `<circle cx="${x}" cy="${y}" r="${s.r2 || 6.5}" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/>`; }
  if (s.R || s.W) o = `<g transform="rotate(${s.R || 0}) scale(${s.W ? -1 : 1},1)">${o}</g>`;
  return o;
}
const ccanon = s => JSON.stringify({ g: s.g, a: md360(s.a), m: !!s.m, sz: s.sz ?? 1, p1: s.p1 ?? null, p2: s.p2 ?? null, fr: !!s.fr });
function compQ(R, materi, l, svg, prompt, ans, ds, why) {
  const b = base(materi, l, `${prompt}\n\n![soal](${dataUrl(svg)})`, why);
  b.render = st => 'img:' + dataUrl(svgDoc(100, 100, tile(comp(st))));
  return build(R, b, ans, ds, ccanon);
}
const arah = (st, unit) => `${Math.abs(st)} ${unit} ${st > 0 ? 'searah' : 'berlawanan arah'} jarum jam`;
// pilih jebakan: masing-masing melanggar satu aturan, usahakan setiap aturan menyumbang minimal satu jebakan
function pickTraps(R, ans, groups) {
  const seen = new Set([ccanon(ans)]); const out = [];
  const take = c => { const k = ccanon(c); if (!seen.has(k)) { seen.add(k); out.push(c); return true; } return false; };
  for (const g of R.shuffle(groups)) for (const c of R.shuffle(g)) if (take(c)) break;
  for (const c of R.shuffle(groups.flat())) { if (out.length >= 4) break; take(c); }
  return out.slice(0, 4);
}

function serialKomposit(R, l) {
  const g = R.pick(GLYPHS);
  const rs = l === 1 ? R.pick([90, -90]) : l === 2 ? R.pick([45, -45, 90, -90]) : R.pick([45, -45, 135, -135]);
  const s1 = R.pick(l === 1 ? [1, -1] : [1, -1, 2, -2]);
  const use2 = l >= 2, useSz = l === 3 || (l === 2 && R.f() < .4);
  let s2 = use2 ? R.pick([2, -2, 3, -3, 1, -1].filter(x => x !== s1)) : null;
  const a0 = R.int(0, 7) * 45, p10 = R.int(0, 7); let p20 = R.int(0, 7), sz0 = R.int(0, 1);
  const st = i => ({ g, a: a0 + i * rs, p1: md8(p10 + i * s1), p2: use2 ? md8(p20 + i * s2) : null, sz: useSz ? (sz0 + i) % 2 : 1, fr: true });
  const seq = [0, 1, 2, 3, 4].map(st);
  if (use2 && seq.some(x => x.p1 === x.p2)) return null;
  const miss = l === 3 ? R.pick([2, 3, 4]) : l === 2 ? R.pick([3, 4, 4]) : 4;
  const ans = seq[miss];
  const groups = [
    [{ ...ans, a: ans.a + rs }, { ...ans, a: ans.a - rs }, { ...ans, m: true }, { ...ans, a: ans.a - 2 * rs }],
    [{ ...ans, p1: md8(ans.p1 - s1) }, { ...ans, p1: md8(ans.p1 + s1) }, { ...ans, p1: md8(ans.p1 - 2 * s1) }],
  ];
  if (use2) groups.push([{ ...ans, p2: md8(ans.p2 - s2) }, { ...ans, p2: md8(ans.p2 + s2) }, { ...ans, p1: ans.p2, p2: ans.p1 }]);
  if (useSz) groups.push([{ ...ans, sz: 1 - ans.sz }]);
  const traps = pickTraps(R, ans, groups.map(gr => gr.filter(c => c.p1 !== c.p2)));
  if (traps.length < 4) return null;
  const frames = seq.map((x, i) => i === miss ? null : comp(x));
  const shown = miss === 4 ? frames.slice(0, 4).concat([null]) : frames;
  const rules = [`bentuk utama berputar ${rotName(rs)} setiap langkah`, `titik hitam bergeser ${arah(s1, 'posisi')}`];
  if (use2) rules.push(`titik putih bergeser ${arah(s2, 'posisi')}`);
  if (useSz) rules.push('ukuran bentuk utama bergantian besar–kecil');
  const why = `Ada ${rules.length} aturan yang berjalan bersamaan: ${rules.join('; ')}. Bingkai persegi tidak pernah berubah (pengecoh). Lacak satu unsur sampai polanya ketemu, lalu unsur berikutnya. Setiap pilihan salah hanya melanggar satu aturan, jadi cek SEMUA aturan sebelum memilih.`;
  return compQ(R, 'Serial', l, strip(shown), miss === 4 ? 'Gambar manakah yang melanjutkan pola berikut?' : 'Gambar manakah yang tepat untuk mengisi tanda tanya?', ans, traps, why);
}

function analogiKomposit(R, l) {
  const [g1, g2] = R.sample(GLYPHS, 2);
  const T = { r: R.pick(l === 1 ? [90, -90, 180] : [45, -45, 90, -90, 135]), k1: R.pick([1, -1, 2, -2, 3]), m: l >= 2 && R.f() < .45, k2: 0, sz: l === 3 && R.f() < .6 };
  // titik putih bergeser dengan langkahnya sendiri (bukan bertukar tempat: aturan tukar bisa dibaca sebagai dua pergeseran terpisah sehingga ambigu)
  if (l >= 2 && (!T.m || R.f() < .5)) T.k2 = R.pick([1, -1, 2, -2, 3, -3, 4].filter(x => x !== T.k1));
  const apply = (x, t = T) => {
    let y = { ...x, a: x.a + t.r, p1: md8(x.p1 + t.k1) };
    if (t.m) { y.m = !x.m; y.a = -y.a; } // cermin kiri-kanan setelah diputar
    y.p2 = md8(x.p2 + (t.k2 || 0));
    if (t.sz) y.sz = 1 - (x.sz ?? 1);
    return y;
  };
  const mk = g => { const p1 = R.int(0, 7); let p2 = R.int(0, 7); if (p2 === p1) p2 = md8(p1 + 4); return { g, a: R.int(0, 7) * 45, m: false, p1, p2, sz: 1, fr: true }; };
  const A = mk(g1), C = mk(g2); const B = apply(A), D = apply(C);
  if (B.p1 === B.p2 || D.p1 === D.p2) return null;
  const terbalik = l === 3 && R.f() < .4;
  const variants = [{ ...T, r: -T.r }, { ...T, r: T.r + 90 }, { ...T, k1: -T.k1 }, { ...T, k1: T.k1 + 1 }, { ...T, m: !T.m }, { ...T, k2: -T.k2 || 2 }, { ...T, k2: (T.k2 || 0) + 1 }, ...(T.sz ? [{ ...T, sz: false }] : [])];
  // cek ambiguitas posisi titik: semua tafsiran yang menjelaskan A → B (geser masing-masing, putar seluruh susunan, cermin seluruh susunan) harus menghasilkan posisi yang sama di D
  const refl = [i => md8(2 - i), i => md8(6 - i), i => md8(-i), i => md8(4 - i)];
  const hyps = [x => [md8(x.p1 + T.k1), md8(x.p2 + (T.k2 || 0))]];
  for (let k = 0; k < 8; k++) if (md8(A.p1 + k) === B.p1 && md8(A.p2 + k) === B.p2) hyps.push(x => [md8(x.p1 + k), md8(x.p2 + k)]);
  for (const f of refl) if (f(A.p1) === B.p1 && f(A.p2) === B.p2) hyps.push(x => [f(x.p1), f(x.p2)]);
  if (new Set(hyps.map(h => h(C).join(','))).size > 1) return null;
  let ans, traps, svg;
  if (!terbalik) {
    ans = D; traps = pickTraps(R, ans, variants.map(v => [apply(C, v)]).concat([[{ ...B, g: g2 }]]));
    svg = analogSvg(comp(A), comp(B), comp(C));
  } else {
    // ? : B = C : D  → cari A dari B (kebalikan dari aturan)
    ans = A; const inv = v => { // cari x sehingga apply(x, v) = B, dengan mencoba semua kemungkinan
      for (let a = 0; a < 360; a += 45) for (const m of [false, true]) for (let p1 = 0; p1 < 8; p1++) for (let p2 = 0; p2 < 8; p2++) for (const sz of [0, 1]) {
        const x = { g: g1, a, m, p1, p2, sz, fr: true }; if (ccanon(apply(x, v)) === ccanon(B)) return x; }
      return null; };
    traps = pickTraps(R, ans, variants.map(v => [inv(v)].filter(Boolean)).concat([[{ ...D, g: g1 }]]));
    const at = (i, inner) => `<g transform="translate(${i * 144},0)">${tile(inner)}</g>`;
    const sep = (x, t) => `<text x="${x}" y="62" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="${INK}">${t}</text>`;
    svg = svgDoc(532, 100, at(0, QM) + sep(122, ':') + at(1, comp(B)) + sep(266, '=') + at(2, comp(C)) + sep(410, ':') + at(3, comp(D)));
  }
  if (traps.length < 4) return null;
  const rules = [`bentuk utama diputar ${rotName(T.r)}`, `titik hitam bergeser ${arah(T.k1, 'posisi')}`];
  if (T.m) rules.push('bentuk utama dicerminkan kiri-kanan');
  if (T.k2) rules.push(`titik putih bergeser ${arah(T.k2, 'posisi')}`); else rules.push('titik putih tetap di tempatnya');
  if (T.sz) rules.push('ukuran bentuk utama berubah');
  const why = (terbalik ? 'Analogi terbalik: yang dicari gambar pertama, jadi jalankan aturan pasangan kanan (C → D) secara MUNDUR dari gambar kedua. ' : '') +
    `Aturan A → B: ${rules.join('; ')}. Terapkan semuanya ke gambar ketiga. Jebakan umum: lupa salah satu aturan, memutar ke arah yang salah, atau meniru tampilan gambar kedua alih-alih menerapkan aturannya.`;
  return compQ(R, 'Analogi figural', l, svg, terbalik ? 'Hubungan gambar ketiga dengan keempat sama dengan hubungan gambar pertama dengan kedua. Gambar manakah yang tepat untuk posisi pertama?' : 'Hubungan gambar pertama dengan kedua sama dengan hubungan gambar ketiga dengan gambar ...', ans, traps, why);
}

function matriksKomposit(R, l) {
  const gs = R.sample(GLYPHS, 3), rs = R.pick(l === 1 ? [90, -90] : [45, -45, 90, -90]), a0 = R.int(0, 7) * 45;
  const u = R.pick([1, 2]), v = R.pick([1, -1, 2, 3]), p0 = R.int(0, 7);
  const latin = l >= 2; const useSz = l === 3;
  // ukuran mengikuti KOLOM (satu kolom kecil semua) agar bisa dibaca dari setiap bentuk;
  // pola papan catur dulu ambigu karena berimpit dengan susunan diagonal bentuk
  const szCol = R.int(0, 2);
  const cell = (r, c) => ({ g: latin ? gs[(r + c) % 3] : gs[r], a: a0 + c * rs, p1: md8(p0 + r * u + c * v), p2: null, sz: useSz ? (szCol === c ? 0 : 1) : 1, fr: true });
  const mr = l === 3 && R.f() < .5 ? 1 : 2, mc = mr === 1 ? 1 : 2;
  const ans = cell(mr, mc);
  const groups = [
    gs.filter(x => x !== ans.g).map(x => ({ ...ans, g: x })),
    [{ ...ans, a: ans.a - rs }, { ...ans, a: ans.a + rs }, { ...ans, m: true }],
    [{ ...ans, p1: md8(ans.p1 - v) }, { ...ans, p1: md8(ans.p1 + v) }, { ...ans, p1: md8(ans.p1 - u) }],
  ];
  if (useSz) groups.push([{ ...ans, sz: 1 - ans.sz }]);
  const traps = pickTraps(R, ans, groups);
  if (traps.length < 4) return null;
  const cells = [0, 1, 2].map(r => [0, 1, 2].map(c => r === mr && c === mc ? null : comp(cell(r, c))));
  const rules = [latin ? 'tiap baris dan kolom memuat ketiga bentuk utama masing-masing sekali' : 'setiap baris memakai satu bentuk utama', `ke kanan, bentuk utama berputar ${rotName(rs)} per kolom`,
    `titik hitam bergeser ${arah(v, 'posisi')} ke kanan dan ${arah(u, 'posisi')} ke bawah`];
  if (useSz) rules.push(`bentuk utama di kolom ${szCol + 1} selalu kecil, di kolom lain besar`);
  const why = `Aturan: ${rules.join('; ')}. Bingkai tidak berubah. Uji setiap aturan di baris dan kolom yang lengkap, lalu coret pilihan yang melanggar salah satunya.${mr === 1 ? ' Kotak kosong ada di tengah, jadi aturan bisa dicek dari empat arah.' : ''}`;
  return compQ(R, 'Penalaran matriks', l, matrixSvg(cells), 'Gambar manakah yang tepat untuk mengisi tanda tanya?', ans, traps, why);
}

// Ketidaksamaan: empat gambar adalah putaran dari satu susunan yang sama, satu gambar berbeda
function genBeda(R, l) {
  const g = R.pick(GLYPHS); const p1 = R.int(0, 7); let p2 = md8(p1 + R.pick([2, 3, 5, 6]));
  const baseS = { g, a: 0, m: false, p1, p2, sz: 1, fr: false };
  // hanya putaran 90° agar posisi titik di bingkai persegi tetap tepat
  const rots = R.shuffle([0, 90, 180, 270]);
  // putar seluruh susunan: sudut bentuk + posisi titik ikut berputar (90° = 2 posisi)
  const rot = (s, d) => ({ ...s, a: s.a + d, p1: md8(s.p1 + d / 45), p2: md8(s.p2 + d / 45) });
  const kinds = l === 1 ? ['warna', 'posisi'] : l === 2 ? ['posisi', 'cermin', 'ukuranTitik'] : ['cermin', 'ukuranTitik', 'posisiDekat'];
  const k = R.pick(kinds);
  let odd = { ...baseS };
  if (k === 'warna') odd = { ...odd, p1: p2, p2: p1 };
  if (k === 'posisi') odd = { ...odd, p2: md8(p2 + R.pick([2, -2, 4])) };
  if (k === 'posisiDekat') odd = { ...odd, p2: md8(p2 + R.pick([1, -1])) };
  if (k === 'cermin') odd = { ...odd, m: true, p1: md8(-p1 + 2), p2: md8(-p2 + 2) }; // cermin kiri-kanan seluruh susunan
  if (k === 'ukuranTitik') odd = { ...odd, r2: 4 };
  if (odd.p1 === odd.p2) return null;
  const same = rots.map(d => rot(baseS, d));
  const ans = rot(odd, R.pick([0, 90, 180, 270]));
  const key = x => JSON.stringify({ ...JSON.parse(ccanon(x)), r2: x.r2 || 0 });
  const b = base('Ketidaksamaan figural', l, 'Empat gambar berikut mengikuti satu susunan yang sama (hanya diputar). Gambar manakah yang BERBEDA?', '');
  b.render = st => 'img:' + dataUrl(svgDoc(100, 100, tile(comp(st))));
  const why = { warna: 'Pada gambar yang berbeda, posisi titik hitam dan titik putih tertukar.', posisi: 'Pada gambar yang berbeda, jarak titik putih dari titik hitam tidak sama dengan gambar lain.', posisiDekat: 'Pada gambar yang berbeda, titik putih bergeser satu posisi; perbedaannya kecil sehingga perlu dicek posisi relatifnya terhadap titik hitam dan bentuk utama.',
    cermin: 'Gambar yang berbeda adalah hasil PENCERMINAN, bukan putaran. Bentuk yang tidak simetris (bendera, kait, kunci, sepatu) tidak bisa kembali ke bentuk semula hanya dengan diputar.', ukuranTitik: 'Pada gambar yang berbeda, ukuran titik putih lebih kecil. Pembedanya ada di unsur yang tidak mencolok.' }[k];
  b.pembahasan = `${why} Cara cepat: pilih satu unsur patokan (mis. ujung bentuk utama), lalu cek posisi unsur lain relatif terhadapnya di setiap gambar. Cek atribut satu per satu: bentuk, ukuran, warna, posisi, cermin.`;
  return build(R, b, ans, same, key);
}

// ------------------------------------------------------------------ API
function base(materi, l, soal, pembahasan) {
  return { subtes: 'TIU', kelompok: null, materi, tingkat: l, soal, pembahasan, aktif: true };
}
export const GEN_TYPES = {
  berhitung: { materi: 'Berhitung', fn: genBerhitung },
  deret: { materi: 'Deret', fn: genDeret },
  pk: { materi: 'Perbandingan kuantitatif', fn: genPK },
  cerita: { materi: 'Soal cerita', fn: genCerita },
  silogisme: { materi: 'Silogisme', fn: genSilogisme },
  serial: { materi: 'Serial', fn: genSerial },
  analogi: { materi: 'Analogi figural', fn: genAnalogi },
  matriks: { materi: 'Penalaran matriks', fn: genMatriks },
  analitis: { materi: 'Analitis', fn: (R, l) => genAnalitis(R, l, build, base) },
  induktif: { materi: 'Penalaran induktif', fn: (R, l) => genInduktif(R, l, build, base) },
  // tipe baru dipisah kuncinya agar soal lama (yang tersimpan di riwayat) tetap tampil sama
  serialk: { materi: 'Serial', fn: serialKomposit, w: 0.6 },
  analogik: { materi: 'Analogi figural', fn: analogiKomposit, w: 0.6 },
  matriksk: { materi: 'Penalaran matriks', fn: matriksKomposit, w: 0.6 },
  beda: { materi: 'Ketidaksamaan figural', fn: genBeda },
  induktif2: { materi: 'Penalaran induktif', fn: (R, l) => genInduktif2(R, l, build, base), w: 0.45 },
  aturan: { materi: 'Silogisme', fn: genAturan, w: 0.2 },
};
// materi → tipe utama (dipakai untuk mengecek materi punya generator)
export const GEN_BY_MATERI = {};
const GEN_CHOICES = {};
for (const [t, v] of Object.entries(GEN_TYPES)) { GEN_BY_MATERI[v.materi] ||= t; (GEN_CHOICES[v.materi] ||= []).push([t, v.w ?? 1]); }
function pickType(materi) {
  const ch = GEN_CHOICES[materi]; if (!ch) return null;
  // tipe berbobot w (<1) dipilih dengan peluang w; sisanya tipe utama
  const extra = ch.filter(([, w]) => w < 1); const r = Math.random(); let acc = 0;
  for (const [t, w] of extra) { acc += w * (1 - acc); if (r < acc) return t; }
  return ch.find(([, w]) => w >= 1)?.[0] || ch[0][0];
}
export const genId = g => `g-${g.t}-${g.l}-${g.s}`;
const cache = new Map();

// Bangun satu soal dari spesifikasi {t, l, s}. Hasil di-cache.
export function generate(g) {
  const id = genId(g);
  if (cache.has(id)) return cache.get(id);
  const T = GEN_TYPES[g.t]; if (!T) return null;
  let q = null; let s = g.s;
  for (let i = 0; i < 30 && !q; i++) { q = T.fn(rng(s), g.l); s += 7919; }
  if (!q) return null;
  q.id = id; q.kode = id.toUpperCase(); q.gen = { t: g.t, l: g.l, s: g.s };
  cache.set(id, q);
  return q;
}
export function genFromId(id) {
  const m = /^g-([a-z]+)-(\d)-(\d+)$/.exec(String(id)); if (!m) return null;
  return generate({ t: m[1], l: Number(m[2]), s: Number(m[3]) });
}
export function newSeed() { return Math.floor(Math.random() * 2 ** 31); }
export function makeGen(materi, level, seed = newSeed()) {
  const t = pickType(materi); if (!t) return null;
  return generate({ t, l: Math.max(1, Math.min(3, level)), s: seed });
}
