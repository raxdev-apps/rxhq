import type { RaxdevBridgeState } from '../services/raxdevBridge';
import type { AgentConfig, AgentId, AgentState, Lang, LeagueEntry, LeagueTier, PlayerState } from '../types/bothq';
import { ECONOMY_VERSION } from './economyV2';
import {
  getEvolutionMilestone,
  getNeighborSynergyBonus,
  getShopAdditiveBonus,
} from './evolutionAndShop';

/**
 * RXHQ 2.0 — Calibrated Slow-Burn Economy (mRX working currency -> 1,000 mRX = 1 RX)
 *
 * 1. scout   -> RXDEV1 (Green)                   — 0 mRX (Free)
 * 2. oracle  -> Arhitekt (Blue/Teal)             — 220 mRX (Visit >= 1 other RAXDEV app)
 * 3. manager -> Bankir (Orange/Gold)             — 750 mRX (3-day streak)
 * 4. closer  -> Kreativc (Violet)                — 1,900 mRX (Visit >= 3 distinct RAXDEV apps)
 * 5. sparky  -> Analitik / QA (Cyan)             — 4,200 mRX (All 4 basic robots unlocked; +15% HQ)
 * 6. creator -> Inženir / Koordinator (Bronze)   — 8,500 mRX (Lvl 5 in offices 1–4; +20% HQ)
 */
export const AGENT_ORDER: AgentId[] = ['scout', 'oracle', 'manager', 'closer', 'sparky', 'creator'];

export const BASIC_AGENT_IDS: AgentId[] = ['scout', 'oracle', 'manager', 'closer'];

export const TURBO_ENERGY_COST = 35;
export const TURBO_DURATION_SECONDS = 7200; // 2 hours
export const OFFLINE_CAP_SECONDS = 8 * 3600; // 8-hour offline production cap

export interface UnlockRequirementStatus {
  met: boolean;
  label: string;
  progress: string;
  actionHint?: 'open_pocket';
}

export const AGENT_CONFIGS: Record<AgentId, AgentConfig> = {
  scout: {
    id: 'scout',
    accent: '#22C55E',
    accentSoft: 'rgba(34, 197, 94, 0.16)',
    unlockCost: 0,
    baseCost: 45,
    baseRxOutput: 0.55,
    baseLpOutput: 0.25,
    isoX: -0.35,
    isoY: -1.45,
    tierElevation: 36,
    defaultUnlocked: true,
  },
  oracle: {
    id: 'oracle',
    accent: '#10B981',
    accentSoft: 'rgba(16, 185, 129, 0.16)',
    unlockCost: 220,
    baseCost: 95,
    baseRxOutput: 1.15,
    baseLpOutput: 0.45,
    isoX: -2.0,
    isoY: -1.45,
    tierElevation: 28,
    defaultUnlocked: false,
  },
  manager: {
    id: 'manager',
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    unlockCost: 750,
    baseCost: 210,
    baseRxOutput: 2.4,
    baseLpOutput: 0.85,
    isoX: 0.0,
    isoY: 1.65,
    tierElevation: 24,
    defaultUnlocked: false,
  },
  closer: {
    id: 'closer',
    accent: '#8B5CF6',
    accentSoft: 'rgba(139, 92, 246, 0.16)',
    unlockCost: 1900,
    baseCost: 460,
    baseRxOutput: 4.6,
    baseLpOutput: 1.4,
    isoX: 1.45,
    isoY: 0.15,
    tierElevation: 12,
    defaultUnlocked: false,
  },
  sparky: {
    id: 'sparky',
    accent: '#06B6D4',
    accentSoft: 'rgba(6, 182, 212, 0.16)',
    unlockCost: 4200,
    baseCost: 920,
    baseRxOutput: 8.2,
    baseLpOutput: 2.2,
    isoX: 1.75,
    isoY: -1.55,
    tierElevation: 26,
    defaultUnlocked: false,
  },
  creator: {
    id: 'creator',
    accent: '#F97316',
    accentSoft: 'rgba(249, 115, 22, 0.16)',
    unlockCost: 8500,
    baseCost: 1750,
    baseRxOutput: 13.5,
    baseLpOutput: 3.4,
    isoX: -1.65,
    isoY: 0.25,
    tierElevation: 12,
    defaultUnlocked: false,
  },
};

