import type { RaxdevBridgeState } from '../services/raxdevBridge';
import type { AgentConfig, AgentId, AgentState, Lang, LeagueEntry, LeagueTier, PlayerState } from '../types/bothq';
import {
  getEvolutionMilestone,
  getNeighborSynergyBonus,
  getShopPermanentMultiplier,
} from './evolutionAndShop';

/**
 * Korak 2 — Final 4 Basic + 2 Extra Offices (matching locked 3D RX Astro models):
 * 1. scout   -> RXDEV1 (Green)          — 0 RX (Free / Google login)
 * 2. oracle  -> Arhitekt (Blue/Teal)    — 300 RX (Visit >= 1 other RAXDEV app)
 * 3. manager -> Bankir (Orange/Gold)    — 1,000 RX (3-day streak)
 * 4. closer  -> Kreativc (Violet)       — 2,500 RX (Visit >= 3 distinct RAXDEV apps)
 * 5. sparky  -> Analitik / QA (Cyan)    — 4,500 RX (All 4 basic robots unlocked; +15% HQ bonus)
 * 6. creator -> Inženir / Koordinator (Red/Bronze) — 7,500 RX (Lvl 5 in offices 1–4; +20% HQ bonus)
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
    baseCost: 50,
    baseRxOutput: 1.5,
    baseLpOutput: 0.4,
    isoX: -0.35,
    isoY: -1.45,
    tierElevation: 36,
    defaultUnlocked: true,
  },
  oracle: {
    id: 'oracle',
    accent: '#10B981',
    accentSoft: 'rgba(16, 185, 129, 0.16)',
    unlockCost: 300,
    baseCost: 90,
    baseRxOutput: 3.0,
    baseLpOutput: 0.7,
    isoX: -2.0,
    isoY: -1.45,
    tierElevation: 28,
    defaultUnlocked: false,
  },
  manager: {
    id: 'manager',
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    unlockCost: 1000,
    baseCost: 220,
    baseRxOutput: 6.5,
    baseLpOutput: 1.5,
    isoX: 0.0,
    isoY: 1.65,
    tierElevation: 24,
    defaultUnlocked: false,
  },
  closer: {
    id: 'closer',
    accent: '#8B5CF6',
    accentSoft: 'rgba(139, 92, 246, 0.16)',
    unlockCost: 2500,
    baseCost: 480,
    baseRxOutput: 13.5,
    baseLpOutput: 2.6,
    isoX: 1.45,
    isoY: 0.15,
    tierElevation: 12,
    defaultUnlocked: false,
  },
  sparky: {
    id: 'sparky',
    accent: '#06B6D4',
    accentSoft: 'rgba(6, 182, 212, 0.16)',
    unlockCost: 4500,
    baseCost: 950,
    baseRxOutput: 24.0,
    baseLpOutput: 4.0,
    isoX: 1.75,
    isoY: -1.55,
    tierElevation: 26,
    defaultUnlocked: false,
  },
  creator: {
    id: 'creator',
    accent: '#F97316',
    accentSoft: 'rgba(249, 115, 22, 0.16)',
    unlockCost: 7500,
    baseCost: 1800,
    baseRxOutput: 44.0,
    baseLpOutput: 6.8,
    isoX: -1.65,
    isoY: 0.25,
    tierElevation: 12,
    defaultUnlocked: false,
  },
};

export function createInitialAgents(): Record<AgentId, AgentState> {
  return {
    scout: { id: 'scout', unlocked: true, level: 1, tasksCompleted: 4, status: 'working' },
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
        label: lang === 'sl' ? 'Brezplačno (Google prijava)' : 'Free (Google Sign-In)',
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
        label: lang === 'sl' ? 'Odpri vsaj 3 različne RAXDEV app' : 'Open at least 3 different RAXDEV apps',
        progress: `${Math.min(3, otherAppsVisited)}/3`,
        actionHint: met ? undefined : 'open_pocket',
      };
    }
    case 'sparky': {
      const basicUnlocked = BASIC_AGENT_IDS.filter((id) => agents[id].unlocked).length;
      const met = basicUnlocked >= 4;
      return {
        met,
        label: lang === 'sl' ? 'Vsi 4 osnovni robotki odklenjeni' : 'All 4 basic robots unlocked',
        progress: `${basicUnlocked}/4`,
      };
    }
    case 'creator': {
      const basicAtLvl5 = BASIC_AGENT_IDS.filter(
        (id) => agents[id].unlocked && agents[id].level >= 5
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
    coins: 120,
    gems: 5,
    leaguePoints: 40,
    xp: 35,
    level: 1,
    leagueTier: 'bronze',
    boostExpiresAt: null,
    lastCollectedAt: now,
    offlineVaultRx: 0,
    offlineVaultLp: 0,
    offlineSecondsAccumulated: 0,
    totalTaps: 0,
    cratesCollected: 0,
  };
}

/** Formula from blueprint: floor(BaseCost * 1.18^(L - 1)) */
export function getUpgradeCost(agentId: AgentId, level: number): number {
  const cfg = AGENT_CONFIGS[agentId];
  return Math.floor(cfg.baseCost * Math.pow(1.18, Math.max(0, level - 1)));
}

/** Overclock tier every 10 levels (+5% permanent speed + visual station upgrade) */
export function getOverclockTier(level: number): number {
  return Math.floor(level / 10);
}

/**
 * Global HQ synergy multiplier (Build Plan p. 3 + Korak 3):
 * - Analitik / QA (`sparky`): +15% to entire HQ when unlocked
 * - Inženir / Koordinator (`creator`): +20% (+2% per extra level) to entire HQ when unlocked
 * - Level 100 Legenda (Apex) robots: +15% global factory bonus per Apex robot
 * - Unified RAXDEV Shop permanent multipliers (x2, x5) + active 30m Shop Booster (x2)
 */
