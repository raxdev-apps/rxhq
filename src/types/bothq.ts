export type AgentId = 'scout' | 'creator' | 'closer' | 'manager' | 'sparky' | 'oracle';

export type AgentStatus = 'idle' | 'working' | 'alert';

export type LeagueTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export type Lang = 'sl' | 'en';

export type DrawerTab =
  | 'office'
  | 'market'
  | 'expansion'
  | 'quests'
  | 'approvals'
  | 'shop'
  | 'logs'
  | 'league'
  | null;

export interface AgentConfig {
  id: AgentId;
  accent: string;
  accentSoft: string;
  unlockCost: number;
  baseCost: number;
  /** Primary RX coins output per second at level 1 */
  baseRxOutput: number;
  /** League points per second at level 1 */
  baseLpOutput: number;
  /** Isometric platform anchor coordinates (normalized diorama space) */
  isoX: number;
  isoY: number;
  tierElevation: number;
  defaultUnlocked: boolean;
}

export interface AgentState {
  id: AgentId;
  unlocked: boolean;
  level: number;
  tasksCompleted: number;
  status: AgentStatus;
}

export interface PlayerState {
  coins: number;
  gems: number;
  leaguePoints: number;
  xp: number;
  level: number;
  leagueTier: LeagueTier;
  boostExpiresAt: number | null; // epoch ms
  lastCollectedAt: number; // epoch ms
  offlineVaultRx: number;
  offlineVaultLp: number;
  offlineSecondsAccumulated: number;
  totalTaps: number;
  cratesCollected: number;
}

export interface ApprovalItem {
  id: string;
  agentId: AgentId;
  title: string;
  details: string;
  rewardRx: number;
  rewardLp: number;
  rewardGems: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  source: 'supabase' | 'simulation';
}

export interface AgentLogItem {
  id: string;
  agentId: AgentId;
  title: string;
  details: string;
  createdAt: string;
  rxDelta?: number;
  lpDelta?: number;
  gemsDelta?: number;
  source: 'supabase' | 'simulation';
}

export interface LeagueEntry {
  rank: number;
  username: string;
  lp: number;
  isPlayer: boolean;
  tier: LeagueTier;
}

export interface GoldenCrate {
  id: string;
  isoX: number;
  isoY: number;
  rewardRx: number;
  rewardGems: number;
  rewardLp: number;
  spawnedAt: number;
  expiresAt: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'emerald' | 'amber' | 'neutral';
}

export interface AuthUserProfile {
  id: string;
  email?: string;
  username: string;
  avatarUrl?: string;
}

export type SyncAuthorityMode = 'simulation' | 'basic_live' | 'rpc_verified';

export interface WeeklyPoolData {
  weekId: string;
  totalAdRevenueEur: number;
  playerPoolEur: number;
  status: 'active' | 'calculating' | 'distributed';
  source: 'supabase' | 'simulation';
}

export interface SupabaseHealthStatus {
  checkedAt: string;
  signedIn: boolean;
  profilesReachable: boolean;
  approvalsReachable: boolean;
  prizePoolReachable: boolean;
  rpcVerified: boolean;
}
