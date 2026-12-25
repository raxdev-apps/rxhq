/* Edino stanje vasi. Igra (App.tsx) ga obračuna 4-krat na sekundo, 3D in vmesnik ga samo bereta. */
import * as G from './pravila';

export const VAS_KEY = 'rxhq_vas_v1';
function nalozi(): G.Stanje { try {
  const raw = localStorage.getItem(VAS_KEY), o = JSON.parse(raw || 'null');
  // prvi zagon v13 na stari vasi: prejšnje stanje ostane shranjeno kot varnostna kopija
  if (raw && o && o.odp === undefined && !localStorage.getItem('rxhq_vas_pred_v13')) localStorage.setItem('rxhq_vas_pred_v13', raw);
  return G.preberi(o);
} catch { return G.nova(); } }
export const vas: G.Stanje = nalozi();
/* Ob zagonu in v ozadju ne pišemo: oblak najprej uskladi napredek, zato menjava naprave ne sproži spora. */
let dotik = false;
const zagon = Date.now();
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => { dotik = true; }, { capture: true, passive: true });
export const smemPisati = (odhod = false) => !(window as { __stop?: boolean }).__stop && (odhod || document.visibilityState !== 'hidden') && (dotik || Date.now() - zagon > 12_000);

export function shraniVas(odhod = false) {
  if (!smemPisati(odhod)) return;
  try { localStorage.setItem(VAS_KEY, JSON.stringify(vas)); } catch { /* brez shrambe */ }
}

/** Oblika se je spremenila (nov del, raven, robotek): 3D naj osveži prizor. */
const poslusalci = new Set<() => void>();
export const obSpremembi = (f: () => void) => { poslusalci.add(f); return () => { poslusalci.delete(f); }; };
export const spremenjeno = () => { shraniVas(); poslusalci.forEach((f) => f()); };

/** Tiho varovalo 2.500 RX na dan za gosta; prijavljenim ga šteje strežnik. */
const GOST_KEY = 'rxhq_gost_rx_v1', MEJA = 2500, dan = () => new Date().toISOString().slice(0, 10);
function gost() { try { const j = JSON.parse(localStorage.getItem(GOST_KEY) || 'null'); return j?.d === dan() ? Number(j.n) || 0 : 0; } catch { return 0; } }
export const gostRxOstane = () => Math.max(0, MEJA - gost());
export const gostRxDobil = (n: number) => { try { localStorage.setItem(GOST_KEY, JSON.stringify({ d: dan(), n: gost() + n })); } catch { /* brez shrambe */ } };
