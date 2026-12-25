import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Award,
  Check,
  Flame,
  Gift,
  HardDrive,
  Layers,
  Palette,
  Save,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import artShopVaultImg from '../assets/images/rxhq_art_shop_vault_1797806718651.webp';
import { formatCompact, formatDuration } from '../data/agents';
import {
  RAXDEV_SHOP_ITEMS,
  SEVEN_DAY_STREAK_REWARDS,
  getMaxSaveSlots,
  getShopItemDesc,
  getShopItemName,
  type ShopCategory,
  type ShopItem,
} from '../data/evolutionAndShop';
import type { RaxdevBridgeState } from '../services/raxdevBridge';
import type { Lang } from '../types/bothq';
import { RxFrameCorners, RxShopItemArtwork } from './RxProductArtwork';

export interface SaveSlotSummary {
  slotIndex: number; // 1..3
  savedAt: string | null;
  coins: number;
  unlockedCount: number;
  hqLevel: number;
}

interface RaxdevShopPanelProps {
  lang: Lang;
  coins: number; // working mRX
  rxCoins?: number; // scarce ecosystem RXcoin
  diamonds: number;
  bridgeState: RaxdevBridgeState;
  canClaimStreak: boolean;
  compact?: boolean;
  saveSlots?: SaveSlotSummary[];
  onClaimDailyStreak: () => void;
  onBuyOrEquipItem: (item: ShopItem) => void;
  onOpenExchange?: () => void;
  onSaveToSlot?: (slotIndex: number) => void;
  onLoadFromSlot?: (slotIndex: number) => void;
}

