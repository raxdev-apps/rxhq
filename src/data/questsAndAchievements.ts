import { AGENT_ORDER } from './agents';
import type { ExpansionState } from './expansionPhases';
import type { AgentId, AgentState, Lang, PlayerState } from '../types/bothq';

export const QUESTS_STORAGE_KEY = 'raxdev_bothq_quests_v1';

export type DailyQuestId = 'daily_taps' | 'daily_upgrades' | 'daily_standup' | 'daily_turbo';

export type AchievementId =
  | 'ach_first_lv5'
  | 'ach_full_squad'
  | 'ach_master_evo'
  | 'ach_total_50'
  | 'ach_skyscraper'
  | 'ach_factory_10'
  | 'ach_campus'
  | 'ach_prestige';

export interface DailyQuestProgressState {
  dayKey: string; // YYYY-MM-DD
  tapsToday: number;
  upgradesToday: number;
  standupOrApprovalToday: number;
  turboOrCrateToday: number;
  claimedQuests: DailyQuestId[];
  dailyMasterClaimed: boolean;
  claimedAchievements: AchievementId[];
}

export interface DailyQuestDef {
  id: DailyQuestId;
  titleSl: string;
  titleEn: string;
  descSl: string;
  descEn: string;
  target: number;
  rewardRx: number;
  rewardDiamonds: number;
  rewardRxp: number;
  getCurrent: (s: DailyQuestProgressState) => number;
}

export interface AchievementDef {
  id: AchievementId;
  titleSl: string;
  titleEn: string;
  descSl: string;
  descEn: string;
  target: number;
  rewardRx: number;
  rewardDiamonds: number;
  rewardRxp: number;
  getCurrent: (ctx: {
    agents: Record<AgentId, AgentState>;
    expansion: ExpansionState;
    player: PlayerState;
  }) => number;
}

export function getLocalDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialQuestState(dayKey = getLocalDayKey()): DailyQuestProgressState {
  return {
    dayKey,
    tapsToday: 0,
    upgradesToday: 0,
    standupOrApprovalToday: 0,
    turboOrCrateToday: 0,
    claimedQuests: [],
    dailyMasterClaimed: false,
    claimedAchievements: [],
  };
}

export function normalizeQuestState(
  raw: Partial<DailyQuestProgressState> | null | undefined,
  todayKey = getLocalDayKey()
): DailyQuestProgressState {
  const base = createInitialQuestState(todayKey);
  if (!raw || typeof raw !== 'object') return base;
  const claimedAchievements = Array.isArray(raw.claimedAchievements)
    ? (raw.claimedAchievements.filter((v): v is AchievementId => typeof v === 'string') as AchievementId[])
    : [];

  // Roll over daily counters when a new calendar day starts, while preserving career achievements
  if (raw.dayKey !== todayKey) {
    return {
      ...base,
      claimedAchievements,
    };
  }

  return {
    dayKey: todayKey,
    tapsToday: Math.max(0, Math.floor(Number(raw.tapsToday ?? 0))),
    upgradesToday: Math.max(0, Math.floor(Number(raw.upgradesToday ?? 0))),
    standupOrApprovalToday: Math.max(0, Math.floor(Number(raw.standupOrApprovalToday ?? 0))),
    turboOrCrateToday: Math.max(0, Math.floor(Number(raw.turboOrCrateToday ?? 0))),
    claimedQuests: Array.isArray(raw.claimedQuests)
      ? (raw.claimedQuests.filter((v): v is DailyQuestId => typeof v === 'string') as DailyQuestId[])
      : [],
    dailyMasterClaimed: Boolean(raw.dailyMasterClaimed),
    claimedAchievements,
  };
}

export function loadQuestState(): DailyQuestProgressState {
  try {
    const raw = localStorage.getItem(QUESTS_STORAGE_KEY);
    if (!raw) return createInitialQuestState();
    return normalizeQuestState(JSON.parse(raw));
  } catch {
    return createInitialQuestState();
  }
}

export function saveQuestState(state: DailyQuestProgressState): void {
  try {
    localStorage.setItem(QUESTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota issues
  }
}

export const DAILY_MASTER_BONUS = {
  rewardRx: 900,
  scarceRx: 1,
  rewardDiamonds: 2,
  rewardRxp: 120,
} as const;

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'daily_taps',
    titleSl: 'Aktivni poveljnik',
    titleEn: 'Active Commander',
    descSl: 'Klikni ali tapni robotke v 3D pisarni 15×',
    descEn: 'Tap robots in the 3D office 15 times',
    target: 15,
    rewardRx: 180,
    rewardDiamonds: 0,
    rewardRxp: 25,
    getCurrent: (s) => s.tapsToday,
  },
  {
    id: 'daily_upgrades',
    titleSl: 'Optimizacija ekipe',
    titleEn: 'Team Optimization',
    descSl: 'Nadgradi katerokoli pisarno 3×',
    descEn: 'Upgrade any robot office 3 times',
    target: 3,
    rewardRx: 320,
    rewardDiamonds: 0,
    rewardRxp: 40,
    getCurrent: (s) => s.upgradesToday,
  },
  {
    id: 'daily_standup',
    titleSl: 'Jutranji plan dela',
    titleEn: 'Daily Standup & Plan',
    descSl: 'Potrdi predlog agenta ali dnevni sestanek v Sejni sobi',
    descEn: 'Approve 1 agent proposal or claim Boardroom daily plan',
    target: 1,
    rewardRx: 550,
    rewardDiamonds: 1,
    rewardRxp: 50,
    getCurrent: (s) => s.standupOrApprovalToday,
  },
  {
    id: 'daily_turbo',
    titleSl: 'Polna moč',
    titleEn: 'Full Power Surge',
    descSl: 'Aktiviraj 2× Turbo ali poberi Zlati zaboj',
    descEn: 'Activate 2× Turbo or collect a Golden Crate',
    target: 1,
    rewardRx: 900,
    rewardDiamonds: 0,
    rewardRxp: 65,
    getCurrent: (s) => s.turboOrCrateToday,
  },
];

