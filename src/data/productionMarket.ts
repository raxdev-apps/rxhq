import type { AgentId, AgentState, Lang } from '../types/bothq';
import { getResearchBonuses } from './economyV2';
import {
  getCityPlotBonusSummary,
  getSpatialWingBonuses,
  type ExpansionState,
} from './expansionPhases';

export type RawMaterialId = 'silicon' | 'lithium' | 'coolant';
export type ProductId = 'ai_chip' | 'creative_pack' | 'voxel_core' | 'quantum_unit';
export type FleetVehicleType = 'e_van' | 'e_truck' | 'cargo_drone';

export const RAW_MATERIAL_ORDER: RawMaterialId[] = ['silicon', 'lithium', 'coolant'];

export const PRODUCT_ORDER: ProductId[] = [
  'ai_chip',
  'creative_pack',
  'voxel_core',
  'quantum_unit',
];

export const FLEET_VEHICLE_ORDER: FleetVehicleType[] = ['e_van', 'e_truck', 'cargo_drone'];

export interface RawMaterialDef {
  id: RawMaterialId;
  nameSl: string;
  nameEn: string;
  descSl: string;
  descEn: string;
  accent: string;
  baseRatePerMin: number;
  batchOrderQty: number;
  batchOrderCostMrx: number;
}

export const RAW_MATERIAL_DEFS: Record<RawMaterialId, RawMaterialDef> = {
  silicon: {
    id: 'silicon',
    nameSl: 'Čisti Silicij',
    nameEn: 'Pure Silicon',
    descSl: 'Osnovna surovina za AI Čipe, Kreativne Pakete in jedra.',
    descEn: 'Core substrate for AI Chips, Creative Suites, and cores.',
    accent: '#4ADE80',
    baseRatePerMin: 5.5,
    batchOrderQty: 14,
    batchOrderCostMrx: 55,
  },
  lithium: {
    id: 'lithium',
    nameSl: 'Litijeve Celice',
    nameEn: 'Lithium Cells',
    descSl: 'Energijske celice za Kreativne Pakete in avtonomna jedra.',
    descEn: 'High-density cells for Creative Suites and autonomous cores.',
    accent: '#38BDF8',
    baseRatePerMin: 3.2,
    batchOrderQty: 10,
    batchOrderCostMrx: 75,
  },
  coolant: {
    id: 'coolant',
    nameSl: 'Hladilni Gel',
    nameEn: 'Cryo Coolant Gel',
    descSl: 'Toplotna zaščita za Baby-Bot Jedra in Kvantne Module.',
    descEn: 'Thermal fluid required for Mini-Bot Cores & Quantum Modules.',
    accent: '#C084FC',
    baseRatePerMin: 1.8,
    batchOrderQty: 8,
    batchOrderCostMrx: 110,
  },
};

export interface ProductDef {
  id: ProductId;
  nameSl: string;
  nameEn: string;
  deptSl: string;
  deptEn: string;
  descSl: string;
  descEn: string;
  accent: string;
  /** Fixed anti-inflation base unit value in mRX (modulated by market demand & logistics) */
  baseRxFloor: number;
  rxSecScale: number; // kept minimal for subtle progression without inflation
  baseRatePerMin: number;
  manualBatchSize: number;
  leadAgents: AgentId[];
  /** Tier-1 raw material inputs consumed per crafted unit */
  recipe: Partial<Record<RawMaterialId, number>>;
}

