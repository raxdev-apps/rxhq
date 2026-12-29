import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AgentId,
  AgentLogItem,
  ApprovalItem,
  AuthUserProfile,
  LeagueTier,
  SupabaseHealthStatus,
  WeeklyPoolData,
} from '../types/bothq';

// Public RAXDEV Supabase project endpoint and publishable browser key (RLS-protected).
// Database passwords or service_role keys are NEVER included in client code.
// ENA GOOGLE PRIJAVA ZA VSE RAXDEV STRANI: isti Supabase projekt kot RXCloud (assets/rx-cloud/rx-cloud.js)
// in portal (assets/js/auth.js). Seja je skupna (isti ključ v localStorage), zato si prijavljen povsod hkrati.
export const SUPABASE_PUBLIC_URL = 'https://aruqrtbptaypfivhpoxe.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_QbsHqY8PkpiXXwkLOk9oWg_0AsbT1Gp';
export const SHARED_TOKEN_KEY = 'sb-aruqrtbptaypfivhpoxe-auth-token';

let clientInstance: SupabaseClient | null = null;

/** Ali ima stran že svojo glavno prijavo (portal: auth.js, igre/aplikacije: RXCloud)? Potem jo uporabimo. */
export function hasHostAuth(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as any;
  return Boolean(
    w.RXCloud ||
      document.querySelector('.btn-google[data-action="login"]') ||
      document.querySelector('script[src*="rx-cloud"]') ||
      document.querySelector('[data-rx-login]')
  );
}

let lastSharedToken: string | null = null;
function readSharedToken(): string | null {
  try {
    return window.localStorage.getItem(SHARED_TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Ko glavna prijava strani (portal/RXCloud) spremeni sejo, jo prevzamemo tudi tukaj. */
/** Samo žetona: supabase-js ob vsakem setSession() zapiše sejo malo drugače (expires_in, user), zato primerjava celote kroži. */
function sessionKeyOf(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const t = JSON.parse(raw);
    const s = t?.currentSession ?? t;
    return `${s?.access_token ?? ''}|${s?.refresh_token ?? ''}`;
  } catch {
    return raw;
  }
}

function startSharedSessionWatch(sb: SupabaseClient) {
  lastSharedToken = sessionKeyOf(readSharedToken());
  const sync = async () => {
    const raw = readSharedToken();
    const key = sessionKeyOf(raw);
    if (key === lastSharedToken) return;
    lastSharedToken = key;
    try {
      if (raw) {
        const t = JSON.parse(raw);
        const at = t?.access_token || t?.currentSession?.access_token;
        const rt = t?.refresh_token || t?.currentSession?.refresh_token;
        if (at && rt) await sb.auth.setSession({ access_token: at, refresh_token: rt });
        lastSharedToken = sessionKeyOf(readSharedToken());
      } else {
        const { data } = await sb.auth.getSession();
        if (data.session) await sb.auth.signOut({ scope: 'local' });
      }
    } catch {
      // ignore
    }
  };
  window.setInterval(sync, 2000);
  window.addEventListener('storage', (e) => { if (e.key === SHARED_TOKEN_KEY) void sync(); });
  document.addEventListener('rx:auth', () => { window.setTimeout(sync, 150); });
}

export function getSupabaseClient(): SupabaseClient {
  if (!clientInstance) {
    const host = hasHostAuth();
    clientInstance = createClient(SUPABASE_PUBLIC_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        // Na portalu/v igrah prijavo (vrnitev z Googla in osveževanje žetona) vodi glavna prijava strani.
        autoRefreshToken: !host,
        detectSessionInUrl: !host,
      },
    });
    if (host) startSharedSessionWatch(clientInstance);
  }
  return clientInstance;
}

export function extractAuthUser(session: Session | null): AuthUserProfile | null {
  if (!session?.user) return null;
  const meta = session.user.user_metadata || {};
  const fallbackName = session.user.email ? session.user.email.split('@')[0] : 'RAX_Commander';
  return {
    id: session.user.id,
    email: session.user.email,
    username: String(meta.full_name || meta.name || meta.username || fallbackName),
    avatarUrl: typeof meta.avatar_url === 'string' ? meta.avatar_url : undefined,
  };
}

export async function signInWithGoogleOAuth(): Promise<{ error?: string }> {
  // 1) Portal: isti gumb »Prijava z Google« kot v glavi strani.
  try {
    const portalBtn = document.querySelector('.btn-google[data-action="login"]') as HTMLElement | null;
    if (portalBtn) { portalBtn.click(); return {}; }
    const w = window as any;
    if (w.RXCloud && typeof w.RXCloud.signIn === 'function') { await w.RXCloud.signIn(); return {}; }
  } catch {
    // nadaljuj z neposredno prijavo
  }
  // 2) Stran brez lastne prijave: neposredna Google prijava v ISTI projekt (skupna seja).
  try {
    const sb = getSupabaseClient();
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, queryParams: { prompt: 'select_account' } },
    });
    if (error) return { error: error.message };
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'OAuth error' };
  }
}

