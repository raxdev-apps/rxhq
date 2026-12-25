/**
 * Aktivne minute igralca. Šteje jih strežnik (rx_activity_ping): največ ena na minuto za cel račun.
 * V drugih RAXDEV igrah pošilja skupni rx-cloud.js, tukaj RXHQ sam. Poročilo in nagrado vrne rx_activity_report.
 */
import { useSyncExternalStore } from 'react';
import { getSupabaseClient } from './supabase';

export const ACTIVITY_OPEN_EVENT = 'rxhq:activity-open';
/** Samo za prikaz; nagrado vedno izračuna strežnik. */
export const ACTIVITY_TIERS: ReadonlyArray<readonly [number, number]> = [[10, 20_000], [30, 60_000], [60, 120_000], [120, 220_000]];
export const ACTIVITY_APP_BONUS = 10_000;

export interface ActivityDay { minutes: number; apps: Record<string, number>; reward: number; claimed: number }
export interface ActivityReport { open: number; got: number; today?: ActivityDay; yesterday?: ActivityDay }

const REF_KEY = 'rxhq_activity_ref';

/** Skupna nagrada za minute dneva; po dveh urah za vsako uro še 50.000. Na strežniku velja ista lestvica (rx_activity_reward). */
export function nagradaZaMinute(min: number, igre = 0): number {
  let r = 0;
  for (const [m, v] of ACTIVITY_TIERS) if (min >= m) r = v;
  if (min >= 120) r += Math.floor((min - 120) / 60) * 50_000;
  return r + Math.min(3, igre) * ACTIVITY_APP_BONUS;
}
/* Zaščita pred avtoklikarji. Prvi dve uri ni preverjanja. Potem minuta šteje samo, če je bil v zadnjih petih minutah
   pravi napredek, in če igralec na vsake pol ure odgovori na vprašanje »Si še tu?«. Brez odgovora se štetje samo ustavi.
   V objavljeni igri mora isto pravilo veljati na strežniku (rx_activity_ping), ker brskalnik sam ni dokaz. */
export const VARNO_DO = 120, NAPREDEK_VELJA = 5, VPRASAJ_NA = 30;
export const SI_TU_EVENT = 'rxhq-si-se-tu';
export function minutaSteje(min: number, odNapredka: number, potrjeno: number): 'da' | 'ne' | 'vprasaj' {
  if (min < VARNO_DO) return 'da';
  if (min - Math.max(VARNO_DO, potrjeno) >= VPRASAJ_NA) return 'vprasaj';
  return odNapredka < NAPREDEK_VELJA ? 'da' : 'ne';
}
let odNapredka = 0;
/** Pokliče se ob nadgradnji, oddanem naročilu, opravljenem predlogu in podobnem, ne ob navadnem dotiku. */
let zadnjiNapredek = 0, zadnjiDotik = 0;
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { if (e.isTrusted) zadnjiDotik = Date.now(); }, { capture: true, passive: true });
/** Igralec je tu in napreduje: dotik v zadnjih dveh minutah in pravi napredek v zadnjih petih. Takrat linija dela dvakrat hitreje. */
export const igralecNapreduje = () => document.visibilityState === 'visible' && Date.now() - zadnjiDotik < 120_000 && Date.now() - zadnjiNapredek < 300_000;
export const oznaciNapredek = () => { odNapredka = 0; zadnjiNapredek = Date.now(); (window as { RXCloud?: { progress?: () => void } }).RXCloud?.progress?.(); };

