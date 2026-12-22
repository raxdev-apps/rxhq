import { rxInk } from '../theme/uiTheme';
import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  Crown,
  Factory,
  FastForward,
  Flame,
  Gem,
  HardHat,
  Layers,
  Lock,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  ThermometerSnowflake,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import wingWestRdImg from '../assets/images/rxhq_wing_west_rd_1797804931916.webp';
import wingEastCargoImg from '../assets/images/rxhq_wing_east_cargo_1797804930545.webp';
import wingSkyDeckImg from '../assets/images/rxhq_wing_skydeck_1797804932870.webp';
import bannerExpansionImg from '../assets/images/rxhq_banner_expansion_1797804926124.webp';
import bannerCityPlotsImg from '../assets/images/rxhq_banner_city_plots_1797851771024.webp';
import artFactoryCampusImg from '../assets/images/rxhq_art_factory_campus_1797806719380.webp';
import artLeagueArenaImg from '../assets/images/rxhq_art_league_arena_1797806717722.webp';
import { RxFrameCorners } from './RxProductArtwork';
import { formatCompact } from '../data/agents';
import {
  CITY_PLOT_CONFIGS,
  CITY_PLOT_ORDER,
  CONSTRUCTION_SPEEDUP_DIAMOND_COST,
  CONSTRUCTION_SPEEDUP_ENERGY_COST,
  MEGAPROJECT_STAGES,
  formatLongDuration,
  getResearchBonuses,
  type CityPlotKey,
  type PowerGridSummary,
} from '../data/economyV2';
import {
  CONSTRUCTION_CONFIGS,
  PHASE_COSTS,
  canUnlockCampus,
  canUnlockFactory,
  canUnlockSkyscraper,
  formatCountdownMmSs,
  getActiveConstructionJobs,
  getCampusBalance,
  getConstructionProgress,
  getCurrentPhaseNumber,
  getCurrentPhaseTitle,
  getExpansionGlobalMultiplier,
  getMaxBuilderCrews,
  getMiniRobotRatePerMin,
  getNextPrestigeMultiplier,
  getPrestigeDiamondReward,
  getScaledCost,
  getSpatialWingBonuses,
  getSpatialWingDurationSec,
  getSpatialWingUpgradeCost,
  getSpatialWingUpgradeRxCost,
  type ConstructionZoneKey,
  type ExpansionFocusKey,
  type ExpansionState,
} from '../data/expansionPhases';
import { getProductLabel, type ProductId } from '../data/productionMarket';
import type { AgentId, AgentState, Lang } from '../types/bothq';

export type ExpansionAction =
  | 'unlock_skyscraper'
  | 'buy_floor_marketing'
  | 'buy_floor_rnd'
  | 'buy_floor_serverRoom'
  | 'hire_engineer'
  | 'hire_manager'
  | 'unlock_factory'
  | 'buy_conveyor'
  | 'buy_printer3d'
  | 'buy_assemblyLine'
  | 'unlock_campus'
  | 'buy_coolingTower'
  | 'buy_solarPlant'
  | 'buy_quantumUnit'
  | 'upgrade_west_wing'
  | 'upgrade_east_wing'
  | 'upgrade_sky_deck'
  | 'build_plot_west_solar'
  | 'build_plot_south_logistics'
  | 'build_plot_east_refinery'
  | 'build_plot_north_rd_spire'
  | 'start_megaproject_stage';

interface ExpansionPanelProps {
  lang: Lang;
  coins: number; // mRX
  rxCoins?: number; // scarce RX
  diamonds: number;
  energy: number;
  nowMs: number;
  focusZone?: ExpansionFocusKey | null;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  powerGrid?: PowerGridSummary;
  inventory?: Record<ProductId, number>;
  onAction: (action: ExpansionAction) => void;
  onSpeedUpConstruction: (zone: ConstructionZoneKey, currency: 'diamonds' | 'energy') => void;
  onSpeedUpJob?: (jobId: string, currency: 'diamonds' | 'energy') => void;
  onOpenExchange?: () => void;
  onPrestigeReset: () => void;
  onLaunchShuttle?: () => void;
}

type PhaseTab = 'city' | 'wings' | 'p2' | 'p3' | 'p4' | 'p5';

function zoneToPhaseTab(zone: ExpansionFocusKey): PhaseTab {
  if (
    zone === 'west_solar' ||
    zone === 'south_logistics' ||
    zone === 'east_refinery' ||
    zone === 'north_rd_spire'
  ) {
    return 'city';
  }
  if (zone === 'westWing' || zone === 'eastWing' || zone === 'skyDeck') return 'wings';
  if (zone === 'skyscraper') return 'p2';
  if (zone === 'factory') return 'p3';
  return 'p4';
}

