import type { AgentId, AgentState, Lang } from '../types/bothq';
import {
  CITY_PLOT_CONFIGS,
  CITY_PLOT_ORDER,
  MEGAPROJECT_STAGES,
  createInitialResearchState,
  formatLongDuration,
  getResearchBonuses,
  type CityPlotKey,
  type ResearchNodeId,
  type ResearchState,
} from './economyV2';

/**
 * RXHQ 2.0 — Realistic Timed Expansion System (2 min -> 4 hours),
 * Unified Builder Crews (1 -> 3), 4 Exterior 3D City Plots,
 * 5-Stage Orbital Megaproject, and Anti-Inflation Additive Bonuses.
 */

export type ConstructionZoneKey = 'skyscraper' | 'factory' | 'campus';
export type SpatialWingKey = 'westWing' | 'eastWing' | 'skyDeck';
export type ExpansionFocusKey = ConstructionZoneKey | SpatialWingKey | CityPlotKey;

export interface ActiveConstruction {
  startedAt: number;
  endsAt: number;
  durationSec: number;
}

export type ConstructionJobTargetType = 'zone' | 'wing' | 'plot' | 'megaproject';

export interface ConstructionJob {
  id: string;
  targetType: ConstructionJobTargetType;
  targetKey: string; // e.g. 'skyscraper', 'westWing', 'west_solar', 'megaproject'
  targetLevel: number;
  labelSl: string;
  labelEn: string;
  startedAt: number;
  endsAt: number;
  durationSec: number;
}

export const CONSTRUCTION_CONFIGS: Record<
  ConstructionZoneKey,
  {
    durationSec: number;
    costMrx: number;
    costRx: number;
    diamondCost: number;
    energyCost: number;
    labelSl: string;
    labelEn: string;
  }
> = {
  skyscraper: {
    durationSec: 2_700, // 45 min
    costMrx: 6_500,
    costRx: 5,
    diamondCost: 2,
    energyCost: 15,
    labelSl: 'RAXDEV Stolpnica',
    labelEn: 'RAXDEV Skyscraper',
  },
  factory: {
    durationSec: 5_400, // 90 min (1h 30m)
    costMrx: 18_000,
    costRx: 14,
    diamondCost: 3,
    energyCost: 15,
    labelSl: 'Tovarna robotkov',
    labelEn: 'Robot Factory',
  },
  campus: {
    durationSec: 10_800, // 180 min (3h)
    costMrx: 48_000,
    costRx: 35,
    diamondCost: 5,
    energyCost: 15,
    labelSl: 'Podatkovni kampus',
    labelEn: 'Data Campus',
  },
};

export function formatCountdownMmSs(seconds: number): string {
  return formatLongDuration(seconds);
}

export function getConstructionProgress(
  construction: Pick<ActiveConstruction, 'startedAt' | 'endsAt'> | undefined,
  nowMs: number
): { active: boolean; progress: number; remainingSec: number } {
  if (!construction) return { active: false, progress: 0, remainingSec: 0 };
  const totalMs = Math.max(1000, construction.endsAt - construction.startedAt);
  const elapsedMs = Math.max(0, nowMs - construction.startedAt);
  const remainingMs = Math.max(0, construction.endsAt - nowMs);
  return {
    active: true,
    progress: Math.max(0, Math.min(1, elapsedMs / totalMs)),
    remainingSec: remainingMs / 1000,
  };
}

export interface ExpansionState {
  // Phase 2: RAXDEV Skyscraper
  skyscraperUnlocked: boolean;
  floors: {
    marketing: boolean;
    rnd: boolean;
    serverRoom: boolean;
  };
  hiredEngineers: number;
  hiredManagers: number;

  // Phase 3: Robot Factory
  factoryUnlocked: boolean;
  conveyors: number;
  printers3d: number;
  assemblyLines: number;
  miniRobotsBuilt: number;

  // Phase 4: Data Campus
  campusUnlocked: boolean;
  coolingTowers: number;
  solarPlants: number;
  quantumUnits: number;

  // Legacy-compatible map mirroring North Campus timed builds
  activeConstructions: Partial<Record<ConstructionZoneKey, ActiveConstruction>>;

