import React from 'react';
import {
  ArrowUpRight,
  Check,
  Clock,
  Coffee,
  Crosshair,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  formatCompact,
  formatDuration,
  formatRate,
  generateWeeklyLeague,
  getAgentRxPerSec,
  getOfflineCapSeconds,
  getUnlockRequirementStatus,
  getUpgradeCost,
} from '../data/agents';
import type { TranslationPack } from '../i18n/translations';
import type { RaxdevBridgeState } from '../services/raxdevBridge';
import {
  PROFILE_BADGE_META,
  getEvolutionBadge,
  getEvolutionMilestone,
  getNeighborSynergyBonus,
  type ShopItem,
} from '../data/evolutionAndShop';
import {
  MONTHLY_SEASON_MILESTONES,
  getSeasonCountdown,
  type ConstructionZoneKey,
  type ExpansionFocusKey,
  type ExpansionState,
  type SeasonMilestoneReward,
} from '../data/expansionPhases';
import { ExpansionPanel, type ExpansionAction } from './ExpansionPanel';
import { ProductionMarketPanel } from './ProductionMarketPanel';
import { QuestsPanel } from './QuestsPanel';
import { RaxdevShopPanel, type SaveSlotSummary } from './RaxdevShopPanel';
import type {
  CustomerOrder,
  ProductId,
  ProductionMarketState,
} from '../data/productionMarket';
import type {
  AchievementDef,
  DailyQuestDef,
  DailyQuestProgressState,
} from '../data/questsAndAchievements';
import type {
  AgentId,
  AgentLogItem,
  AgentState,
  ApprovalItem,
  DrawerTab,
  Lang,
  PlayerState,
  SyncAuthorityMode,
  WeeklyPoolData,
} from '../types/bothq';

interface CommandDrawerProps {
  tab: Exclude<DrawerTab, null>;
  lang: Lang;
  t: TranslationPack;
  player: PlayerState;
  playerUsername: string;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  bridgeState: RaxdevBridgeState;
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
  onClaimVault: (withOverdrive: boolean) => void;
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
  onPrestigeReset: () => void;
  onClaimSeasonMilestone: (milestone: SeasonMilestoneReward) => void;
  nowMs: number;
  focusedExpansionZone?: ExpansionFocusKey | null;
  questState: DailyQuestProgressState;
  onClaimDailyQuest: (quest: DailyQuestDef) => void;
  onClaimDailyMaster: () => void;
  onClaimAchievement: (ach: AchievementDef) => void;
  rxPerSec: number;
  productionState: ProductionMarketState;
  readyOrdersCount: number;
  onManualCraft: (productId: ProductId) => void;
  onSellProduct: (productId: ProductId) => void;
  onSellAllInventory: () => void;
  onShipOrder: (order: CustomerOrder) => void;
  onRefreshOrders: () => void;
  onUpgradeWarehouse: () => void;
  onSwitchTab: (tab: Exclude<DrawerTab, null>) => void;
  onLaunchShuttle?: () => void;
}

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
}

