import { rxInk } from '../theme/uiTheme';
import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  Hammer,
  Layers,
  Lock,
  Minus,
  Package,
  ShoppingBag,
  Sparkles,
  Truck,
  Warehouse,
} from 'lucide-react';
import { formatCompact } from '../data/agents';
import {
  formatLongDuration,
  getBranchLabel,
  getResearchBonuses,
  RESEARCH_NODES,
  type ResearchBranch,
  type ResearchNodeId,
} from '../data/economyV2';
import {
  getCityPlotBonusSummary,
  type ExpansionState,
} from '../data/expansionPhases';
import {
  canFulfillOrder,
  FLEET_VEHICLE_CONFIGS,
  FLEET_VEHICLE_ORDER,
  getMaxFleetSlots,
  getMaxRawCapacity,
  getOrderPayoutRx,
  getOrderTotalUnits,
  getProductLabel,
  getProductRatePerMin,
  getProductUnitPrice,
  getRawExtractionRatesPerMin,
  getRawMaterialLabel,
  getTotalInventoryCount,
  getWarehouseCapacity,
  getWarehouseUpgradeCost,
  hasRawMaterialsForProduct,
  isProductUnlocked,
  MARKET_SHIFT_INTERVAL_MS,
  PRODUCT_DEFS,
  PRODUCT_ORDER,
  RAW_MATERIAL_DEFS,
  RAW_MATERIAL_ORDER,
  type CustomerOrder,
  type FleetVehicleType,
  type ProductId,
  type ProductionMarketState,
  type RawMaterialId,
} from '../data/productionMarket';
import type { AgentId, AgentState, Lang } from '../types/bothq';
import {
  RxFrameCorners,
  RxProductArtwork,
  RxRawMaterialArtwork,
  RxVehicleArtwork,
} from './RxProductArtwork';
import bannerProductionImg from '../assets/images/rxhq_banner_production_1797804927848.webp';
import bannerLogisticsHighwayImg from '../assets/images/rxhq_banner_logistics_highway_1797851771663.webp';
import bannerRdLabImg from '../assets/images/rxhq_banner_rd_lab_1797851770361.webp';

interface ProductionMarketPanelProps {
  lang: Lang;
  coins: number; // mRX
  rxCoins?: number; // scarce RX
  rxPerSec: number;
  nowMs: number;
  isOverdriveActive: boolean;
  powerEfficiency?: number;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  state: ProductionMarketState;
  onManualCraft: (productId: ProductId) => void;
  onOrderRawBatch?: (rawId: RawMaterialId) => void;
  onSellSpot: (productId: ProductId, qty: number) => void;
  onSellAllSpot: () => void;
  onFulfillOrder: (order: CustomerOrder) => void;
  onUpgradeWarehouse: () => void;
  onBuyFleetVehicle?: (type: FleetVehicleType) => void;
  onStartResearch?: (nodeId: ResearchNodeId) => void;
}

type FactorySubTab = 'chain' | 'fleet' | 'research';