  // RXHQ 2.0 Unified Timed Construction Queue (wings, plots, zones, megaproject)
  constructionQueue: ConstructionJob[];

  // 3D Spatial Expansions (Left Wing, Right Wing, Vertical Sky-Deck)
  westWingLevel: number; // 0..3
  eastWingLevel: number; // 0..3
  skyDeckLevel: number; // 0..3

  // RXHQ 2.0: 4 Exterior 3D City Plots (0 = unpurchased deed, 1..3 = upgraded facility)
  cityPlots: Record<CityPlotKey, number>;

  // RXHQ 2.0: 5-Stage Orbital Megaproject (0..5)
  megaprojectStage: number;

  // RXHQ 2.0: 12-Node Timed R&D Tech Tree
  research: ResearchState;

  // Phase 5: Prestige (Disciplined additive bonus!)
  prestigeCount: number;
  prestigePermanentMultiplier: number; // kept for compat: 1 + prestigeCount * 0.35
  legendaryGoldUnlocked: boolean;
  legendaryDiamondUnlocked: boolean;

  // Monthly Seasonal Rewards claimed per YYYY-MM
  claimedSeasonMilestones: string[];
}

export function createInitialExpansionState(): ExpansionState {
  return {
    skyscraperUnlocked: false,
    floors: {
      marketing: false,
      rnd: false,
      serverRoom: false,
    },
    hiredEngineers: 0,
    hiredManagers: 0,
    factoryUnlocked: false,
    conveyors: 0,
    printers3d: 0,
    assemblyLines: 0,
    miniRobotsBuilt: 0,
    campusUnlocked: false,
    coolingTowers: 0,
    solarPlants: 0,
    quantumUnits: 0,
    activeConstructions: {},
    constructionQueue: [],
    westWingLevel: 0,
    eastWingLevel: 0,
    skyDeckLevel: 0,
    cityPlots: {
      west_solar: 0,
      south_logistics: 0,
      east_refinery: 0,
      north_rd_spire: 0,
    },
    megaprojectStage: 0,
    research: createInitialResearchState(),
    prestigeCount: 0,
    prestigePermanentMultiplier: 1,
    legendaryGoldUnlocked: false,
    legendaryDiamondUnlocked: false,
    claimedSeasonMilestones: [],
  };
}