export async function signOutSupabase(): Promise<void> {
  const host = hasHostAuth();
  try {
    const w = window as any;
    if (w.RXCloud && typeof w.RXCloud.signOut === 'function') await w.RXCloud.signOut();
  } catch {
    // ignore
  }
  try {
    const sb = getSupabaseClient();
    await sb.auth.signOut();
  } catch {
    // ignore sign-out errors
  }
  // Portal ima svojo kopijo seje v pomnilniku — z osvežitvijo je odjava povsod takoj vidna.
  if (host) window.setTimeout(() => window.location.reload(), 250);
}

export interface RemoteProfileWallet {
  username?: string;
  coins: number;
  gems: number;
  xp: number;
  level: number;
}

/**
 * EKONOMIJA 3.0 — varovalka vrstnega reda.
 * `profiles.coins` je redki RX šele, ko je izvedena supabase/economy_v3_migration.sql (economy_version = 3).
 * Do takrat so v stolpcu stari napihnjeni kovanci: ne beremo jih kot RX in jih ne prepišemo.
 */
let remoteEconomyReady = false;

export async function fetchRemoteProfile(userId: string): Promise<RemoteProfileWallet | null> {
  try {
    const sb = getSupabaseClient();
    const v3 = await sb
      .from('profiles')
      .select('username, coins, gems, xp, level, economy_version')
      .eq('id', userId)
      .maybeSingle();
    remoteEconomyReady = !v3.error && Number(v3.data?.economy_version ?? 0) >= 3;

    let data: Record<string, unknown> | null = v3.data;
    if (v3.error) {
      // Stolpca economy_version še ni (migracija še ni izvedena).
      const legacy = await sb
        .from('profiles')
        .select('username, coins, gems, xp, level')
        .eq('id', userId)
        .maybeSingle();
      if (legacy.error) return null;
      data = legacy.data;
    }

    if (!data) return null;
    return {
      username: typeof data.username === 'string' ? data.username : undefined,
      coins: remoteEconomyReady ? Number(data.coins ?? 0) : 0,
      gems: Number(data.gems ?? 0),
      xp: Number(data.xp ?? 0),
      level: Math.max(1, Number(data.level ?? 1)),
    };
  } catch {
    return null;
  }
}

// ============================================================================
// STREŽNIŠKA DENARNICA (Ekonomija 3.0): brskalnik pošlje samo spremembo, strežnik vrne pravo stanje.
// ============================================================================
export interface WalletSyncRequest {
  ref: string;
  rx: number;
  gems: number;
  forgeRx: number;
  forgeGems: number;
  xp?: number;
  level?: number;
  app?: string;
}

export interface WalletSyncResult {
  coins: number;
  gems: number;
  xp: number;
  level: number;
  rxLeftToday: number;
  gemsLeftToday: number;
}

export async function rpcWalletSync(
  req: WalletSyncRequest
): Promise<{ ok: true; data: WalletSyncResult } | { ok: false; missing: boolean }> {
  try {
    const { data, error } = await getSupabaseClient().rpc('rx_wallet_sync', {
      p_ref: req.ref,
      p_rx: req.rx,
      p_gems: req.gems,
      p_forge_rx: req.forgeRx,
      p_forge_gems: req.forgeGems,
      p_xp: req.xp ?? null,
      p_level: req.level ?? null,
      p_app: req.app ?? 'raxdev',
    });
    if (error || !data) return { ok: false, missing: isMissingRpcError(error) };
    const d = data as Record<string, unknown>;
    return {
      ok: true,
      data: {
        coins: Number(d.coins ?? 0),
        gems: Number(d.gems ?? 0),
        xp: Number(d.xp ?? 0),
        level: Math.max(1, Number(d.level ?? 1)),
        rxLeftToday: Number(d.rx_left_today ?? 0),
        gemsLeftToday: Number(d.gems_left_today ?? 0),
      },
    };
  } catch {
    return { ok: false, missing: false };
  }
}

export interface LeagueBoardData {
  month: string;
  players: number;
  rows: Array<{ rank: number; nick: string; rxp: number; me: boolean }>;
}

export async function rpcLeagueSync(rxp: number, nick?: string): Promise<LeagueBoardData | null> {
  try {
    const { data, error } = await getSupabaseClient().rpc('rxhq_league_sync', {
      p_rxp: Math.max(0, Math.floor(rxp)),
      p_nick: nick ?? null,
    });
    return error || !Array.isArray((data as LeagueBoardData | null)?.rows) ? null : (data as LeagueBoardData);
  } catch {
    return null;
  }
}

