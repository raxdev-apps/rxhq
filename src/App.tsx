import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomCommandDock } from './components/BottomCommandDock';
import { type CanvasPulseEvent } from './components/IsometricWorkshopCanvas';
import type { VipFlashContract } from './components/RxHqOffice3D';
import { ToastStack } from './components/ToastStack';
import { TopHudBar } from './components/TopHudBar';
import { WelcomeBackModal } from './components/WelcomeBackModal';
import { WorkstationInspector } from './components/WorkstationInspector';

const loadRxHqOffice3D = () =>
  import('./components/RxHqOffice3D').then((m) => ({ default: m.RxHqOffice3D }));
const RxHqOffice3D = lazy(loadRxHqOffice3D);
const RxRobotStudio3D = lazy(() =>
  import('./components/RxRobotStudio3D').then((m) => ({ default: m.RxRobotStudio3D }))
);
const CommandDrawer = lazy(() =>
  import('./components/CommandDrawer').then((m) => ({ default: m.CommandDrawer }))
);
const Stage2DeployModal = lazy(() =>
  import('./components/Stage2DeployModal').then((m) => ({ default: m.Stage2DeployModal }))
);
const PocketOsModal = lazy(() =>
  import('./components/PocketOsModal').then((m) => ({ default: m.PocketOsModal }))
);
const WelcomeLandingView = lazy(() =>
  import('./components/WelcomeLandingView').then((m) => ({ default: m.WelcomeLandingView }))
);
import type { ExpansionAction } from './components/ExpansionPanel';
import type { SaveSlotSummary } from './components/RaxdevShopPanel';
import {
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
  getExpansionGlobalMultiplier,
  getMiniRobotRatePerMin,
  getNextPrestigeMultiplier,
  getPrestigeDiamondReward,
  getScaledCost,
  getSeasonCountdown,
  getSpatialWingUpgradeCost,
  normalizeExpansionState,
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
  MARKET_SHIFT_INTERVAL_MS,
  PRODUCT_DEFS,
  PRODUCT_ORDER,
  canFulfillOrder,
  generateCustomerOrder,
  getOrderPayoutRx,
  getProductLabel,
  getProductRatePerMin,
  getProductUnitPrice,
  getTotalInventoryCount,
  getWarehouseCapacity,
  getWarehouseUpgradeCost,
  isProductUnlocked,
  loadProductionMarketState,
  rollMarketMultipliers,
  saveProductionMarketState,
  type CustomerOrder,
  type ProductId,
  type ProductionMarketState,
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
import { soundEngine } from './services/sound';
import {
  getSavedInnerCoreMode,
  saveInnerCoreMode,
  type InnerCoreColorMode,
} from './utils/innerCoreMode';
import {
  extractAuthUser,
  fetchRemoteApprovals,
  fetchRemoteLogs,
  fetchRemoteProfile,
  fetchWeeklyPrizePool,
  getSupabaseClient,
  rpcBootstrapPlayer,
  rpcCollectOfflineEarnings,
  rpcResolveApproval,
  rpcUnlockAgent,
  rpcUpgradeAgent,
  signInWithGoogleOAuth,
  signOutSupabase,
  syncRemoteProfile,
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
  WeeklyPoolData,
} from './types/bothq';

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
        rewardGems: 1,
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
        rewardGems: 1,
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
      rewardGems: 1,
      status: 'pending',
      createdAt: new Date(now - 14 * 60_000).toISOString(),
      source: 'simulation',
    },
    {
      id: 'sim-app-2',
      agentId: 'creator',
      title: 'Objavi dnevni izziv za dodatne RX kovance',
      details:
        'Creator je pripravil osnutek dnevne naloge za uporabnike portala, ki poveča tedensko aktivnost v ligi.',
      rewardRx: 65,
      rewardLp: 35,
      rewardGems: 1,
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
      title: 'Optimiziraj tedenski nagradni cikel lige',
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
      details: 'Nova neobvezna naloga polni skupni tedenski sklad (40 % za igralce) brez vložkov.',
      rx: 80,
      lp: 40,
    },
  ],
  en: [
    {
      title: 'Optimize Weekly League Summary',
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

function loadInitialState(lang: Lang): PersistedState & { offlineAwaySec: number } {
  const defaultAgents = createInitialAgents();
  const defaultPlayer = createInitialPlayer();
  const defaultExpansion = createInitialExpansionState();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        player: { ...defaultPlayer, offlineVaultRx: 32, offlineVaultLp: 8 },
        agents: defaultAgents,
        expansion: defaultExpansion,
        simApprovals: createInitialSimApprovals(lang),
        localLogs: createInitialLogs(lang),
        offlineAwaySec: 0,
      };
    }

    const parsed = JSON.parse(raw) as Partial<PersistedState>;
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
    };

    // Calculate real offline earnings since lastCollectedAt (capped by Manager capacity)
    const now = Date.now();
    const elapsedSec = Math.max(0, (now - (savedPlayer.lastCollectedAt || now)) / 1000);
    let offlineAwaySec = 0;
    if (elapsedSec >= 15) {
      const capSec = getOfflineCapSeconds(agents);
      const effectiveSec = Math.min(elapsedSec, capSec);
      const expMult = getExpansionGlobalMultiplier(expansion).total;
      const { rxPerSec, lpPerSec } = getTotalProduction(agents, false, [], false, expMult);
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
    };
  } catch {
    return {
      player: defaultPlayer,
      agents: defaultAgents,
      expansion: defaultExpansion,
      simApprovals: createInitialSimApprovals(lang),
      localLogs: createInitialLogs(lang),
      offlineAwaySec: 0,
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
  const [weeklyPool, setWeeklyPool] = useState<WeeklyPoolData | null>(null);
  const [showStage2Modal, setShowStage2Modal] = useState(false);
  const [showRobotStudio, setShowRobotStudio] = useState(false);
  const [showPocketOs, setShowPocketOs] = useState(false);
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

  const warehouseFillRatio = useMemo(() => {
    const used = getTotalInventoryCount(productionState.inventory);
    const cap = Math.max(1, getWarehouseCapacity(productionState.warehouseLevel, expansion));
    return Math.min(1, used / cap);
  }, [productionState.inventory, productionState.warehouseLevel, expansion]);

  const canExpandHighlight = useMemo(() => {
    const westCost = getSpatialWingUpgradeCost('westWing', expansion.westWingLevel ?? 0);
    const eastCost = getSpatialWingUpgradeCost('eastWing', expansion.eastWingLevel ?? 0);
    const skyCost = getSpatialWingUpgradeCost('skyDeck', expansion.skyDeckLevel ?? 0);
    if (
      (westCost !== null && player.coins >= westCost) ||
      (eastCost !== null && player.coins >= eastCost) ||
      (skyCost !== null && player.coins >= skyCost)
    ) {
      return true;
    }
    if (!expansion.skyscraperUnlocked) {
      return canUnlockSkyscraper(agents).ready && player.coins >= PHASE_COSTS.skyscraperUnlock;
    }
    if (!expansion.factoryUnlocked) {
      return canUnlockFactory(expansion).ready && player.coins >= PHASE_COSTS.factoryUnlock;
    }
    if (!expansion.campusUnlocked) {
      return canUnlockCampus(expansion).ready && player.coins >= PHASE_COSTS.campusUnlock;
    }
    return player.coins >= PHASE_COSTS.prestigeMinCoins;
  }, [agents, expansion, player.coins]);

  const { rxPerSec, lpPerSec, managerMultiplier } = useMemo(
    () =>
      getTotalProduction(
        agents,
        isOverdriveActive,
        bridgeState.ownedShopItems,
        isShopBoosterActive,
        expansionMult.total
      ),
    [
      agents,
      isOverdriveActive,
      bridgeState.ownedShopItems,
      isShopBoosterActive,
      expansionMult.total,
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

  // Core 250ms Economy Tick + Phase 3 Mini-Robot Factory Production
  useEffect(() => {
    const dt = 0.25;
    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const expSnap = latestStateRef.current.expansion;

      // Auto-complete finished 3D North Campus constructions
      const activeMap = expSnap.activeConstructions;
      if (activeMap) {
        const finishedZones = (['skyscraper', 'factory', 'campus'] as const).filter((z) => {
          const item = activeMap[z];
          return Boolean(item && currentNow >= item.endsAt);
        });
        if (finishedZones.length > 0) {
          soundEngine.playCrate();
          setExpansion((prev) => {
            const nextActive = { ...(prev.activeConstructions ?? {}) };
            let nextSky = prev.skyscraperUnlocked;
            let nextFac = prev.factoryUnlocked;
            let nextCam = prev.campusUnlocked;
            let nextMini = prev.miniRobotsBuilt;
            for (const z of finishedZones) {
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
              skyscraperUnlocked: nextSky,
              factoryUnlocked: nextFac,
              campusUnlocked: nextCam,
              miniRobotsBuilt: nextMini,
              activeConstructions: nextActive,
            };
          });
          for (const z of finishedZones) {
            const cfg = CONSTRUCTION_CONFIGS[z];
            const isSl = latestStateRef.current.lang === 'sl';
            pushToast(
              isSl ? `Gradnja zaključena!` : `Construction Complete!`,
              isSl ? `${cfg.labelSl} je zdaj aktivna!` : `${cfg.labelEn} is now online!`,
              'emerald'
            );
          }
        }
      }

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

      setPlayer((prev) => {
        const boostOn = prev.boostExpiresAt !== null && prev.boostExpiresAt > currentNow;
        const bState = latestStateRef.current.bridgeState;
        const shopBoostOn = Boolean(
          bState.shopBoosterExpiresAt && bState.shopBoosterExpiresAt > currentNow
        );
        const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion).total;
        const prod = getTotalProduction(
          latestStateRef.current.agents,
          boostOn,
          bState.ownedShopItems,
          shopBoostOn,
          expMult
        );
        const rxGain = prod.rxPerSec * dt;
        const lpGain = prod.lpPerSec * dt;
        const nextLp = prev.leaguePoints + lpGain;
        const nextTier = getLeagueTierForLp(nextLp);
        // Passive vault accumulates 10% side-bonus while active so players can always enjoy vault claims
        const vaultCapRx = prod.rxPerSec * getOfflineCapSeconds(latestStateRef.current.agents);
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

  // Korak 8B: Live 1s Production Lines, Warehouse Auto-Crafting & Dynamic Market Demand Shift
  useEffect(() => {
    const timer = window.setInterval(() => {
      const snap = latestStateRef.current;
      const now = Date.now();
      const boostOn =
        snap.player.boostExpiresAt !== null && snap.player.boostExpiresAt > now;

      setProductionState((prev) => {
        const capacity = getWarehouseCapacity(prev.warehouseLevel, snap.expansion);
        let used = getTotalInventoryCount(prev.inventory);
        const nextInv = { ...prev.inventory };
        const nextProg = { ...prev.progress };
        let mintedAny = false;
        let progChanged = false;

        for (const id of PRODUCT_ORDER) {
          const ratePerMin = getProductRatePerMin(
            id,
            snap.agents,
            snap.expansion,
            boostOn
          );
          if (ratePerMin <= 0) continue;

          if (used >= capacity) {
            // Keep bar full at 99% when warehouse is capped so user clearly sees lines are waiting
            if (nextProg[id] < 0.99) {
              nextProg[id] = Math.min(0.99, nextProg[id] + ratePerMin / 60);
              progChanged = true;
            }
            continue;
          }

          const nextVal = nextProg[id] + ratePerMin / 60;
          if (nextVal >= 1) {
            const minted = Math.min(Math.floor(nextVal), capacity - used);
            nextInv[id] = (nextInv[id] || 0) + minted;
            used += minted;
            nextProg[id] = nextVal - Math.floor(nextVal);
            mintedAny = minted > 0;
            progChanged = true;
          } else {
            nextProg[id] = nextVal;
            progChanged = true;
          }
        }

        let nextMults = prev.marketMultipliers;
        let nextTrend = prev.marketTrend;
        let nextShiftAt = prev.lastMarketShiftAt;
        let marketShifted = false;

        if (now - prev.lastMarketShiftAt >= MARKET_SHIFT_INTERVAL_MS) {
          const rolled = rollMarketMultipliers(prev.marketMultipliers);
          nextMults = rolled.next;
          nextTrend = rolled.trend;
          nextShiftAt = now;
          marketShifted = true;
        }

        if (!progChanged && !mintedAny && !marketShifted) {
          return prev;
        }

        const updated: ProductionMarketState = {
          ...prev,
          inventory: nextInv,
          progress: nextProg,
          marketMultipliers: nextMults,
          marketTrend: nextTrend,
          lastMarketShiftAt: nextShiftAt,
        };

        if (mintedAny || marketShifted) {
          saveProductionMarketState(updated);
        }
        return updated;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // Periodic Golden Voxel Crate Spawner (faster when Oracle is unlocked)
  useEffect(() => {
    const spawnCrate = () => {
      const bState = latestStateRef.current.bridgeState;
      const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion).total;
      const prod = getTotalProduction(
        latestStateRef.current.agents,
        false,
        bState.ownedShopItems,
        false,
        expMult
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
      const rewardGems = oracleLvl > 0 ? 2 : 1;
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
    const triggerDroneFlight = () => {
      setGoldenDroneActive(true);
      window.clearTimeout(expireTid);
      expireTid = window.setTimeout(() => setGoldenDroneActive(false), 30_000);
    };

    const FIVE_MINUTES_MS = 5 * 60 * 1000;
    const interval = window.setInterval(triggerDroneFlight, FIVE_MINUTES_MS);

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
      const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion).total;
      const prod = getTotalProduction(
        latestStateRef.current.agents,
        false,
        bState.ownedShopItems,
        false,
        expMult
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

  // Fetch public active weekly prize pool on startup
  useEffect(() => {
    void fetchWeeklyPrizePool().then((pool) => {
      if (pool) setWeeklyPool(pool);
    });
  }, []);

  // Supabase Auth & Live Data Sync (Auto-upgrades to Stage 2 RPC Anti-Cheat when SQL is installed)
  const syncLiveSupabaseData = useCallback(
    async (user: AuthUserProfile) => {
      setIsRefreshing(true);
      try {
        const [bootstrap, profile, approvalsData, logsData, poolData] = await Promise.all([
          rpcBootstrapPlayer(),
          fetchRemoteProfile(user.id),
          fetchRemoteApprovals(user.id),
          fetchRemoteLogs(user.id),
          fetchWeeklyPrizePool(),
        ]);

        if (poolData) {
          setWeeklyPool(poolData);
        }

        if (bootstrap.available && bootstrap.data) {
          setSyncMode('rpc_verified');
          const srv = bootstrap.data;
          setPlayer((prev) => ({
            ...prev,
            coins: srv.coins,
            gems: srv.gems,
            xp: srv.xp,
            level: srv.level,
            leaguePoints: srv.leaguePoints,
            leagueTier: srv.leagueTier,
            boostExpiresAt: srv.boostExpiresAt ?? prev.boostExpiresAt,
          }));
          if (srv.agents.length > 0) {
            setAgents((prev) => {
              const next = { ...prev };
              for (const row of srv.agents) {
                next[row.id] = {
                  ...next[row.id],
                  unlocked: row.unlocked,
                  level: row.level,
                  tasksCompleted: row.tasksCompleted,
                  status: row.unlocked ? 'working' : 'idle',
                };
              }
              return next;
            });
          }
        } else {
          setSyncMode('basic_live');
          if (profile) {
            setPlayer((prev) => ({
              ...prev,
              coins: Math.max(prev.coins, profile.coins),
              gems: Math.max(prev.gems, profile.gems),
              xp: Math.max(prev.xp, profile.xp),
              level: Math.max(prev.level, profile.level),
            }));
          }
        }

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

  useEffect(() => {
    const sb = getSupabaseClient();
    let active = true;

    void sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = extractAuthUser(data.session);
      setAuthUser(user);
      if (user) {
        void syncLiveSupabaseData(user);
      } else {
        setSyncMode('simulation');
      }
    });

    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = extractAuthUser(session);
      setAuthUser(user);
      if (user) {
        void syncLiveSupabaseData(user);
      } else {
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

  // Push wallet deltas to Supabase profiles when logged in
  const pushWalletToSupabase = useCallback(
    (nextWallet: { coins: number; gems: number; xp: number; level: number }) => {
      if (!authUser) return;
      void syncRemoteProfile(authUser.id, nextWallet);
    },
    [authUser]
  );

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

    const applyPendingExternal = () => {
      const pending = bridge.consumeExternalRewards();
      if (pending.rx > 0 || pending.diamonds > 0) {
        setPlayer((prev) => ({
          ...prev,
          coins: prev.coins + pending.rx,
          gems: prev.gems + pending.diamonds,
        }));
        const parts: string[] = [];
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
      setBridgeState({ ...st });
      setInnerCoreMode((prev) => (prev === st.innerCoreMode ? prev : st.innerCoreMode));
      if (st.pendingExternalRx > 0 || st.pendingExternalDiamonds > 0) {
        applyPendingExternal();
      }
    });
  }, [lang, pushToast]);

  useEffect(() => {
    const bridge = getRaxdevBridge();
    const st = bridge.getState();
    // Avoid overwriting unconsumed external rewards until they are imported
    if (st.pendingExternalRx > 0 || st.pendingExternalDiamonds > 0) return;
    bridge.updateWallet({
      rxCoins: player.coins,
      raxDiamonds: player.gems,
      seasonalRxp: player.leaguePoints,
    });
  }, [player.coins, player.gems, player.leaguePoints]);

  useEffect(() => {
    const unlockedCount = AGENT_ORDER.filter((id) => agents[id].unlocked).length;
    soundEngine.setActiveWorkerCount(unlockedCount);
  }, [agents]);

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
          pushToast(`${t.toasts.levelUp} · HQ ${xpRes.level}`, '+2 Gems', 'amber');
        }
        return {
          ...prev,
          coins: prev.coins + gain,
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + (xpRes.leveledUp ? 2 : 0),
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
        if (authUser) await syncRemoteProfile(authUser.id, player);
        const res = await rpcUpgradeAgent(id);
        if (!res.ok) {
          if (res.missingRpc) {
            setSyncMode('basic_live');
          } else {
            if (/insufficient/i.test(res.error || '')) {
              pushToast(
                lang === 'sl' ? 'Premalo RX kovancev' : 'Not enough RX coins',
                lang === 'sl' ? 'Zberi več RX ali počakaj, da se nabere.' : 'Collect more RX or wait for production.',
                'amber'
              );
            } else {
              pushToast(t.toasts.syncError, res.error, 'neutral');
            }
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
          gems: prev.gems + (xpRes.leveledUp ? 2 : 0) + (hitOverclock ? 1 : 0),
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
      authUser,
      lang,
      player,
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
        if (authUser) await syncRemoteProfile(authUser.id, player);
        const res = await rpcUnlockAgent(id);
        if (!res.ok) {
          if (res.missingRpc) {
            setSyncMode('basic_live');
          } else {
            if (/insufficient/i.test(res.error || '')) {
              pushToast(
                lang === 'sl' ? 'Premalo RX kovancev' : 'Not enough RX coins',
                lang === 'sl' ? 'Zberi več RX ali počakaj, da se nabere.' : 'Collect more RX or wait for production.',
                'amber'
              );
            } else {
              pushToast(t.toasts.syncError, res.error, 'neutral');
            }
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
          pushToast(t.toasts.unlocked, `${t.agents[id].name} · +2 💎`, 'emerald');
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
          gems: prev.gems + 2 + (xpRes.leveledUp ? 2 : 0),
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(id, `${t.agents[id].name} ONLINE`, '#4ADE80');
      pushToast(t.toasts.unlocked, `${t.agents[id].name} · +2 💎`, 'emerald');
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
      authUser,
      player,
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
            `+${formatCompact(srv.rxEarned, 1)} RX`,
            '#4ADE80'
          );
          pushToast(
            t.toasts.vaultClaimed,
            `+${formatCompact(srv.rxEarned, 1)} RX · +${formatCompact(srv.lpEarned, 0)} LP`,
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
          gems: prev.gems + (xpRes.leveledUp ? 2 : 0),
          offlineVaultRx: 0,
          offlineVaultLp: 0,
          offlineSecondsAccumulated: 0,
          boostExpiresAt: withOverdrive ? Date.now() + durationSec * 1000 : prev.boostExpiresAt,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(agents.manager.unlocked ? 'manager' : 'creator', `+${formatCompact(rxGain, 1)} RX`, '#4ADE80');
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
            triggerPulse(target.agentId, `+${target.rewardRx} RX`, '#4ADE80');
            pushToast(
              t.toasts.approvedTitle,
              `+${target.rewardRx} RX · +${target.rewardLp} LP`,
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
          gems: prev.gems + target.rewardGems + (xpRes.leveledUp ? 2 : 0),
          xp: xpRes.xp,
          level: xpRes.level,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(target.agentId, `+${target.rewardRx} RX`, '#4ADE80');
      pushToast(
        t.toasts.approvedTitle,
        `+${target.rewardRx} RX · +${target.rewardLp} LP`,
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
      rewardGems: 1,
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
          gems: prev.gems + rewardGems + (xpRes.leveledUp ? 2 : 0),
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
        `+${formatCompact(rewardRx, 1)} RX · +${rewardGems} Gems · +${rewardLp} LP`,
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
    soundEngine.playCrate();

    const bState = latestStateRef.current.bridgeState;
    const expMult = getExpansionGlobalMultiplier(latestStateRef.current.expansion).total;
    const prod = getTotalProduction(
      latestStateRef.current.agents,
      false,
      bState.ownedShopItems,
      false,
      expMult
    );
    const rewardRx = Math.max(450, Math.round(prod.rxPerSec * 75));
    const rewardGems = 4;
    const rewardEnergy = 25;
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
        gems: prev.gems + rewardGems + (xpRes.leveledUp ? 2 : 0),
        leaguePoints: prev.leaguePoints + rewardLp,
        leagueTier: getLeagueTierForLp(prev.leaguePoints + rewardLp),
        xp: xpRes.xp,
        level: xpRes.level,
        cratesCollected: prev.cratesCollected + 1,
      };
      pushWalletToSupabase(updated);
      return updated;
    });

    triggerPulse('scout', `+${formatCompact(rewardRx, 1)} RX · +${rewardGems}💎`, '#FBBF24');
    pushToast(
      lang === 'sl' ? 'Zlati dron prestrežen!' : 'Golden Drone Captured!',
      `+${formatCompact(rewardRx, 1)} RX · +${rewardGems} 💎 · +${rewardEnergy} ⚡`,
      'amber'
    );
    appendLocalLog({
      agentId: 'scout',
      title: lang === 'sl' ? 'Zlati dron dostave' : 'Golden Delivery Drone',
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
    goldenDroneActive,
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
          gems: prev.gems + (xpRes.leveledUp ? 2 : 0),
          leaguePoints: prev.leaguePoints + rewardLp,
          leagueTier: getLeagueTierForLp(prev.leaguePoints + rewardLp),
          xp: xpRes.xp,
          level: xpRes.level,
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      triggerPulse(agentId, `⚡ VIP +${formatCompact(rewardRx, 1)} RX`, '#A78BFA');
      pushToast(
        lang === 'sl' ? 'VIP naročilo zaključeno!' : 'VIP Contract Completed!',
        `+${formatCompact(rewardRx, 1)} RX · +${rewardEnergy} ⚡ · +${rewardLp} RXP`,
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
        coins: prev.coins + r.rx,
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

  const handleBuyOrEquipShopItem = useCallback(
    (item: ShopItem) => {
      const bridge = getRaxdevBridge();
      const alreadyOwned =
        !item.consumable && (item.price === 0 || bridgeState.ownedShopItems.includes(item.id));
      if (alreadyOwned) {
        soundEngine.playTap();
        bridge.equipShopItem(item.id);
        pushToast(
          lang === 'sl' ? 'Aktivirano' : 'Equipped',
          getShopItemName(item, lang),
          'emerald'
        );
        return;
      }

      const res = bridge.purchaseShopItem(item.id, {
        rxCoins: player.coins,
        raxDiamonds: player.gems,
      });
      if (!res.ok) {
        pushToast(
          lang === 'sl' ? 'Premalo sredstev' : 'Not enough funds',
          getShopItemName(item, lang),
          'neutral'
        );
        return;
      }
      soundEngine.playUnlock();
      setPlayer((prev) => {
        const updated = {
          ...prev,
          coins: Math.max(0, prev.coins - (res.spentRx ?? 0)),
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
      player.coins,
      player.gems,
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
          `${formatCompact(snap.player.coins, 1)} RX`,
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
            `${formatCompact(parsed.player.coins, 1)} RX`,
            'amber'
          );
        }
      } catch {
        // ignore parse errors
      }
    },
    [lang, pushToast]
  );

  const handleExpansionAction = useCallback(
    (action: ExpansionAction) => {
      const exp = latestStateRef.current.expansion;
      const curCoins = latestStateRef.current.player.coins;
      const curAgents = latestStateRef.current.agents;

      let cost = 0;
      let nextExp: ExpansionState | null = null;
      let toastTitle = '';
      let toastDetail = '';
      let toastTone: 'emerald' | 'amber' = 'emerald';
      let isConstructionStart = false;

      const startZoneBuild = (zone: ConstructionZoneKey): ExpansionState => {
        const cfg = CONSTRUCTION_CONFIGS[zone];
        const startedAt = Date.now();
        return {
          ...exp,
          activeConstructions: {
            ...(exp.activeConstructions ?? {}),
            [zone]: {
              startedAt,
              endsAt: startedAt + cfg.durationSec * 1000,
              durationSec: cfg.durationSec,
            },
          },
        };
      };

      switch (action) {
        case 'unlock_skyscraper':
          if (
            exp.skyscraperUnlocked ||
            exp.activeConstructions?.skyscraper ||
            !canUnlockSkyscraper(curAgents).ready
          )
            return;
          cost = PHASE_COSTS.skyscraperUnlock;
          nextExp = startZoneBuild('skyscraper');
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? 'Gradnja Stolpnice začeta!' : 'Skyscraper Build Started!';
          toastDetail =
            lang === 'sl'
              ? `3D žerjav deluje · ${formatCountdownMmSs(CONSTRUCTION_CONFIGS.skyscraper.durationSec)}`
              : `3D crane deployed · ${formatCountdownMmSs(CONSTRUCTION_CONFIGS.skyscraper.durationSec)}`;
          break;
        case 'buy_floor_marketing':
          if (!exp.skyscraperUnlocked || exp.floors.marketing) return;
          cost = PHASE_COSTS.floorMarketing;
          nextExp = { ...exp, floors: { ...exp.floors, marketing: true } };
          toastTitle = lang === 'sl' ? 'Marketing nadstropje' : 'Marketing Floor';
          toastDetail = '+15% HQ RX & RXP';
          break;
        case 'buy_floor_rnd':
          if (!exp.skyscraperUnlocked || exp.floors.rnd) return;
          cost = PHASE_COSTS.floorRnd;
          nextExp = { ...exp, floors: { ...exp.floors, rnd: true } };
          toastTitle = lang === 'sl' ? 'R&D Laboratorij' : 'R&D Laboratory';
          toastDetail = '+20% HQ RX & RXP';
          break;
        case 'buy_floor_serverRoom':
          if (!exp.skyscraperUnlocked || exp.floors.serverRoom) return;
          cost = PHASE_COSTS.floorServerRoom;
          nextExp = { ...exp, floors: { ...exp.floors, serverRoom: true } };
          toastTitle = lang === 'sl' ? 'Strežniška soba' : 'Server Room';
          toastDetail = '+25% HQ RX & RXP';
          break;
        case 'hire_engineer':
          if (!exp.skyscraperUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.engineerBase, exp.hiredEngineers, 1.45);
          nextExp = { ...exp, hiredEngineers: exp.hiredEngineers + 1 };
          toastTitle = lang === 'sl' ? 'Najet AI Inženir' : 'Hired AI Engineer';
          toastDetail = '+20% HQ Bonus';
          break;
        case 'hire_manager':
          if (!exp.skyscraperUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.managerBase, exp.hiredManagers, 1.48);
          nextExp = { ...exp, hiredManagers: exp.hiredManagers + 1 };
          toastTitle = lang === 'sl' ? 'Najet Menedžer' : 'Hired Manager';
          toastDetail = '+20% HQ Bonus';
          break;
        case 'unlock_factory':
          if (
            exp.factoryUnlocked ||
            exp.activeConstructions?.factory ||
            !canUnlockFactory(exp).ready
          )
            return;
          cost = PHASE_COSTS.factoryUnlock;
          nextExp = startZoneBuild('factory');
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? 'Gradnja Tovarne začeta!' : 'Factory Build Started!';
          toastDetail =
            lang === 'sl'
              ? `3D gradbišče aktivno · ${formatCountdownMmSs(CONSTRUCTION_CONFIGS.factory.durationSec)}`
              : `3D site active · ${formatCountdownMmSs(CONSTRUCTION_CONFIGS.factory.durationSec)}`;
          break;
        case 'buy_conveyor':
          if (!exp.factoryUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.conveyorBase, exp.conveyors, 1.48);
          nextExp = { ...exp, conveyors: exp.conveyors + 1 };
          toastTitle = lang === 'sl' ? 'Tekoči trak postavljen' : 'Conveyor Deployed';
          toastDetail = '+25% · +1 mini-bot/min';
          break;
        case 'buy_printer3d':
          if (!exp.factoryUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.printer3dBase, exp.printers3d, 1.5);
          nextExp = { ...exp, printers3d: exp.printers3d + 1 };
          toastTitle = lang === 'sl' ? '3D Tiskalnik aktiven' : '3D Printer Active';
          toastDetail = '+40% · +2 mini-bot/min';
          break;
        case 'buy_assemblyLine':
          if (!exp.factoryUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.assemblyLineBase, exp.assemblyLines, 1.54);
          nextExp = { ...exp, assemblyLines: exp.assemblyLines + 1 };
          toastTitle = lang === 'sl' ? 'Montažna linija' : 'Assembly Line';
          toastDetail = '+65% · +4 mini-bot/min';
          break;
        case 'unlock_campus':
          if (
            exp.campusUnlocked ||
            exp.activeConstructions?.campus ||
            !canUnlockCampus(exp).ready
          )
            return;
          cost = PHASE_COSTS.campusUnlock;
          nextExp = startZoneBuild('campus');
          isConstructionStart = true;
          toastTone = 'amber';
          toastTitle = lang === 'sl' ? 'Gradnja Kampusa začeta!' : 'Campus Build Started!';
          toastDetail =
            lang === 'sl'
              ? `3D žerjav & odri · ${formatCountdownMmSs(CONSTRUCTION_CONFIGS.campus.durationSec)}`
              : `3D crane & rig · ${formatCountdownMmSs(CONSTRUCTION_CONFIGS.campus.durationSec)}`;
          break;
        case 'buy_coolingTower':
          if (!exp.campusUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.coolingTowerBase, exp.coolingTowers, 1.48);
          nextExp = { ...exp, coolingTowers: exp.coolingTowers + 1 };
          toastTitle = lang === 'sl' ? 'Hladilni stolp' : 'Cooling Tower';
          toastDetail = '+35 MW cooling';
          break;
        case 'buy_solarPlant':
          if (!exp.campusUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.solarPlantBase, exp.solarPlants, 1.48);
          nextExp = { ...exp, solarPlants: exp.solarPlants + 1 };
          toastTitle = lang === 'sl' ? 'Sončna elektrarna' : 'Solar Plant';
          toastDetail = '+32 MW clean solar';
          break;
        case 'buy_quantumUnit':
          if (!exp.campusUnlocked) return;
          cost = getScaledCost(PHASE_COSTS.quantumUnitBase, exp.quantumUnits, 1.56);
          nextExp = { ...exp, quantumUnits: exp.quantumUnits + 1 };
          toastTitle = lang === 'sl' ? 'Kvantna enota' : 'Quantum Core Unit';
          toastDetail = '+65% output · +40 MW heat';
          break;
        case 'upgrade_west_wing': {
          const curLvl = exp.westWingLevel ?? 0;
          const nextCost = getSpatialWingUpgradeCost('westWing', curLvl);
          if (nextCost === null) return;
          cost = nextCost;
          nextExp = { ...exp, westWingLevel: curLvl + 1 };
          toastTitle =
            lang === 'sl'
              ? `Levo krilo: Energijski & R&D T${curLvl + 1}`
              : `Left Wing: Energy & R&D T${curLvl + 1}`;
          toastDetail =
            lang === 'sl' ? '+35% HQ RX · +25% hitrost proizvodnje' : '+35% HQ RX · +25% crafting speed';
          break;
        }
        case 'upgrade_east_wing': {
          const curLvl = exp.eastWingLevel ?? 0;
          const nextCost = getSpatialWingUpgradeCost('eastWing', curLvl);
          if (nextCost === null) return;
          cost = nextCost;
          nextExp = { ...exp, eastWingLevel: curLvl + 1 };
          toastTitle =
            lang === 'sl'
              ? `Desno krilo: Logistika & Ladja T${curLvl + 1}`
              : `Right Wing: Logistics & Shuttle T${curLvl + 1}`;
          toastDetail =
            lang === 'sl' ? '+60 skladišče · +25% prodajna cena' : '+60 storage · +25% sales price';
          setShuttleLaunchSeq((s) => s + 1);
          break;
        }
        case 'upgrade_sky_deck': {
          const curLvl = exp.skyDeckLevel ?? 0;
          const nextCost = getSpatialWingUpgradeCost('skyDeck', curLvl);
          if (nextCost === null) return;
          cost = nextCost;
          nextExp = { ...exp, skyDeckLevel: curLvl + 1 };
          toastTitle =
            lang === 'sl'
              ? `Sky-Deck ${curLvl + 1}. nadstropje zgrajeno!`
              : `Sky-Deck Floor ${curLvl + 1} Built!`;
          toastDetail =
            lang === 'sl' ? '+30% HQ RX · +15% proizvodnja' : '+30% HQ RX · +15% crafting speed';
          toastTone = 'amber';
          break;
        }
      }

      if (!nextExp || curCoins < cost) return;
      if (isConstructionStart) {
        soundEngine.playUpgrade();
      } else {
        soundEngine.playUnlock();
      }
      setExpansion(nextExp);
      setPlayer((prev) => {
        const updated = { ...prev, coins: Math.max(0, prev.coins - cost) };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(toastTitle, toastDetail, toastTone);
      appendLocalLog({
        agentId: 'creator',
        title: toastTitle,
        details: `${toastDetail} (-${formatCompact(cost, 1)} RX)`,
      });
      persistNow();
    },
    [appendLocalLog, lang, persistNow, pushToast, pushWalletToSupabase]
  );

  const handleSpeedUpConstruction = useCallback(
    (zone: ConstructionZoneKey, currency: 'diamonds' | 'energy') => {
      const exp = latestStateRef.current.expansion;
      if (!exp.activeConstructions?.[zone]) return;
      const cfg = CONSTRUCTION_CONFIGS[zone];

      if (currency === 'diamonds') {
        if (latestStateRef.current.player.gems < cfg.diamondCost) return;
        setPlayer((prev) => {
          const updated = { ...prev, gems: Math.max(0, prev.gems - cfg.diamondCost) };
          pushWalletToSupabase(updated);
          return updated;
        });
      } else {
        const ok = getRaxdevBridge().spendEnergy(cfg.energyCost);
        if (!ok) return;
      }

      soundEngine.playCrate();
      setExpansion((prev) => {
        const nextActive = { ...(prev.activeConstructions ?? {}) };
        delete nextActive[zone];
        return {
          ...prev,
          skyscraperUnlocked: zone === 'skyscraper' ? true : prev.skyscraperUnlocked,
          factoryUnlocked: zone === 'factory' ? true : prev.factoryUnlocked,
          campusUnlocked: zone === 'campus' ? true : prev.campusUnlocked,
          miniRobotsBuilt:
            zone === 'factory' ? Math.max(1, prev.miniRobotsBuilt) : prev.miniRobotsBuilt,
          activeConstructions: nextActive,
        };
      });

      const title = lang === 'sl' ? 'Gradnja pospešena!' : 'Construction Completed!';
      const detail =
        lang === 'sl'
          ? `${cfg.labelSl} je odprta (-${currency === 'diamonds' ? `${cfg.diamondCost} 💎` : `${cfg.energyCost} ⚡`})`
          : `${cfg.labelEn} is now online (-${currency === 'diamonds' ? `${cfg.diamondCost} 💎` : `${cfg.energyCost} ⚡`})`;
      pushToast(title, detail, 'emerald');
      appendLocalLog({
        agentId: 'creator',
        title,
        details: detail,
      });
      persistNow();
    },
    [appendLocalLog, lang, persistNow, pushToast, pushWalletToSupabase]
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

      soundEngine.playCrate();
      setExpansion((prev) => ({
        ...prev,
        claimedSeasonMilestones: [...prev.claimedSeasonMilestones, claimKey],
      }));
      setPlayer((prev) => {
        const updated = {
          ...prev,
          coins: prev.coins + milestone.rx,
          gems: prev.gems + milestone.diamonds,
        };
        pushWalletToSupabase(updated);
        return updated;
      });
      pushToast(
        lang === 'sl' ? milestone.titleSl : milestone.titleEn,
        `+${milestone.diamonds} 💎 · +${formatCompact(milestone.rx, 0)} RX`,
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
      `+${formatCompact(bonusRx, 0)} RX · +10 ⚡`,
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
        rxCoins: quest.rewardRx,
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
      const parts = [`+${formatCompact(quest.rewardRx, 0)} RX`];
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

    getRaxdevBridge().addDelta({
      rxCoins: DAILY_MASTER_BONUS.rewardRx,
      raxDiamonds: DAILY_MASTER_BONUS.rewardDiamonds,
      seasonalRxp: DAILY_MASTER_BONUS.rewardRxp,
    });
    setPlayer((prev) => {
      const nextLp = prev.leaguePoints + DAILY_MASTER_BONUS.rewardRxp;
      const updated: PlayerState = {
        ...prev,
        coins: prev.coins + DAILY_MASTER_BONUS.rewardRx,
        gems: prev.gems + DAILY_MASTER_BONUS.rewardDiamonds,
        leaguePoints: nextLp,
        leagueTier: getLeagueTierForLp(nextLp),
      };
      pushWalletToSupabase(updated);
      return updated;
    });
    pushToast(
      lang === 'sl' ? 'Dnevni mojstrski bonus!' : 'Daily Master Bonus!',
      `+${formatCompact(DAILY_MASTER_BONUS.rewardRx, 0)} RX · +${DAILY_MASTER_BONUS.rewardDiamonds} 💎 · +${DAILY_MASTER_BONUS.rewardRxp} RXP`,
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
        rxCoins: ach.rewardRx,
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
        `+${formatCompact(ach.rewardRx, 0)} RX · +${ach.rewardDiamonds} 💎 · +${ach.rewardRxp} RXP`,
        'amber'
      );
      persistNow();
    },
    [agents, expansion, lang, persistNow, player, pushToast, pushWalletToSupabase, questState]
  );

  // Korak 8B: Production, Warehouse & Active Customer Sales Market Handlers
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

      const def = PRODUCT_DEFS[productId];
      const batch = Math.min(def.manualBatchSize, freeSpace);
      soundEngine.playTap();
      setProductionState((prev) => {
        const next: ProductionMarketState = {
          ...prev,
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
      productionState.warehouseLevel,
      pushToast,
      triggerPulse,
    ]
  );

  const handleSellProduct = useCallback(
    (productId: ProductId) => {
      const qty = Math.floor(productionState.inventory[productId] || 0);
      if (qty <= 0) return;

      const unitPrice = getProductUnitPrice(
        productId,
        rxPerSec,
        productionState.marketMultipliers[productId] ?? 1,
        expansion
      );
      const totalRx = unitPrice * qty;
      const bonusRxp = Math.max(5, Math.round(qty * 2));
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
            [productId]: 0,
          },
          totalSalesRx: prev.totalSalesRx + totalRx,
          totalUnitsSold: prev.totalUnitsSold + qty,
        };
        saveProductionMarketState(next);
        return next;
      });

      getRaxdevBridge().addDelta({
        rxCoins: totalRx,
        seasonalRxp: bonusRxp,
      });
      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, Math.max(2, Math.min(20, qty)));
        const nextLp = prev.leaguePoints + bonusRxp;
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + totalRx,
          xp: xpRes.xp,
          level: xpRes.level,
          gems: prev.gems + (xpRes.leveledUp ? 2 : 0),
          leaguePoints: nextLp,
          leagueTier: getLeagueTierForLp(nextLp),
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      pushToast(
        lang === 'sl' ? `Prodano: ${qty}× ${label}` : `Sold: ${qty}× ${label}`,
        `+${formatCompact(totalRx, 0)} RX · +${bonusRxp} RXP`,
        'emerald'
      );
      triggerPulse('manager', `+${formatCompact(totalRx, 0)} RX`, '#4ADE80');
      appendLocalLog({
        agentId: 'manager',
        title:
          lang === 'sl'
            ? `Borzna prodaja: ${qty}× ${label}`
            : `Spot Sale: ${qty}× ${label}`,
        details:
          lang === 'sl'
            ? `Prodano po tečaju ${formatCompact(unitPrice, 0)} RX/kos.`
            : `Sold at live spot rate ${formatCompact(unitPrice, 0)} RX/unit.`,
        rxDelta: totalRx,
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
    let totalRx = 0;
    let totalQty = 0;
    for (const id of PRODUCT_ORDER) {
      const qty = Math.floor(productionState.inventory[id] || 0);
      if (qty <= 0) continue;
      const unitPrice = getProductUnitPrice(
        id,
        rxPerSec,
        productionState.marketMultipliers[id] ?? 1,
        expansion
      );
      totalRx += unitPrice * qty;
      totalQty += qty;
    }
    if (totalQty <= 0 || totalRx <= 0) return;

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
        totalSalesRx: prev.totalSalesRx + totalRx,
        totalUnitsSold: prev.totalUnitsSold + totalQty,
      };
      saveProductionMarketState(next);
      return next;
    });

    getRaxdevBridge().addDelta({
      rxCoins: totalRx,
      seasonalRxp: bonusRxp,
    });
    setPlayer((prev) => {
      const xpRes = applyXpGain(prev.xp, prev.level, Math.max(4, Math.min(35, totalQty)));
      const nextLp = prev.leaguePoints + bonusRxp;
      const updated: PlayerState = {
        ...prev,
        coins: prev.coins + totalRx,
        xp: xpRes.xp,
        level: xpRes.level,
        gems: prev.gems + (xpRes.leveledUp ? 2 : 0),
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
      `+${formatCompact(totalRx, 0)} RX · +${bonusRxp} RXP`,
      'emerald'
    );
    triggerPulse('manager', `+${formatCompact(totalRx, 0)} RX`, '#4ADE80');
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
      rxDelta: totalRx,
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

      const payoutRx = getOrderPayoutRx(
        order,
        rxPerSec,
        productionState.marketMultipliers,
        expansion
      );
      const shippedUnits = order.items.reduce((sum, item) => sum + item.qty, 0);

      soundEngine.playCrate();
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
          prev.warehouseLevel,
          prev.ordersShipped + 1
        );
        const nextOrders = prev.orders.map((existing) =>
          existing.id === order.id ? replacement : existing
        );
        const next: ProductionMarketState = {
          ...prev,
          inventory: nextInv,
          orders: nextOrders,
          totalSalesRx: prev.totalSalesRx + payoutRx,
          totalUnitsSold: prev.totalUnitsSold + shippedUnits,
          ordersShipped: prev.ordersShipped + 1,
        };
        saveProductionMarketState(next);
        return next;
      });

      getRaxdevBridge().addDelta({
        rxCoins: payoutRx,
        raxDiamonds: order.rewardDiamonds,
        seasonalRxp: order.rewardRxp,
      });
      setPlayer((prev) => {
        const xpRes = applyXpGain(prev.xp, prev.level, 14);
        const nextLp = prev.leaguePoints + order.rewardRxp;
        const updated: PlayerState = {
          ...prev,
          coins: prev.coins + payoutRx,
          gems: prev.gems + order.rewardDiamonds + (xpRes.leveledUp ? 2 : 0),
          xp: xpRes.xp,
          level: xpRes.level,
          leaguePoints: nextLp,
          leagueTier: getLeagueTierForLp(nextLp),
        };
        pushWalletToSupabase(updated);
        return updated;
      });

      const buyerName = lang === 'sl' ? order.buyerSl : order.buyerEn;
      const parts = [`+${formatCompact(payoutRx, 0)} RX`, `+${order.rewardRxp} RXP`];
      if (order.rewardDiamonds > 0) parts.push(`+${order.rewardDiamonds} 💎`);

      pushToast(
        lang === 'sl' ? `Pošiljka odposlana: ${buyerName}` : `Shipment Sent: ${buyerName}`,
        parts.join(' · '),
        'emerald'
      );
      triggerPulse(
        'closer',
        `+${formatCompact(payoutRx, 0)} RX · ${lang === 'sl' ? 'Pošiljka!' : 'Shipped!'}`,
        '#4ADE80'
      );
      appendLocalLog({
        agentId: 'closer',
        title:
          lang === 'sl'
            ? `B2B pošiljka za ${buyerName}`
            : `B2B Shipment to ${buyerName}`,
        details:
          lang === 'sl'
            ? `${order.titleSl} (${shippedUnits} kosov, +${Math.round((order.bonusMultiplier - 1) * 100)}% marža)`
            : `${order.titleEn} (${shippedUnits} units, +${Math.round((order.bonusMultiplier - 1) * 100)}% bonus)`,
        rxDelta: payoutRx,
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
      productionState.inventory,
      productionState.marketMultipliers,
      pushToast,
      pushWalletToSupabase,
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
          generateCustomerOrder(agents, expansion, prev.warehouseLevel, 1),
          generateCustomerOrder(agents, expansion, prev.warehouseLevel, 2),
          generateCustomerOrder(agents, expansion, prev.warehouseLevel, 3),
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
    const cost = getWarehouseUpgradeCost(productionState.warehouseLevel, rxPerSec);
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
        ? `Nova kapaciteta: ${nextCap} kosov (+45 mest)`
        : `New capacity: ${nextCap} units (+45 slots)`,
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
    rxPerSec,
    triggerPulse,
  ]);

  const handleSelectTab = (tab: Exclude<DrawerTab, null>) => {
    soundEngine.playTap();
    setActiveTab((prev) => (prev === tab ? null : tab));
    setSelectedAgentId(null);
  };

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
          isLiveMode={isLiveMode}
          authUser={authUser}
          activeTheme={bridgeState.activePortalTheme}
          equippedBadge={bridgeState.equippedBadge}
          muted={muted}
          musicEnabled={musicEnabled}
          onToggleLang={handleToggleLang}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onOpenPocketOs={() => {
            soundEngine.playTap();
            setActiveTab(null);
            setSelectedAgentId(null);
            setShowStage2Modal(false);
            setShowPocketOs(true);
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
      <main className="w-full h-full">
        {!showRobotStudio && !showWelcomePage && (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center bg-[#06090e] text-emerald-400 text-xs font-mono tracking-wider">
                {lang === 'sl' ? 'Nalagam 3D pisarno RXHQ …' : 'Loading RXHQ 3D Office …'}
              </div>
            }
          >
            <RxHqOffice3D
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
          </Suspense>
        )}
      </main>

      {/* Quiet bottom-left rate & hint when stage is unobstructed */}
      {!cinemaMode && !selectedAgentId && !activeTab && (
        <div className="fixed bottom-[70px] left-3 sm:left-5 z-20 pointer-events-none flex items-center gap-2 text-[11px] text-neutral-400">
          <span className="font-mono tabular-nums text-emerald-400">
            +{formatRate(rxPerSec)} RX
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-violet-300">
            +{formatRate(lpPerSec)} RXP
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{t.canvasHints.tapBot}</span>
        </div>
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
        <Suspense fallback={null}>
          <CommandDrawer
            tab={activeTab}
            lang={lang}
            t={t}
            player={player}
            playerUsername={authUser?.username || 'RAX_Commander'}
            agents={agents}
            expansion={expansion}
            bridgeState={bridgeState}
            canClaimStreak={canClaimStreak}
            saveSlots={saveSlots}
            managerMultiplier={managerMultiplier}
            isOverdriveActive={isOverdriveActive}
            isLiveMode={isLiveMode}
            syncMode={syncMode}
            weeklyPool={weeklyPool}
            approvals={activeApprovals}
            logs={combinedLogs}
            isRefreshing={isRefreshing}
            onClose={() => setActiveTab(null)}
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
        </Suspense>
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
        <Suspense fallback={null}>
          <PocketOsModal
            lang={lang}
            authUser={authUser}
            coins={player.coins}
            gems={player.gems}
            seasonalRxp={player.leaguePoints}
            canClaimStreak={canClaimStreak}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onRedeemReward={(reward) => {
              setPlayer((prev) => ({
                ...prev,
                coins: prev.coins + (reward.rx ?? 0),
                gems: prev.gems + (reward.diamonds ?? 0),
              }));
              const parts: string[] = [];
              if (reward.rx) parts.push(`+${reward.rx} RX`);
              if (reward.diamonds) parts.push(`+${reward.diamonds} 💎`);
              if (reward.energy) parts.push(`+${reward.energy} ⚡`);
              pushToast(`Koda ${reward.code}`, parts.join(' · '), 'emerald');
            }}
            onClaimDailyStreak={handleClaimDailyStreak}
            onBuyOrEquipShopItem={handleBuyOrEquipShopItem}
            onClose={() => setShowPocketOs(false)}
          />
        </Suspense>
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
            t={t}
            lang={lang}
            initialAgentId={selectedAgentId ?? 'scout'}
            innerCoreMode={innerCoreMode}
            onChangeInnerCoreMode={handleChangeInnerCoreMode}
            onClose={() => setShowRobotStudio(false)}
          />
        </Suspense>
      )}

      {/* Korak 8A: RXHQ Welcome Showcase Landing View */}
      {showWelcomePage && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090e] text-emerald-400 text-xs font-mono tracking-wider">
              RXHQ …
            </div>
          }
        >
          <WelcomeLandingView
            lang={lang}
            t={t}
            player={player}
            agents={agents}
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
            onEnterHq={(focusAgentId) => {
              soundEngine.playTap();
              setShowWelcomePage(false);
              if (focusAgentId) {
                setActiveTab(null);
                setSelectedAgentId(focusAgentId);
              }
            }}
          />
        </Suspense>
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

      {/* Bottom Ergonomic Command Dock (hidden in Cinema Mode) */}
      {!cinemaMode && (
        <BottomCommandDock
          t={t}
          lang={lang}
          activeTab={activeTab}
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
    </div>
  );
}
