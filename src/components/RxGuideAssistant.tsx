import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Gift,
  Hammer,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  TURBO_ENERGY_COST,
  formatCompact,
  formatRate,
  getUnlockRequirementStatus,
  getUpgradeCost,
} from '../data/agents';
import {
  CITY_PLOT_CONFIGS,
  CITY_PLOT_ORDER,
  MRX_PER_RX,
  type PowerGridSummary,
} from '../data/economyV2';
import {
  PHASE_COSTS,
  canUnlockCampus,
  canUnlockFactory,
  canUnlockSkyscraper,
  getActiveConstructionJobs,
  getCityPlotsBuiltCount,
  getMaxBuilderCrews,
  getSpatialWingUpgradeCost,
  type ExpansionState,
} from '../data/expansionPhases';
import {
  getTotalInventoryCount,
  getWarehouseCapacity,
  type ProductionMarketState,
} from '../data/productionMarket';
import type { TranslationPack } from '../i18n/translations';
import type { RaxdevBridgeState } from '../services/raxdevBridge';
import { soundEngine } from '../services/sound';
import { useRobotPortraits } from '../three/robotPortraitCache';
import type { InnerCoreColorMode } from '../three/rxVoxelRobot';
import type {
  AgentId,
  AgentState,
  DrawerTab,
  GoldenCrate,
  Lang,
  PlayerState,
} from '../types/bothq';
import type { VipFlashContract } from './RxHqOffice3D';
import { RxFrameCorners } from './RxProductArtwork';

export interface OnboardingStepReward {
  id: string;
  titleSl: string;
  titleEn: string;
  rewardMrx: number;
  rewardRx: number;
  rewardGems: number;
}

interface RxGuideAssistantProps {
  /** Okno je odprto: kartica se skrije, kažipot in potrditev koraka ostaneta. */
  hidden?: boolean;
  lang: Lang;
  t: TranslationPack;
  player: PlayerState;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  bridgeState: RaxdevBridgeState;
  productionState: ProductionMarketState;
  innerCoreMode: InnerCoreColorMode;
  rxPerSec: number;
  lpPerSec: number;
  powerGrid?: PowerGridSummary;
  isOverdriveActive: boolean;
  pendingApprovalsCount: number;
  readyOrdersCount: number;
  claimableQuestsCount: number;
  canClaimStreak: boolean;
  goldenCrate: GoldenCrate | null;
  goldenDroneActive: boolean;
  vipContract: VipFlashContract | null;
  onSelectTab: (tab: Exclude<DrawerTab, null>) => void;
  onSelectAgent: (id: AgentId) => void;
  onTriggerOverdrive: () => void;
  onOpenExchange?: () => void;
  onOpenPocketOs: () => void;
  onClaimOnboardingStep?: (reward: OnboardingStepReward) => void;
}

interface GuideStep {
  id: string;
  tag: string;
  title: string;
  body: string;
  ctaLabel: string;
  tone: 'emerald' | 'brass';
  urgent?: boolean;
  onAction: () => void;
}

type AssistantSubView = 'hint' | 'roadmap' | 'glossary';

/** Kateri zavihek spodnjega menija označi posamezen nasvet. */
const GUIDE_TAB: Record<string, Exclude<DrawerTab, null>> = {
  day1_upgrade_bot: 'office',
  day1_craft_or_ship: 'market',
  day1_first_build: 'expansion',
  'golden-drop': 'quests',
  'power-grid-low': 'expansion',
  'daily-streak': 'shop',
  'claim-quests': 'quests',
  'ship-orders': 'market',
  approvals: 'approvals',
  'start-rd-research': 'market',
  'expand-hq': 'expansion',
  'claim-vault': 'office',
  'warehouse-full': 'market',
  'craft-boost': 'market',
};

const GUIDE_STORAGE_KEY = 'rxhq_guide_expanded_v1';
const ONBOARDING_CLAIMED_KEY = 'rxhq_onboarding_claimed_v1';

