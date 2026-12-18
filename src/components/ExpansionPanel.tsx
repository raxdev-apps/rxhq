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
import { formatCompact } from '../data/agents';
import {
  CONSTRUCTION_CONFIGS,
  PHASE_COSTS,
  canUnlockCampus,
  canUnlockFactory,
  canUnlockSkyscraper,
  formatCountdownMmSs,
  getCampusBalance,
  getConstructionProgress,
  getCurrentPhaseNumber,
  getCurrentPhaseTitle,
  getExpansionGlobalMultiplier,
  getMiniRobotRatePerMin,
  getNextPrestigeMultiplier,
  getPrestigeDiamondReward,
  getScaledCost,
  getSpatialWingBonuses,
  getSpatialWingUpgradeCost,
  type ConstructionZoneKey,
  type ExpansionFocusKey,
  type ExpansionState,
} from '../data/expansionPhases';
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
  | 'upgrade_sky_deck';

interface ExpansionPanelProps {
  lang: Lang;
  coins: number;
  diamonds: number;
  energy: number;
  nowMs: number;
  focusZone?: ExpansionFocusKey | null;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  onAction: (action: ExpansionAction) => void;
  onSpeedUpConstruction: (zone: ConstructionZoneKey, currency: 'diamonds' | 'energy') => void;
  onPrestigeReset: () => void;
  onLaunchShuttle?: () => void;
}

type PhaseTab = 'wings' | 'p2' | 'p3' | 'p4' | 'p5';

function zoneToPhaseTab(zone: ExpansionFocusKey): PhaseTab {
  if (zone === 'westWing' || zone === 'eastWing' || zone === 'skyDeck') return 'wings';
  if (zone === 'skyscraper') return 'p2';
  if (zone === 'factory') return 'p3';
  return 'p4';
}