function normalizeAgentId(raw: unknown): AgentId {
  const s = String(raw || '').toLowerCase();
  if (s === 'creator' || s === 'closer' || s === 'manager' || s === 'sparky' || s === 'oracle') {
    return s;
  }
  return 'scout';
}

function normalizeTier(raw: unknown): LeagueTier {
  const s = String(raw || '').toLowerCase();
  if (s === 'silver' || s === 'gold' || s === 'diamond') return s;
  return 'bronze';
}

export async function fetchRemoteApprovals(userId: string): Promise<ApprovalItem[] | null> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('approvals')
      .select('id, title, details, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error || !data) return null;

    return data.map((row) => ({
      id: String(row.id),
      agentId: 'scout' as AgentId,
      title: String(row.title || 'Scout Proposal'),
      details: String(row.details || ''),
      rewardRx: 50,
      rewardLp: 25,
      rewardGems: 1,
      status:
        row.status === 'approved' || row.status === 'rejected'
          ? row.status
          : 'pending',
      createdAt: String(row.created_at || new Date().toISOString()),
      source: 'supabase',
    }));
  } catch {
    return null;
  }
}

export async function updateRemoteApprovalStatus(
  approvalId: string,
  status: 'approved' | 'rejected'
): Promise<boolean> {
  try {
    const sb = getSupabaseClient();
    const { error } = await sb
      .from('approvals')
      .update({ status })
      .eq('id', approvalId);
    return !error;
  } catch {
    return false;
  }
}

export async function fetchRemoteLogs(userId: string): Promise<AgentLogItem[] | null> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('agent_logs')
      .select('id, details, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error || !data) return null;

    return data.map((row) => {
      const text = String(row.details || '');
      const firstSentence = text.split('\n')[0].slice(0, 72);
      return {
        id: String(row.id),
        agentId: normalizeAgentId('scout'),
        title: firstSentence || 'Nightly Scout Report',
        details: text,
        createdAt: String(row.created_at || new Date().toISOString()),
        source: 'supabase',
      };
    });
  } catch {
    return null;
  }
}

export async function fetchWeeklyPrizePool(): Promise<WeeklyPoolData | null> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb
      .from('weekly_prize_pool')
      .select('week_id, total_ad_revenue_eur, player_pool_eur, status')
      .eq('status', 'active')
      .order('week_id', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      weekId: String(data.week_id || ''),
      totalAdRevenueEur: Number(data.total_ad_revenue_eur ?? 0),
      playerPoolEur: Number(data.player_pool_eur ?? 0),
      status:
        data.status === 'calculating' || data.status === 'distributed'
          ? data.status
          : 'active',
      source: 'supabase',
    };
  } catch {
    return null;
  }
}

// ============================================================================
// STAGE 2 SERVER-AUTHORITATIVE ANTI-CHEAT RPC ADAPTERS
// Automatically detect if Stage 2 SQL functions exist; gracefully return null
// if not yet deployed so the client falls back cleanly.
// ============================================================================

const LEGACY_RPC_ENABLED: boolean = false;

function isMissingRpcError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === '42883' ||
    err.code === 'PGRST202' ||
    (typeof err.message === 'string' && err.message.toLowerCase().includes('could not find the function'))
  );
}

export interface RpcBootstrapPayload {
  coins: number;
  gems: number;
  xp: number;
  level: number;
  leaguePoints: number;
  leagueTier: LeagueTier;
  boostExpiresAt: number | null;
  agents: Array<{
    id: AgentId;
    unlocked: boolean;
    level: number;
    tasksCompleted: number;
  }>;
}

export async function rpcBootstrapPlayer(): Promise<{
  available: boolean;
  data?: RpcBootstrapPayload;
}> {
  // Strežniške funkcije bothq_* so iz stare ekonomije: v profiles.coins (zdaj redki RX) bi pripisovale
  // delovno valuto v tečaju mRX. Dokler ne dobijo različice za Ekonomijo 3.0, jih ne uporabljamo.
  if (!LEGACY_RPC_ENABLED) return { available: false };
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('bothq_bootstrap_player');
    if (error) {
      if (isMissingRpcError(error)) return { available: false };
      return { available: false };
    }
    if (!data || typeof data !== 'object') return { available: false };

    const raw = data as Record<string, unknown>;
    const rawAgents = Array.isArray(raw.agents) ? raw.agents : [];

    return {
      available: true,
      data: {
        coins: Number(raw.coins ?? 120),
        gems: Number(raw.gems ?? 5),
        xp: Number(raw.xp ?? 0),
        level: Math.max(1, Number(raw.level ?? 1)),
        leaguePoints: Number(raw.league_points ?? 40),
        leagueTier: normalizeTier(raw.league_tier),
        boostExpiresAt:
          typeof raw.boost_expires_at === 'string' ? Date.parse(raw.boost_expires_at) : null,
        agents: rawAgents.map((item) => {
          const obj = item as Record<string, unknown>;
          return {
            id: normalizeAgentId(obj.id),
            unlocked: Boolean(obj.unlocked),
            level: Math.max(1, Number(obj.level ?? 1)),
            tasksCompleted: Number(obj.tasks_completed ?? 0),
          };
        }),
      },
    };
  } catch {
    return { available: false };
  }
}