export const PRODUCT_DEFS: Record<ProductId, ProductDef> = {
  ai_chip: {
    id: 'ai_chip',
    nameSl: 'AI Čip v2',
    nameEn: 'AI Chip v2',
    deptSl: 'RXDEV1 & Arhitekt',
    deptEn: 'RXDEV1 & Architect',
    descSl: 'Osnovni nevronski procesorji iz čistega silicija.',
    descEn: 'Core neural processors refined from pure silicon.',
    accent: '#4ADE80',
    baseRxFloor: 24,
    rxSecScale: 0,
    baseRatePerMin: 4.5,
    manualBatchSize: 2,
    leadAgents: ['scout', 'creator'],
    recipe: { silicon: 1 },
  },
  creative_pack: {
    id: 'creative_pack',
    nameSl: 'Kreativni Paket',
    nameEn: 'Creative Suite',
    deptSl: 'Kreativc & Bankir',
    deptEn: 'Creative & Banker',
    descSl: 'Oblikovalski moduli in napajalne enote za poslovne stranke.',
    descEn: 'Design systems & powered modules ready for client licensing.',
    accent: '#FB923C',
    baseRxFloor: 62,
    rxSecScale: 0,
    baseRatePerMin: 2.8,
    manualBatchSize: 2,
    leadAgents: ['closer', 'manager'],
    recipe: { silicon: 1, lithium: 1 },
  },
  voxel_core: {
    id: 'voxel_core',
    nameSl: 'Baby-Bot Jedro',
    nameEn: 'Mini-Bot Core',
    deptSl: 'Inženir & Tovarna',
    deptEn: 'Engineer & Factory',
    descSl: 'Avtonomna hlajena vezja s tekočega traku za male pomočnike.',
    descEn: 'Cooled autonomous circuit cores assembled in the factory.',
    accent: '#38BDF8',
    baseRxFloor: 155,
    rxSecScale: 0,
    baseRatePerMin: 1.8,
    manualBatchSize: 1,
    leadAgents: ['sparky', 'oracle'],
    recipe: { silicon: 2, lithium: 2, coolant: 1 },
  },
  quantum_unit: {
    id: 'quantum_unit',
    nameSl: 'Kvantni Modul',
    nameEn: 'Quantum Module',
    deptSl: 'Podatkovni Kampus',
    deptEn: 'Data Campus',
    descSl: 'Vrhunska kriogeno hlajena strojna oprema z najvišjo maržo in redkimi RX.',
    descEn: 'Flagship cryo-cooled compute hardware yielding top mRX and scarce RX.',
    accent: '#C4B5FD',
    baseRxFloor: 390,
    rxSecScale: 0,
    baseRatePerMin: 0.95,
    manualBatchSize: 1,
    leadAgents: ['oracle', 'sparky'],
    recipe: { silicon: 3, lithium: 2, coolant: 3 },
  },
};

export interface FleetVehicleConfig {
  type: FleetVehicleType;
  nameSl: string;
  nameEn: string;
  descSl: string;
  descEn: string;
  capacity: number;
  tripSeconds: number;
  payoutBonusPct: number;
  costMrx: number;
  costRx: number;
  requiresResearch?: 'log_droni';
  accent: string;
}

export const FLEET_VEHICLE_CONFIGS: Record<FleetVehicleType, FleetVehicleConfig> = {
  e_van: {
    type: 'e_van',
    nameSl: 'Električni Kombi',
    nameEn: 'Electric Delivery Van',
    descSl: 'Hiter mestni kombi za začetna B2B naročila.',
    descEn: 'Agile urban electric van for starter B2B contracts.',
    capacity: 18,
    tripSeconds: 32,
    payoutBonusPct: 0,
    costMrx: 420,
    costRx: 0,
    accent: '#4ADE80',
  },
  e_truck: {
    type: 'e_truck',
    nameSl: 'Težki E-Tovornjak',
    nameEn: 'Heavy Autonomous E-Truck',
    descSl: 'Velika nosilnost za večje pogodbe in +15 % marže na dostavo.',
    descEn: 'High-capacity heavy freight truck with +15% delivery payout.',
    capacity: 50,
    tripSeconds: 60,
    payoutBonusPct: 15,
    costMrx: 1_650,
    costRx: 2,
    accent: '#38BDF8',
  },
  cargo_drone: {
    type: 'cargo_drone',
    nameSl: 'Tovorni Dron (Helipad)',
    nameEn: 'Cargo Drone (Helipad)',
    descSl: 'Vzleta s 3D Helipada · najhitrejša 20s dostava in +25 % bonus.',
    descEn: 'Launches from 3D Helipad · ultra-fast 20s transit and +25% bonus.',
    capacity: 36,
    tripSeconds: 20,
    payoutBonusPct: 25,
    costMrx: 3_400,
    costRx: 5,
    requiresResearch: 'log_droni',
    accent: '#F5B951',
  },
};

export interface FleetVehicleInstance {
  id: string;
  type: FleetVehicleType;
}

