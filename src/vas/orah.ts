/* Zeleni orah: praznovanje ob pobiranju. Majhen znesek pošlje kovance v števec, večji prinese orah, ki se odpre.
   Orah in kovanci so vnaprej izrisani 3D modeli (assets/orah). Riše na svoje platno nad igro, ne prestreza dotikov in se sam pospravi. */
import { soundEngine } from '../services/sound';
import { st } from './pravila';
import zeleniUrl from '../assets/orah/zeleni.webp';
import zlatiUrl from '../assets/orah/zlati.webp';
import mrxUrl from '../assets/orah/kov-mrx.webp';
import rxUrl from '../assets/orah/kov-rx.webp';
import diaUrl from '../assets/orah/kov-dia.webp';
import vMrxUrl from '../assets/orah/velik-mrx.webp';
import vRxUrl from '../assets/orah/velik-rx.webp';
import vDiaUrl from '../assets/orah/velik-dia.webp';
import drobciUrl from '../assets/orah/drobci.webp';

type Vrsta = 'mrx' | 'rx' | 'dia';
const KOVANEC: Record<Vrsta, string> = { mrx: mrxUrl, rx: rxUrl, dia: diaUrl };
/** Glavni kovanec, ki se dvigne iz oraha: list 6 stolpcev po 300 točk; kovanec 24 sličic (pol obrata), diamant 12. */
const VELIK: Record<Vrsta, string> = { mrx: vMrxUrl, rx: vRxUrl, dia: vDiaUrl }, VK = 300;
/** List kovanca: 12 sličic, pol obrata (obe strani sta enaki). */
/** Od tega deleža polnega sefa naprej pobiranje prinese orah. */
export const ORAH_OD = 0.25;
/** List oraha: 5 stolpcev, sličice 0 do 7 vrtenje, 8 do 19 odpiranje. */
const CEL = 340, KOV = 160, KOTOV = 12, DROB = 80;
const slike: Record<string, HTMLImageElement> = {};
const slika = (u: string) => { if (!slike[u]) { const i = new Image(); i.decoding = 'async'; i.src = u; slike[u] = i; } return slike[u]; };
if (typeof window !== 'undefined') window.setTimeout(() => { slika(mrxUrl); slika(rxUrl); slika(diaUrl); slika(drobciUrl); slika(zeleniUrl); slika(vMrxUrl); window.setTimeout(() => slika(zlatiUrl), 4000); }, 5000);

interface Kos { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; t0: number; d: number; v: 'kov' | 'koc' | 'prah'; k: number; ras?: number; bx?: number; by?: number; zadel?: boolean }
let zadnji: (() => void) | null = null;
const nazaj = (p: number, k = 1.9) => 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2), meja = (x: number) => Math.max(0, Math.min(1, x));

