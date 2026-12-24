import {
  extractAuthUser,
  getSupabaseClient,
  signInWithGoogleOAuth,
  rpcWalletSync,
  signOutSupabase,
} from './supabase';
import { detectCurrentAppId, RXDEV1_SECRET_CODES, type SecretCodeReward } from '../data/raxdevBrain';
import {
  getSavedInnerCoreMode,
  saveInnerCoreMode,
  type InnerCoreColorMode,
} from '../utils/innerCoreMode';
import {
  RAXDEV_SHOP_ITEMS,
  SEVEN_DAY_STREAK_REWARDS,
  type PortalThemeId,
  type ProfileBadgeId,
  type Rxdev1SkinId,
  type ShopItem,
  type StreakDayReward,
} from '../data/evolutionAndShop';
import type { AuthUserProfile } from '../types/bothq';

export const RAXDEV_BRIDGE_STORAGE_KEY = 'raxdev_ecosystem_v1';
export const RAXDEV_BRIDGE_EVENT = 'raxdev:bridge-update';

export interface RaxdevBridgeState {
  /** Working HQ currency (1,000 mRX = 1 scarce RX) */
  mRxCoins: number;
  /** Scarce ecosystem coin (synced to Supabase profiles.coins & RAXDEV Shop) */
  rxCoins: number;
  raxDiamonds: number;
  energy: number;
  maxEnergy: number;
  seasonalRxp: number;
  seasonMonth: string; // YYYY-MM (auto resets RXP on the 1st of each month!)
  streakDays: number;
  lastActiveDay: string; // YYYY-MM-DD
  visitedAppsToday: string[];
  visitedAppsDay: string; // YYYY-MM-DD
  visitedAppsAllTime: string[];
  redeemedCodes: string[];
  innerCoreMode: InnerCoreColorMode;
  pendingExternalMrx: number;
  pendingExternalRx: number;
  pendingExternalDiamonds: number;
  // Korak 3 — Unified RAXDEV Shop & 7-Day Daily Streak
  ownedShopItems: string[];
  activePortalTheme: PortalThemeId;
  equippedRxdev1Skin: Rxdev1SkinId;
  equippedBadge: ProfileBadgeId;
  shopBoosterExpiresAt: number | null;
  streakLastClaimedDay: string | null; // YYYY-MM-DD
  streakCycleDay: number; // 1..7
  /** 2 = izbira barve po novem (privzeto barvno telo) */
  coreV?: number;
  economyVersion?: number;
  founderV1Migrated?: boolean;
  updatedAt: number;
  /** Zadnje stanje, ki ga je potrdil strežnik (za ta račun). Razlika do rxCoins/raxDiamonds še čaka na pošiljanje. */
  walletBase?: { uid: string; rx: number; gems: number } | null;
  /** Poslano, a še nepotrjeno: ob prekinitvi se ponovi z istim ref, zato se nikoli ne šteje dvakrat. */
  walletInflight?: WalletInflight | null;
  /** Kovanje RX → 💎, ki še ni bilo poslano strežniku. */
  walletForge?: { rx: number; gems: number };
}

interface WalletInflight {
  uid: string;
  ref: string;
  rx: number;
  gems: number;
  forgeRx: number;
  forgeGems: number;
}

export interface WalletLimits {
  rxLeftToday: number;
  gemsLeftToday: number;
}

