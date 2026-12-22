import React from 'react';
import { ArrowRightLeft, Coins, Crown, Gem, ShieldCheck, Sparkles, X } from 'lucide-react';
import { formatCompact } from '../data/agents';
import { MRX_PER_RX, RX_PER_DIAMOND, RX_TO_DIAMOND_PACKS } from '../data/economyV2';
import { openEconomyGuide } from '../utils/economyGuide';
import { CircleHelp } from 'lucide-react';
import type { ExchangeLedgerEntry, Lang } from '../types/bothq';
import { RxFrameCorners } from './RxProductArtwork';
import artShopVaultImg from '../assets/images/rxhq_art_shop_vault_1797806718651.webp';

interface RxExchangeModalProps {
  lang: Lang;
  mRxCoins: number;
  rxCoins: number;
  gems: number;
  /** Koliko RX je danes še mogoče zaslužiti; null = ni meje (gost). */
  rxLeftToday: number | null;
  totalRxMinted: number;
  history: ExchangeLedgerEntry[];
  onConvertMrxToRx: (rxAmount: number) => void;
  onConvertRxToDiamonds: (rxCost: number, diamonds: number) => void;
  onClose: () => void;
}

export const RxExchangeModal: React.FC<RxExchangeModalProps> = ({
  lang,
  mRxCoins,
  rxCoins,
  gems,
  rxLeftToday,
  totalRxMinted,
  history,
  onConvertMrxToRx,
  onConvertRxToDiamonds,
  onClose,
}) => {
  const sl = lang === 'sl';
  const maxConvertibleRx = Math.min(Math.floor(mRxCoins / MRX_PER_RX), rxLeftToday ?? Infinity);
  const progressTowardNext = Math.min(100, Math.round(((mRxCoins % MRX_PER_RX) / MRX_PER_RX) * 100));
  const mRxNeededForNext = Math.max(0, MRX_PER_RX - Math.floor(mRxCoins % MRX_PER_RX));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label={sl ? 'RX Menjalnica' : 'RX Exchange'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div data-rxsection="exchange" className="rxhq-modal-frame relative w-full sm:max-w-2xl max-h-[92dvh] rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col animate-panel-in">
        <RxFrameCorners sizeClass="w-3 h-3" />
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-[#14100C] shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#D6A85A]/45" />
        </div>
        <div className="rxhq-brass-hairline h-[2px] w-full shrink-0" aria-hidden="true" />

        {/* Panoramic Obsidian & Brass Vault Header */}
        <div className="rx-win-banner relative h-28 sm:h-36 shrink-0 overflow-hidden border-b border-[#D6A85A]/24">
          <img
            src={artShopVaultImg}
            alt={sl ? 'RX Menjalnica trezor' : 'RX Exchange vault'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#110E0B] via-[#110E0B]/65 to-black/30" />
          <button
            type="button"
            onClick={onClose}
            aria-label={sl ? 'Zapri' : 'Close'}
            className="absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] rounded-xl bg-black/70 border border-[#D6A85A]/38 text-stone-200 hover:text-white active:scale-95 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
            <div className="min-w-0 pr-8 sm:pr-0">
              <div className="text-[10px] sm:text-[11px] font-mono tracking-wider text-[#E6BE73] truncate">
                {sl ? 'RAXDEV EKONOMIJA 3.0 · ENOTNA DENARNICA' : 'RAXDEV ECONOMY 3.0 · UNIFIED WALLET'}
              </div>
              <h2 className="text-lg sm:text-2xl font-bold text-[#FAF6EF] tracking-tight truncate">
                {sl ? 'RX Menjalnica · mRX → RX → 💎' : 'RX Exchange · mRX → RX → 💎'}
              </h2>
            </div>
            <div className="hidden sm:block text-right font-mono tabular-nums shrink-0">
              <div className="text-[11px] text-stone-400">{sl ? 'Skupaj skovano' : 'Total minted'}</div>
              <div className="text-sm font-bold text-[#F5B951]">{formatCompact(totalRxMinted, 0)} RX</div>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto">
          {/* 3-Tier Unified Ecosystem Wallet Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rxhq-obsidian-card rounded-xl p-3">
              <div className="text-[11px] text-stone-400 font-medium">
                {sl ? '1. Delovna (RXHQ)' : '1. Working (RXHQ)'}
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-xl font-bold text-[#4ADE80]">{formatCompact(mRxCoins, 1)}</span>
                <span className="text-[11px] font-semibold text-emerald-300/80">mRX</span>
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono tabular-nums mb-1">
                  <span>{sl ? 'Do +1 RX' : 'To +1 RX'}</span>
                  <span>
                    {maxConvertibleRx > 0
                      ? `+${maxConvertibleRx} RX`
                      : `-${formatCompact(mRxNeededForNext, 0)}`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#F5B951] transition-all duration-300"
                    style={{ width: `${maxConvertibleRx > 0 ? 100 : progressTowardNext}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rxhq-obsidian-card rounded-xl p-3 border-[#D6A85A]/42">
              <div className="text-[11px] text-[#E6BE73] font-medium">
                {sl ? '2. Glavna redka (Vse igre)' : '2. Scarce Main (All Apps)'}
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-xl font-bold text-[#F5B951]">{formatCompact(rxCoins, 0)}</span>
                <span className="text-[11px] font-semibold text-[#E6BE73]">RX</span>
              </div>
              <p className="mt-1.5 text-[10.5px] text-stone-400 leading-snug">
                {sl
                  ? 'Edina valuta za najdražje ekskluzivne predmete in pretvorbo v 💎.'
                  : 'Exclusive currency for flagship items & 💎 conversion.'}
              </p>
            </div>

            <div className="rxhq-obsidian-card rounded-xl p-3 border-amber-400/38">
              <div className="text-[11px] text-amber-300 font-medium inline-flex items-center gap-1">
                <Gem className="w-3 h-3" />
                <span>{sl ? '3. RAX Diamanti (Vse igre)' : '3. RAX Diamonds (All Apps)'}</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-xl font-bold text-amber-200">{formatCompact(gems, 0)}</span>
                <span className="text-[11px] font-semibold text-amber-300">💎</span>
              </div>
              <p className="mt-1.5 text-[10.5px] text-stone-400 leading-snug">
                {sl
                  ? 'Za super trajne nadgradnje z dolgoročno koristjo v vseh igrah.'
                  : 'For permanent high-ROI super upgrades across all games.'}
              </p>
            </div>
          </div>

          {/* Stage 1: mRX -> RX */}
          <div className="rxhq-obsidian-card rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FAF6EF]">
                <ArrowRightLeft className="w-4 h-4 text-[#4ADE80]" />
                <span>{sl ? 'Korak 1 · Pretvori mRX v redki RX' : 'Step 1 · Convert mRX to scarce RX'}</span>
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[1, 5, 10].map((amt) => {
                const canAfford = maxConvertibleRx >= amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    disabled={!canAfford}
                    data-rxtarget={amt === 1 ? 'mint' : undefined}
                    onClick={() => onConvertMrxToRx(amt)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold font-mono tabular-nums flex flex-col items-center justify-center transition-all ${
                      canAfford
                        ? 'rxhq-btn-brass cursor-pointer'
                        : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>+{amt} RX</span>
                    <span className="text-[10px] opacity-80">{formatCompact(amt * MRX_PER_RX, 0)} mRX</span>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={maxConvertibleRx < 1}
                onClick={() => onConvertMrxToRx(maxConvertibleRx)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold font-mono tabular-nums flex flex-col items-center justify-center transition-all ${
                  maxConvertibleRx >= 1
                    ? 'rxhq-btn-brass cursor-pointer'
                    : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                }`}
              >
                <span>{sl ? `Vse (+${maxConvertibleRx} RX)` : `Max (+${maxConvertibleRx} RX)`}</span>
                <span className="text-[10px] opacity-80">
                  {formatCompact(maxConvertibleRx * MRX_PER_RX, 0)} mRX
                </span>
              </button>
            </div>
            {rxLeftToday !== null && (
              <p className="text-[11px] text-stone-400">
                {sl
                  ? `Danes lahko zaslužiš še ${rxLeftToday} RX (meja je 15 na dan).`
                  : `You can still earn ${rxLeftToday} RX today (the limit is 15 a day).`}
              </p>
            )}
          </div>

          {/* Stage 2: RX -> 💎 RAX Diamonds (One-way ecosystem RX sink) */}
          <div className="rxhq-obsidian-card rounded-xl p-4 border-amber-400/32 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-100">
                <Gem className="w-4 h-4 text-amber-300" />
                <span>
                  {sl
                    ? 'Korak 2 · Kuj 💎 RAX Diamante iz RX'
                    : 'Step 2 · Forge 💎 RAX Diamonds from RX'}
                </span>
              </div>
              <span className="text-xs font-mono tabular-nums text-amber-300/90">
                {RX_PER_DIAMOND} RX = 1 💎
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {RX_TO_DIAMOND_PACKS.map((pack) => {
                const canAfford = rxCoins >= pack.rxCost;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onConvertRxToDiamonds(pack.rxCost, pack.diamonds)}
                    className={`min-h-[52px] px-3 py-2 rounded-xl text-xs font-bold font-mono tabular-nums flex flex-col items-center justify-center transition-all ${
                      canAfford
                        ? 'rx-k-violet bg-gradient-to-b from-amber-400/24 to-amber-500/12 border border-amber-300/60 text-amber-100 hover:border-amber-200 hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-[0_6px_18px_rgba(245,158,11,0.16)]'
                        : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-sm font-extrabold">+{pack.diamonds} 💎</span>
                    <span className="text-[10.5px] opacity-85">
                      {pack.rxCost} RX · {sl ? pack.bonusLabelSl : pack.bonusLabelEn}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-stone-400 leading-relaxed">
              {sl
                ? '💎 RAX Diamanti so skupni za vse RAXDEV igre in odklepajo nadpovprečne trajne nadgradnje. Pretvorba RX → 💎 je enosmerna in varuje redkost RX kovancev.'
                : '💎 RAX Diamonds sync across all RAXDEV games for permanent super upgrades. RX → 💎 is one-way to protect long-term RX scarcity.'}
            </p>
          </div>

          {/* Ecosystem Tier Architecture Summary */}
          <div className="rounded-xl p-4 bg-[#18140E] border border-[#D6A85A]/28 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F6D998]">
                <Crown className="w-4 h-4 text-[#E6BE73]" />
                <span>
                  {sl ? 'Enotni RAXDEV Ekosistem 3.0' : 'Unified RAXDEV Ecosystem 3.0'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-stone-400">
                {sl ? 'mRX · RX · 💎' : 'mRX · RX · 💎'}
              </span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {sl
                ? 'Najekskluzivnejši in najdražji predmeti v RAXDEV trgovinah so rezervirani izključno za RX kovance, trajne nadgradnje z dolgoročno koristjo pa za 💎 RAX Diamante. Vse pretvorbe se takoj sinhronizirajo z tvojim RAXDEV računom.'
                : 'Flagship exclusive items across RAXDEV shops are reserved strictly for scarce RX coins, while permanent high-ROI power upgrades use 💎 RAX Diamonds. Every conversion syncs immediately to your RAXDEV account.'}
            </p>
            <div className="flex items-center gap-2 text-[11px] text-emerald-300/85 pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {sl
                  ? 'Protinflacijska Ekonomija 3.0 povezuje RXHQ, RX Portal in vse RAXDEV igre.'
                  : 'Anti-inflation Economy 3.0 unifies RXHQ, RX Portal, and all RAXDEV games.'}
              </span>
            </div>
          </div>

          {/* Recent Exchange Ledger */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-300">
              <span className="inline-flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-[#E6BE73]" />
                {sl ? 'Zadnje pretvorbe v menjalnici' : 'Recent Exchange Conversions'}
              </span>
              <span className="text-[11px] font-mono text-stone-500">
                {history.length} {sl ? 'zapisov' : 'entries'}
              </span>
            </div>
            {history.length === 0 ? (
              <div className="rounded-xl p-3 bg-white/[0.03] border border-white/8 text-xs text-stone-400 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  {sl
                    ? 'Zberi prvih 1.000 mRX za svoj prvi 1 RX, nato pa kovance zamenjaj za 💎 ali ekskluzivne predmete.'
                    : 'Earn your first 1,000 mRX to mint 1 RX, then forge 💎 or unlock exclusive RX items.'}
                </span>
              </div>
            ) : (
              <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-[#120F0C] overflow-hidden">
                {history.slice(0, 6).map((entry) => {
                  const isDiamondForge = entry.kind === 'rx_to_diamond';
                  return (
                    <div
                      key={entry.id}
                      className="px-3.5 py-2 flex items-center justify-between text-xs font-mono tabular-nums"
                    >
                      <span className="text-stone-400">
                        {isDiamondForge
                          ? `-${formatCompact(entry.rxSpent ?? 0, 0)} RX`
                          : `-${formatCompact(entry.mRxSpent, 0)} mRX`}
                      </span>
                      <span className={isDiamondForge ? 'font-bold text-amber-300' : 'font-bold text-[#F5B951]'}>
                        {isDiamondForge
                          ? `+${entry.diamondsMinted ?? 0} 💎`
                          : `+${entry.rxMinted} RX`}
                      </span>
                      <span className="text-[11px] text-stone-500">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