export interface RpcCollectPayload {
  rxEarned: number;
  lpEarned: number;
  coins: number;
  gems: number;
  xp: number;
  level: number;
  leaguePoints: number;
  leagueTier: LeagueTier;
  boostExpiresAt: number | null;
}

export async function rpcCollectOfflineEarnings(
  withOverdrive: boolean
): Promise<{ ok: boolean; missingRpc?: boolean; error?: string; data?: RpcCollectPayload }> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('bothq_collect_offline_earnings', {
      p_with_overdrive: withOverdrive,
    });
    if (error) {
      return { ok: false, missingRpc: isMissingRpcError(error), error: error.message };
    }
    const raw = (data || {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        rxEarned: Number(raw.rx_earned ?? 0),
        lpEarned: Number(raw.lp_earned ?? 0),
        coins: Number(raw.coins ?? 0),
        gems: Number(raw.gems ?? 0),
        xp: Number(raw.xp ?? 0),
        level: Math.max(1, Number(raw.level ?? 1)),
        leaguePoints: Number(raw.league_points ?? 0),
        leagueTier: normalizeTier(raw.league_tier),
        boostExpiresAt:
          typeof raw.boost_expires_at === 'string' ? Date.parse(raw.boost_expires_at) : null,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'RPC error' };
  }
}

export interface RpcMutationWalletPayload {
  coins: number;
  gems: number;
  xp: number;
  level?: number;
  overclockHit?: boolean;
}

export async function rpcUnlockAgent(
  agentId: AgentId
): Promise<{ ok: boolean; missingRpc?: boolean; error?: string; data?: RpcMutationWalletPayload }> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('bothq_unlock_agent', { p_agent_id: agentId });
    if (error) {
      return { ok: false, missingRpc: isMissingRpcError(error), error: error.message };
    }
    const raw = (data || {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        coins: Number(raw.coins ?? 0),
        gems: Number(raw.gems ?? 0),
        xp: Number(raw.xp ?? 0),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'RPC error' };
  }
}

export async function rpcUpgradeAgent(
  agentId: AgentId
): Promise<{ ok: boolean; missingRpc?: boolean; error?: string; data?: RpcMutationWalletPayload }> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('bothq_upgrade_agent', { p_agent_id: agentId });
    if (error) {
      return { ok: false, missingRpc: isMissingRpcError(error), error: error.message };
    }
    const raw = (data || {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        coins: Number(raw.coins ?? 0),
        gems: Number(raw.gems ?? 0),
        xp: Number(raw.xp ?? 0),
        level: Number(raw.level ?? 1),
        overclockHit: Boolean(raw.overclock_hit),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'RPC error' };
  }
}

export async function rpcResolveApproval(
  approvalId: string,
  decision: 'approved' | 'rejected'
): Promise<{ ok: boolean; missingRpc?: boolean; error?: string; data?: RpcMutationWalletPayload }> {
  try {
    const sb = getSupabaseClient();
    const { data, error } = await sb.rpc('bothq_resolve_approval', {
      p_approval_id: approvalId,
      p_decision: decision,
    });
    if (error) {
      return { ok: false, missingRpc: isMissingRpcError(error), error: error.message };
    }
    const raw = (data || {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        coins: Number(raw.coins ?? 0),
        gems: Number(raw.gems ?? 0),
        xp: Number(raw.xp ?? 0),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'RPC error' };
  }
}

export async function probeSupabaseHealth(userId: string | null): Promise<SupabaseHealthStatus> {
  const checkedAt = new Date().toISOString();
  const pool = await fetchWeeklyPrizePool();

  if (!userId) {
    return {
      checkedAt,
      signedIn: false,
      profilesReachable: false,
      approvalsReachable: false,
      prizePoolReachable: Boolean(pool),
      rpcVerified: false,
    };
  }

  const [profile, approvals, bootstrap] = await Promise.all([
    fetchRemoteProfile(userId),
    fetchRemoteApprovals(userId),
    rpcBootstrapPlayer(),
  ]);

  return {
    checkedAt,
    signedIn: true,
    profilesReachable: Boolean(profile),
    approvalsReachable: approvals !== null,
    prizePoolReachable: Boolean(pool),
    rpcVerified: bootstrap.available,
  };
}
