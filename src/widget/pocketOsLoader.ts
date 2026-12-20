/**
 * RAXDEV Pocket OS — ultra-lahek zaganjalnik (~5 KB namesto ~880 KB ob prvem nalaganju).
 * Takoj prikaže odzivno značko RXDEV1 in izpostavi celoten window.RAXDEV_POCKET_OS API,
 * težko 3D jedro (rxdev-pocket-os-core.js) pa naloži šele ob kliku/prehodu ali po mirovanju strani.
 */

const POS_STORAGE_KEY = 'raxdev_rxdev1_corner_pos_v1';
const AWAY_KEY = 'rx_bot_away';
const AWAY_MAX_MS = 20 * 60 * 1000;
const LOADER_HOST_ID = 'raxdev-pocket-os-loader';

type OpenTab = 'chat' | 'pocket';

interface PocketOsPublicApi {
  mount: () => void;
  unmount: () => void;
  open: (tab?: OpenTab) => void;
  close: () => void;
  triggerVortex: () => void;
  triggerPop: () => void;
  goAway: () => void;
  mountMini: (el: HTMLElement) => boolean;
  waveMini: () => void;
}

declare global {
  interface Window {
    RAXDEV_POCKET_OS?: PocketOsPublicApi;
    RAXDEV_DISABLE_AUTO_WIDGET?: boolean;
    __RAXDEV_POCKET_BASE__?: string;
    __RAXDEV_POCKET_CORE_READY__?: (api: PocketOsPublicApi) => void;
  }
}

