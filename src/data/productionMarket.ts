import type { AgentId, AgentState, Lang } from '../types/bothq';
import { getSpatialWingBonuses, type ExpansionState } from './expansionPhases';

export type ProductId = 'ai_chip' | 'creative_pack' | 'voxel_core' | 'quantum_unit';

export const PRODUCT_ORDER: ProductId[] = [
  'ai_chip',
  'creative_pack',
  'voxel_core',
  'quantum_unit',
];

export interface ProductDef {
  id: ProductId;
  nameSl: string;
  nameEn: string;
  deptSl: string;
  deptEn: string;
  descSl: string;
  descEn: string;
  accent: string;
  /** Value multiplier relative to 1 second of HQ output (plus safe base floor) */
  baseRxFloor: number;
  rxSecScale: number;
  baseRatePerMin: number;
  manualBatchSize: number;
  leadAgents: AgentId[];
}

export const PRODUCT_DEFS: Record<ProductId, ProductDef> = {
  ai_chip: {
    id: 'ai_chip',
    nameSl: 'AI Čip v2',
    nameEn: 'AI Chip v2',
    deptSl: 'RXDEV1 & Arhitekt',
    deptEn: 'RXDEV1 & Architect',
    descSl: 'Osnovni nevronski procesorji, ki jih pisarni izdelujeta vsako sekundo.',
    descEn: 'Core neural processors crafted continuously by your lead offices.',
    accent: '#4ADE80',
    baseRxFloor: 24,
    rxSecScale: 0.95,
    baseRatePerMin: 5.5,
    manualBatchSize: 3,
    leadAgents: ['scout', 'creator'],
  },
  creative_pack: {
    id: 'creative_pack',
    nameSl: 'Kreativni Paket',
    nameEn: 'Creative Suite',
    deptSl: 'Kreativc & Bankir',
    deptEn: 'Creative & Banker',
    descSl: 'Oblikovalski moduli, zvočni profili in UI paketi za poslovne stranke.',
    descEn: 'Design systems, audio themes, and UI bundles ready for client licensing.',
    accent: '#FB923C',
    baseRxFloor: 65,
    rxSecScale: 2.1,
    baseRatePerMin: 3.4,
    manualBatchSize: 2,
    leadAgents: ['closer', 'manager'],
  },
  voxel_core: {
    id: 'voxel_core',
    nameSl: 'Baby-Bot Jedro',
    nameEn: 'Mini-Bot Core',
    deptSl: 'Inženir & Tovarna',
    deptEn: 'Engineer & Factory',
    descSl: 'Avtonomna vezja in jedra s tekočega traku za male voxel pomočnike.',
    descEn: 'Autonomous circuit cores assembled on the northern factory conveyor.',
    accent: '#38BDF8',
    baseRxFloor: 155,
    rxSecScale: 4.4,
    baseRatePerMin: 2.2,
    manualBatchSize: 2,
    leadAgents: ['sparky', 'oracle'],
  },
  quantum_unit: {
    id: 'quantum_unit',
    nameSl: 'Kvantni Modul',
    nameEn: 'Quantum Module',
    deptSl: 'Podatkovni Kampus',
    deptEn: 'Data Campus',
    descSl: 'Vrhunska strežniška strojna oprema z najvišjo maržo in bonus diamanti.',
    descEn: 'Flagship enterprise compute hardware commanding premium margins and diamonds.',
    accent: '#C4B5FD',
    baseRxFloor: 420,
    rxSecScale: 9.5,
    baseRatePerMin: 1.1,
    manualBatchSize: 1,
    leadAgents: ['oracle', 'sparky'],
  },
};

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
  bonusMultiplier: number; // e.g. 1.45 -> +45% over spot market
  rewardRxp: number;
  rewardDiamonds: number;
  createdAt: number;
}

export interface ProductionMarketState {
  inventory: Record<ProductId, number>;
  /** Fractional progress 0..1 toward next auto-crafted unit */
  progress: Record<ProductId, number>;
  /** Live market demand multiplier per product (0.82 .. 1.95) */
  marketMultipliers: Record<ProductId, number>;
  marketTrend: Record<ProductId, 'up' | 'flat' | 'down'>;
  lastMarketShiftAt: number;
  warehouseLevel: number;
  orders: CustomerOrder[];
  totalSalesRx: number;
  totalUnitsSold: number;
  ordersShipped: number;
  manualCraftsCount: number;
}

