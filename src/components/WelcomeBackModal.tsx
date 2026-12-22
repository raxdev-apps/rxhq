import React from 'react';
import { Clock, Sparkles, Vault, X, Zap } from 'lucide-react';
import { formatCompact, formatDuration } from '../data/agents';
import type { Lang } from '../types/bothq';

interface WelcomeBackModalProps {
  lang: Lang;
  awaySeconds: number;
  vaultRx: number;
  vaultLp: number;
  canUseTurbo: boolean;
  onClaimStandard: () => void;
  onClaimTurbo: () => void;
  onClose: () => void;
}

export const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({
  lang,
  awaySeconds,
  vaultRx,
  vaultLp,
  canUseTurbo,
  onClaimStandard,
  onClaimTurbo,
  onClose,
}) => {
  const sl = lang === 'sl';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-2xl bg-[#0D1017] border border-emerald-400/35 shadow-2xl overflow-hidden animate-panel-in"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400 shrink-0">
              <Vault className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                {sl ? 'RXHQ OFFLINE TREZOR' : 'RXHQ OFFLINE VAULT'}
              </div>
              <h2 className="font-display text-lg font-bold text-[#FAF9F5]">
                {sl ? 'Dobrodošel nazaj!' : 'Welcome Back!'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
            aria-label={sl ? 'Zapri' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>
              {sl
                ? `Tvoji robotki so pridno delali med tvojo odsotnostjo (${formatDuration(awaySeconds)}).`
                : `Your robots kept working while you were away (${formatDuration(awaySeconds)}).`}
            </span>
          </div>

          <div className="rounded-xl bg-black/40 border border-white/10 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-neutral-400">
                {sl ? 'Zbrani zaslužek' : 'Accrued Earnings'}
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-[#4ADE80] mt-0.5">
                +{formatCompact(vaultRx, 1)} mRX
              </div>
            </div>
            {vaultLp >= 1 && (
              <div className="text-right font-mono tabular-nums">
                <div className="text-[11px] text-neutral-400">
                  {sl ? 'Sezonske točke' : 'Season Points'}
                </div>
                <div className="text-base font-semibold text-violet-300 mt-0.5">
                  +{formatCompact(vaultLp, 0)} RXP
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClaimStandard}
              className="min-h-[44px] px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#FAF9F5] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{sl ? 'Prevzemi 1×' : 'Claim 1×'}</span>
            </button>

            <button
              type="button"
              onClick={onClaimTurbo}
              disabled={!canUseTurbo}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                canUseTurbo
                  ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer shadow-lg shadow-emerald-500/20'
                  : 'bg-white/5 text-neutral-500 border border-white/8 cursor-not-allowed'
              }`}
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>
                {sl
                  ? `2× Turbo (+${formatCompact(vaultRx * 2, 1)} mRX)`
                  : `2× Turbo (+${formatCompact(vaultRx * 2, 1)} mRX)`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
