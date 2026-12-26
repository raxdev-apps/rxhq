import type { AgentId, AgentState, Lang } from '../types/bothq';

/**
 * RXHQ 2.0 — Core Dual-Currency Constants, City Plots, Research Tree,
 * Delivery Fleet, Power Grid (OpEx), and Orbital Megaproject.
 *
 * Fixed conversion anchor: 1,000 mRX (mini RXcoin) = 1 RX (RXcoin), 100 RX = 1 💎 RAX Diamond.
 * INTERNAL balancing anchor ONLY (NEVER mention EUR/euros in user-facing UI):
 * 1 RX = 0.01 EUR (1 euro cent) -> 100 RX = 1 EUR, 1,000 RX = 10 EUR.
 */

export const ECONOMY_VERSION = 3;
export const MRX_PER_RX = 1000;
/** Diamant nazaj v RX, isti tečaj v obe smeri. Enako v rx_gems_to_rx na strežniku. */
export const RX_ZA_DIAMANT = 100;
export const RX_PER_DIAMOND = 100;
/** Internal balancing anchor only (1 RX = 1 euro cent -> 100 RX = 1 EUR). NEVER display EUR in UI. */
export const INTERNAL_RX_PER_EUR = 100;
export const FOUNDER_V1_BONUS_RX = 5;
export const FOUNDER_V1_START_MRX = 250;
export const CONSTRUCTION_SPEEDUP_SECONDS = 15 * 60; // -15 min per boost
export const CONSTRUCTION_SPEEDUP_ENERGY_COST = 15;
export const CONSTRUCTION_SPEEDUP_DIAMOND_COST = 1;

export interface RxToDiamondPack {
  id: string;
  rxCost: number;
  diamonds: number;
  bonusLabelSl: string;
  bonusLabelEn: string;
}

/** One-way RX -> 💎 RAX Diamond conversion tiers (RX sink for permanent cross-game super upgrades) */
export const RX_TO_DIAMOND_PACKS: readonly RxToDiamondPack[] = [
  {
    id: 'diamond_1',
    rxCost: 100,
    diamonds: 1,
    bonusLabelSl: 'Osnovni tečaj',
    bonusLabelEn: 'Base rate',
  },
  {
    id: 'diamond_5',
    rxCost: 500,
    diamonds: 5,
    bonusLabelSl: 'Osnovni tečaj',
    bonusLabelEn: 'Base rate',
  },
  {
    id: 'diamond_10',
    rxCost: 1000,
    diamonds: 10,
    bonusLabelSl: 'Osnovni tečaj',
    bonusLabelEn: 'Base rate',
  },
];

// ---------------------------------------------------------------------------
// 4 EXTERIOR 3D CITY PLOTS (RAXDEV TECH CITY)
// ---------------------------------------------------------------------------

export type CityPlotKey = 'west_solar' | 'south_logistics' | 'east_refinery' | 'north_rd_spire';

export interface CityPlotLevelDef {
  level: 1 | 2 | 3;
  costMrx: number;
  costRx: number;
  durationSec: number; // Realistic pace: 2 min -> 2 hours
  benefitSl: string;
  benefitEn: string;
}

export interface CityPlotConfig {
  key: CityPlotKey;
  nameSl: string;
  nameEn: string;
  roleSl: string;
  roleEn: string;
  descSl: string;
  descEn: string;
  accent: string;
  /** World coordinates in RxHqOffice3D */
  worldX: number;
  worldZ: number;
  levels: readonly [CityPlotLevelDef, CityPlotLevelDef, CityPlotLevelDef];
}

export const CITY_PLOT_ORDER: CityPlotKey[] = [
  'west_solar',
  'south_logistics',
  'east_refinery',
  'north_rd_spire',
];