export function praznuj(o: { kol: number; zapis: (n: number) => string; vrsta: Vrsta; velik: boolean; poln?: boolean }) {
  zadnji?.();
  const kam = document.querySelectorAll<HTMLElement>('.v-den .v-chip')[o.vrsta === 'mrx' ? 0 : o.vrsta === 'rx' ? 1 : 2];
  const gumb = document.querySelector<HTMLElement>('.v-pober')?.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
  const cilj = kam?.getBoundingClientRect(), cx = cilj ? cilj.left + 18 : 40, cy = cilj ? cilj.top + cilj.height / 2 : 30;
  const mirno = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, velik = o.velik && !mirno, konec = o.zapis(o.kol);
  try { navigator.vibrate?.(velik ? [14, 480, 10, 90, 10, 70, 12, 60, 70, 50, 24] : 12); } catch { /* brez tresenja */ }
  if (velik) soundEngine.playOrahPrilet(); else soundEngine.playCoin();
  const pl = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), c = pl.getContext('2d'); if (!c) return;
  pl.width = W * dpr; pl.height = H * dpr; pl.setAttribute('aria-hidden', 'true'); pl.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2000'; document.body.appendChild(pl);
  const zivo = document.createElement('div'); zivo.setAttribute('role', 'status'); zivo.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; zivo.textContent = konec; document.body.appendChild(zivo);
  const x0 = gumb ? gumb.left + gumb.width / 2 : W / 2, y0 = gumb ? gumb.top + gumb.height / 2 : H * 0.75, V = Math.min(W * 0.86, H * 0.5, 430), X = W / 2, Y = H * 0.5;
  const list = slika(o.poln ? zlatiUrl : zeleniUrl), kov = slika(KOVANEC[o.vrsta]), vel1 = slika(VELIK[o.vrsta]), dro = slika(drobciUrl), sij = o.poln ? '255,206,110' : '120,240,170';
  const POK = 1, KONEC = mirno ? 1.4 : velik ? (o.poln ? 4.6 : 3.2) : 1.3, kosi: Kos[] = []; let raf = 0, zac = 0, poci = false, prej = 0, padlo = 0, iz = 0;
  const kos = (x: number, y: number, kot: number, moc: number, t: number, v: Kos['v']) => { kosi.push({ x, y, vx: Math.cos(kot) * moc, vy: Math.sin(kot) * moc, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9, s: v === 'kov' ? (velik ? 34 + Math.random() * 22 : 24) : v === 'koc' ? 16 + Math.random() * 24 : 1.2 + Math.random() * 2.2, t0: velik ? Math.min(t + 0.75 + Math.random() * 0.6, KONEC - 0.72 - Math.random() * 0.35) : t + 0.25 + Math.random() * 0.3, d: 0.45 + Math.random() * 0.15, v, k: Math.floor(Math.random() * 6) + (o.poln ? 6 : 0), ras: velik && v === 'kov' ? t : undefined }); };
  if (!velik && !mirno) for (let i = 0; i < 9; i++) kos(x0, y0 - 18, -Math.PI * (0.12 + (0.76 * i) / 8), 400 + ((i * 5) % 9) * 24, 0, 'kov');
  const pospravi = () => { cancelAnimationFrame(raf); pl.remove(); zivo.remove(); if (zadnji === pospravi) zadnji = null; };
  zadnji = pospravi;
  const orah = (n: number, x: number, y: number, v: number, kot: number, sx = 1, sy = 1) => { if (!list.naturalWidth) return; c.save(); c.translate(x, y); c.rotate(kot); c.scale(sx, sy); c.drawImage(list, (n % 5) * CEL, Math.floor(n / 5) * CEL, CEL, CEL, -v / 2, -v / 2, v, v); c.restore(); };
  const krogSija = (x: number, y: number, r: number, a: number, b = sij) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${b},${a})`); g.addColorStop(0.45, `rgba(${b},${a * 0.32})`); g.addColorStop(1, `rgba(${b},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const senca = (x: number, y: number, r: number, a: number) => { c.save(); c.translate(x, y); c.scale(1, 0.24); const g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, r)); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  const risi = (ts: number) => {
    if (!zac) { zac = ts; prej = ts; } const T = (ts - zac) / 1000, dt = Math.min(0.05, (ts - prej) / 1000); prej = ts;
    if (T > KONEC) { pospravi(); return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const ven = meja((KONEC - T) / 0.4);
    if (velik) {
      const g = c.createRadialGradient(X, Y, V * 0.2, X, Y, Math.max(W, H) * 0.75), t = Math.min(1, T * 3.5) * ven; g.addColorStop(0, `rgba(8,18,14,${0.42 * t})`); g.addColorStop(1, `rgba(3,8,6,${0.86 * t})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (T < POK) {
        const p = meja(T / 0.52), e = nazaj(p, 1.4), nap = meja((T - 0.52) / (POK - 0.52)), nx = x0 + (X - x0) * e, ny = y0 + (Y - y0) * e - Math.sin(p * Math.PI) * 60;
        senca(nx, ny + V * (0.3 + 0.7 * p) * 0.4, V * 0.34 * p, 0.6 * p); krogSija(nx, ny, V * 0.8, 0.16 + 0.12 * nap);
        const dih = 1 + 0.07 * nap * Math.sin(T * 34) + 0.05 * nap;
        orah(nap > 0.62 ? 8 : Math.min(7, Math.floor(p * 8)), nx + Math.sin(T * 78) * nap * nap * 8, ny + Math.cos(T * 91) * nap * nap * 5, V * (0.3 + 0.7 * p), Math.sin(T * 52) * nap * 0.11, dih, 2 - dih);
      } else {
        const q = T - POK, lup = meja((KONEC - 0.2 - T) / 0.5);
        if (!poci) { poci = true; soundEngine.playOrah(!!o.poln); for (let i = 0; i < 12; i++) kos(X + (Math.random() - 0.5) * 30, Y - V * 0.1, -Math.PI * Math.random(), 260 + Math.random() * 420, T, 'koc'); for (let i = 0; i < 46; i++) kos(X, Y, Math.random() * 6.28, 60 + Math.random() * 420, T, 'prah'); }
        // vodomet kovancev iz odprtega oraha
        const N = o.poln ? 72 : 24, cas = o.poln ? 1.7 : 0.85; while (iz < N && q > 0.05 + iz * (cas / N)) { { const l = (iz * 0.618034) % 1, m = (iz * 0.7548777) % 1; /* enakomerno razporejeni loki, da se kovanci ne prekrivajo */ kos(X + (l - 0.5) * V * 0.3, Y - V * 0.04, -Math.PI / 2 + (l - 0.5) * (o.poln ? 2.3 : 1.9), 540 + m * (o.poln ? 720 : 420), T, 'kov'); } iz++; }
        const moc = Math.min(1, q * 4) * ven; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(X, Y); c.rotate(q * 0.22);
        const R = Math.max(W, H) * 0.6, zg = c.createRadialGradient(0, 0, V * 0.1, 0, 0, R); zg.addColorStop(0, `rgba(${sij},${(o.poln ? 0.24 : 0.12) * moc})`); zg.addColorStop(1, `rgba(${sij},0)`); c.fillStyle = zg;
        for (let i = 0; i < 14; i++) { c.rotate(Math.PI / 7); const w = 0.055 + 0.035 * Math.sin(i * 2.3 + q * 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(-R * w, -R); c.lineTo(R * w, -R); c.fill(); } c.restore();
        senca(X, Y + V * 0.41, V * 0.5, 0.7 * lup); krogSija(X, Y, V * 0.95, 0.3 * moc);
        const f = meja(q / 0.34), e = 1 - Math.pow(1 - f, 3), pok = 1 + 0.16 * Math.sin(meja(q / 0.5) * Math.PI) * (1 - meja(q / 0.5) * 0.3), izh = 0.8 + 0.2 * lup;
        c.globalAlpha = lup; orah(8 + Math.min(11, Math.floor(e * 12)), X, Y + Math.sin(q * 2.4) * 5, V * pok * izh, Math.sin(q * 1.8) * 0.02); c.globalAlpha = 1;
        if (q < 0.13) { c.fillStyle = `rgba(255,255,255,${0.22 * (1 - q / 0.13)})`; c.fillRect(0, 0, W, H); }
      }
    }
    for (const k of kosi) {
      const f = (T - k.t0) / k.d; k.r += k.vr * dt;
      // kovanec prileti iz lupine proti igralcu, zato na začetku raste
      const globina = k.ras === undefined ? 1 : 0.45 + 0.55 * meja((T - k.ras) / 0.3);
      const risiKos = (s: number, a = 1) => { s *= globina; c.globalAlpha = a; if (k.v === 'kov') { const n = ((Math.floor(k.r * 1.9) % KOTOV) + KOTOV) % KOTOV; if (kov.naturalWidth) c.drawImage(kov, n * KOV, 0, KOV, KOV, k.x - s / 2, k.y - s / 2, s, s); } else if (k.v === 'koc') { if (dro.naturalWidth) { c.save(); c.translate(k.x, k.y); c.rotate(k.r); c.drawImage(dro, k.k * DROB, 0, DROB, DROB, -s / 2, -s / 2, s, s); c.restore(); } } else { c.fillStyle = 'rgba(226,190,134,.8)'; c.beginPath(); c.arc(k.x, k.y, s, 0, 7); c.fill(); } c.globalAlpha = 1; };
      if (f < 0 || k.v !== 'kov') { const tr = 1 - (k.v === 'prah' ? 3.4 : 1.5) * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= tr; k.vy = k.vy * tr + (k.v === 'prah' ? 60 : 980) * dt; risiKos(k.s, k.v === 'kov' ? 1 : meja(1 - f * 0.9) * ven); continue; }
      if (k.bx === undefined) { k.bx = k.x; k.by = k.y; }
      if (f < 1) { const e = f * f * (1.7 * f - 0.7); k.x = k.bx + (cx - k.bx) * e; k.y = k.by! + (cy - k.by!) * e; risiKos(k.s * (1 - 0.5 * meja(e))); }
      else if (!k.zadel) { k.zadel = true; const vsak = o.poln ? 6 : 2; if (padlo % vsak === 0) soundEngine.playKovanec(Math.floor(padlo / vsak)); padlo++; kam?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', filter: 'brightness(1.7)' }, { transform: 'scale(1)' }], { duration: 170 }); }
    }
    if (velik && T > POK) {
      // glavni kovanec: cel, velik in se vrti; dvigne se iz oraha in na koncu odleti v števec. Pri zlatem ga obkroža venec manjših.
      const q = T - POK, gor = meja((q - 0.04) / 0.55), e = nazaj(gor, 1.7), od = meja((T - (KONEC - 0.95)) / 0.5), g = od * od * (1.6 * od - 0.6);
      if (gor > 0 && od < 1) {
        const hx = X + (cx - X) * g, hy = Y + V * (0.1 - 0.13 * e) + Math.sin(q * 2.4) * 5 * (1 - od), hs = V * (o.poln ? 0.44 : 0.48) * Math.max(0.05, e) * (1 - 0.84 * meja(od * 1.05)), Hy = hy + (cy - hy) * g;
        const st1 = o.vrsta === 'dia' ? 12 : 24, kot = 2.4 * (1 - Math.pow(1 - meja(q / 1.5), 3)) + q * 0.34, n = Math.floor(kot * st1) % st1;
        if (od === 0) krogSija(hx, Hy, hs * 0.95, 0.5 * gor, '255,244,214');
        if (o.poln) for (let i = 0; i < 8; i++) { const a = q * 0.75 + (i * Math.PI) / 4, z = 0.85 + 0.15 * Math.sin(a), s = V * 0.125 * z * meja((q - 0.25 - i * 0.05) / 0.3) * (1 - meja(od * 2)); if (s > 1 && kov.naturalWidth) c.drawImage(kov, ((Math.floor(q * 9 + i * 5) % KOTOV) + KOTOV) % KOTOV * KOV, 0, KOV, KOV, hx + Math.cos(a) * V * 0.36 * e - s / 2, Hy + Math.sin(a) * V * 0.33 * e - s / 2, s, s); }
        if (vel1.naturalWidth) c.drawImage(vel1, (n % 6) * VK, Math.floor(n / 6) * VK, VK, VK, hx - hs / 2, Hy - hs / 2, hs, hs);
      }
    }
    const tz = velik ? T - POK - 0.08 : T;
    if (tz > 0) {
      const p = meja(tz / 0.36), e = nazaj(p, 2.4), n = velik ? Math.round(o.kol * (1 - Math.pow(1 - meja(tz / 0.75), 3))) : o.kol, vel = velik ? Math.min(60, W / 7.8) : 28, bes = o.zapis(n);
      c.save(); c.globalAlpha = Math.min(1, p * 3) * ven; c.translate(velik || mirno ? X : x0, velik ? Math.max(vel, Y - V * 0.62) : mirno ? Y : y0 - 42 - tz * 44); c.scale(e, e); c.font = `700 ${vel}px Outfit, Inter, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const sir = c.measureText(konec).width; if (sir > W - 40) c.scale((W - 40) / sir, (W - 40) / sir);
      c.lineJoin = 'round'; c.lineWidth = vel * (velik ? 0.1 : 0.2); c.strokeStyle = 'rgba(5,12,9,.85)'; c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = velik ? 18 * dpr : 0; c.shadowOffsetY = velik ? 5 * dpr : 0; c.strokeText(bes, 0, 0); c.shadowBlur = 0; c.shadowOffsetY = 0;
      const g = c.createLinearGradient(0, -vel * 0.45, 0, vel * 0.45); if (velik && o.poln) { g.addColorStop(0, '#fff6dd'); g.addColorStop(0.5, '#ffd36b'); g.addColorStop(1, '#d08a1c'); } else if (velik) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#9df5c4'); g.addColorStop(1, '#2fbf77'); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bdf5d6'); } c.fillStyle = g; c.fillText(bes, 0, 0); c.restore();
    }
    raf = requestAnimationFrame(risi);
  };
  raf = requestAnimationFrame(risi); window.setTimeout(pospravi, KONEC * 1000 + 2500);
}

/** Prevzem mRX v treh stopnjah: majhen znesek samo pošlje kovance v števec, boljši prinese zeleni oreh, najvišji zlatega. */
export const prevzem = (kol: number, lang: 'sl' | 'en', stopnja: 'mini' | 'zeleni' | 'zlati' = 'mini') => { if (kol >= 1) praznuj({ kol, zapis: (n) => `+${st(n, lang)} mRX`, vrsta: 'mrx', velik: stopnja !== 'mini', poln: stopnja === 'zlati' }); };
