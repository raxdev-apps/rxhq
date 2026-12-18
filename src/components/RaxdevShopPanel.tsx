import React, { useState } from 'react';
import {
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

export interface SaveSlotSummary {
  slotIndex: number; // 1..3
  savedAt: string | null;
  coins: number;
  unlockedCount: number;
  hqLevel: number;
}

interface RaxdevShopPanelProps {
  lang: Lang;
  coins: number;
  diamonds: number;
  bridgeState: RaxdevBridgeState;
  canClaimStreak: boolean;
  compact?: boolean;
  saveSlots?: SaveSlotSummary[];
  onClaimDailyStreak: () => void;
  onBuyOrEquipItem: (item: ShopItem) => void;
  onSaveToSlot?: (slotIndex: number) => void;
  onLoadFromSlot?: (slotIndex: number) => void;
}

const CATEGORY_TABS: Array<{
  id: ShopCategory;
  labelSl: string;
  labelEn: string;
  icon: React.ReactNode;
}> = [
  { id: 'themes', labelSl: 'Teme', labelEn: 'Themes', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'skins', labelSl: 'Skini', labelEn: 'Skins', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'badges', labelSl: 'Značke', labelEn: 'Badges', icon: <Award className="w-3.5 h-3.5" /> },
  {
    id: 'practical',
    labelSl: 'Praktično',
    labelEn: 'Utility',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  { id: 'boosters', labelSl: 'Boosterji', labelEn: 'Boosters', icon: <Zap className="w-3.5 h-3.5" /> },
];

export const RaxdevShopPanel: React.FC<RaxdevShopPanelProps> = ({
  lang,
  coins,
  diamonds,
  bridgeState,
  canClaimStreak,
  compact = false,
  saveSlots,
  onClaimDailyStreak,
  onBuyOrEquipItem,
  onSaveToSlot,
  onLoadFromSlot,
}) => {
  const [category, setCategory] = useState<ShopCategory>('themes');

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
      {/* 7-Day Daily Streak Strip (Build Plan Page 6 — concluding in +15 RAX Diamonds!) */}
      <section className="rounded-xl bg-[#111722] border border-amber-400/30 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[#FAF9F5]">
                {lang === 'sl'
                  ? `7-dnevni niz (Streak: ${bridgeState.streakDays} dni)`
                  : `7-Day Daily Streak (${bridgeState.streakDays}d)`}
              </h3>
              <p className="text-[11px] text-neutral-400">
                {lang === 'sl'
                  ? '7. dan prinese zaključni bonus +15 💎 RAX Diamantov!'
                  : 'Day 7 awards the grand +15 💎 RAX Diamonds bonus!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClaimDailyStreak}
            disabled={!canClaimStreak}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              canClaimStreak
                ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                : 'bg-white/6 text-neutral-500 cursor-not-allowed'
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

        <div className="grid grid-cols-7 gap-1.5">
          {SEVEN_DAY_STREAK_REWARDS.map((r) => {
            const isPast = r.day < bridgeState.streakCycleDay;
            const isCurrent = r.day === bridgeState.streakCycleDay;
            const isDay7 = r.day === 7;
            return (
              <div
                key={r.day}
                className={`rounded-lg border px-1 py-2 text-center transition-colors ${
                  isCurrent && canClaimStreak
                    ? 'bg-amber-400/18 border-amber-400 text-amber-200'
                    : isPast
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                      : isDay7
                        ? 'bg-violet-500/12 border-violet-400/35 text-violet-200'
                        : 'bg-white/[0.03] border-white/8 text-neutral-400'
                }`}
              >
                <div className="font-mono text-[10px] font-bold">
                  {lang === 'sl' ? `D${r.day}` : `D${r.day}`}
                </div>
                <div className="mt-0.5 font-mono text-[9px] leading-tight">
                  {isPast ? (
                    '✓'
                  ) : r.diamonds > 0 ? (
                    <span className={isDay7 ? 'text-amber-300 font-bold' : ''}>
                      +{r.diamonds}💎
                    </span>
                  ) : (
                    `${formatCompact(r.rx, 0)}`
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active 2x Shop Booster Notice */}
      {boosterSecLeft > 0 && (
        <div className="rounded-xl bg-amber-500/12 border border-amber-400/40 px-3.5 py-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-amber-200 inline-flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            {lang === 'sl' ? 'Aktiven Trgovinski ×2 RX Booster' : 'Active Shop ×2 RX Booster'}
          </span>
          <span className="font-mono font-bold text-amber-300">
            {formatDuration(boosterSecLeft)}
          </span>
        </div>
      )}

      {/* Shop Category Selector */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                  : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{lang === 'sl' ? tab.labelSl : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Shop Items Grid */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {filteredItems.map((item) => {
          const owned = isOwned(item);
          const equipped = isEquipped(item);
          const canEquip = Boolean(item.themeId || item.skinId || item.badgeId);
          const affordable =
            item.currency === 'rx' ? coins >= item.price : diamonds >= item.price;

          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                equipped
                  ? 'bg-emerald-500/12 border-emerald-400/55'
                  : 'bg-[#12161F] border-white/10'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className="w-7 h-7 rounded-lg border border-white/20 shrink-0 mt-0.5"
                  style={{ backgroundColor: item.previewColor }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#FAF9F5] leading-snug">
                    {getShopItemName(item, lang)}
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5 leading-relaxed">
                    {getShopItemDesc(item, lang)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                <span className="font-mono text-[11px] font-bold text-neutral-300">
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
                      onClick={() => onBuyOrEquipItem(item)}
                      className={`min-h-[34px] px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        equipped
                          ? 'bg-emerald-500 text-black'
                          : 'bg-white/10 hover:bg-white/18 text-white'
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
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      {lang === 'sl' ? 'Odklenjeno' : 'Unlocked'}
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => onBuyOrEquipItem(item)}
                    disabled={!affordable}
                    className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold transition-colors ${
                      affordable
                        ? item.currency === 'diamonds'
                          ? 'bg-violet-500 hover:bg-violet-400 text-white cursor-pointer'
                          : 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                        : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                    }`}
                  >
                    {lang === 'sl' ? 'Kupi' : 'Buy'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Multi-Save Slots Manager (visible in Practical tab when slots callbacks are wired) */}
      {category === 'practical' && saveSlots && onSaveToSlot && onLoadFromSlot && (
        <section className="rounded-xl bg-[#111621] border border-white/10 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[#FAF9F5] inline-flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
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
                  className="rounded-lg bg-white/[0.03] border border-white/8 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      Slot #{slot.slotIndex}
                      {!unlocked && (
                        <span className="ml-1.5 text-[10px] font-mono text-amber-300">
                          ({lang === 'sl' ? 'Zaklenjeno' : 'Locked'})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400 font-mono">
                      {slot.savedAt
                        ? `${formatCompact(slot.coins, 1)} RX · ${slot.unlockedCount}/6 · HQ Lv.${slot.hqLevel}`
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
                        className="min-h-[32px] px-2.5 rounded-lg bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3 h-3" />
                        <span>{lang === 'sl' ? 'Shrani' : 'Save'}</span>
                      </button>
                      {slot.savedAt && (
                        <button
                          type="button"
                          onClick={() => onLoadFromSlot(slot.slotIndex)}
                          className="min-h-[32px] px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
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