export const CITY_PLOT_CONFIGS: Record<CityPlotKey, CityPlotConfig> = {
  west_solar: {
    key: 'west_solar',
    nameSl: 'Zahodno Solarno Polje',
    nameEn: 'West Solar Park',
    roleSl: 'Čista Energija (MW)',
    roleEn: 'Clean Power (MW)',
    descSl: 'Sončne elektrarne in baterijski hranilniki napajajo rastočo bazo brez padca učinkovitosti.',
    descEn: 'Photovoltaic arrays & battery banks power your expanding city at 100% grid efficiency.',
    accent: '#F5B951',
    worldX: -24.5,
    worldZ: 22.0,
    levels: [
      {
        level: 1,
        costMrx: 450,
        costRx: 0,
        durationSec: 120, // 2 min
        benefitSl: '+28 MW moči · +8 % HQ mRX',
        benefitEn: '+28 MW grid · +8% HQ mRX',
      },
      {
        level: 2,
        costMrx: 2_400,
        costRx: 2,
        durationSec: 720, // 12 min
        benefitSl: '+65 MW moči · +18 % HQ mRX',
        benefitEn: '+65 MW grid · +18% HQ mRX',
      },
      {
        level: 3,
        costMrx: 11_000,
        costRx: 8,
        durationSec: 2_700, // 45 min
        benefitSl: '+130 MW moči · +32 % HQ mRX',
        benefitEn: '+130 MW grid · +32% HQ mRX',
      },
    ],
  },
  south_logistics: {
    key: 'south_logistics',
    nameSl: 'Južni Logistični Terminal',
    nameEn: 'South Logistics Hub',
    roleSl: 'Flota & Skladišče',
    roleEn: 'Fleet & Warehouse',
    descSl: 'Nakladalne rampe za avtonomne E-tovornjake, večje skladišče in hitrejše B2B dostave.',
    descEn: 'Autonomous E-truck bays, expanded storage capacity, and faster B2B contract payouts.',
    accent: '#38BDF8',
    worldX: -9.5,
    worldZ: 22.0,
    levels: [
      {
        level: 1,
        costMrx: 650,
        costRx: 0,
        durationSec: 180, // 3 min
        benefitSl: '+1 mesto za floto · +45 skladišče · +12 % prodaja',
        benefitEn: '+1 fleet bay · +45 storage · +12% sales',
      },
      {
        level: 2,
        costMrx: 3_200,
        costRx: 3,
        durationSec: 1_080, // 18 min
        benefitSl: '+2 mesti za floto · +110 skladišče · +24 % prodaja',
        benefitEn: '+2 fleet bays · +110 storage · +24% sales',
      },
      {
        level: 3,
        costMrx: 14_000,
        costRx: 10,
        durationSec: 3_600, // 60 min
        benefitSl: '+4 mesta za floto · +220 skladišče · +40 % prodaja',
        benefitEn: '+4 fleet bays · +220 storage · +40% sales',
      },
    ],
  },
  east_refinery: {
    key: 'east_refinery',
    nameSl: 'Vzhodna Rafinerija Surovin',
    nameEn: 'East Materials Refinery',
    roleSl: 'Silicij, Litij & Hlajenje',
    roleEn: 'Silicon, Lithium & Coolant',
    descSl: 'Avtomatsko pridobiva in čisti ključne surovine za 3-stopenjsko proizvodno verigo.',
    descEn: 'Automatically refines silicon, lithium cells, and coolant gel for your factory lines.',
    accent: '#4ADE80',
    worldX: 24.5,
    worldZ: 22.0,
    levels: [
      {
        level: 1,
        costMrx: 850,
        costRx: 1,
        durationSec: 240, // 4 min
        benefitSl: '+3.5 surovin/min · +10 % HQ mRX',
        benefitEn: '+3.5 raw/min · +10% HQ mRX',
      },
      {
        level: 2,
        costMrx: 4_200,
        costRx: 4,
        durationSec: 1_500, // 25 min
        benefitSl: '+9 surovin/min · +22 % HQ mRX',
        benefitEn: '+9 raw/min · +22% HQ mRX',
      },
      {
        level: 3,
        costMrx: 18_000,
        costRx: 12,
        durationSec: 4_500, // 75 min
        benefitSl: '+20 surovin/min · +38 % HQ mRX',
        benefitEn: '+20 raw/min · +38% HQ mRX',
      },
    ],
  },
  north_rd_spire: {
    key: 'north_rd_spire',
    nameSl: 'Severni R&D Park & Stolp',
    nameEn: 'North R&D Spire Park',
    roleSl: 'Raziskave & Megaprojekt',
    roleEn: 'R&D & Megaproject',
    descSl: 'Pospešuje R&D raziskave, doda 3. gradbeno ekipo in odklene Orbitalni Megaprojekt.',
    descEn: 'Accelerates R&D tech, unlocks a 3rd Builder Crew, and anchors the Orbital Megaproject.',
    accent: '#C084FC',
    worldX: 27.5,
    worldZ: -19.0,
    levels: [
      {
        level: 1,
        costMrx: 1_800,
        costRx: 3,
        durationSec: 600, // 10 min
        benefitSl: '-15 % čas R&D · +15 % HQ mRX',
        benefitEn: '-15% R&D time · +15% HQ mRX',
      },
      {
        level: 2,
        costMrx: 7_500,
        costRx: 8,
        durationSec: 2_400, // 40 min
        benefitSl: '+1 Gradbena Ekipa · -30 % čas R&D · +30 % HQ mRX',
        benefitEn: '+1 Builder Crew · -30% R&D time · +30% HQ mRX',
      },
      {
        level: 3,
        costMrx: 28_000,
        costRx: 20,
        durationSec: 7_200, // 120 min (2 h)
        benefitSl: 'Odklene Orbitalni Megaprojekt · -45 % čas R&D · +55 % HQ mRX',
        benefitEn: 'Unlocks Orbital Megaproject · -45% R&D time · +55% HQ mRX',
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// 5-STAGE MEGAPROJECT: RAXDEV ORBITALNA POVEZAVA (LATE-GAME RX SINK)
// ---------------------------------------------------------------------------

export interface MegaprojectStageDef {
  stage: 1 | 2 | 3 | 4 | 5;
  titleSl: string;
  titleEn: string;
  costMrx: number;
  costRx: number;
  requiredProductId: 'ai_chip' | 'creative_pack' | 'voxel_core' | 'quantum_unit';
  requiredProductQty: number;
  durationSec: number; // 1 h -> 4 h
  bonusSl: string;
  bonusEn: string;
  hqAdditiveBonus: number;
}

export const MEGAPROJECT_STAGES: readonly MegaprojectStageDef[] = [
  {
    stage: 1,
    titleSl: 'Faza 1 · Temelji Orbitalnega Stolpa',
    titleEn: 'Stage 1 · Orbital Tower Foundation',
    costMrx: 22_000,
    costRx: 15,
    requiredProductId: 'ai_chip',
    requiredProductQty: 25,
    durationSec: 3_600, // 1 h
    bonusSl: '+25 % HQ mRX · +10 % prodaja pogodb',
    bonusEn: '+25% HQ mRX · +10% contract margin',
    hqAdditiveBonus: 0.25,
  },
  {
    stage: 2,
    titleSl: 'Faza 2 · Kvantni Oddajni Obroč',
    titleEn: 'Stage 2 · Quantum Relay Ring',
    costMrx: 45_000,
    costRx: 30,
    requiredProductId: 'creative_pack',
    requiredProductQty: 20,
    durationSec: 5_400, // 1.5 h
    bonusSl: '+40 % HQ mRX · +25 MW čiste moči',
    bonusEn: '+40% HQ mRX · +25 MW clean power',
    hqAdditiveBonus: 0.4,
  },
  {
    stage: 3,
    titleSl: 'Faza 3 · Avtonomna Sestavljalna Kupola',
    titleEn: 'Stage 3 · Autonomous Assembly Dome',
    costMrx: 85_000,
    costRx: 50,
    requiredProductId: 'voxel_core',
    requiredProductQty: 18,
    durationSec: 7_200, // 2 h
    bonusSl: '+60 % HQ mRX · +25 % hitrost proizvodnje',
    bonusEn: '+60% HQ mRX · +25% factory speed',
    hqAdditiveBonus: 0.6,
  },
  {
    stage: 4,
    titleSl: 'Faza 4 · Stratosferski Laser Link',
    titleEn: 'Stage 4 · Stratospheric Laser Link',
    costMrx: 150_000,
    costRx: 80,
    requiredProductId: 'quantum_unit',
    requiredProductQty: 12,
    durationSec: 10_800, // 3 h
    bonusSl: '+85 % HQ mRX · +1 RX bonus na velike pogodbe',
    bonusEn: '+85% HQ mRX · +1 RX bonus on large orders',
    hqAdditiveBonus: 0.85,
  },
  {
    stage: 5,
    titleSl: 'Faza 5 · RAXDEV Orbitalni Svetilnik',
    titleEn: 'Stage 5 · RAXDEV Orbital Beacon',
    costMrx: 280_000,
    costRx: 140,
    requiredProductId: 'quantum_unit',
    requiredProductQty: 25,
    durationSec: 14_400, // 4 h
    bonusSl: '+120 % HQ mRX · +50 MW · Prestizhni 3D žarek v nebo',
    bonusEn: '+120% HQ mRX · +50 MW · Prestigious 3D sky-beam',
    hqAdditiveBonus: 1.2,
  },
];

// ---------------------------------------------------------------------------
// R&D TECH TREE (12 TIMED RESEARCH NODES ACROSS 4 BRANCHES)
// ---------------------------------------------------------------------------

export type ResearchBranch = 'mining' | 'construction' | 'logistics' | 'energy';

export type ResearchNodeId =
  | 'mine_algo_1'
  | 'mine_algo_2'
  | 'mine_quantum'
  | 'build_speed_1'
  | 'build_crew_2'
  | 'build_nano'
  | 'prod_extract_1'
  | 'log_droni'
  | 'prod_margin_max'
  | 'grid_smart_1'
  | 'grid_solar_2'
  | 'grid_fusion';

export interface ResearchNodeDef {
  id: ResearchNodeId;
  branch: ResearchBranch;
  tier: 1 | 2 | 3;
  requires?: ResearchNodeId;
  titleSl: string;
  titleEn: string;
  effectSl: string;
  effectEn: string;
  costMrx: number;
  costRx: number;
  durationSec: number; // 3 min -> 2 h
}

export const RESEARCH_NODES: readonly ResearchNodeDef[] = [
  // Branch 1: Mining & Algorithms
  {
    id: 'mine_algo_1',
    branch: 'mining',
    tier: 1,
    titleSl: 'Optimizacija Hash Jedra',
    titleEn: 'Hash Core Optimization',
    effectSl: '+15 % proizvodnja mRX vseh robotkov',
    effectEn: '+15% mRX mining across all robots',
    costMrx: 320,
    costRx: 0,
    durationSec: 180, // 3 min
  },
  {
    id: 'mine_algo_2',
    branch: 'mining',
    tier: 2,
    requires: 'mine_algo_1',
    titleSl: 'Nevronski Majnerski Protokol',
    titleEn: 'Neural Mining Protocol',
    effectSl: '+25 % proizvodnja mRX · +15 % RXP',
    effectEn: '+25% mRX mining · +15% RXP',
    costMrx: 1_500,
    costRx: 2,
    durationSec: 900, // 15 min
  },
  {
    id: 'mine_quantum',
    branch: 'mining',
    tier: 3,
    requires: 'mine_algo_2',
    titleSl: 'Kvantno Verificiranje Blokov',
    titleEn: 'Quantum Block Verification',
    effectSl: '+45 % proizvodnja mRX · +10 % offline sef',
    effectEn: '+45% mRX mining · +10% offline vault',
    costMrx: 7_500,
    costRx: 8,
    durationSec: 3_600, // 60 min
  },

  // Branch 2: Construction & Crews
  {
    id: 'build_speed_1',
    branch: 'construction',
    tier: 1,
    titleSl: 'Modularni Gradbeni Odri',
    titleEn: 'Modular Scaffolding',
    effectSl: '-15 % čas vseh gradenj',
    effectEn: '-15% build time for all structures',
    costMrx: 400,
    costRx: 0,
    durationSec: 240, // 4 min
  },
  {
    id: 'build_crew_2',
    branch: 'construction',
    tier: 2,
    requires: 'build_speed_1',
    titleSl: 'Druga Gradbena Ekipa',
    titleEn: 'Second Builder Crew',
    effectSl: '+1 aktivno gradbišče hkrati (skupaj 2)',
    effectEn: '+1 simultaneous construction slot (total 2)',
    costMrx: 1_900,
    costRx: 3,
    durationSec: 1_200, // 20 min
  },
  {
    id: 'build_nano',
    branch: 'construction',
    tier: 3,
    requires: 'build_crew_2',
    titleSl: 'Avtonomni Gradbeni Žerjavi',
    titleEn: 'Autonomous Tower Cranes',
    effectSl: 'Dodatnih -20 % časa vseh gradenj',
    effectEn: 'Additional -20% construction duration',
    costMrx: 9_500,
    costRx: 10,
    durationSec: 5_400, // 90 min
  },

  // Branch 3: Production & Fleet Logistics
  {
    id: 'prod_extract_1',
    branch: 'logistics',
    tier: 1,
    titleSl: 'Precizna Ekstrakcija Surovin',
    titleEn: 'Precision Raw Extraction',
    effectSl: '+40 % samodejno pridobivanje silicija, litija in hlajenja',
    effectEn: '+40% passive silicon, lithium & coolant extraction',
    costMrx: 480,
    costRx: 0,
    durationSec: 300, // 5 min
  },
  {
    id: 'log_droni',
    branch: 'logistics',
    tier: 2,
    requires: 'prod_extract_1',
    titleSl: 'Avtonomni Tovorni Droni',
    titleEn: 'Autonomous Cargo Drones',
    effectSl: 'Odklene nakup Tovornih Dronov za 3D Helipad',
    effectEn: 'Unlocks Cargo Drones for the 3D Helipad',
    costMrx: 2_600,
    costRx: 4,
    durationSec: 1_500, // 25 min
  },
  {
    id: 'prod_margin_max',
    branch: 'logistics',
    tier: 3,
    requires: 'log_droni',
    titleSl: 'Globalne B2B Pogodbe',
    titleEn: 'Global B2B Freight Contracts',
    effectSl: '+35 % izplačilo vseh B2B naročil · hitrejša flota',
    effectEn: '+35% B2B contract payouts · faster fleet',
    costMrx: 9_000,
    costRx: 10,
    durationSec: 4_500, // 75 min
  },

  // Branch 4: Green Power & Cooling OpEx
  {
    id: 'grid_smart_1',
    branch: 'energy',
    tier: 1,
    titleSl: 'Pametno Razporejanje Moči',
    titleEn: 'Smart Grid Load Balancing',
    effectSl: '-20 % poraba omrežne moči (MW) celotnega HQ',
    effectEn: '-20% MW power consumption across HQ',
    costMrx: 380,
    costRx: 0,
    durationSec: 240, // 4 min
  },
  {
    id: 'grid_solar_2',
    branch: 'energy',
    tier: 2,
    requires: 'grid_smart_1',
    titleSl: 'Visokoizkoristne Celice v2',
    titleEn: 'High-Yield Solar Cells v2',
    effectSl: '+35 % proizvodnja MW iz vseh solarnih elektrarn',
    effectEn: '+35% MW output from all solar plants',
    costMrx: 2_000,
    costRx: 2,
    durationSec: 1_200, // 20 min
  },
  {
    id: 'grid_fusion',
    branch: 'energy',
    tier: 3,
    requires: 'grid_solar_2',
    titleSl: 'Mikro-Fuzijsko Jedro',
    titleEn: 'Micro-Fusion Core',
    effectSl: '+85 MW stalne čiste energije · +20 % HQ mRX',
    effectEn: '+85 MW clean baseline power · +20% HQ mRX',
    costMrx: 12_500,
    costRx: 14,
    durationSec: 7_200, // 2 h
  },
];

export interface ActiveResearch {
  nodeId: ResearchNodeId;
  startedAt: number;
  endsAt: number;
  durationSec: number;
}

export interface ResearchState {
  completed: ResearchNodeId[];
  active: ActiveResearch | null;
}

export function createInitialResearchState(): ResearchState {
  return {
    completed: [],
    active: null,
  };
}

export function getResearchBonuses(completed: ResearchNodeId[]): {
  hqAdditiveBonus: number;
  buildTimeMultiplier: number;
  extraBuilderCrews: number;
  rawExtractionMultiplier: number;
  cargoDronesUnlocked: boolean;
  orderPayoutMultiplier: number;
  fleetSpeedMultiplier: number;
  mwLoadMultiplier: number;
  solarMwMultiplier: number;
  bonusFlatMw: number;
  rxpMultiplier: number;
} {
  const has = (id: ResearchNodeId) => completed.includes(id);
  return {
    hqAdditiveBonus:
      (has('mine_algo_1') ? 0.15 : 0) +
      (has('mine_algo_2') ? 0.25 : 0) +
      (has('mine_quantum') ? 0.45 : 0) +
      (has('grid_fusion') ? 0.2 : 0),
    buildTimeMultiplier:
      (has('build_speed_1') ? 0.85 : 1) * (has('build_nano') ? 0.8 : 1),
    extraBuilderCrews: has('build_crew_2') ? 1 : 0,
    rawExtractionMultiplier: has('prod_extract_1') ? 1.4 : 1,
    cargoDronesUnlocked: has('log_droni'),
    orderPayoutMultiplier: has('prod_margin_max') ? 1.35 : 1,
    fleetSpeedMultiplier: has('prod_margin_max') ? 1.2 : 1,
    mwLoadMultiplier: has('grid_smart_1') ? 0.8 : 1,
    solarMwMultiplier: has('grid_solar_2') ? 1.35 : 1,
    bonusFlatMw: has('grid_fusion') ? 85 : 0,
    rxpMultiplier: has('mine_algo_2') ? 1.15 : 1,
  };
}

// ---------------------------------------------------------------------------
// POWER GRID (MW OpEx) — REALISTIC NON-PUNITIVE EFFICIENCY BALANCE
// ---------------------------------------------------------------------------

export interface PowerGridSummary {
  supplyMw: number;
  loadMw: number;
  netMw: number;
  efficiency: number; // 0.45 .. 1.0
  efficiencyPct: number; // 45 .. 100
  status: 'optimal' | 'strained' | 'overload';
}

export function computePowerGridSummary(params: {
  agents: Record<AgentId, AgentState>;
  westWingLevel: number;
  eastWingLevel: number;
  skyDeckLevel: number;
  skyscraperUnlocked: boolean;
  floorsCount: number;
  factoryUnlocked: boolean;
  factoryLinesCount: number;
  campusUnlocked: boolean;
  solarPlants: number;
  coolingTowers: number;
  quantumUnits: number;
  cityPlots: Record<CityPlotKey, number>;
  megaprojectStage: number;
  completedResearch: ResearchNodeId[];
}): PowerGridSummary {
  const rd = getResearchBonuses(params.completedResearch);

  const unlockedAgents = Object.values(params.agents).filter((a) => a.unlocked).length;
  const solarPlotLvl = params.cityPlots.west_solar ?? 0;
  const logisticsPlotLvl = params.cityPlots.south_logistics ?? 0;
  const refineryPlotLvl = params.cityPlots.east_refinery ?? 0;
  const spirePlotLvl = params.cityPlots.north_rd_spire ?? 0;

  const solarPlotMw = solarPlotLvl === 1 ? 28 : solarPlotLvl === 2 ? 65 : solarPlotLvl >= 3 ? 130 : 0;
  const campusSolarMw = params.campusUnlocked ? params.solarPlants * 22 + params.coolingTowers * 12 : 0;
  const megaBonusMw =
    (params.megaprojectStage >= 2 ? 25 : 0) + (params.megaprojectStage >= 5 ? 50 : 0);

  const supplyMw = Math.round(
    36 + (solarPlotMw + campusSolarMw) * rd.solarMwMultiplier + megaBonusMw + rd.bonusFlatMw
  );

  const rawLoad =
    unlockedAgents * 3.5 +
    params.westWingLevel * 7 +
    params.eastWingLevel * 6 +
    params.skyDeckLevel * 8 +
    (params.skyscraperUnlocked ? 16 + params.floorsCount * 5 : 0) +
    (params.factoryUnlocked ? 24 + params.factoryLinesCount * 5 : 0) +
    (params.campusUnlocked ? 22 + params.quantumUnits * 26 : 0) +
    logisticsPlotLvl * 6 +
    refineryPlotLvl * 9 +
    spirePlotLvl * 10;

  const loadMw = Math.max(4, Math.round(rawLoad * rd.mwLoadMultiplier));
  const netMw = supplyMw - loadMw;

  let efficiency = 1;
  if (loadMw > supplyMw) {
    const ratio = supplyMw / Math.max(1, loadMw);
    efficiency = Math.max(0.45, Math.min(1, ratio));
  }
  const efficiencyPct = Math.round(efficiency * 100);
  const status: 'optimal' | 'strained' | 'overload' =
    efficiencyPct >= 95 ? 'optimal' : efficiencyPct >= 72 ? 'strained' : 'overload';

  return {
    supplyMw,
    loadMw,
    netMw,
    efficiency,
    efficiencyPct,
    status,
  };
}

export function formatLongDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getBranchLabel(branch: ResearchBranch, lang: Lang): string {
  if (lang === 'sl') {
    switch (branch) {
      case 'mining':
        return 'Majnanje & Algoritmi';
      case 'construction':
        return 'Gradbeništvo & Ekipe';
      case 'logistics':
        return 'Proizvodnja & Flota';
      case 'energy':
        return 'Zelena Energija (MW)';
    }
  }
  switch (branch) {
    case 'mining':
      return 'Mining & Algorithms';
    case 'construction':
      return 'Construction & Crews';
    case 'logistics':
      return 'Production & Fleet';
    case 'energy':
      return 'Green Power (MW)';
  }
}
