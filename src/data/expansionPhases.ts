import type { AgentId, AgentState, Lang } from '../types/bothq';

/**
 * Korak 4 — 5 Phases of Infinite Expansion (Build Plan Pages 3–4 & 6):
 * - Phase 1: Garaža / Start-up (6 offices to Lvl 5)
 * - Phase 2: RAXDEV Stolpnica (Floors: Marketing, R&D, Server Room + hiring engineers/managers +20% each)
 * - Phase 3: Tovarna robotkov (Conveyors, 3D Printers, Assembly Lines -> produces mini-robots!)
 * - Phase 4: Podatkovni kampus (Cooling Towers, Solar Plants, Quantum Units -> Energy vs Cooling balance!)
 * - Phase 5: Prestige (Reset factory for RAX Diamonds, permanent x2/x5/x10 multipliers & Legendary Gold/Diamond robots!)
 */

export type ConstructionZoneKey = 'skyscraper' | 'factory' | 'campus';
export type SpatialWingKey = 'westWing' | 'eastWing' | 'skyDeck';
export type ExpansionFocusKey = ConstructionZoneKey | SpatialWingKey;

export interface ActiveConstruction {
  startedAt: number;
  endsAt: number;
  durationSec: number;
}

export const CONSTRUCTION_CONFIGS: Record<
  ConstructionZoneKey,
  {
    durationSec: number;
    diamondCost: number;
    energyCost: number;
    labelSl: string;
    labelEn: string;
  }
> = {
  skyscraper: {
    durationSec: 90,
    diamondCost: 2,
    energyCost: 15,
    labelSl: 'RAXDEV Stolpnica',
    labelEn: 'RAXDEV Skyscraper',
  },
  factory: {
    durationSec: 150,
    diamondCost: 3,
    energyCost: 20,
    labelSl: 'Tovarna robotkov',
    labelEn: 'Robot Factory',
  },
  campus: {
    durationSec: 240,
    diamondCost: 5,
    energyCost: 25,
    labelSl: 'Podatkovni kampus',
    labelEn: 'Data Campus',
  },
};

export function formatCountdownMmSs(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getConstructionProgress(
  construction: ActiveConstruction | undefined,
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
  hiredEngineers: number; // +20% passive bonus each
  hiredManagers: number; // +20% passive bonus each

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

  // Active timed 3D construction sites for North Expansion Campus
  activeConstructions: Partial<Record<ConstructionZoneKey, ActiveConstruction>>;

  // Korak 8C: 3D Spatial Expansions (Left Wing, Right Wing + Cargo Shuttle, Vertical Sky-Deck)
  westWingLevel: number; // 0..3: Energy & R&D Complex (Left)
  eastWingLevel: number; // 0..3: Logistics & Sales Terminal + Cargo Shuttle (Right)
  skyDeckLevel: number; // 0..3: Vertical Sky-Deck Upper Floors (Upward)

  // Phase 5: Prestige (Persistent across resets!)
  prestigeCount: number;
  prestigePermanentMultiplier: number; // 1 -> 2 -> 5 -> 10 -> 20 ...
  legendaryGoldUnlocked: boolean;
  legendaryDiamondUnlocked: boolean;

  // Monthly Seasonal Rewards claimed per YYYY-MM
  claimedSeasonMilestones: string[]; // e.g. ["2026-12:m1", "2026-12:m2"]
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
    westWingLevel: 0,
    eastWingLevel: 0,
    skyDeckLevel: 0,
    prestigeCount: 0,
    prestigePermanentMultiplier: 1,
    legendaryGoldUnlocked: false,
    legendaryDiamondUnlocked: false,
    claimedSeasonMilestones: [],
  };
}

export function normalizeExpansionState(raw: Partial<ExpansionState> | null | undefined): ExpansionState {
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
    westWingLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.westWingLevel ?? 0)))),
    eastWingLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.eastWingLevel ?? 0)))),
    skyDeckLevel: Math.max(0, Math.min(3, Math.floor(Number(raw.skyDeckLevel ?? 0)))),
    prestigeCount: Math.max(0, Math.floor(Number(raw.prestigeCount ?? 0))),
    prestigePermanentMultiplier: Math.max(1, Number(raw.prestigePermanentMultiplier ?? 1)),
    legendaryGoldUnlocked: Boolean(raw.legendaryGoldUnlocked),
    legendaryDiamondUnlocked: Boolean(raw.legendaryDiamondUnlocked),
    claimedSeasonMilestones: Array.isArray(raw.claimedSeasonMilestones)
      ? raw.claimedSeasonMilestones.filter((s): s is string => typeof s === 'string')
      : [],
  };
}

