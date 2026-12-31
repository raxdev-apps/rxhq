/* Ekipa povabljenih prijateljev (Dom prijateljev). Podatke, minute in diamante vodi samo strežnik (rx_povabi_*);
   isto ekipo pokaže tudi RX Portal. Dokler program za igralca ni odprt, strežnik vrne odprto: false in v igri ni ničesar. */
import { useEffect, useState } from 'react';
import { getSupabaseClient } from './supabase';
import { getRaxdevBridge } from './raxdevBridge';

export interface Prijatelj { n: number; ime: string | null; min: number; danes: boolean; dobil: number }
export interface NagradaPovabila { id: number; kaj: 'prijava' | 'minute'; gems: number; ime: string | null; at: string }
export interface Ekipa { povezava?: string | null; dnevnik?: NagradaPovabila[]; m1?: number; m2?: number; koda: string; ime: string | null; skrit: boolean; stevilo: number; danes: number; diamanti: number; gems: number; okna: number[]; prijatelji: Prijatelj[] }

let ekipa: Ekipa | null = null, uid = '', zadnjic = 0, tece = false;
const poslusalci = new Set<() => void>();
const javi = () => poslusalci.forEach((f) => f());
export const ekipaZdaj = () => ekipa;
export const obEkipi = (f: () => void) => { poslusalci.add(f); return () => { poslusalci.delete(f); }; };

const ls = (k: string, v?: string): string | null => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };
interface RxC { invite?: { device?: () => string } }
const naprava = () => (window as { RXCloud?: RxC }).RXCloud?.invite?.device?.() ?? ls('rx_naprava');

/** Koliko prijateljev je igralec v Domu že videl; novi pridejo z minibusom. */
const VID = () => 'rxhq_dom_videno_' + uid;
export const noviPrijatelji = () => (ekipa ? Math.max(0, ekipa.stevilo - (Number(ls(VID())) || 0)) : 0);
export const videniPrijatelji = () => { if (ekipa) ls(VID(), String(ekipa.stevilo)); javi(); };

export async function osveziEkipo(takoj = false): Promise<void> {
  const u = getRaxdevBridge().getUser()?.id ?? '';
  if (u !== uid) { uid = u; ekipa = null; zadnjic = 0; javi(); }
  if (!u || tece || (!takoj && Date.now() - zadnjic < 45_000)) return;
  tece = true; zadnjic = Date.now();
  try {
    const { data, error } = await getSupabaseClient().rpc('rx_povabi_stanje', { p_naprava: naprava() });
    if (error || !data || uid !== u) return;
    const d = data as Ekipa & { odprto: boolean };
    ekipa = d.odprto ? d : null; javi();
    // strežnik je izplačal diamante: denarnica v igri jih prevzame v istem koraku
    const S = (window as { RXShop?: { invites?: (n: string | null) => Promise<string> } }).RXShop;
    if (ekipa && ekipa.gems > getRaxdevBridge().getState().raxDiamonds && S?.invites) void S.invites(naprava());
  } catch { /* brez povezave: ostane zadnje znano stanje */ } finally { tece = false; }
}
export async function skrijIme(da: boolean): Promise<void> {
  if (ekipa) { ekipa = { ...ekipa, skrit: da }; javi(); }
  try { await getSupabaseClient().rpc('rx_povabi_skrij', { p: da }); } catch { /* osvežitev pokaže pravo stanje */ }
  await osveziEkipo(true);
}
export const povezava = () => `https://raxdevlab.com/rxhq/?${ekipa?.povezava || `p=${ekipa?.koda ?? ''}`}`;
export async function kopirajPovezavo(): Promise<boolean> {
  try { await navigator.clipboard.writeText(povezava()); return true; } catch {
    const e = document.createElement('textarea'); e.value = povezava(); e.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* ni na voljo */ } e.remove(); return ok;
  }
}
/** Odpre deljenje na telefonu; kjer ga ni, povezavo kopira. Vrne true, če je bila kopirana. */
export async function posljiPovabilo(sl: boolean): Promise<boolean> {
  const text = sl ? 'Pridi v mojo ekipo in igraj RXHQ! Ob prvi prijavi dobiš 10 diamantov.' : 'Join my team and play RXHQ! You get 10 diamonds on your first sign-in.';
  if (navigator.share) { try { await navigator.share({ title: 'RXHQ', text, url: povezava() }); return false; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  return kopirajPovezavo();
}
export function useEkipa(): Ekipa | null { const [, r] = useState(0); useEffect(() => obEkipi(() => r((n) => n + 1)), []); return ekipa; }

/** Zagon: prvič po uskladitvi prijave, nato ob vrnitvi v igro in vsake tri minute. */
export function zacniEkipo(): () => void {
  const t = [window.setTimeout(() => void osveziEkipo(true), 5000), window.setInterval(() => { if (document.visibilityState === 'visible') void osveziEkipo(); }, 180_000)];
  const v = () => { if (document.visibilityState === 'visible') void osveziEkipo(); };
  document.addEventListener('visibilitychange', v);
  const odjava = getRaxdevBridge().subscribe(() => { if ((getRaxdevBridge().getUser()?.id ?? '') !== uid) window.setTimeout(() => void osveziEkipo(true), 1500); });
  return () => { window.clearTimeout(t[0]); window.clearInterval(t[1]); document.removeEventListener('visibilitychange', v); odjava(); };
}
