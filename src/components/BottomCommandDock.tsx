import React from 'react';
import {
  Building2,
  CheckSquare,
  Factory,
  Flame,
  Rocket,
  ScrollText,
  ShoppingBag,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { formatDuration, TURBO_ENERGY_COST } from '../data/agents';
import type { TranslationPack } from '../i18n/translations';
import type { DrawerTab, Lang } from '../types/bothq';

interface BottomCommandDockProps {
  t: TranslationPack;
  lang: Lang;
  activeTab: DrawerTab;
  pendingApprovalsCount: number;
  readyOrdersCount?: number;
  claimableQuestsCount?: number;
  hasOfflineVault: boolean;
  canClaimStreak: boolean;
  canExpandHighlight?: boolean;
  overdriveSecondsLeft: number;
  energy: number;
  onSelectTab: (tab: Exclude<DrawerTab, null>) => void;
  onTriggerOverdrive: () => void;
}

export const BottomCommandDock: React.FC<BottomCommandDockProps> = ({
  t,
  lang,
  activeTab,
  pendingApprovalsCount,
  readyOrdersCount = 0,
  claimableQuestsCount = 0,
  hasOfflineVault,
  canClaimStreak,
  canExpandHighlight = false,
  overdriveSecondsLeft,
  energy,
  onSelectTab,
  onTriggerOverdrive,
}) => {
  const isOverdrive = overdriveSecondsLeft > 0;
  const hasEnergyForTurbo = energy >= TURBO_ENERGY_COST;

  const navItems: Array<{
    id: Exclude<DrawerTab, null>;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    highlight?: boolean;
  }> = [
    {
      id: 'office',
      label: t.tabs.office,
      icon: <Building2 className="w-4 h-4" />,
      highlight: hasOfflineVault,
    },
    {
      id: 'market',
      label: lang === 'sl' ? 'Proizvodnja' : 'Market',
      icon: <Factory className="w-4 h-4" />,
      badge: readyOrdersCount,
      highlight: readyOrdersCount > 0,
    },
    {
      id: 'expansion',
      label: lang === 'sl' ? 'Širitev' : 'Expand',
      icon: <Rocket className="w-4 h-4" />,
      highlight: canExpandHighlight,
    },
    {
      id: 'quests',
      label: lang === 'sl' ? 'Misije' : 'Quests',
      icon: <Target className="w-4 h-4" />,
      badge: claimableQuestsCount,
      highlight: claimableQuestsCount > 0,
    },
    {
      id: 'approvals',
      label: t.tabs.approvals,
      icon: <CheckSquare className="w-4 h-4" />,
      badge: pendingApprovalsCount,
    },
    {
      id: 'shop',
      label: lang === 'sl' ? 'Trgovina' : 'Shop',
      icon: <ShoppingBag className="w-4 h-4" />,
      highlight: canClaimStreak,
    },
    {
      id: 'logs',
      label: t.tabs.logs,
      icon: <ScrollText className="w-4 h-4" />,
    },
    {
      id: 'league',
      label: t.tabs.league,
      icon: <Trophy className="w-4 h-4" />,
    },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 h-[62px] px-2 sm:px-4 bg-[#0E0C0A]/96 backdrop-blur-md border-t border-amber-100/12 flex items-center justify-between gap-2 max-w-full"
      aria-label="Command Dock"
    >
      <div className="flex items-center gap-0.5 sm:gap-1 flex-1 min-w-0 max-w-4xl overflow-x-auto no-scrollbar">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex-1 min-w-[54px] min-h-[44px] px-1.5 sm:px-2.5 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[10px] sm:text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-amber-200/12 text-[#FAF6EF] border border-amber-200/20'
                  : 'text-stone-400 hover:text-[#FAF6EF] hover:bg-white/6 border border-transparent'
              }`}
            >
              {isActive && (
                <span
                  className="pointer-events-none absolute top-0 left-3 right-3 h-[2px] rounded-full bg-[#22C55E]"
                  aria-hidden="true"
                />
              )}
              <span
                className={
                  isActive
                    ? 'text-[#4ADE80]'
                    : item.highlight
                      ? 'text-amber-300'
                      : ''
                }
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#22C55E] text-black leading-none">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Primary Energy-Powered 2x Turbo Action Button */}
      <button
        type="button"
        onClick={onTriggerOverdrive}
        className={`min-h-[44px] px-3 sm:px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isOverdrive
            ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
            : hasEnergyForTurbo
              ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black shadow-[0_6px_18px_rgba(34,197,94,0.24)]'
              : 'bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25'
        }`}
        title={t.overdrive.readyHint}
      >
        {isOverdrive ? (
          <Flame className="w-4 h-4 shrink-0 text-amber-300" />
        ) : (
          <Zap className={`w-4 h-4 shrink-0 ${hasEnergyForTurbo ? 'text-black' : 'text-sky-300'}`} />
        )}
        <span className="font-mono tabular-nums">
          {isOverdrive
            ? `${t.overdrive.active} · ${formatDuration(overdriveSecondsLeft)}`
            : `${t.overdrive.cta} (${TURBO_ENERGY_COST} ⚡)`}
        </span>
      </button>
    </nav>
  );
};
