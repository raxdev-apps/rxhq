import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Box,
  Cpu,
  Hammer,
  Layers,
  Lock,
  Minus,
  Package,
  Palette,
  RefreshCw,
  Server,
  Truck,
  Warehouse,
} from 'lucide-react';
import { formatCompact } from '../data/agents';
import type { ExpansionState } from '../data/expansionPhases';
import {
  canFulfillOrder,
  getOrderPayoutRx,
  getProductRatePerMin,
  getProductUnitPrice,
  getTotalInventoryCount,
  getWarehouseCapacity,
  getWarehouseUpgradeCost,
  isProductUnlocked,
  MARKET_SHIFT_INTERVAL_MS,
  PRODUCT_DEFS,
  PRODUCT_ORDER,
  type CustomerOrder,
  type ProductId,
  type ProductionMarketState,
} from '../data/productionMarket';
import type { AgentId, AgentState, Lang } from '../types/bothq';

interface ProductionMarketPanelProps {
  lang: Lang;
  coins: number;
  rxPerSec: number;
  nowMs: number;
  isOverdriveActive: boolean;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  state: ProductionMarketState;
  onManualCraft: (productId: ProductId) => void;
  onSellProduct: (productId: ProductId) => void;
  onSellAllInventory: () => void;
  onShipOrder: (order: CustomerOrder) => void;
  onRefreshOrders: () => void;
  onUpgradeWarehouse: () => void;
}

const PRODUCT_ICONS: Record<ProductId, React.ReactNode> = {
  ai_chip: <Cpu className="w-4 h-4" />,
  creative_pack: <Palette className="w-4 h-4" />,
  voxel_core: <Box className="w-4 h-4" />,
  quantum_unit: <Server className="w-4 h-4" />,
};

