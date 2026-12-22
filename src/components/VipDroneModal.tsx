import { useEffect, useRef, useState } from 'react';
import { Gem, Megaphone, PackageOpen, X } from 'lucide-react';
import type { Lang } from '../types/bothq';
import { getActiveRaxdevCatalog } from '../data/raxdevBrain';

export const DEMO_AD_SECONDS = 15;

interface VipDroneModalProps {
  lang: Lang;
  mrxLabel: string;
  energy: number;
  /** false = današnja/tedenska meja diamantov je že dosežena. */
  diamondAvailable: boolean;
  onTakeBasic: () => void;
  onAdCompleted: () => void;
}

/** VIP dron: osnovna nagrada takoj, diamant samo po ogledanem oglasu. Oglas je zaenkrat DEMO (lastna promocija RAXDEV). */
export function VipDroneModal({
  lang,
  mrxLabel,
  energy,
  diamondAvailable,
  onTakeBasic,
  onAdCompleted,
}: VipDroneModalProps) {
  const sl = lang === 'sl';
  const [phase, setPhase] = useState<'offer' | 'ad'>('offer');
  const [left, setLeft] = useState(DEMO_AD_SECONDS);
  const doneRef = useRef(false);
  const [ad] = useState(() => {
    const live = getActiveRaxdevCatalog().filter((a) => a.status === 'live' && a.id !== 'portal' && a.id !== 'bothq');
    return live[Math.floor(Math.random() * live.length)];
  });

  // Odštevanje teče samo, ko je stran vidna.
  useEffect(() => {
    if (phase !== 'ad') return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setLeft((v) => Math.max(0, v - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (phase === 'ad' && left === 0) onAdCompleted();
    else onTakeBasic();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={sl ? 'VIP dron' : 'VIP drone'}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#D6A85A]/40 bg-[#14110D] p-5 text-[#FAF6EF] shadow-2xl">
        {phase === 'offer' ? (
          <>
            <h2 className="font-display text-lg font-bold">{sl ? 'VIP dron je pristal' : 'The VIP drone has landed'}</h2>
            <p className="mt-1 text-sm text-stone-300">
              {sl
                ? 'Pride redko, zato izberi: paket takoj ali paket z diamantom.'
                : 'It comes rarely, so choose: the crate now, or the crate with a diamond.'}
            </p>
            <button
              type="button"
              disabled={!diamondAvailable}
              onClick={() => setPhase('ad')}
              className="mt-4 w-full min-h-[56px] rounded-xl rxhq-btn-brass px-4 text-sm font-bold flex items-center justify-between gap-3 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <Gem className="w-4 h-4" />
                {sl ? `Oglej si oglas (${DEMO_AD_SECONDS} s)` : `Watch an ad (${DEMO_AD_SECONDS} s)`}
              </span>
              <span className="font-mono whitespace-nowrap">+1 💎 +{mrxLabel}</span>
            </button>
            {!diamondAvailable && (
              <p className="mt-1.5 text-xs text-amber-200/80">
                {sl ? 'Meja diamantov za danes ali ta teden je dosežena.' : 'Your diamond limit for today or this week is reached.'}
              </p>
            )}
            <button
              type="button"
              onClick={finish}
              className="mt-2.5 w-full min-h-[48px] rounded-xl border border-white/14 bg-white/5 hover:bg-white/10 px-4 text-sm font-semibold flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <PackageOpen className="w-4 h-4" />
                {sl ? 'Vzemi paket brez oglasa' : 'Take the crate without an ad'}
              </span>
              <span className="font-mono whitespace-nowrap">
                +{mrxLabel} +{energy} ⚡
              </span>
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-400/16 px-2 py-1 font-bold text-amber-200">
                <Megaphone className="w-3.5 h-3.5" />
                {sl ? 'DEMO OGLAS · RAXDEV' : 'DEMO AD · RAXDEV'}
              </span>
              <span className="font-mono tabular-nums text-stone-300" aria-live="polite">
                {left > 0 ? `${left} s` : sl ? 'Končano' : 'Done'}
              </span>
            </div>
            <div
              className="mt-3 rounded-xl border border-white/10 p-6 text-center"
              style={{ background: `radial-gradient(circle at 50% 0%, ${ad?.accent ?? '#4ade80'}44, rgb(var(--rx-base, 13 10 8)) 70%)` }}
            >
              <div className="font-display text-2xl font-bold">{ad?.name ?? 'RAXDEV'}</div>
              <p className="mt-2 text-sm text-stone-200">{ad ? (sl ? ad.shortDescSl : ad.shortDescEn) : 'raxdev-apps.github.io'}</p>
              {ad && (
                <a
                  href={ad.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block text-xs text-stone-300 underline underline-offset-4"
                >
                  {sl ? 'Odpri v novem zavihku' : 'Open in a new tab'}
                </a>
              )}
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-amber-300 transition-[width] duration-1000 ease-linear"
                style={{ width: `${((DEMO_AD_SECONDS - left) / DEMO_AD_SECONDS) * 100}%` }}
              />
            </div>
            <button
              type="button"
              onClick={finish}
              className={`mt-4 w-full min-h-[48px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                left === 0 ? 'rxhq-btn-emerald' : 'border border-white/14 bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              {left === 0 ? (
                <>
                  <Gem className="w-4 h-4" />
                  {sl ? 'Prevzemi +1 💎' : 'Claim +1 💎'}
                </>
              ) : (
                <>
                  <X className="w-4 h-4" />
                  {sl ? 'Zapri (brez diamanta)' : 'Close (no diamond)'}
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
