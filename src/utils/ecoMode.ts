/**
 * Eco 3D način za RXHQ: samodejno se vklopi na telefonih in varčnih napravah,
 * uporabnik pa ga lahko kadarkoli preklopi v 3D orodni vrstici brez ponovnega nalaganja.
 */

import { wasGlStrained } from '../three/gl3d';

const ECO_STORAGE_KEY = 'rxhq_eco_3d_v1';

export function detectDefaultEcoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return true;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return true;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    const narrow = window.innerWidth < 768;
    const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
    return Boolean(narrow || (coarse && lowCores));
  } catch {
    return false;
  }
}

export function getSavedEcoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(ECO_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    // ignore storage errors
  }
  return detectDefaultEcoMode() || wasGlStrained();
}

export function saveEcoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ECO_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
