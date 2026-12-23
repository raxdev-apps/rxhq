import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  askRaxdevBrain,
  RXDEV1_SECRET_CODES,
  detectCurrentAppId,
  fetchLiveRaxdevCatalog,
  getActiveRaxdevCatalog,
  getAppDisplayName,
  getContextualQuickActions,
  type BrainLang,
  type BrainReply,
} from '../data/raxdevBrain';
import {
  getRaxdevBridge,
  type RaxdevBridgeState,
} from '../services/raxdevBridge';
import {
  createRxVoxelRobot,
  createVoxelGeometryCache,
  disposeRxRobot,
  setRobotInnerCoreColor,
  triggerRobotTap,
  updateRxRobot,
} from '../three/rxVoxelRobot';
import type { AuthUserProfile } from '../types/bothq';
import {
  createRxHqVoxelLogoSvgElement,
  createRxPortalButtonSvgElement,
} from '../utils/rxHqVoxelLogoCore';
import { rxMemory } from '../services/memory';
import { openEconomyGuide } from '../utils/economyGuide';
import { mountMiniRobot, waveMiniRobot } from './miniRobot';

const POS_STORAGE_KEY = 'raxdev_rxdev1_corner_pos_v1';
const LANG_STORAGE_KEY = 'raxdev_lang';
const AWAY_KEY = 'rx_bot_away';
const AWAY_MAX_MS = 20 * 60 * 1000; // po 20 min se robotek vrne sam

// =========================================================================
// RAXDEV PAMET (/bot-sdk/): večja baza znanja portala, ki jo uporablja tudi stari RX Bot.
// Naloži se lenivo ob prvem vprašanju z istega strežnika kot ta skripta (raxdev-apps.github.io).
// =========================================================================
const SDK_BASE = (() => {
  try {
    const base = (window as any).__RAXDEV_POCKET_BASE__;
    if (typeof base === 'string' && base) return new URL('./bot-sdk/', base).href;
    const cs = document.currentScript as HTMLScriptElement | null;
    if (cs && cs.src) return new URL('./bot-sdk/', cs.src).href;
  } catch {
    // ignore
  }
  return 'https://raxdev-apps.github.io/bot-sdk/';
})();
const HQ_URL = (() => {
  try {
    const base = (window as any).__RAXDEV_POCKET_BASE__;
    if (typeof base === 'string' && base) return new URL('./rxhq/', base).href;
    const cs = document.currentScript as HTMLScriptElement | null;
    if (cs && cs.src) return new URL('./rxhq/', cs.src).href;
  } catch {
    // ignore
  }
  return 'https://raxdev-apps.github.io/rxhq/';
})();
const SDK_FILES = [
  'raxdev-brain-core.js?v=5', // Jedro: natančni odgovori za pogosta vprašanja (ima prednost)
  'raxdev-engine.js?v=4',
  'raxdev-brain.js?v=2',
  'raxdev-brain-apps.js?v=1',
  'raxdev-brain-games.js?v=1',
  'raxdev-brain-general.js?v=1',
  'raxdev-brain-sales.js?v=1',
  'raxdev-brain-pro.js?v=1',
  'raxdev-brain-v2.js?v=1', // Pamet 2.0: izdelki iz catalog.json, storitve, prodaja
];
let sdkPromise: Promise<void> | null = null;
function loadRaxdevSdkBrain(): Promise<void> {
  if (sdkPromise) return sdkPromise;
  const one = (f: string) => new Promise<void>((resolve) => {
    const s = document.createElement('script');
    s.src = SDK_BASE + f;
    s.async = false; // vrstni red: engine, nato brain, nato dodatki
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
  sdkPromise = Promise.all(SDK_FILES.map(one))
    .then(() => (window as any).RAXDEV_BRAIN_READY)
    .then(() => undefined, () => undefined);
  return sdkPromise;
}
function askRaxdevCore(text: string, lang: BrainLang): string | null {
  try {
    const core = (window as any).RAXDEV_CORE;
    const r = core && core.reply ? core.reply(text, lang) : null;
    return typeof r === 'string' && r ? r : null;
  } catch {
    return null;
  }
}
function askRaxdevSdkBrain(text: string, lang: BrainLang): { text: string; fallback: boolean } | null {
  const w = window as any;
  const engine = w.RAXDEV_ENGINE;
  const brain = w.RAXDEV_BRAIN;
  if (!engine || !brain || !brain[lang]) return null;
  try {
    const reply = engine.resolveReply(text, lang, brain);
    if (!reply || typeof reply !== 'string') return null;
    const fb = brain[lang].fallback;
    const fbList: string[] = Array.isArray(fb) ? fb : [fb];
    return { text: reply, fallback: fbList.includes(reply) }; // fallback = pamet odgovora ne pozna
  } catch {
    return null;
  }
}

interface PocketOsPublicApi {
  mount: () => void;
  unmount: () => void;
  open: (tab?: 'chat' | 'pocket') => void;
  close: () => void;
  triggerVortex: () => void;
  triggerPop: () => void;
  /** WOW: robotek odkoraka z zaslona (open() ga pokliče nazaj). */
  goAway: () => void;
  /** Mali 3D RXDEV1 (Google okno). */
  mountMini: (el: HTMLElement) => boolean;
  waveMini: () => void;
  createRxButton: (size?: number, active?: boolean) => SVGSVGElement;
}

declare global {
  interface Window {
    RAXDEV_POCKET_OS?: PocketOsPublicApi;
    RAXDEV_DISABLE_AUTO_WIDGET?: boolean;
  }
}

function getPreferredLang(): BrainLang {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'sl') return raw;
    return (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'sl';
  } catch {
    return 'sl';
  }
}

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.floor(n).toLocaleString('en-US');
}

