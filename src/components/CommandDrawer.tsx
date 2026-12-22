import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Award,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  Gift,
  Lock,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Vault,
  X,
  Zap,
} from 'lucide-react';
import bannerOfficeCommandImg from '../assets/images/rxhq_banner_office_command_1797851769254.jpg';
import bannerProductionImg from '../assets/images/rxhq_banner_production_1797804927848.jpg';
import bannerExpansionImg from '../assets/images/rxhq_banner_expansion_1797804926124.jpg';
import bannerMissionsLeagueImg from '../assets/images/rxhq_banner_missions_league_1797804931251.jpg';
import artQuestsDailyImg from '../assets/images/rxhq_art_quests_daily_1797806717765.jpg';
import artShopVaultImg from '../assets/images/rxhq_art_shop_vault_1797806718651.jpg';
import artLeagueArenaImg from '../assets/images/rxhq_art_league_arena_1797806717722.jpg';
import artApprovalsDeskImg from '../assets/images/rxhq_art_approvals_desk_1797806720106.jpg';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  formatCompact,
  formatRate,
  generateWeeklyLeague,
  getAgentLpPerSec,
  getAgentRxPerSec,
  getUnlockRequirementStatus,
  getUpgradeCost,
} from '../data/agents';
import {
  getEvolutionBadge,
  getEvolutionMilestone,
  getNeighborSynergyBonus,
  getNextEvolutionMilestone,
  type PortalThemeId,
  type ShopItem,
} from '../data/evolutionAndShop';
import {
  MONTHLY_SEASON_MILESTONES,
  getExpansionGlobalMultiplier,
  getSeasonCountdown,
  type ConstructionZoneKey,
  type ExpansionFocusKey,
  type ExpansionState,
  type SeasonMilestoneReward,
} from '../data/expansionPhases';
import type {
  PowerGridSummary,
  ResearchNodeId,
} from '../data/economyV2';
import type {
  CustomerOrder,
  FleetVehicleType,
  ProductId,
  ProductionMarketState,
  RawMaterialId,
} from '../data/productionMarket';
import type {
  AchievementDef,
  DailyQuestDef,
  DailyQuestProgressState,
} from '../data/questsAndAchievements';
import type { TranslationPack } from '../i18n/translations';
import type { RaxdevBridgeState } from '../services/raxdevBridge';
import type { InnerCoreColorMode } from '../three/rxVoxelRobot';
import { useRobotPortraits } from '../three/robotPortraitCache';
import type {
  AgentId,
  AgentLogItem,
  AgentState,
  ApprovalItem,
  DrawerTab,
  Lang,
  LeagueTier,
  PlayerState,
  SyncAuthorityMode,
  WeeklyPoolData,
} from '../types/bothq';
import { ExpansionPanel, type ExpansionAction } from './ExpansionPanel';
import { ProductionMarketPanel } from './ProductionMarketPanel';
import { QuestsPanel } from './QuestsPanel';
import { RaxdevShopPanel, type SaveSlotSummary } from './RaxdevShopPanel';
import { RxFrameCorners } from './RxProductArtwork';

interface CommandDrawerProps {
  tab: Exclude<DrawerTab, null>;
  lang: Lang;
  t: TranslationPack;
  player: PlayerState;
  playerUsername: string;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  bridgeState: RaxdevBridgeState;
  activeTheme?: PortalThemeId;
  innerCoreMode?: InnerCoreColorMode;
  canClaimStreak: boolean;
  saveSlots: SaveSlotSummary[];
  managerMultiplier: number;
  isOverdriveActive: boolean;
  isLiveMode: boolean;
  syncMode: SyncAuthorityMode;
  weeklyPool: WeeklyPoolData | null;
  approvals: ApprovalItem[];
  logs: AgentLogItem[];
  isRefreshing: boolean;
  onClose: () => void;
  onOpenStage2: () => void;
  onSelectAgent: (id: AgentId) => void;
  onUpgradeAgent: (id: AgentId) => void;
  onUnlockAgent: (id: AgentId) => void;
  onClaimVault: (doubleBoost: boolean) => void;
  onApproveItem: (id: string) => void;
  onRejectItem: (id: string) => void;
  onRefreshApprovals: () => void;
  onGenerateSimProposal: () => void;
  onClaimDailyStreak: () => void;
  onBuyOrEquipShopItem: (item: ShopItem) => void;
  onSaveToSlot: (slotIndex: number) => void;
  onLoadFromSlot: (slotIndex: number) => void;
  onExpansionAction: (action: ExpansionAction) => void;
  onSpeedUpConstruction: (zone: ConstructionZoneKey, currency: 'diamonds' | 'energy') => void;
  onSpeedUpJob?: (jobId: string, currency: 'diamonds' | 'energy') => void;
  onPrestigeReset: () => void;
  onClaimSeasonMilestone: (milestone: SeasonMilestoneReward) => void;
  nowMs: number;
  focusedExpansionZone?: ExpansionFocusKey | null;
  powerGrid?: PowerGridSummary;
  onOpenExchange?: () => void;
  questState: DailyQuestProgressState;
  onClaimDailyQuest: (quest: DailyQuestDef) => void;
  onClaimDailyMaster: () => void;
  onClaimAchievement: (ach: AchievementDef) => void;
  rxPerSec: number;
  productionState: ProductionMarketState;
  readyOrdersCount: number;
  onManualCraft: (id: ProductId) => void;
  onOrderRawBatch?: (rawId: RawMaterialId) => void;
  onSellProduct: (id: ProductId, qty: number) => void;
  onSellAllInventory: () => void;
  onShipOrder: (order: CustomerOrder) => void;
  onRefreshOrders: () => void;
  onUpgradeWarehouse: () => void;
  onBuyFleetVehicle?: (type: FleetVehicleType) => void;
  onStartResearch?: (nodeId: ResearchNodeId) => void;
  onSwitchTab: (tab: Exclude<DrawerTab, null>) => void;
  onLaunchShuttle?: () => void;
}

