import React from 'react';
import {
  Building2,
  ClipboardCheck,
  Factory,
  ScrollText,
  ShoppingBag,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { formatDuration, TURBO_ENERGY_COST } from '../data/agents';
import type { PortalThemeId } from '../data/evolutionAndShop';
import type { TranslationPack } from '../i18n/translations';
import type { DrawerTab, Lang } from '../types/bothq';

interface BottomCommandDockProps {
  t: TranslationPack;
  lang: Lang;
  activeTab: DrawerTab;
  activeTheme?: PortalThemeId;
  pendingApprovalsCount: number;
  readyOrdersCount: number;
  claimableQuestsCount: number;
  hasOfflineVault: boolean;
  canClaimStreak: boolean;
  canExpandHighlight: boolean;
  overdriveSecondsLeft: number;
  energy: number;
  onSelectTab: (tab: Exclude<DrawerTab, null>) => void;
  onTriggerOverdrive: () => void;
}

const DOCK_THEME_BORDER: Record<PortalThemeId, string> = {
  obsidian: 'rgba(214, 168, 90, 0.36)',
  oled_black: 'rgba(232, 193, 120, 0.32)',
  emerald_matrix: 'rgba(52, 211, 153, 0.48)',
  cyber_cobalt: 'rgba(56, 189, 248, 0.48)',
};

export const BottomCommandDock: React.FC<BottomCommandDockProps> = ({
  t,
  lang,
  activeTab,
  activeTheme = 'obsidian',
  pendingApprovalsCount,
  readyOrdersCount,
  claimableQuestsCount,
  hasOfflineVault,
  canClaimStreak,
  canExpandHighlight,
  overdriveSecondsLeft,
  energy,
  onSelectTab,
  onTriggerOverdrive,
}) => {
  const isOverdriveActive = overdriveSecondsLeft > 0;
  const canAffordTurbo = energy >= TURBO_ENERGY_COST;

  const tabs: Array<{
    id: Exclude<DrawerTab, null>;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'amber' | 'emerald';
    highlight?: boolean;
  }> = [
    {
      id: 'office',
      label: t.tabs.office,
      icon: <Building2 className="w-[17px] h-[17px]" />,
      highlight: hasOfflineVault,
    },
    {
      id: 'market',
      label: lang === 'sl' ? 'Proizvodnja' : 'Factory',
      icon: <Factory className="w-[17px] h-[17px]" />,
      badge: readyOrdersCount > 0 ? readyOrdersCount : undefined,
      badgeTone: 'emerald',
    },
    {
      id: 'expansion',
      label: lang === 'sl' ? 'Širitev' : 'Expand',
      icon: <TrendingUp className="w-[17px] h-[17px]" />,
      highlight: canExpandHighlight,
    },
    {
      id: 'quests',
      label: lang === 'sl' ? 'Misije' : 'Quests',
      icon: <Target className="w-[17px] h-[17px]" />,
      badge: claimableQuestsCount > 0 ? claimableQuestsCount : undefined,
      badgeTone: 'emerald',
    },
    {
      id: 'approvals',
      label: t.tabs.approvals,
      icon: <ClipboardCheck className="w-[17px] h-[17px]" />,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      badgeTone: 'amber',
    },
    {
      id: 'shop',
      label: lang === 'sl' ? 'Trgovina' : 'Shop',
      icon: <ShoppingBag className="w-[17px] h-[17px]" />,
      highlight: canClaimStreak,
    },
    {
      id: 'league',
      label: t.tabs.league,
      icon: <Trophy className="w-[17px] h-[17px]" />,
    },
    {
      id: 'logs',
      label: t.tabs.logs,
      icon: <ScrollText className="w-[17px] h-[17px]" />,
    },
  ];

  return (
    <nav
      className="fixed bottom-0 inset-x-0 sm:bottom-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-30 w-full sm:w-auto sm:max-w-[96vw]"
      aria-label="RXHQ Command Dock"
    >
      <div
        className="rxhq-dock-surface relative sm:rounded-2xl border-t sm:border overflow-hidden pb-[max(4px,env(safe-area-inset-bottom))] sm:pb-0"
        style={{ borderColor: DOCK_THEME_BORDER[activeTheme] }}
      >
        {/* Top subtle brass-to-emerald specular hairline */}
        <div className="rxhq-brass-hairline h-[1.5px] w-full opacity-80" aria-hidden="true" />

        <div className="px-2 sm:px-3 py-1.5 flex items-center justify-between sm:justify-center gap-1.5">
          {/* Smooth swipeable command strip on phones with edge cue */}
          <div className="relative flex-1 sm:flex-initial min-w-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pr-2 sm:pr-0">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    data-rxtab={tab.id}
                    aria-pressed={isActive}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    className={`relative min-h-[48px] sm:min-h-[44px] min-w-[58px] sm:min-w-0 px-2 sm:px-3 rounded-xl inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[10px] sm:text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#2A2218] text-[#FAF6EF] border border-[#E6BE73]/55 shadow-[0_0_18px_rgba(214,168,90,0.2)]'
                        : tab.highlight
                          ? 'text-amber-200 hover:text-[#FAF6EF] hover:bg-white/[0.06] border border-[#D6A85A]/22 sm:border-transparent'
                          : 'text-stone-400 hover:text-[#FAF6EF] hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <span
                      data-rxicon
                      className={
                        isActive
                          ? 'text-emerald-400'
                          : tab.highlight
                            ? 'text-amber-300'
                            : 'text-stone-400'
                      }
                    >
                      {tab.icon}
                    </span>
                    <span className="leading-none">{tab.label}</span>

                    {tab.badge !== undefined && (
                      <span
                        className={`sm:static absolute top-1 right-1 font-mono tabular-nums text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full sm:rounded leading-none shadow-sm ${
                          tab.badgeTone === 'emerald'
                            ? 'bg-emerald-400 text-black'
                            : 'bg-amber-400 text-black'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#E6BE73] via-emerald-400 to-[#E6BE73]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            {/* Right fade hint on mobile indicating horizontal swipe */}
            <div
              aria-hidden="true"
              className="sm:hidden pointer-events-none absolute top-0 bottom-0 right-0 w-5 bg-gradient-to-l from-[#120F0B] to-transparent"
            />
          </div>

          <span
            className="hidden sm:block h-7 w-px bg-[#D6A85A]/22 mx-0.5 shrink-0"
            aria-hidden="true"
          />

          {/* Primary Overdrive Action (Compact thumb button on phones, full label on desktop) */}
          <button
            type="button"
            onClick={onTriggerOverdrive}
            disabled={!isOverdriveActive && !canAffordTurbo}
            title={isOverdriveActive ? t.overdrive.active : t.overdrive.readyHint}
            className={`min-h-[48px] sm:min-h-[44px] px-2.5 sm:px-4 rounded-xl inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[10px] sm:text-xs font-bold shrink-0 whitespace-nowrap active:scale-95 ${
              isOverdriveActive
                ? 'rxhq-btn-brass cursor-pointer'
                : canAffordTurbo
                  ? 'rxhq-btn-emerald cursor-pointer'
                  : 'bg-white/6 border border-white/10 text-stone-500 cursor-not-allowed'
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span className="font-mono tabular-nums leading-none">
              <span className="sm:hidden">
                {isOverdriveActive ? formatDuration(overdriveSecondsLeft) : `${TURBO_ENERGY_COST}⚡`}
              </span>
              <span className="hidden sm:inline">
                {isOverdriveActive
                  ? formatDuration(overdriveSecondsLeft)
                  : `${t.overdrive.cta} · ${TURBO_ENERGY_COST}⚡`}
              </span>
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
