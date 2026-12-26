import React, { useEffect, useRef, useState } from 'react';
import { gemsToRx, imaMenjavoNazaj } from '../services/serverShop';
import { ZnakVelik, type ZnakIme } from './ZnakVelik';
import { turboOdprt } from '../services/turboOdprt';
import {
  ArrowRightLeft,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Gem,
  LogOut,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  askRaxdevBrain,
  detectCurrentAppId,
  fetchLiveRaxdevCatalog,
  getActiveRaxdevCatalog,
  getContextualQuickActions,
  type SecretCodeReward,
} from '../data/raxdevBrain';
import { ZNAKI } from '../vas/znaki';
import { MRX_PER_RX, RX_PER_DIAMOND, RX_ZA_DIAMANT } from '../data/economyV2';
import { PROFILE_BADGE_META } from '../data/evolutionAndShop';
import { getRaxdevBridge, type RaxdevBridgeState } from '../services/raxdevBridge';
import { soundEngine } from '../services/sound';
import { useRobotPortraits } from '../three/robotPortraitCache';
import { openEconomyGuide } from '../utils/economyGuide';
import { CircleHelp } from 'lucide-react';
import type { AuthUserProfile, Lang } from '../types/bothq';
import { RXHQ_LOGO_V1_PALETTE, RXHQ_VOXEL_GLYPHS } from '../utils/rxHqVoxelLogoCore';
import { RxFrameCorners } from './RxProductArtwork';
import { AppIcon } from './AppIcon';
import { ThemePicker } from './ThemePicker';

const RX_ONLY_GLYPHS = RXHQ_VOXEL_GLYPHS.slice(0, 2); // Exact RAXDEV 'R' & 'X' building cubes

/**
 * Universal RAXDEV Circular 3D Voxel RX Emblem (Pure Emerald Green & Ceramic White ONLY).
 * - Resting (`active = false`): Tactile 3D emerald-green circular button + crisp 3D beveled ceramic-white RX cubes
 * - Active (`active = true`): Flips to luminous ceramic-white circular button + glowing emerald-green 3D RX cubes
 */