export const ProductionMarketPanel: React.FC<ProductionMarketPanelProps> = ({
  lang,
  coins,
  rxPerSec,
  nowMs,
  isOverdriveActive,
  agents,
  expansion,
  state,
  onManualCraft,
  onSellProduct,
  onSellAllInventory,
  onShipOrder,
  onRefreshOrders,
  onUpgradeWarehouse,
}) => {
  const isSl = lang === 'sl';
  const [subTab, setSubTab] = useState<'production' | 'orders'>('production');

  const totalUsed = getTotalInventoryCount(state.inventory);
  const warehouseCap = getWarehouseCapacity(state.warehouseLevel, expansion);
  const fillPct = Math.min(100, Math.round((totalUsed / Math.max(1, warehouseCap)) * 100));
  const warehouseUpgradeCost = getWarehouseUpgradeCost(state.warehouseLevel, rxPerSec);
  const canUpgradeWarehouse = state.warehouseLevel < 15 && coins >= warehouseUpgradeCost;
  const isWarehouseFull = totalUsed >= warehouseCap;

  const readyOrdersCount = state.orders.filter((ord) =>
    canFulfillOrder(ord, state.inventory)
  ).length;

  const nextShiftSec = Math.max(
    1,
    Math.ceil((state.lastMarketShiftAt + MARKET_SHIFT_INTERVAL_MS - nowMs) / 1000)
  );

  const totalSpotValueRx = PRODUCT_ORDER.reduce((sum, id) => {
    const qty = Math.floor(state.inventory[id] || 0);
    if (qty <= 0) return sum;
    const unit = getProductUnitPrice(id, rxPerSec, state.marketMultipliers[id] ?? 1, expansion);
    return sum + qty * unit;
  }, 0);

  return (
    <div className="space-y-5">
      {/* Top 4-Column Operational KPI Strip */}
      <section className="rounded-xl border border-amber-100/12 bg-[#16130F] overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-amber-100/10">
          <div className="px-4 py-3.5">
            <div className="text-[11px] text-stone-400">
              {isSl ? `Skladišče · St. ${state.warehouseLevel}` : `Warehouse · Lvl ${state.warehouseLevel}`}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
              <span
                className={`text-base font-bold ${
                  fillPct >= 95 ? 'text-amber-300' : 'text-[#FAF6EF]'
                }`}
              >
                {totalUsed}
              </span>
              <span className="text-xs text-stone-400">/ {warehouseCap}</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${fillPct}%`,
                  backgroundColor: fillPct >= 95 ? '#F59E0B' : '#22C55E',
                }}
              />
            </div>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] text-stone-400">
              {isSl ? 'Prihodek prodaje' : 'Sales Revenue'}
            </div>
            <div className="mt-1 text-base font-mono font-bold tabular-nums text-[#4ADE80]">
              {formatCompact(state.totalSalesRx, 1)} RX
            </div>
            <div className="mt-1 text-[11px] text-stone-400 font-mono tabular-nums">
              {formatCompact(state.totalUnitsSold, 0)} {isSl ? 'prodanih enot' : 'units sold'}
            </div>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] text-stone-400">
              {isSl ? 'Oddane pošiljke' : 'Orders Shipped'}
            </div>
            <div className="mt-1 text-base font-mono font-bold tabular-nums text-amber-300">
              {state.ordersShipped}
            </div>
            <div className="mt-1 text-[11px] text-stone-400 font-mono tabular-nums">
              {readyOrdersCount > 0
                ? isSl
                  ? `${readyOrdersCount} pripravljeno`
                  : `${readyOrdersCount} ready now`
                : isSl
                  ? '3 aktivna naročila'
                  : '3 active orders'}
            </div>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] text-stone-400">
              {isSl ? 'Borza povpraševanja' : 'Market Shift'}
            </div>
            <div className="mt-1 text-base font-mono font-bold tabular-nums text-sky-300">
              {nextShiftSec}s
            </div>
            <div className="mt-1 text-[11px] text-stone-400">
              {isOverdriveActive
                ? isSl
                  ? '2× Turbo proizvodnja'
                  : '2× Turbo crafting'
                : isSl
                  ? 'Cene v živo'
                  : 'Live spot rates'}
            </div>
          </div>
        </div>

        {/* Warehouse Upgrade Utility Strip */}
        <div className="px-4 py-2.5 border-t border-amber-100/10 bg-[#120F0C] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-stone-300">
            <Warehouse className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              {isWarehouseFull
                ? isSl
                  ? 'Skladišče je polno — prodaj zalogo ali razširi kapaciteto.'
                  : 'Warehouse is full — sell stock or expand capacity.'
                : isSl
                  ? 'Robotki samodejno izdelujejo izdelke v skladišče vsako sekundo.'
                  : 'Your robots craft products into storage automatically every second.'}
            </span>
          </div>
          {state.warehouseLevel < 15 && (
            <button
              type="button"
              onClick={onUpgradeWarehouse}
              disabled={!canUpgradeWarehouse}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                canUpgradeWarehouse
                  ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                  : 'bg-white/6 text-stone-500 cursor-not-allowed'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                {isSl ? '+45 mest' : '+45 cap'} · {formatCompact(warehouseUpgradeCost, 1)} RX
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Segmented Sub-Tab Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#16130F] border border-amber-100/10">
          <button
            type="button"
            onClick={() => setSubTab('production')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'production'
                ? 'bg-[#22C55E] text-black'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>{isSl ? 'Proizvodne linije & Zaloga' : 'Production Lines & Stock'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'orders'
                ? 'bg-[#22C55E] text-black'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{isSl ? 'Naročila strank' : 'Customer Orders'}</span>
            {readyOrdersCount > 0 && (
              <span
                className={`font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded leading-none ${
                  subTab === 'orders'
                    ? 'bg-black/20 text-black'
                    : 'bg-emerald-500 text-black'
                }`}
              >
                {readyOrdersCount}
              </span>
            )}
          </button>
        </div>

        {subTab === 'orders' ? (
          <button
            type="button"
            onClick={onRefreshOrders}
            className="min-h-[38px] px-3 rounded-lg border border-amber-100/15 bg-[#16130F] hover:bg-[#1E1914] text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
            <span>{isSl ? 'Nova naročila' : 'Refresh Orders'}</span>
          </button>
        ) : (
          totalSpotValueRx > 0 && (
            <button
              type="button"
              onClick={onSellAllInventory}
              className="min-h-[38px] px-3.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-300/35 text-xs font-semibold text-amber-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap font-mono tabular-nums"
            >
              <span>
                {isSl ? 'Prodaj vso zalogo' : 'Sell All Stock'} (+{formatCompact(totalSpotValueRx, 1)} RX)
              </span>
            </button>
          )
        )}
      </div>

      {/* VIEW 1: LIVE PRODUCTION LINES & INVENTORY */}
      {subTab === 'production' && (
        <div className="divide-y divide-amber-100/10 border border-amber-100/12 rounded-xl overflow-hidden bg-[#16130F]">
          {PRODUCT_ORDER.map((id) => {
            const def = PRODUCT_DEFS[id];
            const unlocked = isProductUnlocked(id, agents, expansion);
            const stock = Math.floor(state.inventory[id] || 0);
            const prog = Math.min(1, Math.max(0, state.progress[id] || 0));
            const rateMin = getProductRatePerMin(id, agents, expansion, isOverdriveActive);
            const mult = state.marketMultipliers[id] ?? 1;
            const trend = state.marketTrend[id] ?? 'flat';
            const unitPrice = getProductUnitPrice(id, rxPerSec, mult, expansion);
            const sellValue = stock * unitPrice;

            return (
              <div
                key={id}
                className={`p-4 sm:p-5 transition-colors ${
                  unlocked ? 'hover:bg-[#1B1712]' : 'opacity-65'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Product identity + craft progress */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: unlocked ? `${def.accent}18` : 'rgba(255,255,255,0.04)',
                        borderColor: unlocked ? `${def.accent}45` : 'rgba(255,255,255,0.1)',
                        color: unlocked ? def.accent : '#78716C',
                      }}
                    >
                      {unlocked ? PRODUCT_ICONS[id] : <Lock className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#FAF6EF]">
                          {isSl ? def.nameSl : def.nameEn}
                        </h3>
                        <span className="text-xs text-stone-400">
                          {isSl ? def.deptSl : def.deptEn}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-400 leading-relaxed">
                        {isSl ? def.descSl : def.descEn}
                      </p>

                      {unlocked ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums">
                          <span className="text-emerald-400">
                            +{rateMin.toFixed(1)}/{isSl ? 'min' : 'min'}
                          </span>
                          <span className="text-stone-500" aria-hidden="true">·</span>
                          <span className="text-[#FAF6EF]">
                            {isSl ? 'Zaloga:' : 'Stock:'}{' '}
                            <strong className="text-amber-200">{stock}</strong>
                          </span>
                          <span className="text-stone-500" aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-0.5 font-semibold ${
                              trend === 'up'
                                ? 'text-[#4ADE80]'
                                : trend === 'down'
                                  ? 'text-amber-300'
                                  : 'text-stone-300'
                            }`}
                          >
                            {trend === 'up' ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : trend === 'down' ? (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            ) : (
                              <Minus className="w-3.5 h-3.5" />
                            )}
                            {formatCompact(unitPrice, 0)} RX ({mult.toFixed(2)}×)
                          </span>
                        </div>
                      ) : (
                        <div className="mt-2 text-xs text-amber-300/90">
                          {id === 'creative_pack'
                            ? isSl
                              ? 'Odkleni Kreativca, Bankirja ali Arhitekta v Pisarni.'
                              : 'Unlock Creative, Banker, or Architect in Office.'
                            : id === 'voxel_core'
                              ? isSl
                                ? 'Odkleni Inženirja, Analitika ali Severno Tovarno.'
                                : 'Unlock Engineer, Analyst, or the Northern Factory.'
                              : isSl
                                ? 'Odkleni 4 robotke ali Podatkovni Kampus.'
                                : 'Unlock 4 robots or the Data Campus.'}
                        </div>
                      )}

                      {unlocked && (
                        <div className="mt-2 h-1.5 w-full max-w-xs rounded-full bg-white/8 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-200"
                            style={{
                              width: `${Math.round(prog * 100)}%`,
                              backgroundColor: def.accent,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Hands-on Craft + Instant Spot Sell Buttons */}
                  {unlocked && (
                    <div className="flex items-center gap-2 shrink-0 sm:self-center">
                      <button
                        type="button"
                        onClick={() => onManualCraft(id)}
                        disabled={isWarehouseFull}
                        className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          isWarehouseFull
                            ? 'bg-white/6 text-stone-500 cursor-not-allowed'
                            : 'border border-amber-200/25 bg-amber-500/12 hover:bg-amber-500/22 text-amber-100 cursor-pointer'
                        }`}
                        title={
                          isSl
                            ? `Ročno izdelaj +${def.manualBatchSize} enot takoj`
                            : `Craft +${def.manualBatchSize} units right now`
                        }
                      >
                        <Hammer className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>
                          {isSl ? `Izdelaj +${def.manualBatchSize}` : `Craft +${def.manualBatchSize}`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSellProduct(id)}
                        disabled={stock <= 0}
                        className={`min-h-[40px] px-3.5 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          stock > 0
                            ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        <span>
                          {stock > 0
                            ? `${isSl ? 'Prodaj' : 'Sell'} · +${formatCompact(sellValue, 1)}`
                            : isSl
                              ? 'Ni zaloge'
                              : 'No stock'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: B2B CUSTOMER PURCHASE ORDERS */}
      {subTab === 'orders' && (
        <div className="space-y-3">
          {state.orders.map((order) => {
            const ready = canFulfillOrder(order, state.inventory);
            const payoutRx = getOrderPayoutRx(order, rxPerSec, state.marketMultipliers, expansion);
            const bonusPct = Math.round((order.bonusMultiplier - 1) * 100);

            return (
              <article
                key={order.id}
                className={`rounded-xl border p-4 sm:p-5 transition-colors ${
                  ready
                    ? 'bg-[#151D17] border-emerald-400/35'
                    : 'bg-[#16130F] border-amber-100/12'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-stone-400">
                      <span className="font-semibold text-amber-200">
                        {isSl ? order.buyerSl : order.buyerEn}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-emerald-400">
                        +{bonusPct}% {isSl ? 'pogodbeni bonus' : 'contract bonus'}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm sm:text-base font-semibold text-[#FAF6EF]">
                      {isSl ? order.titleSl : order.titleEn}
                    </h3>
                  </div>

                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-base font-bold text-[#4ADE80]">
                      +{formatCompact(payoutRx, 1)} RX
                    </div>
                    <div className="text-[11px] text-stone-300">
                      +{order.rewardRxp} RXP
                      {order.rewardDiamonds > 0 ? ` · +${order.rewardDiamonds} 💎` : ''}
                    </div>
                  </div>
                </div>

                {/* Required items fulfillment rows */}
                <div className="mt-3.5 space-y-2.5">
                  {order.items.map((item) => {
                    const def = PRODUCT_DEFS[item.productId];
                    const have = Math.floor(state.inventory[item.productId] || 0);
                    const pct = Math.min(100, Math.round((have / Math.max(1, item.qty)) * 100));
                    const met = have >= item.qty;

                    return (
                      <div key={item.productId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-stone-200 font-medium">
                            {isSl ? def.nameSl : def.nameEn}
                          </span>
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              met ? 'text-[#4ADE80]' : 'text-amber-200'
                            }`}
                          >
                            {have} / {item.qty}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: met ? '#22C55E' : def.accent,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Order Action Bar */}
                <div className="mt-4 pt-3.5 border-t border-white/8 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    {!ready &&
                      order.items
                        .filter((it) => Math.floor(state.inventory[it.productId] || 0) < it.qty)
                        .slice(0, 1)
                        .map((missing) => (
                          <button
                            key={missing.productId}
                            type="button"
                            disabled={isWarehouseFull}
                            onClick={() => onManualCraft(missing.productId)}
                            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                              isWarehouseFull
                                ? 'bg-white/6 text-stone-500 cursor-not-allowed'
                                : 'border border-amber-200/25 bg-amber-500/12 hover:bg-amber-500/22 text-amber-100 cursor-pointer'
                            }`}
                          >
                            <Hammer className="w-3.5 h-3.5 text-amber-300" />
                            <span>
                              {isSl
                                ? `Izdelaj ${PRODUCT_DEFS[missing.productId].nameSl}`
                                : `Craft ${PRODUCT_DEFS[missing.productId].nameEn}`}
                            </span>
                          </button>
                        ))}
                  </div>

                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onShipOrder(order)}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                      ready
                        ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer shadow-[0_8px_20px_rgba(34,197,94,0.25)]'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <Truck className="w-4 h-4 shrink-0" />
                    <span>
                      {ready
                        ? isSl
                          ? 'Pošlji pošiljko'
                          : 'Ship Order'
                        : isSl
                          ? 'Pripravi zalogo'
                          : 'Need More Stock'}
                    </span>
                    {ready && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
