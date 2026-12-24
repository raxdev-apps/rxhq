import { vas } from '../vas/stanje';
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
  rewardRx: 40_000,
  scarceRx: 0,
  rewardDiamonds: 0,
  rewardRxp: 120,
} as const;

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'daily_taps',
    titleSl: 'Pozdravi robotke',
    titleEn: 'Say hi to the robots',
    descSl: '15-krat se dotakni robotkov v pisarnah',
    descEn: 'Tap the robots in their offices 15 times',
    target: 15,
    rewardRx: 20_000,
    rewardDiamonds: 0,
    rewardRxp: 25,
    getCurrent: (s) => s.tapsToday,
  },
  {
    id: 'daily_upgrades',
    titleSl: 'Napredek',
    titleEn: 'Progress',
    descSl: '5-krat nadgradi pisarno ali postajo',
    descEn: 'Upgrade an office or a station 5 times',
    target: 5,
    rewardRx: 20_000,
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
    rewardRx: 20_000,
    rewardDiamonds: 0,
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
    rewardRx: 20_000,
    rewardDiamonds: 0,
    rewardRxp: 65,
    getCurrent: (s) => s.turboOrCrateToday,
  },
];

export const CAREER_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_lv5',
    titleSl: 'Mojster RXDEV1',
    titleEn: 'RXDEV1 Liftoff',
    descSl: 'Nadgradi pisarno RXDEV1 na nivo 5',
    descEn: 'Upgrade the RXDEV1 office to level 5',
    target: 5,
    rewardRx: 3000,
    rewardDiamonds: 5,
    rewardRxp: 40,
    getCurrent: ({ agents }) => agents.scout.level,
  },
  {
    id: 'ach_full_squad',
    titleSl: 'Vseh šest robotkov',
    titleEn: 'All six robots',
    descSl: 'Zbudi vseh šest robotkov',
    descEn: 'Wake up all six robots',
    target: 6,
    rewardRx: 10000,
    rewardDiamonds: 10,
    rewardRxp: 120,
    getCurrent: ({ agents }) => AGENT_ORDER.filter((id) => agents[id].unlocked).length,
  },
  {
    id: 'ach_master_evo',
    titleSl: 'Izkušen robotek',
    titleEn: 'Master rank',
    descSl: 'Katerokoli pisarno nadgradi na nivo 25',
    descEn: 'Upgrade any office to level 25',
    target: 25,
    rewardRx: 15000,
    rewardDiamonds: 20,
    rewardRxp: 180,
    getCurrent: ({ agents }) => Math.max(...AGENT_ORDER.map((id) => agents[id].level)),
  },
  {
    id: 'ach_total_50',
    titleSl: 'Močna ekipa',
    titleEn: 'Strong team',
    descSl: 'Vse pisarne skupaj na 50 nivojev',
    descEn: '50 office levels combined',
    target: 50,
    rewardRx: 20000,
    rewardDiamonds: 15,
    rewardRxp: 220,
    getCurrent: ({ agents }) => AGENT_ORDER.reduce((sum, id) => sum + (agents[id].unlocked ? agents[id].level : 0), 0),
  },
  {
    id: 'ach_skyscraper',
    titleSl: 'Mojster Kovnice',
    titleEn: 'Mint master',
    descSl: 'Nadgradi Kovnico RX na raven 5',
    descEn: 'Upgrade the RX Mint to level 5',
    target: 5,
    rewardRx: 10000,
    rewardDiamonds: 10,
    rewardRxp: 260,
    getCurrent: () => vas.kov,
  },
  {
    id: 'ach_factory_10',
    titleSl: 'Velika postaja',
    titleEn: 'Big station',
    descSl: 'Katerokoli postajo nadgradi na raven 100',
    descEn: 'Upgrade any station to level 100',
    target: 100,
    rewardRx: 15000,
    rewardDiamonds: 15,
    rewardRxp: 350,
    getCurrent: () => Math.max(...vas.post),
  },
  {
    id: 'ach_campus',
    titleSl: 'Vas dela s polno močjo',
    titleEn: 'Village at full power',
    descSl: 'Vseh šest postaj na raven 50',
    descEn: 'All six stations at level 50',
    target: 50,
    rewardRx: 25000,
    rewardDiamonds: 20,
    rewardRxp: 450,
    getCurrent: () => Math.min(...vas.post),
  },
  {
    id: 'ach_prestige',
    titleSl: 'Graditelj mesta',
    titleEn: 'City builder',
    descSl: 'Zgradi vse tri stavbe v Širitvi',
    descEn: 'Build all three Expansion buildings',
    target: 3,
    rewardRx: 30000,
    rewardDiamonds: 25,
    rewardRxp: 600,
    getCurrent: () => vas.sir.filter((n) => n > 0).length,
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