export const RxPortalEmblem: React.FC<{
  className?: string;
  active?: boolean;
}> = ({ className = 'w-9 h-9', active = false }) => {
  const uid = active ? 'rxp-act' : 'rxp-idl';
  const pal = RXHQ_LOGO_V1_PALETTE[active ? 'green' : 'white'];
  const pitch = 4.9;
  const cube = 4.3;
  const bevel = 0.9;
  const glyphW = 5 * pitch;
  const letterGap = 4.2;
  const totalW = glyphW * 2 + letterGap;
  const totalH = 7 * pitch;
  const startX = (100 - totalW) / 2;
  const startY = (100 - totalH) / 2 + 0.4;

  return (
    <span
      className={`relative inline-flex rounded-full overflow-hidden select-none shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full block">
        <defs>
          <linearGradient id={`${uid}-rim`} x1="14" y1="8" x2="86" y2="92" gradientUnits="userSpaceOnUse">
            {active ? (
              <>
                <stop offset="0%" stopColor="#86EFAC" />
                <stop offset="48%" stopColor="#22C55E" />
                <stop offset="100%" stopColor="#15803D" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#86EFAC" />
                <stop offset="72%" stopColor="#16A34A" />
                <stop offset="100%" stopColor="#0B3B22" />
              </>
            )}
          </linearGradient>
          <radialGradient id={`${uid}-face`} cx="38%" cy="26%" r="74%">
            {active ? (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="62%" stopColor="#F0FDF4" />
                <stop offset="100%" stopColor="#D1FAE5" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="44%" stopColor="#16A34A" />
                <stop offset="100%" stopColor="#0A4626" />
              </>
            )}
          </radialGradient>
          <linearGradient id={`${uid}-spec`} x1="50" y1="10" x2="50" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={active ? '0.68' : '0.38'} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Outer tactile 3D circular bezel */}
        <circle cx="50" cy="50" r="48.5" fill={`url(#${uid}-rim)`} />
        {/* Recessed 3D domed button face */}
        <circle
          cx="50"
          cy="50"
          r="42.5"
          fill={`url(#${uid}-face)`}
          stroke={active ? '#16A34A' : '#06321B'}
          strokeWidth="1.8"
        />
        {/* Crisp upper specular glass highlight */}
        <ellipse cx="50" cy="27" rx="29" ry="15" fill={`url(#${uid}-spec)`} />

        {/* 4 miniature RAXDEV compass building cubes at N/S/E/W */}
        <rect
          x="47.5"
          y="11.2"
          width="5"
          height="5"
          rx="0.9"
          fill={active ? '#16A34A' : '#FFFFFF'}
          fillOpacity="0.95"
        />
        <rect
          x="47.5"
          y="83.8"
          width="5"
          height="5"
          rx="0.9"
          fill={active ? '#16A34A' : '#FFFFFF'}
          fillOpacity="0.95"
        />
        <rect
          x="11.2"
          y="47.5"
          width="4.4"
          height="4.4"
          rx="0.9"
          fill={active ? '#22C55E' : '#FFFFFF'}
          fillOpacity="0.72"
        />
        <rect
          x="84.4"
          y="47.5"
          width="4.4"
          height="4.4"
          rx="0.9"
          fill={active ? '#22C55E' : '#FFFFFF'}
          fillOpacity="0.72"
        />

        {/* Exact RAXDEV 3D beveled voxel cubes 'R' and 'X' */}
        <g>
          {RX_ONLY_GLYPHS.map((glyph, gi) => {
            const gx = startX + gi * (glyphW + letterGap);
            return (
              <g key={glyph.char}>
                {glyph.rows.map((row, ry) =>
                  row.split('').map((cell, rx) => {
                    if (cell !== '1') return null;
                    const x = gx + rx * pitch;
                    const y = startY + ry * pitch;
                    return (
                      <g key={`${glyph.char}-${ry}-${rx}`}>
                        <rect
                          x={x + 0.65}
                          y={y + 0.95}
                          width={cube}
                          height={cube}
                          rx={0.6}
                          fill={active ? 'rgba(6, 78, 59, 0.24)' : 'rgba(4, 34, 18, 0.42)'}
                        />
                        <rect x={x} y={y} width={cube} height={cube} rx={0.6} fill={pal.base} />
                        <polygon
                          points={`${x},${y} ${x + cube},${y} ${x + cube - bevel},${y + bevel} ${x + bevel},${y + bevel}`}
                          fill={pal.top}
                        />
                        <polygon
                          points={`${x},${y} ${x + bevel},${y + bevel} ${x + bevel},${y + cube - bevel} ${x},${y + cube}`}
                          fill={pal.left}
                        />
                        <polygon
                          points={`${x + cube},${y} ${x + cube},${y + cube} ${x + cube - bevel},${y + cube - bevel} ${x + cube - bevel},${y + bevel}`}
                          fill={pal.right}
                        />
                        <polygon
                          points={`${x},${y + cube} ${x + cube},${y + cube} ${x + cube - bevel},${y + cube - bevel} ${x + bevel},${y + cube - bevel}`}
                          fill={pal.bottom}
                        />
                      </g>
                    );
                  })
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </span>
  );
};

/**
 * Tactile Interactive Universal RX Hub Button with WOW click shockwave + bounce + emerald/white color flip!
 */
export const RxPortalHubButton: React.FC<{
  active?: boolean;
  signedIn?: boolean;
  sizeClass?: string;
  onClick: () => void;
  title?: string;
  ariaLabel?: string;
}> = ({
  active = false,
  signedIn = false,
  sizeClass = 'w-9 h-9 sm:w-[38px] sm:h-[38px]',
  onClick,
  title,
  ariaLabel,
}) => {
  const [wowSeq, setWowSeq] = useState(0);
  const [flashInverted, setFlashInverted] = useState(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const isInverted = active || flashInverted;

  const handleClick = () => {
    setWowSeq((s) => s + 1);
    setFlashInverted(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashInverted(false);
    }, 460);
    onClick();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`rx-portal-btn relative inline-flex ${sizeClass} rounded-full items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
        isInverted ? 'rx-portal-btn-active' : ''
      } ${wowSeq > 0 && flashInverted ? 'rx-portal-btn-wow' : ''}`}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={active}
    >
      {/* WOW Expanding Emerald-White Energy Shockwave Ring on Click */}
      {wowSeq > 0 && (
        <span
          key={wowSeq}
          className="rx-portal-shockwave pointer-events-none absolute -inset-1 rounded-full border-2 border-emerald-300 shadow-[0_0_16px_rgba(74,222,128,0.85)]"
          aria-hidden="true"
        />
      )}
      <RxPortalEmblem active={isInverted} className="w-full h-full" />
      {signedIn && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#110E0B] transition-colors ${
            isInverted ? 'bg-[#16A34A]' : 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]'
          }`}
          aria-hidden="true"
        />
      )}
    </button>
  );
};

/** Official multicolor Google "G" emblem — reserved strictly for the Sign-In with Google action */
export const GoogleGLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

interface GooglePortalModalProps {
  lang: Lang;
  authUser: AuthUserProfile | null;
  mRxCoins: number;
  rxCoins: number;
  gems: number;
  seasonalRxp: number;
  initialTab?: 'portal' | 'pocket';
  onSignIn: () => void;
  onSignOut: () => void;
  /** mRX te igre v RX (celo število RX). Brez tega se mRX menjajo v RXHQ. Vrne false, če menjava ni uspela. */
  onConvertRx?: (rx: number) => boolean | void;
  /** RX v diamante; brez tega menja skupna denarnica. */
  onConvertGems?: (gems: number) => boolean | void;
  /** Koliko RX je danes še mogoče dobiti; null = ni meje. */
  rxLeft?: number | null;
  /** Odpri RXHQ, kjer nastajajo mRX. */
  onOpenRxhq?: () => void;
  onOpenFullPocketOs?: () => void;
  onOpenShop?: () => void;
  onRedeemReward?: (reward: SecretCodeReward) => void;
  onClose: () => void;
  /** Kje je okno odprto. V RXHQ se določi samo, skupno okno (rx-portal.js) ga poda. */
  appId?: string;
  /** Okno je odprto zunaj RXHQ: nagrade se v RXHQ knjižijo ob naslednjem obisku. */
  external?: boolean;
  /** mRX je zaslužen v tej igri (ne v RXHQ). */
  ownMrx?: boolean;
  /** Stanje shranjevanja v oblak in upravljanje računa (kjer ju stran podpira). */
  syncText?: string;
  syncState?: string;
  onSync?: () => void | Promise<unknown>;
  onDeleteAccount?: () => void;
}

interface EmbeddedChatMsg {
  id: number;
  who: 'bot' | 'user';
  text: string;
}

/** Stanje shranjevanja in ročno shranjevanje. Igra shranjuje sama; gumb je za mirno vest pred menjavo naprave. */
const Shranjevanje: React.FC<{ sl: boolean; text: string; state?: string; onSync: () => void | Promise<unknown> }> = ({ sl, text, state, onSync }) => {
  const [faza, setFaza] = useState<'mir' | 'dela' | 'konec'>('mir');
  const slabo = state === 'offline', prazno = state === 'idle', ime = faza === 'dela' || state === 'saving' ? (sl ? 'Shranjujem …' : 'Saving …') : faza === 'konec' && state === 'saved' ? (sl ? 'Shranjeno' : 'Saved') : sl ? 'Shrani zdaj' : 'Save now';
  useEffect(() => { if (faza !== 'konec') return; const id = window.setTimeout(() => setFaza('mir'), 2500); return () => window.clearTimeout(id); }, [faza]);
  const shrani = async () => {
    if (faza === 'dela') return;
    setFaza('dela');
    try { await Promise.all([onSync(), new Promise((r) => window.setTimeout(r, 700))]); setFaza('konec'); } catch { setFaza('mir'); }
  };
  return (
    <div className={`rounded-2xl border p-3 pl-3.5 flex items-center justify-between gap-3 ${slabo ? 'bg-[#1d1710] border-amber-400/45' : 'bg-[#111914] border-emerald-400/35'}`}>
      <div className="min-w-0 flex items-center gap-2.5" role="status">
        <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full shrink-0 ${slabo ? 'bg-amber-400' : prazno ? 'bg-stone-400' : 'bg-emerald-400'}`} />
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-[#FAF6EF] leading-snug">{prazno ? (sl ? 'Napredka še ni' : 'No progress yet') : text}</div>
          <div className="text-[12px] text-stone-300 leading-snug">{slabo ? (sl ? 'Pošlje se, ko bo povezava.' : 'It will be sent once you are online.') : prazno ? (sl ? 'Ko začneš igrati, se shrani samo.' : 'It saves by itself once you play.') : sl ? 'Igra shranjuje sama.' : 'The game saves by itself.'}</div>
        </div>
      </div>
      <button type="button" disabled={prazno} onClick={() => void shrani()} className="min-h-[44px] min-w-[124px] px-3.5 rounded-xl bg-emerald-500/16 hover:bg-emerald-500/26 border border-emerald-400/45 text-[13px] font-bold text-emerald-100 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-default">
        {faza === 'konec' && state === 'saved' && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
        <span>{ime}</span>
      </button>
    </div>
  );
};

/** Skupni znak denarja: mrx, rx ali dia. */
const Znak: React.FC<{ k: 'mrx' | 'rx' | 'dia'; s?: number }> = ({ k, s = 24 }) => <img src={ZNAKI[k]} width={s} height={s} alt="" draggable={false} className="shrink-0 object-contain" style={{ width: s, height: s }} />;

/** Zaloga, iz katere prodajaš: velika, v barvi valute. Ob menjavi se številka odšteje pred očmi. */
const Zaloga: React.FC<{ sl: boolean; k: 'mrx' | 'rx' | 'dia'; n: number }> = ({ sl, k, n }) => {
  const cel = Math.floor(n), [v, setV] = useState(cel), [minus, setMinus] = useState(0), prej = useRef(cel);
  useEffect(() => {
    const od = prej.current; prej.current = cel;
    if (cel >= od || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(cel); return; }
    setMinus(od - cel); let r = 0; const t0 = performance.now();
    const f = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / 700)); setV(Math.round(od + (cel - od) * (1 - Math.pow(1 - p, 3)))); if (p < 1) r = requestAnimationFrame(f); };
    r = requestAnimationFrame(f); const h = window.setTimeout(() => setMinus(0), 1800);
    return () => { cancelAnimationFrame(r); window.clearTimeout(h); setV(cel); };
  }, [cel]);
  const st = (x: number) => x.toLocaleString(sl ? 'sl-SI' : 'en-GB', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions), mrx = k === 'mrx';
  return (
    <div data-zaloga={k} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${mrx ? 'bg-[#111914] border-emerald-400/35' : 'bg-[#19140E] border-[#F5B951]/42'}`}>
      <Znak k={k} s={34} />
      <div className="min-w-0 flex-1">
        <div className="text-[12px] text-stone-300 leading-tight">{sl ? 'Imaš' : 'You have'}</div>
        <div className={`tabular-nums text-xl font-extrabold leading-tight ${mrx ? 'text-[#4ADE80]' : 'text-[#F5B951]'}`}>{st(v)} {mrx ? 'mRX' : k === 'rx' ? 'RX' : sl ? 'diamantov' : 'diamonds'}</div>
      </div>
      {minus > 0 && <b className="tabular-nums text-[14px] text-rose-300 whitespace-nowrap">−{st(minus)}</b>}
    </div>
  );
};

/** Menjalnica v samem oknu: mRX → RX → diamanti, vedno po istem tečaju. */
const Menjalnica: React.FC<{ sl: boolean; gems: number; mrx: number; rx: number; left: number | null; toRx?: (n: number) => boolean | void; toGems: (n: number) => boolean | void; rxhq?: () => void }> = ({ sl, gems, mrx, rx, left, toRx, toGems, rxhq }) => {
  const [msg, setMsg] = useState(''), [dela, setDela] = useState(false), zaklep = useRef(false), bridge0 = getRaxdevBridge;
  const st = (n: number) => Math.floor(n).toLocaleString(sl ? 'sl-SI' : 'en-GB', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);
  const maxRx = Math.max(0, Math.min(Math.floor(mrx / MRX_PER_RX), left ?? Infinity)), maxG = Math.floor(rx / RX_PER_DIAMOND);
  const naredi = (f: (n: number) => boolean | void, n: number, enota: string) => {
    if (zaklep.current || n < 1) return;
    zaklep.current = true; window.setTimeout(() => { zaklep.current = false; }, 500);
    const ok = f(n) !== false;
    if (ok) soundEngine.playCrate();
    setMsg(ok ? `${sl ? 'Zamenjano' : 'Exchanged'}: +${st(n)} ${enota === 'RX' ? 'RX' : sl ? (n % 100 === 1 ? 'diamant' : n % 100 === 2 ? 'diamanta' : n % 100 === 3 || n % 100 === 4 ? 'diamanti' : 'diamantov') : n === 1 ? 'diamond' : 'diamonds'}` : sl ? 'Ni uspelo. Nič ti nismo odšteli.' : 'That didn’t work. Nothing was taken.');
  };
  const gumbi = (max: number, f: (n: number) => boolean | void, enota: string, razred: string, slog?: React.CSSProperties) => (
    <div className="grid grid-cols-3 gap-2">
      {[1, 5, max].map((n, i) => (
        <button key={i} type="button" style={n < 1 || n > max ? undefined : slog} disabled={n < 1 || n > max} onClick={() => naredi(f, n, enota)} aria-label={`${i === 2 ? (sl ? 'Vse, ' : 'All, ') : '+'}${n} ${enota}`} className={`${razred} min-h-[46px] px-1.5 rounded-xl border text-[13px] font-bold leading-tight cursor-pointer disabled:opacity-45 disabled:cursor-default inline-flex items-center justify-center gap-1.5`}>
          <Znak k={enota === 'RX' ? 'rx' : 'dia'} s={30} />{i === 2 ? <>{sl ? 'Vse' : 'All'}{max > 0 && ` ${st(max)}`}</> : <>+{n}</>}
        </button>
      ))}
    </div>
  );
  const crta = (d: number) => <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#F5B951]" style={{ width: `${Math.max(3, Math.min(100, d * 100))}%` }} /></div>;
  return (
    <div className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-3" data-menjalnica>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2"><b className="text-[14px] text-[#FAF6EF]">{sl ? 'mRX v RX' : 'mRX to RX'}</b><span className="text-[12px] text-stone-300">{sl ? '1.000' : '1,000'} mRX = 1 RX</span></div>
        {toRx && <Zaloga sl={sl} k="mrx" n={mrx} />}
        {toRx ? <>
          {gumbi(maxRx, toRx, 'RX', 'border-[#F5B951]/55 bg-[#F5B951]/14 text-[#F6D998]', { background: '#2c1e10', borderColor: '#f5b951', color: '#ffe3a6' })}
          {maxRx < 1 && crta((mrx % MRX_PER_RX) / MRX_PER_RX)}
          <p className="text-[12px] text-stone-300 leading-snug">{left === 0 ? (sl ? 'Danes je menjava že polna. mRX ti ostanejo.' : 'Today’s exchange is full. You keep your mRX.') : maxRx < 1 ? (sl ? `Do naslednjega RX še ${st(MRX_PER_RX - (Math.floor(mrx) % MRX_PER_RX))} mRX.` : `${st(MRX_PER_RX - (Math.floor(mrx) % MRX_PER_RX))} mRX to your next RX.`) : left !== null && left < 100 ? (sl ? `Danes lahko zamenjaš še ${st(left)} RX.` : `You can exchange ${st(left)} more RX today.`) : sl ? 'RX veljajo v vseh igrah.' : 'RX work in every game.'}</p>
        </> : <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-stone-300 leading-snug">{sl ? 'mRX kuje Kovnica v igri RXHQ. Tam jih tudi zamenjaš.' : 'The Mint in RXHQ makes mRX. You exchange them there.'}</p>
          {rxhq && <button type="button" onClick={rxhq} className="rx-k-gold min-h-[44px] px-3.5 rounded-xl border border-[#F5B951]/55 bg-[#F5B951]/14 text-[#F6D998] text-[13px] font-bold whitespace-nowrap cursor-pointer shrink-0">{sl ? 'Odpri RXHQ' : 'Open RXHQ'}</button>}
        </div>}
      </div>
      <div className="space-y-2 pt-3 border-t border-white/10">
        <div className="flex items-baseline justify-between gap-2"><b className="text-[14px] text-[#FAF6EF]">{sl ? 'RX v diamante' : 'RX to diamonds'}</b><span className="text-[12px] text-stone-300">{sl ? '100 RX = 1 diamant' : '100 RX = 1 diamond'}</span></div>
        <Zaloga sl={sl} k="rx" n={rx} />
        {gumbi(maxG, toGems, sl ? 'diamantov' : 'diamonds', 'border-sky-400/45 bg-sky-500/14 text-sky-100', { background: '#10264a', borderColor: '#4f8fe0', color: '#fff' })}
        {maxG < 1 && crta(rx / RX_PER_DIAMOND)}
        <p className="text-[12px] text-stone-300 leading-snug">{maxG < 1 ? (sl ? `Do naslednjega diamanta še ${st(Math.ceil(RX_PER_DIAMOND - rx))} RX.` : `${st(Math.ceil(RX_PER_DIAMOND - rx))} RX to your next diamond.`) : sl ? 'Diamante lahko zamenjaš tudi nazaj v RX.' : 'You can also turn diamonds back into RX.'}</p>
      </div>
      {imaMenjavoNazaj() && bridge0().getUser() && <div className="space-y-2 pt-3 border-t border-white/10" data-nazaj>
        <div className="flex items-baseline justify-between gap-2"><b className="text-[14px] text-[#FAF6EF]">{sl ? 'Diamanti v RX' : 'Diamonds to RX'}</b><span className="text-[12px] text-stone-300">{sl ? '1 diamant = 100 RX' : '1 diamond = 100 RX'}</span></div>
        <Zaloga sl={sl} k="dia" n={gems} />
        <div className="grid grid-cols-3 gap-2">{[1, 5, 10].map((n) => <button key={n} type="button" disabled={gems < n || dela} style={gems < n || dela ? undefined : { background: '#2c1e10', borderColor: '#f5b951', color: '#ffe3a6' }} onClick={() => { setDela(true); void gemsToRx(n).then((r) => { setDela(false); const ok = r === 'spent'; if (ok) soundEngine.playCrate(); setMsg(ok ? `${sl ? 'Zamenjano' : 'Exchanged'}: +${st(n * RX_ZA_DIAMANT)} RX` : sl ? 'Ni potrjeno. Poskusi znova, dvakrat ne plačaš nikoli.' : 'Not confirmed. Try again, you never pay twice.'); }); }} aria-label={`${n} ${sl ? 'diamantov v' : 'diamonds to'} ${n * RX_ZA_DIAMANT} RX`} className="border-[#F5B951]/55 bg-[#F5B951]/14 text-[#F6D998] min-h-[46px] px-1.5 rounded-xl border text-[13px] font-bold leading-tight cursor-pointer disabled:opacity-45 disabled:cursor-default inline-flex items-center justify-center gap-1.5"><Znak k="rx" s={30} />+{st(n * RX_ZA_DIAMANT)}</button>)}</div>
      </div>}
      <p role="status" className={msg ? 'rounded-lg bg-emerald-500/16 px-3 py-2 text-center text-[13px] font-bold text-emerald-100' : 'sr-only'}>{msg}</p>
    </div>
  );
};

export const GooglePortalModal: React.FC<GooglePortalModalProps> = ({
  lang,
  authUser,
  mRxCoins,
  rxCoins,
  gems,
  seasonalRxp,
  initialTab = 'portal',
  onSignIn,
  onSignOut,
  onConvertRx,
  onConvertGems,
  rxLeft = null,
  onOpenRxhq,
  onOpenFullPocketOs,
  onOpenShop,
  onRedeemReward,
  onClose,
  appId,
  external = false,
  ownMrx = false,
  syncText,
  syncState,
  onSync,
  onDeleteAccount,
}) => {
  const sl = lang === 'sl';
  const [velik, setVelik] = useState<ZnakIme | null>(null);
  const bridge = getRaxdevBridge();
  const energija = turboOdprt();
  const [bridgeState, setBridgeState] = useState<RaxdevBridgeState>(() => bridge.getState());
  const [tab, setTab] = useState<'portal' | 'pocket'>(initialTab);
  const [inputVal, setInputVal] = useState(''), [menja, setMenja] = useState(false);
  const [messages, setMessages] = useState<EmbeddedChatMsg[]>([
    {
      id: 1,
      who: 'bot',
      text: sl
        ? 'Dobrodošel v Pocket OS znotraj Google okna! Tukaj lahko preveriš mRX in redke RX, vpišeš skrito kodo (npr. RAXDEV, KAVA) ali odpreš RAXDEV Trgovino.'
        : 'Welcome to Pocket OS inside the Google window! Check your mRX & scarce RX wallet, redeem secret codes (e.g. RAXDEV, KAVA), or open the RAXDEV Shop.',
    },
  ]);

  const portraits = useRobotPortraits(bridgeState.innerCoreMode);
  const rxdev1Portrait = portraits.scout;
  const msgSeqRef = useRef(2);
  const msgEndRef = useRef<HTMLDivElement | null>(null);
  const [catalog, setCatalog] = useState(getActiveRaxdevCatalog);
  const currentAppId = appId ?? detectCurrentAppId();
  useEffect(() => {
    let alive = true;
    void fetchLiveRaxdevCatalog().then((items) => alive && setCatalog(items));
    return () => {
      alive = false;
    };
  }, []);
  const quickActions = getContextualQuickActions(currentAppId, lang);

  useEffect(() => {
    return bridge.subscribe((st) => setBridgeState({ ...st }));
  }, [bridge]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (tab === 'pocket') {
      msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, tab]);

  const mintableNow = Math.floor(mRxCoins / MRX_PER_RX);
  const mrxRemainder = Math.floor(mRxCoins % MRX_PER_RX);
  const mrxProgressPct =
    mintableNow > 0 ? 100 : Math.min(100, Math.round((mrxRemainder / MRX_PER_RX) * 100));
  const badgeIcon = PROFILE_BADGE_META[bridgeState.equippedBadge]?.icon || '';

  const handleAsk = (raw: string, displayLabel?: string) => {
    const clean = raw.trim();
    if (!clean) return;
    soundEngine.playTap();

    const userMsg: EmbeddedChatMsg = {
      id: msgSeqRef.current++,
      who: 'user',
      text: displayLabel || clean,
    };

    const reply = askRaxdevBrain(clean, lang, {
      appId: currentAppId,
      mRxCoins,
      rxCoins,
      diamonds: gems,
      energy: bridgeState.energy,
      seasonalRxp,
      signedIn: Boolean(authUser),
      alreadyRedeemed: bridgeState.redeemedCodes,
    });

    if (reply.rewardCode) {
      const res = bridge.redeemSecretCode(reply.rewardCode.code, { fromExternalApp: external });
      if (res.ok && res.reward) {
        soundEngine.playCrate();
        onRedeemReward?.(res.reward);
      }
    }

    const botMsg: EmbeddedChatMsg = {
      id: msgSeqRef.current++,
      who: 'bot',
      text: reply.text,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center sm:justify-center bg-black/78 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="rxhq-modal-frame relative w-full sm:max-w-[540px] max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl overflow-hidden animate-panel-in"
        role="dialog"
        aria-modal="true"
        aria-label={sl ? 'Google račun & RX Portal' : 'Google Account & RX Portal'}
      >
        <RxFrameCorners />
        {velik && <ZnakVelik k={velik} sl={sl} zapri={() => setVelik(null)} />}
        <div className="rxhq-brass-hairline h-[2px] w-full shrink-0" aria-hidden="true" />

        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#D6A85A]/22 bg-[#16130F] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-[0_0_18px_rgba(74,222,128,0.45)] shrink-0">
              <RxPortalEmblem active className="w-10 h-10" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E6BE73] font-semibold">
                {sl ? 'RAXDEV EKOSISTEM · RX PORTAL' : 'RAXDEV ECOSYSTEM · RX HUB'}
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF] leading-tight line-clamp-2">
                {sl ? 'Google Račun, RX Portal & Pocket OS' : 'Google Account, RX Portal & Pocket OS'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#110E0B] border border-[#D6A85A]/30 text-stone-300 hover:text-white hover:border-[#E6BE73]/70 cursor-pointer shrink-0"
            aria-label={sl ? 'Zapri' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Tab Switcher inside the Google Window: Portal & Wallet vs Embedded Pocket OS */}
        <div className="grid grid-cols-2 gap-1.5 px-4 py-2 border-b border-[#D6A85A]/18 bg-[#120F0C] shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setTab('portal');
            }}
            aria-pressed={tab === 'portal'}
 className={`rx-seg min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${tab === 'portal'
                ? 'bg-emerald-500/15 border-emerald-400/55 text-emerald-200'
                : 'bg-transparent border-white/8 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{sl ? 'Google & RX Portal' : 'Google & RX Portal'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setTab('pocket');
            }}
            aria-pressed={tab === 'pocket'}
 className={`rx-seg min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${tab === 'pocket'
                ? 'bg-emerald-500/15 border-emerald-400/55 text-emerald-200'
                : 'bg-transparent border-white/8 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Pocket OS · RXDEV1</span>
          </button>
        </div>

        <ThemePicker lang={lang} className="px-4 py-2 border-b border-[#D6A85A]/18 bg-[#120F0C] shrink-0" />

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#110E0B]">
          {tab === 'portal' ? (
            <>
              {/* Google Profile & Sign-In Card */}
              <div className="rxhq-obsidian-card rounded-2xl border-[#D6A85A]/34 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {authUser?.avatarUrl ? (
                    <img
                      src={authUser.avatarUrl}
                      alt={authUser.username}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full border-2 border-emerald-400/65 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#1C1712] border border-[#D6A85A]/45 flex items-center justify-center shrink-0">
                      <GoogleGLogo className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#FAF6EF] truncate">
                        {badgeIcon ? `${badgeIcon} ` : ''}
                        {authUser
                          ? authUser.username
                          : sl
                            ? 'Prijavi se z Google računom'
                            : 'Sign in with Google'}
                      </span>
                      {authUser && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <div className={`text-[11px] text-stone-400 mt-0.5 ${authUser ? 'truncate' : ''}`}>
                      {authUser
                        ? sl
                          ? `${authUser.email || 'Povezan račun'} · ${bridgeState.streakDays}-dnevni niz · Oblak aktiven`
                          : `${authUser.email || 'Connected'} · ${bridgeState.streakDays}-day streak · Cloud synced`
                        : sl
                          ? '+10 diamantov za prvo prijavo. RX, diamanti in napredek na vseh napravah.'
                          : '+10 diamonds for your first sign-in. RX, diamonds & progress on all devices.'}
                    </div>
                  </div>
                </div>

                {authUser ? (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-[#D6A85A]/28 text-xs font-semibold text-stone-200 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{sl ? 'Odjava' : 'Sign out'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-stone-100 text-stone-900 text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,0,0,0.4)] cursor-pointer shrink-0"
                  >
                    <GoogleGLogo className="w-4 h-4" />
                    <span>{sl ? 'Google prijava' : 'Google Sign-In'}</span>
                  </button>
                )}
              </div>

              {authUser && syncText && onSync && <Shranjevanje sl={sl} text={syncText} state={syncState} onSync={onSync} />}

              {/* Dual-Currency Economy 2.0 Wallet (Scarce RX + Working mRX + 💎 + ⚡) */}
              <div className="rxhq-obsidian-card rounded-2xl border-[#D6A85A]/30 p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#E6BE73]" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E6BE73] font-bold">
                      {sl ? 'EKONOMIJA 3.0 · DVOJNI WALLET' : 'ECONOMY 3.0 · DUAL WALLET'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEconomyGuide(lang)}
                    className="rx-k-blue min-h-[38px] px-3 rounded-lg border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <CircleHelp className="w-3.5 h-3.5" />
                    {sl ? 'Kako deluje?' : 'How it works'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Scarce RX */}
                  <div className="rounded-xl bg-[#19140E] border border-[#F5B951]/42 p-3">
                    <div className="flex items-center gap-2">
                      <button type="button" aria-label={sl ? 'Kovanec RX na veliko' : 'View the RX coin'} onClick={() => setVelik('rx')} className="shrink-0 cursor-pointer -m-1 p-1"><Znak k="rx" s={46} /></button>
                      <div className="min-w-0">
                        <div className="text-[12px] font-bold leading-tight text-[#E6BE73]">RX</div>
                        <div className="tabular-nums text-[17px] font-extrabold leading-tight text-[#F5B951]">{rxCoins.toLocaleString(sl ? 'sl-SI' : 'en-GB', { maximumFractionDigits: 1, useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-stone-400 mt-0.5 leading-snug">
                      {sl ? 'Glavna valuta za Trgovino & Portal' : 'Main coin for Shop & Portal'}
                    </div>
                  </div>

                  {/* Working mRX */}
                  <div className="rounded-xl bg-[#111914] border border-emerald-400/35 p-3">
                    <div className="flex items-center gap-2">
                      <button type="button" aria-label={sl ? 'Kovanec mRX na veliko' : 'View the mRX coin'} onClick={() => setVelik('mrx')} className="shrink-0 cursor-pointer -m-1 p-1"><Znak k="mrx" s={46} /></button>
                      <div className="min-w-0">
                        <div className="text-[12px] font-bold leading-tight text-emerald-300/90">{sl ? 'Delovni mRX' : 'Working mRX'}</div>
                        <div className="tabular-nums text-[17px] font-extrabold leading-tight text-[#4ADE80]">{Math.floor(mRxCoins).toLocaleString(sl ? 'sl-SI' : 'en-GB', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-stone-400 mt-0.5 leading-snug">
                      {ownMrx
                        ? sl ? 'Zaslužen v tej igri · Menjaj v RX' : 'Earned in this game · Convert to RX'
                        : sl ? 'Rudarjenje v pisarni · Menjaj v RX' : 'Office mining · Convert to RX'}
                    </div>
                  </div>
                </div>

                {/* Mint progress bar + 1-click RX Exchange button */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-0.5">
                  <div className="flex-1 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#F5B951]"
                        style={{ width: `${Math.max(4, mrxProgressPct)}%` }}
                      />
                    </div>
                    <div className="font-mono text-[10px] text-stone-300">
                      {mintableNow > 0
                        ? sl
                          ? `Na voljo za kovanje: +${mintableNow} redkih RX!`
                          : `Ready to mint: +${mintableNow} scarce RX!`
                        : sl
                          ? `Do naslednjega 1 RX: ${mrxRemainder} / ${MRX_PER_RX} mRX`
                          : `Toward next 1 RX: ${mrxRemainder} / ${MRX_PER_RX} mRX`}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-expanded={menja}
                    onClick={() => { soundEngine.playTap(); setMenja((v) => !v); }}
                    className="rx-k-gold min-h-[44px] px-3 rounded-xl border border-[#F5B951]/55 bg-[#F5B951]/14 hover:bg-[#F5B951]/24 text-[#F6D998] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>{menja ? (sl ? 'Zapri menjalnico' : 'Close exchange') : sl ? 'Menjalnica' : 'Exchange'}</span>
                  </button>
                </div>

                {menja && <Menjalnica gems={gems} sl={sl} mrx={mRxCoins} rx={rxCoins} left={rxLeft} toRx={onConvertRx} toGems={onConvertGems ?? ((n) => { if (bridge.getState().rxCoins < n * RX_PER_DIAMOND) return false; bridge.recordForge(n * RX_PER_DIAMOND, n); return true; })} rxhq={onOpenRxhq} />}

                {/* Compact secondary resources: Diamonds + Energy + Guardrail */}
                <div className={`grid gap-2 pt-1 border-t border-white/8 ${energija ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/30 border border-amber-400/20">
                    <span className="text-[11px] text-stone-300 inline-flex items-center gap-1.5">
                      <button type="button" aria-label={sl ? 'Diamant na veliko' : 'View the diamond'} onClick={() => setVelik('dia')} className="shrink-0 cursor-pointer -my-2 p-1"><Znak k="dia" s={36} /></button>
                      <span>{sl ? 'Diamanti' : 'Diamonds'}</span>
                    </span>
                    <span className="font-mono tabular-nums text-xs font-bold text-amber-200 whitespace-nowrap">
                      {Math.floor(gems).toLocaleString(sl ? 'sl-SI' : 'en-GB')}
                    </span>
                  </div>
                  {energija && <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/30 border border-sky-400/20">
                    <span className="text-[11px] text-stone-300 inline-flex items-center gap-1.5">
                      <Zap className="max-[400px]:hidden w-3.5 h-3.5 text-sky-400" />
                      <span>{sl ? 'Energija' : 'Energy'}</span>
                    </span>
                    <span className="font-mono tabular-nums text-xs font-bold text-sky-300 whitespace-nowrap">
                      {Math.floor(bridgeState.energy)}/{bridgeState.maxEnergy} ⚡
                    </span>
                  </div>}
                </div>
              </div>

              {/* 1-Click RAXDEV App & Game Switcher */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E6BE73]">
                    {sl ? 'RAXDEV Aplikacije & Igre · 1 klik' : 'RAXDEV Apps & Games · 1 Click'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {catalog.map((app) => {
                    const isHere = app.id === currentAppId;
                    return (
                      <a
                        key={app.id}
                        href={app.url}
                        target={isHere ? undefined : '_blank'}
                        rel={isHere ? undefined : 'noopener noreferrer'}
                        onClick={(e) => {
                          soundEngine.playTap();
                          if (isHere) {
                            e.preventDefault();
                            onClose();
                            return;
                          }
                          bridge.registerAppVisit(app.id);
                        }}
                        className={`rx-app-tile min-h-[60px] pl-2 pr-2.5 py-2 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                          isHere
                            ? 'bg-emerald-500/12 border-emerald-400/45 hover:bg-emerald-500/18'
                            : 'bg-[#18140F] hover:bg-[#221C15] border-[#D6A85A]/26 hover:border-[#E6BE73]/60'
                        }`}
                      >
                        {app.id === 'portal' ? (
                          <RxPortalEmblem className="w-10 h-10" />
                        ) : (
                          <AppIcon id={app.id} name={app.name} accent={app.accent} />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#FAF6EF] leading-tight line-clamp-2">{app.name}</div>
                          <div
                            className={`font-mono text-[10px] ${
                              isHere ? 'text-emerald-300 font-bold' : 'text-[#E6BE73]'
                            }`}
                          >
                            {isHere ? (sl ? 'TUKAJ' : 'HERE') : app.badge}
                          </div>
                        </div>
                        <ArrowUpRight
                          className={`hidden min-[420px]:block w-3.5 h-3.5 shrink-0 ${
                            isHere ? 'text-emerald-300' : 'text-stone-400'
                          }`}
                        />
                      </a>
                    );
                  })}
                </div>

                {/* Quick jump to Pocket OS inside the Google window */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setTab('pocket');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 hover:bg-emerald-500/18 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#4ADE80]" />
                    <span>
                      {sl
                        ? 'Odpri RAXDEV Pocket OS v tem oknu'
                        : 'Open RAXDEV Pocket OS inside this window'}
                    </span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Oblak, zasebnost in račun */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-0.5 text-[12px] text-stone-400">
                <a href="https://raxdev-apps.github.io/zasebnost.html" className="min-h-[36px] inline-flex items-center underline underline-offset-4 hover:text-white">
                  {sl ? 'Zasebnost' : 'Privacy'}
                </a>
                {authUser && onDeleteAccount && (
                  <button type="button" onClick={onDeleteAccount} className="min-h-[36px] underline underline-offset-4 hover:text-white cursor-pointer">
                    {sl ? 'Izbriši račun' : 'Delete account'}
                  </button>
                )}
              </div>
            </>
          ) : (
            /* Embedded Pocket OS · RXDEV1 directly inside the Google Window */
            <div className="flex flex-col gap-3">
              {/* Pocket OS Header Strip + Full Pocket OS / Shop Shortcuts */}
              <div className="rxhq-obsidian-card rounded-xl border-emerald-400/32 p-3 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-center overflow-hidden shrink-0">
                    {rxdev1Portrait ? (
                      <img
                        src={rxdev1Portrait}
                        alt="RXDEV1"
                        className="w-full h-full object-contain scale-[1.15]"
                      />
                    ) : (
                      <Sparkles className="w-4 h-4 text-emerald-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#FAF6EF] truncate">
                      Pocket OS · RXDEV1
                    </div>
                    <div className="font-mono text-[10px] text-emerald-300 truncate">
                      {Math.floor(mRxCoins).toLocaleString('en-US')} mRX ·{' '}
                      <span className="text-[#F5B951]">
                        {rxCoins.toLocaleString('en-US', { maximumFractionDigits: 1 })} RX
                      </span>{' '}
                      · {Math.floor(bridgeState.energy)} ⚡
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenShop && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onClose();
                        onOpenShop();
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#D6A85A]/38 bg-[#1E1913] hover:bg-[#2A231A] text-[11px] font-bold text-[#F6D998] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{sl ? 'Trgovina' : 'Shop'}</span>
                    </button>
                  )}
                  {onOpenFullPocketOs && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onClose();
                        onOpenFullPocketOs();
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg border border-emerald-400/40 bg-emerald-500/14 hover:bg-emerald-500/24 text-[11px] font-bold text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{sl ? 'Polni OS' : 'Full OS'}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Embedded RXDEV1 Offline Assistant & Secret Codes */}
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`text-xs leading-relaxed px-3.5 py-2.5 rounded-xl max-w-[92%] ${
                      m.who === 'bot'
                        ? 'bg-[#191511] border border-[#D6A85A]/28 text-stone-100'
                        : 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-black font-semibold ml-auto'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
                <div ref={msgEndRef} />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {quickActions.map((qa) => (
                  <button
                    key={qa.prompt}
                    type="button"
                    onClick={() => handleAsk(qa.prompt, qa.label)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1A1612] hover:bg-emerald-500/16 border border-[#D6A85A]/24 hover:border-emerald-400/50 text-[11px] font-semibold text-stone-200 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    {qa.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = inputVal;
                  setInputVal('');
                  handleAsk(val);
                }}
                className="flex items-center gap-2 pt-2 border-t border-[#D6A85A]/18"
              >
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={
                    sl
                      ? 'Vprašaj RXDEV1 ali vpiši skrito kodo...'
                      : 'Ask RXDEV1 or enter a secret code...'
                  }
                  className="flex-1 min-h-[40px] bg-[#17130F] border border-[#D6A85A]/25 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-[#FAF6EF] outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl rxhq-btn-emerald font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                  aria-label={sl ? 'Pošlji' : 'Send'}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