const THEME_ACCENT_LINE: Record<PortalThemeId, string> = {
  obsidian: 'rgba(214, 168, 90, 0.38)',
  oled_black: 'rgba(232, 193, 120, 0.34)',
  emerald_matrix: 'rgba(52, 211, 153, 0.48)',
  cyber_cobalt: 'rgba(56, 189, 248, 0.48)',
};

const TIER_ACCENT: Record<LeagueTier, string> = {
  bronze: '#F59E0B',
  silver: '#CBD5E1',
  gold: '#FBBF24',
  diamond: '#38BDF8',
};

const TIER_NEXT_THRESHOLD: Record<LeagueTier, { next: LeagueTier | null; min: number; target: number }> = {
  bronze: { next: 'silver', min: 0, target: 1200 },
  silver: { next: 'gold', min: 1200, target: 6000 },
  gold: { next: 'diamond', min: 6000, target: 25000 },
  diamond: { next: null, min: 25000, target: 25000 },
};

export const CommandDrawer: React.FC<CommandDrawerProps> = ({
  tab,
  lang,
  t,
  player,
  playerUsername,
  agents,
  expansion,
  bridgeState,
  activeTheme = 'obsidian',
  innerCoreMode = 'ivory',
  canClaimStreak,
  saveSlots,
  managerMultiplier,
  isOverdriveActive,
  isLiveMode,
  syncMode,
  weeklyPool,
  approvals,
  logs,
  isRefreshing,
  onClose,
  onOpenStage2,
  onSelectAgent,
  onUpgradeAgent,
  onUnlockAgent,
  onClaimVault,
  onApproveItem,
  onRejectItem,
  onRefreshApprovals,
  onGenerateSimProposal,
  onClaimDailyStreak,
  onBuyOrEquipShopItem,
  onSaveToSlot,
  onLoadFromSlot,
  onExpansionAction,
  onSpeedUpConstruction,
  onSpeedUpJob,
  onPrestigeReset,
  onClaimSeasonMilestone,
  nowMs,
  focusedExpansionZone,
  powerGrid,
  onOpenExchange,
  questState,
  onClaimDailyQuest,
  onClaimDailyMaster,
  onClaimAchievement,
  rxPerSec,
  productionState,
  readyOrdersCount,
  onManualCraft,
  onOrderRawBatch,
  onSellProduct,
  onSellAllInventory,
  onShipOrder,
  onUpgradeWarehouse,
  onBuyFleetVehicle,
  onStartResearch,
  onSwitchTab,
  onLaunchShuttle,
}) => {
  const portraits = useRobotPortraits(innerCoreMode);
  const overdriveMult = isOverdriveActive ? 1.5 : 1;
  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const unlockedCount = AGENT_ORDER.filter((id) => agents[id]?.unlocked).length;
  const expansionMult = getExpansionGlobalMultiplier(expansion);
  const seasonCountdown = getSeasonCountdown();

  const tierInfo = t.league.tiers[player.leagueTier];
  const tierThreshold = TIER_NEXT_THRESHOLD[player.leagueTier];
  const tierPercent = tierThreshold.next
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((player.leaguePoints - tierThreshold.min) /
              Math.max(1, tierThreshold.target - tierThreshold.min)) *
              100
          )
        )
      )
    : 100;

  const leaderboard = useMemo(
    () => generateWeeklyLeague(playerUsername, player.leaguePoints, player.leagueTier).slice(0, 15),
    [playerUsername, player.leaguePoints, player.leagueTier]
  );

  const tabMeta: Record<
    Exclude<DrawerTab, null>,
    {
      title: string;
      eyebrow: string;
      subtitle: string;
      banner: string;
      statLabel: string;
      statValue: string;
      accentText: string;
    }
  > = {
    office: {
      title: t.office.title,
      eyebrow: lang === 'sl' ? 'RXHQ · POVELJNIŠTVO PISARN' : 'RXHQ · OFFICE COMMAND',
      subtitle: t.office.subtitle,
      banner: bannerOfficeCommandImg,
      statLabel: lang === 'sl' ? 'Aktivne pisarne' : 'Active Offices',
      statValue: `${unlockedCount} / 6`,
      accentText: 'text-emerald-300',
    },
    market: {
      title: lang === 'sl' ? 'Proizvodnja, Skladišče & Prodaja' : 'Production, Warehouse & Market',
      eyebrow: lang === 'sl' ? 'RXHQ · PROIZVODNE LINIJE' : 'RXHQ · PRODUCTION BAY',
      subtitle:
        lang === 'sl'
          ? 'Izdeluj AI čipe, kreativne pakete, voxel jedra in pošiljaj B2B pošiljke po dinamičnih cenah.'
          : 'Craft AI chips, creative packs, voxel cores, and dispatch live-priced B2B shipments.',
      banner: bannerProductionImg,
      statLabel: lang === 'sl' ? 'Pripravljeni B2B' : 'Ready Orders',
      statValue: `${readyOrdersCount}`,
      accentText: 'text-amber-300',
    },
    expansion: {
      title: lang === 'sl' ? 'Širitev RXHQ & 3D Krila' : 'RXHQ Expansion & 3D Wings',
      eyebrow: lang === 'sl' ? 'RXHQ · ARHITEKTURA & PRESTIGE' : 'RXHQ · ARCHITECTURE & PRESTIGE',
      subtitle:
        lang === 'sl'
          ? 'Zgradi levo energijsko krilo, desni logistični terminal, Sky-Deck nadstropja in tovarno.'
          : 'Construct the West R&D Wing, East Cargo Terminal, Sky-Deck floors, and robot factory.',
      banner: bannerExpansionImg,
      statLabel: lang === 'sl' ? 'Globalni bonus' : 'Global Boost',
      statValue: `×${expansionMult.total.toFixed(2)}`,
      accentText: 'text-emerald-300',
    },
    quests: {
      title: lang === 'sl' ? 'Dnevne misije & Dosežki HQ' : 'Daily Quests & HQ Achievements',
      eyebrow: lang === 'sl' ? 'RXHQ · OPERATIVNI CILJI' : 'RXHQ · MISSION CONTROL',
      subtitle:
        lang === 'sl'
          ? 'Opravljaj dnevne naloge, zaključi mojstrski bonus in zbiraj RAX diamante ter RXP.'
          : 'Complete daily objectives, claim the master bonus, and collect RAX diamonds & RXP.',
      banner: artQuestsDailyImg,
      statLabel: lang === 'sl' ? 'Dnevni cikel' : 'Daily Cycle',
      statValue: questState.dayKey,
      accentText: 'text-amber-300',
    },
    approvals: {
      title: t.approvals.title,
      eyebrow: lang === 'sl' ? 'RXHQ · DIREKTORSKA ODOBRITEV' : 'RXHQ · EXECUTIVE SIGN-OFF',
      subtitle: isLiveMode ? t.approvals.subtitleLive : t.approvals.subtitleSim,
      banner: artApprovalsDeskImg,
      statLabel: lang === 'sl' ? 'V čakanju' : 'Pending',
      statValue: `${pendingApprovals.length}`,
      accentText: 'text-amber-300',
    },
    shop: {
      title: lang === 'sl' ? 'RAXDEV Trgovina & 7-dnevni niz' : 'RAXDEV Shop & 7-Day Streak',
      eyebrow: lang === 'sl' ? 'RXHQ · TEME, SKINI & NADGRADNJE' : 'RXHQ · THEMES, SKINS & PERKS',
      subtitle:
        lang === 'sl'
          ? 'Prilagodi videz pisarne, odkleni skine za RXDEV1, shranjevalne slote in 2x boosterje.'
          : 'Customize HQ themes, unlock RXDEV1 skins, extra save slots, and 2x boosters.',
      banner: artShopVaultImg,
      statLabel: lang === 'sl' ? 'RAX Diamanti' : 'RAX Diamonds',
      statValue: `${formatCompact(player.gems, 0)} 💎`,
      accentText: 'text-violet-300',
    },
    league: {
      title: t.league.title,
      eyebrow: lang === 'sl' ? 'RXHQ · TEDENSKA SEZONSKA LIGA' : 'RXHQ · WEEKLY SEASON LEAGUE',
      subtitle: t.league.subtitle,
      banner: artLeagueArenaImg,
      statLabel: lang === 'sl' ? 'Tvoja liga' : 'Current Tier',
      statValue: tierInfo.name,
      accentText: 'text-amber-300',
    },
    logs: {
      title: t.logs.title,
      eyebrow: lang === 'sl' ? 'RXHQ · DNEVNIK OPERACIJ' : 'RXHQ · OPERATIONS LOG',
      subtitle: isLiveMode ? t.logs.subtitleLive : t.logs.subtitleSim,
      banner: artApprovalsDeskImg,
      statLabel: lang === 'sl' ? 'Zapisov' : 'Entries',
      statValue: `${logs.length}`,
      accentText: 'text-emerald-300',
    },
  };

  const currentMeta = tabMeta[tab];

  const quickTabs: Array<{
    id: Exclude<DrawerTab, null>;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'amber' | 'emerald';
  }> = [
    {
      id: 'office',
      label: t.tabs.office,
      icon: <Building2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'market',
      label: lang === 'sl' ? 'Proizvodnja' : 'Factory',
      icon: <Factory className="w-3.5 h-3.5" />,
      badge: readyOrdersCount > 0 ? readyOrdersCount : undefined,
      badgeTone: 'emerald',
    },
    {
      id: 'expansion',
      label: lang === 'sl' ? 'Širitev' : 'Expand',
      icon: <TrendingUp className="w-3.5 h-3.5" />,
    },
    {
      id: 'quests',
      label: lang === 'sl' ? 'Misije' : 'Quests',
      icon: <Target className="w-3.5 h-3.5" />,
    },
    {
      id: 'approvals',
      label: t.tabs.approvals,
      icon: <ClipboardCheck className="w-3.5 h-3.5" />,
      badge: pendingApprovals.length > 0 ? pendingApprovals.length : undefined,
      badgeTone: 'amber',
    },
    {
      id: 'shop',
      label: lang === 'sl' ? 'Trgovina' : 'Shop',
      icon: <ShoppingBag className="w-3.5 h-3.5" />,
      badge: canClaimStreak ? 1 : undefined,
      badgeTone: 'amber',
    },
    {
      id: 'league',
      label: t.tabs.league,
      icon: <Trophy className="w-3.5 h-3.5" />,
    },
    {
      id: 'logs',
      label: t.tabs.logs,
      icon: <ScrollText className="w-3.5 h-3.5" />,
    },
  ];

  const renderRobotAvatar = (id: AgentId, sizeClass = 'w-14 h-14') => {
    const cfg = AGENT_CONFIGS[id];
    const copy = t.agents[id];
    const portraitUrl = portraits[id];

    return (
      <div
        className={`relative ${sizeClass} p-1.5 rounded-xl border border-[#D6A85A]/30 flex items-center justify-center shrink-0 overflow-hidden`}
        style={{
          background: `radial-gradient(circle at 50% 44%, ${cfg.accent}2c 0%, rgba(17,14,11,0.96) 76%)`,
          boxShadow: `inset 0 1px 0 rgba(255,235,190,0.14), 0 4px 14px rgba(0,0,0,0.45)`,
        }}
      >
        {portraitUrl ? (
          <img
            src={portraitUrl}
            alt={copy.name}
            className="w-full h-full object-contain scale-[0.90] drop-shadow-[0_5px_8px_rgba(0,0,0,0.65)] select-none pointer-events-none"
            draggable={false}
          />
        ) : (
          <span
            className="font-display font-bold text-sm"
            style={{ color: cfg.accent }}
          >
            {copy.name.slice(0, 2)}
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/74 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={currentMeta.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="rxhq-modal-frame w-full sm:max-w-[940px] max-h-[92dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl overflow-hidden animate-panel-in"
        style={{ borderColor: THEME_ACCENT_LINE[activeTheme] }}
      >
        {/* Architectural Brushed-Brass Corner Brackets */}
        <RxFrameCorners />

        {/* Mobile Bottom-Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-[#14100C] shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#D6A85A]/45" />
        </div>

        {/* Top Specular Brass-to-Emerald Hairline */}
        <div className="rxhq-brass-hairline h-[2px] w-full shrink-0" aria-hidden="true" />

        {/* Panoramic Illustrated Hero Banner */}
        <div className="relative h-[96px] sm:h-[138px] w-full shrink-0 overflow-hidden border-b border-[#D6A85A]/22 bg-[#110E0B]">
          <img
            src={currentMeta.banner}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-85 select-none pointer-events-none"
            draggable={false}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, rgba(17,14,11,0.97) 0%, rgba(17,14,11,0.90) 44%, rgba(17,14,11,0.52) 76%, rgba(17,14,11,0.28) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgba(17,14,11,0.96) 100%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 h-full px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex items-center sm:items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 flex flex-col justify-center h-full">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[9px] sm:text-[11px] font-semibold tracking-[0.16em] text-[#E6BE73] uppercase truncate">
                  {currentMeta.eyebrow}
                </span>
                <span
                  className={`sm:hidden shrink-0 font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#110E0B]/88 border border-[#D6A85A]/30 ${currentMeta.accentText}`}
                >
                  {currentMeta.statValue}
                </span>
              </div>
              <h2 className="mt-0.5 font-display text-base sm:text-2xl font-bold text-[#FAF6EF] tracking-tight truncate drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                {currentMeta.title}
              </h2>
              <p className="mt-1 hidden sm:block text-xs text-stone-300/90 leading-snug line-clamp-2">
                {currentMeta.subtitle}
              </p>
            </div>

            <div className="flex items-start gap-2 shrink-0">
              <div className="hidden sm:flex flex-col items-end justify-center px-3 py-1.5 rounded-xl bg-[#110E0B]/88 border border-[#D6A85A]/30">
                <span className="text-[10px] font-medium text-stone-400">
                  {currentMeta.statLabel}
                </span>
                <span
                  className={`font-mono tabular-nums text-sm font-bold ${currentMeta.accentText}`}
                >
                  {currentMeta.statValue}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[#16130F]/94 border border-[#D6A85A]/35 text-stone-200 hover:text-white hover:border-[#E6BE73]/70 hover:bg-[#231D16] active:scale-95 transition-all cursor-pointer"
                aria-label={t.inspector.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Glowing Sliding Quick-Switch Tab Strip */}
        <nav
          className="px-2.5 sm:px-5 bg-[#120F0C] border-b border-[#D6A85A]/18 flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar shrink-0"
          aria-label={lang === 'sl' ? 'Zavihki poveljniškega okna' : 'Command drawer tabs'}
        >
          {quickTabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSwitchTab(item.id)}
                className={`relative min-h-[44px] px-2.5 sm:px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#FAF6EF]' : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                <span className={active ? 'text-emerald-400' : 'text-stone-500'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded leading-none ${
                      item.badgeTone === 'emerald'
                        ? 'bg-emerald-400 text-black'
                        : 'bg-amber-400 text-black'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-t-full bg-gradient-to-r from-[#E6BE73] via-emerald-400 to-[#E6BE73] shadow-[0_0_12px_rgba(52,211,153,0.75)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 bg-[#110E0B]">
          {/* TAB: OFFICE & AGENTS */}
          {tab === 'office' && (
            <>
              {/* Offline Earnings Vault Card */}
              <section className="rxhq-obsidian-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#D6A85A]/30">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/12 border border-[#D6A85A]/40 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
                    <Vault className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
                      {t.office.vaultTitle}
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">
                      {player.offlineVaultRx >= 1
                        ? `${formatCompact(player.offlineVaultRx, 1)} mRX · ${formatCompact(
                            player.offlineVaultLp,
                            1
                          )} RXP`
                        : t.office.vaultEmpty}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={player.offlineVaultRx < 1}
                    onClick={() => onClaimVault(false)}
                    className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      player.offlineVaultRx >= 1
                        ? 'bg-white/10 hover:bg-white/18 border border-[#D6A85A]/25 text-[#FAF6EF] cursor-pointer'
                        : 'bg-white/5 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {t.office.claimNormal}
                  </button>
                  <button
                    type="button"
                    disabled={player.offlineVaultRx < 1}
                    onClick={() => onClaimVault(true)}
                    className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                      player.offlineVaultRx >= 1
                        ? 'rxhq-btn-emerald cursor-pointer'
                        : 'bg-white/5 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {t.office.claimOverdrive}
                  </button>
                </div>
              </section>

              {/* 6-Robot Architectural Visual Card Grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {AGENT_ORDER.map((id) => {
                  const cfg = AGENT_CONFIGS[id];
                  const state = agents[id];
                  const copy = t.agents[id];
                  const cost = state.unlocked
                    ? getUpgradeCost(id, state.level)
                    : cfg.unlockCost;
                  const req = getUnlockRequirementStatus(id, agents, bridgeState, lang);
                  const canAfford = player.coins >= cost && (state.unlocked || req.met);
                  const evo = getEvolutionMilestone(state.level);
                  const nextEvo = getNextEvolutionMilestone(state.level);
                  const evoPct = nextEvo
                    ? Math.min(
                        100,
                        Math.max(
                          6,
                          ((state.level - evo.minLevel) /
                            Math.max(1, nextEvo.minLevel - evo.minLevel)) *
                            100
                        )
                      )
                    : 100;
                  const synergy = getNeighborSynergyBonus(id, agents);
                  const rxRate = getAgentRxPerSec(
                    id,
                    state.level,
                    managerMultiplier,
                    overdriveMult,
                    synergy.multiplier
                  );
                  const lpRate = getAgentLpPerSec(
                    id,
                    state.level,
                    managerMultiplier,
                    overdriveMult,
                    synergy.multiplier
                  );

                  return (
                    <div
                      key={id}
                      className="rxhq-obsidian-card rounded-xl p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectAgent(id);
                          }}
                          className="cursor-pointer shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
                          title={t.office.focusStation}
                        >
                          {renderRobotAvatar(
                            id,
                            'w-16 h-16 group-hover:scale-[1.03] transition-transform'
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectAgent(id);
                              }}
                              className="font-display text-sm font-bold text-[#FAF6EF] hover:text-emerald-300 transition-colors truncate cursor-pointer text-left"
                            >
                              {copy.name}
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono tabular-nums text-[11px] font-semibold text-stone-300">
                                {state.unlocked ? `Lv.${state.level}` : t.inspector.locked}
                              </span>
                              {state.unlocked && (
                                <span
                                  className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-black"
                                  style={{ backgroundColor: evo.color }}
                                >
                                  {getEvolutionBadge(evo, lang)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-[11px] text-[#E6BE73]/90 font-medium truncate mt-0.5">
                            {copy.role}
                          </div>

                          {state.unlocked ? (
                            <div className="mt-2 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums text-[11px]">
                                <span className="text-emerald-400 font-semibold">
                                  +{formatRate(rxRate)} mRX
                                </span>
                                <span className="text-stone-600" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-violet-300">
                                  +{formatRate(lpRate)} RXP
                                </span>
                                {synergy.active && (
                                  <>
                                    <span className="text-stone-600" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="text-amber-300 font-semibold">+25%</span>
                                  </>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="h-1 flex-1 rounded-full bg-white/8 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{ width: `${evoPct}%`, backgroundColor: evo.color }}
                                  />
                                </div>
                                <span className="font-mono text-[9px] text-stone-400 shrink-0 tabular-nums">
                                  {nextEvo ? `→ Lv.${nextEvo.minLevel}` : 'MAX'}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`mt-2 text-[11px] leading-snug ${
                                req.met ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {req.met ? '✓ ' : '🔒 '}
                              {req.label} ({req.progress})
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectAgent(id);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium text-stone-300 hover:text-[#FAF6EF] hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          {t.office.focusStation} 3D ↗
                        </button>

                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() =>
                            state.unlocked ? onUpgradeAgent(id) : onUnlockAgent(id)
                          }
                          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                            canAfford
                              ? 'rxhq-btn-emerald cursor-pointer'
                              : 'bg-white/6 border border-white/8 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {state.unlocked ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : req.met ? (
                            <Sparkles className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span className="font-mono tabular-nums">
                            {formatCompact(cost, 1)} mRX
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </section>
            </>
          )}

          {/* TAB: RXHQ 2.0 — 3-TIER PRODUCTION CHAIN, DELIVERY FLEET & R&D TREE */}
          {tab === 'market' && (
            <ProductionMarketPanel
              lang={lang}
              coins={player.coins}
              rxCoins={player.rxCoins}
              rxPerSec={rxPerSec}
              agents={agents}
              expansion={expansion}
              isOverdriveActive={isOverdriveActive}
              powerEfficiency={powerGrid?.efficiency ?? 1}
              state={productionState}
              nowMs={nowMs}
              onManualCraft={onManualCraft}
              onOrderRawBatch={onOrderRawBatch}
              onSellSpot={onSellProduct}
              onSellAllSpot={onSellAllInventory}
              onFulfillOrder={onShipOrder}
              onUpgradeWarehouse={onUpgradeWarehouse}
              onBuyFleetVehicle={onBuyFleetVehicle}
              onStartResearch={onStartResearch}
            />
          )}

          {/* TAB: KORAK 8 — DAILY QUESTS & CAREER ACHIEVEMENTS */}
          {tab === 'quests' && (
            <QuestsPanel
              lang={lang}
              questState={questState}
              agents={agents}
              expansion={expansion}
              player={player}
              onClaimDailyQuest={onClaimDailyQuest}
              onClaimDailyMaster={onClaimDailyMaster}
              onClaimAchievement={onClaimAchievement}
            />
          )}

          {/* TAB: RXHQ 2.0 — 4 CITY PLOTS, ORBITAL MEGAPROJECT, 3D WINGS & PHASES */}
          {tab === 'expansion' && (
            <ExpansionPanel
              lang={lang}
              coins={player.coins}
              rxCoins={player.rxCoins}
              diamonds={player.gems}
              energy={bridgeState.energy}
              nowMs={nowMs}
              focusZone={focusedExpansionZone}
              agents={agents}
              expansion={expansion}
              powerGrid={powerGrid}
              inventory={productionState.inventory}
              onAction={onExpansionAction}
              onSpeedUpConstruction={onSpeedUpConstruction}
              onSpeedUpJob={onSpeedUpJob}
              onOpenExchange={onOpenExchange}
              onPrestigeReset={onPrestigeReset}
              onLaunchShuttle={onLaunchShuttle}
            />
          )}

          {/* TAB: APPROVALS */}
          {tab === 'approvals' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="text-xs text-stone-400">
                  {pendingApprovals.length}{' '}
                  {lang === 'sl' ? 'predlogov v čakanju' : 'pending proposals'}
                </div>
                <div className="flex items-center gap-2">
                  {!isLiveMode && (
                    <button
                      type="button"
                      onClick={onGenerateSimProposal}
                      className="min-h-[38px] px-3 rounded-lg bg-[#1C1813] hover:bg-[#262018] border border-[#D6A85A]/30 text-xs font-semibold text-[#FAF6EF] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-emerald-400" />
                      {t.approvals.generateSim}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onRefreshApprovals}
                    disabled={isRefreshing}
                    className="min-h-[38px] px-3 rounded-lg bg-[#1C1813] hover:bg-[#262018] border border-[#D6A85A]/25 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                    />
                    {t.approvals.refresh}
                  </button>
                </div>
              </div>

              {pendingApprovals.length === 0 ? (
                <div className="rxhq-obsidian-card relative rounded-2xl overflow-hidden border-[#D6A85A]/30">
                  <RxFrameCorners sizeClass="w-2.5 h-2.5" />
                  <div className="relative h-32 w-full overflow-hidden border-b border-[#D6A85A]/20">
                    <img
                      src={artApprovalsDeskImg}
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-cover object-center opacity-80"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(17,14,11,0.2) 0%, rgba(17,14,11,0.92) 100%)',
                      }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="py-6 px-4 text-center space-y-1">
                    <div className="font-display text-sm font-bold text-[#FAF6EF]">
                      {t.approvals.emptyTitle}
                    </div>
                    <div className="text-xs text-stone-400">{t.approvals.emptyBody}</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApprovals.map((item) => {
                    const copy = t.agents[item.agentId];
                    return (
                      <article
                        key={item.id}
                        className="rxhq-obsidian-card rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            {renderRobotAvatar(item.agentId, 'w-12 h-12')}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-[#E6BE73]">
                                  {copy.name}
                                </span>
                                <span className="font-mono text-[11px] text-stone-400">
                                  {item.source === 'supabase' ? 'LIVE' : 'SIM'}
                                </span>
                              </div>
                              <h3 className="mt-1 font-display text-sm font-bold text-[#FAF6EF]">
                                {item.title}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed text-stone-300">
                                {item.details}
                              </p>
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums text-xs shrink-0 bg-[#110E0B]/80 border border-[#D6A85A]/22 rounded-lg px-2.5 py-1.5">
                            <div className="text-emerald-400 font-bold">
                              +{item.rewardRx} RX
                            </div>
                            <div className="text-violet-300 text-[11px]">
                              +{item.rewardLp} RXP
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/8">
                          <button
                            type="button"
                            onClick={() => onRejectItem(item.id)}
                            className="min-h-[38px] px-3.5 rounded-lg bg-white/6 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/40 text-xs font-semibold text-stone-300 hover:text-rose-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            {t.approvals.reject}
                          </button>
                          <button
                            type="button"
                            onClick={() => onApproveItem(item.id)}
                            className="min-h-[38px] px-4 rounded-lg text-xs font-bold rxhq-btn-emerald inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {t.approvals.approve}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB: RAXDEV SHOP & 7-DAY STREAK */}
          {tab === 'shop' && (
            <RaxdevShopPanel
              lang={lang}
              coins={player.coins}
              rxCoins={player.rxCoins}
              diamonds={player.gems}
              bridgeState={bridgeState}
              canClaimStreak={canClaimStreak}
              saveSlots={saveSlots}
              onClaimDailyStreak={onClaimDailyStreak}
              onBuyOrEquipItem={onBuyOrEquipShopItem}
              onOpenExchange={onOpenExchange}
              onSaveToSlot={onSaveToSlot}
              onLoadFromSlot={onLoadFromSlot}
            />
          )}

          {/* TAB: WEEKLY LEAGUE, MONTHLY SEASON MILESTONES & PRIZE POOL */}
          {tab === 'league' && (
            <>
              {/* Active Weekly Prize Pool Illustrated Banner */}
              <section className="rxhq-obsidian-card relative rounded-2xl overflow-hidden border-[#D6A85A]/40">
                <RxFrameCorners sizeClass="w-2.5 h-2.5" />
                <img
                  src={bannerMissionsLeagueImg}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-right opacity-55 pointer-events-none select-none"
                  draggable={false}
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(95deg, rgba(17,14,11,0.96) 0%, rgba(17,14,11,0.88) 54%, rgba(17,14,11,0.45) 100%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 p-4 sm:p-5 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-amber-400/16 border border-[#D6A85A]/45 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_24px_rgba(214,168,90,0.2)]">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                        {t.league.prizePoolTitle}
                      </h3>
                      <p className="text-xs text-amber-200/85 mt-0.5">
                        {weeklyPool
                          ? `${t.league.weeklyPoolValue}: ${Math.max(
                              100,
                              Math.round(weeklyPool.playerPoolEur * 100)
                            ).toLocaleString('en-US')} RX (${t.league.poolPlayerShare})`
                          : t.league.prizePoolSubtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {syncMode === 'rpc_verified' ? (
                      <span className="inline-flex items-center gap-1 font-mono text-emerald-300 bg-[#110E0B]/80 border border-emerald-400/35 px-3 py-1.5 rounded-lg">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.stage2.modes.rpc_verified}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenStage2}
                        className="min-h-[38px] px-3.5 rounded-xl rxhq-btn-brass text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {t.stage2.openButton}
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Monthly Season Milestones & Reset Countdown */}
              <section className="rxhq-obsidian-card rounded-xl p-4 space-y-3 border-[#D6A85A]/28">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-[#E6BE73]" />
                    <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
                      {lang === 'sl'
                        ? `Sezonski mejniki (${seasonCountdown.monthKey})`
                        : `Season Milestones (${seasonCountdown.monthKey})`}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-stone-400">
                    {lang === 'sl'
                      ? `Reset čez ${seasonCountdown.daysLeft}d ${seasonCountdown.hoursLeft}h`
                      : `Reset in ${seasonCountdown.daysLeft}d ${seasonCountdown.hoursLeft}h`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MONTHLY_SEASON_MILESTONES.map((ms) => {
                    const claimed = expansion.claimedSeasonMilestones.includes(ms.id);
                    const reached = player.leaguePoints >= ms.rxpRequired;
                    return (
                      <div
                        key={ms.id}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                          claimed
                            ? 'bg-emerald-500/10 border-emerald-400/35'
                            : reached
                              ? 'bg-amber-400/12 border-amber-400/55'
                              : 'bg-black/35 border-white/8'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-[#FAF6EF]">
                            {lang === 'sl' ? ms.titleSl : ms.titleEn}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-stone-300">
                            +{ms.diamonds} 💎 · +{formatCompact(ms.rx, 0)} RX
                          </div>
                        </div>
                        {claimed ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <Check className="w-3.5 h-3.5" />
                            {lang === 'sl' ? 'Prevzeto' : 'Claimed'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!reached}
                            onClick={() => onClaimSeasonMilestone(ms)}
                            className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                              reached
                                ? 'rxhq-btn-brass cursor-pointer'
                                : 'bg-white/6 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            {reached
                              ? lang === 'sl'
                                ? 'Prevzemi'
                                : 'Claim'
                              : `${formatCompact(player.leaguePoints, 0)}/${formatCompact(
                                  ms.rxpRequired,
                                  0
                                )}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Current Tier & Progress */}
              <section className="rxhq-obsidian-card rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center border border-[#D6A85A]/30"
                      style={{ backgroundColor: `${TIER_ACCENT[player.leagueTier]}22` }}
                    >
                      <Award className="w-5 h-5" style={{ color: TIER_ACCENT[player.leagueTier] }} />
                    </div>
                    <div>
                      <div className="text-[11px] text-stone-400">{tierInfo.perk}</div>
                      <div className="font-display text-base font-bold text-[#FAF6EF]">
                        {tierInfo.name}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-stone-400">{t.lp}</div>
                    <div className="font-mono tabular-nums text-lg font-bold text-violet-300">
                      {formatCompact(player.leaguePoints, 0)} RXP
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-stone-400 mb-1.5">
                    <span>
                      {tierThreshold.next
                        ? `${lang === 'sl' ? 'Naslednja liga' : 'Next tier'}: ${
                            t.league.tiers[tierThreshold.next].name
                          }`
                        : lang === 'sl'
                          ? 'Najvišja liga'
                          : 'Maximum tier'}
                    </span>
                    <span className="font-mono tabular-nums text-[#E6BE73]">
                      {tierPercent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${tierPercent}%`,
                        background: `linear-gradient(90deg, ${TIER_ACCENT[player.leagueTier]}, #34D399)`,
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* Weekly Leaderboard */}
              <section className="rxhq-obsidian-card rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between pb-1">
                  <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
                    {t.league.promotionZone}
                  </h3>
                  <span className="text-[11px] text-stone-400">
                    {isLiveMode ? t.modeLive : t.modeSim}
                  </span>
                </div>
                <div className="divide-y divide-white/8">
                  {leaderboard.map((entry) => (
                    <div
                      key={`${entry.username}-${entry.rank}`}
                      className={`py-2.5 flex items-center justify-between gap-3 ${
                        entry.isPlayer
                          ? 'bg-emerald-500/12 -mx-2.5 px-2.5 rounded-lg border border-emerald-400/30'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 font-mono tabular-nums text-xs font-bold ${
                            entry.rank === 1
                              ? 'text-amber-300'
                              : entry.rank === 2
                                ? 'text-stone-200'
                                : entry.rank === 3
                                  ? 'text-amber-500'
                                  : 'text-stone-500'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                        <span className="text-sm font-medium text-[#FAF6EF] truncate">
                          {entry.username}
                          {entry.isPlayer && (
                            <span className="ml-2 font-mono text-[10px] text-emerald-400 uppercase">
                              ({lang === 'sl' ? 'TI' : 'YOU'})
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-bold text-violet-300 shrink-0">
                        {formatCompact(entry.lp, 0)} RXP
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* TAB: ACTIVITY LOGS */}
          {tab === 'logs' && (
            <>
              {logs.length === 0 ? (
                <div className="rxhq-obsidian-card rounded-xl py-12 text-center text-sm text-stone-400">
                  {t.logs.empty}
                </div>
              ) : (
                <div className="rxhq-obsidian-card rounded-xl p-3 sm:p-4 divide-y divide-white/8">
                  {logs.map((entry) => {
                    const copy = t.agents[entry.agentId];
                    const ts = new Date(entry.createdAt);
                    const timeStr = ts.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    return (
                      <div
                        key={entry.id}
                        className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {renderRobotAvatar(entry.agentId, 'w-10 h-10')}
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#FAF6EF] leading-snug">
                              {entry.title}
                            </div>
                            {entry.details && (
                              <div className="text-xs text-stone-400 leading-snug mt-0.5">
                                {entry.details}
                              </div>
                            )}
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-stone-500 font-mono">
                              <span className="text-[#E6BE73]/85">{copy.name}</span>
                              <span aria-hidden="true">·</span>
                              <span>{timeStr}</span>
                            </div>
                          </div>
                        </div>
                        {(entry.rxDelta || entry.lpDelta) && (
                          <div className="font-mono tabular-nums text-xs text-right shrink-0">
                            {entry.rxDelta ? (
                              <div className="text-emerald-400 font-semibold">
                                +{formatCompact(entry.rxDelta, 0)} RX
                              </div>
                            ) : null}
                            {entry.lpDelta ? (
                              <div className="text-violet-300">
                                +{formatCompact(entry.lpDelta, 0)} RXP
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