export const ProductionMarketPanel: React.FC<ProductionMarketPanelProps> = ({
  lang,
  coins,
  rxCoins = 0,
  rxPerSec,
  nowMs,
  isOverdriveActive,
  powerEfficiency = 1,
  agents,
  expansion,
  state,
  onManualCraft,
  onOrderRawBatch,
  onSellSpot,
  onSellAllSpot,
  onFulfillOrder,
  onUpgradeWarehouse,
  onBuyFleetVehicle,
  onStartResearch,
}) => {
  const [subTab, setSubTab] = useState<FactorySubTab>('chain');
  const sl = lang === 'sl';

  const warehouseCap = getWarehouseCapacity(state.warehouseLevel, expansion);
  const usedSlots = getTotalInventoryCount(state.inventory);
  const fillPct = Math.min(100, Math.round((usedSlots / Math.max(1, warehouseCap)) * 100));
  const whUpgradeCost = getWarehouseUpgradeCost(state.warehouseLevel);
  const canUpgradeWh = coins >= whUpgradeCost;

  const rawCap = getMaxRawCapacity(state.warehouseLevel, expansion);
  const rawRates = getRawExtractionRatesPerMin(expansion);

  const nextShiftSec = Math.max(
    0,
    Math.ceil((state.lastMarketShiftAt + MARKET_SHIFT_INTERVAL_MS - nowMs) / 1000)
  );

  const maxFleetSlots = getMaxFleetSlots(expansion);
  const busyVehicleIds = new Set(state.activeDeliveries.map((d) => d.vehicleId));
  const idleVehicles = state.fleet.filter((v) => !busyVehicleIds.has(v.id));

  const rdBonuses = getResearchBonuses(expansion.research.completed);
  const plotBonus = getCityPlotBonusSummary(expansion);
  const activeResearch = expansion.research.active;
  const activeResearchRemainingSec = activeResearch
    ? Math.max(0, (activeResearch.endsAt - nowMs) / 1000)
    : 0;
  const activeResearchPct = activeResearch
    ? Math.min(
        100,
        Math.round(
          ((nowMs - activeResearch.startedAt) /
            Math.max(1000, activeResearch.endsAt - activeResearch.startedAt)) *
            100
        )
      )
    : 0;

  let totalSpotValue = 0;
  for (const id of PRODUCT_ORDER) {
    const qty = state.inventory[id] ?? 0;
    if (qty > 0) {
      totalSpotValue += qty * getProductUnitPrice(id, rxPerSec, state.marketMultipliers, expansion);
    }
  }

  const heroConfig =
    subTab === 'fleet'
      ? {
          img: bannerLogisticsHighwayImg,
          alt: sl ? 'Nakladalna rampa in avtocestna flota' : 'Cargo loading ramp and highway fleet',
          eyebrow: sl ? 'NAKLADALNA RAMPA · AVTOCESTA · B2B' : 'LOADING RAMP · HIGHWAY · B2B',
          title: sl ? 'Dostavna Flota & B2B Pogodbe' : 'Delivery Fleet & B2B Contracts',
        }
      : subTab === 'research'
        ? {
            img: bannerRdLabImg,
            alt: sl ? 'RAXDEV R&D raziskovalni laboratorij' : 'RAXDEV R&D engineering laboratory',
            eyebrow: sl ? '12 RAZISKAV · 4 TEHNOLOŠKE VEJE' : '12 RESEARCH NODES · 4 TECH BRANCHES',
            title: sl ? 'R&D Laboratorij & Tehnološko Drevo' : 'R&D Lab & Technology Tree',
          }
        : {
            img: bannerProductionImg,
            alt: sl ? 'Proizvodna veriga in skladišče' : 'Production chain and warehouse',
            eyebrow: sl ? '3-STOPENJSKA VERIGA · SUROVINE · TRG' : '3-TIER CHAIN · MATERIALS · MARKET',
            title: sl ? 'Proizvodna Veriga & Skladišče' : 'Production Chain & Warehouse',
          };

  return (
    <div className="space-y-4">
      {/* Panoramic Obsidian & Brass Subtab-Aware Hero Banner */}
      <div className="rxhq-obsidian-card relative rounded-2xl overflow-hidden">
        <RxFrameCorners sizeClass="w-2.5 h-2.5" />
        <div className="relative h-32 sm:h-36 overflow-hidden">
          <img
            src={heroConfig.img}
            alt={heroConfig.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-80 transition-opacity duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#110E0B] via-[#110E0B]/55 to-black/20" />
          <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono text-[#E6BE73]">{heroConfig.eyebrow}</div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF] tracking-tight">
                {heroConfig.title}
              </h3>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-stone-200 px-2.5 py-1 rounded-lg bg-[#110E0B]/75 border border-[#D6A85A]/22">
              <span>
                {sl ? 'Flota' : 'Fleet'}:{' '}
                <strong className="text-emerald-300">
                  {idleVehicles.length}/{state.fleet.length}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                R&amp;D:{' '}
                <strong className="text-[#F5B951]">
                  {expansion.research.completed.length}/{RESEARCH_NODES.length}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Clean 3-Subtab Segmented Switcher */}
        <div className="p-2 bg-[#14110D] border-t border-[#D6A85A]/20 grid grid-cols-3 gap-1.5">
          {(
            [
              {
                id: 'chain' as const,
                shortLabel: sl ? 'Veriga' : 'Chain',
                label: sl ? 'Veriga & Surovine' : 'Supply Chain',
                icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
              },
              {
                id: 'fleet' as const,
                shortLabel: sl ? `Flota (${state.activeDeliveries.length})` : `Fleet (${state.activeDeliveries.length})`,
                label: sl
                  ? `Flota & Pogodbe (${state.activeDeliveries.length})`
                  : `Fleet & Orders (${state.activeDeliveries.length})`,
                icon: <Truck className="w-3.5 h-3.5 shrink-0" />,
              },
              {
                id: 'research' as const,
                shortLabel: 'R&D',
                label: sl
                  ? `R&D Drevo (${expansion.research.completed.length}/12)`
                  : `R&D Tree (${expansion.research.completed.length}/12)`,
                icon: <FlaskConical className="w-3.5 h-3.5 shrink-0" />,
              },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                aria-pressed={active}
                className={`rx-seg min-h-[44px] px-2 sm:px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                  active
                    ? 'bg-[#262018] text-[#FAF6EF] border border-[#D6A85A]/50 shadow-[0_4px_14px_rgba(214,168,90,0.14)]'
                    : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className={active ? 'text-emerald-400' : 'text-stone-400'}>{tab.icon}</span>
                <span className="sm:hidden truncate">{tab.shortLabel}</span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-TAB 1: 3-TIER SUPPLY CHAIN (RAW MATERIALS + PRODUCTS)           */}
      {/* =================================================================== */}
      {subTab === 'chain' && (
        <div className="space-y-4">
          {/* Warehouse Strip */}
          <div className="rxhq-obsidian-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FAF6EF]">
                <Warehouse className="w-4 h-4 text-[#E6BE73]" />
                <span>
                  {sl
                    ? `Skladišče Nivo ${state.warehouseLevel} · ${usedSlots}/${warehouseCap} izdelkov`
                    : `Warehouse Lvl ${state.warehouseLevel} · ${usedSlots}/${warehouseCap} items`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {totalSpotValue > 0 && (
                  <button
                    type="button"
                    onClick={onSellAllSpot}
                    className="min-h-[36px] px-3 rounded-lg rxhq-btn-brass text-xs font-bold font-mono tabular-nums cursor-pointer whitespace-nowrap"
                  >
                    {sl
                      ? `Prodaj vse (+${formatCompact(totalSpotValue, 0)} mRX)`
                      : `Sell All (+${formatCompact(totalSpotValue, 0)} mRX)`}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canUpgradeWh}
                  onClick={onUpgradeWarehouse}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
                    canUpgradeWh
                      ? 'rxhq-btn-emerald cursor-pointer'
                      : 'bg-white/6 border border-white/10 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {sl
                    ? `+35 Mest · ${formatCompact(whUpgradeCost, 0)} mRX`
                    : `+35 Slots · ${formatCompact(whUpgradeCost, 0)} mRX`}
                </button>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  fillPct >= 90 ? 'bg-amber-400' : 'bg-gradient-to-r from-emerald-500 to-[#E6BE73]'
                }`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          {/* Tier 1: Raw Materials Extraction & Quick Supply */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[#F6D998]">
                {sl ? '1. Stopnja · Surovine (Silicij, Litij, Hlajenje)' : 'Tier 1 · Raw Materials'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-stone-400">
                {sl ? `Kapaciteta ${rawCap}/surovino` : `Cap ${rawCap}/material`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {RAW_MATERIAL_ORDER.map((rawId) => {
                const def = RAW_MATERIAL_DEFS[rawId];
                const stock = Math.floor(state.rawInventory[rawId] ?? 0);
                const stockPct = Math.min(100, Math.round((stock / Math.max(1, rawCap)) * 100));
                const rate = rawRates[rawId];
                const canOrder = coins >= def.batchOrderCostMrx && stock < rawCap;
                return (
                  <div
                    key={rawId}
                    className="rxhq-obsidian-card rounded-2xl p-3 space-y-2.5 hover:border-[#D6A85A]/45 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-11 h-11 rounded-xl border border-[#D6A85A]/28 flex items-center justify-center shrink-0"
                        style={{
                          background: `radial-gradient(circle at 50% 50%, ${def.accent}26 0%, rgb(var(--rx-base, 17 14 11) / calc(0.95 + var(--rx-veil, 0))) 74%)`,
                        }}
                      >
                        <RxRawMaterialArtwork rawId={rawId} className="w-9 h-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[#FAF6EF] truncate">
                            {getRawMaterialLabel(rawId, lang)}
                          </span>
                          <span
                            className="text-xs font-mono font-bold tabular-nums shrink-0"
                            style={{ color: rxInk(def.accent) }}
                          >
                            {stock}/{rawCap}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 font-mono tabular-nums mt-0.5">
                          +{rate.toFixed(1)}/min
                        </div>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${stockPct}%`, backgroundColor: def.accent }}
                      />
                    </div>
                    {onOrderRawBatch && (
                      <button
                        type="button"
                        disabled={!canOrder}
                        onClick={() => onOrderRawBatch(rawId)}
                        className={`w-full min-h-[42px] px-2.5 rounded-xl text-[11px] font-bold font-mono tabular-nums transition-all active:scale-95 ${
                          canOrder
                            ? 'rx-k-blue bg-[#231D15] hover:bg-[#2F271C] border border-[#D6A85A]/38 text-[#FAF6EF] cursor-pointer'
                            : 'bg-white/4 border border-white/8 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {sl
                          ? `Naroči +${def.batchOrderQty} · ${def.batchOrderCostMrx} mRX`
                          : `Order +${def.batchOrderQty} · ${def.batchOrderCostMrx} mRX`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tier 2 & 3: Finished Products */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[#F6D998]">
                {sl ? '2. & 3. Stopnja · Izdelki & Tržne cene' : 'Tier 2 & 3 · Products & Live Spot Market'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-stone-400">
                {sl ? `Osvežitev cen čez ${nextShiftSec}s` : `Market shift in ${nextShiftSec}s`}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PRODUCT_ORDER.map((id) => {
                const def = PRODUCT_DEFS[id];
                const unlocked = isProductUnlocked(id, agents, expansion);
                const stock = Math.floor(state.inventory[id] ?? 0);
                const ratePerMin = getProductRatePerMin(
                  id,
                  agents,
                  expansion,
                  isOverdriveActive,
                  powerEfficiency
                );
                const unitPrice = getProductUnitPrice(id, rxPerSec, state.marketMultipliers, expansion);
                const trend = state.marketTrend[id];
                const mult = state.marketMultipliers[id] ?? 1;
                const hasRaw = hasRawMaterialsForProduct(state.rawInventory, id, 1);
                const canCraft = unlocked && hasRaw && usedSlots < warehouseCap;

                const recipeParts = RAW_MATERIAL_ORDER.filter((r) => (def.recipe[r] ?? 0) > 0).map(
                  (r) => `${def.recipe[r]} ${getRawMaterialLabel(r, lang)}`
                );

                return (
                  <div
                    key={id}
                    className={`rxhq-obsidian-card rounded-2xl p-3.5 space-y-3 ${
                      !unlocked ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-xl bg-black/45 border border-[#D6A85A]/22 flex items-center justify-center shrink-0 overflow-hidden">
                        <RxProductArtwork productId={id} className="w-10 h-10" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#FAF6EF] truncate">
                            {getProductLabel(id, lang)}
                          </h4>
                          <span className="font-mono tabular-nums text-xs font-bold text-emerald-300 shrink-0">
                            {stock} {sl ? 'kos' : 'pcs'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-stone-400">
                          {sl ? 'Recept' : 'Recipe'}: {recipeParts.join(' + ')}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] font-mono tabular-nums">
                          <span className="text-[#4ADE80] font-semibold">
                            {formatCompact(unitPrice, 0)} mRX
                          </span>
                          <span className="text-stone-500">·</span>
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              trend === 'up'
                                ? 'text-emerald-400'
                                : trend === 'down'
                                  ? 'text-rose-400'
                                  : 'text-stone-400'
                            }`}
                          >
                            {trend === 'up' ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : trend === 'down' ? (
                              <ArrowDownRight className="w-3 h-3" />
                            ) : (
                              <Minus className="w-3 h-3" />
                            )}
                            {Math.round(mult * 100)}%
                          </span>
                          {unlocked && (
                            <>
                              <span className="text-stone-500">·</span>
                              <span className="text-stone-300">+{ratePerMin.toFixed(1)}/min</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canCraft}
                          data-rxtarget="craft"
                          onClick={() => onManualCraft(id)}
                          className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                            canCraft
                              ? 'rxhq-btn-emerald cursor-pointer'
                              : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          <Hammer className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {!hasRaw
                              ? sl
                                ? 'Manjkajo surovine'
                                : 'Need raw mats'
                              : sl
                                ? `Izdelaj +${def.manualBatchSize}`
                                : `Craft +${def.manualBatchSize}`}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={stock <= 0}
                          onClick={() => onSellSpot(id, Math.min(stock, 5))}
                          className={`min-h-[44px] px-3 rounded-xl text-xs font-bold font-mono tabular-nums inline-flex items-center justify-center gap-1 active:scale-95 ${
                            stock > 0
                              ? 'rxhq-btn-brass cursor-pointer'
                              : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>{sl ? `Prodaj (${Math.min(stock, 5)})` : `Sell (${Math.min(stock, 5)})`}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl px-3 py-2 bg-white/[0.03] border border-white/8 text-[11px] text-stone-400 flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                        <span>
                          {sl
                            ? `Odkleni z napredovanjem oddelka: ${def.deptSl}`
                            : `Unlock by progressing: ${def.deptEn}`}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: DELIVERY FLEET & B2B CONTRACTS                           */}
      {/* =================================================================== */}
      {subTab === 'fleet' && (
        <div className="space-y-4">
          {/* Active In-Transit Shipments */}
          {state.activeDeliveries.length > 0 && (
            <div className="rxhq-obsidian-card rounded-2xl p-3.5 border-emerald-500/35 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4" />
                  {sl ? 'Aktivne dostave na poti (3D flota)' : 'Live In-Transit Deliveries'}
                </span>
                <span className="font-mono tabular-nums">{state.activeDeliveries.length}</span>
              </div>
              <div className="space-y-2">
                {state.activeDeliveries.map((del) => {
                  const total = Math.max(1000, del.endsAt - del.startedAt);
                  const pct = Math.min(100, Math.round(((nowMs - del.startedAt) / total) * 100));
                  const remSec = Math.max(0, (del.endsAt - nowMs) / 1000);
                  const vCfg = FLEET_VEHICLE_CONFIGS[del.vehicleType];
                  return (
                    <div key={del.id} className="rounded-xl p-2.5 bg-black/40 border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#FAF6EF] truncate">
                          {sl ? vCfg.nameSl : vCfg.nameEn} → {del.buyerLabel}
                        </span>
                        <span className="font-mono tabular-nums text-emerald-300 font-bold shrink-0">
                          {formatLongDuration(remSec)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#F5B951]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-stone-400 flex items-center gap-2">
                        <span className="text-[#4ADE80]">+{formatCompact(del.payoutMrx, 0)} mRX</span>
                        {del.payoutScarceRx > 0 && (
                          <span className="text-[#F5B951] font-bold">+{del.payoutScarceRx} RX</span>
                        )}
                        <span>+{del.rewardRxp} RXP</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* B2B Customer Contracts */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[#F6D998]">
                {sl ? 'B2B Pogodbe strank (pošlji z vozilom iz flote)' : 'B2B Customer Contracts (Fleet Dispatch)'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-stone-400">
                {sl
                  ? `Prosta vozila: ${idleVehicles.length}/${state.fleet.length}`
                  : `Idle vehicles: ${idleVehicles.length}/${state.fleet.length}`}
              </span>
            </div>
            <div className="space-y-2.5">
              {state.orders.map((order) => {
                const units = getOrderTotalUnits(order);
                const readyStock = canFulfillOrder(order, state.inventory);
                const matchingVehicle = idleVehicles
                  .slice()
                  .sort(
                    (a, b) =>
                      FLEET_VEHICLE_CONFIGS[b.type].payoutBonusPct -
                      FLEET_VEHICLE_CONFIGS[a.type].payoutBonusPct
                  )
                  .find((v) => FLEET_VEHICLE_CONFIGS[v.type].capacity >= units);
                const vehicleBonus = matchingVehicle
                  ? FLEET_VEHICLE_CONFIGS[matchingVehicle.type].payoutBonusPct
                  : 0;
                const payoutMrx = getOrderPayoutRx(
                  order,
                  rxPerSec,
                  state.marketMultipliers,
                  expansion,
                  vehicleBonus
                );
                const canDispatch = readyStock && Boolean(matchingVehicle);

                return (
                  <div key={order.id} className="rxhq-obsidian-card rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#FAF6EF]">
                          {sl ? order.buyerSl : order.buyerEn}
                        </div>
                        <div className="text-xs text-stone-400">
                          {sl ? order.titleSl : order.titleEn} · {units} {sl ? 'enot' : 'units'}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="text-sm font-bold text-[#4ADE80]">
                          +{formatCompact(payoutMrx, 0)} mRX
                        </div>
                        <div className="text-[11px] text-[#F5B951]">
                          {order.rewardScarceRx && order.rewardScarceRx > 0
                            ? `+${order.rewardScarceRx} RX · `
                            : ''}
                          +{order.rewardRxp} RXP
                          {order.rewardDiamonds > 0 ? ` · +${order.rewardDiamonds} 💎` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                      {order.items.map((item) => {
                        const have = Math.floor(state.inventory[item.productId] ?? 0);
                        const ok = have >= item.qty;
                        return (
                          <span
                            key={item.productId}
                            className={ok ? 'text-emerald-300' : 'text-stone-400'}
                          >
                            {getProductLabel(item.productId, lang)}: {have}/{item.qty}
                          </span>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={!canDispatch}
                      onClick={() => onFulfillOrder(order)}
                      className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all ${
                        canDispatch
                          ? 'rxhq-btn-emerald cursor-pointer'
                          : 'bg-white/6 border border-white/10 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      <Truck className="w-4 h-4" />
                      <span>
                        {!readyStock
                          ? sl
                            ? 'Zberi potrebne izdelke'
                            : 'Craft required items'
                          : !matchingVehicle
                            ? sl
                              ? `Ni prostega vozila z nosilnostjo ${units}+`
                              : `No idle vehicle with ${units}+ capacity`
                            : sl
                              ? `Pošlji (${FLEET_VEHICLE_CONFIGS[matchingVehicle.type].nameSl} · ${Math.round(
                                  FLEET_VEHICLE_CONFIGS[matchingVehicle.type].tripSeconds /
                                    rdBonuses.fleetSpeedMultiplier
                                )}s)`
                              : `Dispatch (${FLEET_VEHICLE_CONFIGS[matchingVehicle.type].nameEn})`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fleet Hangar: Buy Vans, Heavy E-Trucks, and Helipad Cargo Drones */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[#F6D998]">
                {sl ? 'Hangar Dostavne Flote' : 'Delivery Fleet Hangar'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-stone-400">
                {state.fleet.length}/{maxFleetSlots} {sl ? 'vozil' : 'vehicles'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {FLEET_VEHICLE_ORDER.map((vType) => {
                const cfg = FLEET_VEHICLE_CONFIGS[vType];
                const ownedCount = state.fleet.filter((v) => v.type === vType).length;
                const lockedByRd = Boolean(cfg.requiresResearch && !rdBonuses.cargoDronesUnlocked);
                const slotsFull = state.fleet.length >= maxFleetSlots;
                const canAfford = coins >= cfg.costMrx && rxCoins >= cfg.costRx;
                const canBuy = !lockedByRd && !slotsFull && canAfford;

                return (
                  <div
                    key={vType}
                    className="rxhq-obsidian-card rounded-2xl p-3.5 space-y-2.5 flex flex-col justify-between hover:border-[#D6A85A]/45 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <div className="w-12 h-12 rounded-xl bg-black/45 border border-[#D6A85A]/28 flex items-center justify-center shrink-0">
                          <RxVehicleArtwork vehicleType={vType} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#FAF6EF] truncate">
                              {sl ? cfg.nameSl : cfg.nameEn}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-[#E6BE73] shrink-0">
                              ×{ownedCount}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-emerald-300/90">
                            {sl ? 'Nosilnost' : 'Cap'} {cfg.capacity} · {cfg.tripSeconds}s
                            {cfg.payoutBonusPct > 0 ? ` · +${cfg.payoutBonusPct}%` : ''}
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-stone-400 leading-relaxed">
                        {sl ? cfg.descSl : cfg.descEn}
                      </p>
                    </div>

                    {onBuyFleetVehicle && (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyFleetVehicle(vType)}
                        className={`w-full min-h-[42px] px-2.5 rounded-xl text-[11px] font-bold font-mono tabular-nums active:scale-95 transition-all ${
                          canBuy
                            ? 'rxhq-btn-brass cursor-pointer'
                            : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {lockedByRd
                          ? sl
                            ? 'Zahteva R&D: Droni'
                            : 'Needs R&D: Drones'
                          : slotsFull
                            ? sl
                              ? 'Zgradi Logistični Terminal'
                              : 'Expand Logistics Hub'
                            : `${formatCompact(cfg.costMrx, 0)} mRX${
                                cfg.costRx > 0 ? ` + ${cfg.costRx} RX` : ''
                              }`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: 12-NODE TIMED R&D TECH TREE                              */}
      {/* =================================================================== */}
      {subTab === 'research' && (
        <div className="space-y-4">
          {/* Active Timed Research Banner */}
          {activeResearch && (
            <div className="rxhq-obsidian-card rounded-2xl p-4 border-violet-400/40 space-y-2">
              {(() => {
                const node = RESEARCH_NODES.find((n) => n.id === activeResearch.nodeId);
                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#FAF6EF]">
                        <FlaskConical className="w-4 h-4 text-violet-400" />
                        <span>
                          {node ? (sl ? node.titleSl : node.titleEn) : activeResearch.nodeId}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-bold text-[#F5B951] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatLongDuration(activeResearchRemainingSec)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-400"
                        style={{ width: `${activeResearchPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-stone-400">
                      {node ? (sl ? node.effectSl : node.effectEn) : ''}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* 4 Research Branches */}
          {(['mining', 'construction', 'logistics', 'energy'] as ResearchBranch[]).map((branch) => {
            const nodes = RESEARCH_NODES.filter((n) => n.branch === branch);
            return (
              <div key={branch} className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#F6D998]">
                  <span>{getBranchLabel(branch, lang)}</span>
                  <span className="font-mono text-[11px] text-stone-400">
                    {nodes.filter((n) => expansion.research.completed.includes(n.id)).length}/{nodes.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {nodes.map((node) => {
                    const done = expansion.research.completed.includes(node.id);
                    const isRunning = activeResearch?.nodeId === node.id;
                    const prereqMet =
                      !node.requires || expansion.research.completed.includes(node.requires);
                    const effDuration = Math.max(
                      60,
                      Math.round(node.durationSec * plotBonus.rdTimeMultiplier)
                    );
                    const canAfford = coins >= node.costMrx && rxCoins >= node.costRx;
                    const canStart = !done && !activeResearch && prereqMet && canAfford;

                    return (
                      <div
                        key={node.id}
                        className={`rxhq-obsidian-card rounded-xl p-3 flex flex-col justify-between gap-2.5 ${
                          done
                            ? 'border-emerald-500/40 bg-emerald-950/15'
                            : isRunning
                              ? 'border-violet-400/45'
                              : !prereqMet
                                ? 'opacity-60'
                                : ''
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-stone-400">
                            <span>Tier {node.tier}</span>
                            <span>{formatLongDuration(effDuration)}</span>
                          </div>
                          <div className="text-xs font-bold text-[#FAF6EF]">
                            {sl ? node.titleSl : node.titleEn}
                          </div>
                          <p className="text-[11px] text-stone-300 leading-relaxed">
                            {sl ? node.effectSl : node.effectEn}
                          </p>
                        </div>

                        {done ? (
                          <div className="min-h-[34px] rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{sl ? 'Raziskano' : 'Researched'}</span>
                          </div>
                        ) : isRunning ? (
                          <div className="min-h-[34px] rounded-lg bg-violet-500/15 border border-violet-400/35 text-violet-200 text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{formatLongDuration(activeResearchRemainingSec)}</span>
                          </div>
                        ) : (
                          onStartResearch && (
                            <button
                              type="button"
                              disabled={!canStart}
                              onClick={() => onStartResearch(node.id)}
                              className={`w-full min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold font-mono tabular-nums ${
                                canStart
                                  ? 'rxhq-btn-emerald cursor-pointer'
                                  : 'bg-white/5 border border-white/10 text-stone-500 cursor-not-allowed'
                              }`}
                            >
                              {!prereqMet
                                ? sl
                                  ? 'Zaklenjeno (Tier ' + (node.tier - 1) + ')'
                                  : 'Locked (Tier ' + (node.tier - 1) + ')'
                                : activeResearch
                                  ? sl
                                    ? 'R&D zaseden'
                                    : 'R&D busy'
                                  : `${formatCompact(node.costMrx, 0)} mRX${
                                      node.costRx > 0 ? ` + ${node.costRx} RX` : ''
                                    }`}
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Stats Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-mono tabular-nums text-stone-400">
        <span className="inline-flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-stone-500" />
          {sl ? `Odposlanih B2B pogodb: ${state.ordersShipped}` : `B2B Orders Shipped: ${state.ordersShipped}`}
        </span>
        <span>
          {sl
            ? `Skupna prodaja: ${formatCompact(state.totalSalesRx, 0)} mRX`
            : `Total Sales: ${formatCompact(state.totalSalesRx, 0)} mRX`}
        </span>
      </div>
    </div>
  );
};
