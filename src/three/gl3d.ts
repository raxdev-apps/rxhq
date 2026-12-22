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
  /** Kdaj so se težave začele; ostane tudi med posameznimi poskusi. */
  since: number;
}
interface GlWish {
  alpha: boolean;
  antialias: boolean;
  powerPreference?: WebGLPowerPreference;
}
interface OpenedGl {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  software: boolean;
}

const RETRY_MS = [700, 1500, 2500, 4000, 6000, 10000];
const RETRY_SLOW_MS = 20000;
/** Toliko časa mora 3D teči brez napake, da velja težava za rešeno. */
const STABLE_MS = 12000;

let state: GlState = { ok: true, epoch: 0, reason: '', since: 0 };
let timer = 0;
let stableTimer = 0;
let attempt = 0;
/** 0 = polna kakovost; višja stopnja po sesutju prizora zahteva manj od grafike. */
let level = 0;
let lastError = '';
let gpuName = '';
let lastWish: GlWish = { alpha: false, antialias: true, powerPreference: 'high-performance' };
let held: { wish: GlWish; opened: OpenedGl } | null = null;
const listeners = new Set<() => void>();

function set(next: GlState): void {
  state = next;
  listeners.forEach((l) => l());
}

function openOnce(attrs: WebGLContextAttributes): OpenedGl | null {
  const canvas = document.createElement('canvas');
  canvas.addEventListener('webglcontextcreationerror', (e) => {
    lastError = (e as WebGLContextEvent).statusMessage || lastError;
  });
  try {
    // Enake lastnosti, kot jih zahteva three.js, kadar povezavo odpre sam.
    const gl = canvas.getContext('webgl2', {
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      ...attrs,
      alpha: true,
    }) as WebGL2RenderingContext | null;
    if (!gl) {
      lastError = lastError || (window.WebGL2RenderingContext ? 'getContext(webgl2) = null' : 'WebGL2 ni podprt');
      return null;
    }
    if (gl.isContextLost()) {
      lastError = 'context lost at start';
      return null;
    }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    gpuName = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    return {
      canvas,
      gl,
      software: /swiftshader|llvmpipe|softpipe|software|mesa offscreen|microsoft basic|basic render|\bwarp\b/i.test(gpuName),
    };
  } catch (err) {
    lastError = String(err);
    return null;
  }
}

/** Odpre eno grafično povezavo; vsak naslednji poskus zahteva manj. */
export function openGlContext(wish: GlWish): OpenedGl | null {
  lastWish = wish;
  if (held) {
    const h = held;
    held = null;
    if (h.wish.antialias === wish.antialias && !h.opened.gl.isContextLost()) return h.opened;
  }
  lastError = '';
  const tries: WebGLContextAttributes[] = [
    { antialias: wish.antialias, powerPreference: wish.powerPreference },
    { antialias: false, powerPreference: 'default' },
    { antialias: false, powerPreference: 'low-power' },
    { antialias: false },
  ];
  for (const attrs of tries.slice(Math.min(level, 2))) {
    const opened = openOnce(attrs);
    if (!opened) continue;
    // Risanje s procesorjem: glajenje robov bi ga po nepotrebnem upočasnilo.
    if (opened.software && attrs.antialias) {
      opened.gl.getExtension('WEBGL_lose_context')?.loseContext();
      return openOnce({ antialias: false });
    }
    return opened;
  }
  return null;
}

function tryStart(): boolean {
  if (state.ok) return true;
  const opened = openGlContext(lastWish);
  if (!opened) {
    if (lastError !== state.reason) set({ ...state, reason: lastError });
    return false;
  }
  held = { wish: lastWish, opened };
  window.clearTimeout(timer);
  set({ ...state, ok: true, epoch: state.epoch + 1 });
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

/** @param sceneFailed povezava se je odprla, prizor pa je padel: naslednjič zahtevaj manj. */
export function reportGlFailure(reason: string, sceneFailed = false): void {
  if (!state.ok) return;
  window.clearTimeout(stableTimer);
  if (sceneFailed) level = Math.min(2, level + 1);
  set({ ...state, ok: false, reason: reason || lastError || 'neznano', since: state.since || Date.now() });
  schedule();
}

export function reportGlRunning(): void {
  window.clearTimeout(stableTimer);
  stableTimer = window.setTimeout(() => {
    if (!state.ok) return;
    attempt = 0;
    if (state.since) set({ ...state, since: 0, reason: '' });
  }, STABLE_MS);
}

export function retryGlNow(): boolean {
  attempt = 0;
  const ok = tryStart();
  if (!ok) schedule();
  return ok;
}

export const glLevel = (): number => level;
export const glGpuName = (): string => gpuName;
export const isGlOk = (): boolean => state.ok;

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
