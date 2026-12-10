// Lapisan data. Dua implementasi dengan antarmuka yang sama:
//  - SupabaseBackend: dipakai bila CONFIG.SUPABASE_URL terisi
//  - DemoBackend: data di localStorage (untuk mencoba aplikasi tanpa server)
import { CONFIG } from './config.js';

const BANK_KEY = 'cpns_bank_v1';
const PENDING_KEY = 'cpns_pending_v1';

export function isDemo() { return !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_KEY; }

export function usernameToEmail(username) {
  const u = String(username || '').trim().toLowerCase();
  const base = CONFIG.EMAIL_BASE || 'admin@gmail.com';
  const [local, domain] = base.split('@');
  return `${local}+${u}@${domain}`;
}

export function validUsername(u) { return /^[a-z0-9_.]{3,20}$/.test(u); }
export function validPin(p) { return /^[0-9]{6}$/.test(p); }

function cacheBank(bank) {
  try { localStorage.setItem(BANK_KEY, JSON.stringify({ ts: Date.now(), ...bank })); } catch (e) { console.warn('cache bank gagal', e); }
}
export function cachedBank() {
  try { return JSON.parse(localStorage.getItem(BANK_KEY) || 'null'); } catch { return null; }
}
export function clearBankCache() { localStorage.removeItem(BANK_KEY); }

function friendlyError(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e);
  if (/Invalid login credentials/i.test(m)) return 'Username atau PIN salah';
  if (/already registered|already been registered|duplicate key.*username/i.test(m)) return 'Username sudah dipakai';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Tidak ada koneksi internet';
  if (/Email not confirmed/i.test(m)) return 'Akun belum aktif: matikan "Confirm email" di pengaturan Supabase';
  return m;
}