export function createInitialAgents(): Record<AgentId, AgentState> {
  return {
    scout: { id: 'scout', unlocked: true, level: 1, tasksCompleted: 2, status: 'working' },
    oracle: { id: 'oracle', unlocked: false, level: 1, tasksCompleted: 0, status: 'idle' },
    manager: { id: 'manager', unlocked: false, level: 1, tasksCompleted: 0, status: 'idle' },
    closer: { id: 'closer', unlocked: false, level: 1, tasksCompleted: 0, status: 'idle' },
    sparky: { id: 'sparky', unlocked: false, level: 1, tasksCompleted: 0, status: 'idle' },
    creator: { id: 'creator', unlocked: false, level: 1, tasksCompleted: 0, status: 'idle' },
  };
}

export function getUnlockRequirementStatus(
  agentId: AgentId,
  agents: Record<AgentId, AgentState>,
  bridgeState: Pick<RaxdevBridgeState, 'visitedAppsAllTime' | 'streakDays'>,
  lang: Lang
): UnlockRequirementStatus {
  const otherAppsVisited = bridgeState.visitedAppsAllTime.filter((a) => a !== 'bothq').length;

  switch (agentId) {
    case 'scout':
      return {
        met: true,
        label: lang === 'sl' ? 'Brezplačno (Začetni robotek)' : 'Free (Starter Robot)',
        progress: '1/1',
      };
    case 'oracle': {
      const met = otherAppsVisited >= 1;
      return {
        met,
        label: lang === 'sl' ? 'Odpri vsaj 1 drugo RAXDEV app' : 'Open at least 1 other RAXDEV app',
        progress: `${Math.min(1, otherAppsVisited)}/1`,
        actionHint: met ? undefined : 'open_pocket',
      };
    }
    case 'manager': {
      const met = bridgeState.streakDays >= 3;
      return {
        met,
        label: lang === 'sl' ? 'Dosezi 3-dnevni streak' : 'Reach a 3-day streak',
        progress: `${Math.min(3, bridgeState.streakDays)}/3`,
      };
    }
    case 'closer': {
      const met = otherAppsVisited >= 3;
      return {
        met,
        label: lang === 'sl' ? 'Obišči 3 različne RAXDEV apps' : 'Visit 3 distinct RAXDEV apps',
        progress: `${Math.min(3, otherAppsVisited)}/3`,
        actionHint: met ? undefined : 'open_pocket',
      };
    }
    case 'sparky': {
      const basicUnlocked = BASIC_AGENT_IDS.filter((id) => agents[id]?.unlocked).length;
      const met = basicUnlocked >= 4;
      return {
        met,
        label: lang === 'sl' ? 'Odklenjeni vsi 4 osnovni robotki' : 'All 4 basic robots unlocked',
        progress: `${basicUnlocked}/4`,
      };
    }
    case 'creator': {
      const basicAtLvl5 = BASIC_AGENT_IDS.filter(
        (id) => agents[id]?.unlocked && agents[id].level >= 5
      ).length;
      const met = basicAtLvl5 >= 4;
      return {
        met,
        label: lang === 'sl' ? 'Dosežen Lvl 5 v 1.–4. pisarni' : 'Reach Lvl 5 in offices 1–4',
        progress: `${basicAtLvl5}/4`,
      };
    }
  }
}

export function createInitialPlayer(): PlayerState {
  const now = Date.now();
  return {
    coins: 120, // mRX working balance
    rxCoins: 0, // scarce ecosystem RX
    gems: 5,
    leaguePoints: 25,
    xp: 20,
    level: 1,
    leagueTier: 'bronze',
    boostExpiresAt: null,
    lastCollectedAt: now,
    offlineVaultRx: 0,
    offlineVaultLp: 0,
    offlineSecondsAccumulated: 0,
    totalTaps: 0,
    cratesCollected: 0,
    economyVersion: ECONOMY_VERSION,
    founderV1Migrated: false,
    exchangeHistory: [],
    totalRxMinted: 0,
  };
}

/**
 * RXHQ 2.0 Upgrade Cost Curve: floor(BaseCost * 1.24^(L - 1)) in mRX.
 * Steeper than v1 so Level 10/25/50/100 milestones feel genuinely earned.
 */
export function getUpgradeCost(agentId: AgentId, level: number): number {
  const cfg = AGENT_CONFIGS[agentId];
  return Math.floor(cfg.baseCost * Math.pow(1.24, Math.max(0, level - 1)));
}

/** Overclock tier every 10 levels (+5% additive speed + visual station upgrade) */
export function getOverclockTier(level: number): number {
  return Math.floor(level / 10);
}

/**
 * RXHQ 2.0 Anti-Inflation Additive Global Multiplier:
 * All HQ bonuses (team, expansion phases, city plots, R&D, shop, prestige)
 * ADD together cleanly inside a single pool instead of compounding exponentially!
 */
