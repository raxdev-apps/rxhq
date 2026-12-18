/**
 * RXDEV1 spomin: shranjuje samo teme in obiske, nikoli besedila vprašanj.
 * Lokalno v localStorage (isti izvor raxdev-apps.github.io = deljeno med vsemi aplikacijami),
 * po prijavi z Google pa še v Supabase (tabela rx_memory, ena vrstica na uporabnika).
 */
import { getSupabaseClient } from './supabase';

const KEY = 'rx_memory_v1';
const MAX_TOPICS = 40;
const MAX_NOTES = 25;
const MAX_NOTE_LEN = 200;

export interface RxMemory {
  v: 1;
  name?: string;
  firstSeen: number;
  lastSeen: number;
  visits: number;
  apps: Record<string, { n: number; t: number }>;
  topics: Record<string, number>;
  lastApp?: string;
  questions: number;
  /** Dejstva, ki jih uporabnik izrecno naroči ("zapomni si ..."), samo ob prijavi. */
  notes?: Array<{ t: string; at: number }>;
}

const TOPIC_WORDS: Array<[string, RegExp]> = [
  ['spletna stran', /spletn|website|web ?stran|landing/i],
  ['cena in naročilo', /cen[aeo]|stane|stro[sš]ek|price|cost|naro[cč]i|order|ponudb/i],
  ['igre', /\bigr[aeo]|game|casino|tycoon|ratescape|life ?path|simulator/i],
  ['finance', /financ|denar|invest|vlag|money|budget|prora[cč]un|ratescape/i],
  ['aplikacije', /aplikacij|\bapp\b|pwa|mobil/i],
  ['RXHQ', /rxhq|bothq|pisarn|agent|office/i],
  ['kuhanje', /kuhan|recept|chef|cook|recipe/i],
  ['šport', /[sš]port|bet|tips|goldenleaves|edge/i],
  ['nagrade in RX', /\brx\b|energij|energy|diamant|diamond|koda|code|nagrad|reward/i],
  ['sodelovanje', /sodelov|partner|referral|priporo[cč]|popust|discount/i],
];

const nowMs = () => Date.now();
const empty = (): RxMemory => ({ v: 1, firstSeen: nowMs(), lastSeen: nowMs(), visits: 0, apps: {}, topics: {}, questions: 0 });

let mem: RxMemory = empty();
let userId: string | null = null;
let pushTimer: number | undefined;

function load(): void {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.v === 1) mem = { ...empty(), ...p };
    }
  } catch { /* ignore */ }
}
function save(): void {
  try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignore */ }
  schedulePush();
}
load();