export const PHASE_COSTS = {
  skyscraperUnlock: 15_000,
  floorMarketing: 12_000,
  floorRnd: 25_000,
  floorServerRoom: 45_000,
  engineerBase: 8_000,
  managerBase: 14_000,

  factoryUnlock: 85_000,
  conveyorBase: 30_000,
  printer3dBase: 55_000,
  assemblyLineBase: 95_000,

  campusUnlock: 350_000,
  coolingTowerBase: 120_000,
  solarPlantBase: 160_000,
  quantumUnitBase: 260_000,

  prestigeMinCoins: 1_000_000,
} as const;

export const SPATIAL_WING_COSTS: Record<SpatialWingKey, readonly [number, number, number]> = {
  westWing: [4_500, 32_000, 145_000],
  eastWing: [6_500, 44_000, 185_000],
  skyDeck: [9_500, 65_000, 240_000],
} as const;

export function getSpatialWingUpgradeCost(wing: SpatialWingKey, currentLevel: number): number | null {
  if (currentLevel < 0 || currentLevel >= 3) return null;
  return SPATIAL_WING_COSTS[wing][currentLevel];
}

export function getSpatialWingBonuses(exp: ExpansionState): {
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

  const westBonusPct = westLvl * 35; // +35% / +70% / +105%
  const eastBonusPct = eastLvl * 25; // +25% / +50% / +75%
  const skyBonusPct = skyLvl * 30; // +30% / +60% / +90%

  const hqMultiplier =
    (1 + westBonusPct / 100) * (1 + eastBonusPct / 100) * (1 + skyBonusPct / 100);
  const productionSpeedMult = 1 + westLvl * 0.25 + skyLvl * 0.15;
  const salesMarginMult = 1 + eastLvl * 0.25;
  const extraWarehouseSlots = eastLvl * 60;

  return {
    hqMultiplier,
    productionSpeedMult,
    salesMarginMult,
    extraWarehouseSlots,
    westBonusPct,
    eastBonusPct,
    skyBonusPct,
  };
}

export function getScaledCost(base: number, count: number, growth = 1.48): number {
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
} {
  if (!exp.campusUnlocked) {
    return {
      coolingPower: 0,
      heatLoad: 0,
      solarPower: 0,
      efficiencyPct: 100,
      status: 'optimal',
      multiplier: 1,
    };
  }
  const coolingPower = 20 + exp.coolingTowers * 35;
  const solarPower = 20 + exp.solarPlants * 32;
  const heatLoad = 15 + exp.quantumUnits * 40;
  const supply = Math.min(coolingPower, solarPower);
  const ratio = heatLoad > 0 ? supply / heatLoad : 1;
  const efficiencyPct = Math.max(40, Math.min(100, Math.round(ratio * 100)));
  const status: 'optimal' | 'warm' | 'overheated' =
    efficiencyPct >= 90 ? 'optimal' : efficiencyPct >= 65 ? 'warm' : 'overheated';
  const quantumRawBonus = 1 + exp.quantumUnits * 0.65 + exp.solarPlants * 0.18 + exp.coolingTowers * 0.12;
  const effFactor = status === 'optimal' ? 1.25 : status === 'warm' ? 0.95 : 0.7;
  return {
    coolingPower,
    heatLoad,
    solarPower,
    efficiencyPct,
    status,
    multiplier: Math.max(1, quantumRawBonus * effFactor),
  };
}

export function getMiniRobotRatePerMin(exp: ExpansionState): number {
  if (!exp.factoryUnlocked) return 0;
  return exp.conveyors * 1 + exp.printers3d * 2 + exp.assemblyLines * 4;
}

export function getNextPrestigeMultiplier(currentPrestigeCount: number): number {
  const table = [2, 5, 10, 20, 40, 80, 150];
  if (currentPrestigeCount < table.length) return table[currentPrestigeCount];
  return Math.round(150 * Math.pow(1.6, currentPrestigeCount - table.length + 1));
}

export function getPrestigeDiamondReward(exp: ExpansionState, coins: number): number {
  const coinBonus = Math.floor(Math.log10(Math.max(100_000, coins)) * 6);
  const structureBonus =
    exp.hiredEngineers +
    exp.hiredManagers +
    exp.assemblyLines * 2 +
    exp.quantumUnits * 4;
  return Math.max(25, 20 + coinBonus + structureBonus + exp.prestigeCount * 15);
}

