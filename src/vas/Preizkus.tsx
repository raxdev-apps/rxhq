/* Samo v zasebnem preizkusu (VITE_RX_THEME_TEST): hitrejši čas in skok naprej. V objavljeni igri tega ni. */
import React, { useEffect, useState } from 'react';
import * as G from './pravila';
import { vas, VAS_KEY } from './stanje';
import { testMinute } from '../services/activity';
import { test } from './dan';

function povprecenIgralec(t: G.Stanje, w: { mrx: number }) {
  w.mrx += G.poberi(t);
  for (let r = 0; r < 3000; r++) {
    let s = false;
    for (let i = 0; i < G.N; i++) {
      if (!t.pis[i]) s = G.zbudi(t, i) || s;
      else if (t.his[i] && t.post[i] >= G.maxP(t, i) && w.mrx >= G.cenaPis(t.pis[i])) { w.mrx -= G.cenaPis(t.pis[i]); G.dvigniPis(t, i); s = true; }
      if (G.lahkoDelavnica(t, i) && w.mrx >= G.DEL_CENA[i]) { w.mrx -= G.DEL_CENA[i]; s = G.odpriDelavnico(t, i); }
      s = G.odpriHiso(t, i) || s;
      if (t.mat[i] >= G.drzi(t, i) * 0.6) s = G.nadstropje(t, i) || s;
    }
    s = G.odpriKovnico(t) || G.kovnica(t) || s;
    for (let i = 0; i < G.N; i++) {
      const varcuje = i < G.N - 1 && !t.pis[i + 1] && t.post[i] >= 22 + 6 * i;
      if (!varcuje && t.post[i] && t.post[i] < G.maxP(t, i) && G.cenaP(t.post[i]) <= t.mat[i] * (t.post[i] < 12 ? 1 : 0.5)) s = G.postaja(t, i, 1) > 0 || s;
    }
    if (!s) break;
  }
  if (w.mrx > 150_000) w.mrx = 150_000; // ostalo je zamenjal v RX
}
export function primer(dni: number) {
  const t = G.nova();   const w = { mrx: 0 }, sto = dni === 100; if (sto) dni = 200; let h = 0;
  while (h < 0.7) { G.teci(t, 1 / 60); h += 1 / 60; povprecenIgralec(t, w); }
  for (h = 0; h < dni * 24;) for (const k of [3, 4, 4, 4, 9]) { if (h >= dni * 24) break; G.teci(t, k); h += k; povprecenIgralec(t, w); }
  if (sto) t.kov = G.KOV_MAX;
  t.zadnjic = Date.now(); return { t, mrx: Math.floor(w.mrx) };
}
/** Prvi obisk testa: mesto je že zgrajeno, da se nov videz takoj vidi. */
export function pripravi() {
  try {
    if (localStorage.getItem(VAS_KEY) || localStorage.getItem('rxhq_test_prazno')) return;
    const { t, mrx } = primer(60); localStorage.setItem('rxhq_welcome_skip_v1', '1'); Object.assign(vas, t); localStorage.setItem(VAS_KEY, JSON.stringify(t));
    localStorage.setItem('rxhq_igra_v1', JSON.stringify({ player: { coins: mrx, economyVersion: 99, gems: 25, rxCoins: 640 }, agents: {}, simApprovals: [], localLogs: [] }));
  } catch { /* brez shrambe */ }
}
export const Preizkus: React.FC = () => {
  const [odprto, setOdprto] = useState(false), [h, setH] = useState(1), [u, setU] = useState<number | null>(null);
  const del = (x: number | null) => { test.ura = x; setU(x); window.dispatchEvent(new Event('rxhq-ura')); };
  useEffect(() => { if (h === 1) return; let min = 0; const id = window.setInterval(() => { vas.zadnjic -= 250 * (h - 1); min += (250 * h) / 60_000; if (min >= 1) { testMinute(Math.floor(min)); min %= 1; } }, 250); return () => window.clearInterval(id); }, [h]);
  const [fps, setFps] = useState(0), [luc, setLuc] = useState(() => { try { return localStorage.getItem('rxhq_atmosphere_mode') || 'sunset'; } catch { return 'sunset'; } });
  useEffect(() => { let n = 0, t = performance.now(), id = 0; const f = (z: number) => { n++; if (z - t >= 1000) { setFps(Math.round((n * 1000) / (z - t))); n = 0; t = z; } id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, []);
  const svetloba = (k: string) => { setLuc(k); window.dispatchEvent(new CustomEvent('rxhq:3d', { detail: { atmos: k } })); };
  const skoci = (dni: number) => {
    const g = window as { __stop?: boolean }; g.__stop = true;
    try {
      const l = localStorage.getItem('rxhq_atmosphere_mode'); localStorage.clear(); if (l) localStorage.setItem('rxhq_atmosphere_mode', l); if (dni < 0) localStorage.setItem('rxhq_test_prazno', '1'); localStorage.setItem('rxhq_welcome_skip_v1', dni < 0 ? '0' : '1');
      if (dni > 0) {
        const { t, mrx } = primer(dni); localStorage.setItem(VAS_KEY, JSON.stringify(t));
        localStorage.setItem('rxhq_igra_v1', JSON.stringify({ player: { coins: mrx, economyVersion: 99, gems: dni === 100 ? 40 : 3, rxCoins: dni === 100 ? 820 : 40 }, agents: {}, simApprovals: [], localLogs: [] }));
      }
    } catch { /* brez shrambe */ }
    location.reload();
  };
  return <div className="v-test"><button type="button" onClick={() => setOdprto(!odprto)} aria-expanded={odprto} aria-label="Preizkus">🧪 <small>{fps || '–'} sl/s</small></button>
    {odprto && <div><b>Samo za preizkus</b><span>Svetloba (nov videz)</span><p>{[['day', 'Dan'], ['sunset', 'Večer'], ['night', 'Noč'], ['auto', 'Po uri']].map(([k, n]) => <button type="button" key={k} aria-pressed={luc === k} onClick={() => svetloba(k)}>{n}</button>)}</p><span>Hitrost časa</span><p>{[1, 10, 60, 600].map((x) => <button type="button" key={x} aria-pressed={h === x} onClick={() => setH(x)}>{x}×</button>)}</p>
      <span>Ura v igri</span><p>{([['Prava', null], ['7 zjutraj', 7], ['9 sestanek', 9], ['13 pisarne', 13], ['19 zvečer', 19]] as [string, number | null][]).map(([n, x]) => <button type="button" key={n} aria-pressed={u === x} onClick={() => del(x)}>{n}</button>)}</p>
      <span>Napolni sef Kovnice</span><p>{([['Malo', 0.1], ['Zeleni orah', 0.5], ['Zlati orah', 1]] as [string, number][]).map(([n, x]) => <button type="button" key={n} onClick={() => { vas.sef = G.sefMax(vas) * x; setOdprto(false); }}>{n}</button>)}</p>
      <span>Napolni skladišče</span><p>{([['12 škatel', 12], ['50 škatel', 50], ['Polno', 9999]] as [string, number][]).map(([n, x]) => <button type="button" key={n} onClick={() => { if (!G.linOdprta(vas)) return; const k = Math.min(x, G.sklMax(vas)) - Math.floor(vas.lin.sk); if (k > 0) { vas.lin.sk += k; vas.lin.n += k; } setOdprto(false); }}>{n}</button>)}</p>
      <span>Skoči v igri naprej</span><p>{([['Od začetka', -1], ['1 dan', 1], ['1 teden', 7], ['2 meseca', 60], ['Raven 100', 100]] as [string, number][]).map(([n, x]) => <button type="button" key={n} onClick={() => skoci(x)}>{n}</button>)}</p></div>}</div>;
};