export interface RaxdevBridgeApi {
  getState: () => RaxdevBridgeState;
  getUser: () => AuthUserProfile | null;
  initAuth: () => Promise<AuthUserProfile | null>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  registerAppVisit: (appId?: string) => { awardedEnergy: number; state: RaxdevBridgeState };
  updateWallet: (partial: {
    mRxCoins?: number;
    rxCoins?: number;
    raxDiamonds?: number;
    energy?: number;
    seasonalRxp?: number;
    /** Popravki stanja, ki jih klicatelj že pozna (getWalletAdj ob zadnjem branju). */
    adjRx?: number;
    adjGems?: number;
  }) => RaxdevBridgeState;
  /** Skupni popravki te strani (strežnik, drugi zavihki). Igra jih prišteje svojemu stanju. */
  getWalletAdj: () => { rx: number; gems: number };
  hasStoredWallet: () => boolean;
  recordForge: (rxCost: number, diamonds: number) => void;
  setProgress: (xp: number, level: number) => void;
  getCloudProgress: () => { xp: number; level: number } | null;
  /** null, dokler strežniška denarnica ni aktivna (gost ali baza brez nadgradnje). */
  getWalletLimits: () => WalletLimits | null;
  addDelta: (
    delta: {
      mRxCoins?: number;
      rxCoins?: number;
      raxDiamonds?: number;
      energy?: number;
      seasonalRxp?: number;
    },
    options?: { fromExternalApp?: boolean }
  ) => RaxdevBridgeState;
  consumeExternalRewards: () => { mRx: number; rx: number; diamonds: number };
  spendEnergy: (amount: number) => boolean;
  setInnerCoreMode: (mode: InnerCoreColorMode) => RaxdevBridgeState;
  redeemSecretCode: (
    code: string,
    options?: { fromExternalApp?: boolean }
  ) => {
    ok: boolean;
    alreadyRedeemed?: boolean;
    reward?: SecretCodeReward;
    state: RaxdevBridgeState;
  };
  purchaseShopItem: (
    itemId: string,
    walletOverride?: { rxCoins?: number; raxDiamonds?: number },
    paid?: boolean
  ) => {
    ok: boolean;
    reason?: 'not_found' | 'already_owned' | 'insufficient_funds';
    item?: ShopItem;
    spentRx?: number;
    spentDiamonds?: number;
    state: RaxdevBridgeState;
  };
  equipShopItem: (itemId: string) => RaxdevBridgeState;
  /** Stvari, ki jih je strežnik že zapisal v Google račun (rx_owned). Nič se ne odšteje. */
  acceptOwnedItems: (itemIds: string[]) => RaxdevBridgeState;
  canClaimDailyStreak: () => boolean;
  claimDailyStreakReward: () => {
    ok: boolean;
    reward?: StreakDayReward;
    state: RaxdevBridgeState;
  };
  grantFounderV1Migration: (bonusRx: number) => RaxdevBridgeState;
  subscribe: (listener: (state: RaxdevBridgeState, user: AuthUserProfile | null) => void) => () => void;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

function daysBetween(dayA: string, dayB: string): number {
  const a = Date.parse(`${dayA}T00:00:00Z`);
  const b = Date.parse(`${dayB}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 99;
  return Math.round((b - a) / 86_400_000);
}

/** Začetno darilo na novi napravi. Nov račun dobi enako na strežniku, zato se ob prijavi ne sme prišteti še enkrat. */
const START_GEMS = 2;

/** Prva prijava gosta: šteje samo, kar je gost res zaslužil nad začetnim darilom, in nikoli več, kot je imel. */
export function mergeGuestGems(guest: number, account: number): number {
  const earned = Math.max(0, guest - START_GEMS);
  return Math.min(account + earned, Math.max(account, guest));
}

function createDefaultState(): RaxdevBridgeState {
  const today = getTodayKey();
  return {
    mRxCoins: 0,
    rxCoins: 0,
    raxDiamonds: START_GEMS,
    energy: 35,
    maxEnergy: 100,
    seasonalRxp: 25,
    seasonMonth: getMonthKey(),
    streakDays: 1,
    lastActiveDay: today,
    visitedAppsToday: [],
    visitedAppsDay: today,
    visitedAppsAllTime: [],
    redeemedCodes: [],
    innerCoreMode: getSavedInnerCoreMode(),
    pendingExternalMrx: 0,
    pendingExternalRx: 0,
    pendingExternalDiamonds: 0,
    ownedShopItems: ['theme_obsidian', 'skin_classic'],
    activePortalTheme: 'obsidian',
    equippedRxdev1Skin: 'classic',
    equippedBadge: 'none',
    shopBoosterExpiresAt: null,
    streakLastClaimedDay: null,
    streakCycleDay: 1,
    coreV: 2,
    economyVersion: 2,
    founderV1Migrated: false,
    updatedAt: Date.now(),
  };
}

function normalizeInnerCoreMode(raw: unknown): InnerCoreColorMode | null {
  if (raw === 'ivory' || raw === 'roleMain' || raw === 'black') return raw;
  return null;
}

function normalizePortalTheme(raw: unknown): PortalThemeId {
  if (raw === 'oled_black' || raw === 'emerald_matrix' || raw === 'cyber_cobalt') return raw;
  return 'obsidian';
}

function normalizeRxdev1Skin(raw: unknown): Rxdev1SkinId {
  if (
    raw === 'cyber_neon' ||
    raw === 'obsidian_stealth' ||
    raw === 'gold_founder' ||
    raw === 'diamond_apex'
  ) {
    return raw;
  }
  return 'classic';
}

function normalizeProfileBadge(raw: unknown): ProfileBadgeId {
  if (
    raw === 'founder_v1' ||
    raw === 'hq_builder' ||
    raw === 'chain_master' ||
    raw === 'rax_visionary' ||
    raw === 'ceo_month'
  ) {
    return raw;
  }
  return 'none';
}

function normalizeState(raw: Partial<RaxdevBridgeState> | null): RaxdevBridgeState {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  const today = getTodayKey();
  const currentMonth = getMonthKey();

  const rawOwned = Array.isArray(raw.ownedShopItems)
    ? raw.ownedShopItems.filter((s): s is string => typeof s === 'string')
    : [];
  const ownedShopItems = Array.from(new Set(['theme_obsidian', 'skin_classic', ...rawOwned]));

  // Denarnica izpred Ekonomije 3.0: njeni rxCoins so stari napihnjeni kovanci, ne redki RX.
  // Ne prenesemo jih; pravo stanje RX pride iz RXHQ (Founder bonus) oziroma iz oblaka.
  const isLegacyWallet = typeof raw.economyVersion !== 'number';

  const merged: RaxdevBridgeState = {
    mRxCoins: Math.max(0, Number(raw.mRxCoins ?? base.mRxCoins)),
    rxCoins: isLegacyWallet ? 0 : Math.max(0, Number(raw.rxCoins ?? base.rxCoins)),
    raxDiamonds: Math.max(0, Number(raw.raxDiamonds ?? base.raxDiamonds)),
    energy: Math.max(0, Math.min(100, Number(raw.energy ?? base.energy))),
    maxEnergy: 100,
    seasonalRxp:
      raw.seasonMonth === currentMonth
        ? Math.max(0, Number(raw.seasonalRxp ?? base.seasonalRxp))
        : 0,
    seasonMonth: currentMonth,
    streakDays: Math.max(1, Number(raw.streakDays ?? 1)),
    lastActiveDay: typeof raw.lastActiveDay === 'string' ? raw.lastActiveDay : today,
    visitedAppsToday:
      raw.visitedAppsDay === today && Array.isArray(raw.visitedAppsToday)
        ? raw.visitedAppsToday.filter((s): s is string => typeof s === 'string')
        : [],
    visitedAppsDay: today,
    visitedAppsAllTime: Array.isArray(raw.visitedAppsAllTime)
      ? raw.visitedAppsAllTime.filter((s): s is string => typeof s === 'string')
      : [],
    redeemedCodes: Array.isArray(raw.redeemedCodes)
      ? raw.redeemedCodes.filter((s): s is string => typeof s === 'string')
      : [],
    innerCoreMode: raw.coreV === 2 ? normalizeInnerCoreMode(raw.innerCoreMode) ?? base.innerCoreMode : base.innerCoreMode,
    coreV: 2,
    pendingExternalMrx: Math.max(0, Number(raw.pendingExternalMrx ?? 0)),
    pendingExternalRx: isLegacyWallet ? 0 : Math.max(0, Number(raw.pendingExternalRx ?? 0)),
    pendingExternalDiamonds: Math.max(0, Number(raw.pendingExternalDiamonds ?? 0)),
    ownedShopItems,
    activePortalTheme: normalizePortalTheme(raw.activePortalTheme),
    equippedRxdev1Skin: normalizeRxdev1Skin(raw.equippedRxdev1Skin),
    equippedBadge: normalizeProfileBadge(raw.equippedBadge),
    shopBoosterExpiresAt:
      typeof raw.shopBoosterExpiresAt === 'number' && raw.shopBoosterExpiresAt > Date.now()
        ? raw.shopBoosterExpiresAt
        : null,
    streakLastClaimedDay:
      typeof raw.streakLastClaimedDay === 'string' ? raw.streakLastClaimedDay : null,
    streakCycleDay: Math.max(1, Math.min(7, Math.floor(Number(raw.streakCycleDay ?? 1)))),
    economyVersion: typeof raw.economyVersion === 'number' ? raw.economyVersion : 2,
    founderV1Migrated: Boolean(raw.founderV1Migrated),
    updatedAt: Number(raw.updatedAt ?? Date.now()),
    walletBase: raw.walletBase ?? null,
    walletInflight: raw.walletInflight ?? null,
    walletForge: raw.walletForge ?? { rx: 0, gems: 0 },
  };

  // Automatic daily streak advancement when returning on a new day
  if (merged.lastActiveDay !== today) {
    const gap = daysBetween(merged.lastActiveDay, today);
    if (gap === 1) {
      merged.streakDays = merged.streakDays + 1;
    } else if (gap > 1) {
      merged.streakDays = 1;
      merged.streakCycleDay = 1;
    }
    merged.lastActiveDay = today;
  }

  return merged;
}

function newWalletRef(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

class RaxdevBridgeController implements RaxdevBridgeApi {
  private state: RaxdevBridgeState;
  private user: AuthUserProfile | null = null;
  private listeners = new Set<(state: RaxdevBridgeState, user: AuthUserProfile | null) => void>();
  private authInitialized = false;
  private syncTimer: number | null = null;
  private walletTimer: number | null = null;
  private walletBusy = false;
  private walletUnavailable = false;
  private walletLimits: WalletLimits | null = null;
  private walletAdj = { rx: 0, gems: 0 };
  private storedAtStart = false;
  private progress: { xp: number; level: number } | null = null;
  private progressSentAt = 0;
  private walletSyncedAt = 0;
  private cloudProgress: { xp: number; level: number } | null = null;

  constructor() {
    this.state = this.readFromStorage();

    if (typeof window !== 'undefined') {
      // Vrnitev na zavihek po več kot minuti: morda je bilo kaj porabljeno na drugi napravi.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - this.walletSyncedAt < 60_000) return;
        this.walletLimits = null;
        this.scheduleWalletSync(300);
      });
      // Cross-tab instant synchronization across open RAXDEV apps on the same domain
      window.addEventListener('storage', (e) => {
        if (e.key === RAXDEV_BRIDGE_STORAGE_KEY && e.newValue) {
          try {
            this.adoptState(normalizeState(JSON.parse(e.newValue) as Partial<RaxdevBridgeState>));
            this.emit();
          } catch {
            // ignore malformed storage payload
          }
        }
      });
    }
  }

  private readFromStorage(): RaxdevBridgeState {
    if (typeof window === 'undefined') return createDefaultState();
    try {
      const raw = window.localStorage.getItem(RAXDEV_BRIDGE_STORAGE_KEY);
      if (!raw) return createDefaultState();
      this.storedAtStart = true;
      return normalizeState(JSON.parse(raw) as Partial<RaxdevBridgeState>);
    } catch {
      return createDefaultState();
    }
  }

  private persist(): void {
    this.state.updatedAt = Date.now();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(RAXDEV_BRIDGE_STORAGE_KEY, JSON.stringify(this.state));
      } catch {
        // ignore storage quota errors
      }
      window.dispatchEvent(
        new CustomEvent(RAXDEV_BRIDGE_EVENT, {
          detail: { state: this.state, user: this.user },
        })
      );
    }
    this.emit();
    this.scheduleCloudSync();
    this.scheduleWalletSync();
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn(this.state, this.user));
  }

  /** Prevzame stanje iz drugega zavihka; razliko v RX/💎 zabeleži kot popravek, da je igra ne povozi. */
  private adoptState(next: RaxdevBridgeState): void {
    this.walletAdj.rx += next.rxCoins - this.state.rxCoins;
    this.walletAdj.gems += next.raxDiamonds - this.state.raxDiamonds;
    this.state = next;
  }

  private scheduleWalletSync(delayMs = 1200): void {
    if (typeof window === 'undefined' || this.walletBusy || this.walletTimer !== null || !this.walletDirty()) return;
    this.walletTimer = window.setTimeout(() => {
      this.walletTimer = null;
      if (this.walletDirty()) void this.syncWallet();
    }, delayMs);
  }

  private walletDirty(): boolean {
    if (!this.user || this.walletUnavailable) return false;
    const base = this.state.walletBase;
    const forge = this.state.walletForge;
    return (
      !this.walletLimits || // prvo branje v tej seji: sveže stanje in dnevne meje
      !base ||
      base.uid !== this.user.id ||
      Boolean(this.state.walletInflight) ||
      Math.trunc(this.state.rxCoins - base.rx) !== 0 ||
      this.state.raxDiamonds !== base.gems ||
      Boolean(forge && forge.gems > 0) ||
      Boolean(this.progress && Date.now() - this.progressSentAt > 60_000)
    );
  }

  private async syncWallet(): Promise<void> {
    if (this.walletBusy || !this.user) return;
    this.walletBusy = true;
    let retryIn = 0;
    try {
      const run = () => this.syncWalletLocked();
      const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
      // Hkrati pošilja samo en zavihek; ostali dobijo rezultat prek localStorage.
      retryIn = locks ? await locks.request('raxdev-wallet', run) : await run();
    } catch {
      retryIn = 15_000;
    } finally {
      this.walletBusy = false;
    }
    if (retryIn >= 0) this.scheduleWalletSync(retryIn || 1200);
  }

  /** Vrne zamik do naslednjega poskusa (ms) ali -1, če strežniške denarnice ni. */
  private async syncWalletLocked(): Promise<number> {
    const uid = this.user?.id;
    if (!uid) return -1;
    const disk = this.readFromStorage();
    if (disk.updatedAt > this.state.updatedAt) this.adoptState(disk);

    let base = this.state.walletBase ?? null;
    if (!base || base.uid !== uid) {
      const first = await rpcWalletSync({ ref: newWalletRef(), rx: 0, gems: 0, forgeRx: 0, forgeGems: 0 });
      if (!first.ok) {
        this.walletUnavailable = first.missing;
        return first.missing ? -1 : 15_000;
      }
      if (this.user?.id !== uid) return 1200;
      // Drug račun na isti napravi: velja izključno stanje tega računa. Prva prijava gosta: obdrži višje stanje RX in zaslužene 💎.
      const switched = Boolean(base);
      const rx = switched ? first.data.coins : Math.max(this.state.rxCoins, first.data.coins);
      const gems = switched ? first.data.gems : mergeGuestGems(this.state.raxDiamonds, first.data.gems);
      this.walletAdj.rx += rx - this.state.rxCoins;
      this.walletAdj.gems += gems - this.state.raxDiamonds;
      this.state.rxCoins = rx;
      this.state.raxDiamonds = gems;
      base = { uid, rx: first.data.coins, gems: first.data.gems };
      this.state.walletBase = base;
      this.state.walletInflight = null;
      this.state.walletForge = { rx: 0, gems: 0 };
      this.walletLimits = { rxLeftToday: first.data.rxLeftToday, gemsLeftToday: first.data.gemsLeftToday };
      this.cloudProgress = { xp: first.data.xp, level: first.data.level };
      this.persist();
      if (!this.walletDirty()) return 0;
    }

    let job = this.state.walletInflight;
    if (!job || job.uid !== uid) {
      const forge = this.state.walletForge ?? { rx: 0, gems: 0 };
      job = {
        uid,
        ref: newWalletRef(),
        rx: Math.trunc(this.state.rxCoins - base.rx) + forge.rx,
        gems: Math.trunc(this.state.raxDiamonds - base.gems) - forge.gems,
        forgeRx: forge.rx,
        forgeGems: forge.gems,
      };
      this.state.walletForge = { rx: 0, gems: 0 };
      this.state.walletInflight = job;
      this.persist();
    }

    const progress = this.progress;
    const res = await rpcWalletSync({
      ref: job.ref,
      rx: job.rx,
      gems: job.gems,
      forgeRx: job.forgeRx,
      forgeGems: job.forgeGems,
      xp: progress?.xp,
      level: progress?.level,
      app: detectCurrentAppId(),
    });
    if (!res.ok) {
      this.walletUnavailable = res.missing;
      return res.missing ? -1 : 15_000;
    }
    this.progress = null;
    this.progressSentAt = Date.now();
    this.walletSyncedAt = Date.now();

    // Novo stanje = strežnik + kar se je na tej napravi zgodilo med pošiljanjem.
    const sentRx = job.rx - job.forgeRx;
    const sentGems = job.gems + job.forgeGems;
    const nextRx = Math.max(0, res.data.coins + (this.state.rxCoins - (base.rx + sentRx)));
    const nextGems = Math.max(0, res.data.gems + (this.state.raxDiamonds - (base.gems + sentGems)));
    const clippedRx = job.rx > 0 ? base.rx + sentRx - res.data.coins : 0;
    const clippedGems = job.gems > 0 ? base.gems + sentGems - res.data.gems : 0;
    this.walletAdj.rx += nextRx - this.state.rxCoins;
    this.walletAdj.gems += nextGems - this.state.raxDiamonds;
    this.state.rxCoins = nextRx;
    this.state.raxDiamonds = nextGems;
    this.state.walletBase = { uid, rx: res.data.coins, gems: res.data.gems };
    this.state.walletInflight = null;
    this.walletLimits = { rxLeftToday: res.data.rxLeftToday, gemsLeftToday: res.data.gemsLeftToday };
    this.cloudProgress = { xp: res.data.xp, level: res.data.level };
    this.persist();
    if ((clippedRx > 0 || clippedGems > 0) && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('raxdev:wallet-limit'));
    }
    return 0;
  }

  /** Nastavitve in mRX v metapodatke računa: največ enkrat na 30 s (prej ob vsaki spremembi). */
  private scheduleCloudSync(): void {
    if (!this.user || typeof window === 'undefined' || this.syncTimer !== null) return;
    this.syncTimer = window.setTimeout(() => {
      this.syncTimer = null;
      if (!this.user) return;
      try {
        const sb = getSupabaseClient();
        void sb.auth.updateUser({
          data: {
            rx_inner_core_mode_v2: this.state.innerCoreMode,
            rx_bridge_v1: {
              economyVersion: 2,
              mRxCoins: Math.floor(this.state.mRxCoins),
              rxCoins: Number(this.state.rxCoins.toFixed(2)),
              energy: Math.floor(this.state.energy),
              seasonalRxp: Math.floor(this.state.seasonalRxp),
              seasonMonth: this.state.seasonMonth,
              streakDays: this.state.streakDays,
              lastActiveDay: this.state.lastActiveDay,
              visitedAppsToday: this.state.visitedAppsToday.slice(0, 12),
              visitedAppsDay: this.state.visitedAppsDay,
              visitedAppsAllTime: this.state.visitedAppsAllTime.slice(0, 32),
              redeemedCodes: this.state.redeemedCodes.slice(0, 20),
              ownedShopItems: this.state.ownedShopItems.slice(0, 40),
              activePortalTheme: this.state.activePortalTheme,
              equippedRxdev1Skin: this.state.equippedRxdev1Skin,
              equippedBadge: this.state.equippedBadge,
              streakLastClaimedDay: this.state.streakLastClaimedDay,
              streakCycleDay: this.state.streakCycleDay,
              pendingExternalMrx: Math.floor(this.state.pendingExternalMrx),
              pendingExternalRx: Math.floor(this.state.pendingExternalRx),
              pendingExternalDiamonds: Math.floor(this.state.pendingExternalDiamonds),
              updatedAt: this.state.updatedAt,
            },
          },
        });
      } catch {
        // ignore transient metadata sync errors
      }
    }, 30_000);
  }

  public getState(): RaxdevBridgeState {
    return this.state;
  }

  public getUser(): AuthUserProfile | null {
    return this.user;
  }

  public async initAuth(): Promise<AuthUserProfile | null> {
    if (this.authInitialized) return this.user;
    this.authInitialized = true;

    const applySessionMetadata = (session: { user?: { user_metadata?: Record<string, unknown> } } | null) => {
      const meta = session?.user?.user_metadata;
      if (!meta || typeof meta !== 'object') return;

      let changed = false;
      const cloudCore = normalizeInnerCoreMode(meta.rx_inner_core_mode_v2);
      if (cloudCore && cloudCore !== this.state.innerCoreMode) {
        this.state.innerCoreMode = cloudCore;
        saveInnerCoreMode(cloudCore);
        changed = true;
      }

      const rawSnap = meta.rx_bridge_v1 as Partial<RaxdevBridgeState> | undefined;
      if (rawSnap && typeof rawSnap === 'object') {
        const snap = normalizeState({
          ...this.state,
          ...rawSnap,
          innerCoreMode: cloudCore ?? this.state.innerCoreMode,
        });
        const mergedCodes = Array.from(new Set([...this.state.redeemedCodes, ...snap.redeemedCodes]));
        const mergedVisitedAll = Array.from(
          new Set([...this.state.visitedAppsAllTime, ...snap.visitedAppsAllTime])
        );
        const mergedVisitedToday =
          snap.visitedAppsDay === this.state.visitedAppsDay
            ? Array.from(new Set([...this.state.visitedAppsToday, ...snap.visitedAppsToday]))
            : this.state.visitedAppsToday;

        const nextMrx =
          snap.updatedAt > this.state.updatedAt
            ? snap.mRxCoins
            : Math.max(this.state.mRxCoins, snap.mRxCoins);
        const nextEnergy =
          snap.updatedAt > this.state.updatedAt
            ? snap.energy
            : Math.max(this.state.energy, snap.energy);
        const nextRxp =
          snap.seasonMonth === this.state.seasonMonth
            ? Math.max(this.state.seasonalRxp, snap.seasonalRxp)
            : this.state.seasonalRxp;
        const nextStreak = Math.max(this.state.streakDays, snap.streakDays);
        const nextPendingMrx = Math.max(this.state.pendingExternalMrx, snap.pendingExternalMrx);
        const nextPendingRx = Math.max(this.state.pendingExternalRx, snap.pendingExternalRx);
        const nextPendingDiamonds = Math.max(
          this.state.pendingExternalDiamonds,
          snap.pendingExternalDiamonds
        );

        const mergedOwned = Array.from(
          new Set([...this.state.ownedShopItems, ...snap.ownedShopItems])
        );
        const nextTheme =
          snap.updatedAt > this.state.updatedAt
            ? snap.activePortalTheme
            : this.state.activePortalTheme;
        const nextSkin =
          snap.updatedAt > this.state.updatedAt
            ? snap.equippedRxdev1Skin
            : this.state.equippedRxdev1Skin;
        const nextBadge =
          snap.updatedAt > this.state.updatedAt ? snap.equippedBadge : this.state.equippedBadge;

        if (
          mergedCodes.length !== this.state.redeemedCodes.length ||
          mergedVisitedAll.length !== this.state.visitedAppsAllTime.length ||
          mergedVisitedToday.length !== this.state.visitedAppsToday.length ||
          mergedOwned.length !== this.state.ownedShopItems.length ||
          nextTheme !== this.state.activePortalTheme ||
          nextSkin !== this.state.equippedRxdev1Skin ||
          nextBadge !== this.state.equippedBadge ||
          nextMrx !== this.state.mRxCoins ||
          nextEnergy !== this.state.energy ||
          nextRxp !== this.state.seasonalRxp ||
          nextStreak !== this.state.streakDays ||
          nextPendingMrx !== this.state.pendingExternalMrx ||
          nextPendingRx !== this.state.pendingExternalRx ||
          nextPendingDiamonds !== this.state.pendingExternalDiamonds
        ) {
          this.state = {
            ...this.state,
            mRxCoins: nextMrx,
            redeemedCodes: mergedCodes,
            ownedShopItems: mergedOwned,
            activePortalTheme: nextTheme,
            equippedRxdev1Skin: nextSkin,
            equippedBadge: nextBadge,
            visitedAppsAllTime: mergedVisitedAll,
            visitedAppsToday: mergedVisitedToday,
            energy: nextEnergy,
            seasonalRxp: nextRxp,
            streakDays: nextStreak,
            pendingExternalMrx: nextPendingMrx,
            pendingExternalRx: nextPendingRx,
            pendingExternalDiamonds: nextPendingDiamonds,
          };
          changed = true;
        }
      }

      if (changed) {
        this.persist();
      }
    };

    try {
      const sb = getSupabaseClient();
      const { data } = await sb.auth.getSession();
      this.user = extractAuthUser(data.session);
      if (this.user) {
        applySessionMetadata(data.session);
        this.scheduleWalletSync(200);
      }

      sb.auth.onAuthStateChange((_evt, session) => {
        const prevId = this.user?.id;
        this.user = extractAuthUser(session);
        this.emit();
        // Samo ob dejanski prijavi: USER_UPDATED in ponovljeni SIGNED_IN bi sicer sprožali verigo zahtev.
        if (this.user && this.user.id !== prevId) {
          this.walletUnavailable = false;
          this.walletLimits = null;
          applySessionMetadata(session);
          this.scheduleWalletSync(200);
        }
      });
    } catch {
      // Offline / Simulation mode continues smoothly via localStorage
    }
    this.emit();
    return this.user;
  }

  public async signInWithGoogle(): Promise<{ error?: string }> {
    return signInWithGoogleOAuth();
  }

  public async signOut(): Promise<void> {
    await signOutSupabase();
    this.user = null;
    this.emit();
  }

  /**
   * Records that the user opened a RAXDEV app today.
   * Up to 3 distinct apps per day award +35 ⚡ Energy (capped at 100 ⚡).
   */
  public registerAppVisit(appId?: string): { awardedEnergy: number; state: RaxdevBridgeState } {
    const id = appId || detectCurrentAppId();
    const today = getTodayKey();
    if (this.state.visitedAppsDay !== today) {
      this.state.visitedAppsDay = today;
      this.state.visitedAppsToday = [];
    }

    let awardedEnergy = 0;
    const isNewToday = !this.state.visitedAppsToday.includes(id);
    if (isNewToday) {
      this.state.visitedAppsToday = [...this.state.visitedAppsToday, id];
      if (!this.state.visitedAppsAllTime.includes(id)) {
        this.state.visitedAppsAllTime = [...this.state.visitedAppsAllTime, id];
      }
      // Award +35 Energy for up to 3 distinct apps per day
      if (this.state.visitedAppsToday.length <= 3) {
        const before = this.state.energy;
        this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + 35);
        awardedEnergy = this.state.energy - before;
      }
      this.persist();
    }

    return { awardedEnergy, state: this.state };
  }

  public getWalletAdj(): { rx: number; gems: number } {
    return { ...this.walletAdj };
  }

  public hasStoredWallet(): boolean {
    return this.storedAtStart;
  }

  public recordForge(rxCost: number, diamonds: number): void {
    const f = this.state.walletForge ?? { rx: 0, gems: 0 };
    this.state.walletForge = { rx: f.rx + rxCost, gems: f.gems + diamonds };
    this.state.rxCoins = Math.max(0, this.state.rxCoins - rxCost);
    this.state.raxDiamonds += diamonds;
    this.persist();
  }

  public setProgress(xp: number, level: number): void {
    this.progress = { xp: Math.floor(xp), level: Math.floor(level) };
  }

  public getCloudProgress(): { xp: number; level: number } | null {
    return this.cloudProgress;
  }

  public getWalletLimits(): WalletLimits | null {
    const base = this.state.walletBase;
    if (!this.user || !this.walletLimits || !base) return null;
    const pendingRx = Math.max(0, this.state.rxCoins - base.rx + (this.state.walletForge?.rx ?? 0));
    const pendingGems = Math.max(0, this.state.raxDiamonds - base.gems - (this.state.walletForge?.gems ?? 0));
    return {
      rxLeftToday: Math.max(0, Math.floor(this.walletLimits.rxLeftToday - pendingRx)),
      gemsLeftToday: Math.max(0, Math.floor(this.walletLimits.gemsLeftToday - pendingGems)),
    };
  }

  public updateWallet(partial: {
    adjRx?: number;
    adjGems?: number;
    mRxCoins?: number;
    rxCoins?: number;
    raxDiamonds?: number;
    energy?: number;
    seasonalRxp?: number;
  }): RaxdevBridgeState {
    let changed = false;
    if (typeof partial.mRxCoins === 'number' && Number.isFinite(partial.mRxCoins)) {
      const v = Math.max(0, partial.mRxCoins);
      if (Math.abs(v - this.state.mRxCoins) >= 1) {
        this.state.mRxCoins = v;
        changed = true;
      }
    }
    if (typeof partial.rxCoins === 'number' && Number.isFinite(partial.rxCoins)) {
      const v = Math.max(0, partial.rxCoins + (this.walletAdj.rx - (partial.adjRx ?? this.walletAdj.rx)));
      if (Math.abs(v - this.state.rxCoins) >= 0.01) {
        this.state.rxCoins = v;
        changed = true;
      }
    }
    if (typeof partial.raxDiamonds === 'number' && Number.isFinite(partial.raxDiamonds)) {
      const v = Math.max(0, partial.raxDiamonds + (this.walletAdj.gems - (partial.adjGems ?? this.walletAdj.gems)));
      if (v !== this.state.raxDiamonds) {
        this.state.raxDiamonds = v;
        changed = true;
      }
    }
    if (typeof partial.energy === 'number' && Number.isFinite(partial.energy)) {
      const v = Math.max(0, Math.min(this.state.maxEnergy, partial.energy));
      if (v !== this.state.energy) {
        this.state.energy = v;
        changed = true;
      }
    }
    if (typeof partial.seasonalRxp === 'number' && Number.isFinite(partial.seasonalRxp)) {
      const v = Math.max(0, partial.seasonalRxp);
      if (Math.abs(v - this.state.seasonalRxp) >= 0.5) {
        this.state.seasonalRxp = v;
        changed = true;
      }
    }
    if (changed) {
      this.persist();
    }
    return this.state;
  }

  public addDelta(
    delta: {
      mRxCoins?: number;
      rxCoins?: number;
      raxDiamonds?: number;
      energy?: number;
      seasonalRxp?: number;
    },
    options?: { fromExternalApp?: boolean }
  ): RaxdevBridgeState {
    const isExternal = options?.fromExternalApp ?? detectCurrentAppId() !== 'bothq';
    if (isExternal) {
      if (delta.mRxCoins && delta.mRxCoins > 0) {
        this.state.pendingExternalMrx += delta.mRxCoins;
      }
      if (delta.rxCoins && delta.rxCoins > 0) {
        this.state.pendingExternalRx += delta.rxCoins;
      }
      if (delta.raxDiamonds && delta.raxDiamonds > 0) {
        this.state.pendingExternalDiamonds += delta.raxDiamonds;
      }
    }
    return this.updateWallet({
      mRxCoins: delta.mRxCoins ? this.state.mRxCoins + delta.mRxCoins : undefined,
      rxCoins: delta.rxCoins ? this.state.rxCoins + delta.rxCoins : undefined,
      raxDiamonds: delta.raxDiamonds ? this.state.raxDiamonds + delta.raxDiamonds : undefined,
      energy: delta.energy ? this.state.energy + delta.energy : undefined,
      seasonalRxp: delta.seasonalRxp ? this.state.seasonalRxp + delta.seasonalRxp : undefined,
    });
  }

  public consumeExternalRewards(): { mRx: number; rx: number; diamonds: number } {
    const mRx = Math.max(0, Math.floor(this.state.pendingExternalMrx));
    const rx = Math.max(0, Math.floor(this.state.pendingExternalRx));
    const diamonds = Math.max(0, Math.floor(this.state.pendingExternalDiamonds));
    if (mRx > 0 || rx > 0 || diamonds > 0) {
      this.state.pendingExternalMrx = 0;
      this.state.pendingExternalRx = 0;
      this.state.pendingExternalDiamonds = 0;
      this.persist();
    }
    return { mRx, rx, diamonds };
  }

  public spendEnergy(amount: number): boolean {
    if (amount <= 0 || this.state.energy < amount) return false;
    this.state.energy = Math.max(0, this.state.energy - amount);
    this.persist();
    return true;
  }

  public setInnerCoreMode(mode: InnerCoreColorMode): RaxdevBridgeState {
    const normalized = normalizeInnerCoreMode(mode) ?? 'roleMain';
    saveInnerCoreMode(normalized);
    if (this.state.innerCoreMode !== normalized) {
      this.state.innerCoreMode = normalized;
      this.persist();
    } else {
      this.emit();
    }
    // Persist immediately to the signed-in Gmail / Google account metadata in Supabase
    if (this.user) {
      try {
        const sb = getSupabaseClient();
        void sb.auth.updateUser({
          data: { rx_inner_core_mode_v2: normalized },
        });
      } catch {
        // ignore transient network errors; localStorage remains synced
      }
    }
    return this.state;
  }

  public redeemSecretCode(
    rawCode: string,
    options?: { fromExternalApp?: boolean }
  ): {
    ok: boolean;
    alreadyRedeemed?: boolean;
    reward?: SecretCodeReward;
    state: RaxdevBridgeState;
  } {
    const clean = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const reward = RXDEV1_SECRET_CODES[clean];
    if (!reward) {
      return { ok: false, state: this.state };
    }
    if (this.state.redeemedCodes.includes(reward.code)) {
      return { ok: false, alreadyRedeemed: true, reward, state: this.state };
    }

    const isExternal = options?.fromExternalApp ?? detectCurrentAppId() !== 'bothq';
    this.state.redeemedCodes = [...this.state.redeemedCodes, reward.code];
    if (reward.mRx) {
      this.state.mRxCoins += reward.mRx;
      if (isExternal) this.state.pendingExternalMrx += reward.mRx;
    }
    if (reward.rx) {
      this.state.rxCoins += reward.rx;
      if (isExternal) this.state.pendingExternalRx += reward.rx;
    }
    if (reward.diamonds) {
      this.state.raxDiamonds += reward.diamonds;
      if (isExternal) this.state.pendingExternalDiamonds += reward.diamonds;
    }
    if (reward.energy) {
      this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + reward.energy);
    }
    this.persist();
    return { ok: true, reward, state: this.state };
  }

  public purchaseShopItem(
    itemId: string,
    walletOverride?: { rxCoins?: number; raxDiamonds?: number },
    /** plačal je že strežnik (rx_spend): samo podeli */
    paid = false
  ): {
    ok: boolean;
    reason?: 'not_found' | 'already_owned' | 'insufficient_funds';
    item?: ShopItem;
    spentRx?: number;
    spentDiamonds?: number;
    state: RaxdevBridgeState;
  } {
    const item = RAXDEV_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return { ok: false, reason: 'not_found', state: this.state };
    if (!item.consumable && this.state.ownedShopItems.includes(item.id)) {
      return { ok: false, reason: 'already_owned', item, state: this.state };
    }

    const availRx = walletOverride?.rxCoins ?? this.state.rxCoins;
    const availDiamonds = walletOverride?.raxDiamonds ?? this.state.raxDiamonds;

    if (!paid && item.currency === 'rx' && availRx < item.price) {
      return { ok: false, reason: 'insufficient_funds', item, state: this.state };
    }
    if (!paid && item.currency === 'diamonds' && availDiamonds < item.price) {
      return { ok: false, reason: 'insufficient_funds', item, state: this.state };
    }

    let spentRx = 0;
    let spentDiamonds = 0;
    if (paid) {
      // stanje je že popravila denarnica
    } else if (item.currency === 'rx') {
      spentRx = item.price;
      this.state.rxCoins = Math.max(0, availRx - item.price);
    } else {
      spentDiamonds = item.price;
      this.state.raxDiamonds = Math.max(0, availDiamonds - item.price);
    }

    if (!item.consumable && !this.state.ownedShopItems.includes(item.id)) {
      this.state.ownedShopItems = [...this.state.ownedShopItems, item.id];
    }

    // Auto-equip newly purchased cosmetic or apply booster immediately
    if (item.themeId) {
      this.state.activePortalTheme = item.themeId;
    }
    if (item.skinId) {
      this.state.equippedRxdev1Skin = item.skinId;
    }
    if (item.badgeId) {
      this.state.equippedBadge = item.badgeId;
    }
    if (item.boosterEffect === 'rx_2x_30m') {
      const baseMs =
        this.state.shopBoosterExpiresAt && this.state.shopBoosterExpiresAt > Date.now()
          ? this.state.shopBoosterExpiresAt
          : Date.now();
      this.state.shopBoosterExpiresAt = baseMs + 30 * 60 * 1000;
    } else if (item.boosterEffect === 'full_energy') {
      this.state.energy = this.state.maxEnergy;
    }

    this.persist();
    return { ok: true, item, spentRx, spentDiamonds, state: this.state };
  }

  public acceptOwnedItems(itemIds: string[]): RaxdevBridgeState {
    const fresh = itemIds.filter((id) => !this.state.ownedShopItems.includes(id));
    if (fresh.length === 0) return this.state;
    this.state.ownedShopItems = [...this.state.ownedShopItems, ...fresh];
    this.persist();
    return this.state;
  }

  public equipShopItem(itemId: string): RaxdevBridgeState {
    const item = RAXDEV_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return this.state;
    if (item.price > 0 && !this.state.ownedShopItems.includes(item.id)) {
      return this.state;
    }
    if (item.themeId) {
      this.state.activePortalTheme = item.themeId;
    }
    if (item.skinId) {
      this.state.equippedRxdev1Skin = item.skinId;
    }
    if (item.badgeId) {
      this.state.equippedBadge =
        this.state.equippedBadge === item.badgeId ? 'none' : item.badgeId;
    }
    this.persist();
    return this.state;
  }

  public canClaimDailyStreak(): boolean {
    return this.state.streakLastClaimedDay !== getTodayKey();
  }

  public claimDailyStreakReward(): {
    ok: boolean;
    reward?: StreakDayReward;
    state: RaxdevBridgeState;
  } {
    const today = getTodayKey();
    if (this.state.streakLastClaimedDay === today) {
      return { ok: false, state: this.state };
    }

    const dayIdx = Math.max(0, Math.min(6, this.state.streakCycleDay - 1));
    const reward = SEVEN_DAY_STREAK_REWARDS[dayIdx];
    this.state.mRxCoins += reward.mRx;
    this.state.rxCoins += reward.rx;
    this.state.raxDiamonds += reward.diamonds;
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + reward.energy);
    this.state.streakLastClaimedDay = today;
    this.state.streakCycleDay = this.state.streakCycleDay >= 7 ? 1 : this.state.streakCycleDay + 1;
    this.persist();
    return { ok: true, reward, state: this.state };
  }

  public grantFounderV1Migration(bonusRx: number): RaxdevBridgeState {
    // Račun, ki ga strežnik že vodi, obdrži svoje stanje (prej se je tu znižalo na bonus in odštelo v bazi).
    if (!this.state.walletBase) this.state.rxCoins = Math.max(this.state.rxCoins, bonusRx);
    this.state.economyVersion = 2;
    this.state.founderV1Migrated = true;
    this.state.equippedBadge = 'founder_v1';
    if (!this.state.ownedShopItems.includes('badge_founder_v1')) {
      this.state.ownedShopItems = [...this.state.ownedShopItems, 'badge_founder_v1'];
    }
    this.persist();
    return this.state;
  }

  public subscribe(
    listener: (state: RaxdevBridgeState, user: AuthUserProfile | null) => void
  ): () => void {
    this.listeners.add(listener);
    listener(this.state, this.user);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

declare global {
  interface Window {
    RAXDEV_BRIDGE?: RaxdevBridgeApi;
  }
}

let singletonBridge: RaxdevBridgeApi | null = null;

export function getRaxdevBridge(): RaxdevBridgeApi {
  if (typeof window !== 'undefined' && window.RAXDEV_BRIDGE) {
    return window.RAXDEV_BRIDGE;
  }
  if (!singletonBridge) {
    singletonBridge = new RaxdevBridgeController();
    if (typeof window !== 'undefined') {
      window.RAXDEV_BRIDGE = singletonBridge;
    }
  }
  return singletonBridge;
}