function merge(a: RxMemory, b: RxMemory): RxMemory {
  const out: RxMemory = empty();
  out.name = a.name || b.name;
  out.firstSeen = Math.min(a.firstSeen || nowMs(), b.firstSeen || nowMs());
  out.lastSeen = Math.max(a.lastSeen || 0, b.lastSeen || 0);
  out.visits = Math.max(a.visits || 0, b.visits || 0);
  out.questions = Math.max(a.questions || 0, b.questions || 0);
  out.lastApp = (a.lastSeen || 0) >= (b.lastSeen || 0) ? a.lastApp || b.lastApp : b.lastApp || a.lastApp;
  for (const src of [a, b]) {
    for (const [k, v] of Object.entries(src.apps || {})) {
      const c = out.apps[k];
      out.apps[k] = { n: Math.max(c?.n || 0, v.n || 0), t: Math.max(c?.t || 0, v.t || 0) };
    }
    for (const [k, v] of Object.entries(src.topics || {})) out.topics[k] = Math.max(out.topics[k] || 0, v || 0);
  }
  const seen = new Set<string>();
  out.notes = [...(a.notes || []), ...(b.notes || [])]
    .sort((x, y) => x.at - y.at)
    .filter((n) => { const k = n.t.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(-MAX_NOTES);
  return out;
}

function schedulePush(): void {
  if (!userId) return;
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => { void push(); }, 2500);
}
async function push(): Promise<void> {
  if (!userId) return;
  try {
    await getSupabaseClient().from('rx_memory').upsert({ user_id: userId, data: mem, updated_at: new Date().toISOString() });
  } catch { /* tabela morda še ne obstaja: lokalni spomin dela naprej */ }
}

export const rxMemory = {
  get(): RxMemory { return mem; },
  isReturning(): boolean { return mem.visits > 1 || mem.questions > 0; },
  recordVisit(appId: string): void {
    const a = mem.apps[appId] || { n: 0, t: 0 };
    mem.apps[appId] = { n: a.n + 1, t: nowMs() };
    mem.visits += 1;
    mem.lastSeen = nowMs();
    mem.lastApp = appId;
    save();
  },
  recordQuestion(text: string): void {
    mem.questions += 1;
    mem.lastSeen = nowMs();
    for (const [name, re] of TOPIC_WORDS) if (re.test(text)) mem.topics[name] = (mem.topics[name] || 0) + 1;
    const keys = Object.keys(mem.topics);
    if (keys.length > MAX_TOPICS) {
      keys.sort((x, y) => mem.topics[x] - mem.topics[y]).slice(0, keys.length - MAX_TOPICS).forEach((k) => delete mem.topics[k]);
    }
    save();
  },
  topTopics(n = 3): string[] {
    return Object.entries(mem.topics).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
  },
  /** Zadnja aplikacija, ki NI trenutna. */
  otherLastApp(current: string): string | undefined {
    const e = Object.entries(mem.apps).filter(([k]) => k !== current).sort((a, b) => b[1].t - a[1].t)[0];
    return e?.[0];
  },
  appsCount(): number { return Object.keys(mem.apps).length; },
  setName(name?: string): void {
    if (name && name !== mem.name) { mem.name = name; save(); }
  },
  /** Ob prijavi: združi z oblakom in nato naprej sinhroniziraj. */
  async attachUser(id: string, name?: string): Promise<void> {
    userId = id;
    if (name) mem.name = name;
    try {
      const { data } = await getSupabaseClient().from('rx_memory').select('data').eq('user_id', id).maybeSingle();
      if (data && (data as any).data && (data as any).data.v === 1) mem = merge(mem, (data as any).data as RxMemory);
    } catch { /* ignore */ }
    save();
    void push();
  },
  isSignedIn(): boolean { return Boolean(userId); },
  notes(): string[] { return (mem.notes || []).map((n) => n.t); },
  addNote(text: string): boolean {
    if (!userId) return false;
    const t = text.trim().replace(/\s+/g, ' ').replace(/^(da|that)\s+/i, '').slice(0, MAX_NOTE_LEN);
    if (!t) return false;
    const list = (mem.notes || []).filter((n) => n.t.toLowerCase() !== t.toLowerCase());
    list.push({ t, at: nowMs() });
    mem.notes = list.slice(-MAX_NOTES);
    for (const [name, re] of TOPIC_WORDS) if (re.test(t)) mem.topics[name] = (mem.topics[name] || 0) + 2;
    save();
    return true;
  },
  removeNote(text: string): number {
    const q = text.trim().toLowerCase();
    const before = (mem.notes || []).length;
    mem.notes = (mem.notes || []).filter((n) => !n.t.toLowerCase().includes(q));
    const removed = before - mem.notes.length;
    if (removed) save();
    return removed;
  },
  /** Ob odjavi: osebne zapiske odstranimo iz brskalnika (ostanejo v računu). */
  detachUser(): void {
    userId = null;
    if (mem.notes && mem.notes.length) {
      mem.notes = [];
      try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignore */ }
    }
  },
  async forget(): Promise<void> {
    window.clearTimeout(pushTimer);
    const id = userId;
    mem = empty();
    try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
    if (id) {
      try { await getSupabaseClient().from('rx_memory').delete().eq('user_id', id); } catch { /* ignore */ }
    }
  },
};