/* Zasebni preizkus nima prijave: minute šteje kar naprava, da se nagrade vidijo. V objavljeni igri tega ni. */
const TEST = Boolean(import.meta.env.VITE_RX_THEME_TEST), TEST_KEY = 'rxhq_test_minute';
interface TestDan { d: string; m: number; p: number; v: number }
function beriTest(): TestDan {
  const d = new Date().toISOString().slice(0, 10);
  try { const x = JSON.parse(localStorage.getItem(TEST_KEY) || 'null'); if (x?.d === d) return { v: 0, ...x }; } catch { /* brez shrambe */ }
  return { d, m: 0, p: 0, v: 0 };
}
const pisiTest = (j: TestDan) => { try { localStorage.setItem(TEST_KEY, JSON.stringify(j)); } catch { /* brez shrambe */ } };
function testStanje(prevzemi = false): ActivityReport {
  const j = beriTest(), r = nagradaZaMinute(j.m), open = Math.max(0, r - j.p);
  if (prevzemi) { j.p = r; pisiTest(j); }
  return { open: prevzemi ? 0 : open, got: prevzemi ? open : 0, today: { minutes: j.m, apps: { rxhq: j.m }, reward: r, claimed: j.p } };
}
export function testMinute(n: number) {
  const j = beriTest(); let vprasaj = false;
  for (let k = 0; k < n && !vprasaj; k++) {
    const s = minutaSteje(j.m, odNapredka, j.v);
    if (s === 'da') j.m++;
    odNapredka++;
    vprasaj = s === 'vprasaj';
  }
  pisiTest(j);
  if (vprasaj) window.dispatchEvent(new Event(SI_TU_EVENT));
}
export function semTu() { const j = beriTest(); j.v = j.m; pisiTest(j); odNapredka = 0; }

async function report(ref?: string): Promise<ActivityReport | null> {
  if (TEST) return testStanje(Boolean(ref));
  try {
    const { data, error } = await getSupabaseClient().rpc('rx_activity_report', { p_ref: ref ?? null });
    return error || !data ? null : (data as ActivityReport);
  } catch {
    return null;
  }
}

/** Zadnje znano poročilo: okno Nagrade ga bere sproti, nalaga ga ActivityReport. */
let zadnje: ActivityReport | null = null;
const poslusa = new Set<() => void>();
export const objaviPorocilo = (r: ActivityReport | null) => { zadnje = r; poslusa.forEach((f) => f()); };
export const usePorocilo = () => useSyncExternalStore((f) => { poslusa.add(f); return () => poslusa.delete(f); }, () => zadnje);

export const loadActivityReport = () => report();

/** Prevzem: oznaka ostane na napravi, dokler nagrada ni pripisana, zato prekinitev povezave nagrade ne izgubi in ne podvoji. */
export async function claimActivity(credit: (mrx: number) => void): Promise<ActivityReport | null> {
  let ref = '';
  try {
    ref = window.localStorage.getItem(REF_KEY) || '';
    if (!ref) {
      ref = `akt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(REF_KEY, ref);
    }
  } catch {
    ref = ref || `akt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
  const res = await report(ref);
  if (!res) return null;
  try { window.localStorage.removeItem(REF_KEY); } catch { /* zasebno okno */ }
  if (res.got > 0) credit(res.got);
  return res;
}

/** Šteje samo, če se je igralec v zadnji minuti strani res dotaknil. */
export function startActivityPing(): () => void {
  let acted = false;
  const mark = (e: Event) => { if (e.isTrusted) acted = true; };
  const kinds = ['pointerdown', 'keydown', 'wheel'] as const;
  kinds.forEach((k) => window.addEventListener(k, mark, { capture: true, passive: true }));
  const timer = window.setInterval(() => {
    if ((window as { RXCloud?: unknown }).RXCloud) return; // minute že pošilja skupni rx-cloud.js
    if (!acted || document.visibilityState !== 'visible') return;
    acted = false;
    if (TEST) { testMinute(1); return; }
    void getSupabaseClient().rpc('rx_activity_beat', { p_app: 'rxhq', p_progress: odNapredka === 0 }).then(() => undefined, () => undefined);
  }, 60_000);
  return () => { window.clearInterval(timer); kinds.forEach((k) => window.removeEventListener(k, mark, { capture: true })); };
}
