/**
 * Eco 3D način za RXHQ: samodejno se vklopi samo ob varčevanju s podatki ali zmanjšanem gibanju,
 * uporabnik pa ga lahko kadarkoli preklopi v 3D orodni vrstici brez ponovnega nalaganja.
 */

const ECO_STORAGE_KEY = 'rxhq_eco_3d_v2';

export function detectDefaultEcoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return true;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return true;
    // Telefon začne z ostro sliko; 3D prizor jo sam zniža samo, če naprava ne dohaja.
    return false;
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
  return detectDefaultEcoMode();
}

export function saveEcoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ECO_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