export interface ActiveDelivery {
  id: string;
  vehicleId: string;
  vehicleType: FleetVehicleType;
  buyerLabel: string;
  startedAt: number;
  endsAt: number;
  payoutMrx: number;
  payoutScarceRx: number;
  rewardRxp: number;
  rewardDiamonds: number;
  unitCount: number;
}

export interface CustomerOrderItem {
  productId: ProductId;
  qty: number;
}

export interface CustomerOrder {
  id: string;
  buyerSl: string;
  buyerEn: string;
  titleSl: string;
  titleEn: string;
  items: CustomerOrderItem[];
  bonusMultiplier: number; // e.g. 1.35 -> +35% over spot market
  rewardRxp: number;
  rewardDiamonds: number;
  /** Optional scarce RXcoin bonus on mid/high-tier B2B contracts */
  rewardScarceRx?: number;
  createdAt: number;
}

export interface ProductionMarketState {
  /** Tier 1 Raw Material inventory */
  rawInventory: Record<RawMaterialId, number>;
  rawProgress: Record<RawMaterialId, number>;
  /** Tier 2/3 Finished Product inventory */
  inventory: Record<ProductId, number>;
  /** Fractional progress 0..1 toward next auto-crafted unit */
  progress: Record<ProductId, number>;
  /** Live market demand multiplier per product (0.85 .. 1.65) */
  marketMultipliers: Record<ProductId, number>;
  marketTrend: Record<ProductId, 'up' | 'flat' | 'down'>;
  lastMarketShiftAt: number;
  warehouseLevel: number;
  orders: CustomerOrder[];
  /** Delivery Fleet & Active In-Transit Shipments */
  fleet: FleetVehicleInstance[];
  activeDeliveries: ActiveDelivery[];
  totalSalesRx: number;
  totalUnitsSold: number;
  ordersShipped: number;
  manualCraftsCount: number;
}

const STORAGE_KEY = 'rxhq_production_market_v2';
export const MARKET_SHIFT_INTERVAL_MS = 50_000;

const BUYER_POOL: Array<{
  buyerSl: string;
  buyerEn: string;
  titleSl: string;
  titleEn: string;
}> = [
  {
    buyerSl: 'Ljubljana Robotics Lab',
    buyerEn: 'Ljubljana Robotics Lab',
    titleSl: 'Nujna serija za testno linijo',
    titleEn: 'Urgent test-line hardware batch',
  },
  {
    buyerSl: 'Alps Cloud Systems',
    buyerEn: 'Alps Cloud Systems',
    titleSl: 'Nadgradnja podatkovnih vozlišč',
    titleEn: 'Regional compute cluster expansion',
  },
  {
    buyerSl: 'Nordic AI Foundry',
    buyerEn: 'Nordic AI Foundry',
    titleSl: 'Mesečna dobava AI komponent',
    titleEn: 'Monthly AI component shipment',
  },
  {
    buyerSl: 'RAXDEV Partner Studio',
    buyerEn: 'RAXDEV Partner Studio',
    titleSl: 'Ekskluzivni paket za stranko',
    titleEn: 'Enterprise client launch bundle',
  },
  {
    buyerSl: 'Adriatic Automation',
    buyerEn: 'Adriatic Automation',
    titleSl: 'Avtonomna robotika za skladišče',
    titleEn: 'Warehouse autonomous robotics pack',
  },
  {
    buyerSl: 'Helios Quantum Grid',
    buyerEn: 'Helios Quantum Grid',
    titleSl: 'Kvantno jedro za strežniško halo',
    titleEn: 'Quantum compute hall contract',
  },
];

export function isProductUnlocked(
  productId: ProductId,
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState
): boolean {
  if (productId === 'ai_chip') return true;
  if (productId === 'creative_pack') {
    return Boolean(agents.closer?.unlocked || agents.manager?.unlocked || agents.scout.level >= 4);
  }
  if (productId === 'voxel_core') {
    return Boolean(
      expansion.factoryUnlocked ||
        expansion.westWingLevel >= 1 ||
        agents.sparky?.unlocked ||
        agents.oracle?.unlocked
    );
  }
  return Boolean(expansion.campusUnlocked || expansion.skyDeckLevel >= 2 || expansion.skyscraperUnlocked);
}