// ---------------------------------------------------------------------
// SUPABASE
// ---------------------------------------------------------------------
class SupabaseBackend {
  constructor(lib) {
    this.lib = lib;
    this.sb = lib.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cpns-auth' },
    });
    this.demo = false;
  }

  async _all(build) {
    const size = 1000; let from = 0; const out = [];
    for (;;) {
      const { data, error } = await build().range(from, from + size - 1);
      if (error) throw error;
      out.push(...data);
      if (data.length < size) break;
      from += size;
    }
    return out;
  }

  async currentUser() {
    const { data } = await this.sb.auth.getSession();
    if (!data.session) return null;
    return this._profile(data.session.user.id);
  }

  async _profile(id) {
    const { data, error } = await this.sb.from('profiles').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(friendlyError(error));
    return data;
  }

  async login(username, pin) {
    const { data, error } = await this.sb.auth.signInWithPassword({ email: usernameToEmail(username), password: pin });
    if (error) throw new Error(friendlyError(error));
    const p = await this._profile(data.user.id);
    if (!p) throw new Error('Profil tidak ditemukan. Hubungi admin.');
    return p;
  }

  async logout() { await this.sb.auth.signOut(); }

  async loadBank(force = false) {
    const c = cachedBank();
    if (!force && c && Date.now() - c.ts < 6 * 3600 * 1000) return c;
    try {
      const questions = await this._all(() => this.sb.from('questions').select('*').eq('aktif', true).order('id'));
      const modules = await this._all(() => this.sb.from('modules').select('*').eq('aktif', true).order('urutan'));
      const bank = { questions, modules };
      cacheBank(bank);
      return { ts: Date.now(), ...bank };
    } catch (e) {
      if (c) return c; // offline: pakai cache
      throw new Error(friendlyError(e));
    }
  }

  async history(userId) {
    const attempts = await this._all(() => this.sb.from('attempts').select('*').eq('user_id', userId).order('finished_at', { ascending: true }));
    const answers = await this._all(() => this.sb.from('answers')
      .select('attempt_id,question_id,jawaban,benar,skor,waktu_detik,ragu,created_at,subtes,materi,tingkat,gen').eq('user_id', userId).order('id'));
    let modprog = [];
    try { modprog = await this._all(() => this.sb.from('module_progress').select('*').eq('user_id', userId)); } catch (e) { console.warn('module_progress', e); }
    return { attempts, answers, modprog };
  }

  async saveModuleProgress(userId, rec) {
    const row = { user_id: userId, kode: rec.kode, read_at: rec.read_at || null, kuis_skor: rec.kuis_skor ?? null, kuis_at: rec.kuis_at || null, updated_at: new Date().toISOString() };
    const { error } = await this.sb.from('module_progress').upsert(row, { onConflict: 'user_id,kode' });
    if (error) throw new Error(friendlyError(error));
  }

  async submitAttempt(attempt, answers) {
    const { data, error } = await this.sb.rpc('submit_attempt', { p_attempt: attempt, p_answers: answers });
    if (error) throw new Error(friendlyError(error));
    return data;
  }

  async updateMe(id, patch) {
    const { error } = await this.sb.from('profiles').update(patch).eq('id', id);
    if (error) throw new Error(friendlyError(error));
  }

  async changeMyPin(pin) {
    const { error } = await this.sb.auth.updateUser({ password: pin });
    if (error) throw new Error(friendlyError(error));
  }

  // ---- admin
  async adminOverview() {
    const { data, error } = await this.sb.rpc('admin_overview');
    if (error) throw new Error(friendlyError(error));
    return data;
  }

  async createUser({ username, full_name, pin, role }) {
    const tmp = this.lib.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'cpns-tmp' },
    });
    const { data, error } = await tmp.auth.signUp({
      email: usernameToEmail(username), password: pin, options: { data: { username, full_name } },
    });
    if (error) throw new Error(friendlyError(error));
    if (!data.user || (data.user.identities && data.user.identities.length === 0)) throw new Error('Username sudah dipakai');
    const patch = { approved: true, full_name };
    if (role === 'coadmin') patch.role = 'coadmin';
    const { error: e2 } = await this.sb.from('profiles').update(patch).eq('id', data.user.id);
    if (e2) throw new Error(friendlyError(e2));
    return data.user.id;
  }

  async updateProfile(id, patch) {
    const { error } = await this.sb.from('profiles').update(patch).eq('id', id);
    if (error) throw new Error(friendlyError(error));
  }

  async resetPin(id, pin) {
    const { error } = await this.sb.rpc('admin_reset_pin', { p_user: id, p_pin: pin });
    if (error) throw new Error(friendlyError(error));
  }

  async deleteUser(id) {
    const { error } = await this.sb.rpc('admin_delete_user', { p_user: id });
    if (error) throw new Error(friendlyError(error));
  }

  async allQuestions() {
    return this._all(() => this.sb.from('questions').select('*').order('id'));
  }

  // ---- laporan soal
  async reportQuestion(rec) {
    const { error } = await this.sb.from('question_reports').insert(rec);
    if (error) throw new Error(friendlyError(error));
  }
  async listReports() {
    const { data, error } = await this.sb.from('question_reports').select('*').order('created_at', { ascending: false }).limit(300);
    if (error) throw new Error(friendlyError(error));
    const { data: ps } = await this.sb.from('profiles').select('id,username,full_name');
    const pm = new Map((ps || []).map(p => [p.id, p]));
    return (data || []).map(r => ({ ...r, pelapor: pm.get(r.user_id)?.username || '?' }));
  }
  async updateReport(id, patch) {
    const { error } = await this.sb.from('question_reports').update(patch).eq('id', id);
    if (error) throw new Error(friendlyError(error));
  }
  async setQuestionActive(id, aktif) {
    const { error } = await this.sb.from('questions').update({ aktif }).eq('id', id);
    if (error) throw new Error(friendlyError(error));
  }
  async questionById(id) {
    const { data, error } = await this.sb.from('questions').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(friendlyError(error));
    return data;
  }

  async saveQuestion(q) {
    const row = { ...q }; delete row.created_at;
    const req = row.id ? this.sb.from('questions').update(row).eq('id', row.id) : this.sb.from('questions').insert(row);
    const { error } = await req;
    if (error) throw new Error(friendlyError(error));
  }

  async uploadImages(files, onProgress) {
    let n = 0; const failed = [];
    for (const f of files) {
      const type = f.type || (/\.svg$/i.test(f.name) ? 'image/svg+xml' : 'application/octet-stream');
      const { error } = await this.sb.storage.from('soal').upload(f.name, f, { upsert: true, contentType: type, cacheControl: '31536000' });
      if (error) failed.push(`${f.name}: ${friendlyError(error)}`); else n++;
      onProgress && onProgress(n + failed.length, files.length);
    }
    return { n, failed };
  }

  async importQuestions(rows) {
    let n = 0;
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const { error } = await this.sb.from('questions').upsert(chunk, { onConflict: 'kode' });
      if (error) throw new Error(friendlyError(error));
      n += chunk.length;
    }
    return n;
  }
}

// ---------------------------------------------------------------------
// DEMO (localStorage)
// ---------------------------------------------------------------------
const DEMO_KEY = 'cpns_demo_db_v1';
class DemoBackend {
  constructor() { this.demo = true; }