const SHADOW_STYLES = `
  :host {
    all: initial;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  * { box-sizing: border-box; }
  .rx-anchor {
    position: fixed;
    z-index: 2147483000;
    right: 14px;
    bottom: 14px;
    width: 148px;
    height: 174px;
    pointer-events: none;
    user-select: none;
  }
  .rx-stage {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 148px;
    height: 174px;
    pointer-events: auto;
    cursor: grab;
    touch-action: none;
  }
  .rx-stage:active { cursor: grabbing; }
  .rx-anchor.away { display: none; }
  .rx-wow-btn { color: var(--g2) !important; border-color: rgba(74,222,128,.5) !important; background: radial-gradient(circle at 50% 40%, rgba(74,222,128,.22), rgba(74,222,128,.04)) !important; box-shadow: 0 0 12px rgba(74,222,128,.18); }
  .rx-wow-btn { width: 42px !important; height: 42px !important; border-radius: 14px !important; }
  .rx-wow-btn svg { width: 26px; height: 26px; transition: transform .25s; }
  .rx-wow-btn:hover { background: var(--gs) !important; }
  .rx-wow-btn:hover svg { transform: translateX(3px) rotate(-6deg); }
  .rx-dust { position: fixed; z-index: 2147482999; width: 7px; height: 7px; border-radius: 2px; pointer-events: none; background: #4ade80; box-shadow: 0 0 8px #4ade80; animation: rxDust .9s ease-out forwards; }
  .rx-dust.w { background: #f3f1ea; box-shadow: 0 0 6px rgba(255,255,255,.6); }
  @keyframes rxDust { to { transform: translate(var(--dx), var(--dy)) rotate(140deg) scale(.2); opacity: 0; } }
  /* Klicni gumb je videti enako kot napis RXDEV1 pod robotkom (zeleno-bel). */
  .rx-call { position: fixed; z-index: 2147483000; display: none; margin: 0; padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(34,197,94,.42); background: rgba(9,12,18,.92); color: #e5e7eb; font-family: inherit; font-size: 10px; font-weight: 700; letter-spacing: .04em; white-space: nowrap; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,.55); pointer-events: auto; transform: translateX(50%); }
  .rx-call.on { display: block; }
  .rx-call span { color: #4ade80; }
  .rx-call::after { content: ""; position: absolute; inset: -12px; } /* večja površina za dotik */
  .rx-canvas {
    position: absolute;
    right: 0;
    bottom: 0;
    pointer-events: none;
    display: block;
  }
  .rx-hint {
    position: absolute;
    left: 50%;
    bottom: 2px;
    transform: translateX(-50%);
    background: rgba(9, 12, 18, 0.92);
    border: 1px solid rgba(34, 197, 94, 0.42);
    color: #e5e7eb;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 2px 8px;
    border-radius: 6px;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
    z-index: 2;
  }
  .rx-hint span { color: #4ade80; }
  /* ================= RAXDEV Pocket OS okno (v2 · RAXDEV stil) ================= */
  .rx-panel {
    --g: #22c55e; --g2: #4ade80; --gs: rgba(34,197,94,.16);
    --bg: rgba(13,12,11,.90); --s1: rgba(255,255,255,.045); --s2: rgba(255,255,255,.07);
    --line: rgba(255,255,255,.09); --line2: rgba(255,255,255,.14);
    --tx: #f5f1ea; --tx2: #b9b3a9; --tx3: #8a847b;
    --fh: "Space Grotesk", Inter, system-ui, sans-serif;
    --fb: Inter, -apple-system, "Segoe UI", Roboto, sans-serif;
    --fm: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    position: fixed;
    z-index: 2147483001;
    left: 0; top: 0;
    width: min(384px, calc(100vw - 16px));
    max-height: min(600px, calc(100vh - 24px));
    background:
      radial-gradient(120% 60% at 100% 0%, rgba(34,197,94,.13), transparent 55%),
      radial-gradient(90% 50% at 0% 100%, rgba(34,197,94,.07), transparent 60%),
      var(--bg);
    -webkit-backdrop-filter: blur(18px) saturate(1.25);
    backdrop-filter: blur(18px) saturate(1.25);
    color: var(--tx);
    font-family: var(--fb);
    border: 1px solid var(--line2);
    border-radius: 22px;
    box-shadow: 0 30px 80px rgba(0,0,0,.65), 0 0 0 1px rgba(34,197,94,.08), 0 0 60px rgba(34,197,94,.10);
    display: none;
    flex-direction: column;
    overflow: hidden;
    transform-origin: var(--ox, 50%) var(--oy, 100%);
  }
  .rx-panel::before {
    content: ""; position: absolute; left: 18px; right: 18px; top: 0; height: 1px;
    background: linear-gradient(90deg, transparent, rgba(74,222,128,.75), transparent);
    pointer-events: none;
  }
  .rx-panel.open { display: flex; animation: rxIn .26s cubic-bezier(.2,.9,.25,1.15); }
  @keyframes rxIn { from { opacity: 0; transform: translateY(var(--dy, 10px)) scale(.96); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .rx-panel.open { animation: none; } }

  .rx-head {
    position: relative;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 14px 14px 12px 16px;
    background-image:
      linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
    background-size: 14px 14px;
    background-position: -1px -1px;
    -webkit-mask-image: none;
    border-bottom: 1px solid var(--line);
  }
  .rx-brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
  .rx-logo {
    flex: none; width: 38px; height: 38px; border-radius: 12px;
    display: grid; place-items: center;
    background: linear-gradient(145deg, #15361f, #0b140e);
    border: 1px solid rgba(74,222,128,.45);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 0 18px rgba(34,197,94,.28);
  }
  .rx-logo svg { width: 24px; height: 24px; display: block; }
  .rx-titles { min-width: 0; }
  .rx-title { font: 600 16px/1.1 var(--fh); letter-spacing: -.2px; color: var(--tx); }
  .rx-title b { color: var(--g2); font-weight: 600; }
  .rx-sub { margin-top: 3px; display: flex; align-items: center; gap: 6px; font: 500 10px/1 var(--fm); letter-spacing: .12em; color: var(--tx3); text-transform: uppercase; white-space: nowrap; }
  .rx-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--g); box-shadow: 0 0 0 3px rgba(34,197,94,.18), 0 0 10px var(--g); animation: rxPulse 2.4s ease-in-out infinite; }
  @keyframes rxPulse { 50% { box-shadow: 0 0 0 5px rgba(34,197,94,.06), 0 0 14px var(--g); } }
  .rx-head-actions { display: flex; align-items: center; gap: 6px; flex: none; }
  .rx-icon-btn {
    height: 32px; min-width: 32px; padding: 0 9px;
    display: inline-grid; place-items: center;
    background: var(--s1); border: 1px solid var(--line); color: var(--tx2);
    border-radius: 10px; font: 600 11px/1 var(--fm); letter-spacing: .06em; cursor: pointer;
    transition: color .15s, border-color .15s, background .15s;
  }
  .rx-icon-btn svg { width: 15px; height: 15px; }
  .rx-icon-btn:hover { color: #fff; border-color: rgba(74,222,128,.55); background: var(--gs); }
  .rx-icon-btn:focus-visible, .rx-tab:focus-visible, .rx-quick-btn:focus-visible, .rx-send:focus-visible, .rx-google-btn:focus-visible { outline: 2px solid var(--g2); outline-offset: 2px; }

  .rx-tabs {
    display: grid; grid-template-columns: 1fr 1fr auto; gap: 3px;
    margin: 12px 14px 0; padding: 4px;
    background: var(--s1); border: 1px solid var(--line); border-radius: 999px;
  }
  .rx-tab {
    background: transparent; border: 0; color: var(--tx2);
    font: 600 12.5px/1 var(--fb); padding: 9px 8px; border-radius: 999px; cursor: pointer;
    transition: background .18s, color .18s;
  }
  .rx-tab:hover { color: var(--tx); }
  .rx-tab.hq {
    display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
    color: var(--g2); background: var(--gs); border: 1px solid rgba(74,222,128,.45);
    box-shadow: 0 0 14px rgba(74,222,128,.18);
  }
  .rx-tab.hq:hover { color: #0d0c0b; background: var(--g2); }
  .rx-tab.hq[hidden] { display: none; }
  .rx-tab.active { background: var(--tx); color: #0d0c0b; box-shadow: 0 4px 14px rgba(0,0,0,.35); }

  .rx-body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.15) transparent; }
  .rx-messages {
    display: flex; flex-direction: column; gap: 9px;
    min-height: 150px; max-height: var(--msgmax, 300px);
    overflow-y: auto; padding: 2px 2px 4px; scroll-behavior: smooth;
    scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.15) transparent;
  }
  .rx-msg {
    font-size: 13.5px; line-height: 1.5; padding: 10px 13px; border-radius: 16px;
    max-width: 88%; word-break: break-word; white-space: pre-line;
    animation: rxMsg .22s ease-out;
  }
  @keyframes rxMsg { from { opacity: 0; transform: translateY(4px); } }
  .rx-msg a { color: var(--g2); text-decoration: underline; text-underline-offset: 2px; word-break: break-all; }
  .rx-msg.bot { align-self: flex-start; background: rgba(255,255,255,.055); border: 1px solid var(--line); color: #ece7df; border-bottom-left-radius: 5px; }
  .rx-msg.user { align-self: flex-end; background: linear-gradient(135deg, #34d870, #16a34a); color: #04210f; font-weight: 600; border-bottom-right-radius: 5px; box-shadow: 0 6px 18px rgba(34,197,94,.22); }
  .rx-typing { align-self: flex-start; display: inline-flex; gap: 4px; padding: 12px 14px; border-radius: 16px; border-bottom-left-radius: 5px; background: rgba(255,255,255,.055); border: 1px solid var(--line); }
  .rx-typing i { width: 6px; height: 6px; border-radius: 50%; background: var(--g2); opacity: .35; animation: rxDot 1s infinite; }
  .rx-typing i:nth-child(2) { animation-delay: .15s; } .rx-typing i:nth-child(3) { animation-delay: .3s; }
  @keyframes rxDot { 40% { opacity: 1; transform: translateY(-3px); } }

  .rx-quick-row { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 2px; } /* gumbi v dveh vrsticah: vidni vsi, brez skrivnega drsenja */
  .rx-quick-row::-webkit-scrollbar { display: none; }
  .rx-quick-btn {
    flex: none; background: var(--s1); border: 1px solid var(--line2); color: var(--tx);
    font: 500 12px/1 var(--fb); padding: 8px 12px; border-radius: 999px; cursor: pointer; white-space: nowrap;
    transition: border-color .15s, color .15s, background .15s;
  }
  .rx-quick-btn:hover { border-color: rgba(74,222,128,.6); color: var(--g2); background: var(--gs); }

  .rx-form {
    display: flex; align-items: center; gap: 6px; padding: 5px 5px 5px 14px;
    background: rgba(0,0,0,.35); border: 1px solid var(--line2); border-radius: 999px;
    transition: border-color .15s, box-shadow .15s;
  }
  .rx-form:focus-within { border-color: rgba(74,222,128,.7); box-shadow: 0 0 0 4px rgba(34,197,94,.12); }
  .rx-input { flex: 1; min-width: 0; background: transparent; border: 0; color: var(--tx); font: 400 16px/1.3 var(--fb); padding: 6px 0; outline: none; }
  .rx-input::placeholder { color: var(--tx3); }
  @media (min-width: 600px) { .rx-input { font-size: 14px; } }
  .rx-send {
    flex: none; width: 38px; height: 38px; border-radius: 50%; border: 0; cursor: pointer;
    display: grid; place-items: center; color: #04210f;
    background: linear-gradient(135deg, #4ade80, #16a34a); box-shadow: 0 4px 14px rgba(34,197,94,.35);
    transition: transform .15s, filter .15s;
  }
  .rx-send svg { width: 17px; height: 17px; }
  .rx-send:hover { transform: scale(1.06); filter: brightness(1.08); }

  .rx-section-label { font: 600 10px/1 var(--fm); letter-spacing: .14em; text-transform: uppercase; color: var(--tx3); margin: 4px 2px -2px; }
  .rx-wallet-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .rx-stat { position: relative; overflow: hidden; background: var(--s1); border: 1px solid var(--line); border-radius: 14px; padding: 11px 12px; }
  .rx-stat::after { content: ""; position: absolute; right: -14px; top: -14px; width: 46px; height: 46px; border-radius: 12px; transform: rotate(18deg); background: currentColor; opacity: .06; }
  .rx-stat-label { font: 600 9.5px/1 var(--fm); color: var(--tx3); text-transform: uppercase; letter-spacing: .12em; }
  .rx-stat-val { font: 600 20px/1.1 var(--fh); margin-top: 6px; letter-spacing: -.3px; }

  .rx-auth-card {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 13px 14px; border-radius: 16px;
    background: linear-gradient(135deg, rgba(34,197,94,.14), rgba(34,197,94,.03));
    border: 1px solid rgba(74,222,128,.35);
  }
  .rx-auth-title { font: 600 14px/1.2 var(--fh); color: var(--tx); }
  .rx-auth-sub { font-size: 12px; line-height: 1.35; color: var(--tx2); margin-top: 3px; }
  .rx-google-btn {
    flex: none; display: inline-flex; align-items: center; gap: 7px;
    background: #fff; color: #1f1f1f; border: 0; border-radius: 999px;
    padding: 9px 14px; font: 600 12.5px/1 var(--fb); cursor: pointer; white-space: nowrap;
    box-shadow: 0 4px 14px rgba(0,0,0,.35);
  }
  .rx-google-btn:hover { filter: brightness(.95); }
  .rx-google-btn.secondary { background: var(--s2); color: var(--tx); border: 1px solid var(--line2); box-shadow: none; }

  .rx-app-list { display: flex; flex-direction: column; gap: 6px; }
  .rx-app-item {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    text-decoration: none; background: var(--s1); border: 1px solid var(--line); border-radius: 14px;
    padding: 10px 12px; color: var(--tx); transition: border-color .15s, background .15s, transform .15s;
  }
  .rx-energy-toast {
    position: absolute;
    left: 50%;
    top: -12px;
    transform: translateX(-50%);
    background: rgba(8, 16, 28, 0.94);
    border: 1px solid rgba(56, 189, 248, 0.55);
    color: #7dd3fc;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-weight: 800;
    padding: 4px 10px;
    border-radius: 999px;
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.55);
    transition: opacity 0.4s ease, transform 0.4s ease;
  }
  .rx-auth-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .rx-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid rgba(34, 197, 94, 0.45);
    background: rgba(34, 197, 94, 0.16);
    color: #86efac;
    font-size: 11px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    object-fit: cover;
    flex-shrink: 0;
  }
  .rx-pocket-cta {
    align-self: flex-start;
    margin-top: 4px;
    background: rgba(34, 197, 94, 0.14);
    border: 1px solid rgba(34, 197, 94, 0.45);
    color: #86efac;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 8px;
    cursor: pointer;
  }
  .rx-app-item:hover { border-color: rgba(74,222,128,.55); background: var(--gs); transform: translateX(2px); }
  .rx-app-name { font: 600 13.5px/1.2 var(--fh); }
  .rx-app-desc { font-size: 11.5px; color: var(--tx2); margin-top: 2px; }
  .rx-app-badge { font: 600 9.5px/1 var(--fm); letter-spacing: .08em; padding: 5px 8px; border-radius: 999px; background: rgba(34,197,94,.14); color: var(--g2); border: 1px solid rgba(74,222,128,.3); white-space: nowrap; }

  /* Repek, ki kaže na robotka */
  .rx-tail { position: absolute; width: 14px; height: 14px; left: var(--tx-pos, 50%); margin-left: -7px; transform: rotate(45deg); background: rgba(13,12,11,.96); border: 1px solid var(--line2); pointer-events: none; }
  .rx-panel[data-side="above"] .rx-tail { bottom: -8px; border-top: 0; border-left: 0; }
  .rx-panel[data-side="below"] .rx-tail { top: -8px; border-bottom: 0; border-right: 0; }
`;

