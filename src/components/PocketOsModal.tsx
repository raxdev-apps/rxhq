import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  LogIn,
  LogOut,
  Send,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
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
import type { AuthUserProfile, Lang } from '../types/bothq';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';
import { RaxdevShopPanel } from './RaxdevShopPanel';

interface PocketOsModalProps {
  lang: Lang;
  authUser: AuthUserProfile | null;
  coins: number;
  gems: number;
  seasonalRxp: number;
  canClaimStreak: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onRedeemReward: (reward: SecretCodeReward) => void;
  onClaimDailyStreak: () => void;
  onBuyOrEquipShopItem: (item: ShopItem) => void;
  onClose: () => void;
}

interface ChatEntry {
  id: number;
  who: 'bot' | 'user';
  text: string;
  recommendedApps?: RaxdevAppCatalogItem[];
}

export const PocketOsModal: React.FC<PocketOsModalProps> = ({
  lang,
  authUser,
  coins,
  gems,
  seasonalRxp,
  canClaimStreak,
  onSignIn,
  onSignOut,
  onRedeemReward,
  onClaimDailyStreak,
  onBuyOrEquipShopItem,
  onClose,
}) => {
  const bridge = getRaxdevBridge();
  const [bridgeState, setBridgeState] = useState<RaxdevBridgeState>(() => bridge.getState());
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
      rxCoins: coins,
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/75">
      <div
        className="w-full sm:max-w-lg max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#0C1018] border border-emerald-500/25 shadow-2xl overflow-hidden animate-panel-in"
        role="dialog"
        aria-modal="true"
        aria-label="RAXDEV Pocket OS"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#101622]">
          <div className="flex items-center gap-3">
            <RxHqVoxelLogo height={22} />
            <div className="border-l border-white/15 pl-3">
              <h2 className="font-display text-sm font-bold text-[#FAF9F5]">
                Pocket OS · <span className="text-[#22C55E]">RXDEV1</span>
              </h2>
              <p className="text-[11px] text-neutral-400">
                {lang === 'sl'
                  ? 'Enotni Google profil, valute in globalni pomočnik'
                  : 'Unified Google profile, currencies & global helper'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs (Apps, Shop, RXDEV1 Chat) */}
        <div className="grid grid-cols-3 gap-1.5 px-4 py-2.5 border-b border-white/8 bg-[#0E131D]">
          <button
            type="button"
            onClick={() => setTab('pocket')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              tab === 'pocket'
                ? 'bg-emerald-500/16 border-emerald-400/55 text-emerald-300'
                : 'bg-transparent border-white/10 text-neutral-400 hover:text-white'
            }`}
          >
            {lang === 'sl' ? 'Aplikacije' : 'Apps'}
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              tab === 'shop'
                ? 'bg-emerald-500/16 border-emerald-400/55 text-emerald-300'
                : canClaimStreak
                  ? 'bg-amber-400/10 border-amber-400/40 text-amber-200 hover:text-white'
                  : 'bg-transparent border-white/10 text-neutral-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Trgovina' : 'Shop'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              tab === 'chat'
                ? 'bg-emerald-500/16 border-emerald-400/55 text-emerald-300'
                : 'bg-transparent border-white/10 text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {lang === 'sl'
                ? `Pomoč (${bridgeState.redeemedCodes.length}/10)`
                : `Chat (${bridgeState.redeemedCodes.length}/10)`}
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'shop' ? (
            <RaxdevShopPanel
              lang={lang}
              coins={coins}
              diamonds={gems}
              bridgeState={bridgeState}
              canClaimStreak={canClaimStreak}
              compact
              onClaimDailyStreak={onClaimDailyStreak}
              onBuyOrEquipItem={onBuyOrEquipShopItem}
            />
          ) : tab === 'pocket' ? (
            <>
              {/* Google Account Card */}
              <div className="rounded-xl bg-[#131924] border border-emerald-500/25 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {authUser?.avatarUrl ? (
                    <img
                      src={authUser.avatarUrl}
                      alt={authUser.username}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full border border-emerald-400/45 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
                      {authUser ? authUser.username.slice(0, 2).toUpperCase() : 'RX'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {PROFILE_BADGE_META[bridgeState.equippedBadge]?.icon
                        ? `${PROFILE_BADGE_META[bridgeState.equippedBadge].icon} `
                        : ''}
                      {authUser
                        ? authUser.username
                        : lang === 'sl'
                          ? 'Google prijava ni aktivna'
                          : 'Google account not signed in'}
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate mt-0.5">
                      {authUser
                        ? lang === 'sl'
                          ? `${authUser.email || 'Google račun'} · ${bridgeState.streakDays}-dnevni niz`
                          : `${authUser.email || 'Google account'} · ${bridgeState.streakDays}-day streak`
                        : lang === 'sl'
                          ? 'Prijavi se, da se RX, ⚡, 💎 in barva robotka prenašajo povsod'
                          : 'Sign in to sync RX, ⚡, 💎 & robot colors across all apps'}
                    </div>
                  </div>
                </div>
                {authUser ? (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="min-h-[38px] px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{lang === 'sl' ? 'Odjava' : 'Sign out'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-xs font-bold text-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Google</span>
                  </button>
                )}
              </div>

              {/* 4 Unified Ecosystem Currencies */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#131924] border border-white/8 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                    {lang === 'sl' ? 'RX Kovanci' : 'RX Coins'}
                  </div>
                  <div className="font-mono text-lg font-bold text-[#4ADE80] mt-0.5">
                    {Math.floor(coins).toLocaleString('en-US')} RX
                  </div>
                </div>
                <div className="rounded-xl bg-[#131924] border border-white/8 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-sky-400" />
                    <span>{lang === 'sl' ? 'Energija (Gorivo)' : 'Energy (Fuel)'}</span>
                  </div>
                  <div className="font-mono text-lg font-bold text-sky-300 mt-0.5">
                    {Math.floor(bridgeState.energy)} / {bridgeState.maxEnergy} ⚡
                  </div>
                </div>
                <div className="rounded-xl bg-[#131924] border border-white/8 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                    {lang === 'sl' ? 'RAX Diamanti' : 'RAX Diamonds'}
                  </div>
                  <div className="font-mono text-lg font-bold text-amber-300 mt-0.5">
                    {Math.floor(gems).toLocaleString('en-US')} 💎
                  </div>
                </div>
                <div className="rounded-xl bg-[#131924] border border-white/8 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                    {lang === 'sl' ? 'Sezonske točke (1. v mes.)' : 'Seasonal RXP (1st reset)'}
                  </div>
                  <div className="font-mono text-lg font-bold text-violet-300 mt-0.5">
                    {Math.floor(seasonalRxp).toLocaleString('en-US')} RXP
                  </div>
                </div>
              </div>

              {/* RAXDEV Portal App Switcher (all live & upcoming apps synced with catalog.json) */}
              {(() => {
                const liveNonPortal = catalogApps.filter((a) => a.id !== 'portal' && a.status === 'live');
                const discoveredCount = liveNonPortal.filter(
                  (a) => a.id === currentAppId || bridgeState.visitedAppsAllTime.includes(a.id)
                ).length;
                const canStillEarnEnergyToday = bridgeState.visitedAppsToday.length < 3;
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
                      <span className="font-mono text-sky-300">
                        {lang === 'sl'
                          ? `Danes: ${bridgeState.visitedAppsToday.length}/3 (+⚡)`
                          : `Today: ${bridgeState.visitedAppsToday.length}/3 (+⚡)`}
                      </span>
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
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: app.accent }}
                                />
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
              <div className="flex items-center justify-between text-[11px] text-neutral-400 px-1">
                <span>
                  {lang === 'sl' ? 'Zeleni RXDEV1 · Pomočnik ekosistema' : 'Green RXDEV1 · Ecosystem helper'}
                </span>
                <span className="font-mono text-emerald-300">
                  {lang === 'sl'
                    ? `Skrite kode: ${bridgeState.redeemedCodes.length}/10`
                    : `Secret codes: ${bridgeState.redeemedCodes.length}/10`}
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
                    className="px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-emerald-500/18 border border-white/12 hover:border-emerald-400/50 text-[11px] font-semibold text-neutral-200 hover:text-emerald-200 transition-colors cursor-pointer"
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
                className="flex items-center gap-2 pt-2 border-t border-white/10"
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
                  className="flex-1 bg-[#121824] border border-white/14 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[36px] px-3.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-black font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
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
