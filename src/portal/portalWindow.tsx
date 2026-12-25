/* RX PORTAL OKNO za vse RAXDEV aplikacije (rx-portal.js).
   To je ISTA komponenta kot v RXHQ (GooglePortalModal). Videz in vsebino popravljaj samo tam,
   nato zaženi `node scripts/build-portal.mjs`; vsi gumbi v vseh aplikacijah odpirajo to datoteko. */
import React, { useEffect, useReducer } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { GooglePortalModal } from '../components/GooglePortalModal';
import { getRaxdevBridge } from '../services/raxdevBridge';
import { watchWelcomeGem } from '../services/welcomeGem';
import { setUiThemeTarget } from '../theme/uiTheme';
import type { AuthUserProfile } from '../types/bothq';

declare const __RXP_CSS__: string;
declare const __RXP_PROPS__: string;

interface PortalOptions {
  lang?: 'sl' | 'en';
  app?: string;
  user?: () => AuthUserProfile | null;
  signIn?: () => void;
  signOut?: () => void;
  statusText?: () => string;
  statusState?: () => string;
  sync?: () => void | Promise<unknown>;
  deleteAccount?: () => void;
  onClose?: () => void;
}
/** Igra lahko pove, koliko mRX ima igralec v njej in kaj menja in kaj odpre gumb Trgovina. */
interface PortalHooks { mrx?: () => number; exchange?: () => void; shop?: () => void; toRx?: (rx: number) => boolean | void; toGems?: (gems: number) => boolean | void; rxLeft?: () => number | null }
type W = Window & {
  RX_PORTAL?: PortalHooks;
  RXPortal?: { open: (o?: PortalOptions) => void; close: () => void; isOpen: () => boolean };
  RAXDEV_POCKET_OS?: { open: (t: string) => void };
};
const w = window as W;
const HOME = 'https://raxdev-apps.github.io/';
const RXHQ = `${HOME}rxhq/`;

let host: HTMLDivElement | null = null;
let root: Root | null = null;
let opts: PortalOptions = {};
let back: Element | null = null;

function openPocket(): void {
  const run = () => w.RAXDEV_POCKET_OS?.open('pocket');
  if (w.RAXDEV_POCKET_OS) return run();
  const s = document.createElement('script');
  s.src = `${HOME}rxdev-pocket-os.js?v=25`;
  s.onload = () => window.setTimeout(run, 150);
  document.head.appendChild(s);
}

/* Barva igre: samo okvir in izbrani zavihek. Postavitev, ikone in podatki so povsod isti.
   Barva pride iz catalog.json (accent) in se potemni, dokler ni bel napis na njej dobro berljiv. */
const ACCENTS: Record<string, string> = { 'casino-tycoon': '#b01e3a' };
const GREEN = new Set(['rxhq', 'bothq', 'raxdev-home', 'portal', '']);

function readable(hex: string): string | null {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return null;
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (c: number[]) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  while (1.05 / (lum(rgb) + 0.05) < 4.7) rgb = rgb.map((v) => v * 0.96);
  return `rgb(${rgb.map(Math.round).join(' ')})`;
}

async function paintAccent(app: string): Promise<void> {
  if (GREEN.has(app)) return;
  const key = `rxp_accent_${app}`;
  const put = (c?: string | null) => { const v = c && readable(c); if (v) host?.style.setProperty('--rx-tab', v); };
  try { put(ACCENTS[app] ?? localStorage.getItem(key)); } catch { /* brez shrambe */ }
  if (ACCENTS[app]) return;
  try {
    const cat = await (await fetch(`${HOME}catalog.json`)).json();
    const c = cat.projects?.find((p: { id: string }) => p.id === app)?.accent;
    if (typeof c === 'string') { put(c); localStorage.setItem(key, c); }
  } catch { /* ostane zelena */ }
}

const PortalHost: React.FC = () => {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const bridge = getRaxdevBridge();
  useEffect(() => {
    void bridge.initAuth();
    watchWelcomeGem();
    const off = bridge.subscribe(() => refresh());
    const timer = window.setInterval(refresh, 1000);
    return () => {
      off();
      window.clearInterval(timer);
    };
  }, [bridge]);

  const st = bridge.getState();
  const hooks = w.RX_PORTAL;
  const own = typeof hooks?.mrx === 'function';
  return (
    <GooglePortalModal
      lang={opts.lang ?? 'sl'}
      appId={opts.app === 'raxdev-home' ? 'portal' : opts.app === 'rxhq' ? 'bothq' : opts.app}
      external
      ownMrx={own}
      authUser={opts.user ? opts.user() : bridge.getUser()}
      mRxCoins={own ? hooks!.mrx!() : st.mRxCoins}
      rxCoins={st.rxCoins}
      gems={st.raxDiamonds}
      seasonalRxp={st.seasonalRxp}
      onSignIn={() => (opts.signIn ? opts.signIn() : void bridge.signInWithGoogle())}
      onSignOut={() => (opts.signOut ? opts.signOut() : void bridge.signOut())}
      onConvertRx={hooks?.toRx && ((n) => hooks.toRx!(n))}
      onConvertGems={hooks?.toGems && ((n) => hooks.toGems!(n))}
      rxLeft={hooks?.rxLeft?.() ?? null}
      onOpenRxhq={() => (hooks?.exchange ? (close(), hooks.exchange()) : window.location.assign(RXHQ))}
      onOpenShop={() => (hooks?.shop ? hooks.shop() : window.location.assign(RXHQ))}
      onOpenFullPocketOs={openPocket}
      syncText={opts.statusText?.()}
      syncState={opts.statusState?.()}
      onSync={opts.sync}
      onDeleteAccount={opts.deleteAccount && (() => { close(); opts.deleteAccount!(); })}
      onClose={close}
    />
  );
};

function close(): void {
  if (!root) return;
  root.unmount();
  root = null;
  host?.remove();
  host = null;
  if (back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true });
  opts.onClose?.();
}

function open(o: PortalOptions = {}): void {
  if (root) return;
  opts = o;
  back = document.activeElement;
  if (!document.getElementById('rxp-props')) {
    // @property v senčnem drevesu ne velja, zato gre v dokument; pisava je ista kot v RXHQ
    const s = document.createElement('style');
    s.id = 'rxp-props';
    s.textContent = __RXP_PROPS__;
    const f = document.createElement('link');
    f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
    document.head.append(s, f);
  }
  host = document.createElement('div');
  host.id = 'rx-portal-host';
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483000;color-scheme:dark light';
  const shadow = host.attachShadow({ mode: 'open' });
  const css = document.createElement('style');
  css.textContent = __RXP_CSS__;
  const box = document.createElement('div');
  box.id = 'root';
  shadow.append(css, box);
  setUiThemeTarget(host);
  void paintAccent(opts.app ?? '');
  document.body.appendChild(host);
  // tipke, dotiki in drsenje v oknu ne smejo upravljati igre pod njim
  const stop = (e: Event) => {
    if (e.type === 'keydown' && (e as KeyboardEvent).key === 'Escape') close();
    e.stopPropagation();
  };
  for (const t of ['keydown', 'keyup', 'keypress', 'click', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'wheel', 'input', 'change', 'submit', 'contextmenu'])
    host.addEventListener(t, stop, { passive: true });
  root = createRoot(box);
  root.render(<PortalHost />);
  box.tabIndex = -1;
  box.style.outline = 'none';
  box.focus({ preventScroll: true }); // tipkovnica takoj dela v oknu, brez obroča na gumbu
}

w.RXPortal = { open, close, isOpen: () => root !== null };