export const ExpansionPanel: React.FC<ExpansionPanelProps> = ({
  lang,
  coins,
  diamonds,
  energy,
  nowMs,
  focusZone,
  agents,
  expansion,
  onAction,
  onSpeedUpConstruction,
  onPrestigeReset,
  onLaunchShuttle,
}) => {
  const currentPhase = getCurrentPhaseNumber(expansion);
  const [phaseTab, setPhaseTab] = useState<PhaseTab>(() => {
    if (focusZone) return zoneToPhaseTab(focusZone);
    return 'wings';
  });
  useEffect(() => {
    if (focusZone) {
      setPhaseTab(zoneToPhaseTab(focusZone));
    }
  }, [focusZone]);
  const [confirmPrestige, setConfirmPrestige] = useState(false);

  const mults = getExpansionGlobalMultiplier(expansion);
  const wingBonuses = getSpatialWingBonuses(expansion);
  const westCost = getSpatialWingUpgradeCost('westWing', expansion.westWingLevel ?? 0);
  const eastCost = getSpatialWingUpgradeCost('eastWing', expansion.eastWingLevel ?? 0);
  const skyCost = getSpatialWingUpgradeCost('skyDeck', expansion.skyDeckLevel ?? 0);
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
                ? 'bg-sky-400 hover:bg-sky-300 text-black cursor-pointer'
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
                ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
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
      id: 'wings',
      num: '3D',
      label: lang === 'sl' ? 'Krila & Višina' : 'Wings & Sky',
      unlocked:
        (expansion.westWingLevel ?? 0) > 0 ||
        (expansion.eastWingLevel ?? 0) > 0 ||
        (expansion.skyDeckLevel ?? 0) > 0,
      building: false,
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

  return (
    <div className="space-y-4">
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
                {lang === 'sl' ? 'skupni množitelj širitve HQ' : 'total HQ expansion multiplier'}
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
                #{expansion.prestigeCount} (×{mults.prestigeMult})
              </div>
            </div>
          </div>
        </div>

        {/* Sub-breakdown strip */}
        <div className="mt-3 pt-3 border-t border-white/8 grid grid-cols-3 sm:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums">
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
            F5:{' '}
            <span className="text-amber-300 font-semibold">×{mults.prestigeMult.toFixed(1)}</span>
          </div>
        </div>
      </section>

      {/* Phase Navigation Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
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
              className={`min-h-[42px] px-2 rounded-xl border text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#22C55E] border-[#22C55E] text-black'
                  : 'bg-[#16130F] border-amber-100/12 text-stone-300 hover:bg-white/8'
              }`}
            >
              <span className="font-mono text-[10px] opacity-80">{item.num}</span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* KORAK 8C: 3D SPATIAL WINGS (LEFT WING, RIGHT WING + SHUTTLE, VERTICAL SKY-DECK) */}
      {phaseTab === 'wings' && (
        <section className="space-y-3">
          {/* Active Spatial Bonuses Summary */}
          <div className="rounded-xl bg-[#16130F] border border-amber-100/12 p-3.5 grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div>
              <div className="text-[10px] text-stone-400 font-sans">
                {lang === 'sl' ? 'Hitrost proizvodnje' : 'Crafting Speed'}
              </div>
              <div className="mt-0.5 text-sm font-bold text-emerald-400">
                ×{wingBonuses.productionSpeedMult.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400 font-sans">
                {lang === 'sl' ? 'Prodajna marža' : 'Sales Margin'}
              </div>
              <div className="mt-0.5 text-sm font-bold text-amber-300">
                ×{wingBonuses.salesMarginMult.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-stone-400 font-sans">
                {lang === 'sl' ? 'Dodatno skladišče' : 'Extra Storage'}
              </div>
              <div className="mt-0.5 text-sm font-bold text-sky-300">
                +{wingBonuses.extraWarehouseSlots}
              </div>
            </div>
          </div>

          {/* 1. LEFT WING: ENERGY & R&D COMPLEX */}
          <div
            className={`rounded-xl bg-[#16130F] border p-4 space-y-3 ${
              focusZone === 'westWing' ? 'border-emerald-400/60' : 'border-amber-100/12'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/14 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-stone-400">
                    {lang === 'sl' ? 'Levo 3D krilo · Stopnja' : 'Left 3D Wing · Tier'}{' '}
                    <span className="font-mono font-semibold text-emerald-300">
                      {expansion.westWingLevel ?? 0}/3
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
                    {lang === 'sl' ? 'Energijski & R&D Kompleks' : 'Energy & R&D Complex'}
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                    {lang === 'sl'
                      ? 'Zgradi plazemsko jedro, R&D laboratorij s hologramom in dvojni vetrni turbini za močan pospešek proizvodnje.'
                      : 'Build a plasma fusion core, holographic R&D lab, and twin turbines for faster production lines.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {[
                {
                  t: 1,
                  sl: 'Plazma jedro & R&D',
                  en: 'Plasma Core & R&D',
                },
                {
                  t: 2,
                  sl: 'Turbini & Solarni park',
                  en: 'Turbines & Solar Park',
                },
                {
                  t: 3,
                  sl: 'Super-klaster krona',
                  en: 'Super-Cluster Crown',
                },
              ].map((tier) => {
                const owned = (expansion.westWingLevel ?? 0) >= tier.t;
                return (
                  <div
                    key={tier.t}
                    className={`rounded-lg px-2.5 py-2 border ${
                      owned
                        ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                        : 'bg-black/30 border-white/8 text-stone-500'
                    }`}
                  >
                    <div className="font-mono text-[10px]">
                      {owned ? '✓ ' : ''}T{tier.t}
                    </div>
                    <div className="font-medium truncate">
                      {lang === 'sl' ? tier.sl : tier.en}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-stone-300 font-mono tabular-nums">
                +{wingBonuses.westBonusPct}% HQ RX · +{(expansion.westWingLevel ?? 0) * 25}%{' '}
                {lang === 'sl' ? 'proizvodnja' : 'crafting'}
              </span>
              {westCost !== null ? (
                <button
                  type="button"
                  disabled={coins < westCost}
                  onClick={() => onAction('upgrade_west_wing')}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    coins >= westCost
                      ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                      : 'bg-white/6 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <span>
                    {(expansion.westWingLevel ?? 0) === 0
                      ? lang === 'sl'
                        ? 'Zgradi levo krilo'
                        : 'Build Left Wing'
                      : lang === 'sl'
                        ? `Nadgradi na T${(expansion.westWingLevel ?? 0) + 1}`
                        : `Upgrade to T${(expansion.westWingLevel ?? 0) + 1}`}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatCompact(westCost, 1)} RX
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  {lang === 'sl' ? 'Maksimalno zgrajeno' : 'Maxed Out'}
                </span>
              )}
            </div>
          </div>

          {/* 2. RIGHT WING: LOGISTICS & SALES TERMINAL + CARGO SHUTTLE */}
          <div
            className={`rounded-xl bg-[#16130F] border p-4 space-y-3 ${
              focusZone === 'eastWing' ? 'border-sky-400/60' : 'border-amber-100/12'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-500/14 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
                  <Rocket className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-stone-400">
                    {lang === 'sl' ? 'Desno 3D krilo · Stopnja' : 'Right 3D Wing · Tier'}{' '}
                    <span className="font-mono font-semibold text-sky-300">
                      {expansion.eastWingLevel ?? 0}/3
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
                    {lang === 'sl'
                      ? 'Logistični Terminal & Tovorna Ladja'
                      : 'Logistics Terminal & Cargo Shuttle'}
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                    {lang === 'sl'
                      ? 'Avtomatski regali z živo zalogo, lansirna ploščad in animirana tovorna ladja, ki vzleti ob vsaki prodaji ali B2B pošiljki!'
                      : 'Live inventory warehouse racks, launch pad, and an animated cargo shuttle that launches on shipments and sales!'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {[
                {
                  t: 1,
                  sl: 'Skladišče & Ladja',
                  en: 'Warehouse & Shuttle',
                },
                {
                  t: 2,
                  sl: 'Mostni žerjav +60',
                  en: 'Gantry Crane +60',
                },
                {
                  t: 3,
                  sl: 'Nadzorni stolp +60',
                  en: 'Control Tower +60',
                },
              ].map((tier) => {
                const owned = (expansion.eastWingLevel ?? 0) >= tier.t;
                return (
                  <div
                    key={tier.t}
                    className={`rounded-lg px-2.5 py-2 border ${
                      owned
                        ? 'bg-sky-500/12 border-sky-400/35 text-sky-200'
                        : 'bg-black/30 border-white/8 text-stone-500'
                    }`}
                  >
                    <div className="font-mono text-[10px]">
                      {owned ? '✓ ' : ''}T{tier.t}
                    </div>
                    <div className="font-medium truncate">
                      {lang === 'sl' ? tier.sl : tier.en}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-stone-300 font-mono tabular-nums">
                +{wingBonuses.extraWarehouseSlots} {lang === 'sl' ? 'skladišče' : 'storage'} · +
                {(expansion.eastWingLevel ?? 0) * 25}% {lang === 'sl' ? 'prodaja' : 'sales'}
              </span>
              <div className="flex items-center gap-2">
                {(expansion.eastWingLevel ?? 0) >= 1 && onLaunchShuttle && (
                  <button
                    type="button"
                    onClick={onLaunchShuttle}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    <span>{lang === 'sl' ? 'Vzlet ladje' : 'Launch'}</span>
                  </button>
                )}
                {eastCost !== null ? (
                  <button
                    type="button"
                    disabled={coins < eastCost}
                    onClick={() => onAction('upgrade_east_wing')}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                      coins >= eastCost
                        ? 'bg-sky-400 hover:bg-sky-300 text-black cursor-pointer'
                        : 'bg-white/6 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {(expansion.eastWingLevel ?? 0) === 0
                        ? lang === 'sl'
                          ? 'Zgradi desno krilo'
                          : 'Build Right Wing'
                        : lang === 'sl'
                          ? `Nadgradi na T${(expansion.eastWingLevel ?? 0) + 1}`
                          : `Upgrade to T${(expansion.eastWingLevel ?? 0) + 1}`}
                    </span>
                    <span className="font-mono font-bold tabular-nums">
                      {formatCompact(eastCost, 1)} RX
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    {lang === 'sl' ? 'Maksimalno' : 'Maxed'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3. VERTICAL EXPANSION: SKY-DECK UPPER FLOORS */}
          <div
            className={`rounded-xl bg-[#16130F] border p-4 space-y-3 ${
              focusZone === 'skyDeck' ? 'border-amber-400/60' : 'border-amber-100/12'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/14 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-stone-400">
                    {lang === 'sl' ? 'Širitev v višino · Nadstropje' : 'Vertical Expansion · Floor'}{' '}
                    <span className="font-mono font-semibold text-amber-300">
                      {expansion.skyDeckLevel ?? 0}/3
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
                    {lang === 'sl'
                      ? 'Sky-Deck Nadstropja & Steklena Dvigala'
                      : 'Sky-Deck Upper Floors & Glass Elevators'}
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
                    {lang === 'sl'
                      ? 'Zgradi do 3 panoramska nadstropja nad severnim robom HQ z živimi steklenimi dvigali, hologramom in Apex krono — ob popolnoma odprtem pogledu v pisarne spodaj.'
                      : 'Build up to 3 cantilevered panoramic floors above HQ with live glass elevators, central hologram, and apex crown — keeping ground offices 100% unobstructed.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {[
                {
                  t: 1,
                  sl: '1. Sky-Bridge & Dvigala',
                  en: '1F Sky-Bridge & Lifts',
                },
                {
                  t: 2,
                  sl: '2. Komandni Hologram',
                  en: '2F Command Hologram',
                },
                {
                  t: 3,
                  sl: '3. Apex Penthouse',
                  en: '3F Apex Penthouse',
                },
              ].map((tier) => {
                const owned = (expansion.skyDeckLevel ?? 0) >= tier.t;
                return (
                  <div
                    key={tier.t}
                    className={`rounded-lg px-2.5 py-2 border ${
                      owned
                        ? 'bg-amber-400/12 border-amber-400/35 text-amber-200'
                        : 'bg-black/30 border-white/8 text-stone-500'
                    }`}
                  >
                    <div className="font-mono text-[10px]">
                      {owned ? '✓ ' : ''}L{tier.t}
                    </div>
                    <div className="font-medium truncate">
                      {lang === 'sl' ? tier.sl : tier.en}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-stone-300 font-mono tabular-nums">
                +{wingBonuses.skyBonusPct}% HQ RX · +{(expansion.skyDeckLevel ?? 0) * 15}%{' '}
                {lang === 'sl' ? 'proizvodnja' : 'crafting'}
              </span>
              {skyCost !== null ? (
                <button
                  type="button"
                  disabled={coins < skyCost}
                  onClick={() => onAction('upgrade_sky_deck')}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    coins >= skyCost
                      ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                      : 'bg-white/6 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  <span>
                    {(expansion.skyDeckLevel ?? 0) === 0
                      ? lang === 'sl'
                        ? 'Zgradi 1. Sky-Deck'
                        : 'Build 1st Sky-Deck'
                      : lang === 'sl'
                        ? `Dodaj ${(expansion.skyDeckLevel ?? 0) + 1}. nadstropje`
                        : `Build Floor ${(expansion.skyDeckLevel ?? 0) + 1}`}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatCompact(skyCost, 1)} RX
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  {lang === 'sl' ? 'Vsa 3 nadstropja zgrajena' : 'All 3 Floors Built'}
                </span>
              )}
            </div>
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
              <div className="rounded-xl bg-[#14171C] border border-amber-400/25 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#FAF9F5]">
                      {lang === 'sl'
                        ? 'Faza 2: RAXDEV Stolpnica'
                        : 'Phase 2: RAXDEV Skyscraper'}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                      {lang === 'sl'
                        ? 'Odkleni nadstropja (Marketing, R&D, Strežniška soba) in najemaj inženirje ter menedžerje za +20 % pasivnega bonusa na osebo.'
                        : 'Unlock new floors (Marketing, R&D, Server Room) and hire engineers & managers for +20% passive bonus each.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/35 border border-white/8">
                  <span className="text-neutral-300">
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
                  disabled={!skyReq.ready || coins < PHASE_COSTS.skyscraperUnlock}
                  onClick={() => onAction('unlock_skyscraper')}
                  className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                    skyReq.ready && coins >= PHASE_COSTS.skyscraperUnlock
                      ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                      : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {skyReq.ready ? <Sparkles className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {lang === 'sl' ? 'Začni gradnjo Stolpnice' : 'Start Skyscraper Build'}
                  </span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 opacity-80">
                      <Clock className="w-3 h-3" />
                      {formatCountdownMmSs(CONSTRUCTION_CONFIGS.skyscraper.durationSec)}
                    </span>
                    <span>{formatCompact(PHASE_COSTS.skyscraperUnlock, 1)} RX</span>
                  </span>
                </button>
              </div>
            )
          ) : (
            <>
              {/* Floors */}
              <div className="rounded-xl bg-[#14171C] border border-white/10 p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                  {lang === 'sl' ? 'Nadstropja Stolpnice' : 'Skyscraper Floors'}
                </h3>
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
                        <div className="text-sm font-semibold text-[#FAF9F5]">{fl.title}</div>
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
                          className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-semibold transition-colors ${
                            canBuy
                              ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                              : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                          }`}
                        >
                          {formatCompact(fl.cost, 1)} RX
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Hiring Engineers & Managers (+20% passive bonus each) */}
              <div className="rounded-xl bg-[#14171C] border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300 inline-flex items-center gap-1.5">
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
                        <div className="text-sm font-semibold text-[#FAF9F5]">
                          {staff.title}{' '}
                          <span className="font-mono text-xs text-emerald-400">×{staff.count}</span>
                        </div>
                        <div className="text-xs text-neutral-400">{staff.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onAction(staff.action)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                          canBuy
                            ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                            : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                        }`}
                      >
                        {formatCompact(staff.cost, 1)} RX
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
              <div className="rounded-xl bg-[#14171C] border border-sky-400/25 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
                    <Factory className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#FAF9F5]">
                      {lang === 'sl' ? 'Faza 3: Tovarna robotkov' : 'Phase 3: Robot Factory'}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                      {lang === 'sl'
                        ? 'Postavi tekoče trakove, 3D tiskalnike in montažne linije. Tovarna samodejno izdeluje mini-robotke, ki se vozijo po 3D RXHQ hodniku in višajo proizvodnjo!'
                        : 'Deploy conveyors, 3D printers, and assembly lines. The factory automatically builds mini-robots that patrol your 3D RXHQ hallway and boost output!'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/35 border border-white/8">
                  <span className="text-neutral-300">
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
                  disabled={!facReq.ready || coins < PHASE_COSTS.factoryUnlock}
                  onClick={() => onAction('unlock_factory')}
                  className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                    facReq.ready && coins >= PHASE_COSTS.factoryUnlock
                      ? 'bg-sky-400 hover:bg-sky-300 text-black cursor-pointer'
                      : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {facReq.ready ? <Factory className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {lang === 'sl' ? 'Začni gradnjo Tovarne' : 'Start Factory Build'}
                  </span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 opacity-80">
                      <Clock className="w-3 h-3" />
                      {formatCountdownMmSs(CONSTRUCTION_CONFIGS.factory.durationSec)}
                    </span>
                    <span>{formatCompact(PHASE_COSTS.factoryUnlock, 1)} RX</span>
                  </span>
                </button>
              </div>
            )
          ) : (
            <div className="rounded-xl bg-[#14171C] border border-sky-400/25 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/8">
                <div>
                  <div className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" />
                    {lang === 'sl' ? 'Aktivna proizvodnja mini-robotkov' : 'Active Mini-Robot Production'}
                  </div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">
                    {lang === 'sl'
                      ? `Vsak mini-robotek doda +1 % (do +250 %). V 3D pisarni jih že patruljira do ${Math.min(6, expansion.miniRobotsBuilt)}!`
                      : `Each mini-robot adds +1% (up to +250%). Up to ${Math.min(6, expansion.miniRobotsBuilt)} patrol your 3D HQ!`}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-base font-bold text-sky-300">
                    {expansion.miniRobotsBuilt}
                  </div>
                  <div className="text-[11px] text-emerald-400">+{miniRate}/min</div>
                </div>
              </div>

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
                    className="flex items-center justify-between gap-3 py-2 border-t border-white/8 first:border-t-0"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#FAF9F5]">
                        {line.title}{' '}
                        <span className="font-mono text-xs text-sky-300">×{line.count}</span>
                      </div>
                      <div className="text-xs text-neutral-400">{line.perk}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onAction(line.action)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                        canBuy
                          ? 'bg-sky-400 hover:bg-sky-300 text-black cursor-pointer'
                          : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                      }`}
                    >
                      {formatCompact(line.cost, 1)} RX
                    </button>
                  </div>
                );
              })}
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
              <div className="rounded-xl bg-[#14171C] border border-violet-400/25 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#FAF9F5]">
                      {lang === 'sl' ? 'Faza 4: Podatkovni kampus' : 'Phase 4: Data Campus'}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                      {lang === 'sl'
                        ? 'Uravnoteži sončne elektrarne, hladilne stolpe in kvantne enote. Pri optimalnem hlajenju (90 %+) celoten kampus dobi dodaten ×1.25 pospešek!'
                        : 'Balance solar plants, cooling towers, and quantum units. Optimal cooling (90%+) grants an extra ×1.25 campus surge!'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/35 border border-white/8">
                  <span className="text-neutral-300">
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
                  disabled={!camReq.ready || coins < PHASE_COSTS.campusUnlock}
                  onClick={() => onAction('unlock_campus')}
                  className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                    camReq.ready && coins >= PHASE_COSTS.campusUnlock
                      ? 'bg-violet-400 hover:bg-violet-300 text-black cursor-pointer'
                      : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {camReq.ready ? <Cpu className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {lang === 'sl' ? 'Začni gradnjo Kampusa' : 'Start Campus Build'}
                  </span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 opacity-80">
                      <Clock className="w-3 h-3" />
                      {formatCountdownMmSs(CONSTRUCTION_CONFIGS.campus.durationSec)}
                    </span>
                    <span>{formatCompact(PHASE_COSTS.campusUnlock, 1)} RX</span>
                  </span>
                </button>
              </div>
            )
          ) : (
            <div className="rounded-xl bg-[#14171C] border border-violet-400/25 p-4 space-y-3">
              {/* Live Thermal & Solar Balance */}
              <div className="rounded-lg bg-black/40 border border-white/8 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#FAF9F5]">
                    {lang === 'sl'
                      ? 'Energijsko & toplotno ravnovesje'
                      : 'Energy & Thermal Balance'}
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
                    {campusBal.efficiencyPct}% ·{' '}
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
                      <div className="text-sm font-semibold text-[#FAF9F5]">
                        {u.title}{' '}
                        <span className="font-mono text-xs text-violet-300">×{u.count}</span>
                      </div>
                      <div className="text-xs text-neutral-400">{u.perk}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onAction(u.action)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                        canBuy
                          ? 'bg-violet-400 hover:bg-violet-300 text-black cursor-pointer'
                          : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                      }`}
                    >
                      {formatCompact(u.cost, 1)} RX
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* PHASE 5: PRESTIGE (INFINITE GROWTH) */}
      {phaseTab === 'p5' && (
        <section className="rounded-xl bg-[#14171C] border border-amber-400/30 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#FAF9F5]">
                  {lang === 'sl'
                    ? 'Faza 5: Prestige (Neskončna rast)'
                    : 'Phase 5: Prestige (Infinite Growth)'}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                  {lang === 'sl'
                    ? 'Ponastavi tovarno v zameno za 💎 RAX Diamante, trajni množitelj (×2, ×5, ×10 ...) in legendarne zlate ter diamantne robotke.'
                    : 'Reset your factory for 💎 RAX Diamonds, permanent multipliers (×2, ×5, ×10...), and Legendary Gold & Diamond robots.'}
                </p>
              </div>
            </div>
          </div>

          {/* What stays vs resets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/25 p-3 space-y-1">
              <div className="font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === 'sl' ? 'Ohraniš ZA VEDNO:' : 'Kept FOREVER:'}
              </div>
              <p className="text-[11px] text-neutral-300 leading-relaxed">
                {lang === 'sl'
                  ? `💎 RAX Diamanti (${diamonds}), Trgovina, skini, teme, značke, sezonski RXP in trajni Prestige množitelj.`
                  : `💎 RAX Diamonds (${diamonds}), Shop items, skins, themes, badges, seasonal RXP & permanent Prestige multiplier.`}
              </p>
            </div>
            <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3 space-y-1">
              <div className="font-semibold text-amber-300 inline-flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'sl' ? 'Ponastavi se za nov zagon:' : 'Resets for fresh run:'}
              </div>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                {lang === 'sl'
                  ? 'RX kovanci, nivoji robotkov (začneš z RXDEV1 Lvl 1) in stavbe Faze 2–4.'
                  : 'RX coins, robot levels (restart with RXDEV1 Lvl 1), and Phase 2–4 buildings.'}
              </p>
            </div>
          </div>

          {/* Legendary Prestige Unlocks */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div
              className={`rounded-lg border p-2.5 flex items-center justify-between ${
                expansion.legendaryGoldUnlocked
                  ? 'bg-amber-400/12 border-amber-400/40 text-amber-200'
                  : 'bg-black/30 border-white/8 text-neutral-400'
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
              className={`rounded-lg border p-2.5 flex items-center justify-between ${
                expansion.legendaryDiamondUnlocked
                  ? 'bg-sky-400/12 border-sky-400/40 text-sky-200'
                  : 'bg-black/30 border-white/8 text-neutral-400'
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
          <div className="rounded-lg bg-black/40 border border-amber-400/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className="text-neutral-400">
                {lang === 'sl' ? 'Naslednji trajni množitelj' : 'Next permanent multiplier'}
              </div>
              <div className="font-mono text-base font-bold text-amber-300">
                ×{mults.prestigeMult} → ×{nextPrestigeMult}
              </div>
            </div>
            <div className="text-right">
              <div className="text-neutral-400">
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
              className={`w-full min-h-[46px] px-4 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                canPrestige
                  ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                  : 'bg-white/6 text-neutral-500 cursor-not-allowed'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {canPrestige ? <Crown className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                {lang === 'sl' ? 'Sproži Prestige Reset' : 'Trigger Prestige Reset'}
              </span>
              <span className="font-mono tabular-nums">
                {formatCompact(coins, 1)} / {formatCompact(PHASE_COSTS.prestigeMinCoins, 1)} RX
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmPrestige(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-neutral-200 cursor-pointer"
              >
                {lang === 'sl' ? 'Prekliči' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmPrestige(false);
                  onPrestigeReset();
                }}
                className="flex-[1.6] min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-bold text-black cursor-pointer"
              >
                {lang === 'sl'
                  ? `Potrdi Prestige (+${prestigeDiamonds} 💎 & ×${nextPrestigeMult})`
                  : `Confirm Prestige (+${prestigeDiamonds} 💎 & ×${nextPrestigeMult})`}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