export function normalizeExpansionState(
  raw: Partial<ExpansionState> | null | undefined
): ExpansionState {
  const base = createInitialExpansionState();
  if (!raw || typeof raw !== 'object') return base;

  const activeConstructions: Partial<Record<ConstructionZoneKey, ActiveConstruction>> = {};
  if (raw.activeConstructions && typeof raw.activeConstructions === 'object') {
    for (const key of ['skyscraper', 'factory', 'campus'] as const) {
      const item = raw.activeConstructions[key];
      if (
        item &&
        typeof item.startedAt === 'number' &&
        typeof item.endsAt === 'number' &&
        typeof item.durationSec === 'number' &&
        item.endsAt > item.startedAt
      ) {
        activeConstructions[key] = {
          startedAt: item.startedAt,
          endsAt: item.endsAt,
          durationSec: item.durationSec,
        };
      }
    }
  }

  const constructionQueue: ConstructionJob[] = Array.isArray(raw.constructionQueue)
    ? raw.constructionQueue.filter(
        (j): j is ConstructionJob =>
          Boolean(j) &&
          typeof j.id === 'string' &&
          typeof j.targetKey === 'string' &&
          typeof j.startedAt === 'number' &&
          typeof j.endsAt === 'number' &&
          j.endsAt > j.startedAt
      )
    : [];

  const cityPlots: Record<CityPlotKey, number> = {
    west_solar: Math.max(0, Math.min(3, Math.floor(Number(raw.cityPlots?.west_solar ?? 0)))),
    south_logistics: Math.max(
      0,
      Math.min(3, Math.floor(Number(raw.cityPlots?.south_logistics ?? 0)))
    ),
    east_refinery: Math.max(0, Math.min(3, Math.floor(Number(raw.cityPlots?.east_refinery ?? 0)))),
    north_rd_spire: Math.max(
      0,
      Math.min(3, Math.floor(Number(raw.cityPlots?.north_rd_spire ?? 0)))
    ),
  };

  const completedResearch: ResearchNodeId[] = Array.isArray(raw.research?.completed)
    ? (raw.research.completed.filter((id): id is ResearchNodeId => typeof id === 'string') as ResearchNodeId[])
    : [];
  const rawActiveResearch = raw.research?.active;
  const activeResearch =
    rawActiveResearch &&
    typeof rawActiveResearch.nodeId === 'string' &&
    typeof rawActiveResearch.startedAt === 'number' &&
    typeof rawActiveResearch.endsAt === 'number' &&
    rawActiveResearch.endsAt > rawActiveResearch.startedAt
      ? {
          nodeId: rawActiveResearch.nodeId as ResearchNodeId,
          startedAt: rawActiveResearch.startedAt,
          endsAt: rawActiveResearch.endsAt,
          durationSec: Math.max(60, Number(rawActiveResearch.durationSec ?? 180)),
        }
      : null;

  return {
    skyscraperUnlocked: Boolean(raw.skyscraperUnlocked),
    floors: {
      marketing: Boolean(raw.floors?.marketing),
      rnd: Boolean(raw.floors?.rnd),
      serverRoom: Boolean(raw.floors?.serverRoom),
    },
    hiredEngineers: Math.max(0, Math.floor(Number(raw.hiredEngineers ?? 0))),
    hiredManagers: Math.max(0, Math.floor(Number(raw.hiredManagers ?? 0))),
    factoryUnlocked: Boolean(raw.factoryUnlocked),
    conveyors: Math.max(0, Math.floor(Number(raw.conveyors ?? 0))),
    printers3d: Math.max(0, Math.floor(Number(raw.printers3d ?? 0))),
    assemblyLines: Math.max(0, Math.floor(Number(raw.assemblyLines ?? 0))),
    miniRobotsBuilt: Math.max(0, Math.floor(Number(raw.miniRobotsBuilt ?? 0))),
    campusUnlocked: Boolean(raw.campusUnlocked),
    coolingTowers: Math.max(0, Math.floor(Number(raw.coolingTowers ?? 0))),
    solarPlants: Math.max(0, Math.floor(Number(raw.solarPlants ?? 0))),
    quantumUnits: Math.max(0, Math.floor(Number(raw.quantumUnits ?? 0))),
    activeConstructions,
    constructionQueue,
    westWingLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.westWingLevel ?? 0)))),
    eastWingLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.eastWingLevel ?? 0)))),
    skyDeckLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.skyDeckLevel ?? 0)))),
    cityPlots,
    megaprojectStage: Math.max(0, Math.min(5, Math.floor(Number(raw.megaprojectStage ?? 0)))),
    research: {
      completed: completedResearch,
      active: activeResearch,
    },
    prestigeCount: Math.max(0, Math.floor(Number(raw.prestigeCount ?? 0))),
    prestigePermanentMultiplier: Math.max(1, Number(raw.prestigePermanentMultiplier ?? 1)),
    legendaryGoldUnlocked: Boolean(raw.legendaryGoldUnlocked),
    legendaryDiamondUnlocked: Boolean(raw.legendaryDiamondUnlocked),
    claimedSeasonMilestones: Array.isArray(raw.claimedSeasonMilestones)
      ? raw.claimedSeasonMilestones.filter((s): s is string => typeof s === 'string')
      : [],
  };
}

/** Calibrated RXHQ 2.0 building costs (in mRX; major unlocks also require scarce RX) */
export const PHASE_COSTS = {
  skyscraperUnlock: 6_500,
  skyscraperUnlockRx: 5,
  floorMarketing: 3_200,
  floorRnd: 5_400,
  floorServerRoom: 8_500,
  engineerBase: 2_200,
  managerBase: 3_600,

  factoryUnlock: 18_000,
  factoryUnlockRx: 14,
  conveyorBase: 6_500,
  printer3dBase: 11_000,
  assemblyLineBase: 19_000,

  campusUnlock: 48_000,
  campusUnlockRx: 35,
  coolingTowerBase: 15_000,
  solarPlantBase: 18_000,
  quantumUnitBase: 32_000,

  prestigeMinCoins: 120_000,
  prestigeMinRx: 60,
} as const;