export function getRawExtractionRatesPerMin(
  expansion: ExpansionState
): Record<RawMaterialId, number> {
  const plotBonus = getCityPlotBonusSummary(expansion).rawExtractionBonusPerMin;
  const rdMult = getResearchBonuses(expansion.research.completed).rawExtractionMultiplier;
  const factoryExtra = expansion.factoryUnlocked ? 1.5 : 0;

  return {
    silicon: Number(
      ((RAW_MATERIAL_DEFS.silicon.baseRatePerMin + plotBonus * 0.65 + factoryExtra) * rdMult).toFixed(2)
    ),
    lithium: Number(
      ((RAW_MATERIAL_DEFS.lithium.baseRatePerMin + plotBonus * 0.45 + factoryExtra * 0.6) * rdMult).toFixed(2)
    ),
    coolant: Number(
      ((RAW_MATERIAL_DEFS.coolant.baseRatePerMin + plotBonus * 0.35 + factoryExtra * 0.4) * rdMult).toFixed(2)
    ),
  };
}

export function getMaxRawCapacity(warehouseLevel: number, expansion?: ExpansionState): number {
  const extra = expansion ? getSpatialWingBonuses(expansion).extraWarehouseSlots : 0;
  return 80 + Math.max(0, warehouseLevel - 1) * 45 + Math.round(extra * 0.8);
}

export function hasRawMaterialsForProduct(
  rawInventory: Record<RawMaterialId, number>,
  productId: ProductId,
  qty = 1
): boolean {
  const recipe = PRODUCT_DEFS[productId].recipe;
  for (const rawId of RAW_MATERIAL_ORDER) {
    const need = (recipe[rawId] ?? 0) * qty;
    if (need > 0 && (rawInventory[rawId] ?? 0) < need) {
      return false;
    }
  }
  return true;
}

export function consumeRawMaterialsForProduct(
  rawInventory: Record<RawMaterialId, number>,
  productId: ProductId,
  qty = 1
): Record<RawMaterialId, number> {
  const recipe = PRODUCT_DEFS[productId].recipe;
  const next = { ...rawInventory };
  for (const rawId of RAW_MATERIAL_ORDER) {
    const need = (recipe[rawId] ?? 0) * qty;
    if (need > 0) {
      next[rawId] = Math.max(0, (next[rawId] ?? 0) - need);
    }
  }
  return next;
}

export function getWarehouseCapacity(warehouseLevel: number, expansion?: ExpansionState): number {
  const extra = expansion ? getSpatialWingBonuses(expansion).extraWarehouseSlots : 0;
  return 45 + Math.max(0, warehouseLevel - 1) * 35 + extra;
}

export function getWarehouseUpgradeCost(warehouseLevel: number): number {
  return Math.floor(340 * Math.pow(1.62, Math.max(0, warehouseLevel - 1)));
}

export function getTotalInventoryCount(inv: Record<ProductId, number>): number {
  return PRODUCT_ORDER.reduce((sum, id) => sum + Math.max(0, Math.floor(inv[id] ?? 0)), 0);
}

export function getMaxFleetSlots(expansion: ExpansionState): number {
  return 2 + getCityPlotBonusSummary(expansion).extraFleetSlots;
}

export function getProductRatePerMin(
  productId: ProductId,
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState,
  isOverdriveActive: boolean,
  powerEfficiency = 1
): number {
  if (!isProductUnlocked(productId, agents, expansion)) return 0;
  const def = PRODUCT_DEFS[productId];
  let agentLevelBonus = 0;
  for (const aid of def.leadAgents) {
    const a = agents[aid];
    if (a?.unlocked) {
      agentLevelBonus += 0.14 + Math.min(2.2, a.level * 0.06);
    }
  }
  const wingMult = getSpatialWingBonuses(expansion).productionSpeedMult;
  let phaseMult = 1;
  if (productId === 'voxel_core' && expansion.factoryUnlocked) {
    phaseMult += Math.min(1.5, 0.25 + expansion.conveyors * 0.12 + expansion.assemblyLines * 0.2);
  }
  if (productId === 'quantum_unit' && expansion.campusUnlocked) {
    phaseMult += Math.min(1.5, 0.25 + expansion.quantumUnits * 0.22);
  }
  const turboMult = isOverdriveActive ? 1.5 : 1;
  const eff = Math.max(0.45, Math.min(1, powerEfficiency));
  return Number((def.baseRatePerMin * (1 + agentLevelBonus) * wingMult * phaseMult * turboMult * eff).toFixed(2));
}