(function initPocketOsLoader() {
  if (typeof window === 'undefined') return;
  // Če je polno jedro ali nalagalnik že naložen, ne podvajamo.
  if (window.RAXDEV_POCKET_OS) return;

  const currentScript = document.currentScript as HTMLScriptElement | null;
  const scriptSrc = currentScript?.src || '';
  const query = (() => {
    try {
      return scriptSrc ? new URL(scriptSrc).search : '';
    } catch {
      return '';
    }
  })();
  const baseHref = (() => {
    try {
      return scriptSrc ? new URL('./', scriptSrc).href : 'https://raxdev-apps.github.io/';
    } catch {
      return 'https://raxdev-apps.github.io/';
    }
  })();
  const coreUrl = `${baseHref}rxdev-pocket-os-core.js${query}`;

  window.__RAXDEV_POCKET_BASE__ = baseHref;

  let coreApi: PocketOsPublicApi | null = null;
  let corePromise: Promise<PocketOsPublicApi | null> | null = null;
  let loaderHost: HTMLDivElement | null = null;
  let idleTimer: number | null = null;
  let unmounted = false;
  const queuedCalls: Array<(api: PocketOsPublicApi) => void> = [];

  function removeLoaderUi(): void {
    if (idleTimer !== null) {
      window.clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (loaderHost) {
      loaderHost.remove();
      loaderHost = null;
    }
    document.getElementById(LOADER_HOST_ID)?.remove();
  }

  function isCurrentlyAway(): boolean {
    try {
      const raw = window.localStorage.getItem(AWAY_KEY);
      const ts = raw ? Number(raw) : 0;
      return ts > 1 && Date.now() - ts < AWAY_MAX_MS;
    } catch {
      return false;
    }
  }

  function loadCore(): Promise<PocketOsPublicApi | null> {
    if (coreApi) return Promise.resolve(coreApi);
    if (corePromise) return corePromise;

    if (idleTimer !== null) {
      window.clearTimeout(idleTimer);
      idleTimer = null;
    }

    // Označi gumb kot nalagajoč, če je še na zaslonu
    const btn = loaderHost?.shadowRoot?.querySelector<HTMLElement>('.rxl-btn');
    if (btn) btn.classList.add('loading');

    corePromise = new Promise<PocketOsPublicApi | null>((resolve) => {
      window.__RAXDEV_POCKET_CORE_READY__ = (api: PocketOsPublicApi) => {
        coreApi = api;
        removeLoaderUi();
        const pending = queuedCalls.splice(0, queuedCalls.length);
        for (const fn of pending) {
          try {
            fn(api);
          } catch {
            // ignore queued error
          }
        }
        resolve(api);
      };

      const s = document.createElement('script');
      s.src = coreUrl;
      s.async = true;
      s.setAttribute('data-rx-pocket-core', '1');
      s.onerror = () => {
        if (btn) btn.classList.remove('loading');
        corePromise = null;
        console.warn('[RXDEV1] Ni mogoče naložiti 3D jedra:', coreUrl);
        resolve(null);
      };
      document.head.appendChild(s);
    });

    return corePromise;
  }

  function enqueueOrRun(fn: (api: PocketOsPublicApi) => void): void {
    if (coreApi) {
      fn(coreApi);
      return;
    }
    queuedCalls.push(fn);
    void loadCore();
  }

  function mountLoaderBadge(): void {
    if (unmounted || coreApi || document.getElementById(LOADER_HOST_ID)) return;

    const host = document.createElement('div');
    host.id = LOADER_HOST_ID;
    const shadow = host.attachShadow({ mode: 'open' });

    const away = isCurrentlyAway();
    const isSl = (() => {
      try {
        const stored = window.localStorage.getItem('raxdev_lang');
        if (stored === 'en') return false;
        if (stored === 'sl') return true;
      } catch {
        // ignore
      }
      return !(document.documentElement.lang || '').toLowerCase().startsWith('en');
    })();

    let posStyle = 'right:14px;bottom:14px;';
    try {
      const saved = JSON.parse(window.localStorage.getItem(POS_STORAGE_KEY) || 'null');
      if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
        const clampedX = Math.max(8, Math.min(window.innerWidth - 156, saved.x));
        const clampedY = Math.max(8, Math.min(window.innerHeight - 182, saved.y));
        posStyle = `left:${clampedX}px;top:${clampedY}px;`;
      }
    } catch {
      // default bottom-right
    }

    const style = document.createElement('style');
    style.textContent = `
      :host{all:initial;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
      .rxl-wrap{position:fixed;z-index:2147483000;${away ? 'right:18px;bottom:18px;' : posStyle}pointer-events:none;user-select:none}
      .rxl-btn{pointer-events:auto;cursor:pointer;border:1px solid rgba(74,222,128,.45);background:radial-gradient(circle at 50% 32%,rgba(34,197,94,.24),rgba(8,14,11,.92) 72%);color:#f4f3ee;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
      .rxl-btn.bot{width:84px;height:96px;border-radius:22px;box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 24px rgba(34,197,94,.22);margin:66px 0 0 54px}
      .rxl-btn.bot:hover{transform:translateY(-3px) scale(1.03);border-color:rgba(74,222,128,.8);box-shadow:0 16px 34px rgba(0,0,0,.6),0 0 30px rgba(34,197,94,.34)}
      .rxl-btn.chip{flex-direction:row;padding:7px 11px 7px 9px;border-radius:999px;font:700 11px/1 ui-monospace,monospace;letter-spacing:.08em;color:#4ade80;background:rgba(8,12,10,.9);box-shadow:0 6px 18px rgba(0,0,0,.4),0 0 14px rgba(74,222,128,.2)}
      .rxl-btn.loading{opacity:.85;animation:rxlPulse .9s ease-in-out infinite}
      .rxl-dot{width:8px;height:8px;border-radius:2px;background:#4ade80;box-shadow:0 0 8px #4ade80}
      .rxl-tag{background:rgba(9,12,18,.92);border:1px solid rgba(34,197,94,.42);color:#e5e7eb;font:700 10px/1 Inter,sans-serif;letter-spacing:.04em;padding:2px 7px;border-radius:6px}
      .rxl-tag b{color:#4ade80}
      @keyframes rxlPulse{50%{transform:scale(.96);opacity:.65}}
    `;
    shadow.appendChild(style);

    const wrap = document.createElement('div');
    wrap.className = 'rxl-wrap';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rxl-btn ${away ? 'chip' : 'bot'}`;
    btn.setAttribute('aria-label', isSl ? 'Odpri pomočnika RXDEV1' : 'Open RXDEV1 assistant');

    if (away) {
      btn.innerHTML = `<i class="rxl-dot"></i><span>RXDEV1</span>`;
      btn.addEventListener('click', () => enqueueOrRun((api) => api.open('chat')));
    } else {
      btn.innerHTML = `
        <svg width="42" height="42" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="14" y="12" width="36" height="28" rx="8" fill="#18221c" stroke="#4ade80" stroke-width="2.5"/>
          <rect x="20" y="20" width="24" height="12" rx="4" fill="#07110c"/>
          <rect x="24" y="24" width="6" height="5" rx="1.5" fill="#4ade80"/>
          <rect x="34" y="24" width="6" height="5" rx="1.5" fill="#4ade80"/>
          <rect x="20" y="42" width="24" height="12" rx="5" fill="#22c55e"/>
          <rect x="28" y="45" width="8" height="6" rx="2" fill="#f4f2eb"/>
        </svg>
        <span class="rxl-tag"><b>RX</b>DEV1</span>
      `;
      btn.addEventListener('pointerenter', () => void loadCore(), { once: true });
      btn.addEventListener('click', () => enqueueOrRun((api) => api.open('chat')));
    }

    wrap.appendChild(btn);
    shadow.appendChild(wrap);
    document.body.appendChild(host);
    loaderHost = host;

    // Na hitrih namiznih napravah po umiritvi strani tiho nadgradimo v polnega 3D robotka.
    // Na varčnem načinu, počasni povezavi ali ko je robotek na sprehodu ostane ultra-lahka značka do klika.
    if (!away) {
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const saveData = Boolean(conn?.saveData) || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g';
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const isNarrowMobile = window.innerWidth < 768;
      if (!saveData && !reducedMotion && !isNarrowMobile) {
        const scheduleUpgrade = () => {
          idleTimer = window.setTimeout(() => {
            if (!unmounted && !coreApi) void loadCore();
          }, 3200);
        };
        if (document.readyState === 'complete') scheduleUpgrade();
        else window.addEventListener('load', scheduleUpgrade, { once: true });
      }
    }
  }

  const proxyApi: PocketOsPublicApi = {
    mount: () => {
      unmounted = false;
      if (coreApi) coreApi.mount();
      else mountLoaderBadge();
    },
    unmount: () => {
      unmounted = true;
      removeLoaderUi();
      coreApi?.unmount();
    },
    open: (tab) => enqueueOrRun((api) => api.open(tab)),
    close: () => {
      if (coreApi) coreApi.close();
    },
    triggerVortex: () => enqueueOrRun((api) => api.triggerVortex()),
    triggerPop: () => enqueueOrRun((api) => api.triggerPop()),
    goAway: () => {
      if (coreApi) {
        coreApi.goAway();
      } else {
        try {
          window.localStorage.setItem(AWAY_KEY, String(Date.now()));
        } catch {
          // ignore
        }
        removeLoaderUi();
        mountLoaderBadge();
      }
    },
    mountMini: (el: HTMLElement) => {
      if (coreApi) return coreApi.mountMini(el);
      // Če RXCloud zahteva malega 3D robotka v Google oknu, takoj naloži jedro in ga prikaži
      enqueueOrRun((api) => {
        if (el && el.isConnected) api.mountMini(el);
      });
      return false; // do nalaganja ostane vidna rezervna SVG slika
    },
    waveMini: () => {
      coreApi?.waveMini();
    },
  };

  window.RAXDEV_POCKET_OS = proxyApi;

  if (!window.RAXDEV_DISABLE_AUTO_WIDGET) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountLoaderBadge, { once: true });
    } else {
      mountLoaderBadge();
    }
  }
})();