export const SPATIAL_WING_COSTS: Record<SpatialWingKey, readonly [number, number, number]> = {
  westWing: [1_200, 6_500, 24_000],
  eastWing: [1_600, 8_200, 29_000],
  skyDeck: [2_400, 11_500, 38_000],
} as const;

export const SPATIAL_WING_RX_COSTS: Record<SpatialWingKey, readonly [number, number, number]> = {
  westWing: [0, 4, 14],
  eastWing: [1, 5, 16],
  skyDeck: [2, 8, 22],
} as const;

export const SPATIAL_WING_DURATIONS: Record<SpatialWingKey, readonly [number, number, number]> = {
  westWing: [180, 1_200, 3_600], // 3 min, 20 min, 60 min
  eastWing: [240, 1_500, 4_500], // 4 min, 25 min, 75 min
  skyDeck: [300, 1_800, 5_400], // 5 min, 30 min, 90 min
} as const;

export function getSpatialWingUpgradeCost(wing: SpatialWingKey, currentLevel: number): number | null {
  if (currentLevel < 0 || currentLevel >= 3) return null;
  return SPATIAL_WING_COSTS[wing][currentLevel];
}

export function getSpatialWingUpgradeRxCost(wing: SpatialWingKey, currentLevel: number): number {
  if (currentLevel < 0 || currentLevel >= 3) return 0;
  return SPATIAL_WING_RX_COSTS[wing][currentLevel];
}

export function getSpatialWingDurationSec(
  wing: SpatialWingKey,
  currentLevel: number,
  buildTimeMultiplier = 1
): number {
  if (currentLevel < 0 || currentLevel >= 3) return 180;
  return Math.max(60, Math.round(SPATIAL_WING_DURATIONS[wing][currentLevel] * buildTimeMultiplier));
}

export function getMaxBuilderCrews(exp: ExpansionState): number {
  const rd = getResearchBonuses(exp.research.completed);
  const spireCrew = (exp.cityPlots.north_rd_spire ?? 0) >= 2 ? 1 : 0;
  return 1 + rd.extraBuilderCrews + spireCrew;
}

export function getActiveConstructionJobs(exp: ExpansionState): ConstructionJob[] {
  return exp.constructionQueue ?? [];
}

export function getCityPlotBonusSummary(exp: ExpansionState): {
  hqAdditiveBonus: number;
  extraFleetSlots: number;
  extraWarehouseSlots: number;
  salesMarginBonus: number;
  rawExtractionBonusPerMin: number;
  rdTimeMultiplier: number;
  megaprojectUnlocked: boolean;
} {
  const solarLvl = exp.cityPlots?.west_solar ?? 0;
  const logLvl = exp.cityPlots?.south_logistics ?? 0;
  const refLvl = exp.cityPlots?.east_refinery ?? 0;
  const spireLvl = exp.cityPlots?.north_rd_spire ?? 0;

  const solarHq = solarLvl === 1 ? 0.08 : solarLvl === 2 ? 0.18 : solarLvl >= 3 ? 0.32 : 0;
  const refHq = refLvl === 1 ? 0.1 : refLvl === 2 ? 0.22 : refLvl >= 3 ? 0.38 : 0;
  const spireHq = spireLvl === 1 ? 0.15 : spireLvl === 2 ? 0.3 : spireLvl >= 3 ? 0.55 : 0;

  const extraFleetSlots = logLvl === 1 ? 1 : logLvl === 2 ? 2 : logLvl >= 3 ? 4 : 0;
  const extraWarehouseSlots = logLvl === 1 ? 45 : logLvl === 2 ? 110 : logLvl >= 3 ? 220 : 0;
  const salesMarginBonus = logLvl === 1 ? 0.12 : logLvl === 2 ? 0.24 : logLvl >= 3 ? 0.4 : 0;
  const rawExtractionBonusPerMin = refLvl === 1 ? 3.5 : refLvl === 2 ? 9 : refLvl >= 3 ? 20 : 0;
  const rdTimeMultiplier = spireLvl === 1 ? 0.85 : spireLvl === 2 ? 0.7 : spireLvl >= 3 ? 0.55 : 1;

  return {
    hqAdditiveBonus: solarHq + refHq + spireHq,
    extraFleetSlots,
    extraWarehouseSlots,
    salesMarginBonus,
    rawExtractionBonusPerMin,
    rdTimeMultiplier,
    megaprojectUnlocked: spireLvl >= 3,
  };
}