const STORAGE_KEY = 'rxhq_production_market_v1';
export const MARKET_SHIFT_INTERVAL_MS = 45_000;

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
    buyerSl: 'EuroTech Automation',
    buyerEn: 'EuroTech Automation',
    titleSl: 'Avtomatizacija proizvodne hale',
    titleEn: 'Smart factory automation order',
  },
  {
    buyerSl: 'Adria Digital Ventures',
    buyerEn: 'Adria Digital Ventures',
    titleSl: 'Hitra dostava za predstavitev',
    titleEn: 'Express demo fleet delivery',
  },
];

export function isProductUnlocked(
  id: ProductId,
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState
): boolean {
  if (id === 'ai_chip') return true;
  if (id === 'creative_pack') {
    return Boolean(agents.closer?.unlocked || agents.manager?.unlocked || agents.creator?.unlocked);
  }
  if (id === 'voxel_core') {
    return Boolean(
      expansion.factoryUnlocked || agents.sparky?.unlocked || agents.oracle?.unlocked
    );
  }
  if (id === 'quantum_unit') {
    const unlockedAgents = Object.values(agents).filter((a) => a.unlocked).length;
    return Boolean(
      expansion.campusUnlocked || expansion.factoryUnlocked || unlockedAgents >= 4
    );
  }
  return false;
}

export function getWarehouseCapacity(warehouseLevel: number, expansion?: ExpansionState): number {
  const wingExtra = expansion ? getSpatialWingBonuses(expansion).extraWarehouseSlots : 0;
  return 60 + (Math.max(1, warehouseLevel) - 1) * 45 + wingExtra;
}

export function getWarehouseUpgradeCost(warehouseLevel: number, rxPerSec: number): number {
  const base = Math.round(350 * Math.pow(2.15, Math.max(0, warehouseLevel - 1)));
  const scaled = Math.round(rxPerSec * (26 + warehouseLevel * 12));
  return Math.max(base, scaled);
}

export function getTotalInventoryCount(inv: Record<ProductId, number>): number {
  return PRODUCT_ORDER.reduce((sum, id) => sum + Math.floor(inv[id] || 0), 0);
}

export function getProductRatePerMin(
  id: ProductId,
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState,
  isOverdrive: boolean
): number {
  if (!isProductUnlocked(id, agents, expansion)) return 0;
  const def = PRODUCT_DEFS[id];
  const agentLevels = def.leadAgents.reduce((sum, aid) => {
    const st = agents[aid];
    return sum + (st?.unlocked ? st.level : 0);
  }, 0);

  let rate = def.baseRatePerMin * (1 + agentLevels * 0.085);

  if (id === 'voxel_core') {
    rate *= 1 + expansion.conveyors * 0.3 + expansion.assemblyLines * 0.4 + expansion.printers3d * 0.25;
  } else if (id === 'quantum_unit') {
    rate *= 1 + expansion.quantumUnits * 0.45 + expansion.solarPlants * 0.2 + expansion.coolingTowers * 0.2;
  } else if (id === 'creative_pack' && expansion.floors.marketing) {
    rate *= 1.35;
  } else if (id === 'ai_chip' && expansion.floors.rnd) {
    rate *= 1.35;
  }

  // Korak 8C: Left Energy/R&D Wing & Sky-Deck boost live crafting speeds
  const wingBonuses = getSpatialWingBonuses(expansion);
  rate *= wingBonuses.productionSpeedMult;

  if (expansion.prestigePermanentMultiplier > 1) {
    rate *= 1 + (expansion.prestigePermanentMultiplier - 1) * 0.35;
  }
  if (isOverdrive) {
    rate *= 2;
  }
  return rate;
}

export function getProductUnitPrice(
  id: ProductId,
  rxPerSec: number,
  marketMultiplier: number,
  expansion?: ExpansionState
): number {
  const def = PRODUCT_DEFS[id];
  const baseVal = Math.max(def.baseRxFloor, Math.round(rxPerSec * def.rxSecScale));
  const wingSalesMult = expansion ? getSpatialWingBonuses(expansion).salesMarginMult : 1;
  return Math.max(10, Math.round(baseVal * marketMultiplier * wingSalesMult));
}

