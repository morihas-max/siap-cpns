// State global aplikasi
import { analyze } from './analysis.js';

export const S = {
  backend: null,
  me: null,
  bank: { questions: [], modules: [] },
  history: { attempts: [], answers: [] },
  an: null,
  lastResult: null,
};

export function isAdmin() { return S.me && ['owner', 'coadmin'].includes(S.me.role); }
export function isOwner() { return S.me && S.me.role === 'owner'; }

export function reanalyze() { S.an = analyze(S.bank, S.history); return S.an; }

export async function reloadHistory() {
  if (!S.me) return;
  S.history = await S.backend.history(S.me.id);
  reanalyze();
}

export async function reloadBank(force = false) {
  S.bank = await S.backend.loadBank(force);
  reanalyze();
}

export function modulesFor(subtes, materi) {
  return S.bank.modules.filter(m => m.subtes === subtes && m.materi === materi);
}