export function getSpatialWingBonuses(exp: ExpansionState): {
  hqAdditiveBonus: number;
  hqMultiplier: number;
  productionSpeedMult: number;
  salesMarginMult: number;
  extraWarehouseSlots: number;
  westBonusPct: number;
  eastBonusPct: number;
  skyBonusPct: number;
} {
  const westLvl = Math.max(0, Math.min(3, exp.westWingLevel ?? 0));
  const eastLvl = Math.max(0, Math.min(3, exp.eastWingLevel ?? 0));
  const skyLvl = Math.max(0, Math.min(3, exp.skyDeckLevel ?? 0));
  const plotSummary = getCityPlotBonusSummary(exp);

  const westBonusPct = westLvl * 18; // +18% / +36% / +54%
  const eastBonusPct = eastLvl * 14; // +14% / +28% / +42%
  const skyBonusPct = skyLvl * 20; // +20% / +40% / +60%

  const hqAdditiveBonus = (westBonusPct + eastBonusPct + skyBonusPct) / 100;
  const megaProdBonus = (exp.megaprojectStage ?? 0) >= 3 ? 0.25 : 0;
  const megaSalesBonus = (exp.megaprojectStage ?? 0) >= 1 ? 0.1 : 0;

  return {
    hqAdditiveBonus,
    hqMultiplier: 1 + hqAdditiveBonus,
    productionSpeedMult: 1 + westLvl * 0.18 + skyLvl * 0.12 + megaProdBonus,
    salesMarginMult: 1 + eastLvl * 0.16 + plotSummary.salesMarginBonus + megaSalesBonus,
    extraWarehouseSlots: eastLvl * 40 + plotSummary.extraWarehouseSlots,
    westBonusPct,
    eastBonusPct,
    skyBonusPct,
  };
}

export function getScaledCost(base: number, count: number, growth = 1.55): number {
  return Math.floor(base * Math.pow(growth, Math.max(0, count)));
}

export function canUnlockSkyscraper(agents: Record<AgentId, AgentState>): {
  ready: boolean;
  unlockedAtLvl5: number;
} {
  const ids: AgentId[] = ['scout', 'oracle', 'manager', 'closer', 'sparky', 'creator'];
  const unlockedAtLvl5 = ids.filter((id) => agents[id]?.unlocked && agents[id].level >= 5).length;
  return { ready: unlockedAtLvl5 >= 6, unlockedAtLvl5 };
}

export function canUnlockFactory(exp: ExpansionState): {
  ready: boolean;
  staffCount: number;
  floorsCount: number;
} {
  const staffCount = exp.hiredEngineers + exp.hiredManagers;
  const floorsCount =
    (exp.floors.marketing ? 1 : 0) +
    (exp.floors.rnd ? 1 : 0) +
    (exp.floors.serverRoom ? 1 : 0);
  return {
    ready: exp.skyscraperUnlocked && staffCount >= 2 && floorsCount >= 1,
    staffCount,
    floorsCount,
  };
}

export function canUnlockCampus(exp: ExpansionState): {
  ready: boolean;
  linesCount: number;
} {
  const linesCount = exp.conveyors + exp.printers3d + exp.assemblyLines;
  return {
    ready: exp.factoryUnlocked && linesCount >= 3,
    linesCount,
  };
}

export function getCampusBalance(exp: ExpansionState): {
  coolingPower: number;
  heatLoad: number;
  solarPower: number;
  efficiencyPct: number;
  status: 'optimal' | 'warm' | 'overheated';
  multiplier: number;
  additiveBonus: number;
} {
  if (!exp.campusUnlocked) {
    return {
      coolingPower: 0,
      heatLoad: 0,
      solarPower: 0,
      efficiencyPct: 100,
      status: 'optimal',
      multiplier: 1,
      additiveBonus: 0,
    };
  }
  const coolingPower = 20 + exp.coolingTowers * 35;
  const solarPower = 20 + exp.solarPlants * 32;
  const heatLoad = 15 + exp.quantumUnits * 40;
  const supply = Math.min(coolingPower, solarPower);
  const ratio = heatLoad > 0 ? supply / heatLoad : 1;
  const efficiencyPct = Math.max(45, Math.min(100, Math.round(ratio * 100)));
  const status: 'optimal' | 'warm' | 'overheated' =
    efficiencyPct >= 90 ? 'optimal' : efficiencyPct >= 68 ? 'warm' : 'overheated';
  const rawAdditive =
    0.35 + exp.quantumUnits * 0.28 + exp.solarPlants * 0.08 + exp.coolingTowers * 0.06;
  const effFactor = status === 'optimal' ? 1.0 : status === 'warm' ? 0.8 : 0.55;
  const additiveBonus = rawAdditive * effFactor;
  return {
    coolingPower,
    heatLoad,
    solarPower,
    efficiencyPct,
    status,
    multiplier: 1 + additiveBonus,
    additiveBonus,
  };
}