let activeCleanup: (() => void) | null = null;
let openPanelFn: ((tab?: 'chat' | 'pocket') => void) | null = null;
let closePanelFn: (() => void) | null = null;
let triggerVortexFn: (() => void) | null = null;
let triggerPopFn: (() => void) | null = null;
let goAwayFn: (() => void) | null = null;

export function mountRaxdevPocketOsWidget(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (activeCleanup || document.getElementById('raxdev-pocket-os-host')) return;

  const bridge = getRaxdevBridge();
  const currentAppId = detectCurrentAppId(window.location.href);
  const visitResult = bridge.registerAppVisit(currentAppId);
  rxMemory.recordVisit(currentAppId);
  void bridge.initAuth();

  let lang: BrainLang = getPreferredLang();
  let activeTab: 'chat' | 'pocket' = 'chat';
  let panelOpen = false;

  // RAXDEV pisave za okno (portal jih že ima; drugje se naložijo enkrat).
  try {
    if (!document.querySelector('link[href*="Space+Grotesk"]') && !document.getElementById('rx-pocket-fonts')) {
      const lf = document.createElement('link');
      lf.id = 'rx-pocket-fonts';
      lf.rel = 'stylesheet';
      lf.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Space+Grotesk:wght@500;600;700&display=swap';
      document.head.appendChild(lf);
    }
  } catch {
    // ignore
  }

  // Create isolated Shadow DOM host
  const host = document.createElement('div');
  host.id = 'raxdev-pocket-os-host';
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  const styleEl = document.createElement('style');
  styleEl.textContent = SHADOW_STYLES;
  shadow.appendChild(styleEl);

  // Floating corner robot anchor
  const anchor = document.createElement('div');
  anchor.className = 'rx-anchor';
  shadow.appendChild(anchor);

  // Restore saved draggable offset if present
  try {
    const saved = window.localStorage.getItem(POS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as { right?: number; bottom?: number };
      if (typeof parsed.right === 'number' && typeof parsed.bottom === 'number') {
        anchor.style.right = `${Math.max(8, Math.min(window.innerWidth - 156, parsed.right))}px`;
        anchor.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 182, parsed.bottom))}px`;
      }
    }
  } catch {
    // ignore invalid saved coordinates
  }

  const stage = document.createElement('div');
  stage.className = 'rx-stage';
  stage.title = lang === 'sl'
    ? '1× klik: Pomoč & Pocket OS · 2× klik: Vrtinec · Povleci za premik'
    : '1× click: Help & Pocket OS · 2× click: Vortex · Drag to move';
  anchor.appendChild(stage);

  const hintBadge = document.createElement('div');
  hintBadge.className = 'rx-hint';
  const hintPrefix = document.createElement('span');
  hintPrefix.textContent = 'RX';
  hintBadge.appendChild(hintPrefix);
  hintBadge.appendChild(document.createTextNode('DEV1'));
  stage.appendChild(hintBadge);

  let energyToastTimer: number | null = null;
  if (visitResult.awardedEnergy > 0) {
    const toast = document.createElement('div');
    toast.className = 'rx-energy-toast';
    toast.textContent = `+${visitResult.awardedEnergy} ⚡ ${lang === 'sl' ? 'Energija' : 'Energy'}`;
    stage.appendChild(toast);
    energyToastTimer = window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translate(-50%, -10px)';
      window.setTimeout(() => toast.remove(), 450);
    }, 4200);
  }

  // Pocket OS + RXDEV1 Panel
  const panel = document.createElement('div');
  panel.className = 'rx-panel';
  shadow.appendChild(panel);

  const head = document.createElement('div');
  head.className = 'rx-head';
  const brand = document.createElement('div');
  brand.className = 'rx-brand';
  const logo = document.createElement('div');
  logo.className = 'rx-logo';
  // Mini znak RX iz kockic (RAXDEV slog)
  logo.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    [[2,4],[2,8],[2,12],[2,16],[2,20],[6,4],[10,4],[10,8],[6,12],[10,16],[10,20],[14,4],[22,4],[16,8],[20,8],[18,12],[16,16],[20,16],[14,20],[22,20]]
      .map(([x, y], i) => `<rect x="${x - 1.6}" y="${y - 1.6}" width="3.2" height="3.2" rx=".9" fill="${i % 5 === 2 ? '#4ade80' : '#f5f1ea'}"/>`).join('') +
    '</svg>';
  const titles = document.createElement('div');
  titles.className = 'rx-titles';
  const brandTitle = document.createElement('div');
  brandTitle.className = 'rx-title';
  brandTitle.innerHTML = '<b>RX</b>DEV1';
  const sub = document.createElement('div');
  sub.className = 'rx-sub';
  const dot = document.createElement('span');
  dot.className = 'rx-dot';
  const subText = document.createElement('span');
  subText.textContent = 'Online · RXDEV1';
  sub.append(dot, subText);
  titles.append(brandTitle, sub);
  brand.append(logo, titles);

  const headActions = document.createElement('div');
  headActions.className = 'rx-head-actions';
  const spinBtn = document.createElement('button');
  spinBtn.className = 'rx-icon-btn';
  spinBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
  spinBtn.title = lang === 'sl' ? 'Vrtinec kock' : 'Cube vortex';

  const langBtn = document.createElement('button');
  langBtn.className = 'rx-icon-btn';
  langBtn.textContent = lang.toUpperCase();

  const closeBtn = document.createElement('button');
  closeBtn.className = 'rx-icon-btn';
  closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  closeBtn.setAttribute('aria-label', 'Zapri');
  // WOW: robotek odkoraka z zaslona; pokličeš ga nazaj v Google oknu (RAXDEV račun).
  const wowBtn = document.createElement('button');
  wowBtn.className = 'rx-icon-btn rx-wow-btn';
  wowBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="3.8" r="2.1" fill="currentColor" stroke="none"/><path d="M9.5 21l2.6-5.4 3 2.6V22M6.5 12.5l3.2-4.3 4.1.9 2.7 3h3.3"/><path d="M2.5 17h3M1.5 13.5h3M3 10h2.5" opacity=".55"/></svg>';
  wowBtn.setAttribute('aria-label', lang === 'sl' ? 'RXDEV1 gre na sprehod' : 'Send RXDEV1 for a walk');
  wowBtn.title = lang === 'sl' ? 'WOW: RXDEV1 gre na sprehod (pokličeš ga v Google oknu)' : 'WOW: RXDEV1 goes for a walk (call him back from the Google menu)';
  headActions.append(wowBtn, spinBtn, langBtn, closeBtn);
  head.append(brand, headActions);
  panel.appendChild(head);
  const tail = document.createElement('div');
  tail.className = 'rx-tail';
  panel.appendChild(tail);

  const tabs = document.createElement('div');
  tabs.className = 'rx-tabs';
  const chatTabBtn = document.createElement('button');
  chatTabBtn.className = 'rx-tab active';
  const pocketTabBtn = document.createElement('button');
  pocketTabBtn.className = 'rx-tab';
  const hqTabBtn = document.createElement('a');
  hqTabBtn.className = 'rx-tab hq';
  hqTabBtn.href = HQ_URL;
  hqTabBtn.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-6h6v6M9 10h.01M15 10h.01"/></svg><span>RXHQ</span>';
  hqTabBtn.title = 'RXHQ · RAXDEV Headquarters';
  hqTabBtn.hidden = /\/bothq\//.test(location.pathname);
  tabs.append(chatTabBtn, pocketTabBtn, hqTabBtn);
  panel.appendChild(tabs);

  const body = document.createElement('div');
  body.className = 'rx-body';
  panel.appendChild(body);

  // Chat view elements
  const chatContainer = document.createElement('div');
  chatContainer.style.display = 'flex';
  chatContainer.style.flexDirection = 'column';
  chatContainer.style.gap = '9px';

  const msgList = document.createElement('div');
  msgList.className = 'rx-messages';

  const quickRow = document.createElement('div');
  quickRow.className = 'rx-quick-row';

  const form = document.createElement('form');
  form.className = 'rx-form';
  const input = document.createElement('input');
  input.className = 'rx-input';
  input.type = 'text';
  const sendBtn = document.createElement('button');
  sendBtn.className = 'rx-send';
  sendBtn.type = 'submit';
  sendBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  form.append(input, sendBtn);
  chatContainer.append(msgList, quickRow, form);

  // Pocket OS view elements
  const pocketContainer = document.createElement('div');
  pocketContainer.style.display = 'none';
  pocketContainer.style.flexDirection = 'column';
  pocketContainer.style.gap = '10px';

  const authCard = document.createElement('div');
  authCard.className = 'rx-auth-card';
  const authLeft = document.createElement('div');
  authLeft.className = 'rx-auth-left';
  const authAvatarImg = document.createElement('img');
  authAvatarImg.className = 'rx-avatar';
  authAvatarImg.style.display = 'none';
  const authAvatarFallback = document.createElement('div');
  authAvatarFallback.className = 'rx-avatar';
  authAvatarFallback.textContent = 'RX';
  const authInfo = document.createElement('div');
  authInfo.style.minWidth = '0';
  const authTitle = document.createElement('div');
  authTitle.className = 'rx-auth-title';
  const authSub = document.createElement('div');
  authSub.className = 'rx-auth-sub';
  authInfo.append(authTitle, authSub);
  authLeft.append(authAvatarImg, authAvatarFallback, authInfo);
  const googleBtn = document.createElement('button');
  googleBtn.className = 'rx-google-btn';
  authCard.append(authLeft, googleBtn);

  const walletGrid = document.createElement('div');
  walletGrid.className = 'rx-wallet-grid';
  const makeStat = (label: string, color: string) => {
    const box = document.createElement('div');
    box.className = 'rx-stat';
    const l = document.createElement('div');
    l.className = 'rx-stat-label';
    l.textContent = label;
    const v = document.createElement('div');
    v.className = 'rx-stat-val';
    v.style.color = color;
    box.append(l, v);
    walletGrid.appendChild(box);
    return { labelEl: l, valEl: v };
  };
  const rxStat = makeStat('Redki RX', '#f5b951');
  const mrxStat = makeStat('Delovni mRX', '#4ade80');
  const energyStat = makeStat('⚡ Energija', '#38bdf8');
  const diamondStat = makeStat('💎 Diamanti', '#fbbf24');
  const rxpStat = makeStat('RXP Sezona', '#c4b5fd');

  const appList = document.createElement('div');
  appList.className = 'rx-app-list';

  const walletLabel = document.createElement('div');
  walletLabel.className = 'rx-section-label';
  const ecoBtn = document.createElement('button');
  ecoBtn.type = 'button';
  ecoBtn.className = 'rx-quick-btn';
  ecoBtn.addEventListener('click', () => openEconomyGuide(lang, false));
  const appsLabel = document.createElement('div');
  appsLabel.className = 'rx-section-label';
  const memCard = document.createElement('div');
  memCard.className = 'rx-auth-card';
  const memInfo = document.createElement('div');
  const memTitle = document.createElement('div');
  memTitle.className = 'rx-auth-title';
  const memSub = document.createElement('div');
  memSub.className = 'rx-auth-sub';
  memInfo.append(memTitle, memSub);
  const memForgetBtn = document.createElement('button');
  memForgetBtn.type = 'button';
  memForgetBtn.className = 'rx-google-btn secondary';
  memCard.append(memInfo, memForgetBtn);
  const renderMemCard = () => {
    const tops = rxMemory.topTopics(3);
    memTitle.textContent = lang === 'sl' ? 'Spomin RXDEV1' : 'RXDEV1 memory';
    memSub.textContent = lang === 'sl'
      ? `Obiskal si ${rxMemory.appsCount()} aplikacij RX Portala${tops.length ? ' · zanima te: ' + tops.join(', ') : ''}. Shranjujem teme in tisto, kar mi naročiš z "zapomni si" (${rxMemory.notes().length} zapiskov).`
      : `${rxMemory.appsCount()} apps visited${tops.length ? ' · interests: ' + tops.join(', ') : ''}. I keep topics and what you ask me to remember (${rxMemory.notes().length} notes).`;
    memForgetBtn.textContent = lang === 'sl' ? 'Pozabi me' : 'Forget me';
  };
  memForgetBtn.addEventListener('click', async () => {
    await rxMemory.forget();
    renderMemCard();
    appendMessage('bot', lang === 'sl' ? 'Končano, vse o tebi sem pozabil. Začniva na novo!' : 'Done, I forgot everything about you. Let us start fresh!');
  });
  pocketContainer.append(authCard, memCard, walletLabel, walletGrid, ecoBtn, appsLabel, appList);
  body.append(chatContainer, pocketContainer);

  const appendMessage = (who: 'bot' | 'user', text: string) => {
    const el = document.createElement('div');
    el.className = `rx-msg ${who}`;
    // Povezave v odgovorih so klikljive (varno: samo besedilo + <a>, brez HTML).
    const parts = String(text).split(/(https?:\/\/[^\s)]+)/g);
    parts.forEach((part, i) => {
      if (i % 2 === 1) {
        const a = document.createElement('a');
        const clean = part.replace(/[.,;:!?]+$/, '');
        a.href = clean;
        a.textContent = clean.replace(/^https?:\/\//, '').replace(/\/$/, '');
        if (!clean.startsWith(window.location.origin)) { a.target = '_blank'; a.rel = 'noopener'; }
        el.appendChild(a);
        if (clean.length < part.length) el.appendChild(document.createTextNode(part.slice(clean.length)));
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    });
    msgList.appendChild(el);
    msgList.scrollTop = msgList.scrollHeight;
  };

  // Initial welcome message (+ Energy visit toast if newly earned!)
  const appNameOf = (id?: string) => (getActiveRaxdevCatalog().find((a) => a.id === id)?.name) || id || '';
  const memGreeting = (): string | null => {
    if (!rxMemory.isReturning()) return null;
    const m = rxMemory.get();
    const other = rxMemory.otherLastApp(currentAppId);
    const tops = rxMemory.topTopics(2);
    const bonus = visitResult.awardedEnergy > 0 ? (lang === 'sl' ? ` Za obisk si prejel +${visitResult.awardedEnergy} ⚡.` : ` You earned +${visitResult.awardedEnergy} ⚡ for this visit.`) : '';
    if (lang === 'sl') {
      return `Spet živjo${m.name ? ', ' + m.name : ''}! Tvoj RXDEV1 te je pogrešal.` +
        (other ? ` Zadnjič si bil še pri ${appNameOf(other)}.` : '') +
        (tops.length ? ` Največ te zanima: ${tops.join(', ')}.` : '') + (rxMemory.notes().length ? ` Spomnim se tudi: ${rxMemory.notes().slice(-1)[0]}.` : '') + bonus + ' S čim ti pomagam?';
    }
    return `Welcome back${m.name ? ', ' + m.name : ''}! ` +
      (other ? `Last time you were in ${appNameOf(other)}. ` : '') +
      (tops.length ? `You are mostly into: ${tops.join(', ')}. ` : '') + (rxMemory.notes().length ? `I also remember: ${rxMemory.notes().slice(-1)[0]}. ` : '') + (bonus.trim() ? bonus.trim() + ' ' : '') + 'How can I help?';
  };
  const welcomeText =
    memGreeting() ||
    (visitResult.awardedEnergy > 0
      ? lang === 'sl'
        ? `Živjo! Sem zeleni RXDEV1. Za obisk aplikacije si pravkar prejel +${visitResult.awardedEnergy} ⚡ Energije za 2× Turbo v RXHQ!`
        : `Hi! I am green RXDEV1. You just earned +${visitResult.awardedEnergy} ⚡ Energy for visiting this RAXDEV app!`
      : lang === 'sl'
        ? 'Živjo! Sem zeleni RXDEV1 — tvoj stalni offline pomočnik. Klikni hitri gumb spodaj, vprašaj me karkoli ali vpiši skrito kodo!'
        : 'Hi! I am green RXDEV1 — your permanent offline helper. Tap a quick action below, ask anything, or enter a secret code!');
  appendMessage('bot', welcomeText);

  const renderQuickButtons = () => {
    quickRow.innerHTML = '';
    const actions = getContextualQuickActions(currentAppId, lang);
    actions.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rx-quick-btn';
      btn.textContent = act.label;
      btn.addEventListener('click', () => handleAsk(act.prompt, act.label));
      quickRow.appendChild(btn);
    });
  };

  const renderAppSwitcher = () => {
    appList.innerHTML = '';
    const st = bridge.getState();
    const canEarnEnergy = st.visitedAppsToday.length < 3;
    const apps = getActiveRaxdevCatalog().filter((a) => a.status === 'live');
    apps.forEach((app) => {
      const a = document.createElement('a');
      a.className = 'rx-app-item';
      a.href = app.url;
      if (app.id !== currentAppId) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.addEventListener('click', () => bridge.registerAppVisit(app.id));
      }
      const left = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'rx-app-name';
      name.textContent = app.name;
      const desc = document.createElement('div');
      desc.className = 'rx-app-desc';
      desc.textContent = lang === 'sl' ? app.shortDescSl : app.shortDescEn;
      left.append(name, desc);

      const badge = document.createElement('span');
      badge.className = 'rx-app-badge';
      const isHere = app.id === currentAppId;
      const visitedToday = st.visitedAppsToday.includes(app.id);
      const visitedEver = st.visitedAppsAllTime.includes(app.id);
      badge.textContent = isHere
        ? lang === 'sl'
          ? 'TUKAJ'
          : 'HERE'
        : !visitedToday && canEarnEnergy
          ? '+35 ⚡'
          : visitedEver
            ? '✓'
            : app.badge;
      a.append(left, badge);
      appList.appendChild(a);
    });
  };
  void fetchLiveRaxdevCatalog().then(() => renderAppSwitcher());

  const syncUiCopy = (state: RaxdevBridgeState, user: AuthUserProfile | null) => {
    chatTabBtn.textContent = lang === 'sl' ? 'RXDEV1 Pomoč' : 'RXDEV1 Helper';
    pocketTabBtn.textContent = lang === 'sl' ? 'Moj račun' : 'My account';
    input.placeholder = lang === 'sl' ? 'Vprašaj ali vpiši kodo...' : 'Ask or enter code...';
    sendBtn.setAttribute('aria-label', lang === 'sl' ? 'Pošlji' : 'Send');
    langBtn.textContent = lang.toUpperCase();

    rxStat.labelEl.textContent = lang === 'sl' ? 'Redki RX' : 'Scarce RX';
    mrxStat.labelEl.textContent = lang === 'sl' ? 'Delovni mRX' : 'Working mRX';
    energyStat.labelEl.textContent = lang === 'sl' ? '⚡ Energija' : '⚡ Energy';
    diamondStat.labelEl.textContent = lang === 'sl' ? '💎 Diamanti' : '💎 Diamonds';
    rxpStat.labelEl.textContent = lang === 'sl' ? 'RXP Sezona' : 'Seasonal RXP';
    renderMemCard();
    walletLabel.textContent = lang === 'sl' ? 'Denarnica' : 'Wallet';
    ecoBtn.textContent = lang === 'sl' ? '? Kako deluje ekonomija' : '? How the economy works';
    appsLabel.textContent = lang === 'sl' ? 'RAXDEV aplikacije' : 'RAXDEV apps';

    rxStat.valEl.textContent = state.rxCoins.toLocaleString('en-US', { maximumFractionDigits: 1 });
    mrxStat.valEl.textContent = formatNum(state.mRxCoins);
    energyStat.valEl.textContent = `${Math.floor(state.energy)}/${state.maxEnergy}`;
    diamondStat.valEl.textContent = formatNum(state.raxDiamonds);
    rxpStat.valEl.textContent = formatNum(state.seasonalRxp);

    if (user) {
      if (user.avatarUrl) {
        authAvatarImg.src = user.avatarUrl;
        authAvatarImg.alt = user.username;
        authAvatarImg.style.display = 'block';
        authAvatarFallback.style.display = 'none';
      } else {
        authAvatarImg.style.display = 'none';
        authAvatarFallback.style.display = 'flex';
        authAvatarFallback.textContent = user.username.slice(0, 2).toUpperCase();
      }
      authTitle.textContent = user.username;
      authSub.textContent =
        lang === 'sl'
          ? `Google sinhronizacija · ${state.streakDays}-dnevni niz`
          : `Google sync active · ${state.streakDays}-day streak`;
      googleBtn.textContent = lang === 'sl' ? 'Odjava' : 'Sign out';
      googleBtn.className = 'rx-google-btn secondary';
    } else {
      authTitle.textContent = lang === 'sl' ? 'RX Portal račun' : 'RX Portal account';
      authSub.textContent =
        lang === 'sl'
          ? 'Prijavi se z Google, da te RXDEV1 prepozna povsod'
          : 'Sign in with Google so RXDEV1 knows you everywhere';
      googleBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/></svg><span></span>';
      (googleBtn.lastChild as HTMLElement).textContent = lang === 'sl' ? 'Prijava z Google' : 'Sign in with Google';
      googleBtn.className = 'rx-google-btn';
    }
  };

  const setTab = (next: 'chat' | 'pocket') => {
    activeTab = next;
    chatTabBtn.classList.toggle('active', next === 'chat');
    pocketTabBtn.classList.toggle('active', next === 'pocket');
    chatContainer.style.display = next === 'chat' ? 'flex' : 'none';
    pocketContainer.style.display = next === 'pocket' ? 'flex' : 'none';
  };

  // Okno se vedno odpre ob robotku (nad njim, če ni prostora pa pod njim) in se premika skupaj z njim.
  const positionPanel = () => {
    if (!panelOpen) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const M = 8;
    const GAP = 10;
    const r = stage.getBoundingClientRect();
    const headY = r.top + 14; // vrh robotkove glave
    const pw = Math.min(384, vw - M * 2);
    const cx = r.left + r.width / 2;
    const left = Math.max(M, Math.min(vw - pw - M, cx - pw / 2));
    const spaceAbove = headY - GAP - M;
    const spaceBelow = vh - r.bottom - GAP - M;
    const side = spaceAbove >= 360 || spaceAbove >= spaceBelow ? 'above' : 'below';
    const maxH = Math.max(220, Math.min(600, side === 'above' ? spaceAbove : spaceBelow));
    panel.style.width = `${pw}px`;
    panel.style.left = `${Math.round(left)}px`;
    panel.style.maxHeight = `${Math.round(maxH)}px`;
    panel.style.setProperty('--msgmax', `${Math.max(110, Math.round(maxH - 255))}px`);
    if (side === 'above') {
      panel.style.top = 'auto';
      panel.style.bottom = `${Math.round(vh - headY + GAP)}px`;
    } else {
      panel.style.bottom = 'auto';
      panel.style.top = `${Math.round(r.bottom + GAP)}px`;
    }
    panel.dataset.side = side;
    const tailX = Math.max(24, Math.min(pw - 24, cx - left));
    panel.style.setProperty('--tx-pos', `${Math.round(tailX)}px`);
    panel.style.setProperty('--ox', `${Math.round(tailX)}px`);
    panel.style.setProperty('--oy', side === 'above' ? '100%' : '0%');
    panel.style.setProperty('--dy', side === 'above' ? '10px' : '-10px');
    msgList.scrollTop = msgList.scrollHeight; // po premiku vedno pokaži zadnje sporočilo
  };

  const setPanelOpen = (next: boolean, tab?: 'chat' | 'pocket') => {
    panelOpen = next;
    if (next) void loadRaxdevSdkBrain(); // pamet se naloži že ob odprtju klepeta
    if (tab) setTab(tab);
    panel.classList.toggle('open', next);
    positionPanel();
  };

  const handleAsk = async (raw: string, displayLabel?: string) => {
    const text = raw.trim();
    if (!text) return;
    appendMessage('user', displayLabel || text);
    const typing = document.createElement('div');
    typing.className = 'rx-typing';
    typing.innerHTML = '<i></i><i></i><i></i>';
    msgList.appendChild(typing);
    msgList.scrollTop = msgList.scrollHeight;
    const typedAt = performance.now();
    const st = bridge.getState();
    const noteMatch = text.match(/^\s*(?:prosim,?\s*)?(?:zapomni si|zapomni|remember(?: that)?)\s*[:,-]?\s*(.+)$/i);
    const unnoteMatch = text.match(/^\s*(?:pozabi|forget)\s*[:,-]\s*(.+)$/i);
    const wantsNotes = /kaj si si zapomnil|moji zapiski|kaj ve[sš] o meni|what did you remember|my notes|what do you know about me/i.test(text);
    const wantsForget = /pozabi me|izbri[sš]i (moj )?spomin|forget me|delete my memory/i.test(text);
    const wantsRecall = /remember me|se me spomni|me pozna[sš]|kaj ve[sš] o meni|kdo sem|do you remember me|what do you know about me|who am i/i.test(text);
    let memText: string | null = null;
    const recallLike = /^\s*(remember me|zapomni si me|do you remember)\b/i.test(text);
    if (noteMatch && !recallLike && noteMatch[1].trim().length > 1) {
      noteMatch[1] = noteMatch[1].trim().replace(/^(da|that)\s+/i, '');
      const ok = rxMemory.addNote(noteMatch[1]);
      memText = ok
        ? (lang === 'sl'
          ? `Zapomnil sem si: "${noteMatch[1].trim()}". To bom vedel v vseh igrah in aplikacijah RX Portala. Za izbris napiši "pozabi: ${noteMatch[1].trim().split(' ').slice(0, 2).join(' ')}".`
          : `Got it, I will remember: "${noteMatch[1].trim()}". I will know this in every RX Portal game and app. To remove it, write "forget: ${noteMatch[1].trim().split(' ').slice(0, 2).join(' ')}".`)
        : (lang === 'sl'
          ? 'Da si te lahko zapomnim za naprej, se najprej prijavi z Google v RX Portal (zavihek Moj račun). Potem mi ponovi, kaj naj si zapomnim.'
          : 'To remember things about you, please sign in with Google to the RX Portal first (My account tab). Then tell me again what to remember.');
    } else if (unnoteMatch && !/^\s*(pozabi|forget)\s+me\b/i.test(text)) {
      const n = rxMemory.removeNote(unnoteMatch[1]);
      memText = n
        ? (lang === 'sl' ? `Pozabil sem ${n === 1 ? 'zapisek' : n + ' zapiske'} o "${unnoteMatch[1].trim()}".` : `I forgot ${n === 1 ? 'the note' : n + ' notes'} about "${unnoteMatch[1].trim()}".`)
        : (lang === 'sl' ? `O "${unnoteMatch[1].trim()}" nimam nobenega zapiska.` : `I have no note about "${unnoteMatch[1].trim()}".`);
    } else if (wantsForget) {
      await rxMemory.forget();
      memText = lang === 'sl' ? 'Končano, vse o tebi sem pozabil. Začniva na novo!' : 'Done, I forgot everything about you. Let us start fresh!';
    } else if (wantsRecall || wantsNotes) {
      const m = rxMemory.get();
      const tops = rxMemory.topTopics(3);
      const notes = rxMemory.notes();
      const nm = m.name ? (lang === 'sl' ? `Ti si ${m.name}. ` : `You are ${m.name}. `) : '';
      const notesTxt = notes.length
        ? (lang === 'sl' ? ` Zapomnil sem si: ${notes.map((n) => '"' + n + '"').join(', ')}.` : ` I remember: ${notes.map((n) => '"' + n + '"').join(', ')}.`)
        : '';
      const hint = rxMemory.isSignedIn()
        ? (lang === 'sl' ? ' Novo stvar mi naroči z "zapomni si ...".' : ' Tell me something new with "remember ...".')
        : (lang === 'sl' ? ' Če se prijaviš z Google v RX Portal, si lahko zapomnim tudi tisto, kar mi izrecno naročiš.' : ' Sign in with Google to the RX Portal and I can also remember what you tell me to.');
      if (rxMemory.isReturning() || notes.length) {
        memText = lang === 'sl'
          ? `${nm}To je najin ${m.visits}. obisk, obiskal si ${rxMemory.appsCount()} aplikacij RX Portala${tops.length ? ', največ te zanima: ' + tops.join(', ') : ''}.${notesTxt}${hint}`
          : `${nm}This is our visit number ${m.visits}, you have seen ${rxMemory.appsCount()} RX Portal apps${tops.length ? ', mostly into: ' + tops.join(', ') : ''}.${notesTxt}${hint}`;
      } else {
        memText = (lang === 'sl' ? 'Še se spoznavava. Povej, kaj te zanima.' : 'We are just getting to know each other. Tell me what you like.') + hint;
      }
    }
    let reply = memText ? ({ text: memText } as BrainReply) : askRaxdevBrain(text, lang, {
      appId: currentAppId,
      mRxCoins: st.mRxCoins,
      rxCoins: st.rxCoins,
      diamonds: st.raxDiamonds,
      energy: st.energy,
      seasonalRxp: st.seasonalRxp,
      signedIn: Boolean(bridge.getUser()),
      alreadyRedeemed: st.redeemedCodes,
    });

    // PAMET = /bot-sdk/ (raxdev-engine + raxdev-brain*). Pocket OS obdrži samo skrite kode in ukaz za vrtinec.
    // Če bot-sdk odgovora ne pozna, ostane odgovor Pocket OS (npr. stanje energije ali denarnice).
    const codeKey = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const pocketOnly = Boolean(memText) || Boolean(RXDEV1_SECRET_CODES[codeKey]) || reply.effect === 'vortex';
    if (!pocketOnly) {
      await loadRaxdevSdkBrain();
      // Vrstni red pameti: 1) jedro (natančna pravila), 2) Pocket OS (stanje igre, kode),
      // 3) splošna pamet samo, če Pocket OS nima posebnega odgovora.
      const core = askRaxdevCore(text, lang);
      if (core) {
        reply = { text: core, effect: reply.effect === 'pop3x' ? 'pop3x' : undefined };
      } else if (reply.generic) {
        const sdk = askRaxdevSdkBrain(text, lang);
        // Če splošna pamet ne ve, jedro predlaga najbližjo aplikacijo ali konkretne možnosti.
        let fb: string | null = null;
        if (!sdk || sdk.fallback) {
          try { const c = (window as any).RAXDEV_CORE; fb = c && c.fallback ? c.fallback(text, lang) : null; } catch { fb = null; }
        }
        if (fb) reply = { text: fb, effect: reply.effect === 'pop3x' ? 'pop3x' : undefined };
        else if (sdk) reply = { text: sdk.text, effect: reply.effect === 'pop3x' ? 'pop3x' : undefined };
      }
    }

    if (!memText) {
      rxMemory.recordQuestion(text);
      if (/priporo[cč]|predlagaj|recommend|suggest|kaj naj|what should/i.test(text)) {
        const PICK: Record<string, [string, string]> = {
          'igre': ['Casino Tycoon', 'Casino Tycoon'], 'finance': ['Ratescape Academy', 'Ratescape Academy'],
          'RXHQ': ['RXHQ pisarno', 'the RXHQ office'], 'kuhanje': ['ChefDice', 'ChefDice'],
          'šport': ['GoalCompound', 'GoalCompound'], 'spletna stran': ['naročilo spletne strani pri RAXDEV', 'ordering a website from RAXDEV'],
        };
        const t = rxMemory.topTopics(4).find((k) => PICK[k]);
        if (t) {
          reply = { ...reply, text: reply.text + (lang === 'sl'
            ? `\n\nGlede na to, kar te zanima (${t}), ti bi najbolj ustrezal(a) ${PICK[t][0]}.`
            : `\n\nBased on your interest in ${t}, ${PICK[t][1]} could be a great fit.`) };
        }
      }
    }
    const wait = 420 - (performance.now() - typedAt);
    if (wait > 0) await new Promise((r) => window.setTimeout(r, wait));
    typing.remove();
    if (reply.rewardCode) {
      bridge.redeemSecretCode(reply.rewardCode.code, { fromExternalApp: true });
    }
    appendMessage('bot', reply.text);
    if (reply.openPocketTab) {
      const cta = document.createElement('button');
      cta.type = 'button';
      cta.className = 'rx-pocket-cta';
      cta.textContent = lang === 'sl' ? 'Odpri Pocket OS →' : 'Open Pocket OS →';
      cta.addEventListener('click', () => setTab('pocket'));
      msgList.appendChild(cta);
      msgList.scrollTop = msgList.scrollHeight;
    }
    if (reply.effect === 'vortex') {
      triggerRobotTap(rig, 'vortex');
    } else if (reply.effect === 'pop3x') {
      triggerRobotTap(rig, 'pop3x');
    }
  };

  chatTabBtn.addEventListener('click', () => setTab('chat'));
  pocketTabBtn.addEventListener('click', () => setTab('pocket'));
  closeBtn.addEventListener('click', () => setPanelOpen(false));
  spinBtn.addEventListener('click', () => triggerRobotTap(rig, 'vortex'));
  // Ko stran zamenja jezik (SL/EN na portalu), ga zamenja tudi RXDEV1.
  const langObserver = new MutationObserver(() => {
    const pageLang: BrainLang = (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'sl';
    if (pageLang === lang) return;
    lang = pageLang;
    try { window.localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* ignore */ }
    renderQuickButtons();
    renderAppSwitcher();
    syncUiCopy(bridge.getState(), bridge.getUser());
  });
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  langBtn.addEventListener('click', () => {
    lang = lang === 'sl' ? 'en' : 'sl';
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    renderQuickButtons();
    renderAppSwitcher();
    syncUiCopy(bridge.getState(), bridge.getUser());
  });

  googleBtn.addEventListener('click', () => {
    if (bridge.getUser()) {
      void bridge.signOut();
    } else {
      void bridge.signInWithGoogle();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value;
    input.value = '';
    handleAsk(val);
  });

  renderQuickButtons();
  renderAppSwitcher();
  let liveRig: ReturnType<typeof createRxVoxelRobot> | null = null;
  let memUserId: string | null = null;
  const syncMemUser = (usr: AuthUserProfile | null) => {
    if (usr && usr.id !== memUserId) {
      memUserId = usr.id;
      void rxMemory.attachUser(usr.id, usr.username).then(() => renderMemCard());
    } else if (!usr && memUserId) {
      memUserId = null;
      rxMemory.detachUser();
    }
  };
  syncMemUser(bridge.getUser());
  const unsubscribeBridge = bridge.subscribe((st, usr) => {
    syncMemUser(usr);
    syncUiCopy(st, usr);
    if (liveRig) {
      setRobotInnerCoreColor(liveRig, st.innerCoreMode);
    }
  });

  // =========================================================================
  // LOCKED GREEN 3D RX ASTRO (RXDEV1) TRANSPARENT CORNER RENDERER
  // =========================================================================
  let isSoftwareGl = false;
  try {
    const probe = document.createElement('canvas');
    const glProbe = probe.getContext('webgl2') || probe.getContext('webgl');
    if (glProbe) {
      const dbg = glProbe.getExtension('WEBGL_debug_renderer_info');
      const rStr = dbg
        ? String(glProbe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(glProbe.getParameter(glProbe.RENDERER) || '');
      isSoftwareGl = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rStr);
      try { glProbe.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* ignore */ }
    }
  } catch {
    isSoftwareGl = false;
  }

  const BASE_W = 148;
  const BASE_H = 174;
  // Povečano platno med poskokom/vrtincem: centrirano nad podlogo (kamera ostane ista, zato se robotek ne premakne).
  const EXPAND_W = 440;
  const EXPAND_H = 620;
  const EXPAND_PAD_BOTTOM = 40;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(BASE_W, BASE_H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.className = 'rx-canvas';
  stage.appendChild(renderer.domElement);
  // Če brskalnik odvzame 3D (preveč 3D strani hkrati), robotka obnovi, namesto da izgine.
  renderer.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); }, false);
  renderer.domElement.addEventListener('webglcontextrestored', () => { lastT = performance.now(); }, false);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.72;

  const camera = new THREE.PerspectiveCamera(34, BASE_W / BASE_H, 0.1, 40);
  camera.position.set(0.22, 1.18, 4.45);
  camera.lookAt(0, 0.96, 0);

  // ===== RXDEV1 3D podloga: svetleč obroč + zelen sij, robotek lebdi nad njo =====
  const padGroup = new THREE.Group();
  const padGlowCanvas = document.createElement('canvas');
  padGlowCanvas.width = padGlowCanvas.height = 128;
  {
    const g = padGlowCanvas.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(74,222,128,0.95)');
    grd.addColorStop(0.35, 'rgba(34,197,94,0.55)');
    grd.addColorStop(0.7, 'rgba(22,163,74,0.16)');
    grd.addColorStop(1, 'rgba(22,163,74,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  }
  const padGlowTex = new THREE.CanvasTexture(padGlowCanvas);
  padGlowTex.colorSpace = THREE.SRGBColorSpace;
  const padGlowMat = new THREE.MeshBasicMaterial({ map: padGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const padGlow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), padGlowMat);
  padGlow.rotation.x = -Math.PI / 2;
  padGlow.position.y = 0.004;
  padGroup.add(padGlow);

  const padDiscMat = new THREE.MeshStandardMaterial({ color: 0x07140c, metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.82 });
  const padDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.05, 56), padDiscMat);
  padDisc.position.y = -0.03;
  padGroup.add(padDisc);

  const ringOuterMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.6, metalness: 0.55, roughness: 0.28 });
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 12, 72), ringOuterMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.0;
  padGroup.add(ringOuter);

  const ringInnerMat = new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.85 });
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.011, 8, 64, Math.PI * 1.55), ringInnerMat);
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = 0.012;
  padGroup.add(ringInner);

  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 4; beamCanvas.height = 64;
  {
    const g = beamCanvas.getContext('2d')!;
    const grd = g.createLinearGradient(0, 64, 0, 0);
    grd.addColorStop(0, 'rgba(74,222,128,0.42)');
    grd.addColorStop(1, 'rgba(74,222,128,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 4, 64);
  }
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.55, 40, 1, true), beamMat);
  beam.position.y = 0.275;
  padGroup.add(beam);

  const padLight = new THREE.PointLight(0x22c55e, 2.2, 2.6, 1.6);
  padLight.position.set(0, 0.22, 0.25);
  padGroup.add(padLight);

  const hemi = new THREE.HemisphereLight(0xfff6e8, 0x1e293b, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e0, 1.35);
  key.position.set(3.2, 5.5, 4.5);
  scene.add(key);

  const geomCache = createVoxelGeometryCache();
  // Exact locked flagship green RX Astro ('scout'), synced to the user's chosen inner core color!
  const rig = createRxVoxelRobot('scout', geomCache, 0, {
    disableBuiltInDesk: true,
    maxPopScale: 3.0,
    innerCoreMode: bridge.getState().innerCoreMode,
  });
  liveRig = rig;
  scene.add(rig.root);
  scene.add(padGroup);
  const HOVER_Y = 0.16;

  // Draggable + 1-click (3x Pop + Pocket OS) + 2-click (Full Forward Cube Vortex)
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let startRight = 14;
  let startBottom = 14;
  let movedDist = 0;
  let clickTimer: number | null = null;
  let lastClickAt = 0;

  const onStageDown = (e: PointerEvent) => {
    isDragging = true;
    movedDist = 0;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    const rect = anchor.getBoundingClientRect();
    startRight = Math.max(8, window.innerWidth - rect.right);
    startBottom = Math.max(8, window.innerHeight - rect.bottom);
    stage.setPointerCapture(e.pointerId);
  };

  const onStageMove = (e: PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    movedDist = Math.max(movedDist, Math.hypot(dx, dy));
    if (movedDist > 6) {
      const nextRight = Math.max(8, Math.min(window.innerWidth - BASE_W - 8, startRight - dx));
      const nextBottom = Math.max(8, Math.min(window.innerHeight - BASE_H - 8, startBottom - dy));
      anchor.style.right = `${nextRight}px`;
      anchor.style.bottom = `${nextBottom}px`;
      positionPanel();
    }
  };

  const onStageUp = (e: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    try {
      stage.releasePointerCapture(e.pointerId);
    } catch {
      // ignore release errors
    }

    if (movedDist > 6) {
      const rect = anchor.getBoundingClientRect();
      try {
        window.localStorage.setItem(
          POS_STORAGE_KEY,
          JSON.stringify({
            right: Math.round(window.innerWidth - rect.right),
            bottom: Math.round(window.innerHeight - rect.bottom),
          })
        );
      } catch {
        // ignore storage errors
      }
      return;
    }

    const now = performance.now();
    if (now - lastClickAt < 290) {
      // Double click -> Continuous Forward 360° Cube Vortex!
      if (clickTimer !== null) {
        window.clearTimeout(clickTimer);
        clickTimer = null;
      }
      lastClickAt = 0;
      triggerRobotTap(rig, 'vortex');
    } else {
      lastClickAt = now;
      clickTimer = window.setTimeout(() => {
        clickTimer = null;
        triggerRobotTap(rig, 'pop3x');
        setPanelOpen(!panelOpen);
      }, 260);
    }
  };

  stage.addEventListener('pointerdown', onStageDown);
  stage.addEventListener('pointermove', onStageMove);

  // Ob spremembi velikosti okna robotek ostane na zaslonu, okno pa ob njem.
  const onWinResize = () => {
    const rect = anchor.getBoundingClientRect();
    const right = Math.max(8, Math.min(window.innerWidth - BASE_W - 8, window.innerWidth - rect.right));
    const bottom = Math.max(8, Math.min(window.innerHeight - BASE_H - 8, window.innerHeight - rect.bottom));
    anchor.style.right = `${right}px`;
    anchor.style.bottom = `${bottom}px`;
    positionPanel();
  };
  window.addEventListener('resize', onWinResize, { passive: true });
  stage.addEventListener('pointerup', onStageUp);

  let rafId = 0;
  let disposed = false;
  let lastT = performance.now();
  let elapsed = 0;
  let currentExpanded = false;
  let awayState: 'home' | 'leaving' | 'gone' | 'coming' | 'tour' = 'home';
  let tourStep = -1; // -1 čaka na postavitev, 0 hodi z leve v desni kot, 1 maha, 3 v ikono
  let walkX = 0, walkT = 0, walkDir = 1, walkGoal = 0, padFade = 1;
  let pendingOpen: 'chat' | 'pocket' | null = null;

  const tick = (now: number) => {
    if (disposed) return;

    // Lazy pause when browser tab is hidden (0% CPU/GPU usage!)
    if (document.visibilityState === 'hidden') {
      lastT = now;
      rafId = window.requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min(Math.max((now - lastT) / 1000, 0.001), 0.05);
    lastT = now;
    elapsed += dt;

    if (awayState === 'gone') {
      rafId = window.requestAnimationFrame(tick);
      return; // robotek je odšel: nič ne riše
    }
    let pose: 'idle' | 'walk' = 'idle';
    if (awayState === 'tour') {
      walkT += dt;
      if (panelOpen) {
        // obiskovalec ga je tapnil: ostane doma
        awayState = 'home';
        rig.root.rotation.y = 0;
        anchor.style.transform = '';
        anchor.style.opacity = '';
        hintBadge.style.visibility = '';
        syncCallChip();
      } else if (tourStep >= 0) {
        let face = 0;
        if (tourStep === 0) {
          pose = 'walk'; face = Math.PI / 2;
          walkX = Math.min(0, walkX + Math.max(150, window.innerWidth / 6) * dt);
          if (walkX === 0) { tourStep = 1; walkT = 0; rig.waveTimer = 0.5; rig.happyTimer = 0.5; }
        } else if (tourStep === 1) {
          if (walkT > 0.5) { tourStep = 3; walkT = 0; }
        }
        rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, face, 8, dt);
        if (tourStep === 3) {
          // značka ostane pri miru; robotek in podloga se skrijeta vanjo
          if (hintBadge.style.visibility !== 'hidden') { hintBadge.style.visibility = 'hidden'; syncCallChip(); }
          const q = Math.min(1, walkT / 0.45);
          anchor.style.transformOrigin = '50% calc(100% - 10px)';
          anchor.style.transform = `scale(${1 - q * q * 0.96})`;
          anchor.style.opacity = String(1 - q * q * q);
          if (q >= 1) {
            awayState = 'gone';
            anchor.classList.add('away');
            anchor.style.transform = '';
            anchor.style.opacity = '';
            hintBadge.style.visibility = '';
            rig.root.rotation.y = 0;
            syncCallChip();
          }
        } else {
          anchor.style.transform = `translateX(${walkX.toFixed(1)}px)`;
        }
      }
    } else if (awayState === 'leaving' || awayState === 'coming') {
      walkT += dt;
      const leaving = awayState === 'leaving';
      const turnT = leaving ? 0.9 : 0;           // pri odhodu najprej pomaha
      if (walkT > turnT) pose = 'walk';
      const face = walkT > turnT && (leaving || walkX !== 0) ? walkDir * (leaving ? 1 : -1) * Math.PI / 2 : 0;
      rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, face, 8, dt);
      padFade = THREE.MathUtils.damp(padFade, leaving ? 0 : (walkX === 0 ? 1 : 0), leaving ? 4 : 3, dt);
      padGroup.scale.setScalar(0.25 + padFade * 0.75);
      if (walkT > turnT + 0.25) {
        const speed = Math.min(340, 110 + (walkT - turnT) * 300);
        if (leaving) {
          walkX += walkDir * speed * dt;
          if (Math.random() < dt * 22) dust();
          if (Math.abs(walkX) > walkGoal) finishAway();
        } else {
          const step = speed * dt;
          walkX = Math.abs(walkX) <= step ? 0 : walkX - Math.sign(walkX) * step;
          if (walkX !== 0 && Math.random() < dt * 14) dust();
          if (walkX === 0 && Math.abs(rig.root.rotation.y) < 0.05) finishReturn();
        }
        anchor.style.transform = walkX ? `translateX(${walkX.toFixed(1)}px)` : '';
      }
    }
    updateRxRobot(rig, elapsed, dt, pose);

    // Robotek lebdi nad podlogo, obroč se počasi vrti in sveti (močneje med vrtincem/poskokom).
    rig.root.position.y = HOVER_Y + Math.sin(elapsed * 1.7) * 0.035;
    const boost = Math.min(1, rig.currentVortexEnvelope * 1.5 + (rig.currentVisualScale - 1) * 0.6);
    ringInner.rotation.z = elapsed * 0.9;
    ringOuterMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 2.2) * 0.25 + boost * 1.4;
    padGlowMat.opacity = 0.75 + Math.sin(elapsed * 2.2) * 0.15 + boost * 0.25;
    beamMat.opacity = 0.6 + boost * 0.4;
    padLight.intensity = 2.0 + Math.sin(elapsed * 2.2) * 0.4 + boost * 2.5;

    // Med poskokom/vrtincem se platno poveča ENAKOMERNO okoli podloge; kamera ostane ista (setViewOffset),
    // zato robotek ostane točno nad podlogo RXDEV1 in se nič ne odreže.
    const needsExpand = rig.currentVisualScale > 1.04 || rig.currentVortexEnvelope > 0.01;
    if (needsExpand !== currentExpanded) {
      currentExpanded = needsExpand;
      const cv = renderer.domElement;
      if (needsExpand) {
        const offX = -(EXPAND_W - BASE_W) / 2;
        const offY = -(EXPAND_H - BASE_H - EXPAND_PAD_BOTTOM);
        renderer.setSize(EXPAND_W, EXPAND_H);
        camera.setViewOffset(BASE_W, BASE_H, offX, offY, EXPAND_W, EXPAND_H);
        cv.style.right = `${offX}px`;
        cv.style.bottom = `${-EXPAND_PAD_BOTTOM}px`;
      } else {
        renderer.setSize(BASE_W, BASE_H);
        camera.clearViewOffset();
        cv.style.right = '0px';
        cv.style.bottom = '0px';
      }
      camera.aspect = BASE_W / BASE_H;
      camera.updateProjectionMatrix();
    }

    // V mirovanju (okno zaprto, brez animacije) riše vsako drugo sličico: stran ostane gladka.
    idleFrame = (idleFrame + 1) & 1;
    const calm = !panelOpen && awayState === 'home' && !currentExpanded && rig.waveTimer <= 0 && rig.happyTimer <= 0;
    if (!calm || idleFrame === 0) renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  };
  let idleFrame = 0;

  // Vstopni sprehod (vklopi ga stran z window.RAXDEV_BOT_TOUR): z leve čez zaslon v desni kot, pomaha, v ikono.
  const flags = window as unknown as { RAXDEV_BOT_TOUR?: boolean };
  if (flags.RAXDEV_BOT_TOUR) {
    flags.RAXDEV_BOT_TOUR = false;
    awayState = 'tour';
    anchor.style.opacity = '0';
    const start = () => { // šele ko so vsi elementi pripravljeni in stran reče "zdaj" (RAXDEV_BOT_HOLD)
      if (disposed || awayState !== 'tour') return;
      if ((window as unknown as { RAXDEV_BOT_HOLD?: boolean }).RAXDEV_BOT_HOLD) { window.setTimeout(start, 100); return; }
      anchor.style.opacity = '';
      const r = anchor.getBoundingClientRect();
      anchor.classList.remove('away');
      walkDir = 1;
      walkX = -(r.right + 40); // vedno pride z leve strani in prehodi cel zaslon
      rig.root.rotation.y = Math.PI / 2;
      anchor.style.transform = `translateX(${walkX}px)`;
      tourStep = 0;
      syncCallChip();
    };
    window.setTimeout(start, 0);
  }

  rafId = window.requestAnimationFrame(tick);

  // ===== WOW odhod / prihod =====
  function dust(): void {
    const r = stage.getBoundingClientRect();
    for (let i = 0; i < 2; i++) {
      const d = document.createElement('span');
      d.className = 'rx-dust' + (Math.random() < 0.45 ? ' w' : '');
      d.style.left = `${r.left + r.width / 2 - walkDir * 18 + (Math.random() - 0.5) * 30}px`;
      d.style.top = `${r.top + r.height * (0.55 + Math.random() * 0.35)}px`;
      d.style.setProperty('--dx', `${-walkDir * (20 + Math.random() * 50)}px`);
      d.style.setProperty('--dy', `${-10 - Math.random() * 40}px`);
      shadow.appendChild(d);
      window.setTimeout(() => d.remove(), 950);
    }
  }
  function finishAway(): void {
    awayState = 'gone';
    anchor.classList.add('away');
    anchor.style.transform = '';
    try { window.localStorage.setItem(AWAY_KEY, String(Date.now())); } catch { /* ignore */ }
    syncCallChip();
  }
  function finishReturn(): void {
    awayState = 'home';
    rig.root.rotation.y = 0;
    padGroup.scale.setScalar(1);
    anchor.style.transform = '';
    rig.waveTimer = 1.6; rig.happyTimer = 1.6;
    if (pendingOpen) { const t = pendingOpen; pendingOpen = null; window.setTimeout(() => setPanelOpen(true, t), 380); }
  }
  function goAway(): void {
    if (awayState !== 'home') return;
    setPanelOpen(false);
    const r = anchor.getBoundingClientRect();
    walkDir = r.left + r.width / 2 > window.innerWidth / 2 ? 1 : -1;
    walkGoal = walkDir > 0 ? window.innerWidth - r.left + 60 : r.right + 60;
    walkX = 0; walkT = 0; padFade = 1;
    rig.waveTimer = 0.9; rig.happyTimer = 0.9;
    awayState = 'leaving';
  }
  function comeBack(tab?: 'chat' | 'pocket'): void {
    try { window.localStorage.removeItem(AWAY_KEY); } catch { /* ignore */ }
    if (awayState === 'home' || awayState === 'coming' || awayState === 'tour') { if (tab) setPanelOpen(true, tab); return; }
    pendingOpen = tab || null;
    anchor.classList.remove('away');
    const r = anchor.getBoundingClientRect();
    walkDir = r.left + r.width / 2 > window.innerWidth / 2 ? 1 : -1;
    walkX = walkDir * (walkDir > 0 ? window.innerWidth - r.left + 60 : r.right + 60);
    anchor.style.transform = `translateX(${walkX}px)`;
    rig.root.rotation.y = -walkDir * Math.PI / 2;
    walkT = 0; padFade = 0; padGroup.scale.setScalar(0.25);
    awayState = 'coming';
    syncCallChip();
    lastT = performance.now();
  }
  // Majhen gumb za klic nazaj (vsi uporabniki; prijavljeni ga lahko pokličejo tudi v Google oknu).
  const callChip = document.createElement('button');
  callChip.type = 'button';
  callChip.className = 'rx-call';
  callChip.innerHTML = '<span>RX</span>DEV1';
  callChip.title = lang === 'sl' ? 'Pokliči RXDEV1 nazaj' : 'Call RXDEV1 back';
  shadow.appendChild(callChip);
  callChip.addEventListener('click', () => comeBack('chat'));
  function syncCallChip(): void {
    const show = awayState === 'gone' || (awayState === 'tour' && tourStep === 3);
    callChip.classList.toggle('on', show);
    // na istem mestu, kjer je bil napis pod robotkom
    const cs = window.getComputedStyle(anchor);
    callChip.style.right = `${(parseFloat(cs.right) || 14) + BASE_W / 2}px`;
    callChip.style.bottom = `${(parseFloat(cs.bottom) || 14) + 2}px`;
  }
  bridge.subscribe(() => syncCallChip());
  wowBtn.addEventListener('click', (e) => { e.stopPropagation(); goAway(); });
  let startedAway = false;
  try {
    const v = window.localStorage.getItem(AWAY_KEY);
    const t = v ? Number(v) : 0;
    startedAway = t > 1 && Date.now() - t < AWAY_MAX_MS; // stari zapis '1' ali potekel odhod: robotek je doma
    if (!startedAway && v) window.localStorage.removeItem(AWAY_KEY);
  } catch { /* ignore */ }
  if (startedAway) { awayState = 'gone'; anchor.classList.add('away'); syncCallChip(); }
  goAwayFn = goAway;

  openPanelFn = (tab) => (awayState === 'home' || awayState === 'tour' ? setPanelOpen(true, tab) : comeBack(tab || 'chat'));
  closePanelFn = () => setPanelOpen(false);
  triggerVortexFn = () => triggerRobotTap(rig, 'vortex');
  triggerPopFn = () => triggerRobotTap(rig, 'pop3x');

  activeCleanup = () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (clickTimer !== null) window.clearTimeout(clickTimer);
    if (energyToastTimer !== null) window.clearTimeout(energyToastTimer);
    unsubscribeBridge();
    langObserver.disconnect();
    stage.removeEventListener('pointerdown', onStageDown);
    stage.removeEventListener('pointermove', onStageMove);
    window.removeEventListener('resize', onWinResize);
    stage.removeEventListener('pointerup', onStageUp);
    disposeRxRobot(rig);
    padGroup.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    [padGlowMat, padDiscMat, ringOuterMat, ringInnerMat, beamMat].forEach((m) => m.dispose());
    padGlowTex.dispose(); beamTex.dispose();
    geomCache.dispose();
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
    host.remove();
    activeCleanup = null;
  };
}

export function unmountRaxdevPocketOsWidget(): void {
  if (activeCleanup) activeCleanup();
}

const publicApi: PocketOsPublicApi = {
  mount: mountRaxdevPocketOsWidget,
  unmount: unmountRaxdevPocketOsWidget,
  open: (tab) => openPanelFn?.(tab),
  close: () => closePanelFn?.(),
  triggerVortex: () => triggerVortexFn?.(),
  triggerPop: () => triggerPopFn?.(),
  goAway: () => goAwayFn?.(),
  mountMini: (el: HTMLElement) => { let m; try { m = getRaxdevBridge().getState().innerCoreMode; } catch { m = undefined; } return mountMiniRobot(el, m ? { innerCoreMode: m } : undefined); },
  waveMini: () => waveMiniRobot(),
  createRxButton: (size = 38, active = false) => createRxPortalButtonSvgElement(size, active),
};

if (typeof window !== 'undefined') {
  window.RAXDEV_POCKET_OS = publicApi;
  const notifyReady = (): void => {
    const cb = (window as any).__RAXDEV_POCKET_CORE_READY__;
    if (typeof cb === 'function') {
      (window as any).__RAXDEV_POCKET_CORE_READY__ = undefined;
      try {
        cb(publicApi);
      } catch {
        // ignore
      }
    }
  };
  if (!window.RAXDEV_DISABLE_AUTO_WIDGET) {
    let tries = 0;
    const safeMount = (): void => {
      try {
        mountRaxdevPocketOsWidget();
        notifyReady();
      } catch (err) {
        console.warn('[RXDEV1] zagon ni uspel, poskušam znova', err);
        activeCleanup = null;
        document.getElementById('raxdev-pocket-os-host')?.remove();
        if (++tries < 4) window.setTimeout(safeMount, 1200 * tries);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', safeMount, { once: true });
    } else {
      safeMount();
    }
  } else {
    notifyReady();
  }
}