  _db() {
    let db = null;
    try { db = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null'); } catch {}
    if (!db) {
      const now = new Date().toISOString();
      db = {
        users: [
          { id: 'u-owner', username: 'falda', pin: '123456', full_name: 'Falda (Admin Utama)', role: 'owner', approved: true, created_at: now, target_date: CONFIG.SKD_START },
          { id: 'u-demo', username: 'demo', pin: '111111', full_name: 'Pengguna Demo', role: 'user', approved: true, created_at: now, target_date: CONFIG.SKD_START },
        ],
        attempts: [], answers: [], session: null, extraQuestions: [], editedQuestions: {},
      };
      this._save(db);
    }
    return db;
  }
  _save(db) { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); }
  _pub(u) { if (!u) return null; const { pin, ...rest } = u; return rest; }
  _me() { const db = this._db(); return db.users.find(u => u.id === db.session) || null; }
  _requireAdmin() { const m = this._me(); if (!m || !['owner', 'coadmin'].includes(m.role)) throw new Error('Khusus admin'); return m; }

  async currentUser() { return this._pub(this._me()); }
  async login(username, pin) {
    const db = this._db();
    const u = db.users.find(x => x.username === String(username).toLowerCase() && x.pin === pin);
    if (!u) throw new Error('Username atau PIN salah');
    db.session = u.id; this._save(db); return this._pub(u);
  }
  async logout() { const db = this._db(); db.session = null; this._save(db); }

  async _seed() {
    if (!this._seedCache) {
      const [questions, modules] = await Promise.all([
        fetch('data/questions.json').then(r => r.json()),
        fetch('data/modules.json').then(r => r.json()),
      ]);
      this._seedCache = { questions, modules };
    }
    return this._seedCache;
  }
  async _questions() {
    const db = this._db(); const s = await this._seed();
    const base = s.questions.map(q => db.editedQuestions[q.id] || q);
    return base.concat(db.extraQuestions);
  }
  async loadBank() {
    const s = await this._seed();
    const questions = (await this._questions()).filter(q => q.aktif !== false);
    return { ts: Date.now(), questions, modules: s.modules };
  }
  async history(userId) {
    const db = this._db();
    return { attempts: db.attempts.filter(a => a.user_id === userId), answers: db.answers.filter(a => a.user_id === userId),
      modprog: (db.modprog || []).filter(m => m.user_id === userId) };
  }
  async saveModuleProgress(userId, rec) {
    const db = this._db(); db.modprog = (db.modprog || []).filter(m => !(m.user_id === userId && m.kode === rec.kode));
    db.modprog.push({ ...rec, user_id: userId }); this._save(db);
  }
  async submitAttempt(attempt, answers) {
    const db = this._db(); const me = this._me(); if (!me) throw new Error('Belum login');
    const id = 'a-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    const fin = attempt.finished_at || new Date().toISOString();
    db.attempts.push({ ...attempt, id, user_id: me.id, finished_at: fin });
    answers.forEach(a => db.answers.push({ ...a, attempt_id: id, user_id: me.id, created_at: fin }));
    const u = db.users.find(x => x.id === me.id); u.last_active = new Date().toISOString();
    this._save(db); return id;
  }
  async updateMe(id, patch) {
    const db = this._db(); const u = db.users.find(x => x.id === id);
    ['full_name', 'target_date', 'program_start'].forEach(k => { if (k in patch) u[k] = patch[k]; });
    this._save(db);
  }
  async changeMyPin(pin) { const db = this._db(); const u = db.users.find(x => x.id === db.session); u.pin = pin; this._save(db); }

