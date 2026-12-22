import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThemeTestStrip } from './components/ThemeTestStrip';
import { BottomCommandDock } from './components/BottomCommandDock';
import { type CanvasPulseEvent } from './components/IsometricWorkshopCanvas';
import { Office3DWait } from './components/No3D';
import { useGl3d } from './three/gl3d';
import type { OnboardingStepReward } from './components/RxGuideAssistant';
import type { VipFlashContract } from './components/RxHqOffice3D';
import { ToastStack } from './components/ToastStack';
import { TopHudBar } from './components/TopHudBar';
import { WelcomeBackModal } from './components/WelcomeBackModal';
import { ActivityReport } from './components/ActivityReport';
import { buyPermanent, watchOwned } from './services/serverShop';
import { WelcomeLandingView } from './components/WelcomeLandingView';

const CommandDrawer = lazy(() =>
  import('./components/CommandDrawer').then((m) => ({ default: m.CommandDrawer }))
);
const FounderMigrationModal = lazy(() =>
  import('./components/FounderMigrationModal').then((m) => ({ default: m.FounderMigrationModal }))
);
const GooglePortalModal = lazy(() =>
  import('./components/GooglePortalModal').then((m) => ({ default: m.GooglePortalModal }))
);
const PocketOsModal = lazy(() =>
  import('./components/PocketOsModal').then((m) => ({ default: m.PocketOsModal }))
);
const VipDroneModal = lazy(() =>
  import('./components/VipDroneModal').then((m) => ({ default: m.VipDroneModal }))
);
const RxExchangeModal = lazy(() =>
  import('./components/RxExchangeModal').then((m) => ({ default: m.RxExchangeModal }))
);
const RxGuideAssistant = lazy(() =>
  import('./components/RxGuideAssistant').then((m) => ({ default: m.RxGuideAssistant }))
);
const loadRxHqOffice3D = () =>
  import('./components/RxHqOffice3D').then((m) => ({ default: m.RxHqOffice3D }));
const RxHqOffice3D = lazy(loadRxHqOffice3D);
const RxRobotStudio3D = lazy(() =>
  import('./components/RxRobotStudio3D').then((m) => ({ default: m.RxRobotStudio3D }))
);
const Stage2DeployModal = lazy(() =>
  import('./components/Stage2DeployModal').then((m) => ({ default: m.Stage2DeployModal }))
);
const WorkstationInspector = lazy(() =>
  import('./components/WorkstationInspector').then((m) => ({ default: m.WorkstationInspector }))
);
import type { ExpansionAction } from './components/ExpansionPanel';
import type { SaveSlotSummary } from './components/RaxdevShopPanel';
import {
  CITY_PLOT_CONFIGS,
  CONSTRUCTION_SPEEDUP_DIAMOND_COST,
  CONSTRUCTION_SPEEDUP_ENERGY_COST,
  CONSTRUCTION_SPEEDUP_SECONDS,
  ECONOMY_VERSION,
  FOUNDER_V1_BONUS_RX,
  FOUNDER_V1_START_MRX,
  MEGAPROJECT_STAGES,
  MRX_PER_RX,
  RESEARCH_NODES,
  computePowerGridSummary,
  formatLongDuration,
  getResearchBonuses,
  type CityPlotKey,
  type ResearchNodeId,
} from './data/economyV2';
import {
  RXDEV1_SKIN_STYLES,
  getEvolutionBadge,
  getEvolutionMilestone,
  getShopItemName,
  type ShopItem,
} from './data/evolutionAndShop';
import {
  CONSTRUCTION_CONFIGS,
  PHASE_COSTS,
  canUnlockCampus,
  canUnlockFactory,
  canUnlockSkyscraper,
  createInitialExpansionState,
  formatCountdownMmSs,
  getActiveConstructionJobs,
  getCityPlotBonusSummary,
  getExpansionGlobalMultiplier,
  getMaxBuilderCrews,
  getMiniRobotRatePerMin,
  getNextPrestigeMultiplier,
  getPrestigeDiamondReward,
  getScaledCost,
  getSeasonCountdown,
  getSpatialWingDurationSec,
  getSpatialWingUpgradeCost,
  getSpatialWingUpgradeRxCost,
  normalizeExpansionState,
  type ConstructionJob,
  type ConstructionZoneKey,
  type ExpansionFocusKey,
  type ExpansionState,
  type SeasonMilestoneReward,
} from './data/expansionPhases';
import {
  DAILY_MASTER_BONUS,
  countClaimableQuestsAndAchievements,
  getLocalDayKey,
  getQuestText,
  loadQuestState,
  normalizeQuestState,
  saveQuestState,
  type AchievementDef,
  type DailyQuestDef,
  type DailyQuestProgressState,
} from './data/questsAndAchievements';
import {
  FLEET_VEHICLE_CONFIGS,
  MARKET_SHIFT_INTERVAL_MS,
  PRODUCT_DEFS,
  PRODUCT_ORDER,
  RAW_MATERIAL_DEFS,
  RAW_MATERIAL_ORDER,
  canFulfillOrder,
  consumeRawMaterialsForProduct,
  generateCustomerOrder,
  getMaxFleetSlots,
  getMaxRawCapacity,
  getOrderPayoutRx,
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
  loadProductionMarketState,
  rollMarketMultipliers,
  saveProductionMarketState,
  type ActiveDelivery,
  type CustomerOrder,
  type FleetVehicleType,
  type ProductId,
  type ProductionMarketState,
  type RawMaterialId,
} from './data/productionMarket';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  applyXpGain,
  createInitialAgents,
  createInitialPlayer,
  formatCompact,
  formatRate,
  getLeagueTierForLp,
  getOfflineCapSeconds,
  getOverdriveDurationSeconds,
  getTotalProduction,
  getUnlockRequirementStatus,
  getUpgradeCost,
  TURBO_ENERGY_COST,
} from './data/agents';
import { TRANSLATIONS } from './i18n/translations';
import { getRaxdevBridge, type RaxdevBridgeState } from './services/raxdevBridge';
import { watchWelcomeGem } from './services/welcomeGem';
import { offerSignIn } from './utils/saveOffer';
import { soundEngine } from './services/sound';
import {
  getSavedInnerCoreMode,
  saveInnerCoreMode,
  type InnerCoreColorMode,
} from './utils/innerCoreMode';
import { saveRobotAppearance } from './three/rxVoxelRobot';
import {
  extractAuthUser,
  fetchRemoteApprovals,
  fetchRemoteLogs,
  getSupabaseClient,
  rpcCollectOfflineEarnings,
  rpcResolveApproval,
  rpcUnlockAgent,
  rpcUpgradeAgent,
  signInWithGoogleOAuth,
  signOutSupabase,
  updateRemoteApprovalStatus,
} from './services/supabase';
import type {
  AgentId,
  AgentLogItem,
  AgentState,
  ApprovalItem,
  AuthUserProfile,
  DrawerTab,
  GoldenCrate,
  Lang,
  PlayerState,
  SyncAuthorityMode,
  ToastMessage,
} from './types/bothq';

/** Diamanti so redki: nov nivo jih prinese samo na vsakih 10 stopenj. */
function getLevelUpGems(fromLevel: number, toLevel: number): number {
  return Math.max(0, Math.floor(toLevel / 10) - Math.floor(fromLevel / 10));
}

/** VIP dron: prvič po 40–70 min igranja, nato vsakih 8–12 ur; na voljo je 45 s. */
const VIP_DRONE_KEY = 'rxhq_vip_drone_next_v1';
const VIP_DRONE_VISIBLE_MS = 45_000;
const VIP_DRONE_ENERGY = 25;
const minutesFromNow = (min: number, max: number) => Date.now() + (min + Math.random() * (max - min)) * 60_000;

const STORAGE_KEY = 'raxdev_bothq_state_v1';
const LANG_KEY = 'raxdev_lang';

interface PersistedState {
  player: PlayerState;
  agents: Record<AgentId, AgentState>;
  expansion?: ExpansionState;
  simApprovals: ApprovalItem[];
  localLogs: AgentLogItem[];
}

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'sl') return saved;
  } catch {
    // ignore storage errors
  }
  return 'sl';
}

function createInitialSimApprovals(lang: Lang): ApprovalItem[] {
  const now = Date.now();
  if (lang === 'en') {
    return [
      {
        id: 'sim-app-1',
        agentId: 'scout',
        title: 'Launch Mobile PWA Caching Blueprint',
        details:
          'Scout detected a 38% faster load time opportunity across RAXDEV portals by pre-caching micro-voxel assets.',
        rewardRx: 50,
        rewardLp: 25,
        rewardGems: 0,
        status: 'pending',
        createdAt: new Date(now - 14 * 60_000).toISOString(),
        source: 'simulation',
      },
      {
        id: 'sim-app-2',
        agentId: 'creator',
        title: 'Deploy Daily Mini-Challenge Widget',
        details:
          'Creator drafted an interactive daily quest card that rewards returning players with bonus RX Coins.',
        rewardRx: 65,
        rewardLp: 35,
        rewardGems: 0,
        status: 'pending',
        createdAt: new Date(now - 52 * 60_000).toISOString(),
        source: 'simulation',
      },
    ];
  }
  return [
    {
      id: 'sim-app-1',
      agentId: 'scout',
      title: 'Aktiviraj predlog za mobilni PWA predpomnilnik',
      details:
        'Scout je v nočnem pregledu zaznal 38 % hitrejši zagon RAXDEV aplikacij z optimiziranim predpomnjenjem.',
      rewardRx: 50,
      rewardLp: 25,
      rewardGems: 0,
      status: 'pending',
      createdAt: new Date(now - 14 * 60_000).toISOString(),
      source: 'simulation',
    },
    {
      id: 'sim-app-2',
      agentId: 'creator',
      title: 'Objavi dnevni izziv za dodatne RX kovance',
      details:
        'Creator je pripravil osnutek dnevne naloge za uporabnike portala, ki poveča aktivnost v mesečni ligi.',
      rewardRx: 65,
      rewardLp: 35,
      rewardGems: 0,
      status: 'pending',
      createdAt: new Date(now - 52 * 60_000).toISOString(),
      source: 'simulation',
    },
  ];
}

function createInitialLogs(lang: Lang): AgentLogItem[] {
  const now = Date.now();
  return [
    {
      id: 'init-log-1',
      agentId: 'scout',
      title:
        lang === 'en'
          ? 'Nightly telemetry scan completed'
          : 'Nočni telemetrični sken zaključen',
      details:
        lang === 'en'
          ? 'Indexed 12 new trends and queued 2 actionable proposals for commander approval.'
          : 'Indeksiranih 12 novih trendov in pripravljeni 2 predlogi za tvojo odobritev.',
      createdAt: new Date(now - 12 * 60_000).toISOString(),
      rxDelta: 24,
      lpDelta: 10,
      source: 'simulation',
    },
    {
      id: 'init-log-2',
      agentId: 'creator',
      title:
        lang === 'en'
          ? 'Workshop production pipeline calibrated'
          : 'Proizvodna linija delavnice kalibrirana',
      details:
        lang === 'en'
          ? 'Holographic drafting desk stabilized at 60 FPS continuous output.'
          : 'Holografska risalna miza stabilizirana za neprekinjeno proizvodnjo RX.',
      createdAt: new Date(now - 42 * 60_000).toISOString(),
      rxDelta: 18,
      source: 'simulation',
    },
  ];
}

const SIM_PROPOSAL_POOL: Record<Lang, Array<{ title: string; details: string; rx: number; lp: number }>> = {
  sl: [
    {
      title: 'Osveži pravila mesečne lige',
      details: 'Scout predlaga samodejni povzetek napredovanja v Silver Workshop ob nedeljah zvečer.',
      rx: 55,
      lp: 30,
    },
    {
      title: 'Nadgradi pnevmatsko povezavo do Closerja',
      details: 'Povečana prepustnost kapsul prinaša stabilnejši dotok ligaških točk skozi teden.',
      rx: 70,
      lp: 45,
    },
    {
      title: 'Sponzorska mini misija: RAXDEV skupnost',
      details: 'Predlog: nova dnevna naloga, ki prinese dodatne RXP za mesečno lestvico.',
      rx: 80,
      lp: 40,
    },
  ],
  en: [
    {
      title: 'Refresh the monthly league rules',
      details: 'Scout recommends an automated Sunday evening promotion recap for Silver Workshop contenders.',
      rx: 55,
      lp: 30,
    },
    {
      title: 'Upgrade Pneumatic Dispatch Routing',
      details: 'Higher capsule throughput boosts steady League Points accumulation across the week.',
      rx: 70,
      lp: 45,
    },
    {
      title: 'Sponsor Mission: RAXDEV Community Sprint',
      details: 'Optional community mission adds revenue to the 40% player prize pool with zero wagers.',
      rx: 80,
      lp: 40,
    },
  ],
};

/** RX in 💎 so skupni za ves RAXDEV, zato ob zagonu velja stanje mostu; mesečni RXP se 1. v mesecu začne znova. */
function loadInitialState(lang: Lang): ReturnType<typeof loadSavedState> {
  const st = loadSavedState(lang);
  const bridge = getRaxdevBridge();
  const adj = bridge.getWalletAdj();
  const month = new Date().toISOString().slice(0, 7);
  const player: PlayerState = { ...st.player, walletAdjRx: adj.rx, walletAdjGems: adj.gems, rxpMonth: month };
  if (bridge.hasStoredWallet() && (!st.founderMigrated || bridge.getState().walletBase)) {
    player.rxCoins = bridge.getState().rxCoins;
    player.gems = bridge.getState().raxDiamonds;
  }
  if (st.player.rxpMonth && st.player.rxpMonth !== month) {
    player.leaguePoints = 0;
    player.leagueTier = getLeagueTierForLp(0);
  }
  return { ...st, player };
}