export function getManagerTeamMultiplier(
  agents: Record<AgentId, AgentState>,
  ownedShopItems: string[] = [],
  isShopBoosterActive = false,
  expansionMultiplier = 1
): number {
  let mult = 1;
  if (agents.sparky?.unlocked) {
    mult += 0.15;
  }
  if (agents.creator?.unlocked) {
    mult += 0.2 + Math.max(0, agents.creator.level - 1) * 0.02;
  }
  // Level 100 Legenda (Apex) global factory bonus (+15% per Apex robot)
  for (const id of AGENT_ORDER) {
    if (agents[id]?.unlocked && agents[id].level >= 100) {
      mult += 0.15;
    }
  }
  mult *= getShopPermanentMultiplier(ownedShopItems);
  if (isShopBoosterActive) {
    mult *= 2;
  }
  mult *= Math.max(1, expansionMultiplier);
  return mult;
}

/**
 * Formula: BaseOutput * L * EvolutionMilestone(10/25/50/100) * NeighborSynergy * TeamMult * Overdrive
 */
export function getAgentRxPerSec(
  agentId: AgentId,
  level: number,
  managerMultiplier = 1,
  overdriveMultiplier = 1,
  neighborSynergyMultiplier = 1
): number {
  const cfg = AGENT_CONFIGS[agentId];
  const evoMult = getEvolutionMilestone(level).multiplier;
  const overclockBonus = 1 + 0.05 * Math.floor(level / 10);
  return (
    cfg.baseRxOutput *
    level *
    evoMult *
    overclockBonus *
    neighborSynergyMultiplier *
    managerMultiplier *
    overdriveMultiplier
  );
}

export function getAgentLpPerSec(
  agentId: AgentId,
  level: number,
  managerMultiplier = 1,
  overdriveMultiplier = 1,
  neighborSynergyMultiplier = 1
): number {
  const cfg = AGENT_CONFIGS[agentId];
  const evoMult = getEvolutionMilestone(level).multiplier;
  const overclockBonus = 1 + 0.05 * Math.floor(level / 10);
  return (
    cfg.baseLpOutput *
    level *
    evoMult *
    overclockBonus *
    neighborSynergyMultiplier *
    managerMultiplier *
    overdriveMultiplier
  );
}

export function getTotalProduction(
  agents: Record<AgentId, AgentState>,
  isOverdriveActive: boolean,
  ownedShopItems: string[] = [],
  isShopBoosterActive = false,
  expansionMultiplier = 1
): { rxPerSec: number; lpPerSec: number; managerMultiplier: number } {
  const managerMultiplier = getManagerTeamMultiplier(
    agents,
    ownedShopItems,
    isShopBoosterActive,
    expansionMultiplier
  );
  const overdriveMultiplier = isOverdriveActive ? 2 : 1;
  let rxPerSec = 0;
  let lpPerSec = 0;

  for (const id of AGENT_ORDER) {
    const state = agents[id];
    if (!state.unlocked) continue;
    const syn = getNeighborSynergyBonus(id, agents).multiplier;
    rxPerSec += getAgentRxPerSec(id, state.level, managerMultiplier, overdriveMultiplier, syn);
    lpPerSec += getAgentLpPerSec(id, state.level, managerMultiplier, overdriveMultiplier, syn);
  }

  return { rxPerSec, lpPerSec, managerMultiplier };
}

/**
 * Offline work capacity (Build Plan Step 2):
 * Clean 8-hour passive offline cap (28,800s) for all HQ operations.
 */
export function getOfflineCapSeconds(_agents: Record<AgentId, AgentState>): number {
  return OFFLINE_CAP_SECONDS;
}

/**
 * 2x Turbo Mode duration (Build Plan p. 2):
 * Spending 35 ⚡ Energy activates 2x Turbo for 2 full hours (7,200s).
 */
export function getOverdriveDurationSeconds(_agents: Record<AgentId, AgentState>): number {
  return TURBO_DURATION_SECONDS;
}

/** HQ XP required to advance from current level */
export function getXpForNextLevel(level: number): number {
  return Math.floor(120 * Math.pow(1.32, Math.max(0, level - 1)));
}

export function applyXpGain(xp: number, level: number, gain: number): { xp: number; level: number; leveledUp: boolean } {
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
  'TesaAI', 'JakobNet', 'BoraSim', 'TilenVox',
];

export function generateWeeklyLeague(
  playerUsername: string,
  playerLp: number,
  tier: LeagueTier
): LeagueEntry[] {
  const tierScale: Record<LeagueTier, { min: number; max: number }> = {
    bronze: { min: 15, max: 1180 },
    silver: { min: 1150, max: 5900 },
    gold: { min: 5800, max: 24800 },
    diamond: { min: 24500, max: 84000 },
  };
  const { min, max } = tierScale[tier];

  const entries: Omit<LeagueEntry, 'rank'>[] = SIM_LEAGUE_HANDLES.map((handle, i) => {
    const t = Math.pow((i + 1) / (SIM_LEAGUE_HANDLES.length + 1), 1.45);
    const deterministicJitter = ((i * 7919) % 100) / 100;
    const lp = Math.round(min + (max - min) * t * (0.92 + deterministicJitter * 0.14));
    return {
      username: handle,
      lp,
      isPlayer: false,
      tier,
    };
  });

  entries.push({
    username: playerUsername || 'RAX_Commander',
    lp: Math.floor(playerLp),
    isPlayer: true,
    tier,
  });

  entries.sort((a, b) => b.lp - a.lp);

  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