export const ExpansionPanel: React.FC<ExpansionPanelProps> = ({
  lang,
  coins,
  rxCoins = 0,
  diamonds,
  energy,
  nowMs,
  focusZone,
  agents,
  expansion,
  powerGrid,
  inventory,
  onAction,
  onSpeedUpConstruction,
  onSpeedUpJob,
  onOpenExchange,
  onPrestigeReset,
  onLaunchShuttle,
}) => {
  const currentPhase = getCurrentPhaseNumber(expansion);
  const [phaseTab, setPhaseTab] = useState<PhaseTab>(() => {
    if (focusZone) return zoneToPhaseTab(focusZone);
    return 'city';
  });
  useEffect(() => {
    if (focusZone) {
      setPhaseTab(zoneToPhaseTab(focusZone));
    }
  }, [focusZone]);
  const [confirmPrestige, setConfirmPrestige] = useState(false);

  const mults = getExpansionGlobalMultiplier(expansion);
  const rdBonuses = getResearchBonuses(expansion.research.completed);
  const maxCrews = getMaxBuilderCrews(expansion);
  const activeJobs = getActiveConstructionJobs(expansion);
  const hasFreeCrew = activeJobs.length < maxCrews;
  const isTargetBuilding = (targetKey: string) =>
    activeJobs.some((j) => j.targetKey === targetKey);

  const wingBonuses = getSpatialWingBonuses(expansion);
  const westCost = getSpatialWingUpgradeCost('westWing', expansion.westWingLevel ?? 0);
  const westRxCost = getSpatialWingUpgradeRxCost('westWing', expansion.westWingLevel ?? 0);
  const westDur = getSpatialWingDurationSec(
    'westWing',
    expansion.westWingLevel ?? 0,
    rdBonuses.buildTimeMultiplier
  );
  const eastCost = getSpatialWingUpgradeCost('eastWing', expansion.eastWingLevel ?? 0);
  const eastRxCost = getSpatialWingUpgradeRxCost('eastWing', expansion.eastWingLevel ?? 0);
  const eastDur = getSpatialWingDurationSec(
    'eastWing',
    expansion.eastWingLevel ?? 0,
    rdBonuses.buildTimeMultiplier
  );
  const skyCost = getSpatialWingUpgradeCost('skyDeck', expansion.skyDeckLevel ?? 0);
  const skyRxCost = getSpatialWingUpgradeRxCost('skyDeck', expansion.skyDeckLevel ?? 0);
  const skyDur = getSpatialWingDurationSec(
    'skyDeck',
    expansion.skyDeckLevel ?? 0,
    rdBonuses.buildTimeMultiplier
  );
  const skyReq = canUnlockSkyscraper(agents);
  const facReq = canUnlockFactory(expansion);
  const camReq = canUnlockCampus(expansion);
  const campusBal = getCampusBalance(expansion);
  const miniRate = getMiniRobotRatePerMin(expansion);

  const engineerCost = getScaledCost(PHASE_COSTS.engineerBase, expansion.hiredEngineers, 1.45);
  const managerCost = getScaledCost(PHASE_COSTS.managerBase, expansion.hiredManagers, 1.48);

  const conveyorCost = getScaledCost(PHASE_COSTS.conveyorBase, expansion.conveyors, 1.48);
  const printerCost = getScaledCost(PHASE_COSTS.printer3dBase, expansion.printers3d, 1.5);
  const assemblyCost = getScaledCost(PHASE_COSTS.assemblyLineBase, expansion.assemblyLines, 1.54);

  const coolingCost = getScaledCost(PHASE_COSTS.coolingTowerBase, expansion.coolingTowers, 1.48);
  const solarCost = getScaledCost(PHASE_COSTS.solarPlantBase, expansion.solarPlants, 1.48);
  const quantumCost = getScaledCost(PHASE_COSTS.quantumUnitBase, expansion.quantumUnits, 1.56);

  const nextPrestigeMult = getNextPrestigeMultiplier(expansion.prestigeCount);
  const prestigeDiamonds = getPrestigeDiamondReward(expansion, coins);
  const canPrestige = coins >= PHASE_COSTS.prestigeMinCoins;

  const skyBuild = getConstructionProgress(expansion.activeConstructions?.skyscraper, nowMs);
  const facBuild = getConstructionProgress(expansion.activeConstructions?.factory, nowMs);
  const camBuild = getConstructionProgress(expansion.activeConstructions?.campus, nowMs);

  const renderConstructionCard = (zone: ConstructionZoneKey) => {
    const cfg = CONSTRUCTION_CONFIGS[zone];
    const prog = getConstructionProgress(expansion.activeConstructions?.[zone], nowMs);
    const pct = Math.min(99, Math.max(1, Math.round(prog.progress * 100)));
    const canDiamond = diamonds >= cfg.diamondCost;
    const canEnergy = energy >= cfg.energyCost;

    return (
      <div className="rounded-xl bg-[#14171C] border border-amber-400/45 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                {lang === 'sl' ? '3D GRADBIŠČE AKTIVNO' : '3D CONSTRUCTION LIVE'}
              </div>
              <h3 className="font-display text-sm font-bold text-[#FAF9F5]">
                {lang === 'sl' ? cfg.labelSl : cfg.labelEn}
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                {lang === 'sl'
                  ? 'Mini žerjav in odri sestavljajo objekt v 3D kampusu.'
                  : 'Mini crane and scaffolding are assembling the wing on the 3D deck.'}
              </p>
            </div>
          </div>
          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-base font-bold text-amber-300">
              {formatCountdownMmSs(prog.remainingSec)}
            </div>
            <div className="text-[11px] text-neutral-400">{pct}%</div>
          </div>
        </div>

        {/* Live Progress Bar */}
        <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${Math.max(4, prog.progress * 100)}%` }}
          />
        </div>

        {/* Instant Speed-Up Options (RAX Diamonds or Energy) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!canDiamond}
            onClick={() => onSpeedUpConstruction(zone, 'diamonds')}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
              canDiamond
                ? 'rx-k-violet bg-sky-400 hover:bg-sky-300 text-black cursor-pointer'
                : 'bg-white/6 text-neutral-500 cursor-not-allowed'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <FastForward className="w-3.5 h-3.5" />
              {lang === 'sl' ? 'Takoj dokončaj' : 'Finish Instantly'}
            </span>
            <span className="font-mono font-bold tabular-nums">{cfg.diamondCost} 💎</span>
          </button>

          <button
            type="button"
            disabled={!canEnergy}
            onClick={() => onSpeedUpConstruction(zone, 'energy')}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
              canEnergy
                ? 'rx-k-blue bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                : 'bg-white/6 text-neutral-500 cursor-not-allowed'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              {lang === 'sl' ? 'Turbo pospešek' : 'Turbo Finish'}
            </span>
            <span className="font-mono font-bold tabular-nums">{cfg.energyCost} ⚡</span>
          </button>
        </div>
      </div>
    );
  };

  const tabs: Array<{
    id: PhaseTab;
    num: string;
    label: string;
    unlocked: boolean;
    building: boolean;
  }> = [
    {
      id: 'city',
      num: '4×',
      label: lang === 'sl' ? 'Parcele & Orbita' : 'City & Orbital',
      unlocked: true,
      building: activeJobs.some((j) => j.targetType === 'plot' || j.targetType === 'megaproject'),
    },
    {
      id: 'wings',
      num: '3D',
      label: lang === 'sl' ? 'Krila & Višina' : 'Wings & Sky',
      unlocked:
        (expansion.westWingLevel ?? 0) > 0 ||
        (expansion.eastWingLevel ?? 0) > 0 ||
        (expansion.skyDeckLevel ?? 0) > 0,
      building: activeJobs.some((j) => j.targetType === 'wing'),
    },
    {
      id: 'p2',
      num: 'F2',
      label: lang === 'sl' ? 'Stolpnica' : 'Skyscraper',
      unlocked: expansion.skyscraperUnlocked,
      building: !expansion.skyscraperUnlocked && skyBuild.active,
    },
    {
      id: 'p3',
      num: 'F3',
      label: lang === 'sl' ? 'Tovarna' : 'Factory',
      unlocked: expansion.factoryUnlocked,
      building: !expansion.factoryUnlocked && facBuild.active,
    },
    {
      id: 'p4',
      num: 'F4',
      label: lang === 'sl' ? 'Kampus' : 'Campus',
      unlocked: expansion.campusUnlocked,
      building: !expansion.campusUnlocked && camBuild.active,
    },
    {
      id: 'p5',
      num: 'F5',
      label: 'Prestige',
      unlocked: expansion.prestigeCount > 0 || canPrestige,
      building: false,
    },
  ];

  const plotActionMap: Record<CityPlotKey, ExpansionAction> = {
    west_solar: 'build_plot_west_solar',
    south_logistics: 'build_plot_south_logistics',
    east_refinery: 'build_plot_east_refinery',
    north_rd_spire: 'build_plot_north_rd_spire',
  };

  const nextMegaStage =
    (expansion.megaprojectStage ?? 0) < MEGAPROJECT_STAGES.length
      ? MEGAPROJECT_STAGES[expansion.megaprojectStage ?? 0]
      : null;
  const megaUnlocked = (expansion.cityPlots?.north_rd_spire ?? 0) >= 3;
  const megaBuilding = isTargetBuilding('megaproject');

  return (
    <div className="space-y-4">
      {/* RXHQ 2.0 Power Grid (MW OpEx) + Builder Crews Status Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {powerGrid && (
          <section
            className={`rxhq-obsidian-card rounded-xl p-3.5 space-y-2 border ${
              powerGrid.status === 'optimal'
                ? 'border-emerald-400/32'
                : powerGrid.status === 'strained'
                  ? 'border-amber-400/50'
                  : 'border-rose-400/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-stone-300 inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                {lang === 'sl' ? 'Elektro Omrežje HQ (OpEx)' : 'HQ Power Grid (OpEx)'}
              </span>
              <span
                className={`font-mono text-xs font-bold tabular-nums ${
                  powerGrid.status === 'optimal'
                    ? 'text-emerald-400'
                    : powerGrid.status === 'strained'
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                {powerGrid.efficiencyPct}% ({powerGrid.loadMw}/{powerGrid.supplyMw} MW)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  powerGrid.status === 'optimal'
                    ? 'bg-emerald-400'
                    : powerGrid.status === 'strained'
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, Math.round((powerGrid.loadMw / Math.max(1, powerGrid.supplyMw)) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-stone-400">
              {powerGrid.status === 'optimal'
                ? lang === 'sl'
                  ? `Stabilno napajanje (+${powerGrid.netMw} MW rezerve) · 100 % hitrost.`
                  : `Stable grid (+${powerGrid.netMw} MW spare) · 100% output.`
                : lang === 'sl'
                  ? 'Preobremenitev! Nadgradi Zahodno Solarno Polje ali razišči Pametno Omrežje.'
                  : 'Grid strained! Upgrade West Solar Park or research Smart Grid.'}
            </p>
          </section>
        )}

        <section className="rxhq-obsidian-card rounded-xl p-3.5 border-[#D6A85A]/30 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#E6BE73] inline-flex items-center gap-1.5">
              <HardHat className="w-3.5 h-3.5" />
              {lang === 'sl' ? 'Gradbene Ekipe (Čakalna vrsta)' : 'Builder Crews (Queue)'}
            </span>
            <span className="font-mono text-xs font-bold text-[#FAF6EF] tabular-nums">
              {activeJobs.length} / {maxCrews} {lang === 'sl' ? 'zasedenih' : 'busy'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-stone-400 gap-2">
            <span>
              {lang === 'sl'
                ? `Saldo: ${formatCompact(coins, 0)} mRX · ${formatCompact(rxCoins, 1)} RX`
                : `Wallet: ${formatCompact(coins, 0)} mRX · ${formatCompact(rxCoins, 1)} RX`}
            </span>
            {onOpenExchange && (
              <button
                type="button"
                onClick={onOpenExchange}
                className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer shrink-0"
              >
                {lang === 'sl' ? 'Menjalnica' : 'Exchange'}
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Active Unified Timed Construction Queue */}
      {activeJobs.length > 0 && (
        <section className="rxhq-obsidian-card rounded-2xl border-amber-400/45 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300 font-bold inline-flex items-center gap-1.5">
              <HardHat className="w-3.5 h-3.5" />
              {lang === 'sl' ? 'AKTIVNA 3D GRADBIŠČA (OFFLINE VARNO)' : 'ACTIVE 3D BUILDS (OFFLINE SAFE)'}
            </span>
            <span className="font-mono text-[10px] text-stone-400">
              {lang === 'sl' ? 'Pospešek: -15 min' : 'Speedup: -15 min'}
            </span>
          </div>
          <div className="space-y-2">
            {activeJobs.map((job) => {
              const prog = getConstructionProgress(job, nowMs);
              const pct = Math.min(99, Math.max(2, Math.round(prog.progress * 100)));
              const canEnergy = energy >= CONSTRUCTION_SPEEDUP_ENERGY_COST;
              const canDiamond = diamonds >= CONSTRUCTION_SPEEDUP_DIAMOND_COST;
              return (
                <div
                  key={job.id}
                  className="rounded-xl bg-black/45 border border-amber-400/25 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#FAF6EF] truncate">
                        {lang === 'sl' ? job.labelSl : job.labelEn}
                      </div>
                      <div className="text-[10px] font-mono text-stone-400">
                        {pct}% · {lang === 'sl' ? '3D žerjav deluje' : '3D crane active'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-xs font-bold text-amber-300 tabular-nums mr-1">
                        {formatLongDuration(prog.remainingSec)}
                      </span>
                      {onSpeedUpJob && (
                        <>
                          <button
                            type="button"
                            disabled={!canEnergy}
                            onClick={() => onSpeedUpJob(job.id, 'energy')}
                            className={`min-h-[30px] px-2 rounded-lg text-[10px] font-mono font-bold inline-flex items-center gap-1 ${
                              canEnergy
                                ? 'rx-k-blue bg-sky-400/20 hover:bg-sky-400/32 border border-sky-400/45 text-sky-200 cursor-pointer'
                                : 'bg-white/5 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            -15m ({CONSTRUCTION_SPEEDUP_ENERGY_COST}⚡)
                          </button>
                          <button
                            type="button"
                            disabled={!canDiamond}
                            onClick={() => onSpeedUpJob(job.id, 'diamonds')}
                            className={`min-h-[30px] px-2 rounded-lg text-[10px] font-mono font-bold inline-flex items-center gap-1 ${
                              canDiamond
                                ? 'rx-k-violet bg-violet-500/22 hover:bg-violet-500/35 border border-violet-400/45 text-violet-200 cursor-pointer'
                                : 'bg-white/5 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            <FastForward className="w-3 h-3" />
                            -15m ({CONSTRUCTION_SPEEDUP_DIAMOND_COST}💎)
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Phase Overview Header */}
      <section className="rounded-xl bg-[#14171C] border border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
              {getCurrentPhaseTitle(currentPhase, lang)}
            </div>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-display text-xl font-bold text-[#FAF9F5] font-mono tabular-nums">
                ×{mults.total.toFixed(2)}
              </span>
              <span className="text-xs text-neutral-400">
                {lang === 'sl' ? 'skupni aditivni bonus širitve HQ' : 'total additive HQ expansion bonus'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-right font-mono tabular-nums">
            <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/8">
              <div className="text-[10px] text-neutral-400">
                {lang === 'sl' ? 'Mini-boti' : 'Mini-Bots'}
              </div>
              <div className="text-sm font-bold text-sky-300">{expansion.miniRobotsBuilt}</div>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/25">
              <div className="text-[10px] text-amber-300">Prestige</div>
              <div className="text-sm font-bold text-amber-200">
                #{expansion.prestigeCount} (×{mults.prestigeMult.toFixed(2)})
              </div>
            </div>
          </div>
        </div>

        {/* Sub-breakdown strip */}
        <div className="mt-3 pt-3 border-t border-white/8 grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px] font-mono tabular-nums">
          <div className="text-neutral-400">
            {lang === 'sl' ? 'Parcele' : 'Plots'}:{' '}
            <span className="text-amber-300 font-semibold">×{mults.plotsMult.toFixed(2)}</span>
          </div>
          <div className="text-neutral-400">
            3D:{' '}
            <span className="text-amber-300 font-semibold">×{mults.wingsMult.toFixed(2)}</span>
          </div>
          <div className="text-neutral-400">
            F2:{' '}
            <span className="text-emerald-300 font-semibold">
              ×{mults.skyscraperMult.toFixed(2)}
            </span>
          </div>
          <div className="text-neutral-400">
            F3:{' '}
            <span className="text-sky-300 font-semibold">×{mults.factoryMult.toFixed(2)}</span>
          </div>
          <div className="text-neutral-400">
            F4:{' '}
            <span className="text-violet-300 font-semibold">×{mults.campusMult.toFixed(2)}</span>
          </div>
          <div className="text-neutral-400">
            R&amp;D/Orb:{' '}
            <span className="text-emerald-300 font-semibold">
              ×{(mults.researchMult + mults.megaprojectMult - 1).toFixed(2)}
            </span>
          </div>
        </div>
      </section>

      {/* Phase Navigation Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {tabs.map((item) => {
          const active = phaseTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPhaseTab(item.id);
                setConfirmPrestige(false);
              }}
              aria-pressed={active}
              className={`rx-seg min-h-[42px] px-2 rounded-xl border text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#22C55E] border-[#22C55E] text-black'
                  : item.building
                    ? 'bg-amber-400/14 border-amber-400/45 text-amber-200 hover:bg-amber-400/20'
                    : 'bg-[#16130F] border-amber-100/12 text-stone-300 hover:bg-white/8'
              }`}
            >
              <span className="font-mono text-[10px] opacity-80">{item.num}</span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* RXHQ 2.0: 4 EXTERIOR 3D CITY PLOTS & 5-STAGE ORBITAL MEGAPROJECT */}
      {phaseTab === 'city' && (
        <section className="space-y-4">
          {/* Warm Illustrated RAXDEV Tech City Hero Banner */}
          <div className="rxhq-obsidian-card relative rounded-2xl overflow-hidden border-[#D6A85A]/30">
            <RxFrameCorners sizeClass="w-2.5 h-2.5" />
            <div className="relative h-32 sm:h-36 overflow-hidden">
              <img
                src={bannerCityPlotsImg}
                alt={lang === 'sl' ? 'RAXDEV Tech City 3D parcele in orbitalni stolp' : 'RAXDEV Tech City 3D plots and orbital spire'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center opacity-82"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#110E0B] via-[#110E0B]/48 to-black/15" />
              <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#E6BE73]">
                    {lang === 'sl' ? 'ZUNANJA 3D OKOLICA · 4 PARCELE' : 'EXTERIOR 3D CAMPUS · 4 PLOTS'}
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF] tracking-tight">
                    {lang === 'sl' ? 'RAXDEV Tech City & Orbitalna Povezava' : 'RAXDEV Tech City & Orbital Link'}
                  </h3>
                </div>
                <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#110E0B]/80 border border-[#D6A85A]/30 text-emerald-300">
                  {lang === 'sl' ? 'Klikni parcele tudi v 3D svetu' : 'Also clickable in 3D world'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {CITY_PLOT_ORDER.map((plotKey) => {
              const cfg = CITY_PLOT_CONFIGS[plotKey];
              const curLvl = expansion.cityPlots?.[plotKey] ?? 0;
              const nextDef = curLvl < 3 ? cfg.levels[curLvl] : null;
              const buildingThis = isTargetBuilding(plotKey);
              const durationSec = nextDef
                ? Math.max(60, Math.round(nextDef.durationSec * rdBonuses.buildTimeMultiplier))
                : 0;
              const canAfford =
                Boolean(nextDef) &&
                !buildingThis &&
                hasFreeCrew &&
                coins >= (nextDef?.costMrx ?? 0) &&
                rxCoins >= (nextDef?.costRx ?? 0);

              return (
                <article
                  key={plotKey}
                  className={`rxhq-obsidian-card rounded-2xl p-4 flex flex-col justify-between gap-3 border ${
                    focusZone === plotKey
                      ? 'border-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.22)]'
                      : buildingThis
                        ? 'border-amber-400/55'
                        : 'border-[#D6A85A]/26'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div
                          className="font-mono text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: rxInk(cfg.accent) }}
                        >
                          {lang === 'sl' ? cfg.roleSl : cfg.roleEn}
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF] mt-0.5">
                          {lang === 'sl' ? cfg.nameSl : cfg.nameEn}
                        </h3>
                      </div>
                      <span
                        className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-black/50 border"
                        style={{ borderColor: `${cfg.accent}55`, color: rxInk(cfg.accent) }}
                      >
                        Lvl {curLvl}/3
                      </span>
                    </div>

                    <p className="text-xs text-stone-400 leading-relaxed">
                      {lang === 'sl' ? cfg.descSl : cfg.descEn}
                    </p>

                    <div className="space-y-1">
                      {cfg.levels.map((lvlDef) => {
                        const owned = curLvl >= lvlDef.level;
                        return (
                          <div
                            key={lvlDef.level}
                            className={`rounded-lg px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-2 ${
                              owned
                                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                                : 'bg-black/35 border-white/8 text-stone-400'
                            }`}
                          >
                            <span className="truncate">
                              L{lvlDef.level}: {lang === 'sl' ? lvlDef.benefitSl : lvlDef.benefitEn}
                            </span>
                            <span className="font-mono text-[10px] shrink-0">
                              {owned ? '✓' : formatLongDuration(lvlDef.durationSec)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-white/8">
                    {buildingThis ? (
                      <div className="min-h-[40px] rounded-xl bg-amber-400/14 border border-amber-400/45 flex items-center justify-center gap-2 text-xs font-bold text-amber-200">
                        <HardHat className="w-4 h-4" />
                        {lang === 'sl' ? '3D gradbišče v teku...' : '3D construction in progress...'}
                      </div>
                    ) : nextDef ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        data-rxtarget="plot"
                        onClick={() => onAction(plotActionMap[plotKey])}
                        className={`w-full min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
                          canAfford
                            ? 'rxhq-btn-emerald cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {!hasFreeCrew
                              ? lang === 'sl'
                                ? 'Vse ekipe zasedene'
                                : 'All crews busy'
                              : curLvl === 0
                                ? lang === 'sl'
                                  ? `Zgradi (${formatLongDuration(durationSec)})`
                                  : `Build (${formatLongDuration(durationSec)})`
                                : lang === 'sl'
                                  ? `Lvl ${curLvl + 1} (${formatLongDuration(durationSec)})`
                                  : `Lvl ${curLvl + 1} (${formatLongDuration(durationSec)})`}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums whitespace-nowrap">
                          {formatCompact(nextDef.costMrx, 0)} mRX
                          {nextDef.costRx > 0 ? ` + ${nextDef.costRx} RX` : ''}
                        </span>
                      </button>
                    ) : (
                      <div className="min-h-[40px] rounded-xl bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        {lang === 'sl' ? 'Parcela Lvl 3 zaključena' : 'Plot Lvl 3 Complete'}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* 5-Stage Orbital Megaproject */}
          <div className="rxhq-obsidian-card rounded-2xl border-violet-400/40 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-500/18 border border-violet-400/45 flex items-center justify-center text-violet-300 shrink-0">
                  <Rocket className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300 font-bold">
                    {lang === 'sl' ? '5-FAZNI END-GAME MEGAPROJEKT' : '5-STAGE END-GAME MEGAPROJECT'}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                    {lang === 'sl' ? 'RAXDEV Orbitalna Povezava' : 'RAXDEV Orbital Link Spire'}
                  </h3>
                </div>
              </div>
              <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-violet-500/16 border border-violet-400/40 text-violet-200">
                {expansion.megaprojectStage ?? 0} / 5
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {MEGAPROJECT_STAGES.map((st) => {
                const done = (expansion.megaprojectStage ?? 0) >= st.stage;
                return (
                  <div
                    key={st.stage}
                    className={`rounded-lg px-2 py-1.5 border text-center font-mono text-[10px] font-bold ${
                      done
                        ? 'bg-violet-500/24 border-violet-400/60 text-violet-100'
                        : 'bg-black/40 border-white/8 text-stone-500'
                    }`}
                  >
                    F{st.stage} {done ? '✓' : ''}
                  </div>
                );
              })}
            </div>

            {nextMegaStage ? (
              <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#FAF6EF]">
                      {lang === 'sl' ? nextMegaStage.titleSl : nextMegaStage.titleEn}
                    </div>
                    <div className="text-[11px] text-emerald-300 mt-0.5">
                      {lang === 'sl' ? nextMegaStage.bonusSl : nextMegaStage.bonusEn}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-amber-300">
                    <Clock className="w-3 h-3 inline mr-1" />
                    {formatLongDuration(
                      Math.max(60, Math.round(nextMegaStage.durationSec * rdBonuses.buildTimeMultiplier))
                    )}
                  </span>
                </div>

                {!megaUnlocked ? (
                  <div className="text-xs text-amber-300 font-medium flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    {lang === 'sl'
                      ? 'Pogoj: Nadgradi Severni R&D Park na Lvl 3.'
                      : 'Requirement: Upgrade North R&D Spire Park to Lvl 3.'}
                  </div>
                ) : megaBuilding ? (
                  <div className="min-h-[40px] rounded-xl bg-amber-400/14 border border-amber-400/45 flex items-center justify-center gap-2 text-xs font-bold text-amber-200">
                    <HardHat className="w-4 h-4" />
                    {lang === 'sl' ? 'Orbitalna faza se gradi...' : 'Orbital stage building...'}
                  </div>
                ) : (
                  (() => {
                    const ownedProd = Math.floor(inventory?.[nextMegaStage.requiredProductId] ?? 0);
                    const hasProd = ownedProd >= nextMegaStage.requiredProductQty;
                    const canStart =
                      hasFreeCrew &&
                      coins >= nextMegaStage.costMrx &&
                      rxCoins >= nextMegaStage.costRx &&
                      hasProd;
                    return (
                      <div className="space-y-2">
                        <div className="text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 text-stone-300">
                          <span>
                            {lang === 'sl' ? 'Potrebna dobava:' : 'Required cargo:'}{' '}
                            <strong className={hasProd ? 'text-emerald-400' : 'text-amber-300'}>
                              {ownedProd}/{nextMegaStage.requiredProductQty}{' '}
                              {getProductLabel(nextMegaStage.requiredProductId, lang)}
                            </strong>
                          </span>
                          <span>
                            {formatCompact(nextMegaStage.costMrx, 0)} mRX + {nextMegaStage.costRx} RX
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={!canStart}
                          onClick={() => onAction('start_megaproject_stage')}
                          className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-bold flex items-center justify-between ${
                            canStart
                              ? 'rxhq-btn-brass cursor-pointer'
                              : 'bg-white/6 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          <span>
                            {lang === 'sl'
                              ? `Začni Orbitalno Fazo ${nextMegaStage.stage}`
                              : `Start Orbital Stage ${nextMegaStage.stage}`}
                          </span>
                          <span className="font-mono">
                            {formatCompact(nextMegaStage.costMrx, 0)} mRX + {nextMegaStage.costRx} RX
                          </span>
                        </button>
                      </div>
                    );
                  })()
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-violet-500/14 border border-violet-400/45 p-3 text-xs font-bold text-violet-200 flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                {lang === 'sl'
                  ? 'RAXDEV Orbitalni Svetilnik žari v 3D nebu!'
                  : 'RAXDEV Orbital Beacon is shining in the 3D sky!'}
              </div>
            )}
          </div>
        </section>
      )}

      {/* KORAK 8C + 9: 3D SPATIAL WINGS — 3-COLUMN ILLUMINATED ARCHITECTURAL SHOWCASE */}
      {phaseTab === 'wings' && (
        <section className="space-y-4">
          {/* Active Spatial Bonuses Summary */}
          <div className="rxhq-obsidian-card rounded-xl p-3.5 grid grid-cols-3 gap-3 text-xs font-mono tabular-nums border-[#D6A85A]/28">
            <div>
              <div className="text-[10px] text-stone-400 font-sans">
                {lang === 'sl' ? 'Hitrost proizvodnje' : 'Crafting Speed'}
              </div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-emerald-400">
                ×{wingBonuses.productionSpeedMult.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400 font-sans">
                {lang === 'sl' ? 'Prodajna marža' : 'Sales Margin'}
              </div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-amber-300">
                ×{wingBonuses.salesMarginMult.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400 font-sans">
                {lang === 'sl' ? 'Dodatno skladišče' : 'Extra Storage'}
              </div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-sky-300">
                +{wingBonuses.extraWarehouseSlots}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. LEFT WING: ENERGY & R&D COMPLEX */}
            <article
              className={`rxhq-obsidian-card rounded-2xl overflow-hidden flex flex-col justify-between ${
                focusZone === 'westWing'
                  ? 'border-emerald-400/75 shadow-[0_0_28px_rgba(52,211,153,0.22)]'
                  : 'border-emerald-400/32'
              }`}
            >
              <div>
                {/* Architectural 3D Wing Artwork Header */}
                <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#0E0C0A]">
                  <img
                    src={wingWestRdImg}
                    alt={lang === 'sl' ? 'Energijski & R&D Kompleks' : 'Energy & R&D Complex'}
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105 select-none"
                    draggable={false}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.35 + var(--rx-veil, 0))) 55%, rgb(var(--rx-base, 17 14 11) / calc(0.98 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#110E0B]/88 border border-emerald-400/40 text-[11px] font-mono font-bold text-emerald-300">
                    <Zap className="w-3.5 h-3.5" />
                    <span>T{expansion.westWingLevel ?? 0}/3</span>
                  </div>
                </div>

                <div className="p-4 pt-2 space-y-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                      {lang === 'sl' ? 'Levo 3D krilo' : 'West 3D Wing'}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#FAF6EF] leading-snug">
                      {lang === 'sl' ? 'Energijski & R&D Kompleks' : 'Energy & R&D Complex'}
                    </h3>
                    <p className="mt-1 text-xs text-stone-400 leading-relaxed">
                      {lang === 'sl'
                        ? 'Plazemsko jedro, R&D laboratorij in dvojni vetrni turbini za močan pospešek proizvodnje.'
                        : 'Plasma fusion core, R&D lab, and twin wind turbines for faster production lines.'}
                    </p>
                  </div>

                  {/* Tier Ladder */}
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      { t: 1, sl: 'Plazma jedro & R&D', en: 'Plasma Core & R&D' },
                      { t: 2, sl: 'Turbini & Solarni park', en: 'Turbines & Solar Park' },
                      { t: 3, sl: 'Super-klaster krona', en: 'Super-Cluster Crown' },
                    ].map((tier) => {
                      const owned = (expansion.westWingLevel ?? 0) >= tier.t;
                      return (
                        <div
                          key={tier.t}
                          className={`rounded-lg px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                            owned
                              ? 'bg-emerald-500/14 border-emerald-400/40 text-emerald-200'
                              : 'bg-black/35 border-white/8 text-stone-500'
                          }`}
                        >
                          <span className="truncate font-medium">
                            {lang === 'sl' ? tier.sl : tier.en}
                          </span>
                          <span className="font-mono text-[10px] shrink-0">
                            {owned ? '✓' : `T${tier.t}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 space-y-2.5 border-t border-white/8">
                <div className="text-[11px] text-stone-300 font-mono tabular-nums flex items-center justify-between">
                  <span className="text-emerald-400 font-semibold">
                    +{wingBonuses.westBonusPct}% HQ RX
                  </span>
                  <span>
                    +{(expansion.westWingLevel ?? 0) * 25}%{' '}
                    {lang === 'sl' ? 'proizvodnja' : 'craft'}
                  </span>
                </div>
                {isTargetBuilding('westWing') ? (
                  <div className="min-h-[42px] rounded-xl bg-amber-400/14 border border-amber-400/45 flex items-center justify-center gap-1.5 text-xs text-amber-200 font-bold">
                    <HardHat className="w-4 h-4" />
                    {lang === 'sl' ? 'V gradnji...' : 'Building...'}
                  </div>
                ) : westCost !== null ? (
                  <button
                    type="button"
                    disabled={!hasFreeCrew || coins < westCost || rxCoins < westRxCost}
                    onClick={() => onAction('upgrade_west_wing')}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 whitespace-nowrap ${
                      hasFreeCrew && coins >= westCost && rxCoins >= westRxCost
                        ? 'rxhq-btn-emerald cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {!hasFreeCrew
                        ? lang === 'sl'
                          ? 'Ekipe zasedene'
                          : 'Crews busy'
                        : `${(expansion.westWingLevel ?? 0) === 0 ? (lang === 'sl' ? 'Zgradi' : 'Build') : `T${(expansion.westWingLevel ?? 0) + 1}`} · ${formatLongDuration(westDur)}`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatCompact(westCost, 0)}m{westRxCost > 0 ? `+${westRxCost}RX` : ''}
                    </span>
                  </button>
                ) : (
                  <div className="min-h-[42px] rounded-xl bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-center gap-1.5 text-xs text-emerald-300 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    {lang === 'sl' ? 'Maksimalno zgrajeno' : 'Maxed Out'}
                  </div>
                )}
              </div>
            </article>

            {/* 2. RIGHT WING: LOGISTICS & SALES TERMINAL + CARGO SHUTTLE */}
            <article
              className={`rxhq-obsidian-card rounded-2xl overflow-hidden flex flex-col justify-between ${
                focusZone === 'eastWing'
                  ? 'border-sky-400/75 shadow-[0_0_28px_rgba(56,189,248,0.24)]'
                  : 'border-sky-400/32'
              }`}
            >
              <div>
                <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#0E0C0A]">
                  <img
                    src={wingEastCargoImg}
                    alt={
                      lang === 'sl'
                        ? 'Logistični Terminal & Tovorna Ladja'
                        : 'Logistics Terminal & Cargo Shuttle'
                    }
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105 select-none"
                    draggable={false}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.35 + var(--rx-veil, 0))) 55%, rgb(var(--rx-base, 17 14 11) / calc(0.98 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#110E0B]/88 border border-sky-400/45 text-[11px] font-mono font-bold text-sky-300">
                    <Rocket className="w-3.5 h-3.5" />
                    <span>T{expansion.eastWingLevel ?? 0}/3</span>
                  </div>
                  {(expansion.eastWingLevel ?? 0) >= 1 && onLaunchShuttle && (
                    <button
                      type="button"
                      onClick={onLaunchShuttle}
                      className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-amber-400/90 hover:bg-amber-300 text-black text-[11px] font-bold inline-flex items-center gap-1 shadow-lg transition-colors cursor-pointer"
                    >
                      <Rocket className="w-3 h-3" />
                      <span>{lang === 'sl' ? 'Vzlet' : 'Launch'}</span>
                    </button>
                  )}
                </div>

                <div className="p-4 pt-2 space-y-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-sky-400">
                      {lang === 'sl' ? 'Desno 3D krilo' : 'East 3D Wing'}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#FAF6EF] leading-snug">
                      {lang === 'sl'
                        ? 'Logistični Terminal & Ladja'
                        : 'Logistics Terminal & Shuttle'}
                    </h3>
                    <p className="mt-1 text-xs text-stone-400 leading-relaxed">
                      {lang === 'sl'
                        ? 'Avtomatski regali z zalogo, lansirna ploščad in tovorna ladja, ki vzleti ob prodaji.'
                        : 'Live warehouse racks, launch pad, and an animated cargo shuttle on shipments.'}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    {[
                      { t: 1, sl: 'Skladišče & Ladja', en: 'Warehouse & Shuttle' },
                      { t: 2, sl: 'Mostni žerjav +60', en: 'Gantry Crane +60' },
                      { t: 3, sl: 'Nadzorni stolp +60', en: 'Control Tower +60' },
                    ].map((tier) => {
                      const owned = (expansion.eastWingLevel ?? 0) >= tier.t;
                      return (
                        <div
                          key={tier.t}
                          className={`rounded-lg px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                            owned
                              ? 'bg-sky-500/14 border-sky-400/40 text-sky-200'
                              : 'bg-black/35 border-white/8 text-stone-500'
                          }`}
                        >
                          <span className="truncate font-medium">
                            {lang === 'sl' ? tier.sl : tier.en}
                          </span>
                          <span className="font-mono text-[10px] shrink-0">
                            {owned ? '✓' : `T${tier.t}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 space-y-2.5 border-t border-white/8">
                <div className="text-[11px] text-stone-300 font-mono tabular-nums flex items-center justify-between">
                  <span className="text-sky-300 font-semibold">
                    +{wingBonuses.extraWarehouseSlots} {lang === 'sl' ? 'mest' : 'cap'}
                  </span>
                  <span>
                    +{(expansion.eastWingLevel ?? 0) * 25}%{' '}
                    {lang === 'sl' ? 'prodaja' : 'sales'}
                  </span>
                </div>
                {isTargetBuilding('eastWing') ? (
                  <div className="min-h-[42px] rounded-xl bg-amber-400/14 border border-amber-400/45 flex items-center justify-center gap-1.5 text-xs text-amber-200 font-bold">
                    <HardHat className="w-4 h-4" />
                    {lang === 'sl' ? 'V gradnji...' : 'Building...'}
                  </div>
                ) : eastCost !== null ? (
                  <button
                    type="button"
                    disabled={!hasFreeCrew || coins < eastCost || rxCoins < eastRxCost}
                    onClick={() => onAction('upgrade_east_wing')}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                      hasFreeCrew && coins >= eastCost && rxCoins >= eastRxCost
                        ? 'rxhq-btn-emerald bg-gradient-to-b from-sky-300 to-sky-500 hover:brightness-110 text-[#04141f] shadow-[0_6px_18px_rgba(56,189,248,0.3)] cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {!hasFreeCrew
                        ? lang === 'sl'
                          ? 'Ekipe zasedene'
                          : 'Crews busy'
                        : `${(expansion.eastWingLevel ?? 0) === 0 ? (lang === 'sl' ? 'Zgradi' : 'Build') : `T${(expansion.eastWingLevel ?? 0) + 1}`} · ${formatLongDuration(eastDur)}`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatCompact(eastCost, 0)}m{eastRxCost > 0 ? `+${eastRxCost}RX` : ''}
                    </span>
                  </button>
                ) : (
                  <div className="min-h-[42px] rounded-xl bg-sky-500/12 border border-sky-400/35 flex items-center justify-center gap-1.5 text-xs text-sky-300 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    {lang === 'sl' ? 'Maksimalno zgrajeno' : 'Maxed Out'}
                  </div>
                )}
              </div>
            </article>

            {/* 3. VERTICAL EXPANSION: SKY-DECK UPPER FLOORS */}
            <article
              className={`rxhq-obsidian-card rounded-2xl overflow-hidden flex flex-col justify-between ${
                focusZone === 'skyDeck'
                  ? 'border-amber-400/80 shadow-[0_0_28px_rgba(251,191,36,0.26)]'
                  : 'border-[#D6A85A]/45'
              }`}
            >
              <div>
                <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#0E0C0A]">
                  <img
                    src={wingSkyDeckImg}
                    alt={lang === 'sl' ? 'Sky-Deck Nadstropja' : 'Sky-Deck Upper Floors'}
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105 select-none"
                    draggable={false}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.35 + var(--rx-veil, 0))) 55%, rgb(var(--rx-base, 17 14 11) / calc(0.98 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#110E0B]/88 border border-amber-400/45 text-[11px] font-mono font-bold text-amber-300">
                    <Layers className="w-3.5 h-3.5" />
                    <span>L{expansion.skyDeckLevel ?? 0}/3</span>
                  </div>
                </div>

                <div className="p-4 pt-2 space-y-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#E6BE73]">
                      {lang === 'sl' ? 'Širitev v višino' : 'Vertical Sky-Deck'}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#FAF6EF] leading-snug">
                      {lang === 'sl'
                        ? 'Sky-Deck & Steklena Dvigala'
                        : 'Sky-Deck & Glass Elevators'}
                    </h3>
                    <p className="mt-1 text-xs text-stone-400 leading-relaxed">
                      {lang === 'sl'
                        ? 'Do 3 panoramska nadstropja s steklenimi dvigali, hologramom in Apex krono nad pisarnami.'
                        : 'Up to 3 cantilevered glass floors with live elevators, hologram, and apex crown.'}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    {[
                      { t: 1, sl: '1. Sky-Bridge & Dvigala', en: '1F Sky-Bridge & Lifts' },
                      { t: 2, sl: '2. Komandni Hologram', en: '2F Command Hologram' },
                      { t: 3, sl: '3. Apex Penthouse', en: '3F Apex Penthouse' },
                    ].map((tier) => {
                      const owned = (expansion.skyDeckLevel ?? 0) >= tier.t;
                      return (
                        <div
                          key={tier.t}
                          className={`rounded-lg px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                            owned
                              ? 'bg-amber-400/14 border-amber-400/42 text-amber-200'
                              : 'bg-black/35 border-white/8 text-stone-500'
                          }`}
                        >
                          <span className="truncate font-medium">
                            {lang === 'sl' ? tier.sl : tier.en}
                          </span>
                          <span className="font-mono text-[10px] shrink-0">
                            {owned ? '✓' : `L${tier.t}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 space-y-2.5 border-t border-white/8">
                <div className="text-[11px] text-stone-300 font-mono tabular-nums flex items-center justify-between">
                  <span className="text-amber-300 font-semibold">
                    +{wingBonuses.skyBonusPct}% HQ RX
                  </span>
                  <span>
                    +{(expansion.skyDeckLevel ?? 0) * 15}%{' '}
                    {lang === 'sl' ? 'proizvodnja' : 'craft'}
                  </span>
                </div>
                {isTargetBuilding('skyDeck') ? (
                  <div className="min-h-[42px] rounded-xl bg-amber-400/14 border border-amber-400/45 flex items-center justify-center gap-1.5 text-xs text-amber-200 font-bold">
                    <HardHat className="w-4 h-4" />
                    {lang === 'sl' ? 'V gradnji...' : 'Building...'}
                  </div>
                ) : skyCost !== null ? (
                  <button
                    type="button"
                    disabled={!hasFreeCrew || coins < skyCost || rxCoins < skyRxCost}
                    onClick={() => onAction('upgrade_sky_deck')}
                    className={`w-full min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 whitespace-nowrap ${
                      hasFreeCrew && coins >= skyCost && rxCoins >= skyRxCost
                        ? 'rxhq-btn-brass cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {!hasFreeCrew
                        ? lang === 'sl'
                          ? 'Ekipe zasedene'
                          : 'Crews busy'
                        : `${(expansion.skyDeckLevel ?? 0) === 0 ? '1F' : `${(expansion.skyDeckLevel ?? 0) + 1}F`} · ${formatLongDuration(skyDur)}`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatCompact(skyCost, 0)}m{skyRxCost > 0 ? `+${skyRxCost}RX` : ''}
                    </span>
                  </button>
                ) : (
                  <div className="min-h-[42px] rounded-xl bg-amber-400/12 border border-amber-400/38 flex items-center justify-center gap-1.5 text-xs text-amber-300 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    {lang === 'sl' ? 'Vsa 3 nadstropja zgrajena' : 'All 3 Floors Built'}
                  </div>
                )}
              </div>
            </article>
          </div>
        </section>
      )}

      {/* PHASE 2: RAXDEV SKYSCRAPER */}
      {phaseTab === 'p2' && (
        <section className="space-y-3">
          {!expansion.skyscraperUnlocked ? (
            skyBuild.active ? (
              renderConstructionCard('skyscraper')
            ) : (
              <div className="rxhq-obsidian-card relative rounded-2xl border-[#D6A85A]/35 overflow-hidden">
                <RxFrameCorners sizeClass="w-2.5 h-2.5" />
                <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-[#D6A85A]/22">
                  <img
                    src={bannerExpansionImg}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover object-center opacity-85"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.94 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E6BE73] font-semibold">
                      {lang === 'sl' ? 'FAZA 2 · SEVERNA STOLPNICA' : 'PHASE 2 · NORTH SKYSCRAPER'}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-emerald-300 bg-[#110E0B]/85 border border-emerald-400/35 px-2.5 py-0.5 rounded-lg">
                      +60% · +20% / staff
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                        {lang === 'sl'
                          ? 'Faza 2: RAXDEV Stolpnica'
                          : 'Phase 2: RAXDEV Skyscraper'}
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                        {lang === 'sl'
                          ? 'Odkleni nadstropja (Marketing, R&D, Strežniška soba) in najemaj inženirje ter menedžerje za +20 % pasivnega bonusa na osebo.'
                          : 'Unlock new floors (Marketing, R&D, Server Room) and hire engineers & managers for +20% passive bonus each.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/40 border border-[#D6A85A]/20">
                    <span className="text-stone-300">
                      {lang === 'sl'
                        ? 'Pogoj: Vseh 6 robotkov na Lvl 5+'
                        : 'Requirement: All 6 robots at Lvl 5+'}
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        skyReq.ready ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {skyReq.unlockedAtLvl5}/6
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={
                      !hasFreeCrew ||
                      !skyReq.ready ||
                      coins < PHASE_COSTS.skyscraperUnlock ||
                      rxCoins < PHASE_COSTS.skyscraperUnlockRx
                    }
                    onClick={() => onAction('unlock_skyscraper')}
                    className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                      hasFreeCrew &&
                      skyReq.ready &&
                      coins >= PHASE_COSTS.skyscraperUnlock &&
                      rxCoins >= PHASE_COSTS.skyscraperUnlockRx
                        ? 'rxhq-btn-emerald cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {skyReq.ready ? <Sparkles className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      {!hasFreeCrew
                        ? lang === 'sl'
                          ? 'Vse ekipe zasedene'
                          : 'All crews busy'
                        : lang === 'sl'
                          ? 'Začni gradnjo Stolpnice'
                          : 'Start Skyscraper Build'}
                    </span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 opacity-80">
                        <Clock className="w-3 h-3" />
                        {formatCountdownMmSs(CONSTRUCTION_CONFIGS.skyscraper.durationSec)}
                      </span>
                      <span>
                        {formatCompact(PHASE_COSTS.skyscraperUnlock, 1)} mRX + {PHASE_COSTS.skyscraperUnlockRx} RX
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <>
              {/* Floors */}
              <div className="rxhq-obsidian-card relative rounded-2xl border-[#D6A85A]/30 overflow-hidden">
                <RxFrameCorners sizeClass="w-2.5 h-2.5" />
                <div className="relative h-24 w-full overflow-hidden border-b border-[#D6A85A]/20">
                  <img
                    src={bannerExpansionImg}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover object-center opacity-75"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(95deg, rgb(var(--rx-base, 17 14 11) / calc(0.95 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.68 + var(--rx-veil, 0))) 55%, rgb(var(--rx-base, 17 14 11) / calc(0.35 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="relative z-10 h-full px-4 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6BE73]">
                        {lang === 'sl' ? 'RAXDEV STOLPNICA AKTIVNA' : 'RAXDEV SKYSCRAPER ONLINE'}
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                        {lang === 'sl' ? 'Nadstropja Stolpnice' : 'Skyscraper Floors'}
                      </h3>
                    </div>
                    <Building2 className="w-6 h-6 text-[#E6BE73]/85" />
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  {[
                    {
                      key: 'marketing' as const,
                      action: 'buy_floor_marketing' as ExpansionAction,
                      owned: expansion.floors.marketing,
                      cost: PHASE_COSTS.floorMarketing,
                      title: lang === 'sl' ? 'Marketing nadstropje' : 'Marketing Floor',
                      perk: lang === 'sl' ? '+15 % globalni RX & RXP' : '+15% global RX & RXP',
                    },
                    {
                      key: 'rnd' as const,
                      action: 'buy_floor_rnd' as ExpansionAction,
                      owned: expansion.floors.rnd,
                      cost: PHASE_COSTS.floorRnd,
                      title: lang === 'sl' ? 'R&D Laboratorij' : 'R&D Laboratory',
                      perk: lang === 'sl' ? '+20 % globalni RX & RXP' : '+20% global RX & RXP',
                    },
                    {
                      key: 'serverRoom' as const,
                      action: 'buy_floor_serverRoom' as ExpansionAction,
                      owned: expansion.floors.serverRoom,
                      cost: PHASE_COSTS.floorServerRoom,
                      title: lang === 'sl' ? 'Strežniška soba' : 'Server Room',
                      perk: lang === 'sl' ? '+25 % globalni RX & RXP' : '+25% global RX & RXP',
                    },
                  ].map((fl) => {
                    const canBuy = !fl.owned && coins >= fl.cost;
                    return (
                      <div
                        key={fl.key}
                        className="flex items-center justify-between gap-3 py-2 border-t border-white/8 first:border-t-0 first:pt-0"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#FAF6EF]">{fl.title}</div>
                          <div className="text-xs text-emerald-400">{fl.perk}</div>
                        </div>
                        {fl.owned ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            {lang === 'sl' ? 'Zgrajeno' : 'Built'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onAction(fl.action)}
                            className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-bold transition-colors ${
                              canBuy
                                ? 'rxhq-btn-emerald cursor-pointer'
                                : 'bg-white/6 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            {formatCompact(fl.cost, 1)} mRX
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hiring Engineers & Managers (+20% passive bonus each) */}
              <div className="rxhq-obsidian-card rounded-2xl border-[#D6A85A]/25 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-300 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    {lang === 'sl' ? 'Najemanje kadra (+20 % / osebo)' : 'Hire Staff (+20% each)'}
                  </h3>
                  <span className="font-mono text-xs text-emerald-300">
                    +{Math.round((expansion.hiredEngineers + expansion.hiredManagers) * 20)}%
                  </span>
                </div>

                {[
                  {
                    id: 'eng',
                    action: 'hire_engineer' as ExpansionAction,
                    count: expansion.hiredEngineers,
                    cost: engineerCost,
                    title: lang === 'sl' ? 'AI Inženir' : 'AI Engineer',
                    desc: lang === 'sl' ? '+20 % pasivni bonus za cel HQ' : '+20% passive bonus for all HQ',
                  },
                  {
                    id: 'mgr',
                    action: 'hire_manager' as ExpansionAction,
                    count: expansion.hiredManagers,
                    cost: managerCost,
                    title: lang === 'sl' ? 'Operativni Menedžer' : 'Operations Manager',
                    desc: lang === 'sl' ? '+20 % pasivni bonus + koordinacija' : '+20% passive bonus + coordination',
                  },
                ].map((staff) => {
                  const canBuy = coins >= staff.cost;
                  return (
                    <div
                      key={staff.id}
                      className="flex items-center justify-between gap-3 py-2 border-t border-white/8"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#FAF6EF]">
                          {staff.title}{' '}
                          <span className="font-mono text-xs text-emerald-400">×{staff.count}</span>
                        </div>
                        <div className="text-xs text-stone-400">{staff.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onAction(staff.action)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap ${
                          canBuy
                            ? 'rxhq-btn-emerald cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {formatCompact(staff.cost, 1)} mRX
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* PHASE 3: ROBOT FACTORY */}
      {phaseTab === 'p3' && (
        <section className="space-y-3">
          {!expansion.factoryUnlocked ? (
            facBuild.active ? (
              renderConstructionCard('factory')
            ) : (
              <div className="rxhq-obsidian-card relative rounded-2xl border-sky-400/35 overflow-hidden">
                <RxFrameCorners sizeClass="w-2.5 h-2.5" />
                <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-[#D6A85A]/22">
                  <img
                    src={artFactoryCampusImg}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover object-center opacity-85"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.94 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-sky-300 font-semibold">
                      {lang === 'sl' ? 'FAZA 3 · MONTAŽNA TOVARNA' : 'PHASE 3 · ASSEMBLY FACTORY'}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#E6BE73] bg-[#110E0B]/85 border border-[#D6A85A]/35 px-2.5 py-0.5 rounded-lg">
                      {lang === 'sl' ? 'Do +250% Mini-Boti' : 'Up to +250% Mini-Bots'}
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
                      <Factory className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                        {lang === 'sl' ? 'Faza 3: Tovarna robotkov' : 'Phase 3: Robot Factory'}
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                        {lang === 'sl'
                          ? 'Postavi tekoče trakove, 3D tiskalnike in montažne linije. Tovarna samodejno izdeluje mini-robotke, ki se vozijo po 3D RXHQ hodniku in višajo proizvodnjo!'
                          : 'Deploy conveyors, 3D printers, and assembly lines. The factory automatically builds mini-robots that patrol your 3D RXHQ hallway and boost output!'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/40 border border-[#D6A85A]/20">
                    <span className="text-stone-300">
                      {lang === 'sl'
                        ? 'Pogoj: Stolpnica + vsaj 1 nadstropje + 2 zaposlena'
                        : 'Req: Skyscraper + 1 floor + 2 hired staff'}
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        facReq.ready ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {facReq.floorsCount}/1 · {facReq.staffCount}/2
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={
                      !hasFreeCrew ||
                      !facReq.ready ||
                      coins < PHASE_COSTS.factoryUnlock ||
                      rxCoins < PHASE_COSTS.factoryUnlockRx
                    }
                    onClick={() => onAction('unlock_factory')}
                    className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                      hasFreeCrew &&
                      facReq.ready &&
                      coins >= PHASE_COSTS.factoryUnlock &&
                      rxCoins >= PHASE_COSTS.factoryUnlockRx
                        ? 'rxhq-btn-emerald cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {facReq.ready ? <Factory className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      {!hasFreeCrew
                        ? lang === 'sl'
                          ? 'Vse ekipe zasedene'
                          : 'All crews busy'
                        : lang === 'sl'
                          ? 'Začni gradnjo Tovarne'
                          : 'Start Factory Build'}
                    </span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 opacity-80">
                        <Clock className="w-3 h-3" />
                        {formatCountdownMmSs(CONSTRUCTION_CONFIGS.factory.durationSec)}
                      </span>
                      <span>
                        {formatCompact(PHASE_COSTS.factoryUnlock, 1)} mRX + {PHASE_COSTS.factoryUnlockRx} RX
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="rxhq-obsidian-card relative rounded-2xl border-sky-400/30 overflow-hidden">
              <RxFrameCorners sizeClass="w-2.5 h-2.5" />
              <div className="relative h-24 w-full overflow-hidden border-b border-[#D6A85A]/20">
                <img
                  src={artFactoryCampusImg}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-cover object-center opacity-80"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(95deg, rgb(var(--rx-base, 17 14 11) / calc(0.95 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.68 + var(--rx-veil, 0))) 58%, rgb(var(--rx-base, 17 14 11) / calc(0.35 + var(--rx-veil, 0))) 100%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 h-full px-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5" />
                      {lang === 'sl' ? 'Aktivna proizvodnja mini-robotkov' : 'Active Mini-Robot Production'}
                    </div>
                    <div className="text-[11px] text-stone-300 mt-0.5">
                      {lang === 'sl'
                        ? `Vsak mini-robotek doda +1 % (do +250 %). V 3D pisarni jih patruljira ${Math.min(6, expansion.miniRobotsBuilt)}!`
                        : `Each mini-robot adds +1% (up to +250%). ${Math.min(6, expansion.miniRobotsBuilt)} patrol your 3D HQ!`}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0 bg-[#110E0B]/85 border border-sky-400/35 px-3 py-1.5 rounded-xl">
                    <div className="text-base font-bold text-sky-300">
                      {expansion.miniRobotsBuilt}
                    </div>
                    <div className="text-[11px] text-emerald-400">+{miniRate}/min</div>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2.5">
                {[
                  {
                    id: 'conv',
                    action: 'buy_conveyor' as ExpansionAction,
                    count: expansion.conveyors,
                    cost: conveyorCost,
                    title: lang === 'sl' ? 'Tekoči trak' : 'Conveyor Belt',
                    perk: lang === 'sl' ? '+25 % bonus · +1 mini-bot/min' : '+25% boost · +1 mini-bot/min',
                  },
                  {
                    id: 'p3d',
                    action: 'buy_printer3d' as ExpansionAction,
                    count: expansion.printers3d,
                    cost: printerCost,
                    title: lang === 'sl' ? '3D Tiskalnik ohišij' : '3D Chassis Printer',
                    perk: lang === 'sl' ? '+40 % bonus · +2 mini-bota/min' : '+40% boost · +2 mini-bots/min',
                  },
                  {
                    id: 'asm',
                    action: 'buy_assemblyLine' as ExpansionAction,
                    count: expansion.assemblyLines,
                    cost: assemblyCost,
                    title: lang === 'sl' ? 'Avtomatska montažna linija' : 'Automated Assembly Line',
                    perk: lang === 'sl' ? '+65 % bonus · +4 mini-boti/min' : '+65% boost · +4 mini-bots/min',
                  },
                ].map((line) => {
                  const canBuy = coins >= line.cost;
                  return (
                    <div
                      key={line.id}
                      className="flex items-center justify-between gap-3 py-2 border-t border-white/8 first:border-t-0 first:pt-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#FAF6EF]">
                          {line.title}{' '}
                          <span className="font-mono text-xs text-sky-300">×{line.count}</span>
                        </div>
                        <div className="text-xs text-stone-400">{line.perk}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onAction(line.action)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap ${
                          canBuy
                            ? 'rxhq-btn-emerald cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {formatCompact(line.cost, 1)} mRX
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* PHASE 4: DATA CAMPUS (ENERGY vs COOLING BALANCE) */}
      {phaseTab === 'p4' && (
        <section className="space-y-3">
          {!expansion.campusUnlocked ? (
            camBuild.active ? (
              renderConstructionCard('campus')
            ) : (
              <div className="rxhq-obsidian-card relative rounded-2xl border-violet-400/35 overflow-hidden">
                <RxFrameCorners sizeClass="w-2.5 h-2.5" />
                <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-[#D6A85A]/22">
                  <img
                    src={artFactoryCampusImg}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover object-right opacity-85"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.94 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-violet-300 font-semibold">
                      {lang === 'sl' ? 'FAZA 4 · PODATKOVNI KAMPUS' : 'PHASE 4 · DATA CAMPUS'}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-emerald-300 bg-[#110E0B]/85 border border-emerald-400/35 px-2.5 py-0.5 rounded-lg">
                      ×1.25 Optimal Surge
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                        {lang === 'sl' ? 'Faza 4: Podatkovni kampus' : 'Phase 4: Data Campus'}
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                        {lang === 'sl'
                          ? 'Uravnoteži sončne elektrarne, hladilne stolpe in kvantne enote. Pri optimalnem hlajenju (90 %+) celoten kampus dobi dodaten ×1.25 pospešek!'
                          : 'Balance solar plants, cooling towers, and quantum units. Optimal cooling (90%+) grants an extra ×1.25 campus surge!'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/40 border border-[#D6A85A]/20">
                    <span className="text-stone-300">
                      {lang === 'sl'
                        ? 'Pogoj: Tovarna + vsaj 3 proizvodne linije'
                        : 'Req: Factory + at least 3 production lines'}
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        camReq.ready ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {camReq.linesCount}/3
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={
                      !hasFreeCrew ||
                      !camReq.ready ||
                      coins < PHASE_COSTS.campusUnlock ||
                      rxCoins < PHASE_COSTS.campusUnlockRx
                    }
                    onClick={() => onAction('unlock_campus')}
                    className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                      hasFreeCrew &&
                      camReq.ready &&
                      coins >= PHASE_COSTS.campusUnlock &&
                      rxCoins >= PHASE_COSTS.campusUnlockRx
                        ? 'rxhq-btn-emerald cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {camReq.ready ? <Cpu className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      {!hasFreeCrew
                        ? lang === 'sl'
                          ? 'Vse ekipe zasedene'
                          : 'All crews busy'
                        : lang === 'sl'
                          ? 'Začni gradnjo Kampusa'
                          : 'Start Campus Build'}
                    </span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 opacity-80">
                        <Clock className="w-3 h-3" />
                        {formatCountdownMmSs(CONSTRUCTION_CONFIGS.campus.durationSec)}
                      </span>
                      <span>
                        {formatCompact(PHASE_COSTS.campusUnlock, 1)} mRX + {PHASE_COSTS.campusUnlockRx} RX
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="rxhq-obsidian-card relative rounded-2xl border-violet-400/30 overflow-hidden">
              <RxFrameCorners sizeClass="w-2.5 h-2.5" />
              <div className="relative h-24 w-full overflow-hidden border-b border-[#D6A85A]/20">
                <img
                  src={artFactoryCampusImg}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-cover object-right opacity-80"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(95deg, rgb(var(--rx-base, 17 14 11) / calc(0.95 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.7 + var(--rx-veil, 0))) 58%, rgb(var(--rx-base, 17 14 11) / calc(0.35 + var(--rx-veil, 0))) 100%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 h-full px-4 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-violet-300">
                      {lang === 'sl' ? 'KVANTNA ELEKTRARNA' : 'QUANTUM DATA CAMPUS'}
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                      {lang === 'sl' ? 'Energijsko & toplotno ravnovesje' : 'Energy & Thermal Balance'}
                    </h3>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#110E0B]/85 border ${
                      campusBal.status === 'optimal'
                        ? 'border-emerald-400/45 text-emerald-400'
                        : campusBal.status === 'warm'
                          ? 'border-amber-400/45 text-amber-300'
                          : 'border-rose-400/45 text-rose-400'
                    }`}
                  >
                    {campusBal.efficiencyPct}%
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-3">
                {/* Live Thermal & Solar Balance */}
                <div className="rounded-xl bg-black/45 border border-[#D6A85A]/20 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#FAF6EF]">
                      {lang === 'sl' ? 'Status hlajenja' : 'Cooling Status'}
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        campusBal.status === 'optimal'
                          ? 'text-emerald-400'
                          : campusBal.status === 'warm'
                            ? 'text-amber-300'
                            : 'text-rose-400'
                      }`}
                    >
                      {campusBal.status === 'optimal'
                        ? lang === 'sl'
                          ? 'Optimalno (×1.25)'
                          : 'Optimal (×1.25)'
                        : campusBal.status === 'warm'
                          ? lang === 'sl'
                            ? 'Toplo (×0.95)'
                            : 'Warm (×0.95)'
                          : lang === 'sl'
                            ? 'Pregreto (×0.70)'
                            : 'Overheated (×0.70)'}
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        campusBal.status === 'optimal'
                          ? 'bg-emerald-400'
                          : campusBal.status === 'warm'
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${campusBal.efficiencyPct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums pt-1">
                    <div className="text-sky-300 flex items-center gap-1">
                      <ThermometerSnowflake className="w-3.5 h-3.5 shrink-0" />
                      <span>{campusBal.coolingPower} MW</span>
                    </div>
                    <div className="text-amber-300 flex items-center gap-1 justify-center">
                      <Sun className="w-3.5 h-3.5 shrink-0" />
                      <span>{campusBal.solarPower} MW</span>
                    </div>
                    <div className="text-rose-300 flex items-center gap-1 justify-end">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      <span>{campusBal.heatLoad} MW</span>
                    </div>
                  </div>
                </div>

                {[
                  {
                    id: 'cool',
                    action: 'buy_coolingTower' as ExpansionAction,
                    count: expansion.coolingTowers,
                    cost: coolingCost,
                    title: lang === 'sl' ? 'Hladilni stolp' : 'Cooling Tower',
                    perk: lang === 'sl' ? '+35 MW hlajenja · +12 % bonus' : '+35 MW cooling · +12% boost',
                  },
                  {
                    id: 'solar',
                    action: 'buy_solarPlant' as ExpansionAction,
                    count: expansion.solarPlants,
                    cost: solarCost,
                    title: lang === 'sl' ? 'Sončna elektrarna' : 'Solar Plant',
                    perk: lang === 'sl' ? '+32 MW čiste energije · +18 % bonus' : '+32 MW clean power · +18% boost',
                  },
                  {
                    id: 'quant',
                    action: 'buy_quantumUnit' as ExpansionAction,
                    count: expansion.quantumUnits,
                    cost: quantumCost,
                    title: lang === 'sl' ? 'Kvantna enota' : 'Quantum Core Unit',
                    perk: lang === 'sl' ? '+65 % moč · +40 MW toplote' : '+65% power · +40 MW heat load',
                  },
                ].map((u) => {
                  const canBuy = coins >= u.cost;
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 py-2 border-t border-white/8"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#FAF6EF]">
                          {u.title}{' '}
                          <span className="font-mono text-xs text-violet-300">×{u.count}</span>
                        </div>
                        <div className="text-xs text-stone-400">{u.perk}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onAction(u.action)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap ${
                          canBuy
                            ? 'rxhq-btn-emerald cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {formatCompact(u.cost, 1)} mRX
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* PHASE 5: PRESTIGE (INFINITE GROWTH) */}
      {phaseTab === 'p5' && (
        <section className="rxhq-obsidian-card relative rounded-2xl border-[#D6A85A]/40 overflow-hidden">
          <RxFrameCorners sizeClass="w-2.5 h-2.5" />
          <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-[#D6A85A]/24">
            <img
              src={artLeagueArenaImg}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover object-center opacity-85"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.18 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.95 + var(--rx-veil, 0))) 100%)',
              }}
              aria-hidden="true"
            />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E6BE73] font-semibold">
                {lang === 'sl' ? 'FAZA 5 · PRESTIGE & LEGENDARNI ROBOTKI' : 'PHASE 5 · PRESTIGE & LEGENDARY ROBOTS'}
              </span>
              <span className="font-mono text-[11px] font-bold text-amber-300 bg-[#110E0B]/85 border border-[#D6A85A]/40 px-2.5 py-0.5 rounded-lg">
                Prestige #{expansion.prestigeCount}
              </span>
            </div>
          </div>

          <div className="p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-[#D6A85A]/45 flex items-center justify-center text-amber-300 shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF]">
                    {lang === 'sl'
                      ? 'Faza 5: Prestige (Neskončna rast)'
                      : 'Phase 5: Prestige (Infinite Growth)'}
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                    {lang === 'sl'
                      ? 'Ponastavi tovarno v zameno za 💎 RAX Diamante, trajni množitelj (×2, ×5, ×10 ...) in legendarne zlate ter diamantne robotke.'
                      : 'Reset your factory for 💎 RAX Diamonds, permanent multipliers (×2, ×5, ×10...), and Legendary Gold & Diamond robots.'}
                  </p>
                </div>
              </div>
            </div>

            {/* What stays vs resets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/28 p-3 space-y-1">
                <div className="font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {lang === 'sl' ? 'Ohraniš ZA VEDNO:' : 'Kept FOREVER:'}
                </div>
                <p className="text-[11px] text-stone-300 leading-relaxed">
                  {lang === 'sl'
                    ? `💎 RAX Diamanti (${diamonds}), Trgovina, skini, teme, značke, sezonski RXP in trajni Prestige množitelj.`
                    : `💎 RAX Diamonds (${diamonds}), Shop items, skins, themes, badges, seasonal RXP & permanent Prestige multiplier.`}
                </p>
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-1">
                <div className="font-semibold text-amber-300 inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" />
                  {lang === 'sl' ? 'Ponastavi se za nov zagon:' : 'Resets for fresh run:'}
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  {lang === 'sl'
                    ? 'RX kovanci, nivoji robotkov (začneš z RXDEV1 Lvl 1) in stavbe Faze 2–4.'
                    : 'RX coins, robot levels (restart with RXDEV1 Lvl 1), and Phase 2–4 buildings.'}
                </p>
              </div>
            </div>

            {/* Legendary Prestige Unlocks */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div
                className={`rounded-xl border p-2.5 flex items-center justify-between ${
                  expansion.legendaryGoldUnlocked
                    ? 'bg-amber-400/12 border-amber-400/40 text-amber-200'
                    : 'bg-black/35 border-white/8 text-stone-400'
                }`}
              >
                <span className="font-semibold">
                  {lang === 'sl' ? 'Zlati roboti' : 'Gold Robots'}
                </span>
                <span className="font-mono text-[10px]">
                  {expansion.legendaryGoldUnlocked ? '✓ OK' : 'Prestige 1'}
                </span>
              </div>
              <div
                className={`rounded-xl border p-2.5 flex items-center justify-between ${
                  expansion.legendaryDiamondUnlocked
                    ? 'bg-sky-400/12 border-sky-400/40 text-sky-200'
                    : 'bg-black/35 border-white/8 text-stone-400'
                }`}
              >
                <span className="font-semibold">
                  {lang === 'sl' ? 'Diamantni roboti' : 'Diamond Robots'}
                </span>
                <span className="font-mono text-[10px]">
                  {expansion.legendaryDiamondUnlocked ? '✓ OK' : 'Prestige 2'}
                </span>
              </div>
            </div>

            {/* Payout Preview */}
            <div className="rounded-xl bg-black/45 border border-[#D6A85A]/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="text-stone-400">
                  {lang === 'sl' ? 'Naslednji trajni množitelj' : 'Next permanent multiplier'}
                </div>
                <div className="font-mono text-base font-bold text-amber-300">
                  ×{mults.prestigeMult} → ×{nextPrestigeMult}
                </div>
              </div>
              <div className="text-right">
                <div className="text-stone-400">
                  {lang === 'sl' ? 'Takojšnja nagrada' : 'Instant payout'}
                </div>
                <div className="font-mono text-base font-bold text-sky-300 inline-flex items-center gap-1">
                  <Gem className="w-4 h-4" />+{prestigeDiamonds} 💎
                </div>
              </div>
            </div>

            {!confirmPrestige ? (
              <button
                type="button"
                disabled={!canPrestige}
                onClick={() => setConfirmPrestige(true)}
                className={`w-full min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                  canPrestige
                    ? 'rxhq-btn-brass cursor-pointer'
                    : 'bg-white/6 text-stone-500 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {canPrestige ? <Crown className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  {lang === 'sl' ? 'Sproži Prestige Reset' : 'Trigger Prestige Reset'}
                </span>
                <span className="font-mono tabular-nums">
                  {formatCompact(coins, 1)} / {formatCompact(PHASE_COSTS.prestigeMinCoins, 1)} mRX
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmPrestige(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-stone-200 cursor-pointer"
                >
                  {lang === 'sl' ? 'Prekliči' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmPrestige(false);
                    onPrestigeReset();
                  }}
                  className="flex-[1.6] min-h-[44px] rounded-xl rxhq-btn-brass text-xs font-bold cursor-pointer"
                >
                  {lang === 'sl'
                    ? `Potrdi Prestige (+${prestigeDiamonds} 💎 & ×${nextPrestigeMult})`
                    : `Confirm Prestige (+${prestigeDiamonds} 💎 & ×${nextPrestigeMult})`}
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