function loadSavedState(
  lang: Lang
): PersistedState & { offlineAwaySec: number; founderMigrated: boolean } {
  const defaultAgents = createInitialAgents();
  const defaultPlayer = createInitialPlayer();
  const defaultExpansion = createInitialExpansionState();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        player: {
          ...defaultPlayer,
          offlineVaultRx: 25,
          offlineVaultLp: 6,
          ...(import.meta.env.VITE_RX_THEME_TEST && !localStorage.getItem('rxhq_test_fresh') ? { coins: 5519, rxCoins: 230, gems: 30 } : {}),
        },
        agents: defaultAgents,
        expansion: defaultExpansion,
        simApprovals: createInitialSimApprovals(lang),
        localLogs: createInitialLogs(lang),
        offlineAwaySec: 0,
        founderMigrated: false,
      };
    }

    const parsed = JSON.parse(raw) as Partial<PersistedState>;

    // RXHQ Automatic Founder 1.0 Save Migration (only resets legacy inflated v1 saves; v2 saves upgrade seamlessly to v3!)
    const savedEconomyVersion = Number(parsed.player?.economyVersion ?? 1);
    if (savedEconomyVersion < 2) {
      const preservedGems = Math.max(defaultPlayer.gems, Math.floor(Number(parsed.player?.gems ?? 0)));
      const migratedPlayer: PlayerState = {
        ...defaultPlayer,
        coins: FOUNDER_V1_START_MRX,
        rxCoins: FOUNDER_V1_BONUS_RX,
        totalRxMinted: FOUNDER_V1_BONUS_RX,
        gems: preservedGems,
        economyVersion: ECONOMY_VERSION,
        founderV1Migrated: true,
        exchangeHistory: [],
        lastCollectedAt: Date.now(),
      };
      getRaxdevBridge().grantFounderV1Migration(FOUNDER_V1_BONUS_RX);
      try {
        // Varnostna kopija napredka izpred Ekonomije 3.0 (za morebitno povrnitev).
        localStorage.setItem('raxdev_bothq_state_backup_pred_v3', raw);
        localStorage.removeItem('rxhq_production_market_v1');
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            player: migratedPlayer,
            agents: defaultAgents,
            expansion: defaultExpansion,
            simApprovals: createInitialSimApprovals(lang),
            localLogs: createInitialLogs(lang),
          })
        );
      } catch {
        // ignore storage write errors
      }
      return {
        player: migratedPlayer,
        agents: defaultAgents,
        expansion: defaultExpansion,
        simApprovals: createInitialSimApprovals(lang),
        localLogs: createInitialLogs(lang),
        offlineAwaySec: 0,
        founderMigrated: true,
      };
    }

    const agents: Record<AgentId, AgentState> = { ...defaultAgents };
    if (parsed.agents) {
      for (const id of AGENT_ORDER) {
        if (parsed.agents[id]) {
          agents[id] = {
            ...defaultAgents[id],
            ...parsed.agents[id],
            level: Math.max(1, Number(parsed.agents[id].level || 1)),
          };
        }
      }
    }

    const expansion = normalizeExpansionState(parsed.expansion);
    const savedPlayer: PlayerState = {
      ...defaultPlayer,
      ...(parsed.player || {}),
      economyVersion: ECONOMY_VERSION,
      rxCoins: Math.max(0, Number(parsed.player?.rxCoins ?? 0)),
      totalRxMinted: Math.max(0, Number(parsed.player?.totalRxMinted ?? 0)),
      exchangeHistory: Array.isArray(parsed.player?.exchangeHistory)
        ? parsed.player!.exchangeHistory.slice(0, 20)
        : [],
    };

    // Calculate real offline earnings since lastCollectedAt (capped by Manager capacity)
    const now = Date.now();
    const elapsedSec = Math.max(0, (now - (savedPlayer.lastCollectedAt || now)) / 1000);
    let offlineAwaySec = 0;
    if (elapsedSec >= 15) {
      const capSec = getOfflineCapSeconds(agents);
      const effectiveSec = Math.min(elapsedSec, capSec);
      const expMult = getExpansionGlobalMultiplier(expansion);
      const rd = getResearchBonuses(expansion.research.completed);
      const grid = computePowerGridSummary({
        agents,
        westWingLevel: expansion.westWingLevel,
        eastWingLevel: expansion.eastWingLevel,
        skyDeckLevel: expansion.skyDeckLevel,
        skyscraperUnlocked: expansion.skyscraperUnlocked,
        floorsCount:
          (expansion.floors.marketing ? 1 : 0) +
          (expansion.floors.rnd ? 1 : 0) +
          (expansion.floors.serverRoom ? 1 : 0),
        factoryUnlocked: expansion.factoryUnlocked,
        factoryLinesCount: expansion.conveyors + expansion.printers3d + expansion.assemblyLines,
        campusUnlocked: expansion.campusUnlocked,
        solarPlants: expansion.solarPlants,
        coolingTowers: expansion.coolingTowers,
        quantumUnits: expansion.quantumUnits,
        cityPlots: expansion.cityPlots,
        megaprojectStage: expansion.megaprojectStage,
        completedResearch: expansion.research.completed,
      });
      const { rxPerSec, lpPerSec } = getTotalProduction(
        agents,
        false,
        [],
        false,
        expMult.additiveBonus,
        grid.efficiency,
        rd.rxpMultiplier
      );
      savedPlayer.offlineVaultRx = (savedPlayer.offlineVaultRx || 0) + rxPerSec * effectiveSec;
      savedPlayer.offlineVaultLp = (savedPlayer.offlineVaultLp || 0) + lpPerSec * effectiveSec;
      savedPlayer.offlineSecondsAccumulated = Math.min(
        capSec,
        (savedPlayer.offlineSecondsAccumulated || 0) + effectiveSec
      );
      savedPlayer.lastCollectedAt = now;
      if (elapsedSec >= 60 && savedPlayer.offlineVaultRx >= 10) {
        offlineAwaySec = Math.floor(effectiveSec);
      }
    }

    return {
      player: savedPlayer,
      agents,
      expansion,
      simApprovals:
        Array.isArray(parsed.simApprovals) && parsed.simApprovals.length > 0
          ? parsed.simApprovals
          : createInitialSimApprovals(lang),
      localLogs:
        Array.isArray(parsed.localLogs) && parsed.localLogs.length > 0
          ? parsed.localLogs
          : createInitialLogs(lang),
      offlineAwaySec,
      founderMigrated: false,
    };
  } catch {
    return {
      player: defaultPlayer,
      agents: defaultAgents,
      expansion: defaultExpansion,
      simApprovals: createInitialSimApprovals(lang),
      localLogs: createInitialLogs(lang),
      offlineAwaySec: 0,
      founderMigrated: false,
    };
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const t = TRANSLATIONS[lang];

  const initialBundle = useMemo(() => loadInitialState(lang), []);
  const [player, setPlayer] = useState<PlayerState>(initialBundle.player);
  const [agents, setAgents] = useState<Record<AgentId, AgentState>>(initialBundle.agents);
  const [expansion, setExpansion] = useState<ExpansionState>(() =>
    normalizeExpansionState(initialBundle.expansion)
  );
  const [simApprovals, setSimApprovals] = useState<ApprovalItem[]>(initialBundle.simApprovals);
  const [remoteApprovals, setRemoteApprovals] = useState<ApprovalItem[] | null>(null);
  const [localLogs, setLocalLogs] = useState<AgentLogItem[]>(initialBundle.localLogs);
  const [remoteLogs, setRemoteLogs] = useState<AgentLogItem[]>([]);

  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [syncMode, setSyncMode] = useState<SyncAuthorityMode>('simulation');
  const [showStage2Modal, setShowStage2Modal] = useState(false);
  const [showRobotStudio, setShowRobotStudio] = useState(false);
  const [showPocketOs, setShowPocketOs] = useState(false);
  const [showGooglePortal, setShowGooglePortal] = useState(false);
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [showFounderMigration, setShowFounderMigration] = useState<boolean>(
    () => initialBundle.founderMigrated
  );
  const gl3d = useGl3d();
  const [bridgeState, setBridgeState] = useState<RaxdevBridgeState>(() =>
    getRaxdevBridge().getState()
  );
  const [innerCoreMode, setInnerCoreMode] = useState<InnerCoreColorMode>(() =>
    getSavedInnerCoreMode()
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>(null);
  const [focusedExpansionZone, setFocusedExpansionZone] = useState<ExpansionFocusKey | null>(null);
  const [shuttleLaunchSeq, setShuttleLaunchSeq] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => soundEngine.isMusicEnabled());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [goldenCrate, setGoldenCrate] = useState<GoldenCrate | null>(null);
  const [vipDroneOpen, setVipDroneOpen] = useState(false);
  const droneSceneReadyRef = useRef(false);
  const [goldenDroneActive, setGoldenDroneActive] = useState<boolean>(false);
  const [vipContract, setVipContract] = useState<VipFlashContract | null>(null);
  const [cinemaMode, setCinemaMode] = useState<boolean>(false);
  const [skipWelcomeOnNextVisit, setSkipWelcomeOnNextVisit] = useState<boolean>(() => {
    try {
      return localStorage.getItem('rxhq_welcome_skip_v1') === '1';
    } catch {
      return false;
    }
  });
  const [showWelcomePage, setShowWelcomePage] = useState<boolean>(() => {
    try {
      return localStorage.getItem('rxhq_welcome_skip_v1') !== '1';
    } catch {
      return true;
    }
  });
  const [welcomeBackAwaySec, setWelcomeBackAwaySec] = useState<number>(
    () => initialBundle.offlineAwaySec
  );

  // Quietly prefetch the 3D HQ bundle while the user views the welcome screen so entering is instant
  useEffect(() => {
    if (!showWelcomePage) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => {
        void loadRxHqOffice3D();
      }, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => {
      void loadRxHqOffice3D();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [showWelcomePage]);
  const [pulseEvent, setPulseEvent] = useState<CanvasPulseEvent | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pulseCounterRef = useRef(1);
  const simProposalIdxRef = useRef(0);

  const isLiveMode = Boolean(authUser);
  const overdriveSecondsLeft = player.boostExpiresAt
    ? Math.max(0, Math.ceil((player.boostExpiresAt - nowMs) / 1000))
    : 0;
  const isOverdriveActive = overdriveSecondsLeft > 0;
  const isShopBoosterActive = Boolean(
    bridgeState.shopBoosterExpiresAt && bridgeState.shopBoosterExpiresAt > nowMs
  );
  const canClaimStreak = useMemo(
    () => getRaxdevBridge().canClaimDailyStreak(),
    [bridgeState.streakLastClaimedDay, bridgeState.streakCycleDay]
  );

  const readSaveSlots = useCallback((): SaveSlotSummary[] => {
    return [1, 2, 3].map((slotIndex) => {
      try {
        const raw = localStorage.getItem(`raxdev_bothq_slot_${slotIndex}`);
        if (!raw) {
          return { slotIndex, savedAt: null, coins: 0, unlockedCount: 0, hqLevel: 1 };
        }
        const parsed = JSON.parse(raw) as PersistedState & { savedAt?: string };
        const unlockedCount = AGENT_ORDER.filter((id) => parsed.agents?.[id]?.unlocked).length;
        return {
          slotIndex,
          savedAt: parsed.savedAt ?? new Date().toISOString(),
          coins: parsed.player?.coins ?? 0,
          unlockedCount,
          hqLevel: parsed.player?.level ?? 1,
        };
      } catch {
        return { slotIndex, savedAt: null, coins: 0, unlockedCount: 0, hqLevel: 1 };
      }
    });
  }, []);

  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => readSaveSlots());
  const [questState, setQuestState] = useState<DailyQuestProgressState>(() => loadQuestState());
  const [productionState, setProductionState] = useState<ProductionMarketState>(() =>
    loadProductionMarketState(agents, expansion)
  );

  const readyOrdersCount = useMemo(
    () =>
      productionState.orders.filter((order) =>
        canFulfillOrder(order, productionState.inventory)
      ).length,
    [productionState.orders, productionState.inventory]
  );

  const bumpQuestMetric = useCallback(
    (
      key: 'tapsToday' | 'upgradesToday' | 'standupOrApprovalToday' | 'turboOrCrateToday',
      delta = 1
    ) => {
      setQuestState((prev) => {
        const normalized = normalizeQuestState(prev, getLocalDayKey());
        const next: DailyQuestProgressState = {
          ...normalized,
          [key]: normalized[key] + delta,
        };
        saveQuestState(next);
        return next;
      });
    },
    []
  );

  const claimableQuestsCount = useMemo(
    () => countClaimableQuestsAndAchievements(questState, { agents, expansion, player }),
    [questState, agents, expansion, player]
  );

  const expansionMult = useMemo(() => getExpansionGlobalMultiplier(expansion), [expansion]);
  const rdBonuses = useMemo(
    () => getResearchBonuses(expansion.research.completed),
    [expansion.research.completed]
  );
  const powerGrid = useMemo(
    () =>
      computePowerGridSummary({
        agents,
        westWingLevel: expansion.westWingLevel,
        eastWingLevel: expansion.eastWingLevel,
        skyDeckLevel: expansion.skyDeckLevel,
        skyscraperUnlocked: expansion.skyscraperUnlocked,
        floorsCount:
          (expansion.floors.marketing ? 1 : 0) +
          (expansion.floors.rnd ? 1 : 0) +
          (expansion.floors.serverRoom ? 1 : 0),
        factoryUnlocked: expansion.factoryUnlocked,
        factoryLinesCount: expansion.conveyors + expansion.printers3d + expansion.assemblyLines,
        campusUnlocked: expansion.campusUnlocked,
        solarPlants: expansion.solarPlants,
        coolingTowers: expansion.coolingTowers,
        quantumUnits: expansion.quantumUnits,
        cityPlots: expansion.cityPlots,
        megaprojectStage: expansion.megaprojectStage,
        completedResearch: expansion.research.completed,
      }),
    [agents, expansion]
  );

  const activeBuildJobs = getActiveConstructionJobs(expansion);
  const maxBuildCrews = getMaxBuilderCrews(expansion);
  const nextBuildRemainingSec = useMemo(() => {
    if (activeBuildJobs.length === 0) return 0;
    const minEnd = Math.min(...activeBuildJobs.map((j) => j.endsAt));
    return Math.max(0, (minEnd - nowMs) / 1000);
  }, [activeBuildJobs, nowMs]);

  const activeDeliveriesCount = productionState.activeDeliveries.length;
  const activeDroneDeliveriesCount = useMemo(
    () => productionState.activeDeliveries.filter((d) => d.vehicleType === 'cargo_drone').length,
    [productionState.activeDeliveries]
  );

  const warehouseFillRatio = useMemo(() => {
    const used = getTotalInventoryCount(productionState.inventory);
    const cap = Math.max(1, getWarehouseCapacity(productionState.warehouseLevel, expansion));
    return Math.min(1, used / cap);
  }, [productionState.inventory, productionState.warehouseLevel, expansion]);

  const canExpandHighlight = useMemo(() => {
    if (activeBuildJobs.length < maxBuildCrews) {
      for (const plotKey of Object.keys(CITY_PLOT_CONFIGS) as CityPlotKey[]) {
        const curLvl = expansion.cityPlots?.[plotKey] ?? 0;
        if (curLvl < 3 && !activeBuildJobs.some((j) => j.targetKey === plotKey)) {
          const def = CITY_PLOT_CONFIGS[plotKey].levels[curLvl];
          if (player.coins >= def.costMrx && player.rxCoins >= def.costRx) return true;
        }
      }
      const westCost = getSpatialWingUpgradeCost('westWing', expansion.westWingLevel ?? 0);
      const westRx = getSpatialWingUpgradeRxCost('westWing', expansion.westWingLevel ?? 0);
      const eastCost = getSpatialWingUpgradeCost('eastWing', expansion.eastWingLevel ?? 0);
      const eastRx = getSpatialWingUpgradeRxCost('eastWing', expansion.eastWingLevel ?? 0);
      const skyCost = getSpatialWingUpgradeCost('skyDeck', expansion.skyDeckLevel ?? 0);
      const skyRx = getSpatialWingUpgradeRxCost('skyDeck', expansion.skyDeckLevel ?? 0);
      if (
        (westCost !== null && player.coins >= westCost && player.rxCoins >= westRx) ||
        (eastCost !== null && player.coins >= eastCost && player.rxCoins >= eastRx) ||
        (skyCost !== null && player.coins >= skyCost && player.rxCoins >= skyRx)
      ) {
        return true;
      }
    }
    if (!expansion.skyscraperUnlocked) {
      return (
        canUnlockSkyscraper(agents).ready &&
        player.coins >= PHASE_COSTS.skyscraperUnlock &&
        player.rxCoins >= PHASE_COSTS.skyscraperUnlockRx
      );
    }
    if (!expansion.factoryUnlocked) {
      return (
        canUnlockFactory(expansion).ready &&
        player.coins >= PHASE_COSTS.factoryUnlock &&
        player.rxCoins >= PHASE_COSTS.factoryUnlockRx
      );
    }
    if (!expansion.campusUnlocked) {
      return (
        canUnlockCampus(expansion).ready &&
        player.coins >= PHASE_COSTS.campusUnlock &&
        player.rxCoins >= PHASE_COSTS.campusUnlockRx
      );
    }
    return player.coins >= PHASE_COSTS.prestigeMinCoins;
  }, [activeBuildJobs, agents, expansion, maxBuildCrews, player.coins, player.rxCoins]);

  const { rxPerSec, lpPerSec, managerMultiplier } = useMemo(
    () =>
      getTotalProduction(
        agents,
        isOverdriveActive,
        bridgeState.ownedShopItems,
        isShopBoosterActive,
        expansionMult.additiveBonus,
        powerGrid.efficiency,
        rdBonuses.rxpMultiplier
      ),
    [
      agents,
      isOverdriveActive,
      bridgeState.ownedShopItems,
      isShopBoosterActive,
      expansionMult.additiveBonus,
      powerGrid.efficiency,
      rdBonuses.rxpMultiplier,
    ]
  );

  const activeApprovals = useMemo(() => {
    if (isLiveMode && remoteApprovals !== null) return remoteApprovals;
    return simApprovals;
  }, [isLiveMode, remoteApprovals, simApprovals]);

  const pendingApprovalsCount = useMemo(
    () => activeApprovals.filter((a) => a.status === 'pending').length,
    [activeApprovals]
  );

  const combinedLogs = useMemo(() => {
    const merged = [...remoteLogs, ...localLogs];
    merged.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return merged.slice(0, 45);
  }, [remoteLogs, localLogs]);

  const pushToast = useCallback((title: string, detail?: string, tone: ToastMessage['tone'] = 'emerald') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const triggerPulse = useCallback((agentId: AgentId, text: string, color: string) => {
    pulseCounterRef.current += 1;
    setPulseEvent({ id: pulseCounterRef.current, agentId, text, color });
  }, []);

  const appendLocalLog = useCallback((entry: Omit<AgentLogItem, 'id' | 'createdAt' | 'source'>) => {
    setLocalLogs((prev) => [
      {
        ...entry,
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        source: 'simulation',
      },
      ...prev.slice(0, 34),
    ]);
  }, []);

  // Sync <html lang> & localStorage
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Persist state locally periodically
  const latestStateRef = useRef({
    player,
    agents,
    expansion,
    simApprovals,
    localLogs,
    bridgeState,
    lang,
    productionState,
  });
  latestStateRef.current = {
    player,
    agents,
    expansion,
    simApprovals,
    localLogs,
    bridgeState,
    lang,
    productionState,
  };
  const miniBotProgressRef = useRef(0);

  droneSceneReadyRef.current = !showWelcomePage && !showRobotStudio;

  const persistNow = useCallback(() => {
    try {
      const snap = latestStateRef.current;
      const toSave: PersistedState = {
        player: { ...snap.player, lastCollectedAt: Date.now() },
        agents: snap.agents,
        expansion: snap.expansion,
        simApprovals: snap.simApprovals,
        localLogs: snap.localLogs.slice(0, 30),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      saveProductionMarketState(snap.productionState);
    } catch {
      // ignore quota errors
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(persistNow, 4000);
    window.addEventListener('beforeunload', persistNow);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('beforeunload', persistNow);
    };
  }, [persistNow]);

  // Core 250ms Economy Tick + Unified Construction Queue + R&D Completion + Mini-Bots
  useEffect(() => {
    const dt = 0.25;
    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const expSnap = latestStateRef.current.expansion;
      const isSl = latestStateRef.current.lang === 'sl';

      // 1. Auto-complete finished Unified Construction Queue jobs (Plots, Wings, North Zones, Megaproject)
      const finishedJobs = (expSnap.constructionQueue ?? []).filter((j) => currentNow >= j.endsAt);
      const legacyActiveMap = expSnap.activeConstructions;
      const finishedLegacyZones = legacyActiveMap
        ? (['skyscraper', 'factory', 'campus'] as const).filter((z) => {
            const item = legacyActiveMap[z];
            return Boolean(
              item &&
                currentNow >= item.endsAt &&
                !finishedJobs.some((j) => j.targetType === 'zone' && j.targetKey === z)
            );
          })
        : [];

      if (finishedJobs.length > 0 || finishedLegacyZones.length > 0) {
        soundEngine.playCrate();
        setExpansion((prev) => {
          const finishedIds = new Set(finishedJobs.map((j) => j.id));
          const nextQueue = (prev.constructionQueue ?? []).filter((j) => !finishedIds.has(j.id));
          const nextActive = { ...(prev.activeConstructions ?? {}) };
          const nextPlots = { ...prev.cityPlots };
          let nextWest = prev.westWingLevel;
          let nextEast = prev.eastWingLevel;
          let nextSkyDeck = prev.skyDeckLevel;
          let nextSky = prev.skyscraperUnlocked;
          let nextFac = prev.factoryUnlocked;
          let nextCam = prev.campusUnlocked;
          let nextMini = prev.miniRobotsBuilt;
          let nextMega = prev.megaprojectStage;

          for (const job of finishedJobs) {
            if (job.targetType === 'wing') {
              if (job.targetKey === 'westWing') nextWest = Math.max(nextWest, job.targetLevel);
              if (job.targetKey === 'eastWing') nextEast = Math.max(nextEast, job.targetLevel);
              if (job.targetKey === 'skyDeck') nextSkyDeck = Math.max(nextSkyDeck, job.targetLevel);
            } else if (job.targetType === 'plot') {
              const pk = job.targetKey as CityPlotKey;
              nextPlots[pk] = Math.max(nextPlots[pk] ?? 0, job.targetLevel);
            } else if (job.targetType === 'zone') {
              const zk = job.targetKey as ConstructionZoneKey;
              delete nextActive[zk];
              if (zk === 'skyscraper') nextSky = true;
              if (zk === 'factory') {
                nextFac = true;
                nextMini = Math.max(1, nextMini);
              }
              if (zk === 'campus') nextCam = true;
            } else if (job.targetType === 'megaproject') {
              nextMega = Math.max(nextMega, job.targetLevel);
            }
          }

          for (const z of finishedLegacyZones) {
            delete nextActive[z];
            if (z === 'skyscraper') nextSky = true;
            if (z === 'factory') {
              nextFac = true;
              nextMini = Math.max(1, nextMini);
            }
            if (z === 'campus') nextCam = true;
          }

          return {
            ...prev,
            westWingLevel: nextWest,
            eastWingLevel: nextEast,
            skyDeckLevel: nextSkyDeck,
            cityPlots: nextPlots,
            skyscraperUnlocked: nextSky,
            factoryUnlocked: nextFac,
            campusUnlocked: nextCam,
            miniRobotsBuilt: nextMini,
            megaprojectStage: nextMega,
            activeConstructions: nextActive,
            constructionQueue: nextQueue,
          };
        });

        for (const job of finishedJobs) {
          pushToast(
            isSl ? 'Gradnja zaključena!' : 'Construction Complete!',
            isSl ? job.labelSl : job.labelEn,
            'emerald'
          );
          if (job.targetType === 'wing' && job.targetKey === 'eastWing') {
            setShuttleLaunchSeq((s) => s + 1);
          }
        }
        for (const z of finishedLegacyZones) {
          const cfg = CONSTRUCTION_CONFIGS[z];
          pushToast(
            isSl ? 'Gradnja zaključena!' : 'Construction Complete!',
            isSl ? `${cfg.labelSl} je zdaj aktivna!` : `${cfg.labelEn} is now online!`,
            'emerald'
          );
        }
      }

      // 2. Auto-complete finished R&D Research
      const activeRd = expSnap.research?.active;
      if (activeRd && currentNow >= activeRd.endsAt) {
        soundEngine.playUnlock();
        const nodeDef = RESEARCH_NODES.find((n) => n.id === activeRd.nodeId);
        setExpansion((prev) => {
          if (!prev.research.active || prev.research.active.nodeId !== activeRd.nodeId) return prev;
          const completed = prev.research.completed.includes(activeRd.nodeId)
            ? prev.research.completed
            : [...prev.research.completed, activeRd.nodeId];
          return {
            ...prev,
            research: {
              completed,
              active: null,
            },
          };
        });
        if (nodeDef) {
          pushToast(
            isSl ? 'R&D Raziskava zaključena!' : 'R&D Research Complete!',
            isSl ? nodeDef.titleSl : nodeDef.titleEn,
            'amber'
          );
        }
      }

      // 3. Mini-Robot Factory tick
      const miniPerMin = getMiniRobotRatePerMin(expSnap);
      if (expSnap.factoryUnlocked && miniPerMin > 0) {
        miniBotProgressRef.current += (miniPerMin / 60) * dt;
        if (miniBotProgressRef.current >= 1) {
          const builtNow = Math.floor(miniBotProgressRef.current);
          miniBotProgressRef.current -= builtNow;
          setExpansion((prev) => ({
            ...prev,
            miniRobotsBuilt: prev.miniRobotsBuilt + builtNow,
          }));
        }
      }

      // 4. Calibrated RXHQ 2.0 mRX + RXP tick (additive bonuses + MW Power Grid efficiency)
      setPlayer((prev) => {
        const boostOn = prev.boostExpiresAt !== null && prev.boostExpiresAt > currentNow;
        const bState = latestStateRef.current.bridgeState;
        const shopBoostOn = Boolean(
          bState.shopBoosterExpiresAt && bState.shopBoosterExpiresAt > currentNow
        );
        const curExp = latestStateRef.current.expansion;
        const curAgents = latestStateRef.current.agents;
        const expMult = getExpansionGlobalMultiplier(curExp);
        const rd = getResearchBonuses(curExp.research.completed);
        const grid = computePowerGridSummary({
          agents: curAgents,
          westWingLevel: curExp.westWingLevel,
          eastWingLevel: curExp.eastWingLevel,
          skyDeckLevel: curExp.skyDeckLevel,
          skyscraperUnlocked: curExp.skyscraperUnlocked,
          floorsCount:
            (curExp.floors.marketing ? 1 : 0) +
            (curExp.floors.rnd ? 1 : 0) +
            (curExp.floors.serverRoom ? 1 : 0),
          factoryUnlocked: curExp.factoryUnlocked,
          factoryLinesCount: curExp.conveyors + curExp.printers3d + curExp.assemblyLines,
          campusUnlocked: curExp.campusUnlocked,
          solarPlants: curExp.solarPlants,
          coolingTowers: curExp.coolingTowers,
          quantumUnits: curExp.quantumUnits,
          cityPlots: curExp.cityPlots,
          megaprojectStage: curExp.megaprojectStage,
          completedResearch: curExp.research.completed,
        });
        const prod = getTotalProduction(
          curAgents,
          boostOn,
          bState.ownedShopItems,
          shopBoostOn,
          expMult.additiveBonus,
          grid.efficiency,
          rd.rxpMultiplier
        );
        const rxGain = prod.rxPerSec * dt;
        const lpGain = prod.lpPerSec * dt;
        const nextLp = prev.leaguePoints + lpGain;
        const nextTier = getLeagueTierForLp(nextLp);
        const vaultCapRx = prod.rxPerSec * getOfflineCapSeconds(curAgents);
        const nextVaultRx = Math.min(vaultCapRx, prev.offlineVaultRx + rxGain * 0.1);

        return {
          ...prev,
          coins: prev.coins + rxGain,
          leaguePoints: nextLp,
          leagueTier: nextTier,
          offlineVaultRx: nextVaultRx,
          offlineVaultLp: prev.offlineVaultLp + lpGain * 0.08,
          boostExpiresAt: boostOn ? prev.boostExpiresAt : null,
          lastCollectedAt: currentNow,
        };
      });
    }, 250);

    return () => window.clearInterval(timer);
  }, []);

  // RXHQ 2.0: 1s 3-Tier Raw Material Extraction, Raw-Consuming Auto-Crafting, Fleet Delivery Completion & Market Shift
  useEffect(() => {
    const timer = window.setInterval(() => {
      const snap = latestStateRef.current;
      const now = Date.now();
      const boostOn =
        snap.player.boostExpiresAt !== null && snap.player.boostExpiresAt > now;
      const grid = computePowerGridSummary({
        agents: snap.agents,
        westWingLevel: snap.expansion.westWingLevel,
        eastWingLevel: snap.expansion.eastWingLevel,
        skyDeckLevel: snap.expansion.skyDeckLevel,
        skyscraperUnlocked: snap.expansion.skyscraperUnlocked,
        floorsCount:
          (snap.expansion.floors.marketing ? 1 : 0) +
          (snap.expansion.floors.rnd ? 1 : 0) +
          (snap.expansion.floors.serverRoom ? 1 : 0),
        factoryUnlocked: snap.expansion.factoryUnlocked,
        factoryLinesCount:
          snap.expansion.conveyors + snap.expansion.printers3d + snap.expansion.assemblyLines,
        campusUnlocked: snap.expansion.campusUnlocked,
        solarPlants: snap.expansion.solarPlants,
        coolingTowers: snap.expansion.coolingTowers,
        quantumUnits: snap.expansion.quantumUnits,
        cityPlots: snap.expansion.cityPlots,
        megaprojectStage: snap.expansion.megaprojectStage,
        completedResearch: snap.expansion.research.completed,
      });

      const completedDeliveries: ActiveDelivery[] = [];

      setProductionState((prev) => {
        const capacity = getWarehouseCapacity(prev.warehouseLevel, snap.expansion);
        const rawCap = getMaxRawCapacity(prev.warehouseLevel, snap.expansion);
        let used = getTotalInventoryCount(prev.inventory);
        const nextRaw = { ...prev.rawInventory };
        const nextRawProg = { ...prev.rawProgress };
        const nextInv = { ...prev.inventory };
        const nextProg = { ...prev.progress };
        let mintedAny = false;
        let progChanged = false;

        // Tier-1 Raw Material Passive Extraction
        const rawRates = getRawExtractionRatesPerMin(snap.expansion);
        for (const rId of RAW_MATERIAL_ORDER) {
          const curQty = Math.floor(nextRaw[rId] || 0);
          if (curQty >= rawCap) continue;
          const nextRVal = (nextRawProg[rId] || 0) + (rawRates[rId] * grid.efficiency) / 60;
          if (nextRVal >= 1) {
            const added = Math.min(Math.floor(nextRVal), rawCap - curQty);
            nextRaw[rId] = curQty + added;
            nextRawProg[rId] = nextRVal - Math.floor(nextRVal);
            mintedAny = mintedAny || added > 0;
            progChanged = true;
          } else {
            nextRawProg[rId] = nextRVal;
            progChanged = true;
          }
        }

        // Tier-2/3 Product Auto-Crafting (consumes Tier-1 Raw Materials!)
        for (const id of PRODUCT_ORDER) {
          const ratePerMin = getProductRatePerMin(
            id,
            snap.agents,
            snap.expansion,
            boostOn,
            grid.efficiency
          );
          if (ratePerMin <= 0) continue;

          if (used >= capacity || !hasRawMaterialsForProduct(nextRaw, id, 1)) {
            continue;
          }

          const nextVal = nextProg[id] + ratePerMin / 60;
          if (nextVal >= 1) {
            let toMint = Math.min(Math.floor(nextVal), capacity - used);
            let actualMinted = 0;
            let workingRaw = nextRaw;
            while (toMint > 0 && hasRawMaterialsForProduct(workingRaw, id, 1)) {
              workingRaw = consumeRawMaterialsForProduct(workingRaw, id, 1);
              actualMinted += 1;
              toMint -= 1;
            }
            if (actualMinted > 0) {
              for (const rk of RAW_MATERIAL_ORDER) {
                nextRaw[rk] = workingRaw[rk];
              }
              nextInv[id] = (nextInv[id] || 0) + actualMinted;
              used += actualMinted;
              nextProg[id] = nextVal - Math.floor(nextVal);
              mintedAny = true;
              progChanged = true;
            }
          } else {
            nextProg[id] = nextVal;
            progChanged = true;
          }
        }

        // Complete Arrived Fleet Deliveries
        let nextDeliveries = prev.activeDeliveries;
        let nextTotalSales = prev.totalSalesRx;
        let nextUnitsSold = prev.totalUnitsSold;
        let nextOrdersShipped = prev.ordersShipped;
        let deliveriesFinished = false;

        if (prev.activeDeliveries.length > 0) {
          const stillEnRoute: ActiveDelivery[] = [];
          for (const d of prev.activeDeliveries) {
            if (now >= d.endsAt) {
              completedDeliveries.push(d);
              nextTotalSales += d.payoutMrx;
              nextUnitsSold += d.unitCount;
              nextOrdersShipped += 1;
              deliveriesFinished = true;
            } else {
              stillEnRoute.push(d);
            }
          }
          if (deliveriesFinished) {
            nextDeliveries = stillEnRoute;
          }
        }

        let nextMults = prev.marketMultipliers;
        let nextTrend = prev.marketTrend;
        let nextShiftAt = prev.lastMarketShiftAt;
        let marketShifted = false;

        if (now - prev.lastMarketShiftAt >= MARKET_SHIFT_INTERVAL_MS) {
          const rolled = rollMarketMultipliers(prev.marketMultipliers);
          nextMults = rolled.multipliers;
          nextTrend = rolled.trend;
          nextShiftAt = now;
          marketShifted = true;
        }

        if (!progChanged && !mintedAny && !marketShifted && !deliveriesFinished) {
          return prev;
        }

        const updated: ProductionMarketState = {
          ...prev,
          rawInventory: nextRaw,
          rawProgress: nextRawProg,
          inventory: nextInv,
          progress: nextProg,
          activeDeliveries: nextDeliveries,
          totalSalesRx: nextTotalSales,
          totalUnitsSold: nextUnitsSold,
          ordersShipped: nextOrdersShipped,
          marketMultipliers: nextMults,
          marketTrend: nextTrend,
          lastMarketShiftAt: nextShiftAt,
        };

        if (mintedAny || marketShifted || deliveriesFinished) {
          saveProductionMarketState(updated);
        }
        return updated;
      });

      // Award completed fleet delivery payouts outside setProductionState
      if (completedDeliveries.length > 0) {
        soundEngine.playCrate();
        let sumMrx = 0;
        let sumScarceRx = 0;
        let sumRxp = 0;
        let sumGems = 0;
        for (const d of completedDeliveries) {
          sumMrx += d.payoutMrx;
          sumScarceRx += d.payoutScarceRx;
          sumRxp += d.rewardRxp;
          sumGems += d.rewardDiamonds;
        }
        setPlayer((prev) => {
          const xpRes = applyXpGain(prev.xp, prev.level, 14 * completedDeliveries.length);
          const nextLp = prev.leaguePoints + sumRxp;
          return {
            ...prev,
            coins: prev.coins + sumMrx,
            rxCoins: prev.rxCoins + sumScarceRx,
            totalRxMinted: (prev.totalRxMinted ?? 0) + sumScarceRx,
            gems: prev.gems + sumGems + getLevelUpGems(prev.level, xpRes.level),
            xp: xpRes.xp,
            level: xpRes.level,
            leaguePoints: nextLp,
            leagueTier: getLeagueTierForLp(nextLp),
          };
        });
        const isSl = latestStateRef.current.lang === 'sl';
        const lastDel = completedDeliveries[completedDeliveries.length - 1];
        const parts = [`+${formatCompact(sumMrx, 0)} mRX`];
        if (sumScarceRx > 0) parts.push(`+${sumScarceRx} RX`);
        if (sumRxp > 0) parts.push(`+${sumRxp} RXP`);
        if (sumGems > 0) parts.push(`+${sumGems} 💎`);
        pushToast(
          isSl
            ? `Dostava zaključena: ${lastDel.buyerLabel}`
            : `Delivery Completed: ${lastDel.buyerLabel}`,
          parts.join(' · '),
          'emerald'
        );
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // Periodic Golden Voxel Crate Spawner (faster when Oracle is unlocked)
  useEffect(() => {
    const spawnCrate = () => {
      const bState = latestStateRef.current.bridgeState;
      const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion);
      const prod = getTotalProduction(
        latestStateRef.current.agents,
        false,
        bState.ownedShopItems,
        false,
        expMult.additiveBonus
      );
      const oracleLvl = latestStateRef.current.agents.oracle.unlocked
        ? latestStateRef.current.agents.oracle.level
        : 0;
      const spots: Array<[number, number]> = [
        [-0.75, 0.85],
        [0.85, 0.95],
        [0.05, 0.35],
        [-1.15, -0.55],
      ];
      const [isoX, isoY] = spots[Math.floor(Math.random() * spots.length)];
      const rewardRx = Math.max(45, Math.round(prod.rxPerSec * (18 + oracleLvl * 2)));
      const rewardGems = 0;
      const rewardLp = Math.max(15, Math.round(prod.lpPerSec * 20));
      const now = Date.now();

      setGoldenCrate({
        id: `crate-${now}`,
        isoX,
        isoY,
        rewardRx,
        rewardGems,
        rewardLp,
        spawnedAt: now,
        expiresAt: now + 24_000,
      });
    };

    // First bonus crate arrives after 14s so player discovers it naturally
    const initialTimeout = window.setTimeout(spawnCrate, 14_000);
    const interval = window.setInterval(() => {
      setGoldenCrate((current) => {
        if (current && current.expiresAt > Date.now()) return current;
        return null;
      });
      const chance = latestStateRef.current.agents.oracle.unlocked ? 0.65 : 0.32;
      if (Math.random() < chance) {
        spawnCrate();
      }
    }, 28_000);

    return () => {
      window.clearTimeout(initialTimeout);
      window.clearInterval(interval);
    };
  }, []);

  // Expire uncollected golden crate cleanly
  useEffect(() => {
    if (!goldenCrate) return;
    const msLeft = Math.max(0, goldenCrate.expiresAt - Date.now());
    const tid = window.setTimeout(() => setGoldenCrate(null), msLeft);
    return () => window.clearTimeout(tid);
  }, [goldenCrate]);

  // Korak 8A: Periodic 3D Golden Delivery Drone Sky Event (arrives every 5 minutes, flies for 30s!)
  useEffect(() => {
    let expireTid = 0;
    const readNext = () => {
      try {
        return Number(localStorage.getItem(VIP_DRONE_KEY) || 0);
      } catch {
        return 0;
      }
    };
    const writeNext = (at: number) => {
      try {
        localStorage.setItem(VIP_DRONE_KEY, String(Math.round(at)));
      } catch {
        // ignore storage errors
      }
    };
    if (!readNext()) writeNext(minutesFromNow(40, 70));

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !droneSceneReadyRef.current || Date.now() < readNext()) return;
      writeNext(minutesFromNow(8 * 60, 12 * 60));
      setGoldenDroneActive(true);
      soundEngine.playRadar();
      const isSl = latestStateRef.current.lang === 'sl';
      pushToast(
        isSl ? 'VIP dron je tu!' : 'The VIP drone is here!',
        isSl ? 'Klikni ga nad pisarno v 45 sekundah.' : 'Click it above the office within 45 seconds.',
        'amber'
      );
      window.clearTimeout(expireTid);
      expireTid = window.setTimeout(() => setGoldenDroneActive(false), VIP_DRONE_VISIBLE_MS);
    }, 10_000);

    return () => {
      window.clearTimeout(expireTid);
      window.clearInterval(interval);
    };
  }, []);

  // Korak 7: Periodic 3D VIP Flash Contract Spawner on Unlocked Offices (20s window!)
  useEffect(() => {
    let expireTid = 0;
    const spawnVipContract = () => {
      const unlockedIds = AGENT_ORDER.filter((id) => latestStateRef.current.agents[id]?.unlocked);
      if (unlockedIds.length === 0) return;
      const targetId = unlockedIds[Math.floor(Math.random() * unlockedIds.length)];
      const bState = latestStateRef.current.bridgeState;
      const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion);
      const prod = getTotalProduction(
        latestStateRef.current.agents,
        false,
        bState.ownedShopItems,
        false,
        expMult.additiveBonus
      );
      const now = Date.now();
      const contract: VipFlashContract = {
        id: `vip-${now}`,
        agentId: targetId,
        rewardRx: Math.max(90, Math.round(prod.rxPerSec * 22)),
        rewardEnergy: 10,
        rewardLp: Math.max(20, Math.round(prod.lpPerSec * 18)),
        expiresAt: now + 20_000,
      };
      setVipContract(contract);
      window.clearTimeout(expireTid);
      expireTid = window.setTimeout(() => {
        setVipContract((cur) => (cur?.id === contract.id ? null : cur));
      }, 20_000);
    };

    const firstTid = window.setTimeout(spawnVipContract, 26_000);
    const interval = window.setInterval(() => {
      if (Math.random() < 0.7) {
        spawnVipContract();
      }
    }, 38_000);

    return () => {
      window.clearTimeout(firstTid);
      window.clearTimeout(expireTid);
      window.clearInterval(interval);
    };
  }, []);

  // Supabase Auth & Live Data Sync (Auto-upgrades to Stage 2 RPC Anti-Cheat when SQL is installed)
  const syncLiveSupabaseData = useCallback(
    async (user: AuthUserProfile) => {
      setIsRefreshing(true);
      try {
        // RX, 💎 in nivo vodi strežniška denarnica (raxdevBridge); tukaj beremo samo predloge in dnevnik.
        const [approvalsData, logsData] = await Promise.all([
          fetchRemoteApprovals(user.id),
          fetchRemoteLogs(user.id),
        ]);
        setSyncMode('basic_live');

        if (approvalsData) {
          setRemoteApprovals(approvalsData);
        }
        if (logsData) {
          setRemoteLogs(logsData);
        }
      } catch {
        pushToast(t.toasts.syncError, undefined, 'neutral');
      } finally {
        setIsRefreshing(false);
      }
    },
    [pushToast, t.toasts.syncError]
  );

  const lastSyncedUserRef = useRef<string | null>(null);
  useEffect(() => {
    const sb = getSupabaseClient();
    let active = true;

    void sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = extractAuthUser(data.session);
      setAuthUser(user);
      if (user) {
        if (lastSyncedUserRef.current === user.id) return;
        lastSyncedUserRef.current = user.id;
        void syncLiveSupabaseData(user);
      } else {
        setSyncMode('simulation');
      }
    });

    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = extractAuthUser(session);
      setAuthUser((prev) => (prev && user && prev.id === user.id ? prev : user));
      if (user) {
        if (lastSyncedUserRef.current === user.id) return;
        lastSyncedUserRef.current = user.id;
        void syncLiveSupabaseData(user);
      } else {
        lastSyncedUserRef.current = null;
        setSyncMode('simulation');
        setRemoteApprovals(null);
        setRemoteLogs([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [syncLiveSupabaseData]);

  // Nivo in XP potujeta v oblak skupaj z denarnico; RX in 💎 pošilja most kot spremembe.
  const pushWalletToSupabase = useCallback((next: { xp: number; level: number }) => {
    getRaxdevBridge().setProgress(next.xp, next.level);
  }, []);

  // Handlers
  const handleToggleLang = () => {
    soundEngine.playTap();
    setLang((prev) => (prev === 'sl' ? 'en' : 'sl'));
  };

  useEffect(() => {
    soundEngine.bindAutoStart();
    const bridge = getRaxdevBridge();
    bridge.registerAppVisit('bothq');
    void bridge.initAuth();
    watchWelcomeGem(
      () =>
        pushToast(
          lang === 'sl' ? '+1 💎 za prvo prijavo' : '+1 💎 for your first sign-in',
          lang === 'sl' ? 'Tvoj napredek je na varnem.' : 'Your progress is safe.',
          'emerald'
        ),
      () => setPlayer((prev) => ({ ...prev, gems: prev.gems + 1 }))
    );

    const applyPendingExternal = () => {
      const pending = bridge.consumeExternalRewards();
      if (pending.mRx > 0 || pending.rx > 0 || pending.diamonds > 0) {
        setPlayer((prev) => ({
          ...prev,
          coins: prev.coins + pending.mRx,
        }));
        const parts: string[] = [];
        if (pending.mRx > 0) parts.push(`+${pending.mRx} mRX`);
        if (pending.rx > 0) parts.push(`+${pending.rx} RX`);
        if (pending.diamonds > 0) parts.push(`+${pending.diamonds} 💎`);
        pushToast(
          lang === 'sl' ? 'Pocket OS prenos' : 'Pocket OS Sync',
          parts.join(' · '),
          'emerald'
        );
      }
    };

    applyPendingExternal();
    return bridge.subscribe((st) => {
      // Popravki RX/💎 iz strežnika ali drugega zavihka; cloud nivo prevzamemo samo, če je višji.
      const adj = bridge.getWalletAdj();
      const cloud = bridge.getCloudProgress();
      setPlayer((prev) => {
        const dRx = adj.rx - (prev.walletAdjRx ?? 0);
        const dGems = adj.gems - (prev.walletAdjGems ?? 0);
        const higher = cloud && (cloud.level > prev.level || (cloud.level === prev.level && cloud.xp > prev.xp));
        if (dRx === 0 && dGems === 0 && !higher) return prev;
        return {
          ...prev,
          rxCoins: Math.max(0, Number((prev.rxCoins + dRx).toFixed(2))),
          gems: Math.max(0, prev.gems + dGems),
          walletAdjRx: adj.rx,
          walletAdjGems: adj.gems,
          ...(higher ? { xp: cloud.xp, level: cloud.level } : {}),
        };
      });
      setBridgeState({ ...st });
      setInnerCoreMode((prev) => (prev === st.innerCoreMode ? prev : st.innerCoreMode));
      if (st.pendingExternalMrx > 0 || st.pendingExternalRx > 0 || st.pendingExternalDiamonds > 0) {
        applyPendingExternal();
      }
    });
  }, [lang, pushToast]);

  useEffect(() => {
    const bridge = getRaxdevBridge();
    const st = bridge.getState();
    // Avoid overwriting unconsumed external rewards until they are imported
    if (st.pendingExternalMrx > 0 || st.pendingExternalRx > 0 || st.pendingExternalDiamonds > 0) {
      return;
    }
    // RXHQ 2.0: Sync BOTH working mRX (mRxCoins) and scarce RXcoin (rxCoins) cleanly separated!
    bridge.updateWallet({
      mRxCoins: player.coins,
      rxCoins: player.rxCoins,
      raxDiamonds: player.gems,
      seasonalRxp: player.leaguePoints,
      adjRx: player.walletAdjRx ?? 0,
      adjGems: player.walletAdjGems ?? 0,
    });
  }, [player.coins, player.rxCoins, player.gems, player.leaguePoints, player.walletAdjRx, player.walletAdjGems]);

  useEffect(() => {
    const onLimit = () => {
      const isSl = latestStateRef.current.lang === 'sl';
      pushToast(
        isSl ? 'Dnevna meja dosežena' : 'Daily limit reached',
        isSl ? 'Presežek RX ali 💎 se danes ne šteje. Jutri se meja ponastavi.' : 'Extra RX or 💎 does not count today. The limit resets tomorrow.',
        'neutral'
      );
    };
    window.addEventListener('raxdev:wallet-limit', onLimit);
    return () => window.removeEventListener('raxdev:wallet-limit', onLimit);
  }, [pushToast]);

  useEffect(() => {
    const unlockedCount = AGENT_ORDER.filter((id) => agents[id].unlocked).length;
    soundEngine.setActiveWorkerCount(unlockedCount);
  }, [agents]);

  useEffect(() => {
    return soundEngine.subscribe(() => {
      setMuted(soundEngine.isMuted());
      setMusicEnabled(soundEngine.isMusicEnabled());
    });
  }, []);

  const handleChangeInnerCoreMode = useCallback((mode: InnerCoreColorMode) => {
    setInnerCoreMode(mode);
    saveInnerCoreMode(mode);
    getRaxdevBridge().setInnerCoreMode(mode);
  }, []);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  const handleToggleMusic = () => {
    const nextMusic = soundEngine.toggleMusic();
    setMusicEnabled(nextMusic);
    setMuted(soundEngine.isMuted());
  };

  const handleSignIn = async () => {
    soundEngine.playTap();
    const res = await signInWithGoogleOAuth();
    if (res.error) {
      pushToast(t.toasts.authFallback, res.error, 'neutral');
    }
  };

  // Gost, ki je pravkar zaslužil 💎: ponudimo prijavo, da ga ne izgubi (pogostost ureja rx-offer.js).
  const guestGemsRef = useRef<number | null>(null);
  useEffect(() => {
    if (authUser) {
      guestGemsRef.current = null;
      return;
    }
    const before = guestGemsRef.current;
    guestGemsRef.current = player.gems;
    if (before === null || player.gems <= before) return;
    const tid = window.setTimeout(() => offerSignIn(lang, () => void handleSignIn()), 2500);
    return () => window.clearTimeout(tid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.gems, authUser]);

  const handleSignOut = async () => {
    soundEngine.playTap();
    await signOutSupabase();
    setAuthUser(null);
    setRemoteApprovals(null);
    setRemoteLogs([]);
  };

  const handleTapAgent = useCallback(
    (id: AgentId) => {
      soundEngine.playTap();
      const gain = isOverdriveActive ? 2 : 1;
      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 1);
        if (xpRes.leveledUp) {
          pushToast(
            `${t.toasts.levelUp} · HQ ${xpRes.level}`,
            xpRes.level % 10 === 0 ? '+1 💎' : undefined,
            'amber'
          );
        }
        return {
          ...prev,
          coins: prev.coins + gain,
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
          totalTaps: prev.totalTaps + 1,
        };
      });
      setAgents((prev) => ({
        ...prev,
        [id]: { ...prev[id], tasksCompleted: prev[id].tasksCompleted + 1 },
      }));
      bumpQuestMetric('tapsToday', 1);
    },
    [bumpQuestMetric, isOverdriveActive, pushToast, t.toasts.levelUp]
  );

  const handleUpgradeAgent = useCallback(
    async (id: AgentId) => {
      const current = agents[id];
      if (!current.unlocked) return;
      const cost = getUpgradeCost(id, current.level);
      if (player.coins < cost) return;

      let nextLevel = current.level + 1;
      let hitOverclock = nextLevel % 10 === 0;

      if (syncMode === 'rpc_verified') {
        const res = await rpcUpgradeAgent(id);
        if (!res.ok) {
          if (res.missingRpc) {
            setSyncMode('basic_live');
          } else {
            pushToast(t.toasts.syncError, res.error, 'neutral');
            return;
          }
        } else if (res.data) {
          nextLevel = res.data.level ?? nextLevel;
          hitOverclock = Boolean(res.data.overclockHit);
          soundEngine.playUpgrade();
          setAgents((prev) => ({ ...prev, [id]: { ...prev[id], level: nextLevel } }));
          setPlayer((prev) => ({
            ...prev,
            coins: res.data!.coins,
            gems: res.data!.gems,
            xp: res.data!.xp,
          }));
          triggerPulse(
            id,
            hitOverclock ? `OVERCLOCK L${nextLevel}!` : `LVL ${nextLevel}`,
            hitOverclock ? '#FDE047' : AGENT_CONFIGS[id].accent
          );
          pushToast(
            hitOverclock ? t.toasts.overclockHit : t.toasts.upgraded,
            `${t.agents[id].name} · Lvl ${nextLevel}`,
            hitOverclock ? 'amber' : 'emerald'
          );
          bumpQuestMetric('upgradesToday', 1);
          persistNow();
          return;
        }
      }

      soundEngine.playUpgrade();

      setAgents((prev) => ({
        ...prev,
        [id]: { ...prev[id], level: nextLevel },
      }));

      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 12);
        const updated = {
          ...prev,
          coins: Math.max(0, prev.coins - cost),
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      const isEvoMilestone =
        nextLevel === 10 || nextLevel === 25 || nextLevel === 50 || nextLevel === 100;
      const evoMilestone = getEvolutionMilestone(nextLevel);

      triggerPulse(
        id,
        isEvoMilestone
          ? `${getEvolutionBadge(evoMilestone, lang)}! ×${evoMilestone.multiplier}`
          : hitOverclock
            ? `OVERCLOCK L${nextLevel}!`
            : `LVL ${nextLevel}`,
        isEvoMilestone || hitOverclock ? '#FDE047' : AGENT_CONFIGS[id].accent
      );

      pushToast(
        isEvoMilestone
          ? lang === 'sl'
            ? `Evolucija: ${evoMilestone.titleSl}!`
            : `Evolution: ${evoMilestone.titleEn}!`
          : hitOverclock
            ? t.toasts.overclockHit
            : t.toasts.upgraded,
        `${t.agents[id].name} · Lvl ${nextLevel}${isEvoMilestone ? ` (×${evoMilestone.multiplier})` : ''}`,
        isEvoMilestone || hitOverclock ? 'amber' : 'emerald'
      );

      appendLocalLog({
        agentId: id,
        title: `${t.agents[id].name} → Lvl ${nextLevel}`,
        details: hitOverclock
          ? t.toasts.overclockHit
          : `${t.inspector.upgrade} (-${formatCompact(cost, 1)} RX)`,
      });

      bumpQuestMetric('upgradesToday', 1);
      persistNow();
    },
    [
      agents,
      appendLocalLog,
      persistNow,
      player.coins,
      pushToast,
      pushWalletToSupabase,
      syncMode,
      t,
      triggerPulse,
    ]
  );

  const handleUnlockAgent = useCallback(
    async (id: AgentId) => {
      const cfg = AGENT_CONFIGS[id];
      const current = agents[id];
      if (current.unlocked) return;

      const req = getUnlockRequirementStatus(id, agents, bridgeState, lang);
      if (!req.met) {
        pushToast(
          lang === 'sl' ? 'Pogoj še ni izpolnjen' : 'Condition not met yet',
          `${req.label} (${req.progress})`,
          'amber'
        );
        if (req.actionHint === 'open_pocket') {
          setShowPocketOs(true);
        }
        return;
      }

      if (player.coins < cfg.unlockCost) return;

      if (syncMode === 'rpc_verified') {
        const res = await rpcUnlockAgent(id);
        if (!res.ok) {
          if (res.missingRpc) {
            setSyncMode('basic_live');
          } else {
            pushToast(t.toasts.syncError, res.error, 'neutral');
            return;
          }
        } else if (res.data) {
          soundEngine.playUnlock();
          setAgents((prev) => ({
            ...prev,
            [id]: { ...prev[id], unlocked: true, level: 1, status: 'working' },
          }));
          setPlayer((prev) => ({
            ...prev,
            coins: res.data!.coins,
            gems: res.data!.gems,
            xp: res.data!.xp,
          }));
          triggerPulse(id, `${t.agents[id].name} ONLINE`, '#4ADE80');
          pushToast(t.toasts.unlocked, t.agents[id].name, 'emerald');
          persistNow();
          return;
        }
      }

      soundEngine.playUnlock();

      setAgents((prev) => ({
        ...prev,
        [id]: { ...prev[id], unlocked: true, level: 1, status: 'working' },
      }));

      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 40);
        const updated = {
          ...prev,
          coins: Math.max(0, prev.coins - cfg.unlockCost),
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(id, `${t.agents[id].name} ONLINE`, '#4ADE80');
      pushToast(t.toasts.unlocked, t.agents[id].name, 'emerald');
      appendLocalLog({
        agentId: id,
        title: `${t.agents[id].name} ${t.toasts.unlocked.toLowerCase()}`,
        details: t.agents[id].ability,
        gemsDelta: 2,
      });

      persistNow();
    },
    [
      agents,
      appendLocalLog,
      bridgeState,
      lang,
      persistNow,
      player.coins,
      pushToast,
      pushWalletToSupabase,
      syncMode,
      t,
      triggerPulse,
    ]
  );

  const handleTriggerOverdrive = useCallback(() => {
    if (isOverdriveActive) {
      pushToast(
        t.overdrive.active,
        lang === 'sl'
          ? `2× Turbo že teče (preostane ${Math.ceil(overdriveSecondsLeft / 60)} min)`
          : `2× Turbo already active (${Math.ceil(overdriveSecondsLeft / 60)}m left)`,
        'amber'
      );
      return;
    }

    const bridge = getRaxdevBridge();
    const spent = bridge.spendEnergy(TURBO_ENERGY_COST);
    if (!spent) {
      pushToast(
        lang === 'sl' ? `Potrebuješ ${TURBO_ENERGY_COST} ⚡ Energije` : `Need ${TURBO_ENERGY_COST} ⚡ Energy`,
        lang === 'sl'
          ? 'Obišči drugo RAXDEV aplikacijo preko Pocket OS za +35 ⚡!'
          : 'Visit another RAXDEV app via Pocket OS for +35 ⚡!',
        'amber'
      );
      setShowPocketOs(true);
      return;
    }

    const durationSec = getOverdriveDurationSeconds(agents);
    soundEngine.playOverdrive();
    const expiresAt = Date.now() + durationSec * 1000;
    setPlayer((prev) => ({
      ...prev,
      boostExpiresAt: expiresAt,
    }));
    triggerPulse(agents.sparky.unlocked ? 'sparky' : 'scout', '2× TURBO!', '#FDE047');
    pushToast(
      t.toasts.overdriveStarted,
      `2× RX & RXP · ${Math.round(durationSec / 3600)}h (-${TURBO_ENERGY_COST} ⚡)`,
      'amber'
    );
    bumpQuestMetric('turboOrCrateToday', 1);
  }, [
    agents,
    bumpQuestMetric,
    isOverdriveActive,
    lang,
    overdriveSecondsLeft,
    pushToast,
    t.overdrive.active,
    t.toasts.overdriveStarted,
    triggerPulse,
  ]);

  const handleClaimVault = useCallback(
    async (withOverdrive: boolean) => {
      if (player.offlineVaultRx < 1) return;

      if (syncMode === 'rpc_verified') {
        const res = await rpcCollectOfflineEarnings(withOverdrive);
        if (res.ok && res.data) {
          if (withOverdrive) soundEngine.playOverdrive();
          else soundEngine.playCoin();

          const srv = res.data;
          setPlayer((prev) => ({
            ...prev,
            coins: srv.coins,
            gems: srv.gems,
            xp: srv.xp,
            level: srv.level,
            leaguePoints: srv.leaguePoints,
            leagueTier: srv.leagueTier,
            boostExpiresAt: srv.boostExpiresAt ?? prev.boostExpiresAt,
            offlineVaultRx: 0,
            offlineVaultLp: 0,
            offlineSecondsAccumulated: 0,
          }));
          triggerPulse(
            agents.manager.unlocked ? 'manager' : 'creator',
            `+${formatCompact(srv.rxEarned, 1)} mRX`,
            '#4ADE80'
          );
          pushToast(
            t.toasts.vaultClaimed,
            `+${formatCompact(srv.rxEarned, 1)} mRX · +${formatCompact(srv.lpEarned, 0)} LP`,
            withOverdrive ? 'amber' : 'emerald'
          );
          persistNow();
          return;
        }
        if (res.missingRpc) {
          setSyncMode('basic_live');
        }
      }

      const mult = withOverdrive ? 2 : 1;
      const rxGain = Math.floor(player.offlineVaultRx * mult);
      const lpGain = Math.floor(player.offlineVaultLp * mult);
      const durationSec = getOverdriveDurationSeconds(agents);

      if (withOverdrive) {
        soundEngine.playOverdrive();
      } else {
        soundEngine.playCoin();
      }

      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 15);
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + rxGain,
          leaguePoints: prev.leaguePoints + lpGain,
          leagueTier: getLeagueTierForLp(prev.leaguePoints + lpGain),
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
          offlineVaultRx: 0,
          offlineVaultLp: 0,
          offlineSecondsAccumulated: 0,
          boostExpiresAt: withOverdrive ? Date.now() + durationSec * 1000 : prev.boostExpiresAt,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(agents.manager.unlocked ? 'manager' : 'creator', `+${formatCompact(rxGain, 1)} mRX`, '#4ADE80');
      pushToast(
        t.toasts.vaultClaimed,
        `+${formatCompact(rxGain, 1)} RX${lpGain > 0 ? ` · +${formatCompact(lpGain, 0)} LP` : ''}`,
        withOverdrive ? 'amber' : 'emerald'
      );
      appendLocalLog({
        agentId: agents.manager.unlocked ? 'manager' : 'creator',
        title: t.toasts.vaultClaimed,
        details: withOverdrive ? '2x Coffee Overdrive Vault Claim' : '100% Vault Claim',
        rxDelta: rxGain,
        lpDelta: lpGain,
      });
      persistNow();
    },
    [
      agents,
      appendLocalLog,
      persistNow,
      player.offlineVaultLp,
      player.offlineVaultRx,
      pushToast,
      pushWalletToSupabase,
      syncMode,
      t.toasts.vaultClaimed,
      triggerPulse,
    ]
  );

  const handleApproveItem = useCallback(
    async (id: string) => {
      const target = activeApprovals.find((a) => a.id === id && a.status === 'pending');
      if (!target) return;

      soundEngine.playCoin();

      if (target.source === 'supabase') {
        if (syncMode === 'rpc_verified') {
          const res = await rpcResolveApproval(id, 'approved');
          if (res.ok && res.data) {
            setRemoteApprovals((prev) =>
              prev ? prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)) : prev
            );
            setPlayer((prev) => ({
              ...prev,
              coins: res.data!.coins,
              gems: res.data!.gems,
              xp: res.data!.xp,
              leaguePoints: prev.leaguePoints + target.rewardLp,
              leagueTier: getLeagueTierForLp(prev.leaguePoints + target.rewardLp),
            }));
            triggerPulse(target.agentId, `+${target.rewardRx} mRX`, '#4ADE80');
            pushToast(
              t.toasts.approvedTitle,
              `+${target.rewardRx} mRX · +${target.rewardLp} LP`,
              'emerald'
            );
            persistNow();
            return;
          }
          if (res.missingRpc) {
            setSyncMode('basic_live');
          }
        }

        setRemoteApprovals((prev) =>
          prev ? prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)) : prev
        );
        void updateRemoteApprovalStatus(id, 'approved');
      } else {
        setSimApprovals((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a))
        );
      }

      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 25);
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + target.rewardRx,
          leaguePoints: prev.leaguePoints + target.rewardLp,
          leagueTier: getLeagueTierForLp(prev.leaguePoints + target.rewardLp),
          gems: prev.gems + target.rewardGems + getLevelUpGems(prev.level, xpRes.level),
          xp: xpRes.xp,
          level: xpRes.level,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(target.agentId, `+${target.rewardRx} mRX`, '#4ADE80');
      pushToast(
        t.toasts.approvedTitle,
        `+${target.rewardRx} mRX · +${target.rewardLp} LP`,
        'emerald'
      );
      appendLocalLog({
        agentId: target.agentId,
        title: `${t.approvals.approved}: ${target.title}`,
        details: target.details,
        rxDelta: target.rewardRx,
        lpDelta: target.rewardLp,
        gemsDelta: target.rewardGems,
      });
      bumpQuestMetric('standupOrApprovalToday', 1);
      persistNow();
    },
    [
      activeApprovals,
      appendLocalLog,
      bumpQuestMetric,
      persistNow,
      pushToast,
      pushWalletToSupabase,
      syncMode,
      t.approvals.approved,
      t.toasts.approvedTitle,
      triggerPulse,
    ]
  );

  const handleRejectItem = useCallback(
    async (id: string) => {
      const target = activeApprovals.find((a) => a.id === id && a.status === 'pending');
      if (!target) return;

      soundEngine.playReject();

      if (target.source === 'supabase') {
        if (syncMode === 'rpc_verified') {
          const res = await rpcResolveApproval(id, 'rejected');
          if (res.missingRpc) setSyncMode('basic_live');
        } else {
          void updateRemoteApprovalStatus(id, 'rejected');
        }
        setRemoteApprovals((prev) =>
          prev ? prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a)) : prev
        );
      } else {
        setSimApprovals((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a))
        );
      }

      pushToast(t.toasts.rejectedTitle, target.title, 'neutral');
      persistNow();
    },
    [activeApprovals, persistNow, pushToast, syncMode, t.toasts.rejectedTitle]
  );

  const handleGenerateSimProposal = useCallback(() => {
    soundEngine.playRadar();
    const pool = SIM_PROPOSAL_POOL[lang];
    const template = pool[simProposalIdxRef.current % pool.length];
    simProposalIdxRef.current += 1;

    const newItem: ApprovalItem = {
      id: `sim-${Date.now()}`,
      agentId: 'scout',
      title: template.title,
      details: template.details,
      rewardRx: template.rx,
      rewardLp: template.lp,
      rewardGems: 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
      source: 'simulation',
    };
    setSimApprovals((prev) => [newItem, ...prev]);
    triggerPulse('scout', 'NEW SIGNAL', '#2EC4B6');
  }, [lang, triggerPulse]);

  const handleRefreshApprovals = useCallback(() => {
    soundEngine.playRadar();
    if (authUser) {
      void syncLiveSupabaseData(authUser);
    } else {
      handleGenerateSimProposal();
    }
  }, [authUser, handleGenerateSimProposal, syncLiveSupabaseData]);

  const handleCollectCrate = useCallback(
    (crateId: string) => {
      if (!goldenCrate || goldenCrate.id !== crateId) return;
      soundEngine.playCrate();
      const { rewardRx, rewardGems, rewardLp } = goldenCrate;
      setGoldenCrate(null);

      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 30);
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + rewardRx,
          gems: prev.gems + rewardGems + getLevelUpGems(prev.level, xpRes.level),
          leaguePoints: prev.leaguePoints + rewardLp,
          leagueTier: getLeagueTierForLp(prev.leaguePoints + rewardLp),
          xp: xpRes.xp,
          level: xpRes.level,
          cratesCollected: prev.cratesCollected + 1,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      pushToast(
        t.toasts.crateClaimed,
        `+${formatCompact(rewardRx, 1)} mRX · +${rewardLp} RXP`,
        'amber'
      );
      appendLocalLog({
        agentId: agents.oracle.unlocked ? 'oracle' : 'scout',
        title: t.toasts.crateClaimed,
        details: `Golden Voxel Crate`,
        rxDelta: rewardRx,
        lpDelta: rewardLp,
        gemsDelta: rewardGems,
      });
      bumpQuestMetric('turboOrCrateToday', 1);
      persistNow();
    },
    [
      agents.oracle.unlocked,
      appendLocalLog,
      bumpQuestMetric,
      goldenCrate,
      persistNow,
      pushToast,
      pushWalletToSupabase,
      t.toasts.crateClaimed,
    ]
  );

  const handleClaimGoldenDrone = useCallback(() => {
    if (!goldenDroneActive) return;
    setGoldenDroneActive(false);
    setVipDroneOpen(true);
  }, [goldenDroneActive]);

  const getVipDroneMrx = () => {
    const snap = latestStateRef.current;
    const expMult = getExpansionGlobalMultiplier(snap.expansion);
    const prod = getTotalProduction(snap.agents, false, snap.bridgeState.ownedShopItems, false, expMult.additiveBonus);
    return Math.max(450, Math.round(prod.rxPerSec * 75));
  };

  const handleVipDroneReward = useCallback((adWatched: boolean) => {
    setVipDroneOpen(false);
    soundEngine.playCrate();

    const bState = latestStateRef.current.bridgeState;
    const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion);
    const prod = getTotalProduction(
      latestStateRef.current.agents,
      false,
      bState.ownedShopItems,
      false,
      expMult.additiveBonus
    );
    const rewardRx = Math.max(450, Math.round(prod.rxPerSec * 75));
    const rewardGems = adWatched ? 1 : 0;
    const rewardEnergy = VIP_DRONE_ENERGY;
    const gemPart = rewardGems > 0 ? ` · +${rewardGems} 💎` : '';
    const rewardLp = Math.max(60, Math.round(prod.lpPerSec * 60));

    const bridge = getRaxdevBridge();
    bridge.updateWallet({
      energy: Math.min(bState.maxEnergy, bState.energy + rewardEnergy),
    });

    setPlayer((prev) => {
      const xpRes = applyXpGain(prev.xp, prev.level, 55);
      const updated: PlayerState = {
        ...prev,
        coins: prev.coins + rewardRx,
        gems: prev.gems + rewardGems + getLevelUpGems(prev.level, xpRes.level),
        leaguePoints: prev.leaguePoints + rewardLp,
        leagueTier: getLeagueTierForLp(prev.leaguePoints + rewardLp),
        xp: xpRes.xp,
        level: xpRes.level,
        cratesCollected: prev.cratesCollected + 1,
      };
      pushWalletToSupabase(updated);
      return updated;
    });

    triggerPulse('scout', `+${formatCompact(rewardRx, 1)} mRX${gemPart}`, '#FBBF24');
    pushToast(
      lang === 'sl' ? 'VIP dron razložen!' : 'VIP drone unloaded!',
      `+${formatCompact(rewardRx, 1)} mRX${gemPart} · +${rewardEnergy} ⚡`,
      'amber'
    );
    appendLocalLog({
      agentId: 'scout',
      title: lang === 'sl' ? 'VIP dron' : 'Golden Delivery Drone',
      details: lang === 'sl' ? 'Bonus paket na 3D Kampusu' : 'Bonus 3D Campus sky drop',
      rxDelta: rewardRx,
      lpDelta: rewardLp,
      gemsDelta: rewardGems,
    });
    bumpQuestMetric('turboOrCrateToday', 1);
    persistNow();
  }, [
    appendLocalLog,
    bumpQuestMetric,
    lang,
    persistNow,
    pushToast,
    pushWalletToSupabase,
    triggerPulse,
  ]);

  const handleCompleteVipContract = useCallback(
    (contractId: string) => {
      if (!vipContract || vipContract.id !== contractId) return;
      const { agentId, rewardRx, rewardEnergy, rewardLp } = vipContract;
      setVipContract(null);
      soundEngine.playCrate();

      const bState = latestStateRef.current.bridgeState;
      getRaxdevBridge().updateWallet({
        energy: Math.min(bState.maxEnergy, bState.energy + rewardEnergy),
      });

      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 35);
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + rewardRx,
          gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
          leaguePoints: prev.leaguePoints + rewardLp,
          leagueTier: getLeagueTierForLp(prev.leaguePoints + rewardLp),
          xp: xpRes.xp,
          level: xpRes.level,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(agentId, `⚡ VIP +${formatCompact(rewardRx, 1)} mRX`, '#A78BFA');
      pushToast(
        lang === 'sl' ? 'VIP naročilo zaključeno!' : 'VIP Contract Completed!',
        `+${formatCompact(rewardRx, 1)} mRX · +${rewardEnergy} ⚡ · +${rewardLp} RXP`,
        'emerald'
      );
      appendLocalLog({
        agentId,
        title: lang === 'sl' ? 'VIP naročilo v pisarni' : 'Office VIP Flash Contract',
        details: lang === 'sl' ? 'Hitra izvedba 3D naročila' : 'Fast 3D contract fulfillment',
        rxDelta: rewardRx,
        lpDelta: rewardLp,
      });
      bumpQuestMetric('standupOrApprovalToday', 1);
      persistNow();
    },
    [
      appendLocalLog,
      bumpQuestMetric,
      lang,
      persistNow,
      pushToast,
      pushWalletToSupabase,
      triggerPulse,
      vipContract,
    ]
  );

  const handleClaimDailyStreak = useCallback(() => {
    const bridge = getRaxdevBridge();
    const res = bridge.claimDailyStreakReward();
    if (!res.ok || !res.reward) return;
    soundEngine.playCrate();
    const r = res.reward;
    setPlayer((prev) => {
      const updated = {
        ...prev,
        coins: prev.coins + r.mRx,
        rxCoins: Number((prev.rxCoins + r.rx).toFixed(2)),
        totalRxMinted: (prev.totalRxMinted ?? 0) + r.rx,
        gems: prev.gems + r.diamonds,
      };
      pushWalletToSupabase(updated);
      return updated;
    });
    pushToast(
      lang === 'sl' ? `7-dnevni niz · Dan ${r.day}!` : `7-Day Streak · Day ${r.day}!`,
      lang === 'sl' ? r.labelSl : r.labelEn,
      r.day === 7 ? 'amber' : 'emerald'
    );
    persistNow();
  }, [lang, persistNow, pushToast, pushWalletToSupabase]);

  const shopBusyRef = useRef(false);
  useEffect(() => { if (authUser) watchOwned((ids) => { getRaxdevBridge().acceptOwnedItems(ids); }); }, [authUser]);

  const handleBuyOrEquipShopItem = useCallback(
    async (item: ShopItem) => {
      const bridge = getRaxdevBridge();
      const alreadyOwned =
        !item.consumable && (item.price === 0 || bridgeState.ownedShopItems.includes(item.id));
      if (alreadyOwned) {
        soundEngine.playTap();
        bridge.equipShopItem(item.id);
        if (item.skinId) {
          const skinStyle = RXDEV1_SKIN_STYLES[item.skinId] ?? RXDEV1_SKIN_STYLES.classic;
          saveRobotAppearance('scout', {
            accentHex:
              item.skinId === 'classic'
                ? null
                : Number.parseInt(skinStyle.accentHex.replace('#', ''), 16),
            shellFinish: skinStyle.shellFinish,
          });
        }
        pushToast(
          lang === 'sl' ? 'Aktivirano' : 'Equipped',
          getShopItemName(item, lang),
          'emerald'
        );
        return;
      }

      // Trajne stvari kupi strežnik in jih zapiše v Google račun; enkratni pospeški gredo prek denarnice.
      let res: { ok: boolean; spentRx?: number; spentDiamonds?: number };
      if (item.consumable) {
        res = bridge.purchaseShopItem(item.id, { rxCoins: player.rxCoins, raxDiamonds: player.gems });
      } else {
        if (shopBusyRef.current) return;
        shopBusyRef.current = true;
        pushToast(lang === 'sl' ? 'Shranjujem v tvoj Google račun …' : 'Saving to your Google account …', getShopItemName(item, lang), 'neutral');
        const r = await buyPermanent(item.id).finally(() => { shopBusyRef.current = false; });
        if (r !== 'bought' && r !== 'owned' && r !== 'insufficient') {
          if (r === 'signin') pushToast(lang === 'sl' ? 'Najprej se prijavi z Google' : 'Sign in with Google first', lang === 'sl' ? 'Nakup se shrani v tvoj račun in ostane tvoj za vedno.' : 'The purchase is saved to your account and stays yours for good.', 'amber');
          else pushToast(lang === 'sl' ? 'Nakup ni potrjen' : 'Purchase not confirmed', lang === 'sl' ? 'Poskusi znova, dvakrat ne plačaš nikoli.' : 'Try again, you never pay twice.', 'neutral');
          return;
        }
        if (r !== 'insufficient') { bridge.acceptOwnedItems([item.id]); bridge.equipShopItem(item.id); }
        res = { ok: r !== 'insufficient' };   // stanje RX in diamantov popravi denarnica sama
      }
      if (!res.ok) {
        pushToast(
          lang === 'sl' ? 'Premalo redkih RX / 💎' : 'Not enough scarce RX / 💎',
          lang === 'sl'
            ? 'Pretvori 1.000 mRX → 1 RX v RX Menjalnici.'
            : 'Convert 1,000 mRX → 1 RX in the RX Exchange.',
          'neutral'
        );
        return;
      }
      soundEngine.playUnlock();
      if (item.skinId) {
        const skinStyle = RXDEV1_SKIN_STYLES[item.skinId] ?? RXDEV1_SKIN_STYLES.classic;
        saveRobotAppearance('scout', {
          accentHex:
            item.skinId === 'classic'
              ? null
              : Number.parseInt(skinStyle.accentHex.replace('#', ''), 16),
          shellFinish: skinStyle.shellFinish,
        });
      }
      setPlayer((prev) => {
        const updated = {
          ...prev,
          rxCoins: Math.max(0, Number((prev.rxCoins - (res.spentRx ?? 0)).toFixed(2))),
          gems: Math.max(0, prev.gems - (res.spentDiamonds ?? 0)),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(
        lang === 'sl' ? 'Kupljeno v RAXDEV Trgovini!' : 'Purchased in RAXDEV Shop!',
        getShopItemName(item, lang),
        'amber'
      );
      persistNow();
    },
    [
      bridgeState.ownedShopItems,
      lang,
      persistNow,
      player.gems,
      player.rxCoins,
      pushToast,
      pushWalletToSupabase,
    ]
  );

  const handleSaveToSlot = useCallback(
    (slotIndex: number) => {
      soundEngine.playTap();
      try {
        const snap = latestStateRef.current;
        const payload = {
          player: { ...snap.player, lastCollectedAt: Date.now() },
          agents: snap.agents,
          expansion: snap.expansion,
          simApprovals: snap.simApprovals,
          localLogs: snap.localLogs.slice(0, 30),
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem(`raxdev_bothq_slot_${slotIndex}`, JSON.stringify(payload));
        setSaveSlots(readSaveSlots());
        pushToast(
          lang === 'sl' ? `Shranjeno v Slot #${slotIndex}` : `Saved to Slot #${slotIndex}`,
          `${formatCompact(snap.player.coins, 1)} mRX`,
          'emerald'
        );
      } catch {
        // ignore quota errors
      }
    },
    [lang, pushToast, readSaveSlots]
  );

  const handleLoadFromSlot = useCallback(
    (slotIndex: number) => {
      soundEngine.playUnlock();
      try {
        const raw = localStorage.getItem(`raxdev_bothq_slot_${slotIndex}`);
        if (!raw) return;
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.player && parsed.agents) {
          setPlayer({ ...parsed.player, lastCollectedAt: Date.now() });
          setAgents(parsed.agents);
          setExpansion(normalizeExpansionState(parsed.expansion));
          if (Array.isArray(parsed.simApprovals)) setSimApprovals(parsed.simApprovals);
          if (Array.isArray(parsed.localLogs)) setLocalLogs(parsed.localLogs);
          pushToast(
            lang === 'sl' ? `Naložen Slot #${slotIndex}` : `Loaded Slot #${slotIndex}`,
            `${formatCompact(parsed.player.coins, 1)} mRX`,
            'amber'
          );
        }
      } catch {
        // ignore parse errors
      }
    },
    [lang, pushToast]
  );

  const handleConvertMrxToRx = useCallback(
    (rxAmount: number) => {
      const wholeRx = Math.floor(rxAmount);
      if (wholeRx < 1) return;
      const neededMrx = wholeRx * MRX_PER_RX;
      if (latestStateRef.current.player.coins < neededMrx) return;
      const limits = getRaxdevBridge().getWalletLimits();
      if (limits && wholeRx > limits.rxLeftToday) {
        pushToast(
          lang === 'sl' ? 'Dnevna meja kovanja' : 'Daily minting limit',
          lang === 'sl'
            ? `Danes lahko dobiš še ${limits.rxLeftToday} RX. mRX ti ostanejo.`
            : `You can still earn ${limits.rxLeftToday} RX today. Your mRX are safe.`,
          'neutral'
        );
        return;
      }

      soundEngine.playExchange();
      setPlayer((prev) => {
        if (prev.coins < neededMrx) return prev;
        const entry = {
          id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: Date.now(),
          kind: 'mrx_to_rx' as const,
          mRxSpent: neededMrx,
          rxMinted: wholeRx,
        };
        const updated: PlayerState = {
          ...prev,
          coins: Math.max(0, prev.coins - neededMrx),
          rxCoins: Number((prev.rxCoins + wholeRx).toFixed(2)),
          totalRxMinted: (prev.totalRxMinted ?? 0) + wholeRx,
          exchangeHistory: [entry, ...(prev.exchangeHistory ?? [])].slice(0, 20),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(
        lang === 'sl' ? `Skovano +${wholeRx} RX!` : `Minted +${wholeRx} RX!`,
        `-${formatCompact(neededMrx, 0)} mRX · 1.000:1`,
        'amber'
      );
      appendLocalLog({
        agentId: 'manager',
        title: lang === 'sl' ? `RX Menjalnica: +${wholeRx} RX` : `RX Exchange: +${wholeRx} RX`,
        details: `${formatCompact(neededMrx, 0)} mRX → ${wholeRx} RX`,
      });
      persistNow();
    },
    [appendLocalLog, lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleConvertRxToDiamonds = useCallback(
    (rxCost: number, diamonds: number) => {
      const cleanRxCost = Math.floor(rxCost);
      const cleanDiamonds = Math.floor(diamonds);
      if (cleanRxCost < 1 || cleanDiamonds < 1) return;
      if (latestStateRef.current.player.rxCoins < cleanRxCost) return;

      soundEngine.playExchange();
      getRaxdevBridge().recordForge(cleanRxCost, cleanDiamonds);
      setPlayer((prev) => {
        if (prev.rxCoins < cleanRxCost) return prev;
        const entry = {
          id: `exd-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: Date.now(),
          kind: 'rx_to_diamond' as const,
          mRxSpent: 0,
          rxMinted: 0,
          rxSpent: cleanRxCost,
          diamondsMinted: cleanDiamonds,
        };
        const updated: PlayerState = {
          ...prev,
          rxCoins: Number(Math.max(0, prev.rxCoins - cleanRxCost).toFixed(2)),
          gems: prev.gems + cleanDiamonds,
          exchangeHistory: [entry, ...(prev.exchangeHistory ?? [])].slice(0, 20),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(
        lang === 'sl' ? `Skovano +${cleanDiamonds} 💎!` : `Forged +${cleanDiamonds} 💎!`,
        `-${cleanRxCost} RX · RAXDEV 3.0`,
        'emerald'
      );
      appendLocalLog({
        agentId: 'manager',
        title:
          lang === 'sl'
            ? `RX Menjalnica: +${cleanDiamonds} 💎`
            : `RX Exchange: +${cleanDiamonds} 💎`,
        details: `${cleanRxCost} RX → ${cleanDiamonds} 💎`,
      });
      persistNow();
    },
    [appendLocalLog, lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleExpansionAction = useCallback(
    (action: ExpansionAction) => {
      const exp = latestStateRef.current.expansion;
      const curCoins = latestStateRef.current.player.coins;
      const curRx = latestStateRef.current.player.rxCoins;
      const curAgents = latestStateRef.current.agents;
      const curProd = latestStateRef.current.productionState;
      const rd = getResearchBonuses(exp.research.completed);
      const maxCrews = getMaxBuilderCrews(exp);
      const queue = exp.constructionQueue ?? [];
      const hasFreeCrew = queue.length < maxCrews;
      const isBuildingTarget = (key: string) => queue.some((j) => j.targetKey === key);

      let costMrx = 0;
      let costRx = 0;
      let consumeProd: { id: ProductId; qty: number } | null = null;
      let nextExp: ExpansionState | null = null;
      let toastTitle = '';
      let toastDetail = '';
      let toastTone: 'emerald' | 'amber' = 'emerald';
      let isConstructionStart = false;

      const enqueueJob = (
        targetType: ConstructionJob['targetType'],
        targetKey: string,
        targetLevel: number,
        labelSl: string,
        labelEn: string,
        baseDurationSec: number,
        mirrorZone?: ConstructionZoneKey
      ): ExpansionState => {
        const startedAt = Date.now();
        const dur = Math.max(60, Math.round(baseDurationSec * rd.buildTimeMultiplier));
        const endsAt = startedAt + dur * 1000;
        const job: ConstructionJob = {
          id: `job-${targetKey}-${startedAt}`,
          targetType,
          targetKey,
          targetLevel,
          labelSl,
          labelEn,
          startedAt,
          endsAt,
          durationSec: dur,
        };
        return {
          ...exp,
          constructionQueue: [...queue, job],
          activeConstructions: mirrorZone
            ? {
                ...(exp.activeConstructions ?? {}),
                [mirrorZone]: { startedAt, endsAt, durationSec: dur },
              }
            : exp.activeConstructions,
        };
      };

      const handleCityPlotBuild = (plotKey: CityPlotKey) => {
        if (!hasFreeCrew || isBuildingTarget(plotKey)) return;
        const curLvl = exp.cityPlots?.[plotKey] ?? 0;
        if (curLvl >= 3) return;
        const cfg = CITY_PLOT_CONFIGS[plotKey];
        const nextDef = cfg.levels[curLvl];
        if (!nextDef) return;
        costMrx = nextDef.costMrx;
        costRx = nextDef.costRx;
        const dur = Math.max(60, Math.round(nextDef.durationSec * rd.buildTimeMultiplier));
        nextExp = enqueueJob(
          'plot',
          plotKey,
          nextDef.level,
          `${cfg.nameSl} L${nextDef.level}`,
          `${cfg.nameEn} L${nextDef.level}`,
          nextDef.durationSec
        );
        isConstructionStart = true;
        toastTone = 'amber';
        toastTitle =
          lang === 'sl'
            ? `Gradnja: ${cfg.nameSl} L${nextDef.level}`
            : `Building: ${cfg.nameEn} L${nextDef.level}`;
        toastDetail = `${formatLongDuration(dur)} · ${lang === 'sl' ? nextDef.benefitSl : nextDef.benefitEn}`;
      };

      switch (action) {
        case 'build_plot_west_solar':
          handleCityPlotBuild('west_solar');
          break;
        case 'build_plot_south_logistics':
          handleCityPlotBuild('south_logistics');
          break;
        case 'build_plot_east_refinery':
          handleCityPlotBuild('east_refinery');
          break;
        case 'build_plot_north_rd_spire':
          handleCityPlotBuild('north_rd_spire');
          break;
        case 'start_megaproject_stage': {
          if (!hasFreeCrew || isBuildingTarget('megaproject')) return;
          if ((exp.cityPlots?.north_rd_spire ?? 0) < 3) return;
          const nextIdx = exp.megaprojectStage ?? 0;
          const stageDef = MEGAPROJECT_STAGES[nextIdx];
          if (!stageDef) return;
          const ownedProd = Math.floor(curProd.inventory[stageDef.requiredProductId] ?? 0);
          if (ownedProd < stageDef.requiredProductQty) return;
          costMrx = stageDef.costMrx;
          costRx = stageDef.costRx;
          consumeProd = { id: stageDef.requiredProductId, qty: stageDef.requiredProductQty };
          const dur = Math.max(60, Math.round(stageDef.durationSec * rd.buildTimeMultiplier));
          nextExp = enqueueJob(
            'megaproject',
            'megaproject',
            stageDef.stage,
            stageDef.titleSl,
            stageDef.titleEn,
            stageDef.durationSec
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? stageDef.titleSl : stageDef.titleEn;
          toastDetail = `${formatLongDuration(dur)} · ${lang === 'sl' ? stageDef.bonusSl : stageDef.bonusEn}`;
          break;
        }
        case 'unlock_skyscraper':
          if (
            !hasFreeCrew ||
            exp.skyscraperUnlocked ||
            exp.activeConstructions?.skyscraper ||
            isBuildingTarget('skyscraper') ||
            !canUnlockSkyscraper(curAgents).ready
          )
            return;
          costMrx = PHASE_COSTS.skyscraperUnlock;
          costRx = PHASE_COSTS.skyscraperUnlockRx;
          nextExp = enqueueJob(
            'zone',
            'skyscraper',
            1,
            CONSTRUCTION_CONFIGS.skyscraper.labelSl,
            CONSTRUCTION_CONFIGS.skyscraper.labelEn,
            CONSTRUCTION_CONFIGS.skyscraper.durationSec,
            'skyscraper'
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? 'Gradnja Stolpnice začeta!' : 'Skyscraper Build Started!';
          toastDetail =
            lang === 'sl'
              ? `3D žerjav deluje · ${formatCountdownMmSs(Math.round(CONSTRUCTION_CONFIGS.skyscraper.durationSec * rd.buildTimeMultiplier))}`
              : `3D crane deployed · ${formatCountdownMmSs(Math.round(CONSTRUCTION_CONFIGS.skyscraper.durationSec * rd.buildTimeMultiplier))}`;
          break;
        case 'buy_floor_marketing':
          if (!exp.skyscraperUnlocked || exp.floors.marketing) return;
          costMrx = PHASE_COSTS.floorMarketing;
          nextExp = { ...exp, floors: { ...exp.floors, marketing: true } };
          toastTitle = lang === 'sl' ? 'Marketing nadstropje' : 'Marketing Floor';
          toastDetail = '+12% HQ mRX & RXP';
          break;
        case 'buy_floor_rnd':
          if (!exp.skyscraperUnlocked || exp.floors.rnd) return;
          costMrx = PHASE_COSTS.floorRnd;
          nextExp = { ...exp, floors: { ...exp.floors, rnd: true } };
          toastTitle = lang === 'sl' ? 'R&D Laboratorij' : 'R&D Laboratory';
          toastDetail = '+16% HQ mRX & RXP';
          break;
        case 'buy_floor_serverRoom':
          if (!exp.skyscraperUnlocked || exp.floors.serverRoom) return;
          costMrx = PHASE_COSTS.floorServerRoom;
          nextExp = { ...exp, floors: { ...exp.floors, serverRoom: true } };
          toastTitle = lang === 'sl' ? 'Strežniška soba' : 'Server Room';
          toastDetail = '+20% HQ mRX & RXP';
          break;
        case 'hire_engineer':
          if (!exp.skyscraperUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.engineerBase, exp.hiredEngineers, 1.52);
          nextExp = { ...exp, hiredEngineers: exp.hiredEngineers + 1 };
          toastTitle = lang === 'sl' ? 'Najet AI Inženir' : 'Hired AI Engineer';
          toastDetail = '+12% HQ Bonus';
          break;
        case 'hire_manager':
          if (!exp.skyscraperUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.managerBase, exp.hiredManagers, 1.55);
          nextExp = { ...exp, hiredManagers: exp.hiredManagers + 1 };
          toastTitle = lang === 'sl' ? 'Najet Menedžer' : 'Hired Manager';
          toastDetail = '+12% HQ Bonus';
          break;
        case 'unlock_factory':
          if (
            !hasFreeCrew ||
            exp.factoryUnlocked ||
            exp.activeConstructions?.factory ||
            isBuildingTarget('factory') ||
            !canUnlockFactory(exp).ready
          )
            return;
          costMrx = PHASE_COSTS.factoryUnlock;
          costRx = PHASE_COSTS.factoryUnlockRx;
          nextExp = enqueueJob(
            'zone',
            'factory',
            1,
            CONSTRUCTION_CONFIGS.factory.labelSl,
            CONSTRUCTION_CONFIGS.factory.labelEn,
            CONSTRUCTION_CONFIGS.factory.durationSec,
            'factory'
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? 'Gradnja Tovarne začeta!' : 'Factory Build Started!';
          toastDetail =
            lang === 'sl'
              ? `3D gradbišče aktivno · ${formatCountdownMmSs(Math.round(CONSTRUCTION_CONFIGS.factory.durationSec * rd.buildTimeMultiplier))}`
              : `3D site active · ${formatCountdownMmSs(Math.round(CONSTRUCTION_CONFIGS.factory.durationSec * rd.buildTimeMultiplier))}`;
          break;
        case 'buy_conveyor':
          if (!exp.factoryUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.conveyorBase, exp.conveyors, 1.52);
          nextExp = { ...exp, conveyors: exp.conveyors + 1 };
          toastTitle = lang === 'sl' ? 'Tekoči trak postavljen' : 'Conveyor Deployed';
          toastDetail = '+14% · +1 mini-bot/min';
          break;
        case 'buy_printer3d':
          if (!exp.factoryUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.printer3dBase, exp.printers3d, 1.55);
          nextExp = { ...exp, printers3d: exp.printers3d + 1 };
          toastTitle = lang === 'sl' ? '3D Tiskalnik aktiven' : '3D Printer Active';
          toastDetail = '+22% · +2 mini-bot/min';
          break;
        case 'buy_assemblyLine':
          if (!exp.factoryUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.assemblyLineBase, exp.assemblyLines, 1.58);
          nextExp = { ...exp, assemblyLines: exp.assemblyLines + 1 };
          toastTitle = lang === 'sl' ? 'Montažna linija' : 'Assembly Line';
          toastDetail = '+34% · +4 mini-bot/min';
          break;
        case 'unlock_campus':
          if (
            !hasFreeCrew ||
            exp.campusUnlocked ||
            exp.activeConstructions?.campus ||
            isBuildingTarget('campus') ||
            !canUnlockCampus(exp).ready
          )
            return;
          costMrx = PHASE_COSTS.campusUnlock;
          costRx = PHASE_COSTS.campusUnlockRx;
          nextExp = enqueueJob(
            'zone',
            'campus',
            1,
            CONSTRUCTION_CONFIGS.campus.labelSl,
            CONSTRUCTION_CONFIGS.campus.labelEn,
            CONSTRUCTION_CONFIGS.campus.durationSec,
            'campus'
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? 'Gradnja Kampusa začeta!' : 'Campus Build Started!';
          toastDetail =
            lang === 'sl'
              ? `3D žerjav & odri · ${formatCountdownMmSs(Math.round(CONSTRUCTION_CONFIGS.campus.durationSec * rd.buildTimeMultiplier))}`
              : `3D crane & rig · ${formatCountdownMmSs(Math.round(CONSTRUCTION_CONFIGS.campus.durationSec * rd.buildTimeMultiplier))}`;
          break;
        case 'buy_coolingTower':
          if (!exp.campusUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.coolingTowerBase, exp.coolingTowers, 1.52);
          nextExp = { ...exp, coolingTowers: exp.coolingTowers + 1 };
          toastTitle = lang === 'sl' ? 'Hladilni stolp' : 'Cooling Tower';
          toastDetail = '+35 MW cooling · +12 MW grid';
          break;
        case 'buy_solarPlant':
          if (!exp.campusUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.solarPlantBase, exp.solarPlants, 1.52);
          nextExp = { ...exp, solarPlants: exp.solarPlants + 1 };
          toastTitle = lang === 'sl' ? 'Sončna elektrarna' : 'Solar Plant';
          toastDetail = '+22 MW clean solar';
          break;
        case 'buy_quantumUnit':
          if (!exp.campusUnlocked) return;
          costMrx = getScaledCost(PHASE_COSTS.quantumUnitBase, exp.quantumUnits, 1.58);
          nextExp = { ...exp, quantumUnits: exp.quantumUnits + 1 };
          toastTitle = lang === 'sl' ? 'Kvantna enota' : 'Quantum Core Unit';
          toastDetail = '+28% output · +26 MW load';
          break;
        case 'upgrade_west_wing': {
          if (!hasFreeCrew || isBuildingTarget('westWing')) return;
          const curLvl = exp.westWingLevel ?? 0;
          const nextCost = getSpatialWingUpgradeCost('westWing', curLvl);
          if (nextCost === null) return;
          costMrx = nextCost;
          costRx = getSpatialWingUpgradeRxCost('westWing', curLvl);
          const baseDur = getSpatialWingDurationSec('westWing', curLvl, 1);
          const actualDur = getSpatialWingDurationSec('westWing', curLvl, rd.buildTimeMultiplier);
          nextExp = enqueueJob(
            'wing',
            'westWing',
            curLvl + 1,
            `Levo krilo T${curLvl + 1}`,
            `West Wing T${curLvl + 1}`,
            baseDur
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle =
            lang === 'sl'
              ? `Gradnja: Levo krilo T${curLvl + 1}`
              : `Building: West Wing T${curLvl + 1}`;
          toastDetail = `${formatLongDuration(actualDur)} · +18% HQ mRX · +18% proizvodnja`;
          break;
        }
        case 'upgrade_east_wing': {
          if (!hasFreeCrew || isBuildingTarget('eastWing')) return;
          const curLvl = exp.eastWingLevel ?? 0;
          const nextCost = getSpatialWingUpgradeCost('eastWing', curLvl);
          if (nextCost === null) return;
          costMrx = nextCost;
          costRx = getSpatialWingUpgradeRxCost('eastWing', curLvl);
          const baseDur = getSpatialWingDurationSec('eastWing', curLvl, 1);
          const actualDur = getSpatialWingDurationSec('eastWing', curLvl, rd.buildTimeMultiplier);
          nextExp = enqueueJob(
            'wing',
            'eastWing',
            curLvl + 1,
            `Desno krilo T${curLvl + 1}`,
            `East Wing T${curLvl + 1}`,
            baseDur
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle =
            lang === 'sl'
              ? `Gradnja: Desno krilo T${curLvl + 1}`
              : `Building: East Wing T${curLvl + 1}`;
          toastDetail = `${formatLongDuration(actualDur)} · +40 skladišče · +16% prodaja`;
          break;
        }
        case 'upgrade_sky_deck': {
          if (!hasFreeCrew || isBuildingTarget('skyDeck')) return;
          const curLvl = exp.skyDeckLevel ?? 0;
          const nextCost = getSpatialWingUpgradeCost('skyDeck', curLvl);
          if (nextCost === null) return;
          costMrx = nextCost;
          costRx = getSpatialWingUpgradeRxCost('skyDeck', curLvl);
          const baseDur = getSpatialWingDurationSec('skyDeck', curLvl, 1);
          const actualDur = getSpatialWingDurationSec('skyDeck', curLvl, rd.buildTimeMultiplier);
          nextExp = enqueueJob(
            'wing',
            'skyDeck',
            curLvl + 1,
            `Sky-Deck ${curLvl + 1}. nadstropje`,
            `Sky-Deck Floor ${curLvl + 1}`,
            baseDur
          );
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle =
            lang === 'sl'
              ? `Gradnja: Sky-Deck ${curLvl + 1}F`
              : `Building: Sky-Deck Floor ${curLvl + 1}`;
          toastDetail = `${formatLongDuration(actualDur)} · +20% HQ mRX · +12% proizvodnja`;
          break;
        }
      }

      if (!nextExp || curCoins < costMrx || curRx < costRx) return;
      if (isConstructionStart) {
        soundEngine.playBuildStart();
      } else {
        soundEngine.playUnlock();
      }
      if (consumeProd) {
        const toConsume = consumeProd;
        setProductionState((prev) => {
          const next: ProductionMarketState = {
            ...prev,
            inventory: {
              ...prev.inventory,
              [toConsume.id]: Math.max(
                0,
                Math.floor(prev.inventory[toConsume.id] ?? 0) - toConsume.qty
              ),
            },
          };
          saveProductionMarketState(next);
          return next;
        });
      }
      setExpansion(nextExp);
      setPlayer((prev) => {
        const updated = {
          ...prev,
          coins: Math.max(0, prev.coins - costMrx),
          rxCoins: Math.max(0, Number((prev.rxCoins - costRx).toFixed(2))),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(toastTitle, toastDetail, toastTone);
      appendLocalLog({
        agentId: 'creator',
        title: toastTitle,
        details: `${toastDetail} (-${formatCompact(costMrx, 0)} mRX${costRx > 0 ? ` -${costRx} RX` : ''})`,
      });
      persistNow();
    },
    [appendLocalLog, lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleSpeedUpJob = useCallback(
    (jobId: string, currency: 'diamonds' | 'energy') => {
      const exp = latestStateRef.current.expansion;
      const targetJob = (exp.constructionQueue ?? []).find((j) => j.id === jobId);
      if (!targetJob) return;

      if (currency === 'diamonds') {
        if (latestStateRef.current.player.gems < CONSTRUCTION_SPEEDUP_DIAMOND_COST) return;
        setPlayer((prev) => {
          const updated = {
            ...prev,
            gems: Math.max(0, prev.gems - CONSTRUCTION_SPEEDUP_DIAMOND_COST),
          };
          pushWalletToSupabase(updated);
          return updated;
        });
      } else {
        const ok = getRaxdevBridge().spendEnergy(CONSTRUCTION_SPEEDUP_ENERGY_COST);
        if (!ok) return;
      }

      soundEngine.playUpgrade();
      const reduceMs = CONSTRUCTION_SPEEDUP_SECONDS * 1000;
      setExpansion((prev) => {
        const nextQueue = (prev.constructionQueue ?? []).map((j) =>
          j.id === jobId ? { ...j, endsAt: Math.max(Date.now(), j.endsAt - reduceMs) } : j
        );
        const nextActive = { ...(prev.activeConstructions ?? {}) };
        if (targetJob.targetType === 'zone') {
          const zk = targetJob.targetKey as ConstructionZoneKey;
          if (nextActive[zk]) {
            nextActive[zk] = {
              ...nextActive[zk]!,
              endsAt: Math.max(Date.now(), nextActive[zk]!.endsAt - reduceMs),
            };
          }
        }
        return {
          ...prev,
          constructionQueue: nextQueue,
          activeConstructions: nextActive,
        };
      });

      pushToast(
        lang === 'sl' ? 'Gradnja pospešena (-15 min)!' : 'Build Boosted (-15 min)!',
        `${lang === 'sl' ? targetJob.labelSl : targetJob.labelEn} (-${
          currency === 'diamonds'
            ? `${CONSTRUCTION_SPEEDUP_DIAMOND_COST} 💎`
            : `${CONSTRUCTION_SPEEDUP_ENERGY_COST} ⚡`
        })`,
        'amber'
      );
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleSpeedUpConstruction = useCallback(
    (zone: ConstructionZoneKey, currency: 'diamonds' | 'energy') => {
      const exp = latestStateRef.current.expansion;
      const matchingJob = (exp.constructionQueue ?? []).find(
        (j) => j.targetType === 'zone' && j.targetKey === zone
      );
      if (matchingJob) {
        handleSpeedUpJob(matchingJob.id, currency);
        return;
      }
      if (!exp.activeConstructions?.[zone]) return;
      const cfg = CONSTRUCTION_CONFIGS[zone];

      if (currency === 'diamonds') {
        if (latestStateRef.current.player.gems < CONSTRUCTION_SPEEDUP_DIAMOND_COST) return;
        setPlayer((prev) => {
          const updated = {
            ...prev,
            gems: Math.max(0, prev.gems - CONSTRUCTION_SPEEDUP_DIAMOND_COST),
          };
          pushWalletToSupabase(updated);
          return updated;
        });
      } else {
        const ok = getRaxdevBridge().spendEnergy(CONSTRUCTION_SPEEDUP_ENERGY_COST);
        if (!ok) return;
      }

      soundEngine.playUpgrade();
      const reduceMs = CONSTRUCTION_SPEEDUP_SECONDS * 1000;
      setExpansion((prev) => {
        const cur = prev.activeConstructions?.[zone];
        if (!cur) return prev;
        return {
          ...prev,
          activeConstructions: {
            ...(prev.activeConstructions ?? {}),
            [zone]: {
              ...cur,
              endsAt: Math.max(Date.now(), cur.endsAt - reduceMs),
            },
          },
        };
      });

      pushToast(
        lang === 'sl' ? 'Gradnja pospešena (-15 min)!' : 'Build Boosted (-15 min)!',
        lang === 'sl' ? cfg.labelSl : cfg.labelEn,
        'amber'
      );
      persistNow();
    },
    [handleSpeedUpJob, lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleOrderRawBatch = useCallback(
    (rawId: RawMaterialId) => {
      const def = RAW_MATERIAL_DEFS[rawId];
      const snap = latestStateRef.current;
      const cap = getMaxRawCapacity(snap.productionState.warehouseLevel, snap.expansion);
      const curQty = Math.floor(snap.productionState.rawInventory[rawId] ?? 0);
      if (curQty >= cap || snap.player.coins < def.batchOrderCostMrx) return;

      const added = Math.min(def.batchOrderQty, cap - curQty);
      soundEngine.playCoin();
      setPlayer((prev) => {
        const updated = { ...prev, coins: Math.max(0, prev.coins - def.batchOrderCostMrx) };
        pushWalletToSupabase(updated);
        return updated;
      });
      setProductionState((prev) => {
        const next: ProductionMarketState = {
          ...prev,
          rawInventory: {
            ...prev.rawInventory,
            [rawId]: curQty + added,
          },
        };
        saveProductionMarketState(next);
        return next;
      });
      pushToast(
        lang === 'sl'
          ? `Dostavljeno +${added} ${getRawMaterialLabel(rawId, lang)}`
          : `Delivered +${added} ${getRawMaterialLabel(rawId, lang)}`,
        `-${def.batchOrderCostMrx} mRX`,
        'emerald'
      );
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleBuyFleetVehicle = useCallback(
    (type: FleetVehicleType) => {
      const snap = latestStateRef.current;
      const cfg = FLEET_VEHICLE_CONFIGS[type];
      const maxSlots = getMaxFleetSlots(snap.expansion);
      const rd = getResearchBonuses(snap.expansion.research.completed);
      if (snap.productionState.fleet.length >= maxSlots) return;
      if (cfg.requiresResearch && !rd.cargoDronesUnlocked) return;
      if (snap.player.coins < cfg.costMrx || snap.player.rxCoins < cfg.costRx) return;

      soundEngine.playUnlock();
      setPlayer((prev) => {
        const updated = {
          ...prev,
          coins: Math.max(0, prev.coins - cfg.costMrx),
          rxCoins: Math.max(0, Number((prev.rxCoins - cfg.costRx).toFixed(2))),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      setProductionState((prev) => {
        const next: ProductionMarketState = {
          ...prev,
          fleet: [...prev.fleet, { id: `veh-${type}-${Date.now()}`, type }],
        };
        saveProductionMarketState(next);
        return next;
      });
      pushToast(
        lang === 'sl' ? `Novo vozilo: ${cfg.nameSl}` : `New Vehicle: ${cfg.nameEn}`,
        `${cfg.capacity} ${lang === 'sl' ? 'kosov' : 'units'} · ${cfg.tripSeconds}s`,
        'amber'
      );
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleStartResearch = useCallback(
    (nodeId: ResearchNodeId) => {
      const snap = latestStateRef.current;
      const node = RESEARCH_NODES.find((n) => n.id === nodeId);
      if (!node) return;
      const research = snap.expansion.research;
      if (research.active || research.completed.includes(nodeId)) return;
      if (node.requires && !research.completed.includes(node.requires)) return;
      if (snap.player.coins < node.costMrx || snap.player.rxCoins < node.costRx) return;

      const plotMult = getCityPlotBonusSummary(snap.expansion).rdTimeMultiplier;
      const dur = Math.max(60, Math.round(node.durationSec * plotMult));
      const now = Date.now();

      soundEngine.playUpgrade();
      setPlayer((prev) => {
        const updated = {
          ...prev,
          coins: Math.max(0, prev.coins - node.costMrx),
          rxCoins: Math.max(0, Number((prev.rxCoins - node.costRx).toFixed(2))),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      setExpansion((prev) => ({
        ...prev,
        research: {
          ...prev.research,
          active: {
            nodeId,
            startedAt: now,
            endsAt: now + dur * 1000,
            durationSec: dur,
          },
        },
      }));
      pushToast(
        lang === 'sl' ? `R&D začeto: ${node.titleSl}` : `R&D Started: ${node.titleEn}`,
        formatLongDuration(dur),
        'emerald'
      );
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handlePrestigeReset = useCallback(() => {
    const exp = latestStateRef.current.expansion;
    const curCoins = latestStateRef.current.player.coins;
    if (curCoins < PHASE_COSTS.prestigeMinCoins) return;

    const diamondReward = getPrestigeDiamondReward(exp, curCoins);
    const nextPrestigeCount = exp.prestigeCount + 1;
    const nextPermMult = getNextPrestigeMultiplier(exp.prestigeCount);

    soundEngine.playOverdrive();

    const resetExpansion: ExpansionState = {
      ...createInitialExpansionState(),
      prestigeCount: nextPrestigeCount,
      prestigePermanentMultiplier: nextPermMult,
      legendaryGoldUnlocked: exp.legendaryGoldUnlocked || nextPrestigeCount >= 1,
      legendaryDiamondUnlocked: exp.legendaryDiamondUnlocked || nextPrestigeCount >= 2,
      claimedSeasonMilestones: exp.claimedSeasonMilestones,
    };

    setExpansion(resetExpansion);
    setAgents(createInitialAgents());
    setPlayer((prev) => {
      const updated: PlayerState = {
        ...prev,
        coins: 250,
        gems: prev.gems + diamondReward,
        offlineVaultRx: 0,
        offlineVaultLp: 0,
        lastCollectedAt: Date.now(),
      };
      pushWalletToSupabase(updated);
      return updated;
    });

    triggerPulse('scout', `PRESTIGE #${nextPrestigeCount}! ×${nextPermMult}`, '#FDE047');
    pushToast(
      lang === 'sl'
        ? `PRESTIGE #${nextPrestigeCount} DOSEŽEN!`
        : `PRESTIGE #${nextPrestigeCount} ACHIEVED!`,
      `+${diamondReward} 💎 · ×${nextPermMult} ${lang === 'sl' ? 'trajno' : 'permanent'}`,
      'amber'
    );
    appendLocalLog({
      agentId: 'scout',
      title: `Prestige #${nextPrestigeCount} (×${nextPermMult})`,
      details:
        lang === 'sl'
          ? `Tovarna ponastavljena s trajnim ×${nextPermMult} bonusom!`
          : `Factory reset with permanent ×${nextPermMult} boost!`,
      gemsDelta: diamondReward,
    });
    persistNow();
  }, [appendLocalLog, lang, persistNow, pushToast, pushWalletToSupabase, triggerPulse]);

  const handleClaimSeasonMilestone = useCallback(
    (milestone: SeasonMilestoneReward) => {
      const { monthKey } = getSeasonCountdown();
      const claimKey = `${monthKey}:${milestone.id}`;
      const exp = latestStateRef.current.expansion;
      const curLp = latestStateRef.current.player.leaguePoints;
      if (exp.claimedSeasonMilestones.includes(claimKey) || curLp < milestone.rxpRequired) return;

      const bonusScarceRx = milestone.scarceRx ?? 0;
      soundEngine.playCrate();
      setExpansion((prev) => ({
        ...prev,
        claimedSeasonMilestones: [...prev.claimedSeasonMilestones, claimKey],
      }));
      setPlayer((prev) => {
        const updated = {
          ...prev,
          coins: prev.coins + milestone.rx,
          rxCoins: Number((prev.rxCoins + bonusScarceRx).toFixed(2)),
          totalRxMinted: (prev.totalRxMinted ?? 0) + bonusScarceRx,
          gems: prev.gems + milestone.diamonds,
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(
        lang === 'sl' ? milestone.titleSl : milestone.titleEn,
        `${milestone.diamonds > 0 ? `+${milestone.diamonds} 💎 · ` : ''}+${formatCompact(milestone.rx, 0)} mRX${bonusScarceRx > 0 ? ` · +${bonusScarceRx} RX` : ''}`,
        'amber'
      );
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const todayKey = new Date().toISOString().slice(0, 10);
  const [dailyMeetingClaimedDay, setDailyMeetingClaimedDay] = useState<string>(() => {
    try {
      return localStorage.getItem('raxdev_bothq_daily_meeting_day') || '';
    } catch {
      return '';
    }
  });
  const dailyMeetingClaimed = dailyMeetingClaimedDay === todayKey;

  const handleClaimDailyMeetingBonus = useCallback(() => {
    const dayKey = new Date().toISOString().slice(0, 10);
    if (dailyMeetingClaimedDay === dayKey) return;
    soundEngine.playCrate();
    const bonusRx = Math.max(150, Math.round(rxPerSec * 45));
    setDailyMeetingClaimedDay(dayKey);
    try {
      localStorage.setItem('raxdev_bothq_daily_meeting_day', dayKey);
    } catch {
      // ignore storage errors
    }
    const bridge = getRaxdevBridge();
    const bState = bridge.getState();
    bridge.updateWallet({
      energy: Math.min(bState.maxEnergy, bState.energy + 10),
    });
    setPlayer((prev) => {
      const updated = {
        ...prev,
        coins: prev.coins + bonusRx,
      };
      pushWalletToSupabase(updated);
      return updated;
    });
    pushToast(
      lang === 'sl' ? 'Dnevni plan potrjen!' : 'Daily standup plan confirmed!',
      `+${formatCompact(bonusRx, 0)} mRX · +10 ⚡`,
      'amber'
    );
    appendLocalLog({
      agentId: 'scout',
      title:
        lang === 'sl'
          ? 'Jutranji sestanek (09:00–10:00) zaključen'
          : 'Morning standup (09:00–10:00) completed',
      details:
        lang === 'sl'
          ? 'Ekipa je pregledala rezultate za nazaj in potrdila dnevni plan dela.'
          : 'Team reviewed past progress and confirmed today’s work plan.',
      rxDelta: bonusRx,
    });
    bumpQuestMetric('standupOrApprovalToday', 1);
    persistNow();
  }, [
    appendLocalLog,
    bumpQuestMetric,
    dailyMeetingClaimedDay,
    lang,
    persistNow,
    pushToast,
    pushWalletToSupabase,
    rxPerSec,
  ]);

  const handleClaimDailyQuest = useCallback(
    (quest: DailyQuestDef) => {
      const normalized = normalizeQuestState(questState, getLocalDayKey());
      if (normalized.claimedQuests.includes(quest.id)) return;
      if (quest.getCurrent(normalized) < quest.target) return;

      soundEngine.playUnlock();
      const next: DailyQuestProgressState = {
        ...normalized,
        claimedQuests: [...normalized.claimedQuests, quest.id],
      };
      setQuestState(next);
      saveQuestState(next);

      getRaxdevBridge().addDelta({
        raxDiamonds: quest.rewardDiamonds,
        seasonalRxp: quest.rewardRxp,
      });
      setPlayer((prev) => {
        const nextLp = prev.leaguePoints + quest.rewardRxp;
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + quest.rewardRx,
          gems: prev.gems + quest.rewardDiamonds,
          leaguePoints: nextLp,
          leagueTier: getLeagueTierForLp(nextLp),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      const copy = getQuestText(quest, lang);
      const parts = [`+${formatCompact(quest.rewardRx, 0)} mRX`];
      if (quest.rewardDiamonds > 0) parts.push(`+${quest.rewardDiamonds} 💎`);
      parts.push(`+${quest.rewardRxp} RXP`);
      pushToast(copy.title, parts.join(' · '), 'emerald');
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase, questState]
  );

  const handleClaimDailyMaster = useCallback(() => {
    const normalized = normalizeQuestState(questState, getLocalDayKey());
    if (normalized.dailyMasterClaimed || normalized.claimedQuests.length < 4) return;

    soundEngine.playCrate();
    const next: DailyQuestProgressState = {
      ...normalized,
      dailyMasterClaimed: true,
    };
    setQuestState(next);
    saveQuestState(next);

    const scarceBonus = DAILY_MASTER_BONUS.scarceRx ?? 0;
    getRaxdevBridge().addDelta({
      raxDiamonds: DAILY_MASTER_BONUS.rewardDiamonds,
      seasonalRxp: DAILY_MASTER_BONUS.rewardRxp,
    });
    setPlayer((prev) => {
      const nextLp = prev.leaguePoints + DAILY_MASTER_BONUS.rewardRxp;
      const updated: PlayerState = {
        ...prev,
        coins: prev.coins + DAILY_MASTER_BONUS.rewardRx,
        rxCoins: Number((prev.rxCoins + scarceBonus).toFixed(2)),
        totalRxMinted: (prev.totalRxMinted ?? 0) + scarceBonus,
        gems: prev.gems + DAILY_MASTER_BONUS.rewardDiamonds,
        leaguePoints: nextLp,
        leagueTier: getLeagueTierForLp(nextLp),
      };
      pushWalletToSupabase(updated);
      return updated;
    });
    pushToast(
      lang === 'sl' ? 'Dnevni mojstrski bonus!' : 'Daily Master Bonus!',
      `+${formatCompact(DAILY_MASTER_BONUS.rewardRx, 0)} mRX${scarceBonus > 0 ? ` · +${scarceBonus} RX` : ''}${DAILY_MASTER_BONUS.rewardDiamonds > 0 ? ` · +${DAILY_MASTER_BONUS.rewardDiamonds} 💎` : ''}`,
      'amber'
    );
    persistNow();
  }, [lang, persistNow, pushToast, pushWalletToSupabase, questState]);

  const handleClaimAchievement = useCallback(
    (ach: AchievementDef) => {
      const normalized = normalizeQuestState(questState, getLocalDayKey());
      if (normalized.claimedAchievements.includes(ach.id)) return;
      if (ach.getCurrent({ agents, expansion, player }) < ach.target) return;

      soundEngine.playCrate();
      const next: DailyQuestProgressState = {
        ...normalized,
        claimedAchievements: [...normalized.claimedAchievements, ach.id],
      };
      setQuestState(next);
      saveQuestState(next);

      getRaxdevBridge().addDelta({
        raxDiamonds: ach.rewardDiamonds,
        seasonalRxp: ach.rewardRxp,
      });
      setPlayer((prev) => {
        const nextLp = prev.leaguePoints + ach.rewardRxp;
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + ach.rewardRx,
          gems: prev.gems + ach.rewardDiamonds,
          leaguePoints: nextLp,
          leagueTier: getLeagueTierForLp(nextLp),
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      const copy = getQuestText(ach, lang);
      pushToast(
        copy.title,
        `+${formatCompact(ach.rewardRx, 0)} mRX${ach.rewardDiamonds > 0 ? ` · +${ach.rewardDiamonds} 💎` : ''} · +${ach.rewardRxp} RXP`,
        'amber'
      );
      persistNow();
    },
    [agents, expansion, lang, persistNow, player, pushToast, pushWalletToSupabase, questState]
  );

  // RXHQ 2.0: 3-Tier Production Chain, Warehouse & Fleet Delivery Market Handlers
  const handleManualCraft = useCallback(
    (productId: ProductId) => {
      if (!isProductUnlocked(productId, agents, expansion)) return;
      const cap = getWarehouseCapacity(productionState.warehouseLevel, expansion);
      const used = getTotalInventoryCount(productionState.inventory);
      const freeSpace = Math.max(0, cap - used);
      if (freeSpace <= 0) {
        soundEngine.playTap();
        pushToast(
          lang === 'sl' ? 'Skladišče je polno!' : 'Warehouse is full!',
          lang === 'sl'
            ? 'Prodaj zalogo ali razširi kapaciteto skladišča.'
            : 'Sell inventory or upgrade warehouse capacity.',
          'amber'
        );
        return;
      }

      if (!hasRawMaterialsForProduct(productionState.rawInventory, productId, 1)) {
        soundEngine.playTap();
        pushToast(
          lang === 'sl' ? 'Premalo surovin!' : 'Not enough raw materials!',
          lang === 'sl'
            ? 'Naroči surovine ali nadgradi Vzhodno Rafinerijo.'
            : 'Order raw batches or upgrade the East Refinery.',
          'amber'
        );
        return;
      }

      const def = PRODUCT_DEFS[productId];
      let batch = 0;
      let workingRaw = productionState.rawInventory;
      const maxBatch = Math.min(def.manualBatchSize, freeSpace);
      while (batch < maxBatch && hasRawMaterialsForProduct(workingRaw, productId, 1)) {
        workingRaw = consumeRawMaterialsForProduct(workingRaw, productId, 1);
        batch += 1;
      }
      if (batch <= 0) return;

      soundEngine.playTap();
      setProductionState((prev) => {
        const next: ProductionMarketState = {
          ...prev,
          rawInventory: workingRaw,
          inventory: {
            ...prev.inventory,
            [productId]: (prev.inventory[productId] || 0) + batch,
          },
          manualCraftsCount: prev.manualCraftsCount + 1,
        };
        saveProductionMarketState(next);
        return next;
      });
      bumpQuestMetric('tapsToday', 1);
      const leadAgent = def.leadAgents[0] ?? 'scout';
      triggerPulse(
        leadAgent,
        `+${batch} ${getProductLabel(productId, lang)}`,
        def.accent
      );
    },
    [
      agents,
      bumpQuestMetric,
      expansion,
      lang,
      productionState.inventory,
      productionState.rawInventory,
      productionState.warehouseLevel,
      pushToast,
      triggerPulse,
    ]
  );

  const handleSellProduct = useCallback(
    (productId: ProductId, requestedQty?: number) => {
      const owned = Math.floor(productionState.inventory[productId] || 0);
      const qty = requestedQty ? Math.min(owned, Math.max(1, Math.floor(requestedQty))) : owned;
      if (qty <= 0) return;

      const unitPrice = getProductUnitPrice(
        productId,
        rxPerSec,
        productionState.marketMultipliers,
        expansion
      );
      const totalMrx = unitPrice * qty;
      const bonusRxp = Math.max(4, Math.round(qty * 2));
      const label = getProductLabel(productId, lang);

      soundEngine.playCoin();
      if ((expansion.eastWingLevel ?? 0) >= 1) {
        setShuttleLaunchSeq((s) => s + 1);
      }
      setProductionState((prev) => {
        const next: ProductionMarketState = {
          ...prev,
          inventory: {
            ...prev.inventory,
            [productId]: Math.max(0, Math.floor(prev.inventory[productId] || 0) - qty),
          },
          totalSalesRx: prev.totalSalesRx + totalMrx,
          totalUnitsSold: prev.totalUnitsSold + qty,
        };
        saveProductionMarketState(next);
        return next;
      });

      getRaxdevBridge().addDelta({
        seasonalRxp: bonusRxp,
      });
      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, Math.max(2, Math.min(20, qty)));
        const nextLp = prev.leaguePoints + bonusRxp;
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + totalMrx,
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
          leaguePoints: nextLp,
          leagueTier: getLeagueTierForLp(nextLp),
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      pushToast(
        lang === 'sl' ? `Prodano: ${qty}× ${label}` : `Sold: ${qty}× ${label}`,
        `+${formatCompact(totalMrx, 0)} mRX · +${bonusRxp} RXP`,
        'emerald'
      );
      triggerPulse('manager', `+${formatCompact(totalMrx, 0)} mRX`, '#4ADE80');
      appendLocalLog({
        agentId: 'manager',
        title:
          lang === 'sl'
            ? `Borzna prodaja: ${qty}× ${label}`
            : `Spot Sale: ${qty}× ${label}`,
        details:
          lang === 'sl'
            ? `Prodano po tečaju ${formatCompact(unitPrice, 0)} mRX/kos.`
            : `Sold at live spot rate ${formatCompact(unitPrice, 0)} mRX/unit.`,
        rxDelta: totalMrx,
      });
      persistNow();
    },
    [
      appendLocalLog,
      expansion,
      lang,
      persistNow,
      productionState.inventory,
      productionState.marketMultipliers,
      pushToast,
      pushWalletToSupabase,
      rxPerSec,
      triggerPulse,
    ]
  );

  const handleSellAllInventory = useCallback(() => {
    let totalMrx = 0;
    let totalQty = 0;
    for (const id of PRODUCT_ORDER) {
      const qty = Math.floor(productionState.inventory[id] || 0);
      if (qty <= 0) continue;
      const unitPrice = getProductUnitPrice(
        id,
        rxPerSec,
        productionState.marketMultipliers,
        expansion
      );
      totalMrx += unitPrice * qty;
      totalQty += qty;
    }
    if (totalQty <= 0 || totalMrx <= 0) return;

    const bonusRxp = Math.max(8, Math.round(totalQty * 2));
    soundEngine.playCoin();
    if ((expansion.eastWingLevel ?? 0) >= 1) {
      setShuttleLaunchSeq((s) => s + 1);
    }

    setProductionState((prev) => {
      const next: ProductionMarketState = {
        ...prev,
        inventory: {
          ai_chip: 0,
          creative_pack: 0,
          voxel_core: 0,
          quantum_unit: 0,
        },
        totalSalesRx: prev.totalSalesRx + totalMrx,
        totalUnitsSold: prev.totalUnitsSold + totalQty,
      };
      saveProductionMarketState(next);
      return next;
    });

    getRaxdevBridge().addDelta({
      seasonalRxp: bonusRxp,
    });
    setPlayer((prev) => {
      const xpRes = applyXpGain(prev.xp, prev.level, Math.max(4, Math.min(35, totalQty)));
      const nextLp = prev.leaguePoints + bonusRxp;
      const updated: PlayerState = {
        ...prev,
        coins: prev.coins + totalMrx,
        xp: xpRes.xp,
        level: xpRes.level,
        gems: prev.gems + getLevelUpGems(prev.level, xpRes.level),
        leaguePoints: nextLp,
        leagueTier: getLeagueTierForLp(nextLp),
      };
      pushWalletToSupabase(updated);
      return updated;
    });

    pushToast(
      lang === 'sl'
        ? `Razprodano celotno skladišče (${totalQty} kos)`
        : `Sold Entire Warehouse (${totalQty} units)`,
      `+${formatCompact(totalMrx, 0)} mRX · +${bonusRxp} RXP`,
      'emerald'
    );
    triggerPulse('manager', `+${formatCompact(totalMrx, 0)} mRX`, '#4ADE80');
    appendLocalLog({
      agentId: 'manager',
      title:
        lang === 'sl'
          ? `Skupna prodaja zaloge (${totalQty} kos)`
          : `Bulk Warehouse Sale (${totalQty} units)`,
      details:
        lang === 'sl'
          ? 'Celotna zaloga produktov je bila unovčena po trenutnih tržnih cenah.'
          : 'All stocked products were liquidated at live spot market prices.',
      rxDelta: totalMrx,
    });
    persistNow();
  }, [
    appendLocalLog,
    expansion,
    lang,
    persistNow,
    productionState.inventory,
    productionState.marketMultipliers,
    pushToast,
    pushWalletToSupabase,
    rxPerSec,
    triggerPulse,
  ]);

  const handleShipOrder = useCallback(
    (order: CustomerOrder) => {
      if (!canFulfillOrder(order, productionState.inventory)) return;

      const busyVehicleIds = new Set(productionState.activeDeliveries.map((d) => d.vehicleId));
      const idleVehicles = productionState.fleet.filter((v) => !busyVehicleIds.has(v.id));
      if (idleVehicles.length === 0) {
        pushToast(
          lang === 'sl' ? 'Vsa vozila so na poti!' : 'All vehicles are en route!',
          lang === 'sl'
            ? 'Počakaj na zaključek dostave ali kupi dodatno vozilo v floti.'
            : 'Wait for a delivery to finish or buy another fleet vehicle.',
          'amber'
        );
        return;
      }

      const shippedUnits = order.items.reduce((sum, item) => sum + item.qty, 0);
      // Pick the fastest idle vehicle with sufficient capacity, or the highest-capacity idle vehicle
      const sortedIdle = [...idleVehicles].sort(
        (a, b) => FLEET_VEHICLE_CONFIGS[b.type].payoutBonusPct - FLEET_VEHICLE_CONFIGS[a.type].payoutBonusPct
      );
      const chosenVehicle =
        sortedIdle.find((v) => FLEET_VEHICLE_CONFIGS[v.type].capacity >= shippedUnits) ??
        sortedIdle[0];
      const vehCfg = FLEET_VEHICLE_CONFIGS[chosenVehicle.type];

      const payoutMrx = getOrderPayoutRx(
        order,
        rxPerSec,
        productionState.marketMultipliers,
        expansion,
        vehCfg.payoutBonusPct
      );
      const rd = getResearchBonuses(expansion.research.completed);
      const tripSec = Math.max(12, Math.round(vehCfg.tripSeconds / rd.fleetSpeedMultiplier));
      const now = Date.now();
      const buyerName = lang === 'sl' ? order.buyerSl : order.buyerEn;
      const scarceRxBonus =
        (order.rewardScarceRx ?? 0) +
        ((expansion.megaprojectStage ?? 0) >= 4 && shippedUnits >= 10 ? 1 : 0);

      const delivery: ActiveDelivery = {
        id: `del-${now}-${Math.random().toString(36).slice(2, 5)}`,
        vehicleId: chosenVehicle.id,
        vehicleType: chosenVehicle.type,
        buyerLabel: buyerName,
        startedAt: now,
        endsAt: now + tripSec * 1000,
        payoutMrx,
        payoutScarceRx: scarceRxBonus,
        rewardRxp: order.rewardRxp,
        rewardDiamonds: order.rewardDiamonds,
        unitCount: shippedUnits,
      };

      soundEngine.playDelivery();
      if ((expansion.eastWingLevel ?? 0) >= 1) {
        setShuttleLaunchSeq((s) => s + 1);
      }

      setProductionState((prev) => {
        const nextInv = { ...prev.inventory };
        for (const item of order.items) {
          nextInv[item.productId] = Math.max(
            0,
            Math.floor(nextInv[item.productId] || 0) - item.qty
          );
        }
        const replacement = generateCustomerOrder(
          agents,
          expansion,
          prev.ordersShipped + prev.activeDeliveries.length + 1
        );
        const nextOrders = prev.orders.map((existing) =>
          existing.id === order.id ? replacement : existing
        );
        const next: ProductionMarketState = {
          ...prev,
          inventory: nextInv,
          orders: nextOrders,
          activeDeliveries: [...prev.activeDeliveries, delivery],
        };
        saveProductionMarketState(next);
        return next;
      });

      pushToast(
        lang === 'sl' ? `Dostava na poti: ${buyerName}` : `Shipment Dispatched: ${buyerName}`,
        `${lang === 'sl' ? vehCfg.nameSl : vehCfg.nameEn} · ${tripSec}s → +${formatCompact(payoutMrx, 0)} mRX${scarceRxBonus > 0 ? ` +${scarceRxBonus} RX` : ''}`,
        'amber'
      );
      triggerPulse(
        'closer',
        `${tripSec}s · +${formatCompact(payoutMrx, 0)} mRX`,
        '#F5B951'
      );
      appendLocalLog({
        agentId: 'closer',
        title:
          lang === 'sl'
            ? `B2B dostava: ${buyerName}`
            : `B2B Dispatch: ${buyerName}`,
        details: `${lang === 'sl' ? vehCfg.nameSl : vehCfg.nameEn} (${shippedUnits} kosov, ${tripSec}s)`,
      });
      bumpQuestMetric('standupOrApprovalToday', 1);
      persistNow();
    },
    [
      agents,
      appendLocalLog,
      bumpQuestMetric,
      expansion,
      lang,
      persistNow,
      productionState.activeDeliveries,
      productionState.fleet,
      productionState.inventory,
      productionState.marketMultipliers,
      pushToast,
      rxPerSec,
      triggerPulse,
    ]
  );

  const handleRefreshOrders = useCallback(() => {
    soundEngine.playTap();
    setProductionState((prev) => {
      const next: ProductionMarketState = {
        ...prev,
        orders: [
          generateCustomerOrder(agents, expansion, 1),
          generateCustomerOrder(agents, expansion, 2),
          generateCustomerOrder(agents, expansion, 3),
        ],
      };
      saveProductionMarketState(next);
      return next;
    });
    pushToast(
      lang === 'sl' ? 'Nova naročila strank!' : 'Fresh Buyer Orders!',
      lang === 'sl'
        ? 'Trgovci so posodobili 3 aktivne B2B pogodbe.'
        : '3 new B2B purchase orders are ready.',
      'neutral'
    );
  }, [agents, expansion, lang, pushToast]);

  const handleUpgradeWarehouse = useCallback(() => {
    if (productionState.warehouseLevel >= 15) return;
    const cost = getWarehouseUpgradeCost(productionState.warehouseLevel);
    if (player.coins < cost) return;

    const nextLevel = productionState.warehouseLevel + 1;
    const nextCap = getWarehouseCapacity(nextLevel, expansion);
    soundEngine.playUpgrade();

    setPlayer((prev) => {
      const updated: PlayerState = {
        ...prev,
        coins: Math.max(0, prev.coins - cost),
      };
      pushWalletToSupabase(updated);
      return updated;
    });
    setProductionState((prev) => {
      const next: ProductionMarketState = {
        ...prev,
        warehouseLevel: nextLevel,
      };
      saveProductionMarketState(next);
      return next;
    });

    pushToast(
      lang === 'sl'
        ? `Skladišče nadgrajeno na Lv.${nextLevel}`
        : `Warehouse Upgraded to Lv.${nextLevel}`,
      lang === 'sl'
        ? `Nova kapaciteta: ${nextCap} kosov (+35 mest)`
        : `New capacity: ${nextCap} units (+35 slots)`,
      'amber'
    );
    triggerPulse('sparky', `Lv.${nextLevel} · ${nextCap} 📦`, '#FBBF24');
    bumpQuestMetric('upgradesToday', 1);
    persistNow();
  }, [
    bumpQuestMetric,
    expansion,
    lang,
    persistNow,
    player.coins,
    productionState.warehouseLevel,
    pushToast,
    pushWalletToSupabase,
    triggerPulse,
  ]);

  const handleClaimOnboardingStep = useCallback(
    (reward: OnboardingStepReward) => {
      setPlayer((prev) => {
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + reward.rewardMrx,
          rxCoins: (prev.rxCoins ?? 0) + reward.rewardRx,
          gems: prev.gems + reward.rewardGems,
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      const parts: string[] = [];
      if (reward.rewardMrx > 0) parts.push(`+${reward.rewardMrx} mRX`);
      if (reward.rewardRx > 0) parts.push(`+${reward.rewardRx} RX`);
      if (reward.rewardGems > 0) parts.push(`+${reward.rewardGems} 💎`);
      pushToast(
        lang === 'sl' ? 'Vodnik · Korak zaključen!' : 'Guide · Step Completed!',
        `${lang === 'sl' ? reward.titleSl : reward.titleEn} · ${parts.join(' ')}`,
        'emerald'
      );
      triggerPulse('scout', parts.join(' '), '#4ADE80');
      persistNow();
    },
    [lang, persistNow, pushToast, pushWalletToSupabase, triggerPulse]
  );

  const handleSelectTab = (tab: Exclude<DrawerTab, null>) => {
    soundEngine.playTap();
    setActiveTab((prev) => (prev === tab ? null : tab));
    setSelectedAgentId(null);
  };

  useEffect(() => {
    document.documentElement.dataset.rxaccent = bridgeState.activePortalTheme;
  }, [bridgeState.activePortalTheme]);

  const rootThemeBgClass =
    bridgeState.activePortalTheme === 'oled_black'
      ? 'bg-black'
      : bridgeState.activePortalTheme === 'emerald_matrix'
        ? 'bg-[#030d08]'
        : bridgeState.activePortalTheme === 'cyber_cobalt'
          ? 'bg-[#040b16]'
          : 'bg-black';

  return (
    <div
      className={`relative w-screen h-screen ${rootThemeBgClass} text-[#FAF9F5] overflow-hidden transition-colors`}
    >
      {/* Top OLED HUD Bar */}
      {!cinemaMode && (
        <TopHudBar
          t={t}
          lang={lang}
          player={player}
          energy={bridgeState.energy}
          maxEnergy={bridgeState.maxEnergy}
          rxPerSec={rxPerSec}
          powerGrid={powerGrid}
          activeBuildCount={activeBuildJobs.length}
          maxBuildCrews={maxBuildCrews}
          nextBuildRemainingSec={nextBuildRemainingSec}
          isLiveMode={isLiveMode}
          authUser={authUser}
          activeTheme={bridgeState.activePortalTheme}
          equippedBadge={bridgeState.equippedBadge}
          muted={muted}
          musicEnabled={musicEnabled}
          googlePortalOpen={showGooglePortal}
          onToggleLang={handleToggleLang}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onOpenExchange={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowExchangeModal(true);
          }}
          onOpenExpansion={() => {
            soundEngine.playTap();
            setSelectedAgentId(null);
            setActiveTab('expansion');
          }}
          onOpenShop={() => {
            soundEngine.playTap();
            setSelectedAgentId(null);
            setActiveTab('shop');
          }}
          onOpenLeague={() => {
            soundEngine.playTap();
            setSelectedAgentId(null);
            setActiveTab('league');
          }}
          onOpenPocketOs={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowStage2Modal(false);
            setShowGooglePortal(false);
            setShowPocketOs(true);
          }}
          onOpenGooglePortal={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowStage2Modal(false);
            setShowPocketOs(false);
            setShowGooglePortal(true);
          }}
          onOpenRobotStudio={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowStage2Modal(false);
            setShowRobotStudio(true);
          }}
          onOpenStage2={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowStage2Modal(true);
          }}
          onOpenWelcome={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowWelcomePage(true);
          }}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />
      )}

      {/* Main Full-Viewport 60 FPS Multi-Room 3D RXHQ Headquarters (unmounted when 3D Studio or Welcome 3D Stage is open to keep 1 WebGL context) */}
      <Suspense fallback={null}>
        <main className="w-full h-full">
          {!showRobotStudio && !showWelcomePage && !gl3d.ok && <Office3DWait lang={lang} />}
          {!showRobotStudio && !showWelcomePage && gl3d.ok && (
          <RxHqOffice3D
            key={`gl-${gl3d.epoch}`}
            agents={agents}
            agentLabels={{
              scout: t.agents.scout.name,
              oracle: t.agents.oracle.name,
              manager: t.agents.manager.name,
              closer: t.agents.closer.name,
              sparky: t.agents.sparky.name,
              creator: t.agents.creator.name,
            }}
            lang={lang}
            coins={player.coins}
            rxPerSec={rxPerSec}
            expansion={expansion}
            nowMs={nowMs}
            miniRobotsCount={expansion.miniRobotsBuilt}
            prestigeCount={expansion.prestigeCount}
            selectedAgentId={selectedAgentId}
            pendingApprovalsCount={pendingApprovalsCount}
            isOverdriveActive={isOverdriveActive}
            goldenCrate={goldenCrate}
            goldenDroneActive={goldenDroneActive}
            vipContract={vipContract}
            cinemaMode={cinemaMode}
            pulseEvent={pulseEvent}
            resetViewLabel={t.canvasHints.resetView}
            unlockLabel={t.canvasHints.unlockAt}
            goldenCrateLabel={t.canvasHints.goldenCrate}
            innerCoreMode={innerCoreMode}
            equippedRxdev1Skin={bridgeState.equippedRxdev1Skin}
            dailyMeetingClaimed={dailyMeetingClaimed}
            warehouseFillRatio={warehouseFillRatio}
            shuttleLaunchSeq={shuttleLaunchSeq}
            activeDeliveriesCount={activeDeliveriesCount}
            activeDroneDeliveriesCount={activeDroneDeliveriesCount}
            onClaimDailyMeetingBonus={handleClaimDailyMeetingBonus}
            onChangeInnerCoreMode={handleChangeInnerCoreMode}
            onOpenRobotStudio={() => {
              setActiveTab(null);
              setSelectedAgentId(null);
              setShowStage2Modal(false);
              setShowRobotStudio(true);
            }}
            onOpenExpansion={(zone) => {
              setSelectedAgentId(null);
              setFocusedExpansionZone(zone ?? null);
              setActiveTab('expansion');
            }}
            onClaimGoldenDrone={handleClaimGoldenDrone}
            onCompleteVipContract={handleCompleteVipContract}
            onToggleCinemaMode={() => {
              setCinemaMode((prev) => {
                const next = !prev;
                if (next) {
                  setActiveTab(null);
                  setSelectedAgentId(null);
                }
                return next;
              });
            }}
            onSelectAgent={(id) => {
              setSelectedAgentId(id);
              if (id) setActiveTab(null);
            }}
            onTapAgent={handleTapAgent}
            onCollectCrate={handleCollectCrate}
          />
        )}
      </main>

      {/* Persistent Live In-Game RXDEV1 Guide Robot Assistant */}
      {!cinemaMode && !showWelcomePage && !showRobotStudio && (
          <RxGuideAssistant
            hidden={
              showPocketOs ||
              showGooglePortal ||
              showStage2Modal ||
              showExchangeModal ||
              showFounderMigration ||
              Boolean(selectedAgentId) ||
              Boolean(activeTab)
            }
            lang={lang}
            t={t}
            player={player}
            agents={agents}
            expansion={expansion}
            bridgeState={bridgeState}
            productionState={productionState}
            powerGrid={powerGrid}
            innerCoreMode={innerCoreMode}
            rxPerSec={rxPerSec}
            lpPerSec={lpPerSec}
            isOverdriveActive={isOverdriveActive}
            pendingApprovalsCount={pendingApprovalsCount}
            readyOrdersCount={readyOrdersCount}
            claimableQuestsCount={claimableQuestsCount}
            canClaimStreak={canClaimStreak}
            goldenCrate={goldenCrate}
            goldenDroneActive={goldenDroneActive}
            vipContract={vipContract}
            onSelectTab={handleSelectTab}
            onSelectAgent={(id) => {
              setActiveTab(null);
              setSelectedAgentId(id);
            }}
            onTriggerOverdrive={handleTriggerOverdrive}
            onOpenPocketOs={() => {
              soundEngine.playTap();
              setShowPocketOs(true);
            }}
            onOpenExchange={() => {
              soundEngine.playTap();
              setShowExchangeModal(true);
            }}
            onClaimOnboardingStep={handleClaimOnboardingStep}
          />
        )}

      {/* Selected Workstation Inspector */}
      {!cinemaMode && selectedAgentId && !activeTab && (
        <WorkstationInspector
          agentId={selectedAgentId}
          agents={agents}
          bridgeState={bridgeState}
          lang={lang}
          coins={player.coins}
          managerMultiplier={managerMultiplier}
          isOverdriveActive={isOverdriveActive}
          innerCoreMode={innerCoreMode}
          t={t}
          onUpgrade={handleUpgradeAgent}
          onUnlock={handleUnlockAgent}
          onTapBoost={handleTapAgent}
          onOpenPocketOs={() => {
            setSelectedAgentId(null);
            setShowPocketOs(true);
          }}
          onOpenShop={() => {
            setSelectedAgentId(null);
            setActiveTab('shop');
          }}
          onClose={() => setSelectedAgentId(null)}
        />
      )}

      {/* Slide-Up Command Drawer */}
      {activeTab && (
        <CommandDrawer
          tab={activeTab}
          lang={lang}
          t={t}
          player={player}
          playerUsername={authUser?.username || 'RAX_Commander'}
          agents={agents}
          expansion={expansion}
          bridgeState={bridgeState}
          powerGrid={powerGrid}
          activeTheme={bridgeState.activePortalTheme}
          innerCoreMode={innerCoreMode}
          canClaimStreak={canClaimStreak}
          saveSlots={saveSlots}
          managerMultiplier={managerMultiplier}
          isOverdriveActive={isOverdriveActive}
          isLiveMode={isLiveMode}
          syncMode={syncMode}
          approvals={activeApprovals}
          logs={combinedLogs}
          isRefreshing={isRefreshing}
          onClose={() => setActiveTab(null)}
          onOpenExchange={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setShowExchangeModal(true);
          }}
          onOpenStage2={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setShowStage2Modal(true);
          }}
          onSelectAgent={(id) => setSelectedAgentId(id)}
          onUpgradeAgent={handleUpgradeAgent}
          onUnlockAgent={handleUnlockAgent}
          onClaimVault={handleClaimVault}
          onApproveItem={handleApproveItem}
          onRejectItem={handleRejectItem}
          onRefreshApprovals={handleRefreshApprovals}
          onGenerateSimProposal={handleGenerateSimProposal}
          onClaimDailyStreak={handleClaimDailyStreak}
          onBuyOrEquipShopItem={handleBuyOrEquipShopItem}
          onSaveToSlot={handleSaveToSlot}
          onLoadFromSlot={handleLoadFromSlot}
          onExpansionAction={handleExpansionAction}
          onSpeedUpConstruction={handleSpeedUpConstruction}
          onSpeedUpJob={handleSpeedUpJob}
          onPrestigeReset={handlePrestigeReset}
          onClaimSeasonMilestone={handleClaimSeasonMilestone}
          nowMs={nowMs}
          focusedExpansionZone={focusedExpansionZone}
          questState={questState}
          onClaimDailyQuest={handleClaimDailyQuest}
          onClaimDailyMaster={handleClaimDailyMaster}
          onClaimAchievement={handleClaimAchievement}
          rxPerSec={rxPerSec}
          productionState={productionState}
          readyOrdersCount={readyOrdersCount}
          onManualCraft={handleManualCraft}
          onSellProduct={handleSellProduct}
          onSellAllInventory={handleSellAllInventory}
          onShipOrder={handleShipOrder}
          onRefreshOrders={handleRefreshOrders}
          onUpgradeWarehouse={handleUpgradeWarehouse}
          onOrderRawBatch={handleOrderRawBatch}
          onBuyFleetVehicle={handleBuyFleetVehicle}
          onStartResearch={handleStartResearch}
          onSwitchTab={(nextTab) => {
            soundEngine.playTap();
            setActiveTab(nextTab);
          }}
          onLaunchShuttle={() => {
            soundEngine.playCrate();
            setShuttleLaunchSeq((s) => s + 1);
            setActiveTab(null);
            pushToast(
              lang === 'sl' ? 'Tovorna ladja vzleta!' : 'Cargo Shuttle Launching!',
              lang === 'sl'
                ? 'Poglej na desni logistični terminal.'
                : 'Watch the East Logistics Terminal pad.',
              'amber'
            );
          }}
        />
      )}

      {/* RXHQ 3.0: RX Menjalnica Modal (1,000 mRX = 1 RX & 10 RX = 1 💎 RAX Diamond) */}
      {showExchangeModal && (
        <RxExchangeModal
          lang={lang}
          mRxCoins={player.coins}
          rxCoins={player.rxCoins}
          gems={player.gems}
          rxLeftToday={getRaxdevBridge().getWalletLimits()?.rxLeftToday ?? null}
          totalRxMinted={player.totalRxMinted ?? 0}
          history={player.exchangeHistory ?? []}
          onConvertMrxToRx={handleConvertMrxToRx}
          onConvertRxToDiamonds={handleConvertRxToDiamonds}
          onClose={() => setShowExchangeModal(false)}
        />
      )}

      {/* RXHQ 2.0: 1-Time Founder 1.0 Save Migration Celebration Modal */}
      {showFounderMigration && !showWelcomePage && (
        <FounderMigrationModal
          lang={lang}
          preservedDiamonds={player.gems}
          onDismiss={() => setShowFounderMigration(false)}
        />
      )}

      {/* Stage 2 Supabase Anti-Cheat SQL & GitHub Pages Export Modal */}
      {showStage2Modal && (
        <Suspense fallback={null}>
          <Stage2DeployModal
            t={t}
            syncMode={syncMode}
            userId={authUser?.id ?? null}
            onClose={() => setShowStage2Modal(false)}
            onNotify={pushToast}
          />
        </Suspense>
      )}

      {/* Korak 1 & 3: Unified Google Pocket OS + Shop + Offline RXDEV1 Modal */}
      {showPocketOs && (
        <PocketOsModal
          lang={lang}
          authUser={authUser}
          coins={player.coins}
          rxCoins={player.rxCoins}
          gems={player.gems}
          seasonalRxp={player.leaguePoints}
          canClaimStreak={canClaimStreak}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onRedeemReward={(reward) => {
            setPlayer((prev) => {
              const updated = {
                ...prev,
                coins: prev.coins + (reward.mRx ?? 0),
                rxCoins: Number((prev.rxCoins + (reward.rx ?? 0)).toFixed(2)),
                gems: prev.gems + (reward.diamonds ?? 0),
              };
              pushWalletToSupabase(updated);
              return updated;
            });
            const parts: string[] = [];
            if (reward.mRx) parts.push(`+${reward.mRx} mRX`);
            if (reward.rx) parts.push(`+${reward.rx} RX`);
            if (reward.diamonds) parts.push(`+${reward.diamonds} 💎`);
            if (reward.energy) parts.push(`+${reward.energy} ⚡`);
            pushToast(`Koda ${reward.code}`, parts.join(' · '), 'emerald');
          }}
          onClaimDailyStreak={handleClaimDailyStreak}
          onBuyOrEquipShopItem={handleBuyOrEquipShopItem}
          onOpenExchange={() => {
            soundEngine.playTap();
            setShowPocketOs(false);
            setShowExchangeModal(true);
          }}
          onClose={() => setShowPocketOs(false)}
        />
      )}

      {vipDroneOpen && (
        <VipDroneModal
          lang={lang}
          mrxLabel={`${formatCompact(getVipDroneMrx(), 1)} mRX`}
          energy={VIP_DRONE_ENERGY}
          diamondAvailable={(getRaxdevBridge().getWalletLimits()?.gemsLeftToday ?? 1) > 0}
          onTakeBasic={() => handleVipDroneReward(false)}
          onAdCompleted={() => handleVipDroneReward(true)}
        />
      )}

      {/* Signature RAXDEV "G" Google Account + Dual Wallet + 1-Click RX Portal + Embedded Pocket OS Window */}
      {showGooglePortal && (
        <GooglePortalModal
          lang={lang}
          authUser={authUser}
          mRxCoins={player.coins}
          rxCoins={player.rxCoins}
          gems={player.gems}
          seasonalRxp={player.leaguePoints}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenExchange={() => {
            soundEngine.playTap();
            setShowWelcomePage(false);
            setShowExchangeModal(true);
          }}
          onOpenFullPocketOs={() => {
            soundEngine.playTap();
            setShowWelcomePage(false);
            setShowPocketOs(true);
          }}
          onOpenShop={() => {
            soundEngine.playTap();
            setShowWelcomePage(false);
            setSelectedAgentId(null);
            setActiveTab('shop');
          }}
          onRedeemReward={(reward) => {
            setPlayer((prev) => {
              const updated = {
                ...prev,
                coins: prev.coins + (reward.mRx ?? 0),
                rxCoins: Number((prev.rxCoins + (reward.rx ?? 0)).toFixed(2)),
                gems: prev.gems + (reward.diamonds ?? 0),
              };
              pushWalletToSupabase(updated);
              return updated;
            });
            const parts: string[] = [];
            if (reward.mRx) parts.push(`+${reward.mRx} mRX`);
            if (reward.rx) parts.push(`+${reward.rx} RX`);
            if (reward.diamonds) parts.push(`+${reward.diamonds} 💎`);
            if (reward.energy) parts.push(`+${reward.energy} ⚡`);
            pushToast(`Koda ${reward.code}`, parts.join(' · '), 'emerald');
          }}
          onClose={() => setShowGooglePortal(false)}
        />
      )}

      {/* Korak 1: Interactive 360° 3D RX Voxel Hero Robot Studio */}
      {showRobotStudio && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 text-emerald-400 text-xs font-mono tracking-wider">
              {lang === 'sl' ? 'Nalagam 3D studio robotkov …' : 'Loading 3D Robot Studio …'}
            </div>
          }
        >
          <RxRobotStudio3D
            key={`gl-${gl3d.epoch}`}
            t={t}
            lang={lang}
            initialAgentId={selectedAgentId ?? 'scout'}
            innerCoreMode={innerCoreMode}
            onChangeInnerCoreMode={handleChangeInnerCoreMode}
            onClose={() => setShowRobotStudio(false)}
          />
        </Suspense>
      )}
      </Suspense>

      {/* Korak 8A: RXHQ Welcome Showcase Landing View */}
      {showWelcomePage && (
        <WelcomeLandingView
          lang={lang}
          t={t}
          player={player}
          agents={agents}
          authUser={authUser}
          rxPerSec={rxPerSec}
          miniRobotsCount={expansion.miniRobotsBuilt}
          innerCoreMode={innerCoreMode}
          skipOnNextVisit={skipWelcomeOnNextVisit}
          onToggleSkipOnNextVisit={(skip) => {
            setSkipWelcomeOnNextVisit(skip);
            try {
              localStorage.setItem('rxhq_welcome_skip_v1', skip ? '1' : '0');
            } catch {
              // ignore storage errors
            }
          }}
          onToggleLang={handleToggleLang}
          googlePortalOpen={showGooglePortal}
          onOpenGooglePortal={() => {
            soundEngine.playTap();
            setShowGooglePortal(true);
          }}
          onEnterHq={(focusAgentId) => {
            soundEngine.playTap();
            setShowWelcomePage(false);
            if (focusAgentId) {
              setActiveTab(null);
              setSelectedAgentId(focusAgentId);
            }
          }}
        />
      )}

      {/* Korak 7: Welcome Back Offline Earnings Vault Modal */}
      {!showWelcomePage && !cinemaMode && welcomeBackAwaySec > 0 && player.offlineVaultRx >= 10 && (
        <WelcomeBackModal
          lang={lang}
          awaySeconds={welcomeBackAwaySec}
          vaultRx={player.offlineVaultRx}
          vaultLp={player.offlineVaultLp}
          canUseTurbo={true}
          onClaimStandard={() => {
            setWelcomeBackAwaySec(0);
            void handleClaimVault(false);
          }}
          onClaimTurbo={() => {
            setWelcomeBackAwaySec(0);
            void handleClaimVault(true);
          }}
          onClose={() => setWelcomeBackAwaySec(0)}
        />
      )}

      {/* Poročilo robotkov: dnevna nagrada za aktivnost v vseh RAXDEV igrah */}
      <ActivityReport
        lang={lang}
        signedIn={Boolean(authUser)}
        canPopUp={!showWelcomePage && !cinemaMode && !showRobotStudio && !(welcomeBackAwaySec > 0 && player.offlineVaultRx >= 10)}
        onReward={(mrx) => {
          setPlayer((prev) => ({ ...prev, coins: prev.coins + mrx }));
          pushToast(lang === 'sl' ? 'Nagrada za aktivnost' : 'Activity reward', `+${mrx} mRX`);
        }}
        onSignIn={() => void getRaxdevBridge().signInWithGoogle()}
      />

      {/* Bottom Ergonomic Command Dock (hidden in Cinema Mode) */}
      {!cinemaMode && (
        <BottomCommandDock
          t={t}
          lang={lang}
          activeTab={activeTab}
          activeTheme={bridgeState.activePortalTheme}
          pendingApprovalsCount={pendingApprovalsCount}
          readyOrdersCount={readyOrdersCount}
          claimableQuestsCount={claimableQuestsCount}
          hasOfflineVault={player.offlineVaultRx >= 1}
          canClaimStreak={canClaimStreak}
          canExpandHighlight={canExpandHighlight}
          overdriveSecondsLeft={overdriveSecondsLeft}
          energy={bridgeState.energy}
          onSelectTab={handleSelectTab}
          onTriggerOverdrive={handleTriggerOverdrive}
        />
      )}

      {/* Toast Feedback Stack */}
      <ToastStack toasts={toasts} />
      {import.meta.env.VITE_RX_THEME_TEST ? <ThemeTestStrip lang={lang} /> : null}
    </div>
  );
}
