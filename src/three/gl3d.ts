import { useSyncExternalStore } from 'react';

/**
 * Stanje 3D grafike (WebGL). Če je brskalnik ne da, igra takoj preklopi na 2D pisarno in slike,
 * v ozadju pa sama preverja in se vrne na 3D, brez osveževanja strani.
 */
interface GlState {
  ok: boolean;
  /** Poveča se ob vsaki vrnitvi 3D, da se prizori zgradijo na novo. */
  epoch: number;
}

const STRAIN_KEY = 'rxhq_gl_lost_at';
const RETRY_MS = [1500, 3000, 6000, 12000, 25000];
const RETRY_SLOW_MS = 60000;
/** Preizkus uspe, prizor pa vseeno pade: po toliko poskusih ne poskušamo več sami. */
const MAX_FAILS = 4;

let state: GlState = { ok: true, epoch: 0 };
let timer = 0;
let attempt = 0;
let fails = 0;
let recoveredAt = 0;
const listeners = new Set<() => void>();

function set(next: GlState): void {
  state = next;
  listeners.forEach((l) => l());
}

function probe(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl || gl.isContextLost()) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function schedule(): void {
  window.clearTimeout(timer);
  if (state.ok || fails >= MAX_FAILS) return;
  timer = window.setTimeout(() => {
    attempt += 1;
    if (!document.hidden && tryRecover()) return;
    schedule();
  }, RETRY_MS[attempt] ?? RETRY_SLOW_MS);
}

function tryRecover(): boolean {
  if (state.ok) return true;
  if (!probe()) return false;
  window.clearTimeout(timer);
  recoveredAt = Date.now();
  set({ ok: true, epoch: state.epoch + 1 });
  return true;
}

/** Prizor se ni zagnal ali je med igro izgubil grafiko. */
export function reportGlFailure(lost: boolean): void {
  if (!state.ok) return;
  fails = recoveredAt && Date.now() - recoveredAt < 60000 ? fails + 1 : 1;
  attempt = 0;
  if (lost) {
    try {
      localStorage.setItem(STRAIN_KEY, String(Date.now()));
    } catch {
      // brez shrambe
    }
  }
  set({ ok: false, epoch: state.epoch });
  schedule();
}

/** Ročni poskus; vrne, ali je uspelo. */
export function retryGlNow(): boolean {
  fails = 0;
  attempt = 0;
  const ok = tryRecover();
  if (!ok) schedule();
  return ok;
}

/** Grafika je v zadnjem dnevu odpovedala: privzeto začni z varčnim prikazom. */
export function wasGlStrained(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(STRAIN_KEY) || 0) < 86400000;
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined') {
  // Ko igralec zapre druge zavihke in se vrne, poskusi takoj.
  const onBack = () => {
    if (!state.ok && !document.hidden && fails < MAX_FAILS) tryRecover();
  };
  window.addEventListener('focus', onBack);
  document.addEventListener('visibilitychange', onBack);
  // Preveri že ob zagonu, da se 2D pokaže brez vmesnega praznega zaslona.
  if (!probe()) reportGlFailure(false);
}

export function useGl3d(): GlState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}
export const isGlOk = (): boolean => state.ok;
