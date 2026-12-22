import { useSyncExternalStore } from 'react';

/**
 * Skrbi, da se 3D zažene sam. Če ga brskalnik zavrne ali med igro izgubi,
 * poskušamo v ozadju znova in prizor zgradimo na novo, brez osveževanja strani.
 */
interface GlState {
  ok: boolean;
  /** Poveča se ob vsakem novem zagonu 3D, da se prizori zgradijo na novo. */
  epoch: number;
  /** Točen razlog, kot ga sporoči brskalnik. */
  reason: string;
}

const RETRY_MS = [700, 1500, 2500, 4000, 6000, 10000];
const RETRY_SLOW_MS = 20000;

let state: GlState = { ok: true, epoch: 0, reason: '' };
let timer = 0;
let attempt = 0;
const listeners = new Set<() => void>();

function set(next: GlState): void {
  state = next;
  listeners.forEach((l) => l());
}

/** Preizkusi, ali brskalnik da 3D; razlog zavrnitve vrne kot besedilo, uspeh kot null. */
function whyNot(): string | null {
  let message = '';
  try {
    const canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextcreationerror', (e) => {
      message = (e as WebGLContextEvent).statusMessage || '';
    });
    const gl = canvas.getContext('webgl2');
    if (gl && !gl.isContextLost()) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return null;
    }
    return message || (window.WebGL2RenderingContext ? 'getContext(webgl2) = null' : 'WebGL2 ni podprt');
  } catch (err) {
    return message || String(err);
  }
}

function tryStart(): boolean {
  if (state.ok) return true;
  const reason = whyNot();
  if (reason !== null) {
    if (reason !== state.reason) set({ ...state, reason });
    return false;
  }
  window.clearTimeout(timer);
  set({ ok: true, epoch: state.epoch + 1, reason: '' });
  return true;
}

function schedule(): void {
  window.clearTimeout(timer);
  if (state.ok) return;
  timer = window.setTimeout(() => {
    attempt += 1;
    if (document.hidden || !tryStart()) schedule();
  }, RETRY_MS[attempt] ?? RETRY_SLOW_MS);
}

export function reportGlFailure(reason: string): void {
  if (!state.ok) return;
  set({ ...state, ok: false, reason: whyNot() || reason });
  schedule();
}

/** Prizor teče; naslednja morebitna težava začne s hitrimi poskusi. */
export function reportGlRunning(): void {
  window.setTimeout(() => {
    if (state.ok) attempt = 0;
  }, 15000);
}

export function retryGlNow(): boolean {
  attempt = 0;
  const ok = tryStart();
  if (!ok) schedule();
  return ok;
}

if (typeof window !== 'undefined') {
  const onBack = () => {
    if (!state.ok && !document.hidden) tryStart();
  };
  window.addEventListener('focus', onBack);
  document.addEventListener('visibilitychange', onBack);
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