export function getManagerTeamMultiplier(
  agents: Record<AgentId, AgentState>,
  ownedShopItems: string[] = [],
  isShopBoosterActive = false,
  expansionAdditiveBonus = 0,
  extraAdditiveBonus = 0
): number {
  let additiveBonus = 0;

  if (agents.sparky?.unlocked) {
    additiveBonus += 0.15;
  }
  if (agents.creator?.unlocked) {
    additiveBonus += 0.2 + Math.min(0.6, Math.max(0, agents.creator.level - 1) * 0.015);
  }
  // Level 100 Legenda (Apex) global bonus (+15% additive per Apex robot)
  for (const id of AGENT_ORDER) {
    if (agents[id]?.unlocked && agents[id].level >= 100) {
      additiveBonus += 0.15;
    }
  }

  // Shop permanent bonuses are additive (+35% / +75%) so RX scarcity stays intact
  additiveBonus += getShopAdditiveBonus(ownedShopItems);
  if (isShopBoosterActive) {
    additiveBonus += 0.35;
  }

  // Expansion phases, city plots, megaproject, R&D, prestige (all additive!)
  additiveBonus += Math.max(0, expansionAdditiveBonus);
  additiveBonus += Math.max(0, extraAdditiveBonus);

  return 1 + additiveBonus;
}

/**
 * RXHQ 2.0 Formula:
 * BaseOutput * Level^0.88 * EvolutionTier * (1 + Overclock + NeighborSynergy) * GlobalAdditive * Overdrive * PowerEff
 */
export function getAgentRxPerSec(
  agentId: AgentId,
  level: number,
  managerMultiplier = 1,
  overdriveMultiplier = 1,
  neighborSynergyMultiplier = 1,
  powerEfficiency = 1
): number {
  const cfg = AGENT_CONFIGS[agentId];
  const evoMult = getEvolutionMilestone(level).multiplier;
  const overclockBonus = 0.05 * Math.floor(level / 10);
  const synBonus = Math.max(0, neighborSynergyMultiplier - 1);
  const levelCurve = Math.pow(Math.max(1, level), 0.88);
  return (
    cfg.baseRxOutput *
    levelCurve *
    evoMult *
    (1 + overclockBonus + synBonus) *
    managerMultiplier *
    overdriveMultiplier *
    Math.max(0.45, Math.min(1, powerEfficiency))
  );
}

export function getAgentLpPerSec(
  agentId: AgentId,
  level: number,
  managerMultiplier = 1,
  overdriveMultiplier = 1,
  neighborSynergyMultiplier = 1,
  powerEfficiency = 1
): number {
  const cfg = AGENT_CONFIGS[agentId];
  const evoMult = getEvolutionMilestone(level).multiplier;
  const overclockBonus = 0.05 * Math.floor(level / 10);
  const synBonus = Math.max(0, neighborSynergyMultiplier - 1);
  const levelCurve = Math.pow(Math.max(1, level), 0.85);
  return (
    cfg.baseLpOutput *
    levelCurve *
    Math.min(2.2, evoMult) *
    (1 + overclockBonus + synBonus) *
    (1 + (managerMultiplier - 1) * 0.45) *
    overdriveMultiplier *
    Math.max(0.45, Math.min(1, powerEfficiency))
  );
}

export function getTotalProduction(
  agents: Record<AgentId, AgentState>,
  isOverdriveActive: boolean,
  ownedShopItems: string[] = [],
  isShopBoosterActive = false,
  expansionAdditiveBonus = 0,
  powerEfficiency = 1,
  extraAdditiveBonus = 0,
  rxpMultiplier = 1
): { rxPerSec: number; lpPerSec: number; managerMultiplier: number } {
  const managerMultiplier = getManagerTeamMultiplier(
    agents,
    ownedShopItems,
    isShopBoosterActive,
    expansionAdditiveBonus,
    extraAdditiveBonus
  );
  // Balanced 1.5x Turbo (exciting boost without breaking RX scarcity)
  const overdriveMultiplier = isOverdriveActive ? 1.5 : 1;
  let rxPerSec = 0;
  let lpPerSec = 0;

  for (const id of AGENT_ORDER) {
    const state = agents[id];
    if (!state.unlocked) continue;
    const syn = getNeighborSynergyBonus(id, agents).multiplier;
    rxPerSec += getAgentRxPerSec(
      id,
      state.level,
      managerMultiplier,
      overdriveMultiplier,
      syn,
      powerEfficiency
    );
    lpPerSec +=
      getAgentLpPerSec(
        id,
        state.level,
        managerMultiplier,
        overdriveMultiplier,
        syn,
        powerEfficiency
      ) * rxpMultiplier;
  }

  return { rxPerSec, lpPerSec, managerMultiplier };
}