export function getOrderPayoutRx(
  order: CustomerOrder,
  rxPerSec: number,
  marketMultipliers: Record<ProductId, number>,
  expansion?: ExpansionState
): number {
  const spotSum = order.items.reduce((sum, item) => {
    const unit = getProductUnitPrice(
      item.productId,
      rxPerSec,
      marketMultipliers[item.productId] ?? 1,
      expansion
    );
    return sum + unit * item.qty;
  }, 0);
  return Math.max(80, Math.round(spotSum * order.bonusMultiplier));
}

export function canFulfillOrder(
  order: CustomerOrder,
  inventory: Record<ProductId, number>
): boolean {
  return order.items.every((item) => Math.floor(inventory[item.productId] || 0) >= item.qty);
}

export function generateCustomerOrder(
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState,
  warehouseLevel: number,
  seedOffset = 0
): CustomerOrder {
  const unlocked = PRODUCT_ORDER.filter((id) => isProductUnlocked(id, agents, expansion));
  const pool = unlocked.length > 0 ? unlocked : (['ai_chip'] as ProductId[]);

  const buyer = BUYER_POOL[Math.floor(Math.random() * BUYER_POOL.length)];
  const primaryId = pool[Math.floor(Math.random() * pool.length)];
  const scaleFactor = 1 + Math.min(3.5, (warehouseLevel - 1) * 0.35);

  const qtyFor = (pid: ProductId): number => {
    if (pid === 'ai_chip') return Math.max(4, Math.round((6 + Math.random() * 8) * scaleFactor));
    if (pid === 'creative_pack') return Math.max(3, Math.round((4 + Math.random() * 5) * scaleFactor));
    if (pid === 'voxel_core') return Math.max(2, Math.round((3 + Math.random() * 4) * scaleFactor));
    return Math.max(1, Math.round((1.5 + Math.random() * 2.5) * scaleFactor));
  };

  const items: CustomerOrderItem[] = [{ productId: primaryId, qty: qtyFor(primaryId) }];

  if (pool.length >= 2 && Math.random() < 0.62) {
    const others = pool.filter((p) => p !== primaryId);
    const secondId = others[Math.floor(Math.random() * others.length)];
    items.push({ productId: secondId, qty: Math.max(1, Math.round(qtyFor(secondId) * 0.7)) });
  }

  const bonusMultiplier = Number((1.42 + Math.random() * 0.36).toFixed(2));
  const hasQuantum = items.some((it) => it.productId === 'quantum_unit');
  const rewardDiamonds = hasQuantum ? 2 : items.length >= 2 || Math.random() < 0.45 ? 1 : 0;
  const rewardRxp = Math.round(18 + items.reduce((s, it) => s + it.qty * 2.5, 0) + (hasQuantum ? 25 : 0));

  return {
    id: `ord_${Date.now()}_${seedOffset}_${Math.floor(Math.random() * 10000)}`,
    buyerSl: buyer.buyerSl,
    buyerEn: buyer.buyerEn,
    titleSl: buyer.titleSl,
    titleEn: buyer.titleEn,
    items,
    bonusMultiplier,
    rewardRxp,
    rewardDiamonds,
    createdAt: Date.now(),
  };
}

export function rollMarketMultipliers(
  prev: Record<ProductId, number>
): {
  next: Record<ProductId, number>;
  trend: Record<ProductId, 'up' | 'flat' | 'down'>;
} {
  const next = { ...prev };
  const trend: Record<ProductId, 'up' | 'flat' | 'down'> = {
    ai_chip: 'flat',
    creative_pack: 'flat',
    voxel_core: 'flat',
    quantum_unit: 'flat',
  };

  // Guarantee at least one exciting high-demand spike (>1.45x) each shift!
  const spikeId = PRODUCT_ORDER[Math.floor(Math.random() * PRODUCT_ORDER.length)];

  PRODUCT_ORDER.forEach((id) => {
    const oldVal = prev[id] ?? 1;
    const raw =
      id === spikeId
        ? 1.48 + Math.random() * 0.44
        : 0.85 + Math.random() * 0.55;
    const rounded = Number(raw.toFixed(2));
    next[id] = rounded;
    if (rounded >= 1.32 || rounded > oldVal + 0.14) {
      trend[id] = 'up';
    } else if (rounded <= 0.94 || rounded < oldVal - 0.14) {
      trend[id] = 'down';
    } else {
      trend[id] = 'flat';
    }
  });

  return { next, trend };
}

