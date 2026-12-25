import React, { useEffect, useRef, useState } from 'react';
import { Bes } from '../vas/Ikone';
import { turboOdprt } from '../services/turboOdprt';
import {
  ArrowRightLeft,
  Compass,
  ExternalLink,
  LogOut,
  Send,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import artPocketOsBannerImg from '../assets/images/rxhq_art_pocketos_banner_1797806891098.webp';
import artPortalHomeImg from '../assets/images/rxhq_art_portal_home_1797806891571.webp';
import artPortalToolsImg from '../assets/images/rxhq_art_portal_tools_1797806891309.webp';
import artPortalGamesImg from '../assets/images/rxhq_art_portal_games_1797806892519.webp';
import artWelcomeHeroBgImg from '../assets/images/rxhq_art_welcome_hero_bg_1797806720824.webp';
import {
  askRaxdevBrain,
  detectCurrentAppId,
  fetchLiveRaxdevCatalog,
  getActiveRaxdevCatalog,
  getContextualQuickActions,
  type RaxdevAppCatalogItem,
  type RaxdevAppCategory,
  type SecretCodeReward,
} from '../data/raxdevBrain';
import { PROFILE_BADGE_META, type ShopItem } from '../data/evolutionAndShop';
import { getRaxdevBridge, type RaxdevBridgeState } from '../services/raxdevBridge';
import { soundEngine } from '../services/sound';
import { rxMemory } from '../services/memory';
import { RXHQ_VERSION, RXHQ_VERSION_DATE } from '../version';
import { memoryChatReply } from '../services/memoryChat';
import { useRobotPortraits } from '../three/robotPortraitCache';
import { openEconomyGuide } from '../utils/economyGuide';
import { CircleHelp } from 'lucide-react';
import type { AuthUserProfile, Lang } from '../types/bothq';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';
import { RxFrameCorners } from './RxProductArtwork';
import { AppIcon } from './AppIcon';
import { RxPortalEmblem } from './GooglePortalModal';
import { RaxdevShopPanel } from './RaxdevShopPanel';
import { GoogleGLogo } from './GooglePortalModal';

interface PocketOsModalProps {
  lang: Lang;
  authUser: AuthUserProfile | null;
  coins: number; // mRX
  rxCoins?: number; // scarce RX
  gems: number;
  seasonalRxp: number;
  canClaimStreak: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onRedeemReward: (reward: SecretCodeReward) => void;
  onClaimDailyStreak: () => void;
  onBuyOrEquipShopItem: (item: ShopItem) => void;
  onOpenExchange?: () => void;
  onClose: () => void;
}

interface ChatEntry {
  id: number;
  who: 'bot' | 'user';
  text: string;
  recommendedApps?: RaxdevAppCatalogItem[];
}

const PORTAL_APP_ARTWORK: Record<string, string> = {
  portal: artPortalHomeImg,
  bothq: artWelcomeHeroBgImg,
  tools: artPortalToolsImg,
  games: artPortalGamesImg,
};

export const PocketOsModal: React.FC<PocketOsModalProps> = ({
  lang,
  authUser,
  coins,
  rxCoins,
  gems,
  seasonalRxp,
  canClaimStreak,
  onSignIn,
  onSignOut,
  onRedeemReward,
  onClaimDailyStreak,
  onBuyOrEquipShopItem,
  onOpenExchange,
  onClose,
}) => {
  const bridge = getRaxdevBridge();
  const [bridgeState, setBridgeState] = useState<RaxdevBridgeState>(() => bridge.getState());
  const energija = turboOdprt();
  const effectiveRx = rxCoins ?? bridgeState.rxCoins ?? 0;
  const [tab, setTab] = useState<'chat' | 'pocket' | 'shop'>('pocket');
  const [appFilter, setAppFilter] = useState<'all' | RaxdevAppCategory>('all');
  const [catalogApps, setCatalogApps] = useState<RaxdevAppCatalogItem[]>(() => getActiveRaxdevCatalog());
  const [inputVal, setInputVal] = useState('');
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 1,
      who: 'bot',
      text:
        lang === 'sl'
          ? 'Živjo! Sem zeleni RXDEV1 — tvoj globalni pomočnik za vseh 17 RAXDEV aplikacij. Vprašaj me za priporočilo igre ali orodja, o Energiji ⚡ ali vpiši katero od 10 skritih kod!'
          : 'Hi! I am green RXDEV1 — your global helper across all 17 RAXDEV apps. Ask for a game or tool recommendation, about Energy ⚡, or enter one of 10 hidden codes!',
    },
  ]);

  const portraits = useRobotPortraits(bridgeState.innerCoreMode);
  const rxdev1Portrait = portraits.scout;
  const msgSeqRef = useRef(2);
  const msgEndRef = useRef<HTMLDivElement | null>(null);
  const currentAppId = detectCurrentAppId();
  const quickActions = getContextualQuickActions(currentAppId, lang);

  useEffect(() => {
    let alive = true;
    void fetchLiveRaxdevCatalog().then((items) => {
      if (alive) setCatalogApps(items);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return bridge.subscribe((st) => setBridgeState({ ...st }));
  }, [bridge]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, tab]);

  // Spomin robotka: obisk RXHQ in povezava z Google računom (isti spomin kot v RX Portalu).
  useEffect(() => {
    rxMemory.recordVisit('rxhq');
  }, []);
  useEffect(() => {
    if (authUser?.id) void rxMemory.attachUser(authUser.id, authUser.username);
    else rxMemory.detachUser();
  }, [authUser?.id, authUser?.username]);

  const handleAsk = async (raw: string, displayLabel?: string) => {
    const clean = raw.trim();
    if (!clean) return;
    soundEngine.playTap();
    const memText = await memoryChatReply(clean, lang);
    if (memText === null) rxMemory.recordQuestion(clean);

    const userMsg: ChatEntry = {
      id: msgSeqRef.current++,
      who: 'user',
      text: displayLabel || clean,
    };

    const reply = memText !== null ? { text: memText } as ReturnType<typeof askRaxdevBrain> : askRaxdevBrain(clean, lang, {
      appId: currentAppId,
      mRxCoins: coins,
      rxCoins: effectiveRx,
      diamonds: gems,
      energy: bridgeState.energy,
      seasonalRxp,
      signedIn: Boolean(authUser),
      alreadyRedeemed: bridgeState.redeemedCodes,
    });

    if (reply.rewardCode) {
      const res = bridge.redeemSecretCode(reply.rewardCode.code, { fromExternalApp: false });
      if (res.ok && res.reward) {
        soundEngine.playCrate();
        onRedeemReward(res.reward);
      }
    }

    const botMsg: ChatEntry = {
      id: msgSeqRef.current++,
      who: 'bot',
      text: reply.text,
      recommendedApps: reply.recommendedApps,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/78 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="rxhq-modal-frame relative w-full sm:max-w-[680px] max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl overflow-hidden animate-panel-in"
        role="dialog"
        aria-modal="true"
        aria-label="RAXDEV Pocket OS & Portal"
      >
        <RxFrameCorners />
        <div className="rxhq-brass-hairline h-[2px] w-full shrink-0" aria-hidden="true" />

        {/* Panoramic Illustrated Obsidian & Brass Pocket OS Banner */}
        <div className="relative h-[112px] sm:h-[126px] w-full shrink-0 overflow-hidden border-b border-[#D6A85A]/24 bg-[#110E0B]">
          <img
            src={artPocketOsBannerImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-85 select-none pointer-events-none"
            draggable={false}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(92deg, rgb(var(--rx-base, 17 14 11) / calc(0.97 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.88 + var(--rx-veil, 0))) 48%, rgb(var(--rx-base, 17 14 11) / calc(0.42 + var(--rx-veil, 0))) 82%, rgb(var(--rx-base, 17 14 11) / calc(0.22 + var(--rx-veil, 0))) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-8 pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, transparent 0%, rgb(var(--rx-base, 17 14 11) / calc(0.96 + var(--rx-veil, 0))) 100%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 h-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#110E0B]/88 border border-[#D6A85A]/40 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_6px_18px_rgba(0,0,0,0.6)]">
                {rxdev1Portrait ? (
                  <img
                    src={rxdev1Portrait}
                    alt="RXDEV1"
                    className="w-full h-full object-contain scale-[1.15] drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <RxHqVoxelLogo height={18} />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E6BE73] font-semibold">
                  {lang === 'sl' ? 'RAXDEV EKOSISTEM · PORTAL' : 'RAXDEV ECOSYSTEM · PORTAL'}
                </div>
                <h2 className="font-display text-base sm:text-xl font-bold text-[#FAF6EF] truncate">
                  Pocket OS · <span className="text-emerald-400">RXDEV1</span>
                </h2>
                <p className="text-[11px] text-stone-300/90 truncate mt-0.5">
                  {lang === 'sl'
                    ? 'Enotni Google profil, RAXDEV Portal, valute in globalni pomočnik'
                    : 'Unified Google profile, RAXDEV Portal, currencies & global helper'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#16130F]/90 border border-[#D6A85A]/35 text-stone-300 hover:text-white hover:border-[#E6BE73]/70 cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs (RX Portal & Apps, Shop, RXDEV1 Helper) */}
        <div className="grid grid-cols-3 gap-1.5 px-4 py-2 border-b border-[#D6A85A]/18 bg-[#120F0C] shrink-0">
          <button
            type="button"
            onClick={() => setTab('pocket')}
            aria-pressed={tab === 'pocket'}
 className={`rx-seg relative min-h-[40px] px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${tab === 'pocket'
                ? 'bg-emerald-500/14 border-emerald-400/50 text-emerald-200'
                : 'bg-transparent border-white/8 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'RX Portal' : 'RX Portal'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            aria-pressed={tab === 'shop'}
 className={`rx-seg relative min-h-[40px] px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${tab === 'shop'
                ? 'bg-emerald-500/14 border-emerald-400/50 text-emerald-200'
                : canClaimStreak
                  ? 'bg-amber-400/12 border-[#D6A85A]/55 text-amber-200 hover:text-white'
                  : 'bg-transparent border-white/8 text-stone-400 hover:text-stone-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Trgovina' : 'Shop'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            aria-pressed={tab === 'chat'}
 className={`rx-seg relative min-h-[40px] px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${tab === 'chat'
                ? 'bg-emerald-500/14 border-emerald-400/50 text-emerald-200'
                : 'bg-transparent border-white/8 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {lang === 'sl'
                ? `RXDEV1 (${bridgeState.redeemedCodes.length}/10)`
                : `RXDEV1 (${bridgeState.redeemedCodes.length}/10)`}
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#110E0B]">
          {tab === 'shop' ? (
            <RaxdevShopPanel
              lang={lang}
              coins={coins}
              rxCoins={effectiveRx}
              diamonds={gems}
              bridgeState={bridgeState}
              canClaimStreak={canClaimStreak}
              compact
              onClaimDailyStreak={onClaimDailyStreak}
              onBuyOrEquipItem={onBuyOrEquipShopItem}
              onOpenExchange={onOpenExchange}
            />
          ) : tab === 'pocket' ? (
            <>
              {/* Google Account Card */}
              <div className="rxhq-obsidian-card rounded-xl border-[#D6A85A]/30 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {authUser?.avatarUrl ? (
                    <img
                      src={authUser.avatarUrl}
                      alt={authUser.username}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full border border-[#D6A85A]/55 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
                      {authUser ? authUser.username.slice(0, 2).toUpperCase() : 'RX'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#FAF6EF] truncate">
                      {PROFILE_BADGE_META[bridgeState.equippedBadge]?.icon
                        ? `${PROFILE_BADGE_META[bridgeState.equippedBadge].icon} `
                        : ''}
                      {authUser
                        ? authUser.username
                        : lang === 'sl'
                          ? 'Google prijava ni aktivna'
                          : 'Google account not signed in'}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate mt-0.5">
                      {authUser
                        ? lang === 'sl'
                          ? `${authUser.email || 'Google račun'} · ${bridgeState.streakDays}-dnevni niz`
                          : `${authUser.email || 'Google account'} · ${bridgeState.streakDays}-day streak`
                        : lang === 'sl'
                          ? 'Prijavi se, da se RX, ⚡, diamanti in barva robotka prenašajo povsod'
                          : 'Sign in to sync RX, ⚡, diamonds & robot colors across all apps'}
                    </div>
                  </div>
                </div>
                {authUser ? (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="min-h-[38px] px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-[#D6A85A]/25 text-xs font-semibold text-stone-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{lang === 'sl' ? 'Odjava' : 'Sign out'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[38px] px-3.5 rounded-lg bg-white hover:bg-stone-100 text-stone-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <GoogleGLogo className="w-3.5 h-3.5" />
                    <span>Google</span>
                  </button>
                )}
              </div>

              {/* Dual Economy 2.0 Wallet (Scarce RX + Working mRX + ⚡ + 💎 + RXP) */}
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openEconomyGuide(lang)}
                    className="rx-k-blue min-h-[38px] px-3 rounded-lg border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <CircleHelp className="w-3.5 h-3.5" />
                    {lang === 'sl' ? 'Kako deluje?' : 'How it works'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rxhq-obsidian-card rounded-xl p-3 border-[#F5B951]/40">
                    <div className="text-[10px] uppercase tracking-wider text-[#E6BE73]">
                      {lang === 'sl' ? 'Redki RX Wallet' : 'Scarce RX Wallet'}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-[#F5B951] mt-0.5">
                      {effectiveRx.toLocaleString('en-US', { maximumFractionDigits: 1 })} RX
                    </div>
                    <div className="text-[10px] text-stone-400 mt-0.5 truncate">
                      {lang === 'sl' ? 'Trgovina & RAXDEV Portal' : 'Shop & RAXDEV Portal'}
                    </div>
                  </div>
                  <div className="rxhq-obsidian-card rounded-xl p-3 border-emerald-400/35">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-300/90">
                        {lang === 'sl' ? 'Delovni mRX Wallet' : 'Working mRX Wallet'}
                      </span>
                      {onOpenExchange && (
                        <button
                          type="button"
                          onClick={onOpenExchange}
                          className="text-[10px] font-mono font-bold text-[#F6D998] hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                          title={lang === 'sl' ? 'Odpri RX Menjalnico' : 'Open RX Exchange'}
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span>1000:1</span>
                        </button>
                      )}
                    </div>
                    <div className="font-mono tabular-nums text-base font-bold text-[#4ADE80] mt-0.5">
                      {Math.floor(coins).toLocaleString('en-US')} mRX
                    </div>
                    <div className="text-[10px] text-stone-400 mt-0.5 truncate">
                      {lang === 'sl' ? '1.000 mRX = 1 redki RX' : '1,000 mRX = 1 scarce RX'}
                    </div>
                  </div>
                </div>

                <div className={`grid gap-2 ${energija ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {energija && <div className="rxhq-obsidian-card rounded-xl p-2.5 border-sky-400/24">
                    <div className="text-[10px] uppercase tracking-wider text-stone-400 flex items-center gap-1">
                      <Zap className="w-3 h-3 text-sky-400" />
                      <span>{lang === 'sl' ? 'Energija' : 'Energy'}</span>
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-sky-300 mt-0.5">
                      {Math.floor(bridgeState.energy)}/{bridgeState.maxEnergy} ⚡
                    </div>
                  </div>}
                  <div className="rxhq-obsidian-card rounded-xl p-2.5 border-[#D6A85A]/30">
                    <div className="text-[10px] uppercase tracking-wider text-stone-400">
                      {lang === 'sl' ? 'Diamanti' : 'Diamonds'}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-amber-300 mt-0.5">
                      <Bes t={`${Math.floor(gems).toLocaleString('en-US')} 💎`} />
                    </div>
                  </div>
                  <div className="rxhq-obsidian-card rounded-xl p-2.5 border-violet-400/24">
                    <div className="text-[10px] uppercase tracking-wider text-stone-400">
                      {lang === 'sl' ? 'Sezona RXP' : 'Season RXP'}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-violet-300 mt-0.5">
                      {Math.floor(seasonalRxp).toLocaleString('en-US')}
                    </div>
                  </div>
                </div>
                {energija && (
                  <p className="text-[12px] leading-snug text-stone-300 px-1">
                    {lang === 'sl'
                      ? 'Energija je gorivo za 2× Turbo: 35 ⚡ in robotki 2 uri delajo dvojno. Najdeš ga v Več.'
                      : 'Energy fuels 2× Turbo: 35 ⚡ and the robots work double for 2 hours. Find it in More.'}
                  </p>
                )}
              </div>

              {/* RAXDEV Portal App Switcher (all live & upcoming apps synced with catalog.json) */}
              {(() => {
                const liveNonPortal = catalogApps.filter((a) => a.id !== 'portal' && a.status === 'live');
                const discoveredCount = liveNonPortal.filter(
                  (a) => a.id === currentAppId || bridgeState.visitedAppsAllTime.includes(a.id)
                ).length;
                const canStillEarnEnergyToday = bridgeState.visitedAppsToday.length < 3 && energija;
                const filteredApps = catalogApps.filter((a) =>
                  appFilter === 'all' ? true : a.category === appFilter
                );
                const filterTabs: Array<{ id: 'all' | RaxdevAppCategory; label: string }> = [
                  { id: 'all', label: lang === 'sl' ? `Vse (${catalogApps.length})` : `All (${catalogApps.length})` },
                  { id: 'igre', label: lang === 'sl' ? 'Igre' : 'Games' },
                  { id: 'programi', label: lang === 'sl' ? 'Orodja' : 'Tools' },
                  { id: 'zabava', label: lang === 'sl' ? 'Zabava' : 'Fun' },
                ];
                return (
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-1.5">
                      <span>
                        {lang === 'sl'
                          ? `Ekosistem (${discoveredCount}/${liveNonPortal.length})`
                          : `Ecosystem (${discoveredCount}/${liveNonPortal.length})`}
                      </span>
                      {energija && <span className="font-mono text-sky-300">
                        {lang === 'sl'
                          ? `Danes: ${bridgeState.visitedAppsToday.length}/3 (+⚡)`
                          : `Today: ${bridgeState.visitedAppsToday.length}/3 (+⚡)`}
                      </span>}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {filterTabs.map((ft) => (
                        <button
                          key={ft.id}
                          type="button"
                          onClick={() => setAppFilter(ft.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            appFilter === ft.id
                              ? 'bg-emerald-500/18 border-emerald-400/55 text-emerald-300'
                              : 'bg-[#131924] border-white/10 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {ft.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2">
                      {filteredApps.map((app) => {
                        const isHere = app.id === currentAppId;
                        const visitedToday = bridgeState.visitedAppsToday.includes(app.id);
                        const visitedEver = bridgeState.visitedAppsAllTime.includes(app.id);
                        const givesEnergy = !isHere && app.status === 'live' && !visitedToday && canStillEarnEnergyToday;
                        return (
                          <a
                            key={app.id}
                            href={app.url}
                            target={isHere ? undefined : '_blank'}
                            rel={isHere ? undefined : 'noopener noreferrer'}
                            onClick={() => {
                              if (!isHere && app.status === 'live') {
                                bridge.registerAppVisit(app.id);
                              }
                            }}
                            className="flex items-center justify-between gap-3 rounded-xl bg-[#131924] hover:bg-[#172030] border border-white/8 hover:border-emerald-400/45 px-3.5 py-2.5 transition-colors"
                          >
                            {app.id === 'portal' ? (
                              <RxPortalEmblem className="w-10 h-10" />
                            ) : (
                              <AppIcon id={app.id} name={app.name} accent={app.accent} />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                <span className="truncate">{app.name}</span>
                                {!isHere && <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0" />}
                              </div>
                              <div className="text-[11px] text-neutral-400 truncate mt-0.5">
                                {lang === 'sl' ? app.shortDescSl : app.shortDescEn}
                              </div>
                            </div>
                            <span
                              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                isHere
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : app.status === 'soon'
                                    ? 'bg-white/8 text-neutral-400'
                                    : givesEnergy
                                      ? 'bg-sky-500/18 text-sky-300'
                                      : visitedEver
                                        ? 'bg-emerald-500/14 text-emerald-300'
                                        : 'bg-white/8 text-neutral-300'
                              }`}
                            >
                              {isHere
                                ? lang === 'sl'
                                  ? 'TUKAJ'
                                  : 'HERE'
                                : app.status === 'soon'
                                  ? lang === 'sl'
                                    ? 'KMALU'
                                    : 'SOON'
                                  : givesEnergy
                                    ? '+35 ⚡'
                                    : visitedEver
                                      ? '✓'
                                      : app.badge}
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <div className="flex flex-col gap-3">
              {/* RXDEV1 Helper Illustrated Strip */}
              <div className="rxhq-obsidian-card rounded-xl border-emerald-400/28 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-center overflow-hidden shrink-0">
                    {rxdev1Portrait ? (
                      <img
                        src={rxdev1Portrait}
                        alt="RXDEV1"
                        className="w-full h-full object-contain scale-[1.15]"
                      />
                    ) : (
                      <Sparkles className="w-4 h-4 text-emerald-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#FAF6EF] truncate">
                      {lang === 'sl'
                        ? 'Zeleni RXDEV1 · Offline baza znanja'
                        : 'Green RXDEV1 · Offline knowledge'}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">
                      {lang === 'sl'
                        ? 'Vpiši skrito kodo (npr. RAXDEV, KAVA, DIAMANT) za bonus!'
                        : 'Type a secret code (e.g. RAXDEV, KAVA, DIAMANT) for a bonus!'}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-300 bg-[#110E0B] border border-emerald-400/30 px-2.5 py-1 rounded-lg shrink-0">
                  {bridgeState.redeemedCodes.length}/10
                </span>
              </div>

              <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div key={m.id} className="space-y-1.5">
                    <div
                      className={`text-xs leading-relaxed whitespace-pre-line px-3 py-2 rounded-xl max-w-[92%] ${
                        m.who === 'bot'
                          ? 'bg-[#141c28] border border-emerald-500/25 text-neutral-100'
                          : 'bg-[#22C55E] text-black font-semibold ml-auto'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.recommendedApps && m.recommendedApps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-1">
                        {m.recommendedApps.map((app) => (
                          <a
                            key={app.id}
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => bridge.registerAppVisit(app.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/14 hover:bg-emerald-500/24 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200 transition-colors"
                          >
                            <span>{app.name}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <div ref={msgEndRef} />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {quickActions.map((qa) => (
                  <button
                    key={qa.prompt}
                    type="button"
                    onClick={() => handleAsk(qa.prompt, qa.label)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1A1612] hover:bg-emerald-500/16 border border-[#D6A85A]/24 hover:border-emerald-400/50 text-[11px] font-semibold text-stone-200 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    {qa.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = inputVal;
                  setInputVal('');
                  handleAsk(val);
                }}
                className="flex items-center gap-2 pt-2 border-t border-[#D6A85A]/18"
              >
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={
                    lang === 'sl'
                      ? 'Vprašaj RXDEV1 ali vpiši skrito kodo...'
                      : 'Ask RXDEV1 or enter a secret code...'
                  }
                  className="flex-1 bg-[#17130F] border border-[#D6A85A]/25 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-[#FAF6EF] outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl rxhq-btn-emerald font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
        <div className="px-4 py-1.5 text-center text-[10px] text-slate-500 border-t border-white/5">
          RXHQ {RXHQ_VERSION} · {RXHQ_VERSION_DATE}
        </div>
      </div>
    </div>
  );
};