export function getOfflineCapSeconds(_agents: Record<AgentId, AgentState>): number {
  return OFFLINE_CAP_SECONDS;
}

export function getOverdriveDurationSeconds(_agents: Record<AgentId, AgentState>): number {
  return TURBO_DURATION_SECONDS;
}

/** HQ XP required to advance from current level */
export function getXpForNextLevel(level: number): number {
  return Math.floor(140 * Math.pow(1.34, Math.max(0, level - 1)));
}

export function applyXpGain(
  xp: number,
  level: number,
  gain: number
): { xp: number; level: number; leveledUp: boolean } {
  let nextXp = xp + gain;
  let nextLevel = level;
  let leveledUp = false;
  while (nextXp >= getXpForNextLevel(nextLevel)) {
    nextXp -= getXpForNextLevel(nextLevel);
    nextLevel += 1;
    leveledUp = true;
  }
  return { xp: Math.floor(nextXp), level: nextLevel, leveledUp };
}

export function getLeagueTierForLp(lp: number): LeagueTier {
  if (lp >= 25000) return 'diamond';
  if (lp >= 6000) return 'gold';
  if (lp >= 1200) return 'silver';
  return 'bronze';
}

export function formatCompact(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(decimals)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(decimals)}M`;
  if (abs >= 10_000) return `${(value / 1_000).toFixed(decimals)}K`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
  return Math.floor(value).toLocaleString('en-US');
}

export function formatRate(value: number): string {
  if (value >= 1000) return `${formatCompact(value, 1)}/s`;
  if (value >= 10) return `${value.toFixed(1)}/s`;
  return `${value.toFixed(2)}/s`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const SIM_LEAGUE_HANDLES = [
  'Nika.dev', 'LukaVoxel', 'KlaraAI', 'Tadej_HQ', 'MajaCraft',
  'ZanPulse', 'EmaNodes', 'RokByte', 'SaraCloud', 'VidBot',
  'AnaMatrix', 'JureCore', 'TiaSynth', 'MihaFlow', 'PiaLogic',
  'GregaOps', 'NezaLab', 'BineLoop', 'UrskaRX', 'TimStack',
  'KajaGrid', 'LanVector', 'EvaSpark', 'ZigaMesh', 'NeliPort',
  'AljazRun', 'MancaHub', 'FilipBot', 'TanjaDev', 'MarkoNet',
  'PetraAI', 'UrbanVox', 'HanaCode', 'DavidRX', 'KatjaSim',
  'OskarLab', 'InesData', 'BorNodes', 'LaraCore', 'SvitOps',
  'NikoFlow', 'ZojaTech', 'AnejBit', 'KarmenRX', 'LovroHQ',
  'NusaDev', 'GalPulse', 'TesaBot', 'JakaAI',
];

export function buildSimulatedLeague(playerLp: number, playerName: string): LeagueEntry[] {
  const tier = getLeagueTierForLp(playerLp);
  const tierBase =
    tier === 'diamond' ? 25000 : tier === 'gold' ? 6000 : tier === 'silver' ? 1200 : 80;
  const tierSpan =
    tier === 'diamond' ? 42000 : tier === 'gold' ? 17500 : tier === 'silver' ? 4500 : 1100;

  const entries: LeagueEntry[] = SIM_LEAGUE_HANDLES.map((handle, index) => {
    const ratio = (SIM_LEAGUE_HANDLES.length - index) / SIM_LEAGUE_HANDLES.length;
    const deterministicOffset = ((index * 173 + 31) % 97) / 100;
    const lp = Math.round(tierBase + tierSpan * Math.pow(ratio, 1.45) * (0.88 + deterministicOffset * 0.18));
    return {
      rank: 0,
      username: handle,
      lp,
      isPlayer: false,
      tier: getLeagueTierForLp(lp),
    };
  });

  entries.push({
    rank: 0,
    username: playerName,
    lp: Math.floor(playerLp),
    isPlayer: true,
    tier,
  });

  entries.sort((a, b) => b.lp - a.lp);
  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export function generateWeeklyLeague(
  playerName: string,
  playerLp: number,
  _tier?: LeagueTier
): LeagueEntry[] {
  return buildSimulatedLeague(playerLp, playerName);
}
