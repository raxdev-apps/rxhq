export type InnerCoreColorMode = 'ivory' | 'roleMain' | 'black';

// v2: privzeto barvno telo (barva vloge). Stari ključ (bela privzeto) se ne upošteva več.
const INNER_CORE_STORAGE_KEY = 'raxdev_inner_core_mode_v2';

export function getSavedInnerCoreMode(): InnerCoreColorMode {
  if (typeof window === 'undefined') return 'roleMain';
  try {
    const raw = window.localStorage.getItem(INNER_CORE_STORAGE_KEY);
    if (raw === 'roleMain' || raw === 'black' || raw === 'ivory') return raw;
  } catch {
    // ignore storage errors
  }
  return 'roleMain';
}

export function saveInnerCoreMode(mode: InnerCoreColorMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INNER_CORE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}