export function createInitialProductionMarketState(
  agents: Record<AgentId, AgentState>,
  expansion: ExpansionState
): ProductionMarketState {
  const initialMults: Record<ProductId, number> = {
    ai_chip: 1.54,
    creative_pack: 1.12,
    voxel_core: 1.28,
    quantum_unit: 1.05,
  };
  return {
    inventory: {
      ai_chip: 8,
      creative_pack: isProductUnlocked('creative_pack', agents, expansion) ? 3 : 0,
      voxel_core: isProductUnlocked('voxel_core', agents, expansion) ? 2 : 0,
      quantum_unit: isProductUnlocked('quantum_unit', agents, expansion) ? 1 : 0,
    },
    progress: {
      ai_chip: 0,
      creative_pack: 0,
      voxel_core: 0,
      quantum_unit: 0,
    },
    marketMultipliers: initialMults,
    marketTrend: {
      ai_chip: 'up',
      creative_pack: 'flat',
      voxel_core: 'up',
      quantum_unit: 'flat',
    },
    lastMarketShiftAt: Date.now(),
    warehouseLevel: 1,
    orders: [
      generateCustomerOrder(agents, expansion, 1, 1),
      generateCustomerOrder(agents, expansion, 1, 2),
      generateCustomerOrder(agents, expansion, 1, 3),
    ],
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
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProductionMarketState>;
    const validOrders =
      Array.isArray(parsed.orders) && parsed.orders.length > 0
        ? parsed.orders.slice(0, 3)
        : fallback.orders;
    return {
      inventory: {
        ai_chip: Math.max(0, Number(parsed.inventory?.ai_chip ?? fallback.inventory.ai_chip)),
        creative_pack: Math.max(0, Number(parsed.inventory?.creative_pack ?? 0)),
        voxel_core: Math.max(0, Number(parsed.inventory?.voxel_core ?? 0)),
        quantum_unit: Math.max(0, Number(parsed.inventory?.quantum_unit ?? 0)),
      },
      progress: {
        ai_chip: Number(parsed.progress?.ai_chip ?? 0) % 1,
        creative_pack: Number(parsed.progress?.creative_pack ?? 0) % 1,
        voxel_core: Number(parsed.progress?.voxel_core ?? 0) % 1,
        quantum_unit: Number(parsed.progress?.quantum_unit ?? 0) % 1,
      },
      marketMultipliers: {
        ai_chip: Number(parsed.marketMultipliers?.ai_chip ?? fallback.marketMultipliers.ai_chip),
        creative_pack: Number(parsed.marketMultipliers?.creative_pack ?? 1.12),
        voxel_core: Number(parsed.marketMultipliers?.voxel_core ?? 1.24),
        quantum_unit: Number(parsed.marketMultipliers?.quantum_unit ?? 1.05),
      },
      marketTrend: {
        ai_chip: parsed.marketTrend?.ai_chip ?? 'up',
        creative_pack: parsed.marketTrend?.creative_pack ?? 'flat',
        voxel_core: parsed.marketTrend?.voxel_core ?? 'up',
        quantum_unit: parsed.marketTrend?.quantum_unit ?? 'flat',
      },
      lastMarketShiftAt: Number(parsed.lastMarketShiftAt ?? Date.now()),
      warehouseLevel: Math.max(1, Math.min(15, Number(parsed.warehouseLevel ?? 1))),
      orders: validOrders,
      totalSalesRx: Math.max(0, Number(parsed.totalSalesRx ?? 0)),
      totalUnitsSold: Math.max(0, Number(parsed.totalUnitsSold ?? 0)),
      ordersShipped: Math.max(0, Number(parsed.ordersShipped ?? 0)),
      manualCraftsCount: Math.max(0, Number(parsed.manualCraftsCount ?? 0)),
    };
  } catch {
    return fallback;
  }
}

export function saveProductionMarketState(state: ProductionMarketState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getProductLabel(id: ProductId, lang: Lang): string {
  return lang === 'sl' ? PRODUCT_DEFS[id].nameSl : PRODUCT_DEFS[id].nameEn;
}