const CATEGORY_TABS: Array<{
  id: ShopCategory;
  labelSl: string;
  labelEn: string;
  icon: React.ReactNode;
}> = [
  { id: 'themes', labelSl: 'Okvirji', labelEn: 'Frames', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'skins', labelSl: 'Skini', labelEn: 'Skins', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'badges', labelSl: 'Značke', labelEn: 'Badges', icon: <Award className="w-3.5 h-3.5" /> },
  {
    id: 'practical',
    labelSl: 'Okraski za vas',
    labelEn: 'Village decor',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  { id: 'boosters', labelSl: 'Boosterji', labelEn: 'Boosters', icon: <Zap className="w-3.5 h-3.5" /> },
];

export const RaxdevShopPanel: React.FC<RaxdevShopPanelProps> = ({
  lang,
  coins,
  rxCoins,
  diamonds,
  bridgeState,
  canClaimStreak,
  compact = false,
  saveSlots,
  onClaimDailyStreak,
  onBuyOrEquipItem,
  onOpenExchange,
  onSaveToSlot,
  onLoadFromSlot,
}) => {
  const effectiveRx = rxCoins ?? bridgeState.rxCoins ?? 0;
  const [category, setCategory] = useState<ShopCategory>('themes');
  const [shimmerId, setShimmerId] = useState<string | null>(null);

  const boosterSecLeft = bridgeState.shopBoosterExpiresAt
    ? Math.max(0, Math.floor((bridgeState.shopBoosterExpiresAt - Date.now()) / 1000))
    : 0;
  const maxSlots = getMaxSaveSlots(bridgeState.ownedShopItems);
  const filteredItems = RAXDEV_SHOP_ITEMS.filter((item) => item.category === category);

  const isEquipped = (item: ShopItem): boolean => {
    if (item.themeId) return bridgeState.activePortalTheme === item.themeId;
    if (item.skinId) return bridgeState.equippedRxdev1Skin === item.skinId;
    if (item.badgeId) return bridgeState.equippedBadge === item.badgeId;
    return false;
  };

  const isOwned = (item: ShopItem): boolean => {
    if (item.consumable) return false;
    return item.price === 0 || bridgeState.ownedShopItems.includes(item.id);
  };

  return (
    <div className="space-y-4">
      {/* Illustrated 7-Day Daily Streak Hero Vitrine */}
      <section className="rxhq-obsidian-card relative rounded-2xl border-[#D6A85A]/42 overflow-hidden">
        <RxFrameCorners sizeClass="w-2.5 h-2.5" />
        <img
          src={artShopVaultImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-82 select-none pointer-events-none"
          draggable={false}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.88 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.92 + var(--rx-veil, 0))) 56%, rgb(var(--rx-base, 17 14 11) / calc(0.98 + var(--rx-veil, 0))) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/18 border border-[#D6A85A]/50 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.22)]">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6BE73]">
                  {lang === 'sl' ? 'VIP ZVESTOBNI TREZOR' : 'VIP LOYALTY VAULT'}
                </div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                  {lang === 'sl'
                    ? `7-dnevni niz (Streak: ${bridgeState.streakDays} dni)`
                    : `7-Day Daily Streak (${bridgeState.streakDays}d)`}
                </h3>
                <p className="text-[11px] text-stone-300">
                  {lang === 'sl'
                    ? '7 dni zapored prinese skupaj 300.000 mRX.'
                    : '7 days in a row bring 300,000 mRX in total.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClaimDailyStreak}
              disabled={!canClaimStreak}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition-all ${
                canClaimStreak
                  ? 'rxhq-btn-brass cursor-pointer'
                  : 'bg-black/55 border border-white/10 text-stone-400 cursor-not-allowed'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>
                {canClaimStreak
                  ? lang === 'sl'
                    ? `Prevzemi Dan ${bridgeState.streakCycleDay}`
                    : `Claim Day ${bridgeState.streakCycleDay}`
                  : lang === 'sl'
                    ? 'Danes prevzeto ✓'
                    : 'Claimed today ✓'}
              </span>
            </button>
          </div>

          <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:grid sm:grid-cols-7 sm:overflow-visible sm:pb-0">
            {SEVEN_DAY_STREAK_REWARDS.map((r) => {
              const isPast = r.day < bridgeState.streakCycleDay;
              const isCurrent = r.day === bridgeState.streakCycleDay;
              const isDay7 = r.day === 7;
              return (
                <div
                  key={r.day}
                  className={`min-w-[66px] sm:min-w-0 shrink-0 rounded-xl border px-1.5 py-2 text-center transition-all ${
                    isCurrent && canClaimStreak
                      ? 'bg-amber-400/22 border-amber-400 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                      : isPast
                        ? 'bg-emerald-500/14 border-emerald-400/40 text-emerald-300'
                        : isDay7
                          ? 'bg-violet-500/16 border-violet-400/45 text-violet-200'
                          : 'bg-black/50 border-white/10 text-stone-400'
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold">D{r.day}</div>
                  <div className="mt-0.5 font-mono text-[10px] leading-tight whitespace-nowrap">
                    {isPast ? (
                      '✓'
                    ) : r.diamonds > 0 ? (
                      <span className={isDay7 ? 'text-amber-300 font-bold' : ''}>
                        +{r.diamonds}💎
                      </span>
                    ) : r.rx > 0 ? (
                      <span className="text-amber-200 font-bold">+{r.rx} RX</span>
                    ) : (
                      r.mRx.toLocaleString(lang === 'sl' ? 'sl-SI' : 'en-US')
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active 2x Shop Booster Notice */}
      {boosterSecLeft > 0 && (
        <div className="rxhq-obsidian-card rounded-xl border-amber-400/50 px-4 py-2.5 flex items-center justify-between text-xs shadow-[0_0_18px_rgba(251,191,36,0.14)]">
          <span className="font-bold text-amber-200 inline-flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-300" />
            {lang === 'sl' ? 'Aktiven pospešek materiala' : 'Active Shop ×2 RX Booster'}
          </span>
          <span className="font-mono font-bold text-amber-300">
            {formatDuration(boosterSecLeft)}
          </span>
        </div>
      )}

      {/* Shop Category Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              aria-pressed={active}
              className={`rx-seg min-h-[42px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                active
                  ? 'bg-[#252018] border-[#E6BE73]/65 text-[#FAF6EF] shadow-[0_0_16px_rgba(214,168,90,0.18)]'
                  : 'bg-[#16130F] border-white/10 text-stone-400 hover:text-white hover:border-[#D6A85A]/30'
              }`}
            >
              <span className={active ? 'text-emerald-400' : 'text-stone-500'}>{tab.icon}</span>
              <span>{lang === 'sl' ? tab.labelSl : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Scarce RX Ecosystem Wallet Strip + Exchange CTA */}
      <div className="rxhq-obsidian-card rounded-xl border-[#D6A85A]/32 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-xs">
          <div>
            <span className="text-stone-400 mr-1.5">
              {lang === 'sl' ? 'Tvoji RX kovanci:' : 'Your RX Coins:'}
            </span>
            <span className="text-amber-300 font-bold">{formatCompact(effectiveRx, 1)} RX</span>
          </div>
          <span className="text-stone-600" aria-hidden="true">·</span>
          <div>
            <span className="text-stone-400 mr-1.5">mRX:</span>
            <span className="text-emerald-400 font-semibold">{formatCompact(coins, 0)} mRX</span>
          </div>
          <span className="text-stone-600" aria-hidden="true">·</span>
          <span className="text-violet-300 font-bold">{Math.floor(diamonds)} 💎</span>
        </div>
        {onOpenExchange && (
          <button
            type="button"
            onClick={onOpenExchange}
            className="min-h-[34px] px-3 rounded-lg rxhq-btn-brass text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'RX Menjalnica (1.000 mRX = 1 RX)' : 'RX Exchange (1,000 mRX = 1 RX)'}</span>
          </button>
        )}
      </div>

      {/* Illustrated Shop Items Vitrine Grid */}
      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {filteredItems.map((item) => {
          const owned = isOwned(item);
          const equipped = isEquipped(item);
          const canEquip = Boolean(item.themeId || item.skinId || item.badgeId);
          const affordable =
            item.currency === 'rx' ? effectiveRx >= item.price : diamonds >= item.price;

          return (
            <article
              key={item.id}
              className={`rxhq-obsidian-card rounded-2xl overflow-hidden flex flex-col justify-between ${
                shimmerId === item.id ? 'rxhq-shimmer-once' : ''
              } ${
                equipped
                  ? 'border-emerald-400/70 shadow-[0_0_24px_rgba(52,211,153,0.18)]'
                  : ''
              }`}
            >
              <div>
                {/* Luminous Studio Preview Stage Header */}
                <div
                  className="relative h-20 w-full px-3.5 sm:px-4 flex items-center justify-between overflow-hidden border-b border-white/8"
                  style={{
                    background: `radial-gradient(circle at 82% 50%, ${item.previewColor}42 0%, rgb(var(--rx-base, 17 14 11) / calc(0.92 + var(--rx-veil, 0))) 65%), linear-gradient(120deg, rgb(var(--rx-base, 17 14 11) / calc(0.96 + var(--rx-veil, 0))) 0%, ${item.previewColor}22 100%)`,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0 z-10">
                    <div
                      className="w-12 h-12 rounded-xl border border-[#D6A85A]/35 flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.5)]"
                      style={{
                        background: `radial-gradient(circle at 50% 45%, ${item.previewColor}33 0%, rgb(var(--rx-base, 17 14 11) / calc(0.95 + var(--rx-veil, 0))) 78%)`,
                      }}
                    >
                      <RxShopItemArtwork
                        category={item.category}
                        accentColor={item.previewColor}
                        className="w-10 h-10"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#E6BE73]">
                        {(() => {
                          const c = CATEGORY_TABS.find((x) => x.id === item.category);
                          return c ? (lang === 'sl' ? c.labelSl : c.labelEn) : item.category;
                        })()}
                      </div>
                      <h4 className="font-display text-sm font-bold text-[#FAF6EF] truncate">
                        {getShopItemName(item, lang)}
                      </h4>
                    </div>
                  </div>

                  {equipped && (
                    <span className="z-10 px-2 py-0.5 rounded bg-emerald-400 text-black font-mono text-[10px] font-bold uppercase shrink-0">
                      {lang === 'sl' ? 'Aktivno' : 'Active'}
                    </span>
                  )}
                </div>

                <p className="px-4 py-3 text-xs text-stone-300 leading-relaxed">
                  {getShopItemDesc(item, lang)}
                </p>
              </div>

              <div className="px-4 py-3 border-t border-white/8 bg-black/25 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#FAF6EF]">
                  {owned
                    ? lang === 'sl'
                      ? 'V lasti'
                      : 'Owned'
                    : item.currency === 'rx'
                      ? `${formatCompact(item.price, 0)} RX`
                      : `${item.price} 💎`}
                </span>

                {owned ? (
                  canEquip ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShimmerId(item.id);
                        onBuyOrEquipItem(item);
                      }}
                      className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all ${
                        equipped
                          ? 'rxhq-btn-emerald'
                          : 'bg-[#252018] hover:bg-[#322B20] border border-[#D6A85A]/38 text-[#FAF6EF]'
                      }`}
                    >
                      {equipped && <Check className="w-3.5 h-3.5" />}
                      <span>
                        {equipped
                          ? lang === 'sl'
                            ? 'Aktivno'
                            : 'Active'
                          : lang === 'sl'
                            ? 'Uporabi'
                            : 'Equip'}
                      </span>
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      {lang === 'sl' ? 'Odklenjeno' : 'Unlocked'}
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShimmerId(item.id);
                      onBuyOrEquipItem(item);
                    }}
                    disabled={!affordable}
                    className={`min-h-[42px] px-4 rounded-xl text-xs font-bold active:scale-95 transition-all ${
                      affordable
                        ? item.currency === 'diamonds'
                          ? 'rx-k-violet bg-gradient-to-b from-violet-400 to-violet-600 hover:brightness-110 text-white shadow-[0_6px_18px_rgba(139,92,246,0.35)] cursor-pointer'
                          : 'rxhq-btn-brass cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {lang === 'sl' ? 'Kupi' : 'Buy'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Multi-Save Slots Manager */}
      {category === 'practical' && saveSlots && onSaveToSlot && onLoadFromSlot && (
        <section className="rxhq-obsidian-card rounded-xl p-4 space-y-2.5 border-[#D6A85A]/30">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-xs sm:text-sm font-bold text-[#FAF6EF] inline-flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-emerald-400" />
              <span>
                {lang === 'sl'
                  ? `Shranjevalni sloti (${maxSlots}/3 odklenjeni)`
                  : `Save Slots (${maxSlots}/3 unlocked)`}
              </span>
            </h4>
          </div>
          <div className="space-y-2">
            {saveSlots.map((slot) => {
              const unlocked = slot.slotIndex <= maxSlots;
              return (
                <div
                  key={slot.slotIndex}
                  className="rounded-xl bg-black/35 border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#FAF6EF]">
                      Slot #{slot.slotIndex}
                      {!unlocked && (
                        <span className="ml-1.5 text-[10px] font-mono text-amber-300">
                          ({lang === 'sl' ? 'Zaklenjeno' : 'Locked'})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono">
                      {slot.savedAt
                        ? `${formatCompact(slot.coins, 1)} mRX · ${slot.unlockedCount}/6 · HQ Lv.${slot.hqLevel}`
                        : lang === 'sl'
                          ? 'Prazen slot'
                          : 'Empty slot'}
                    </div>
                  </div>
                  {unlocked && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSaveToSlot(slot.slotIndex)}
                        className="min-h-[34px] px-3 rounded-lg bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{lang === 'sl' ? 'Shrani' : 'Save'}</span>
                      </button>
                      {slot.savedAt && (
                        <button
                          type="button"
                          onClick={() => onLoadFromSlot(slot.slotIndex)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#252018] hover:bg-[#312A20] border border-[#D6A85A]/30 text-xs font-semibold text-[#FAF6EF] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{lang === 'sl' ? 'Naloži' : 'Load'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
