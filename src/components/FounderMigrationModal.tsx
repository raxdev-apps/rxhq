import React from 'react';
import { Award, CheckCircle2, Coins, Sparkles } from 'lucide-react';
import { FOUNDER_V1_BONUS_RX, FOUNDER_V1_START_MRX } from '../data/economyV2';
import type { Lang } from '../types/bothq';
import { RxFrameCorners } from './RxProductArtwork';
import artWelcomeBgImg from '../assets/images/rxhq_art_welcome_hero_bg_1797806720824.webp';

interface FounderMigrationModalProps {
  lang: Lang;
  preservedDiamonds: number;
  onDismiss: () => void;
}

export const FounderMigrationModal: React.FC<FounderMigrationModalProps> = ({
  lang,
  preservedDiamonds,
  onDismiss,
}) => {
  const sl = lang === 'sl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82"
      role="dialog"
      aria-modal="true"
      aria-label={sl ? 'RXHQ 2.0 · Ustanovitelj 1.0' : 'RXHQ 2.0 · Founder 1.0'}
    >
      <div className="rxhq-modal-frame relative w-full max-w-lg rounded-2xl overflow-hidden animate-panel-in">
        <RxFrameCorners sizeClass="w-3 h-3" />
        <div className="rxhq-brass-hairline h-[2px] w-full" aria-hidden="true" />

        <div className="relative h-36 overflow-hidden border-b border-[#D6A85A]/28">
          <img
            src={artWelcomeBgImg}
            alt="RXHQ 2.0"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#110E0B] via-[#110E0B]/60 to-transparent" />
          <div className="absolute inset-x-5 bottom-3">
            <div className="text-[11px] font-mono tracking-wider text-[#F5B951]">
              {sl ? 'NADGRADNJA EKONOMIJE · USTANOVITELJ 1.0' : 'ECONOMY UPGRADE · FOUNDER 1.0'}
            </div>
            <h2 className="text-2xl font-bold text-[#FAF6EF] tracking-tight">
              {sl ? 'Dobrodošli v RXHQ 2.0' : 'Welcome to RXHQ 2.0'}
            </h2>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-stone-200 leading-relaxed">
            {sl
              ? 'Prešli smo na realistično, protinflacijsko ekonomijo: robotki in proizvodnja zdaj pridelujejo mRX, ki jih v Menjalnici po fiksnem tečaju 1.000 mRX = 1 RX pretvarjaš v redke RX kovance. Gradnje zdaj potekajo v realnem času, okoli HQ pa raste živo 3D mesto.'
              : 'We upgraded to a realistic anti-inflation economy: robots and production now mine mRX, convertible at a fixed 1,000 mRX = 1 RX rate into scarce RX coins. Construction now runs on real timers with a living 3D Tech City around your HQ.'}
          </p>

          <div className="rxhq-obsidian-card rounded-xl p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center gap-2.5 text-[#F6D998] font-semibold">
              <Award className="w-4 h-4 text-[#F5B951] shrink-0" />
              <span>
                {sl
                  ? 'Trajna ekskluzivna značka: 🏛️ Ustanovitelj 1.0 (opremljena)'
                  : 'Permanent exclusive badge: 🏛️ Founder 1.0 (equipped)'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-emerald-300">
              <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-mono tabular-nums">
                {sl
                  ? `Ustanoviteljski paket: +${FOUNDER_V1_START_MRX} mRX · +${FOUNDER_V1_BONUS_RX} redkih RX`
                  : `Founder Starter Pack: +${FOUNDER_V1_START_MRX} mRX · +${FOUNDER_V1_BONUS_RX} scarce RX`}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-stone-300">
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                {sl
                  ? `Ohranjeni tvoji RAX Diamanti (${preservedDiamonds} 💎), kupljene teme, preobleke in dnevni niz.`
                  : `Preserved your RAX Diamonds (${preservedDiamonds} 💎), owned themes, skins, and daily streak.`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[46px] rounded-xl rxhq-btn-emerald text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{sl ? 'Začni novo poglavje RXHQ 2.0' : 'Start RXHQ 2.0 Chapter'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
