import { useSyncExternalStore } from 'react';

/** Videz oken RXHQ. Privzeta je 'cista-temna'. */
export type UiThemeId = 'cista-temna' | 'cista' | 'jutro';

export const UI_THEMES: Array<{
  id: UiThemeId;
  sl: string;
  en: string;
  swatch: [string, string, string];
}> = [
  { id: 'cista-temna', sl: 'Čista temna', en: 'Clean dark', swatch: ['#111816', '#5c6f66', '#2fc56e'] },
  { id: 'cista', sl: 'Čista', en: 'Clean', swatch: ['#ffffff', '#cfdcd4', '#12a150'] },
  { id: 'jutro', sl: 'Jutro', en: 'Morning', swatch: ['#fbf4e6', '#c08a2e', '#1f7a4a'] },
];

const KEY = 'rxhq_ui_theme_v2';
const listeners = new Set<() => void>();
let current: UiThemeId = read();

function read(): UiThemeId {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (UI_THEMES.some((t) => t.id === raw)) return raw as UiThemeId;
  } catch {
    // brez shrambe
  }
  return 'cista-temna';
}

let target: HTMLElement | null = null;

/** Skupno okno RX Portal živi v drugih aplikacijah: tema velja samo zanj, ne za celo stran. */
export function setUiThemeTarget(el: HTMLElement): void {
  target = el;
  current = read();
  applyUiTheme();
}

export function applyUiTheme(): void {
  (target ?? document.documentElement).setAttribute('data-rxui', current);
}

export function setUiTheme(id: UiThemeId): void {
  current = id;
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // brez shrambe
  }
  applyUiTheme();
  listeners.forEach((l) => l());
}

export function useUiTheme(): UiThemeId {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current
  );
}

/** Barva poudarka iz podatkov, ki se v svetlih temah samodejno potemni za berljivost. */
export const rxInk = (color: string): string =>
  `color-mix(in oklab, ${color}, #1c1206 var(--rx-ink-mix, 0%))`;