export function getMiniRobotRatePerMin(exp: ExpansionState): number {
  if (!exp.factoryUnlocked) return 0;
  return exp.conveyors * 1 + exp.printers3d * 2 + exp.assemblyLines * 4;
}

/** Disciplined anti-inflation Prestige permanent bonus (+35% -> +75% -> +120% ...) */
export function getNextPrestigeMultiplier(currentPrestigeCount: number): number {
  const table = [1.35, 1.75, 2.2, 2.75, 3.4, 4.1, 5.0];
  if (currentPrestigeCount < table.length) return table[currentPrestigeCount];
  return Number((5.0 + (currentPrestigeCount - table.length + 1) * 0.8).toFixed(2));
}

export function getPrestigeDiamondReward(exp: ExpansionState, coins: number): number {
  const coinBonus = Math.floor(Math.log10(Math.max(50_000, coins)) * 3);
  const structureBonus =
    Math.floor((exp.hiredEngineers + exp.hiredManagers) * 0.5) +
    exp.assemblyLines +
    exp.quantumUnits * 2 +
    exp.megaprojectStage * 3;
  return Math.max(15, 12 + coinBonus + structureBonus + exp.prestigeCount * 6);
}

/**
 * RXHQ 2.0 Additive Expansion Global Bonus Calculator (Zero exponential compounding!)
 * Returns `additiveBonus` (to pass directly into `getTotalProduction`) AND `total = 1 + additiveBonus`.
 */
export function getExpansionGlobalMultiplier(exp: ExpansionState): {
  total: number;
  additiveBonus: number;
  skyscraperMult: number;
  factoryMult: number;
  campusMult: number;
  wingsMult: number;
  plotsMult: number;
  researchMult: number;
  megaprojectMult: number;
  prestigeMult: number;
} {
  let skyscraperAdd = 0;
  if (exp.skyscraperUnlocked) {
    const floorBonus =
      (exp.floors.marketing ? 0.12 : 0) +
      (exp.floors.rnd ? 0.16 : 0) +
      (exp.floors.serverRoom ? 0.2 : 0);
    const staffBonus = Math.min(1.6, (exp.hiredEngineers + exp.hiredManagers) * 0.12);
    skyscraperAdd = 0.2 + floorBonus + staffBonus;
  }

  let factoryAdd = 0;
  if (exp.factoryUnlocked) {
    const lineBonus =
      exp.conveyors * 0.14 + exp.printers3d * 0.22 + exp.assemblyLines * 0.34;
    const miniBonus = Math.min(0.85, exp.miniRobotsBuilt * 0.004);
    factoryAdd = 0.25 + lineBonus + miniBonus;
  }

  const campusAdd = getCampusBalance(exp).additiveBonus;
  const wingsAdd = getSpatialWingBonuses(exp).hqAdditiveBonus;
  const plotsAdd = getCityPlotBonusSummary(exp).hqAdditiveBonus;
  const researchAdd = getResearchBonuses(exp.research.completed).hqAdditiveBonus;

  let megaprojectAdd = 0;
  for (let i = 0; i < Math.min(exp.megaprojectStage ?? 0, MEGAPROJECT_STAGES.length); i++) {
    megaprojectAdd += MEGAPROJECT_STAGES[i].hqAdditiveBonus;
  }

  const prestigeAdd = Math.max(0, (exp.prestigePermanentMultiplier ?? 1) - 1);

  const additiveBonus =
    skyscraperAdd +
    factoryAdd +
    campusAdd +
    wingsAdd +
    plotsAdd +
    researchAdd +
    megaprojectAdd +
    prestigeAdd;

  return {
    total: 1 + additiveBonus,
    additiveBonus,
    skyscraperMult: 1 + skyscraperAdd,
    factoryMult: 1 + factoryAdd,
    campusMult: 1 + campusAdd,
    wingsMult: 1 + wingsAdd,
    plotsMult: 1 + plotsAdd,
    researchMult: 1 + researchAdd,
    megaprojectMult: 1 + megaprojectAdd,
    prestigeMult: 1 + prestigeAdd,
  };
}

