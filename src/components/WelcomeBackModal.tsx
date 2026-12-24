import React from 'react';
import { Clock, Sparkles, Vault, X, Zap } from 'lucide-react';
import { formatCompact, formatDuration } from '../data/agents';
import type { Lang } from '../types/bothq';

interface WelcomeBackModalProps {
  lang: Lang;
  awaySeconds: number;
  vaultRx: number;
  vaultLp: number;
  material?: string;
  onClaimStandard: () => void;
  onClose: () => void;
}

export const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({
  lang,
  awaySeconds,
  vaultRx,
  vaultLp,
  material,
  onClaimStandard,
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
                {sl ? 'V sefu Kovnice' : 'In the Mint vault'}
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

          {material && (
            <p className="text-sm text-neutral-200 leading-relaxed">
              {sl ? 'Mali robotki so naredili: ' : 'Your mini robots made: '}
              {material}
            </p>
          )}

          <button
            type="button"
            onClick={onClaimStandard}
            className="w-full min-h-[52px] px-4 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-black text-base font-bold transition-colors cursor-pointer"
          >
            {sl ? 'Poberi mRX' : 'Collect mRX'}
          </button>
        </div>
      </div>
    </div>
  );
};