/**
 * Anti-inflation unit spot price in mRX (fixed product value × market demand × logistics margin)
 */
export function getProductUnitPrice(
  productId: ProductId,
  _rxPerSec: number,
  marketMultipliers: Record<ProductId, number>,
  expansion?: ExpansionState
): number {
  const def = PRODUCT_DEFS[productId];
  const demand = marketMultipliers[productId] ?? 1;
  const salesMargin = expansion ? getSpatialWingBonuses(expansion).salesMarginMult : 1;
  return Math.max(10, Math.round(def.baseRxFloor * demand * salesMargin));
}

export function getOrderTotalUnits(order: CustomerOrder): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

export function getOrderPayoutRx(
  order: CustomerOrder,
  rxPerSec: number,
  marketMultipliers: Record<ProductId, number>,
  expansion?: ExpansionState,
  vehicleBonusPct = 0
): number {
  const rdOrderMult = expansion
    ? getResearchBonuses(expansion.research.completed).orderPayoutMultiplier
    : 1;
  let subtotal = 0;
  for (const item of order.items) {
    subtotal += getProductUnitPrice(item.productId, rxPerSec, marketMultipliers, expansion) * item.qty;
  }
  return Math.max(
    45,
    Math.round(subtotal * order.bonusMultiplier * rdOrderMult * (1 + vehicleBonusPct / 100))
  );
}

export function canFulfillOrder(
  order: CustomerOrder,
  inventory: Record<ProductId, number>
): boolean {
  return order.items.every((item) => (inventory[item.productId] ?? 0) >= item.qty);
}

export function generateCustomerOrder(
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState,
  seedOffset = 0
): CustomerOrder {
  const unlockedProducts = PRODUCT_ORDER.filter((id) => isProductUnlocked(id, agents, expansion));
  const pool = unlockedProducts.length > 0 ? unlockedProducts : (['ai_chip'] as ProductId[]);
  const rand = (n: number) => Math.floor(Math.random() * n);
  const buyer = BUYER_POOL[(rand(BUYER_POOL.length) + seedOffset) % BUYER_POOL.length];

  const primary = pool[rand(pool.length)];
  const primaryQty =
    primary === 'quantum_unit'
      ? 2 + rand(3)
      : primary === 'voxel_core'
        ? 3 + rand(4)
        : 4 + rand(5);

  const items: CustomerOrderItem[] = [{ productId: primary, qty: primaryQty }];

  if (pool.length >= 2 && Math.random() < 0.52) {
    const others = pool.filter((p) => p !== primary);
    const secondary = others[rand(others.length)];
    const secQty = secondary === 'quantum_unit' ? 1 + rand(2) : 2 + rand(4);
    items.push({ productId: secondary, qty: secQty });
  }

  const bonusMultiplier = Number((1.28 + Math.random() * 0.28).toFixed(2));
  const hasQuantum = items.some((i) => i.productId === 'quantum_unit');
  const hasVoxel = items.some((i) => i.productId === 'voxel_core');
  const megaBonus = (expansion.megaprojectStage ?? 0) >= 4 ? 1 : 0;

  return {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    buyerSl: buyer.buyerSl,
    buyerEn: buyer.buyerEn,
    titleSl: buyer.titleSl,
    titleEn: buyer.titleEn,
    items,
    bonusMultiplier,
    rewardRxp: hasQuantum ? 120 : hasVoxel ? 65 : 30 + items.length * 14,
    rewardDiamonds: hasQuantum ? 2 : hasVoxel && Math.random() < 0.45 ? 1 : 0,
    rewardScarceRx: hasQuantum ? 1 + megaBonus : hasVoxel && items.length >= 2 ? 1 : 0,
    createdAt: Date.now(),
  };
}