  async adminOverview() {
    this._requireAdmin();
    const db = this._db(); const qs = await this._questions(); const qmap = new Map(qs.map(q => [q.id, q]));
    const weekAgo = Date.now() - 7 * 864e5;
    return db.users.map(u => {
      const at = db.attempts.filter(a => a.user_id === u.id);
      const an = db.answers.filter(a => a.user_id === u.id);
      const by = s => an.filter(a => (a.subtes || qmap.get(a.question_id)?.subtes) === s);
      const acc = arr => arr.length ? Math.round(1000 * arr.filter(a => a.benar).length / arr.length) / 10 : null;
      const tk = by('TKP');
      const tos = at.filter(a => a.mode === 'tryout');
      return {
        id: u.id, username: u.username, full_name: u.full_name, role: u.role, approved: u.approved,
        created_at: u.created_at, last_active: u.last_active || null,
        sesi: at.length, soal_dikerjakan: an.length, akurasi_twk: acc(by('TWK')), akurasi_tiu: acc(by('TIU')),
        rata_tkp: tk.length ? Math.round(100 * tk.reduce((s, a) => s + a.skor, 0) / tk.length) / 100 : null,
        tryout_terakhir: tos.length ? tos[tos.length - 1].total : null,
        tryout_terbaik: tos.length ? Math.max(...tos.map(t => t.total)) : null,
        modul_tuntas: (db.modprog || []).filter(m => m.user_id === u.id && m.kuis_skor >= 80).length,
        hari_aktif_7: new Set(at.filter(a => new Date(a.finished_at) > weekAgo).map(a => a.finished_at.slice(0, 10))).size,
      };
    });
  }
  async createUser({ username, full_name, pin, role }) {
    const me = this._requireAdmin(); const db = this._db();
    if (db.users.some(u => u.username === username)) throw new Error('Username sudah dipakai');
    if (role === 'coadmin' && me.role !== 'owner') throw new Error('Hanya admin utama yang boleh membuat co-admin');
    const id = 'u-' + Date.now();
    db.users.push({ id, username, pin, full_name, role: role === 'coadmin' ? 'coadmin' : 'user', approved: true, created_at: new Date().toISOString(), target_date: CONFIG.SKD_START });
    this._save(db); return id;
  }
  async updateProfile(id, patch) {
    const me = this._requireAdmin(); const db = this._db(); const u = db.users.find(x => x.id === id);
    if ('role' in patch && me.role !== 'owner') throw new Error('Hanya admin utama yang boleh mengubah peran');
    if (u.role === 'owner' && (patch.role && patch.role !== 'owner' || patch.approved === false)) throw new Error('Akun owner tidak bisa diturunkan');
    if (me.role === 'coadmin' && u.role !== 'user' && u.id !== me.id) throw new Error('Co-admin hanya boleh mengelola akun user');
    Object.assign(u, patch); this._save(db);
  }
  async resetPin(id, pin) {
    const me = this._requireAdmin(); const db = this._db(); const u = db.users.find(x => x.id === id);
    if (me.role === 'coadmin' && u.role !== 'user') throw new Error('Co-admin hanya boleh reset PIN akun user');
    u.pin = pin; this._save(db);
  }
  async deleteUser(id) {
    const me = this._requireAdmin(); if (me.role !== 'owner') throw new Error('Khusus admin utama');
    if (id === me.id) throw new Error('Tidak bisa menghapus akun sendiri');
    const db = this._db();
    db.users = db.users.filter(u => u.id !== id);
    db.attempts = db.attempts.filter(a => a.user_id !== id);
    db.answers = db.answers.filter(a => a.user_id !== id);
    this._save(db);
  }
  async allQuestions() { return this._questions(); }
  async uploadImages() { throw new Error('Mode demo: gambar dibaca dari folder data/img, unggah hanya tersedia setelah terhubung ke Supabase'); }
  async reportQuestion(rec) {
    const db = this._db(); const me = this._me(); if (!me) throw new Error('Belum login');
    db.reports = db.reports || []; db.reports.unshift({ ...rec, id: Date.now(), user_id: me.id, status: 'baru', created_at: new Date().toISOString() }); this._save(db);
  }
  async listReports() {
    this._requireAdmin(); const db = this._db();
    return (db.reports || []).map(r => ({ ...r, pelapor: db.users.find(u => u.id === r.user_id)?.username || '?' }));
  }
  async updateReport(id, patch) {
    this._requireAdmin(); const db = this._db(); db.reports = (db.reports || []).map(r => r.id === id ? { ...r, ...patch } : r); this._save(db);
  }
  async setQuestionActive(id, aktif) {
    const q = (await this._questions()).find(x => x.id === id); if (!q) throw new Error('Soal tidak ditemukan');
    await this.saveQuestion({ ...q, aktif });
  }
  async questionById(id) { return (await this._questions()).find(x => x.id === id) || null; }
  async saveQuestion(q) {
    this._requireAdmin(); const db = this._db(); const s = await this._seed();
    if (q.id && s.questions.some(x => x.id === q.id)) db.editedQuestions[q.id] = q;
    else if (q.id) db.extraQuestions = db.extraQuestions.map(x => x.id === q.id ? q : x);
    else db.extraQuestions.push({ ...q, id: 100000 + db.extraQuestions.length + 1 });
    this._save(db); clearBankCache();
  }
  async importQuestions(rows) {
    this._requireAdmin(); const all = await this._questions();
    for (const r of rows) {
      const ex = all.find(q => q.kode && q.kode === r.kode);
      await this.saveQuestion(ex ? { ...ex, ...r, id: ex.id } : r);
    }
    return rows.length;
  }
}

// ---------------------------------------------------------------------
export async function createBackend() {
  if (isDemo()) return new DemoBackend();
  const lib = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  return new SupabaseBackend(lib);
}

// Antrean offline: sesi yang gagal terkirim disimpan lalu dikirim ulang
export function queuePending(item) {
  const q = getPending(); q.push(item); localStorage.setItem(PENDING_KEY, JSON.stringify(q));
}
export function getPending() { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch { return []; } }
export async function flushPending(backend) {
  const q = getPending(); if (!q.length) return 0;
  const left = []; let sent = 0;
  for (const it of q) {
    try { await backend.submitAttempt(it.attempt, it.answers); sent++; } catch { left.push(it); }
  }
  localStorage.setItem(PENDING_KEY, JSON.stringify(left));
  return sent;
}