export const CommandDrawer: React.FC<CommandDrawerProps> = ({
  tab,
  lang,
  t,
  player,
  playerUsername,
  agents,
  expansion,
  bridgeState,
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
  onPrestigeReset,
  onClaimSeasonMilestone,
  nowMs,
  focusedExpansionZone,
  questState,
  onClaimDailyQuest,
  onClaimDailyMaster,
  onClaimAchievement,
  rxPerSec,
  productionState,
  readyOrdersCount,
  onManualCraft,
  onSellProduct,
  onSellAllInventory,
  onShipOrder,
  onRefreshOrders,
  onUpgradeWarehouse,
  onSwitchTab,
  onLaunchShuttle,
}) => {
  const seasonInfo = getSeasonCountdown();
  const unlockedCount = AGENT_ORDER.filter((id) => agents[id].unlocked).length;
  const offlineCap = getOfflineCapSeconds(agents);
  const hasVault = player.offlineVaultRx >= 1;
  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const resolvedApprovals = approvals.filter((a) => a.status !== 'pending');

  const leagueEntries = React.useMemo(
    () => generateWeeklyLeague(playerUsername, player.leaguePoints, player.leagueTier),
    [playerUsername, player.leaguePoints, player.leagueTier]
  );
  const playerRankEntry = leagueEntries.find((e) => e.isPlayer);
  const tierCopy = t.league.tiers[player.leagueTier];

  // Weekly Model A prize pool estimate grows organically with tier
  const weeklyPoolByTier = {
    bronze: 24.5,
    silver: 68.0,
    gold: 185.0,
    diamond: 490.0,
  };
  const weeklyPoolEur =
    weeklyPool && weeklyPool.playerPoolEur > 0
      ? weeklyPool.playerPoolEur
      : weeklyPoolByTier[player.leagueTier];

  const quickTabs: Array<{ id: Exclude<DrawerTab, null>; label: string; badge?: number }> = [
    { id: 'office', label: t.tabs.office },
    { id: 'market', label: lang === 'sl' ? 'Proizvodnja' : 'Market', badge: readyOrdersCount },
    { id: 'expansion', label: lang === 'sl' ? 'Širitev' : 'Expand' },
    { id: 'quests', label: lang === 'sl' ? 'Misije' : 'Quests' },
    { id: 'approvals', label: t.tabs.approvals, badge: pendingApprovals.length },
    { id: 'shop', label: lang === 'sl' ? 'Trgovina' : 'Shop' },
    { id: 'league', label: t.tabs.league },
    { id: 'logs', label: t.tabs.logs },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center sm:justify-center bg-black/70 backdrop-blur-sm">
      <div
        className="w-full sm:max-w-3xl max-h-[85vh] sm:max-h-[84vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#110E0B] border border-amber-100/14 shadow-[0_24px_80px_rgba(0,0,0,0.7)] overflow-hidden animate-panel-in"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Drawer Header */}
        <div className="border-b border-amber-100/10 bg-[#15120E] shrink-0">
          <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-3">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#FAF6EF] truncate">
                {tab === 'office' && t.office.title}
                {tab === 'market' &&
                  (lang === 'sl'
                    ? 'Proizvodnja, Skladišče & Prodaja'
                    : 'Production, Warehouse & Sales')}
                {tab === 'expansion' &&
                  (lang === 'sl' ? 'Širitev RXHQ · Faze 2–5' : 'RXHQ Expansion · Phases 2–5')}
                {tab === 'quests' &&
                  (lang === 'sl' ? 'Dnevne misije & Dosežki' : 'Daily Quests & Achievements')}
                {tab === 'approvals' && t.approvals.title}
                {tab === 'shop' && (lang === 'sl' ? 'Skupna RAXDEV Trgovina' : 'Unified RAXDEV Shop')}
                {tab === 'logs' && t.logs.title}
                {tab === 'league' &&
                  (lang === 'sl'
                    ? `Mesečna RXP Sezona · ${seasonInfo.monthKey}`
                    : `Monthly RXP Season · ${seasonInfo.monthKey}`)}
              </h2>
              <p className="text-xs text-stone-400 truncate mt-0.5">
                {tab === 'office' && t.office.subtitle}
                {tab === 'market' &&
                  (lang === 'sl'
                    ? 'Izdeluj AI čipe in module, spremljaj borzo povpraševanja ter odpremljaj naročila strank'
                    : 'Craft AI chips and modules, track live demand spikes, and ship customer contracts')}
                {tab === 'expansion' &&
                  (lang === 'sl'
                    ? 'RAXDEV Stolpnica, Tovarna robotkov, Podatkovni kampus in Prestige'
                    : 'RAXDEV Skyscraper, Robot Factory, Data Campus & Prestige')}
                {tab === 'quests' &&
                  (lang === 'sl'
                    ? 'Opravljaj dnevne izzive in karierne mejnike za RX, RAX 💎 in RXP'
                    : 'Complete daily challenges and career milestones for RX, RAX 💎 & RXP')}
                {tab === 'approvals' && (isLiveMode ? t.approvals.subtitleLive : t.approvals.subtitleSim)}
                {tab === 'shop' &&
                  (lang === 'sl'
                    ? '7-dnevni streak, teme (Pure OLED Black), skini, značke, sloti in prompti'
                    : '7-day streak, themes (Pure OLED Black), skins, badges, slots & prompts')}
                {tab === 'logs' && (isLiveMode ? t.logs.subtitleLive : t.logs.subtitleSim)}
                {tab === 'league' &&
                  (lang === 'sl'
                    ? `Reset RXP čez ${seasonInfo.daysLeft}d ${seasonInfo.hoursLeft}h · RX, 💎 in nivoji ostanejo trajno`
                    : `RXP resets in ${seasonInfo.daysLeft}d ${seasonInfo.hoursLeft}h · RX, 💎 & levels stay forever`)}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer shrink-0"
              aria-label={t.inspector.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick-Switch Command Center Tab Strip */}
          <div className="px-4 pb-3 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {quickTabs.map((qt) => {
              const active = qt.id === tab;
              return (
                <button
                  key={qt.id}
                  type="button"
                  onClick={() => onSwitchTab(qt.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-200/14 text-[#FAF6EF] border border-amber-200/25'
                      : 'text-stone-400 hover:text-[#FAF6EF] hover:bg-white/6 border border-transparent'
                  }`}
                >
                  <span>{qt.label}</span>
                  {qt.badge && qt.badge > 0 ? (
                    <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#22C55E] text-black leading-none">
                      {qt.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1M: KORAK 8B PRODUCTION, WAREHOUSE & CUSTOMER SALES */}
          {tab === 'market' && (
            <ProductionMarketPanel
              lang={lang}
              coins={player.coins}
              rxPerSec={rxPerSec}
              nowMs={nowMs}
              isOverdriveActive={isOverdriveActive}
              agents={agents}
              expansion={expansion}
              state={productionState}
              onManualCraft={onManualCraft}
              onSellProduct={onSellProduct}
              onSellAllInventory={onSellAllInventory}
              onShipOrder={onShipOrder}
              onRefreshOrders={onRefreshOrders}
              onUpgradeWarehouse={onUpgradeWarehouse}
            />
          )}
          {/* TAB 1: OFFICE & OFFLINE VAULT */}
          {tab === 'office' && (
            <>
              <section className="rounded-xl bg-[#14171C] border border-white/8 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#FAF9F5]">{t.office.vaultTitle}</h3>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {t.office.vaultCap}: <span className="font-mono text-neutral-200">{formatDuration(offlineCap)}</span>
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-lg font-bold text-[#4ADE80]">
                      +{formatCompact(player.offlineVaultRx, 1)} RX
                    </div>
                    {player.offlineVaultLp >= 1 && (
                      <div className="text-xs text-violet-300">
                        +{formatCompact(player.offlineVaultLp, 0)} LP
                      </div>
                    )}
                  </div>
                </div>

                {hasVault ? (
                  <div className="mt-4 flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => onClaimVault(false)}
                      className="flex-1 min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#FAF9F5] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.office.claimNormal}
                    </button>
                    <button
                      type="button"
                      onClick={() => onClaimVault(true)}
                      className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-xs font-semibold text-black inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Coffee className="w-4 h-4" />
                      {t.office.claimOverdrive}
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-neutral-400">{t.office.vaultEmpty}</p>
                )}
              </section>

              {/* Stage 2 Server Anti-Cheat & GitHub Pages Deploy Bar */}
              <section className="rounded-xl bg-[#14171C] border border-white/8 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 ${
                      syncMode === 'rpc_verified' ? 'text-[#22C55E]' : 'text-neutral-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] text-neutral-400">{t.stage2.authorityLabel}</div>
                    <div className="text-xs font-semibold text-[#FAF9F5] truncate">
                      {t.stage2.modes[syncMode]}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenStage2}
                  className="min-h-[40px] px-3 rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-[#4ADE80] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.stage2.openButton}
                </button>
              </section>

              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#FAF9F5]">{t.office.agentsHeading}</h3>
                  <span className="text-xs font-mono tabular-nums text-neutral-400">
                    {unlockedCount}/6 {t.office.unlockedCount}
                  </span>
                </div>

                <div className="divide-y divide-white/8 border-t border-b border-white/8">
                  {AGENT_ORDER.map((id) => {
                    const cfg = AGENT_CONFIGS[id];
                    const st = agents[id];
                    const copy = t.agents[id];
                    const req = getUnlockRequirementStatus(id, agents, bridgeState, lang);
                    const cost = st.unlocked ? getUpgradeCost(id, st.level) : cfg.unlockCost;
                    const canAfford = player.coins >= cost;
                    const canAction = st.unlocked ? canAfford : canAfford && req.met;
                    const evo = getEvolutionMilestone(st.level);
                    const syn = getNeighborSynergyBonus(id, agents);
                    const rate = getAgentRxPerSec(
                      id,
                      st.level,
                      managerMultiplier,
                      isOverdriveActive ? 2 : 1,
                      syn.multiplier
                    );

                    return (
                      <div key={id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-bold text-xs text-black shrink-0"
                            style={{
                              backgroundColor: st.unlocked ? cfg.accent : '#27272A',
                              color: st.unlocked ? '#050505' : '#A1A1AA',
                            }}
                          >
                            {copy.name.slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-semibold text-[#FAF9F5] truncate">
                                {copy.name}
                              </span>
                              <span className="font-mono tabular-nums text-xs text-neutral-400">
                                {st.unlocked ? `Lvl ${st.level}` : t.inspector.locked}
                              </span>
                              {st.unlocked && st.level >= 10 && (
                                <span
                                  className="px-1.5 py-0.5 rounded font-mono text-[9px] font-bold text-black leading-none"
                                  style={{ backgroundColor: evo.color }}
                                >
                                  {getEvolutionBadge(evo, lang)}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-neutral-400 truncate">
                              {st.unlocked ? (
                                <>
                                  {copy.role} ·{' '}
                                  <span className="font-mono tabular-nums text-emerald-400">
                                    {formatRate(rate)}
                                  </span>
                                </>
                              ) : (
                                <span className={req.met ? 'text-emerald-300' : 'text-amber-300'}>
                                  {req.label} ({req.progress})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectAgent(id);
                              onClose();
                            }}
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                            title={t.office.focusStation}
                          >
                            <Crosshair className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => (st.unlocked ? onUpgradeAgent(id) : onUnlockAgent(id))}
                            disabled={!canAction}
                            className={`min-h-[40px] px-3 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                              canAction
                                ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                                : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                            }`}
                          >
                            {st.unlocked ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : canAction ? (
                              <Sparkles className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            {formatCompact(cost, 1)} RX
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* TAB 1B: KORAK 4 HQ EXPANSION (PHASES 2-5 & PRESTIGE) */}
          {tab === 'expansion' && (
            <ExpansionPanel
              lang={lang}
              coins={player.coins}
              diamonds={player.gems}
              energy={bridgeState.energy}
              nowMs={nowMs}
              focusZone={focusedExpansionZone}
              agents={agents}
              expansion={expansion}
              onAction={onExpansionAction}
              onSpeedUpConstruction={onSpeedUpConstruction}
              onPrestigeReset={onPrestigeReset}
              onLaunchShuttle={onLaunchShuttle}
            />
          )}

          {/* TAB 1C: KORAK 5 DAILY QUESTS & CAREER ACHIEVEMENTS */}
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

          {/* TAB 2: APPROVALS INBOX */}
          {tab === 'approvals' && (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-neutral-400 font-mono tabular-nums">
                  {pendingApprovals.length} pending
                </div>
                <div className="flex items-center gap-2">
                  {!isLiveMode && (
                    <button
                      type="button"
                      onClick={onGenerateSimProposal}
                      className="min-h-[40px] px-3 rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-[#FAF9F5] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.approvals.generateSim}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onRefreshApprovals}
                    disabled={isRefreshing}
                    className="min-h-[40px] px-3 rounded-lg border border-white/10 hover:bg-white/6 text-xs font-medium text-neutral-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {t.approvals.refresh}
                  </button>
                </div>
              </div>

              {pendingApprovals.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-white/10 rounded-xl px-4">
                  <p className="text-sm font-semibold text-[#FAF9F5]">{t.approvals.emptyTitle}</p>
                  <p className="text-xs text-neutral-400 mt-1">{t.approvals.emptyBody}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApprovals.map((item) => {
                    const cfg = AGENT_CONFIGS[item.agentId];
                    return (
                      <article
                        key={item.id}
                        className="rounded-xl bg-[#14171C] border border-white/8 p-4"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                          <span className="font-medium" style={{ color: cfg.accent }}>
                            {t.agents[item.agentId].name}
                          </span>
                          <span className="font-mono tabular-nums inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-semibold text-[#FAF9F5]">{item.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-300">{item.details}</p>

                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/8">
                          <div className="font-mono tabular-nums text-xs text-[#4ADE80]">
                            +{item.rewardRx} RX · +{item.rewardLp} LP
                            {item.rewardGems > 0 ? ` · +${item.rewardGems} Gems` : ''}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onRejectItem(item.id)}
                              className="min-h-[40px] px-3 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-neutral-300 transition-colors cursor-pointer"
                            >
                              {t.approvals.reject}
                            </button>
                            <button
                              type="button"
                              onClick={() => onApproveItem(item.id)}
                              className="min-h-[40px] px-3.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-xs font-semibold text-black inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {t.approvals.approve}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {resolvedApprovals.length > 0 && (
                <div className="pt-2">
                  <div className="divide-y divide-white/8 border-t border-white/8">
                    {resolvedApprovals.slice(0, 6).map((item) => (
                      <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <span className="text-neutral-400 truncate">{item.title}</span>
                        <span
                          className={`font-medium shrink-0 ${
                            item.status === 'approved' ? 'text-emerald-400' : 'text-neutral-500'
                          }`}
                        >
                          {item.status === 'approved' ? t.approvals.approved : t.approvals.rejected}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2B: UNIFIED RAXDEV SHOP & 7-DAY STREAK */}
          {tab === 'shop' && (
            <RaxdevShopPanel
              lang={lang}
              coins={player.coins}
              diamonds={player.gems}
              bridgeState={bridgeState}
              canClaimStreak={canClaimStreak}
              saveSlots={saveSlots}
              onClaimDailyStreak={onClaimDailyStreak}
              onBuyOrEquipItem={onBuyOrEquipShopItem}
              onSaveToSlot={onSaveToSlot}
              onLoadFromSlot={onLoadFromSlot}
            />
          )}

          {/* TAB 3: AGENT LOGS */}
          {tab === 'logs' && (
            <>
              {logs.length === 0 ? (
                <div className="py-10 text-center text-xs text-neutral-400">{t.logs.empty}</div>
              ) : (
                <div className="divide-y divide-white/8">
                  {logs.map((entry) => {
                    const cfg = AGENT_CONFIGS[entry.agentId];
                    return (
                      <div key={entry.id} className="py-3 first:pt-0">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold" style={{ color: cfg.accent }}>
                            {t.agents[entry.agentId].name}
                          </span>
                          <span className="font-mono tabular-nums text-neutral-500">
                            {formatRelativeTime(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#FAF9F5]">{entry.title}</p>
                        {entry.details && entry.details !== entry.title && (
                          <p className="mt-0.5 text-xs text-neutral-400 leading-relaxed whitespace-pre-wrap">
                            {entry.details}
                          </p>
                        )}
                        {(entry.rxDelta || entry.lpDelta || entry.gemsDelta) && (
                          <div className="mt-1.5 font-mono tabular-nums text-[11px] text-emerald-400">
                            {entry.rxDelta ? `+${formatCompact(entry.rxDelta, 1)} RX` : ''}
                            {entry.lpDelta ? ` · +${formatCompact(entry.lpDelta, 0)} LP` : ''}
                            {entry.gemsDelta ? ` · +${entry.gemsDelta} Gems` : ''}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 4: MONTHLY SEASONAL RXP LEADERBOARD & VIRTUAL REWARDS */}
          {tab === 'league' && (
            <>
              <section className="rounded-xl bg-[#14171C] border border-white/10 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#FAF9F5]">
                        {tierCopy.name}
                      </h3>
                      <p className="text-xs text-neutral-400">{tierCopy.perk}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-[11px] text-amber-300">
                      {lang === 'sl'
                        ? `Reset čez ${seasonInfo.daysLeft}d ${seasonInfo.hoursLeft}h`
                        : `Reset in ${seasonInfo.daysLeft}d ${seasonInfo.hoursLeft}h`}
                    </div>
                    <div className="text-lg font-bold text-[#4ADE80]">
                      #{playerRankEntry?.rank ?? 50} / 50
                    </div>
                  </div>
                </div>

                {/* Fairness note */}
                <div className="rounded-lg bg-black/40 border border-white/8 px-3 py-2 text-[11px] text-neutral-300 leading-relaxed">
                  {lang === 'sl'
                    ? 'Poštena sezonska pravila: 1. v mesecu se na 0 ponastavijo samo sezonske RXP točke. Tvoji RX kovanci, 💎 RAX Diamanti, nivoji robotkov, Trgovina in Prestige ostanejo trajni.'
                    : 'Fair seasonal reset: only monthly RXP resets to 0 on the 1st of each month. Your RX coins, 💎 RAX Diamonds, robot levels, Shop items & Prestige stay permanent.'}
                </div>

                {/* Top 3 + Lucky Draw Virtual Rewards */}
                <div className="pt-2 border-t border-white/8">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[#FAF9F5]">
                      {lang === 'sl'
                        ? `Mesečne virtualne nagrade (${seasonInfo.monthKey})`
                        : `Monthly Virtual Rewards (${seasonInfo.monthKey})`}
                    </span>
                    {weeklyPool && weeklyPool.playerPoolEur > 0 && (
                      <span className="font-mono text-[11px] text-neutral-400">
                        {t.league.prizePoolTitle}: €{weeklyPoolEur.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="rounded-lg bg-amber-400/12 border border-amber-400/35 p-2">
                      <div className="font-bold text-amber-300">#1</div>
                      <div className="font-mono text-white font-semibold mt-0.5">+50 💎</div>
                      <div className="text-[10px] text-amber-200 truncate">
                        👑 {lang === 'sl' ? 'CEO Meseca' : 'Monthly CEO'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2">
                      <div className="font-bold text-neutral-200">#2</div>
                      <div className="font-mono text-sky-300 font-semibold mt-0.5">+30 💎</div>
                      <div className="text-[10px] text-neutral-400 truncate">
                        {lang === 'sl' ? 'Srebrna krona' : 'Silver Crown'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] border border-white/10 p-2">
                      <div className="font-bold text-orange-300">#3</div>
                      <div className="font-mono text-sky-300 font-semibold mt-0.5">+15 💎</div>
                      <div className="text-[10px] text-neutral-400 truncate">
                        {lang === 'sl' ? 'Bronasti pokal' : 'Bronze Trophy'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/25 p-2">
                      <div className="font-bold text-emerald-300">
                        {lang === 'sl' ? 'Srečni žreb' : 'Lucky Draw'}
                      </div>
                      <div className="font-mono text-emerald-200 font-semibold mt-0.5">+10 💎</div>
                      <div className="text-[10px] text-neutral-400 truncate">
                        {lang === 'sl' ? '100+ RXP v mesecu' : '100+ RXP / month'}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Claimable Monthly RXP Milestones */}
              <section className="rounded-xl bg-[#14171C] border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <h3 className="font-semibold text-[#FAF9F5]">
                    {lang === 'sl'
                      ? 'Mesečni RXP mejniki (prevzemi takoj)'
                      : 'Monthly RXP Milestones (Claim Now)'}
                  </h3>
                  <span className="font-mono tabular-nums text-violet-300">
                    {formatCompact(player.leaguePoints, 0)} RXP
                  </span>
                </div>
                <div className="space-y-2">
                  {MONTHLY_SEASON_MILESTONES.map((ms) => {
                    const claimKey = `${seasonInfo.monthKey}:${ms.id}`;
                    const claimed = expansion.claimedSeasonMilestones.includes(claimKey);
                    const reached = player.leaguePoints >= ms.rxpRequired;
                    return (
                      <div
                        key={ms.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-black/35 border border-white/8 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#FAF9F5] truncate">
                            {lang === 'sl' ? ms.titleSl : ms.titleEn}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-400">
                            +{ms.diamonds} 💎 · +{formatCompact(ms.rx, 0)} RX
                          </div>
                        </div>
                        {claimed ? (
                          <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                            ✓ {lang === 'sl' ? 'Prevzeto' : 'Claimed'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!reached}
                            onClick={() => onClaimSeasonMilestone(ms)}
                            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                              reached
                                ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                                : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                            }`}
                          >
                            {reached
                              ? lang === 'sl'
                                ? 'Prevzemi'
                                : 'Claim'
                              : `${formatCompact(ms.rxpRequired, 0)} RXP`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 50-player Monthly RXP Standings */}
              <section>
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span>{t.league.promotionZone}</span>
                  <span className="font-mono">RXP</span>
                </div>
                <div className="divide-y divide-white/6 border-t border-white/8">
                  {leagueEntries.slice(0, 20).map((row) => (
                    <div
                      key={`${row.rank}-${row.username}`}
                      className={`py-2.5 px-2.5 flex items-center justify-between text-xs ${
                        row.isPlayer
                          ? 'bg-emerald-500/12 rounded-lg text-[#FAF9F5] font-semibold'
                          : 'text-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 font-mono tabular-nums ${
                            row.rank <= 3
                              ? 'text-amber-300 font-bold'
                              : row.rank <= 15
                                ? 'text-emerald-400'
                                : 'text-neutral-500'
                          }`}
                        >
                          #{row.rank}
                        </span>
                        <span className="truncate">
                          {row.isPlayer && PROFILE_BADGE_META[bridgeState.equippedBadge]?.icon
                            ? `${PROFILE_BADGE_META[bridgeState.equippedBadge].icon} `
                            : ''}
                          {row.username}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-violet-300">
                        {formatCompact(row.lp, 0)} RXP
                      </span>
                    </div>
                  ))}
                  {playerRankEntry && playerRankEntry.rank > 20 && (
                    <div className="py-2.5 px-2.5 mt-1 bg-emerald-500/14 rounded-lg flex items-center justify-between text-xs font-semibold text-[#FAF9F5]">
                      <div className="flex items-center gap-3">
                        <span className="w-6 font-mono tabular-nums text-emerald-400">
                          #{playerRankEntry.rank}
                        </span>
                        <span>{playerRankEntry.username}</span>
                      </div>
                      <span className="font-mono tabular-nums text-violet-300">
                        {formatCompact(playerRankEntry.lp, 0)} RXP
                      </span>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