export function rollMarketMultipliers(
  prev: Record<ProductId, number>
): {
  multipliers: Record<ProductId, number>;
  trend: Record<ProductId, 'up' | 'flat' | 'down'>;
} {
  const multipliers = { ...prev };
  const trend: Record<ProductId, 'up' | 'flat' | 'down'> = {
    ai_chip: 'flat',
    creative_pack: 'flat',
    voxel_core: 'flat',
    quantum_unit: 'flat',
  };

  for (const id of PRODUCT_ORDER) {
    const oldVal = prev[id] ?? 1;
    const rawNext = 0.88 + Math.random() * 0.72; // 0.88 .. 1.60
    const smoothed = Number((oldVal * 0.35 + rawNext * 0.65).toFixed(2));
    multipliers[id] = Math.max(0.84, Math.min(1.68, smoothed));
    if (multipliers[id] - oldVal >= 0.06) trend[id] = 'up';
    else if (oldVal - multipliers[id] >= 0.06) trend[id] = 'down';
    else trend[id] = 'flat';
  }

  return { multipliers, trend };
}

export function createInitialProductionMarketState(
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState
): ProductionMarketState {
  return {
    rawInventory: {
      silicon: 24,
      lithium: 12,
      coolant: 6,
    },
    rawProgress: {
      silicon: 0,
      lithium: 0,
      coolant: 0,
    },
    inventory: {
      ai_chip: 5,
      creative_pack: 0,
      voxel_core: 0,
      quantum_unit: 0,
    },
    progress: {
      ai_chip: 0,
      creative_pack: 0,
      voxel_core: 0,
      quantum_unit: 0,
    },
    marketMultipliers: {
      ai_chip: 1.15,
      creative_pack: 1.05,
      voxel_core: 1.12,
      quantum_unit: 1.24,
    },
    marketTrend: {
      ai_chip: 'up',
      creative_pack: 'flat',
      voxel_core: 'up',
      quantum_unit: 'up',
    },
    lastMarketShiftAt: Date.now(),
    warehouseLevel: 1,
    orders: [
      generateCustomerOrder(agents, expansion, 0),
      generateCustomerOrder(agents, expansion, 2),
      generateCustomerOrder(agents, expansion, 4),
    ],
    fleet: [{ id: 'veh-starter-van', type: 'e_van' }],
    activeDeliveries: [],
    totalSalesRx: 0,
    totalUnitsSold: 0,
    ordersShipped: 0,
    manualCraftsCount: 0,
  };
}

export function loadProductionMarketState(
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState
): ProductionMarketState {
  const fallback = createInitialProductionMarketState(agents, expansion);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProductionMarketState>;
    const fleet: FleetVehicleInstance[] =
      Array.isArray(parsed.fleet) && parsed.fleet.length > 0
        ? parsed.fleet.filter(
            (v): v is FleetVehicleInstance =>
              Boolean(v) && typeof v.id === 'string' && typeof v.type === 'string'
          )
        : fallback.fleet;

    const activeDeliveries: ActiveDelivery[] = Array.isArray(parsed.activeDeliveries)
      ? parsed.activeDeliveries.filter(
          (d): d is ActiveDelivery =>
            Boolean(d) && typeof d.id === 'string' && typeof d.endsAt === 'number'
        )
      : [];

    return {
      ...fallback,
      ...parsed,
      rawInventory: { ...fallback.rawInventory, ...(parsed.rawInventory ?? {}) },
      rawProgress: { ...fallback.rawProgress, ...(parsed.rawProgress ?? {}) },
      inventory: { ...fallback.inventory, ...(parsed.inventory ?? {}) },
      progress: { ...fallback.progress, ...(parsed.progress ?? {}) },
      marketMultipliers: { ...fallback.marketMultipliers, ...(parsed.marketMultipliers ?? {}) },
      marketTrend: { ...fallback.marketTrend, ...(parsed.marketTrend ?? {}) },
      orders:
        Array.isArray(parsed.orders) && parsed.orders.length > 0 ? parsed.orders : fallback.orders,
      fleet,
      activeDeliveries,
    };
  } catch {
    return fallback;
  }
}

export function saveProductionMarketState(state: ProductionMarketState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getProductLabel(id: ProductId, lang: Lang): string {
  return lang === 'sl' ? PRODUCT_DEFS[id].nameSl : PRODUCT_DEFS[id].nameEn;
}

export function getRawMaterialLabel(id: RawMaterialId, lang: Lang): string {
  return lang === 'sl' ? RAW_MATERIAL_DEFS[id].nameSl : RAW_MATERIAL_DEFS[id].nameEn;
}