/**
 * Computes combined Korak 4 Expansion & Prestige global multiplier
 */
export function getExpansionGlobalMultiplier(exp: ExpansionState): {
  total: number;
  skyscraperMult: number;
  factoryMult: number;
  campusMult: number;
  wingsMult: number;
  prestigeMult: number;
} {
  // Phase 2: Skyscraper floors (+15% each) + hired staff (+20% passive bonus each!)
  let skyscraperMult = 1;
  if (exp.skyscraperUnlocked) {
    const floorBonus =
      (exp.floors.marketing ? 0.15 : 0) +
      (exp.floors.rnd ? 0.2 : 0) +
      (exp.floors.serverRoom ? 0.25 : 0);
    const staffBonus = (exp.hiredEngineers + exp.hiredManagers) * 0.2;
    skyscraperMult = 1 + floorBonus + staffBonus;
  }

  // Phase 3: Robot Factory + deployed mini-robots (+1% per mini-robot up to +250%, + line bonuses)
  let factoryMult = 1;
  if (exp.factoryUnlocked) {
    const lineBonus = exp.conveyors * 0.25 + exp.printers3d * 0.4 + exp.assemblyLines * 0.65;
    const miniBonus = Math.min(2.5, exp.miniRobotsBuilt * 0.01);
    factoryMult = 1 + lineBonus + miniBonus;
  }

  // Phase 4: Data Campus (balanced cooling + solar + quantum)
  const campusMult = getCampusBalance(exp).multiplier;

  // Korak 8C: Left Wing, Right Wing & Sky-Deck Vertical Expansion multiplier
  const wingsMult = getSpatialWingBonuses(exp).hqMultiplier;

  // Phase 5: Permanent Prestige Multiplier
  const prestigeMult = Math.max(1, exp.prestigePermanentMultiplier);

  return {
    total: skyscraperMult * factoryMult * campusMult * wingsMult * prestigeMult,
    skyscraperMult,
    factoryMult,
    campusMult,
    wingsMult,
    prestigeMult,
  };
}

export function getCurrentPhaseNumber(exp: ExpansionState): 1 | 2 | 3 | 4 | 5 {
  if (exp.prestigeCount > 0) return 5;
  if (exp.campusUnlocked) return 4;
  if (exp.factoryUnlocked) return 3;
  if (exp.skyscraperUnlocked) return 2;
  return 1;
}

export function getCurrentPhaseTitle(phase: 1 | 2 | 3 | 4 | 5, lang: Lang): string {
  const map: Record<1 | 2 | 3 | 4 | 5, [string, string]> = {
    1: ['Faza 1 · Garaža / Start-up', 'Phase 1 · Garage / Start-up'],
    2: ['Faza 2 · RAXDEV Stolpnica', 'Phase 2 · RAXDEV Skyscraper'],
    3: ['Faza 3 · Tovarna robotkov', 'Phase 3 · Robot Factory'],
    4: ['Faza 4 · Podatkovni kampus', 'Phase 4 · Data Campus'],
    5: ['Faza 5 · Prestige Megakorporacija', 'Phase 5 · Prestige Megacorp'],
  };
  return lang === 'sl' ? map[phase][0] : map[phase][1];
}

// ---------------------------------------------------------------------------
// MONTHLY SEASONAL RXP LEADERBOARD REWARDS & RESET COUNTDOWN
// ---------------------------------------------------------------------------

export interface SeasonMilestoneReward {
  id: string;
  rxpRequired: number;
  diamonds: number;
  rx: number;
  titleSl: string;
  titleEn: string;
}

export const MONTHLY_SEASON_MILESTONES: SeasonMilestoneReward[] = [
  {
    id: 'm1',
    rxpRequired: 500,
    diamonds: 3,
    rx: 500,
    titleSl: 'Sezonski Zagon (500 RXP)',
    titleEn: 'Season Kickoff (500 RXP)',
  },
  {
    id: 'm2',
    rxpRequired: 5_000,
    diamonds: 8,
    rx: 2_500,
    titleSl: 'Top 15 Kandidat (5K RXP)',
    titleEn: 'Top 15 Contender (5K RXP)',
  },
  {
    id: 'm3',
    rxpRequired: 25_000,
    diamonds: 20,
    rx: 12_000,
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