function loadClaimedOnboarding(): string[] {
  try {
    const raw = localStorage.getItem(ONBOARDING_CLAIMED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const RxGuideAssistant: React.FC<RxGuideAssistantProps> = ({
  hidden = false,
  lang,
  t,
  player,
  agents,
  expansion,
  bridgeState,
  productionState,
  innerCoreMode,
  rxPerSec,
  lpPerSec,
  powerGrid,
  isOverdriveActive,
  pendingApprovalsCount,
  readyOrdersCount,
  claimableQuestsCount,
  canClaimStreak,
  goldenCrate,
  goldenDroneActive,
  vipContract,
  onSelectTab,
  onSelectAgent,
  onTriggerOverdrive,
  onOpenExchange,
  onOpenPocketOs,
  onClaimOnboardingStep,
}) => {
  const sl = lang === 'sl';
  const [expanded, setExpanded] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(GUIDE_STORAGE_KEY);
      if (saved === '0') return false;
      if (saved === '1') return true;
      return typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerHeight >= 560 : true;
    } catch {
      return typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerHeight >= 560 : true;
    }
  });
  const [subView, setSubView] = useState<AssistantSubView>('hint');
  const [claimedSteps, setClaimedSteps] = useState<string[]>(() => loadClaimedOnboarding());

  const portraits = useRobotPortraits(innerCoreMode);
  const guidePortrait = portraits.scout;

  const toggleExpanded = (next: boolean) => {
    soundEngine.playTap();
    setExpanded(next);
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  };

  const unlockedCount = useMemo(
    () => AGENT_ORDER.filter((id) => agents[id]?.unlocked).length,
    [agents]
  );

  const maxAgentLevel = useMemo(
    () => Math.max(...AGENT_ORDER.map((id) => agents[id]?.level ?? 0)),
    [agents]
  );

  const wingsBuiltCount =
    (expansion.westWingLevel ?? 0) +
    (expansion.eastWingLevel ?? 0) +
    (expansion.skyDeckLevel ?? 0);

  const plotsBuilt = getCityPlotsBuiltCount(expansion);
  const maxCrews = getMaxBuilderCrews(expansion);
  const activeBuilds = getActiveConstructionJobs(expansion);

  const warehouseUsed = getTotalInventoryCount(productionState.inventory);
  const warehouseCap = getWarehouseCapacity(productionState.warehouseLevel, expansion);
  const isWarehouseFull = warehouseUsed >= warehouseCap;

  // 5-Step "First Day in RXHQ" Interactive Onboarding
  const onboardingSteps = useMemo(() => {
    const hasCraftedOrShipped =
      productionState.manualCraftsCount > 0 ||
      productionState.ordersShipped > 0 ||
      productionState.activeDeliveries.length > 0 ||
      productionState.totalSalesRx > 0;
    const hasStartedBuild = plotsBuilt > 0 || wingsBuiltCount > 0 || activeBuilds.length > 0;
    const hasMintedRx = (player.totalRxMinted ?? 0) >= 1 || player.rxCoins >= 1;

    return [
      {
        id: 'day1_earn_mrx',
        bodySl: 'Klikni robotka RXDEV1 v pisarni. Vsak klik ti prinese mRX, osnovni denar igre.',
        bodyEn: 'Tap the RXDEV1 robot in the office. Every tap earns mRX, the basic money of the game.',
        ctaSl: 'Pokaži robotka',
        ctaEn: 'Show the robot',
        titleSl: 'Zberi prvih 40 mRX (klikaj 3D robote)',
        titleEn: 'Earn your first 40 mRX (tap 3D robots)',
        rewardMrx: 50,
        rewardRx: 0,
        rewardGems: 0,
        rewardLabel: '+50 mRX',
        completed: player.coins >= 40 || maxAgentLevel >= 2 || hasMintedRx,
        onGo: () => onSelectAgent('scout'),
      },
      {
        id: 'day1_upgrade_bot',
        bodySl: 'Pri robotku pritisni zeleni gumb »Nadgradi«. Višji nivo zasluži več mRX na sekundo.',
        bodyEn: 'Press the green “Upgrade” button on your robot. A higher level earns more mRX per second.',
        ctaSl: 'Odpri Pisarno',
        ctaEn: 'Open Office',
        titleSl: 'Nadgradi prvega robota na Nivo 2+',
        titleEn: 'Upgrade your first robot to Lv.2+',
        rewardMrx: 100,
        rewardRx: 0,
        rewardGems: 0,
        rewardLabel: '+100 mRX',
        completed: maxAgentLevel >= 2,
        onGo: () => onSelectTab('office'),
      },
      {
        id: 'day1_craft_or_ship',
        bodySl: 'V Proizvodnji pritisni zeleni gumb »Izdelaj«. Izdelke nato prodaš ali pošlješ strankam.',
        bodyEn: 'In the Factory, press the green “Craft” button. Then sell the products or ship them to buyers.',
        ctaSl: 'Odpri Proizvodnjo',
        ctaEn: 'Open Factory',
        titleSl: 'Izdelaj izdelek ali pošlji B2B dostavo',
        titleEn: 'Craft a product or ship a B2B order',
        rewardMrx: 150,
        rewardRx: 0,
        rewardGems: 0,
        rewardLabel: '+150 mRX',
        completed: hasCraftedOrShipped,
        onGo: () => onSelectTab('market'),
      },
      {
        id: 'day1_first_build',
        bodySl: 'V Širitvi izberi prvo parcelo in začni gradnjo. Stavba nato ves čas povečuje zaslužek.',
        bodyEn: 'In Expand, pick your first plot and start building. It then boosts your income all the time.',
        ctaSl: 'Odpri Širitev',
        ctaEn: 'Open Expand',
        titleSl: 'Začni 1. zunanjo parcelo ali 3D krilo',
        titleEn: 'Start your 1st City Plot or 3D Wing',
        rewardMrx: 300,
        rewardRx: 0,
        rewardGems: 0,
        rewardLabel: '+300 mRX',
        completed: hasStartedBuild,
        onGo: () => onSelectTab('expansion'),
      },
      {
        id: 'day1_mint_rx',
        bodySl: 'V Menjalnici zamenjaj 1.000 mRX za 1 redki RX. Z RX kupuješ najboljše stvari.',
        bodyEn: 'In the Exchange, swap 1,000 mRX for 1 scarce RX. RX buys the best things.',
        ctaSl: 'Odpri Menjalnico',
        ctaEn: 'Open Exchange',
        titleSl: 'Skuj prvi redki RX (1.000 mRX → 1 RX)',
        titleEn: 'Mint your first scarce RX (1,000 mRX → 1 RX)',
        rewardMrx: 0,
        rewardRx: 1,
        rewardGems: 0,
        rewardLabel: '+1 RX',
        completed: hasMintedRx,
        onGo: () => (onOpenExchange ? onOpenExchange() : onSelectTab('office')),
      },
    ];
  }, [
    activeBuilds.length,
    maxAgentLevel,
    onOpenExchange,
    onSelectAgent,
    onSelectTab,
    player.coins,
    player.rxCoins,
    player.totalRxMinted,
    plotsBuilt,
    productionState.activeDeliveries.length,
    productionState.manualCraftsCount,
    productionState.ordersShipped,
    productionState.totalSalesRx,
    wingsBuiltCount,
  ]);

  const claimableOnboardingCount = onboardingSteps.filter(
    (s) => s.completed && !claimedSteps.includes(s.id)
  ).length;
  const allOnboardingClaimed = onboardingSteps.every((s) => claimedSteps.includes(s.id));
  const nextOnboardingStep =
    onboardingSteps.find((s) => s.completed && !claimedSteps.includes(s.id)) ??
    onboardingSteps.find((s) => !claimedSteps.includes(s.id)) ??
    null;

  const handleClaimStep = (step: (typeof onboardingSteps)[number]) => {
    if (!step.completed || claimedSteps.includes(step.id)) return;
    soundEngine.playCrate();
    const next = [...claimedSteps, step.id];
    setClaimedSteps(next);
    try {
      localStorage.setItem(ONBOARDING_CLAIMED_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    onClaimOnboardingStep?.({
      id: step.id,
      titleSl: step.titleSl,
      titleEn: step.titleEn,
      rewardMrx: step.rewardMrx,
      rewardRx: step.rewardRx,
      rewardGems: step.rewardGems,
    });
  };

  // Next Milestone Progress Bar (tangible progress toward next 1 RX mint)
  const nextMilestone = useMemo(() => {
    const modMrx = player.coins % MRX_PER_RX;
    const readyMint = Math.floor(player.coins / MRX_PER_RX);
    if (readyMint >= 1) {
      return {
        label: sl
          ? `Pripravljeno za kovanje: +${readyMint} RX`
          : `Ready to mint: +${readyMint} RX`,
        pct: 100,
        detail: `${formatCompact(player.coins, 0)} mRX`,
      };
    }
    const pct = Math.min(99, Math.max(2, Math.round((modMrx / MRX_PER_RX) * 100)));
    return {
      label: sl ? 'Naslednji 1 redki RX' : 'Next 1 scarce RX',
      pct,
      detail: `${Math.floor(modMrx)} / ${MRX_PER_RX} mRX`,
    };
  }, [player.coins, sl]);

  const primaryGuide = useMemo<GuideStep>(() => {
    // 1. Live 3D Events (VIP Flash Contract / Golden Drone / Golden Crate)
    if (vipContract) {
      const botName = t.agents[vipContract.agentId].name;
      return {
        id: 'vip-contract',
        tag: sl ? 'Nujno v 3D' : 'Live 3D Event',
        title: sl ? `VIP pogodba pri ${botName}!` : `VIP Contract at ${botName}!`,
        body: sl
          ? `Nad mizo ${botName} se vrti zlata VIP pogodba (+${formatCompact(vipContract.rewardRx, 0)} mRX in +${vipContract.rewardEnergy} ⚡). Klikni jo v 3D pisarni!`
          : `A golden VIP contract is spinning above ${botName} (+${formatCompact(vipContract.rewardRx, 0)} mRX & +${vipContract.rewardEnergy} ⚡). Click it in the 3D office!`,
        ctaLabel: sl ? `Pokaži ${botName}` : `Focus ${botName}`,
        tone: 'brass',
        urgent: true,
        onAction: () => onSelectAgent(vipContract.agentId),
      };
    }

    if (goldenDroneActive || goldenCrate) {
      return {
        id: 'golden-drop',
        tag: sl ? 'Bonus v 3D' : '3D Bonus',
        title: goldenDroneActive
          ? sl
            ? 'VIP dron leti nad HQ!'
            : 'VIP drone flying overhead!'
          : sl
            ? 'Zlati zaboj v pisarni!'
            : 'Golden Crate spawned!',
        body: goldenDroneActive
          ? sl
            ? 'Klikni VIP dron nad pisarno. Pride le nekajkrat na dan in edini lahko prinese diamant!'
            : 'Click the VIP drone above HQ. It comes only a few times a day and can bring a diamond!'
          : sl
            ? 'Poglej po tleh 3D pisarne in klikni zlati zaboj za takojšnjo nagrado mRX!'
            : 'Spot the glowing Golden Crate on the 3D floor and tap it for instant mRX!',
        ctaLabel: sl ? 'Odpri Misije' : 'Open Quests',
        tone: 'brass',
        urgent: true,
        onAction: () => onSelectTab('quests'),
      };
    }

    // 1.5. MW Power Grid Overload Warning
    if (powerGrid && powerGrid.efficiencyPct < 95) {
      return {
        id: 'power-grid-low',
        tag: sl ? 'Omrežje MW' : 'Power Grid',
        title: sl
          ? `Učinkovitost omrežja ${powerGrid.efficiencyPct}%!`
          : `Grid Efficiency at ${powerGrid.efficiencyPct}%!`,
        body: sl
          ? `Poraba (${powerGrid.loadMw} MW) presega moč (${powerGrid.supplyMw} MW). Zgradi Zahodno Solarno Polje ali razišči Pametno Omrežje za polnih 100 %!`
          : `Power load (${powerGrid.loadMw} MW) exceeds supply (${powerGrid.supplyMw} MW). Upgrade West Solar Park or research Smart Grid for 100%!`,
        ctaLabel: sl ? 'Odpri 3D Parcele' : 'Open City Plots',
        tone: 'brass',
        urgent: true,
        onAction: () => onSelectTab('expansion'),
      };
    }

    // 2. Daily 7-Day Streak ready
    if (canClaimStreak) {
      return {
        id: 'daily-streak',
        tag: sl ? 'Dnevna nagrada' : 'Daily Bonus',
        title: sl ? 'Prevzemi 7-dnevni niz!' : 'Claim your 7-Day Streak!',
        body: sl
          ? 'V Trgovini te čaka brezplačna dnevna nagrada (mRX, redki RX kovanci, Energija ⚡ in Diamanti 💎).'
          : 'Your free daily streak chest (mRX, scarce RX, Energy ⚡ & Diamonds 💎) is waiting in the Shop.',
        ctaLabel: sl ? 'Odpri Trgovino' : 'Open Shop',
        tone: 'brass',
        urgent: true,
        onAction: () => onSelectTab('shop'),
      };
    }

    // 2.5. Ready to mint scarce RXcoin in Exchange (1,000 mRX = 1 RX)
    if (player.coins >= MRX_PER_RX && onOpenExchange && player.rxCoins < 3) {
      const mintable = Math.floor(player.coins / MRX_PER_RX);
      return {
        id: 'mint-rx-exchange',
        tag: sl ? 'RX Menjalnica' : 'RX Exchange',
        title: sl
          ? `Zamenjaj mRX v +${mintable} redki RX!`
          : `Mint +${mintable} scarce RX now!`,
        body: sl
          ? `Nabral si ${formatCompact(player.coins, 0)} mRX. Pretvori 1.000 mRX = 1 RX za redke nadgradnje, parcele in RAXDEV Trgovino!`
          : `You earned ${formatCompact(player.coins, 0)} mRX. Convert 1,000 mRX = 1 RX for scarce upgrades, city plots & Shop!`,
        ctaLabel: sl ? 'Odpri RX Menjalnico' : 'Open RX Exchange',
        tone: 'brass',
        urgent: true,
        onAction: onOpenExchange,
      };
    }

    // 3. Claimable Quests or Achievements
    if (claimableQuestsCount > 0) {
      return {
        id: 'claim-quests',
        tag: sl ? 'Dokončano' : 'Completed',
        title: sl
          ? `Prevzemi nagrade misij (${claimableQuestsCount})`
          : `Claim Quest Rewards (${claimableQuestsCount})`,
        body: sl
          ? 'Opravil si dnevno misijo ali karierni dosežek! Prevzemi svoje RAX Diamante in RXP.'
          : 'You completed a daily quest or career milestone! Collect your RAX Diamonds and RXP.',
        ctaLabel: sl ? 'Prevzemi v Misijah' : 'Claim in Quests',
        tone: 'emerald',
        urgent: true,
        onAction: () => onSelectTab('quests'),
      };
    }

    // 4. Ready B2B Orders in Production
    if (readyOrdersCount > 0) {
      return {
        id: 'ship-orders',
        tag: sl ? 'Flota & B2B' : 'Fleet & B2B',
        title: sl
          ? `Odpošlji B2B dostavo (${readyOrdersCount})`
          : `Dispatch B2B Delivery (${readyOrdersCount})`,
        body: sl
          ? 'V skladišču imaš zalogo za naročilo stranke. Pošlji dostavno floto za velik zaslužek mRX, redki RX in RXP!'
          : 'You have stocked goods for a buyer order. Dispatch your fleet for mRX, scarce RX & RXP!',
        ctaLabel: sl ? 'Odpri Floto' : 'Open Fleet',
        tone: 'emerald',
        urgent: true,
        onAction: () => onSelectTab('market'),
      };
    }

    // 5. Pending Agent Approvals
    if (pendingApprovalsCount > 0) {
      return {
        id: 'approvals',
        tag: sl ? 'Direktor HQ' : 'Executive',
        title: sl
          ? `Odobri predloge robotkov (${pendingApprovalsCount})`
          : `Approve Robot Proposals (${pendingApprovalsCount})`,
        body: sl
          ? 'Tvoji robotki čakajo na tvoj podpis za nove nadgradnje. Vsaka odobritev prinese mRX, RXP in 💎!'
          : 'Your robots are waiting for executive sign-off. Each approval pays mRX, RXP & 💎!',
        ctaLabel: sl ? 'Odpri Odobritve' : 'Open Approvals',
        tone: 'brass',
        urgent: true,
        onAction: () => onSelectTab('approvals'),
      };
    }

    // 5.5. Idle R&D Research Lab
    if (
      !expansion.research?.active &&
      expansion.research.completed.length < 12 &&
      player.coins >= 320
    ) {
      return {
        id: 'start-rd-research',
        tag: sl ? 'R&D Drevo' : 'R&D Lab',
        title: sl ? 'Začni R&D raziskavo!' : 'Start an R&D Research!',
        body: sl
          ? 'R&D laboratorij je prost. Razišči hitrejše majnanje, 2. gradbeno ekipo, tovorne drone ali pametno MW omrežje!'
          : 'Your R&D lab is idle. Research faster mining, a 2nd Builder Crew, Cargo Drones, or Smart Grid!',
        ctaLabel: sl ? 'Odpri R&D Drevo' : 'Open R&D Tree',
        tone: 'emerald',
        onAction: () => onSelectTab('market'),
      };
    }

    // 6. Unlockable New Robot
    for (const id of AGENT_ORDER) {
      const st = agents[id];
      if (!st.unlocked) {
        const cfg = AGENT_CONFIGS[id];
        const req = getUnlockRequirementStatus(id, agents, bridgeState, lang);
        if (req.met && player.coins >= cfg.unlockCost) {
          return {
            id: `unlock-${id}`,
            tag: sl ? 'Nov robotek' : 'New Robot',
            title: sl
              ? `Odkleni ${t.agents[id].name}!`
              : `Unlock ${t.agents[id].name}!`,
            body: sl
              ? `Imaš dovolj mRX (${formatCompact(cfg.unlockCost, 1)} mRX) in izpolnjen pogoj. Aktiviraj novo 3D pisarno in povečaj rudarjenje!`
              : `You meet the condition and have ${formatCompact(cfg.unlockCost, 1)} mRX. Activate this new 3D office to boost output!`,
            ctaLabel: sl ? `Odkleni ${t.agents[id].name}` : `Unlock ${t.agents[id].name}`,
            tone: 'emerald',
            urgent: true,
            onAction: () => onSelectAgent(id),
          };
        }
      }
    }

    // 7. Affordable 3D Wing or Expansion Phase
    const westCost = getSpatialWingUpgradeCost('westWing', expansion.westWingLevel ?? 0);
    const eastCost = getSpatialWingUpgradeCost('eastWing', expansion.eastWingLevel ?? 0);
    const skyCost = getSpatialWingUpgradeCost('skyDeck', expansion.skyDeckLevel ?? 0);
    if (
      (westCost !== null && player.coins >= westCost) ||
      (eastCost !== null && player.coins >= eastCost) ||
      (skyCost !== null && player.coins >= skyCost) ||
      (!expansion.skyscraperUnlocked &&
        canUnlockSkyscraper(agents).ready &&
        player.coins >= PHASE_COSTS.skyscraperUnlock) ||
      (!expansion.factoryUnlocked &&
        canUnlockFactory(expansion).ready &&
        player.coins >= PHASE_COSTS.factoryUnlock) ||
      (!expansion.campusUnlocked &&
        canUnlockCampus(expansion).ready &&
        player.coins >= PHASE_COSTS.campusUnlock)
    ) {
      return {
        id: 'expand-hq',
        tag: sl ? 'Širitev 3D' : '3D Expansion',
        title: sl ? 'Zgradi novo 3D krilo ali fazo!' : 'Build a new 3D Wing or Phase!',
        body: sl
          ? 'Imaš dovolj mRX za širitev stavbe RXHQ (Parcele, Levo R&D krilo, Desni terminal ali Sky-Deck). To trajno množi zaslužek!'
          : 'You can afford an RXHQ expansion (City Plots, West R&D Wing, East Terminal, or Sky-Deck) for permanent bonuses!',
        ctaLabel: sl ? 'Odpri Širitev' : 'Open Expansion',
        tone: 'brass',
        urgent: true,
        onAction: () => onSelectTab('expansion'),
      };
    }

    // 8. Offline Vault ready
    if (player.offlineVaultRx >= 30) {
      return {
        id: 'claim-vault',
        tag: sl ? 'Trezor' : 'Vault',
        title: sl
          ? `Izprazni trezor (+${formatCompact(player.offlineVaultRx, 0)} mRX)`
          : `Collect Vault (+${formatCompact(player.offlineVaultRx, 0)} mRX)`,
        body: sl
          ? 'V trezorju pisarn so se nabrali dodatni mRX kovanci. Prevzemi jih v oknu Pisarne!'
          : 'Extra mRX coins accumulated in your office vault. Claim them in Offices!',
        ctaLabel: sl ? 'Odpri Pisarne' : 'Open Offices',
        tone: 'emerald',
        onAction: () => onSelectTab('office'),
      };
    }

    // 9. Warehouse Full -> Sell or upgrade
    if (isWarehouseFull) {
      return {
        id: 'warehouse-full',
        tag: sl ? 'Skladišče polno' : 'Warehouse Full',
        title: sl ? 'Prodaj izdelke ali razširi skladišče' : 'Sell stock or expand warehouse',
        body: sl
          ? `Skladišče je polno (${warehouseUsed}/${warehouseCap}). Prodaj izdelke na trgu za takojšnje mRX, da proizvodnja teče naprej!`
          : `Warehouse is full (${warehouseUsed}/${warehouseCap}). Sell items on the market for instant mRX so lines keep crafting!`,
        ctaLabel: sl ? 'Odpri Trg' : 'Open Market',
        tone: 'brass',
        onAction: () => onSelectTab('market'),
      };
    }

    // 10. 1.5x Turbo ready
    if (!isOverdriveActive && bridgeState.energy >= TURBO_ENERGY_COST) {
      return {
        id: 'trigger-turbo',
        tag: sl ? 'Pospešek' : 'Boost Ready',
        title: sl ? 'Aktiviraj 1,5× Turbo način!' : 'Activate 1.5× Turbo Mode!',
        body: sl
          ? `Imaš ${Math.floor(bridgeState.energy)} ⚡ Energije. Vklopi 1,5× Turbo za hitrejše rudarjenje vseh pisarn in proizvodnih linij!`
          : `You have ${Math.floor(bridgeState.energy)} ⚡ Energy. Trigger 1.5× Turbo to boost all office and factory output!`,
        ctaLabel: sl
          ? `Aktiviraj Turbo (-${TURBO_ENERGY_COST} ⚡)`
          : `Trigger Turbo (-${TURBO_ENERGY_COST} ⚡)`,
        tone: 'emerald',
        onAction: onTriggerOverdrive,
      };
    }

    // 11. Best Affordable Robot Upgrade
    let bestUpgradeId: AgentId | null = null;
    let bestUpgradeCost = Infinity;
    for (const id of AGENT_ORDER) {
      const st = agents[id];
      if (!st.unlocked) continue;
      const cost = getUpgradeCost(id, st.level);
      if (player.coins >= cost && cost < bestUpgradeCost) {
        bestUpgradeCost = cost;
        bestUpgradeId = id;
      }
    }
    if (bestUpgradeId) {
      const botName = t.agents[bestUpgradeId].name;
      const nextLv = agents[bestUpgradeId].level + 1;
      return {
        id: `upgrade-${bestUpgradeId}`,
        tag: sl ? 'Nadgradnja' : 'Upgrade',
        title: sl ? `Nadgradi ${botName} na Lv.${nextLv}` : `Upgrade ${botName} to Lv.${nextLv}`,
        body: sl
          ? `Za ${formatCompact(bestUpgradeCost, 1)} mRX povečaj zaslužek pisarne ${botName}. Ob Lv.10, 25 in 50 dobiš evolucijski množitelj!`
          : `Spend ${formatCompact(bestUpgradeCost, 1)} mRX to boost ${botName}'s office. Reach Lv.10, 25 & 50 for evolution multipliers!`,
        ctaLabel: sl ? `Pokaži ${botName}` : `Focus ${botName}`,
        tone: 'emerald',
        onAction: () => onSelectAgent(bestUpgradeId),
      };
    }

    // 12. Next Locked Robot Goal or Manual Craft / Tap
    const nextLocked = AGENT_ORDER.find((id) => !agents[id].unlocked);
    if (nextLocked) {
      const cfg = AGENT_CONFIGS[nextLocked];
      const req = getUnlockRequirementStatus(nextLocked, agents, bridgeState, lang);
      const missingRx = Math.max(0, cfg.unlockCost - player.coins);
      return {
        id: `goal-${nextLocked}`,
        tag: sl ? 'Naslednji cilj' : 'Next Milestone',
        title: sl
          ? `Naslednji cilj: ${t.agents[nextLocked].name}`
          : `Next Goal: ${t.agents[nextLocked].name}`,
        body: !req.met
          ? sl
            ? `Pogoj za ${t.agents[nextLocked].name}: ${req.label} (${req.progress}). Medtem klikaj robotke v 3D ali ročno izdeluj čipe v Proizvodnji!`
            : `Requirement for ${t.agents[nextLocked].name}: ${req.label} (${req.progress}). Tap 3D robots or craft items in Factory meanwhile!`
          : sl
            ? `Manjka še ${formatCompact(missingRx, 1)} mRX za odklep ${t.agents[nextLocked].name}. Klikni robotke v 3D ali prodaj izdelke v Proizvodnji!`
            : `Need ${formatCompact(missingRx, 1)} more mRX to unlock ${t.agents[nextLocked].name}. Tap 3D robots or sell goods in Factory!`,
        ctaLabel: sl ? 'Ročna izdelava' : 'Craft & Sell',
        tone: 'brass',
        onAction: () => onSelectTab('market'),
      };
    }

    return {
      id: 'craft-boost',
      tag: sl ? 'Rast HQ' : 'HQ Growth',
      title: sl ? 'Izdeluj izdelke & širi kampus' : 'Craft goods & expand campus',
      body: sl
        ? 'Vseh 6 robotkov dela! Izdeluj in pošiljaj B2B pogodbe v Proizvodnji, opravi dnevne Misije ali gradi parcele v Širitvi.'
        : 'All 6 robots are online! Craft & ship B2B orders in Factory, finish Daily Quests, or build City Plots in Expansion.',
      ctaLabel: sl ? 'Odpri Proizvodnjo' : 'Open Factory',
      tone: 'emerald',
      onAction: () => onSelectTab('market'),
    };
  }, [
    agents,
    bridgeState,
    canClaimStreak,
    claimableQuestsCount,
    expansion,
    goldenCrate,
    goldenDroneActive,
    isOverdriveActive,
    isWarehouseFull,
    lang,
    onOpenExchange,
    onSelectAgent,
    onSelectTab,
    onTriggerOverdrive,
    pendingApprovalsCount,
    player.coins,
    player.offlineVaultRx,
    player.rxCoins,
    powerGrid,
    readyOrdersCount,
    sl,
    t.agents,
    vipContract,
    warehouseCap,
    warehouseUsed,
  ]);

  // Prvi dan: en sam jasen naslednji korak. Prekine ga le preobremenjeno omrežje.
  const liveEvent = primaryGuide.id === 'power-grid-low';
  // Koliko mRX še manjka za korak, ki stane (prva parcela, prvo kovanje RX).
  const stepCost =
    nextOnboardingStep?.id === 'day1_first_build'
      ? Math.min(...CITY_PLOT_ORDER.map((k) => CITY_PLOT_CONFIGS[k].levels[0]).filter((l) => l.costRx <= player.rxCoins).map((l) => l.costMrx))
      : nextOnboardingStep?.id === 'day1_mint_rx'
        ? MRX_PER_RX
        : 0;
  const stepMissing =
    nextOnboardingStep && !nextOnboardingStep.completed && Number.isFinite(stepCost)
      ? Math.max(0, Math.ceil(stepCost - player.coins))
      : 0;
  const guide: GuideStep =
    nextOnboardingStep && !liveEvent
      ? {
          id: nextOnboardingStep.id,
          tag: sl
            ? `Korak ${onboardingSteps.indexOf(nextOnboardingStep) + 1} od ${onboardingSteps.length}`
            : `Step ${onboardingSteps.indexOf(nextOnboardingStep) + 1} of ${onboardingSteps.length}`,
          title: sl ? nextOnboardingStep.titleSl : nextOnboardingStep.titleEn,
          body: nextOnboardingStep.completed
            ? sl
              ? 'Odlično, korak je opravljen! Prevzemi nagrado in pokazal ti bom naslednjega.'
              : 'Great, this step is done! Claim the reward and I will show you the next one.'
            : stepMissing > 0
              ? sl
                ? `Za ta korak rabiš ${stepCost} mRX, manjka ti še ${stepMissing}. Najhitreje jih dobiš, če v Proizvodnji izdeluješ in prodajaš izdelke.`
                : `This step needs ${stepCost} mRX and you are ${stepMissing} short. The fastest way is to craft and sell products in the Factory.`
              : sl
                ? nextOnboardingStep.bodySl
                : nextOnboardingStep.bodyEn,
          ctaLabel: nextOnboardingStep.completed
            ? sl
              ? `Prevzemi ${nextOnboardingStep.rewardLabel}`
              : `Claim ${nextOnboardingStep.rewardLabel}`
            : stepMissing > 0
              ? sl
                ? 'Zasluži v Proizvodnji'
                : 'Earn in the Factory'
              : sl
                ? nextOnboardingStep.ctaSl
                : nextOnboardingStep.ctaEn,
          tone: nextOnboardingStep.completed ? 'brass' : 'emerald',
          urgent: true,
          onAction: () =>
            nextOnboardingStep.completed
              ? handleClaimStep(nextOnboardingStep)
              : stepMissing > 0
                ? onSelectTab('market')
                : nextOnboardingStep.onGo(),
        }
      : primaryGuide;

  const doneInWindow = hidden && Boolean(nextOnboardingStep?.completed);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-rxdone', doneInWindow);
    return () => document.documentElement.removeAttribute('data-rxdone');
  }, [doneInWindow]);

  // Zavihek in gumb, ki ju v meniju in oknih označi utripajoč obroč.
  const beaconTab = nextOnboardingStep?.completed && !liveEvent ? '' : stepMissing > 0 ? 'market' : GUIDE_TAB[guide.id] ?? '';
  const beaconStep = !liveEvent && nextOnboardingStep && !nextOnboardingStep.completed ? nextOnboardingStep.id : '';
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.rxnext = beaconTab;
    el.dataset.rxstep = beaconStep;
    return () => {
      delete el.dataset.rxnext;
      delete el.dataset.rxstep;
    };
  }, [beaconTab, beaconStep]);

  const roadmapItems = useMemo(() => {
    return [
      {
        label: sl ? 'Odkleni vseh 6 robotkov' : 'Unlock all 6 robots',
        progress: `${unlockedCount}/6`,
        done: unlockedCount >= 6,
        onClick: () => onSelectTab('office'),
      },
      {
        label: sl ? 'Zgradi 4 zunanje 3D parcele' : 'Build 4 exterior 3D plots',
        progress: `${plotsBuilt}/12`,
        done: plotsBuilt >= 4,
        onClick: () => onSelectTab('expansion'),
      },
      {
        label: sl ? 'Odpošlji B2B floto & R&D' : 'Ship B2B fleet & R&D',
        progress: `${productionState.ordersShipped} · ${expansion.research.completed.length}/12`,
        done: productionState.ordersShipped >= 3 && expansion.research.completed.length >= 3,
        onClick: () => onSelectTab('market'),
      },
      {
        label: sl ? `3D Krila (${maxCrews} gradb. ekipe)` : `3D Wings (${maxCrews} builder crews)`,
        progress: `${wingsBuiltCount}/9`,
        done: wingsBuiltCount >= 3,
        onClick: () => onSelectTab('expansion'),
      },
      {
        label: sl ? 'Orbitalni Megaprojekt (5 faz)' : 'Orbital Megaproject (5 stages)',
        progress: `${expansion.megaprojectStage ?? 0}/5`,
        done: (expansion.megaprojectStage ?? 0) >= 5,
        onClick: () => onSelectTab('expansion'),
      },
    ];
  }, [
    expansion.megaprojectStage,
    expansion.research.completed.length,
    maxCrews,
    onSelectTab,
    plotsBuilt,
    productionState.ordersShipped,
    sl,
    unlockedCount,
    wingsBuiltCount,
  ]);

  const glossaryCards = useMemo(
    () => [
      {
        id: 'gl-mrx',
        icon: <ArrowRightLeft className="w-3.5 h-3.5 text-[#F5B951]" />,
        title: sl ? 'mRX → Redki RX (1.000 : 1)' : 'mRX → Scarce RX (1,000 : 1)',
        desc: sl
          ? 'Roboti počasi rudarijo mRX. Pri 1.000 mRX jih v Menjalnici zamenjaj za 1 redki RX za parcele, krila in Pocket OS.'
          : 'Robots mine mRX steadily. At 1,000 mRX, mint 1 scarce RX in Exchange for plots, wings & Pocket OS.',
        cta: sl ? 'Menjalnica' : 'Exchange',
        onClick: () => (onOpenExchange ? onOpenExchange() : onSelectTab('office')),
      },
      {
        id: 'gl-mw',
        icon: <Cpu className="w-3.5 h-3.5 text-emerald-400" />,
        title: sl ? 'MW Elektro Omrežje (OpEx)' : 'MW Power Grid (OpEx)',
        desc: sl
          ? 'Pisarne in krila porabljajo MW. Če poraba preseže moč, hitrost pade — zgradi Zahodno Solarno Polje!'
          : 'Offices and wings consume MW. Overload slows output — build West Solar Park to stay at 100%!',
        cta: sl ? 'Parcele' : 'City Plots',
        onClick: () => onSelectTab('expansion'),
      },
      {
        id: 'gl-fleet',
        icon: <Truck className="w-3.5 h-3.5 text-sky-300" />,
        title: sl ? 'Surovine, Izdelki & Flota' : 'Materials, Goods & Fleet',
        desc: sl
          ? 'Surovine se pretvarjajo v izdelke. Pošlji jih po avtocesti z B2B floto iz nakladalne rampe za velik mRX + RX.'
          : 'Refine raw materials into products, then dispatch fleet vans off the loading ramp for huge B2B payouts.',
        cta: sl ? 'Proizvodnja' : 'Factory',
        onClick: () => onSelectTab('market'),
      },
      {
        id: 'gl-crews',
        icon: <Hammer className="w-3.5 h-3.5 text-amber-300" />,
        title: sl ? 'Gradbene Ekipe & Časovniki' : 'Builder Crews & Timers',
        desc: sl
          ? '3D gradnje tečejo v realnem času (tudi offline). Odkleni več ekip v R&D ali skrajšaj za -15m z ⚡/💎.'
          : '3D constructions run offline in real time. Unlock extra crews in R&D or speed up -15m with ⚡/💎.',
        cta: sl ? 'Širitev' : 'Expand',
        onClick: () => onSelectTab('expansion'),
      },
    ],
    [onOpenExchange, onSelectTab, sl]
  );

  if (hidden) {
    if (!nextOnboardingStep?.completed) return null;
    return (
      <button
        type="button"
        onClick={() => handleClaimStep(nextOnboardingStep)}
        className="rx-step-done rxhq-btn-brass"
      >
        <CheckCircle2 className="w-5 h-5 shrink-0" />
        <span>
          {sl ? 'Korak opravljen! Prevzemi' : 'Step done! Claim'} {nextOnboardingStep.rewardLabel}
        </span>
      </button>
    );
  }

  return (
    <aside
      className="fixed bottom-[76px] sm:bottom-[72px] left-2.5 sm:left-5 z-30 flex flex-col items-start gap-2 pointer-events-none max-w-[calc(100vw-20px)]"
      aria-label={sl ? 'RX Vodnik pomočnik' : 'RX Guide Assistant'}
    >
      {/* Expanded Obsidian & Brushed Brass Guide Card */}
      {expanded && (
        <div className="pointer-events-auto rxhq-modal-frame relative w-[calc(100vw-20px)] max-w-[356px] rounded-2xl overflow-hidden animate-panel-in">
          <RxFrameCorners sizeClass="w-2 h-2" />
          <div className="rxhq-brass-hairline h-[2px] w-full" aria-hidden="true" />

          {/* Header with properly framed 3D RXDEV1 robot portrait */}
          <div className="px-3.5 py-2.5 bg-[#17130F] border-b border-[#D6A85A]/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl p-1 bg-emerald-500/12 border border-[#D6A85A]/38 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                {guidePortrait ? (
                  <img
                    src={guidePortrait}
                    alt="RXDEV1 Vodnik"
                    className="w-full h-full object-contain scale-[0.94] drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]"
                  />
                ) : (
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xs font-bold text-[#FAF6EF] truncate">
                    {sl ? 'RXDEV1 Vodnik' : 'RXDEV1 Guide'}
                  </span>
                  <span className="font-mono text-[10px] text-[#E6BE73] truncate">
                    · {guide.tag}
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-stone-400 truncate">
                  <span className="text-emerald-400">+{formatRate(rxPerSec)} mRX</span>
                  {' · '}
                  <span className="text-amber-300">{formatCompact(player.rxCoins, 0)} RX</span>
                  {' · '}
                  <span className="text-violet-300">+{formatRate(lpPerSec)} RXP</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleExpanded(false)}
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-white/6 hover:bg-white/12 border border-[#D6A85A]/22 text-stone-300 hover:text-white cursor-pointer shrink-0"
              title={sl ? 'Skrči vodnika' : 'Minimize guide'}
              aria-label={sl ? 'Skrči vodnika' : 'Minimize guide'}
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Tab Sub-Navigation: Nasvet / Koraki / Vodnik (?) */}
          <div className="px-2.5 py-1.5 bg-[#14100C] border-b border-[#D6A85A]/16 grid grid-cols-3 gap-1">
            {(
              [
                {
                  id: 'hint' as const,
                  label: sl ? 'Nasvet' : 'Hint',
                  badge: claimableOnboardingCount > 0 ? claimableOnboardingCount : undefined,
                },
                {
                  id: 'roadmap' as const,
                  label: sl ? 'Koraki' : 'Roadmap',
                },
                {
                  id: 'glossary' as const,
                  label: sl ? 'Vodnik ?' : 'Guide ?',
                },
              ] as const
            ).map((item) => {
              const active = subView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setSubView(item.id);
                  }}
                  className={`min-h-[32px] px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#262018] text-[#FAF6EF] border border-[#D6A85A]/42'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <span>{item.label}</span>
                  {'badge' in item && item.badge !== undefined && (
                    <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded bg-emerald-400 text-black leading-none">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* SUB-VIEW 1: LIVE HINT + NEXT MILESTONE + DAY 1 ONBOARDING */}
          {subView === 'hint' && (
            <div className="p-3.5 bg-[#120F0C] space-y-3 max-h-[54vh] overflow-y-auto">
              <div>
                <h3 className="font-display text-sm font-bold text-[#FAF6EF] leading-snug">
                  {guide.title}
                </h3>
                <p className="mt-1 text-xs text-stone-300/90 leading-relaxed">
                  {guide.body}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  guide.onAction();
                }}
                className={`w-full min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  guide.tone === 'brass' ? 'rxhq-btn-brass' : 'rxhq-btn-emerald'
                }`}
              >
                <span>{guide.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>

              {/* Next Milestone Live Progress Bar */}
              <div className="rounded-xl bg-black/38 border border-[#D6A85A]/18 px-3 py-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-[#E6BE73] font-semibold truncate">
                    {nextMilestone.label}
                  </span>
                  <span className="text-stone-300 tabular-nums shrink-0">
                    {nextMilestone.detail}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#F5B951] transition-all duration-300"
                    style={{ width: `${nextMilestone.pct}%` }}
                  />
                </div>
              </div>

              {/* 5-Step "First Day in RXHQ" Interactive Onboarding */}
              {!allOnboardingClaimed && (
                <div className="pt-2 border-t border-[#D6A85A]/18 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
                    <span className="text-[#F6D998] font-bold inline-flex items-center gap-1">
                      <Gift className="w-3 h-3 text-emerald-400" />
                      {sl ? 'Prvi dan v RXHQ' : 'First Day in RXHQ'}
                    </span>
                    <span className="text-stone-400 tabular-nums">
                      {claimedSteps.length}/{onboardingSteps.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {onboardingSteps.map((step) => {
                      const claimed = claimedSteps.includes(step.id);
                      const claimable = step.completed && !claimed;
                      return (
                        <div
                          key={step.id}
                          aria-current={step.id === nextOnboardingStep?.id ? 'step' : undefined}
                          className={`rx-step rounded-lg px-2.5 py-1.5 border flex items-center justify-between gap-2 transition-colors ${
                            claimed
                              ? 'bg-black/25 border-white/6 opacity-60'
                              : claimable
                                ? 'bg-emerald-500/12 border-emerald-400/45'
                                : 'bg-black/35 border-white/8'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (claimable) {
                                handleClaimStep(step);
                              } else if (!claimed) {
                                soundEngine.playTap();
                                step.onGo();
                              }
                            }}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                claimed
                                  ? 'text-emerald-400'
                                  : claimable
                                    ? 'text-[#F5B951]'
                                    : 'text-stone-600'
                              }`}
                            />
                            <span
                              className={`text-[11px] truncate ${
                                claimed
                                  ? 'line-through text-stone-500'
                                  : claimable
                                    ? 'text-[#FAF6EF] font-semibold'
                                    : 'text-stone-300'
                              }`}
                            >
                              {sl ? step.titleSl : step.titleEn}
                            </span>
                          </button>

                          {claimed ? (
                            <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                              ✓
                            </span>
                          ) : claimable ? (
                            <button
                              type="button"
                              onClick={() => handleClaimStep(step)}
                              className="px-2 py-1 rounded-md rxhq-btn-brass text-[10px] font-mono font-bold shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              {step.rewardLabel}
                            </button>
                          ) : (
                            <span className="font-mono text-[10px] text-[#E6BE73] shrink-0 whitespace-nowrap">
                              {step.rewardLabel}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-VIEW 2: HQ MILESTONE ROADMAP */}
          {subView === 'roadmap' && (
            <div className="p-3.5 bg-[#120F0C] space-y-2 max-h-[54vh] overflow-y-auto">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-stone-400">
                <span>{sl ? 'Pot napredka RXHQ' : 'RXHQ Roadmap'}</span>
                <button
                  type="button"
                  onClick={onOpenPocketOs}
                  className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 cursor-pointer normal-case"
                >
                  <Compass className="w-3 h-3" />
                  <span>Pocket OS (+⚡)</span>
                </button>
              </div>
              {roadmapItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    item.onClick();
                  }}
                  className="w-full min-h-[38px] px-2.5 py-2 rounded-xl bg-black/35 hover:bg-white/[0.06] border border-white/8 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs text-stone-200 truncate">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        item.done ? 'text-emerald-400' : 'text-stone-600'
                      }`}
                    />
                    <span className={item.done ? 'line-through text-stone-400' : ''}>
                      {item.label}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] font-bold text-[#E6BE73] shrink-0">
                    {item.progress}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* SUB-VIEW 3: ILLUSTRATED HOW-TO-PLAY GLOSSARY */}
          {subView === 'glossary' && (
            <div className="p-3.5 bg-[#120F0C] space-y-2 max-h-[54vh] overflow-y-auto">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#E6BE73]">
                <BookOpen className="w-3 h-3" />
                <span>{sl ? 'Hitri priročnik RXHQ 2.1' : 'RXHQ 2.1 Quick Guide'}</span>
              </div>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                {sl
                  ? 'Namig: z miško pokaži (ali na telefonu tapni) katerokoli ikono v zgornji vrstici za razlago v živo.'
                  : 'Tip: hover (or tap on mobile) any icon in the top HUD bar for live explanations.'}
              </p>
              <ul className="rx-legend" aria-label={sl ? 'Pomen barv gumbov' : 'What button colours mean'}>
                {(sl
                  ? [
                      ['emerald', 'Naredi', 'nadgradi, zgradi, potrdi'],
                      ['brass', 'RX in nagrade', 'prevzemi, prodaj, zamenjaj'],
                      ['blue', 'Naroči in pomoč', 'surovine, energija, razlaga'],
                      ['violet', 'Diamanti', 'redko in najmočnejše'],
                      ['off', 'Še ni na voljo', 'manjka denar ali pogoj'],
                    ]
                  : [
                      ['emerald', 'Do it', 'upgrade, build, confirm'],
                      ['brass', 'RX and rewards', 'claim, sell, swap'],
                      ['blue', 'Order and help', 'materials, energy, info'],
                      ['violet', 'Diamonds', 'rare and strongest'],
                      ['off', 'Not yet', 'money or condition missing'],
                    ]
                ).map(([k, name, what]) => (
                  <li key={k}>
                    <i data-k={k} />
                    <b>{name}</b>
                    <span>{what}</span>
                  </li>
                ))}
              </ul>
              <div className="space-y-2">
                {glossaryCards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-xl bg-black/40 border border-[#D6A85A]/18 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#FAF6EF] inline-flex items-center gap-1.5">
                        {card.icon}
                        <span>{card.title}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          card.onClick();
                        }}
                        className="px-2 py-0.5 rounded-md bg-white/8 hover:bg-white/14 border border-[#D6A85A]/28 text-[10px] font-semibold text-[#F6D998] cursor-pointer shrink-0"
                      >
                        {card.cta} ↗
                      </button>
                    </div>
                    <p className="text-[11px] text-stone-300/90 leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Compact Minimized Launcher Bar (Always shows framed Robot Avatar + Next Hint + mRX/RXP Rates) */}
      {!expanded && (
        <div className="pointer-events-auto flex items-center gap-2 max-w-[calc(100vw-134px)] sm:max-w-none">
          <button
            type="button"
            onClick={() => toggleExpanded(true)}
            className={`group rxhq-obsidian-card min-h-[46px] sm:min-h-[48px] pl-1.5 pr-3 sm:pr-3.5 py-1.5 rounded-2xl flex items-center gap-2 sm:gap-2.5 transition-all cursor-pointer max-w-full ${
              guide.urgent || claimableOnboardingCount > 0
                ? 'border-[#E6BE73]/65 shadow-[0_6px_24px_rgba(214,168,90,0.22)]'
                : 'border-[#D6A85A]/34 hover:border-[#E6BE73]/65'
            }`}
          >
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl p-1 bg-emerald-500/14 border border-[#D6A85A]/40 flex items-center justify-center shrink-0 overflow-hidden">
              {guidePortrait ? (
                <img
                  src={guidePortrait}
                  alt="RXDEV1 Vodnik"
                  className="w-full h-full object-contain scale-[0.94]"
                />
              ) : (
                <Zap className="w-4 h-4 text-emerald-400" />
              )}
            </div>
            <div className="text-left min-w-0 flex-1 sm:max-w-[235px]">
              <div className="text-[10px] font-mono font-semibold text-[#E6BE73] truncate flex items-center gap-1.5">
                <span>
                  {sl ? 'RX Vodnik' : 'RX Guide'} · {guide.tag}
                </span>
                {claimableOnboardingCount > 0 && (
                  <span className="px-1 py-0.2 rounded bg-emerald-400 text-black text-[9px] font-bold">
                    +{claimableOnboardingCount}
                  </span>
                )}
              </div>
              <div className="text-xs font-bold text-[#FAF6EF] truncate">
                {nextOnboardingStep?.completed && !liveEvent ? guide.ctaLabel : guide.title}
              </div>
            </div>
            <ChevronUp className="w-4 h-4 text-stone-400 group-hover:text-[#FAF6EF] shrink-0" />
          </button>

          <div className="hidden md:flex items-center gap-2 text-[11px] text-stone-400 bg-[#110E0B]/86 border border-[#D6A85A]/22 rounded-xl px-2.5 py-1.5">
            <span className="font-mono tabular-nums text-emerald-400 font-semibold">
              +{formatRate(rxPerSec)} mRX
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-violet-300">
              +{formatRate(lpPerSec)} RXP
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
