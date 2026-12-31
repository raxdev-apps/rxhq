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
  /** Cost in mRX to unlock this robot office */
  unlockCost: number;
  /** Base upgrade cost in mRX at level 1 */
  baseCost: number;
  /** Primary mRX output per second at level 1 */
  baseRxOutput: number;
  /** League points (RXP) per second at level 1 */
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

export interface ExchangeLedgerEntry {
  id: string;
  timestamp: number;
  kind?: 'mrx_to_rx' | 'rx_to_diamond';
  mRxSpent: number;
  rxMinted: number;
  rxSpent?: number;
  diamondsMinted?: number;
}

export interface PlayerState {
  /** Primary active working currency in RXHQ: mRX (mini RXcoin) */
  coins: number;
  /** Scarce ecosystem currency: RX (RXcoin), minted 1,000 mRX -> 1 RX */
  rxCoins: number;
  /** RAX Diamonds */
  gems: number;
  leaguePoints: number;
  xp: number;
  level: number;
  leagueTier: LeagueTier;
  boostExpiresAt: number | null; // epoch ms
  lastCollectedAt: number; // epoch ms
  /** Offline vault accumulated mRX */
  offlineVaultRx: number;
  offlineVaultLp: number;
  offlineSecondsAccumulated: number;
  totalTaps: number;
  cratesCollected: number;
  /** Prvi VIP dron (darilo brez reklame) je že prevzet. */
  prviDron?: boolean;
  /** Economy schema version (2 = RXHQ 2.0 dual mRX/RX economy) */
  economyVersion: number;
  /** True if player migrated from v1 inflated save and holds Founder 1.0 badge */
  founderV1Migrated?: boolean;
  /** Recent mRX -> RX conversion ledger */
  exchangeHistory?: ExchangeLedgerEntry[];
  /** Total RX minted via RX Exchange */
  totalRxMinted?: number;
  /** Že upoštevani popravki RX/💎 iz raxdevBridge (samo za to sejo). */
  walletAdjRx?: number;
  walletAdjGems?: number;
  /** Mesec (YYYY-MM), za katerega velja leaguePoints. */
  rxpMonth?: string;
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
