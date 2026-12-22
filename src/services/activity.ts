/**
 * Aktivne minute igralca. Šteje jih strežnik (rx_activity_ping): največ ena na minuto za cel račun.
 * V drugih RAXDEV igrah pošilja skupni rx-cloud.js, tukaj RXHQ sam. Poročilo in nagrado vrne rx_activity_report.
 */
import { getSupabaseClient } from './supabase';

export const ACTIVITY_OPEN_EVENT = 'rxhq:activity-open';
/** Samo za prikaz; nagrado vedno izračuna strežnik. */
export const ACTIVITY_TIERS: ReadonlyArray<readonly [number, number]> = [[10, 500], [30, 1500], [60, 3500], [120, 8000]];
export const ACTIVITY_APP_BONUS = 300;

export interface ActivityDay { minutes: number; apps: Record<string, number>; reward: number; claimed: number }
export interface ActivityReport { open: number; got: number; today?: ActivityDay; yesterday?: ActivityDay }

const REF_KEY = 'rxhq_activity_ref';

async function report(ref?: string): Promise<ActivityReport | null> {
  try {
    const { data, error } = await getSupabaseClient().rpc('rx_activity_report', { p_ref: ref ?? null });
    return error || !data ? null : (data as ActivityReport);
  } catch {
    return null;
  }
}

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
    if (!acted || document.visibilityState !== 'visible') return;
    acted = false;
    void getSupabaseClient().rpc('rx_activity_ping', { p_app: 'rxhq' }).then(() => undefined, () => undefined);
  }, 60_000);
  return () => { window.clearInterval(timer); kinds.forEach((k) => window.removeEventListener(k, mark, { capture: true })); };
}