export function getCityPlotsBuiltCount(exp: ExpansionState): number {
  return CITY_PLOT_ORDER.reduce((sum, key) => sum + (exp.cityPlots?.[key] ?? 0), 0);
}

export function getCityPlotDisplayInfo(key: CityPlotKey, lang: Lang): { name: string; role: string } {
  const cfg = CITY_PLOT_CONFIGS[key];
  return {
    name: lang === 'sl' ? cfg.nameSl : cfg.nameEn,
    role: lang === 'sl' ? cfg.roleSl : cfg.roleEn,
  };
}

export function getCurrentPhaseNumber(exp: ExpansionState): 1 | 2 | 3 | 4 | 5 {
  if (exp.prestigeCount > 0 || exp.megaprojectStage >= 1) return 5;
  if (exp.campusUnlocked) return 4;
  if (exp.factoryUnlocked) return 3;
  if (exp.skyscraperUnlocked) return 2;
  return 1;
}

export function getCurrentPhaseTitle(phase: 1 | 2 | 3 | 4 | 5, lang: Lang): string {
  const map: Record<1 | 2 | 3 | 4 | 5, [string, string]> = {
    1: ['Faza 1 · Garaža & Prve Parcele', 'Phase 1 · Startup & City Plots'],
    2: ['Faza 2 · RAXDEV Stolpnica', 'Phase 2 · RAXDEV Skyscraper'],
    3: ['Faza 3 · Tovarna robotkov', 'Phase 3 · Robot Factory'],
    4: ['Faza 4 · Podatkovni kampus', 'Phase 4 · Data Campus'],
    5: ['Faza 5 · Orbitalna Megakorporacija', 'Phase 5 · Orbital Megacorp'],
  };
  return lang === 'sl' ? map[phase][0] : map[phase][1];
}

// ---------------------------------------------------------------------------
// MONTHLY SEASONAL RXP LEADERBOARD REWARDS (Calibrated to mRX + scarce RX)
// ---------------------------------------------------------------------------

export interface SeasonMilestoneReward {
  id: string;
  rxpRequired: number;
  diamonds: number;
  /** Reward in mRX */
  rx: number;
  /** Bonus scarce RXcoin */
  scarceRx?: number;
  titleSl: string;
  titleEn: string;
}

export const MONTHLY_SEASON_MILESTONES: SeasonMilestoneReward[] = [
  {
    id: 'm1',
    rxpRequired: 500,
    diamonds: 2,
    rx: 400,
    scarceRx: 1,
    titleSl: 'Sezonski Zagon (500 RXP)',
    titleEn: 'Season Kickoff (500 RXP)',
  },
  {
    id: 'm2',
    rxpRequired: 5_000,
    diamonds: 6,
    rx: 1_800,
    scarceRx: 3,
    titleSl: 'Top 15 Kandidat (5K RXP)',
    titleEn: 'Top 15 Contender (5K RXP)',
  },
  {
    id: 'm3',
    rxpRequired: 25_000,
    diamonds: 14,
    rx: 6_500,
    scarceRx: 8,
    titleSl: 'Top 3 Elita (25K RXP)',
    titleEn: 'Top 3 Elite (25K RXP)',
  },
];

export function getSeasonCountdown(): { monthKey: string; daysLeft: number; hoursLeft: number } {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const nextMonthStart = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0));
  const diffMs = Math.max(0, nextMonthStart.getTime() - now.getTime());
  const daysLeft = Math.floor(diffMs / 86_400_000);
  const hoursLeft = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  return { monthKey, daysLeft, hoursLeft };
}