export const CAREER_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_lv5',
    titleSl: 'Prvi zagon RXDEV1',
    titleEn: 'RXDEV1 Liftoff',
    descSl: 'Nadgradi prvo pisarno RXDEV1 na Lv.5',
    descEn: 'Upgrade the first RXDEV1 office to Lv.5',
    target: 5,
    rewardRx: 300,
    rewardDiamonds: 1,
    rewardRxp: 40,
    getCurrent: ({ agents }) => agents.scout.level,
  },
  {
    id: 'ach_full_squad',
    titleSl: 'Polna 6-članska ekipa',
    titleEn: 'Full 6-Bot Squad',
    descSl: 'Odkleni in prebudi vseh 6 robotskih pisarn',
    descEn: 'Unlock and wake up all 6 robot offices',
    target: 6,
    rewardRx: 1800,
    rewardDiamonds: 3,
    rewardRxp: 120,
    getCurrent: ({ agents }) => AGENT_ORDER.filter((id) => agents[id].unlocked).length,
  },
  {
    id: 'ach_master_evo',
    titleSl: 'Rang Mojster (Lv.25)',
    titleEn: 'Master Rank (Lv.25)',
    descSl: 'Razvij kateregakoli robotka do ranga Mojster (Lv.25)',
    descEn: 'Evolve any robot to Master rank (Lv.25)',
    target: 25,
    rewardRx: 4500,
    rewardDiamonds: 4,
    rewardRxp: 180,
    getCurrent: ({ agents }) => Math.max(...AGENT_ORDER.map((id) => agents[id].level)),
  },
  {
    id: 'ach_total_50',
    titleSl: 'Sinergija 50 nivojev',
    titleEn: '50 Combined Levels',
    descSl: 'Dosezi 50 skupnih nivojev vseh pisarn HQ',
    descEn: 'Reach 50 combined office levels across HQ',
    target: 50,
    rewardRx: 7500,
    rewardDiamonds: 5,
    rewardRxp: 220,
    getCurrent: ({ agents }) =>
      AGENT_ORDER.reduce((sum, id) => sum + (agents[id].unlocked ? agents[id].level : 0), 0),
  },
  {
    id: 'ach_skyscraper',
    titleSl: 'Arhitekt stolpnice',
    titleEn: 'Skyscraper Architect',
    descSl: 'Odkleni Fazo 2 (RAXDEV Stolpnica) na 3D mapi',
    descEn: 'Unlock Phase 2 (RAXDEV Skyscraper) on the 3D map',
    target: 1,
    rewardRx: 12000,
    rewardDiamonds: 5,
    rewardRxp: 260,
    getCurrent: ({ expansion }) => (expansion.skyscraperUnlocked ? 1 : 0),
  },
  {
    id: 'ach_factory_10',
    titleSl: 'Avtomatizirana tovarna',
    titleEn: 'Automated Factory',
    descSl: 'Izdelaj 10 mini-robotkov v Fazi 3',
    descEn: 'Manufacture 10 mini-robots in Phase 3',
    target: 10,
    rewardRx: 28000,
    rewardDiamonds: 8,
    rewardRxp: 350,
    getCurrent: ({ expansion }) => expansion.miniRobotsBuilt,
  },
  {
    id: 'ach_campus',
    titleSl: 'Kvantni podatkovni kampus',
    titleEn: 'Quantum Data Campus',
    descSl: 'Odkleni Fazo 4 (Podatkovni kampus) in kvantno jedro',
    descEn: 'Unlock Phase 4 (Data Campus) and quantum core',
    target: 1,
    rewardRx: 60000,
    rewardDiamonds: 10,
    rewardRxp: 450,
    getCurrent: ({ expansion }) => (expansion.campusUnlocked ? 1 : 0),
  },
  {
    id: 'ach_prestige',
    titleSl: 'Večna Prestige legenda',
    titleEn: 'Eternal Prestige Legend',
    descSl: 'Izvedi prvi Prestige v Fazi 5 za trajni množitelj',
    descEn: 'Perform your first Phase 5 Prestige for permanent boosts',
    target: 1,
    rewardRx: 25000,
    rewardDiamonds: 15,
    rewardRxp: 600,
    getCurrent: ({ expansion }) => expansion.prestigeCount,
  },
];

export function countClaimableQuestsAndAchievements(
  questState: DailyQuestProgressState,
  ctx: {
    agents: Record<AgentId, AgentState>;
    expansion: ExpansionState;
    player: PlayerState;
  }
): number {
  let ready = 0;
  for (const q of DAILY_QUESTS) {
    if (!questState.claimedQuests.includes(q.id) && q.getCurrent(questState) >= q.target) {
      ready += 1;
    }
  }
  const allDailyClaimed = DAILY_QUESTS.every((q) => questState.claimedQuests.includes(q.id));
  if (allDailyClaimed && !questState.dailyMasterClaimed) {
    ready += 1;
  }
  for (const a of CAREER_ACHIEVEMENTS) {
    if (!questState.claimedAchievements.includes(a.id) && a.getCurrent(ctx) >= a.target) {
      ready += 1;
    }
  }
  return ready;
}

export function getQuestText(
  item: { titleSl: string; titleEn: string; descSl: string; descEn: string },
  lang: Lang
): { title: string; desc: string } {
  return lang === 'sl'
    ? { title: item.titleSl, desc: item.descSl }
    : { title: item.titleEn, desc: item.descEn };
}
