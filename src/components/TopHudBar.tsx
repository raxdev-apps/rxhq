import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Box,
  Cpu,
  Database,
  Gem,
  Hammer,
  Headphones,
  Info,
  LogIn,
  LogOut,
  Menu,
  Music,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { formatCompact, formatRate } from '../data/agents';
import { formatLongDuration, MRX_PER_RX, type PowerGridSummary } from '../data/economyV2';
import { MUSIC_MOODS, soundEngine, type MusicMoodId } from '../services/sound';
import type { TranslationPack } from '../i18n/translations';
import { SHOW_DEV_TOOLS } from '../utils/devTools';
import type { AuthUserProfile, Lang, PlayerState } from '../types/bothq';
import {
  PROFILE_BADGE_META,
  type PortalThemeId,
  type ProfileBadgeId,
} from '../data/evolutionAndShop';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';
import { RxFrameCorners } from './RxProductArtwork';
import { RxPortalEmblem, RxPortalHubButton } from './GooglePortalModal';

type HudMetricId = 'mrx' | 'rx' | 'power' | 'crews' | 'energy' | 'gems' | 'rxp';

interface TopHudBarProps {
  t: TranslationPack;
  lang: Lang;
  player: PlayerState;
  energy: number;
  maxEnergy: number;
  rxPerSec: number;
  powerGrid?: PowerGridSummary;
  activeBuildCount?: number;
  maxBuildCrews?: number;
  nextBuildRemainingSec?: number;
  isLiveMode: boolean;
  authUser: AuthUserProfile | null;
  activeTheme?: PortalThemeId;
  equippedBadge?: ProfileBadgeId;
  muted: boolean;
  musicEnabled: boolean;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onOpenExchange?: () => void;
  onOpenExpansion?: () => void;
  onOpenShop?: () => void;
  onOpenLeague?: () => void;
  onOpenPocketOs: () => void;
  onOpenGooglePortal: () => void;
  googlePortalOpen?: boolean;
  onOpenRobotStudio: () => void;
  onOpenStage2: () => void;
  onOpenWelcome?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

interface MetricHelpContent {
  eyebrow: string;
  title: string;
  valueLabel: string;
  accentClass: string;
  what: string;
  howToEarn: string;
  howToSpend: string;
  ctaLabel?: string;
  onCta?: () => void;
  progressPct?: number;
  progressLabel?: string;
  progressColor?: string;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  t,
  lang,
  player,
  energy,
  maxEnergy,
  rxPerSec,
  powerGrid,
  activeBuildCount = 0,
  maxBuildCrews = 1,
  nextBuildRemainingSec = 0,
  isLiveMode,
  authUser,
  activeTheme = 'obsidian',
  equippedBadge = 'none',
  muted,
  musicEnabled,
  onToggleLang,
  onToggleMute,
  onToggleMusic,
  onOpenExchange,
  onOpenExpansion,
  onOpenShop,
  onOpenLeague,
  onOpenPocketOs,
  onOpenGooglePortal,
  googlePortalOpen = false,
  onOpenRobotStudio,
  onOpenStage2,
  onOpenWelcome,
  onSignIn,
  onSignOut,
}) => {
  const sl = lang === 'sl';
  const [activeMetric, setActiveMetric] = useState<HudMetricId | null>(null);
  const [popoverLeft, setPopoverLeft] = useState<number | null>(null);
  const [audioMixerOpen, setAudioMixerOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [audioMood, setAudioMood] = useState<MusicMoodId>(() => soundEngine.getMood());
  const [musicVol, setMusicVol] = useState<number>(() => soundEngine.getMusicVolume());
  const [sfxVol, setSfxVol] = useState<number>(() => soundEngine.getSfxVolume());
  const [ambientOn, setAmbientOn] = useState<boolean>(() => soundEngine.isAmbientEnabled());
  const [localMusicOn, setLocalMusicOn] = useState<boolean>(() => soundEngine.isMusicEnabled());
  const [localMuted, setLocalMuted] = useState<boolean>(() => soundEngine.isMuted());
  const closeTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const audioPopoverRef = useRef<HTMLDivElement | null>(null);
  const audioBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const metricsRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = () => {
      setAudioMood(soundEngine.getMood());
      setMusicVol(soundEngine.getMusicVolume());
      setSfxVol(soundEngine.getSfxVolume());
      setAmbientOn(soundEngine.isAmbientEnabled());
      setLocalMusicOn(soundEngine.isMusicEnabled());
      setLocalMuted(soundEngine.isMuted());
    };
    return soundEngine.subscribe(sync);
  }, []);

  const headerThemeClass =
    activeTheme === 'oled_black'
      ? 'bg-black border-[#D6A85A]/22'
      : activeTheme === 'emerald_matrix'
        ? 'bg-[#04140c]/97 border-emerald-400/38'
        : activeTheme === 'cyber_cobalt'
          ? 'bg-[#061121]/97 border-sky-400/38'
          : 'rxhq-hud-surface border-[#D6A85A]/28';

  const badgeIcon = PROFILE_BADGE_META[equippedBadge]?.icon || '';
  const canMintRx = player.coins >= MRX_PER_RX;
  const gridStatusColor =
    powerGrid?.status === 'overload'
      ? 'text-rose-400'
      : powerGrid?.status === 'strained'
        ? 'text-amber-300'
        : 'text-emerald-300';

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveMetric(null);
    }, 180);
  }, [clearCloseTimer]);

  const computeAnchorX = useCallback((el: HTMLElement | null) => {
    if (!el || typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    const cardWidth = Math.min(340, window.innerWidth - 20);
    const desiredLeft = rect.left + rect.width / 2 - cardWidth / 2;
    return Math.max(10, Math.min(window.innerWidth - cardWidth - 10, desiredLeft));
  }, []);

  const openMetricPopover = useCallback(
    (id: HudMetricId, targetEl: HTMLElement | null) => {
      clearCloseTimer();
      setPopoverLeft(computeAnchorX(targetEl));
      setActiveMetric(id);
    },
    [clearCloseTimer, computeAnchorX]
  );

  const handleMetricMouseEnter = (id: HudMetricId, e: React.MouseEvent<HTMLElement>) => {
    if (lastPointerTypeRef.current === 'touch') return;
    openMetricPopover(id, e.currentTarget);
  };

  const handleMetricMouseLeave = () => {
    if (lastPointerTypeRef.current === 'touch') return;
    scheduleClose();
  };

  const handleMetricClick = (
    id: HudMetricId,
    e: React.MouseEvent<HTMLElement>,
    desktopDirectAction?: () => void
  ) => {
    const isTouch =
      lastPointerTypeRef.current === 'touch' ||
      (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches);

    if (isTouch || !desktopDirectAction) {
      if (activeMetric === id) {
        setActiveMetric(null);
      } else {
        openMetricPopover(id, e.currentTarget);
      }
      return;
    }

    setActiveMetric(null);
    desktopDirectAction();
  };

  // Dismiss metric, audio, or mobile menu popover on outside tap/click or Escape
  useEffect(() => {
    if (!activeMetric && !audioMixerOpen && !mobileMenuOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setActiveMetric(null);
        setAudioMixerOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Node | null;
      if (
        popoverRef.current?.contains(target) ||
        metricsRowRef.current?.contains(target) ||
        audioPopoverRef.current?.contains(target) ||
        audioBtnRef.current?.contains(target) ||
        mobileMenuRef.current?.contains(target) ||
        mobileMenuBtnRef.current?.contains(target)
      ) {
        return;
      }
      setActiveMetric(null);
      setAudioMixerOpen(false);
      setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [activeMetric, audioMixerOpen, mobileMenuOpen]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  const mrxProgressPct = Math.min(100, Math.round(((player.coins % MRX_PER_RX) / MRX_PER_RX) * 100));
  const mintableNow = Math.floor(player.coins / MRX_PER_RX);
  const tierInfo = t.league.tiers[player.leagueTier];

  const getMetricContent = (id: HudMetricId): MetricHelpContent => {
    switch (id) {
      case 'mrx':
        return {
          eyebrow: sl ? 'DELOVNA VALUTA RXHQ' : 'RXHQ WORKING CURRENCY',
          title: sl ? 'mRX (Mini RXcoin)' : 'mRX (Mini RXcoin)',
          valueLabel: `${formatCompact(player.coins, 1)} mRX (+${formatRate(rxPerSec)})`,
          accentClass: 'text-[#4ADE80]',
          what: sl
            ? 'Osnovna valuta tvoje baze, ki jo roboti počasi rudarijo vsako sekundo.'
            : 'Your HQ working currency mined steadily by your robotics team every second.',
          howToEarn: sl
            ? 'Klikaj 3D robote, nadgrajuj pisarne, izpolnjuj B2B pogodbe in prodajaj izdelke.'
            : 'Click 3D robots, upgrade workstations, dispatch B2B contracts, and sell goods.',
          howToSpend: sl
            ? 'Nadgradnje robotov, surovine, skladišče ali menjava 1.000 mRX → 1 redki RX.'
            : 'Robot upgrades, raw materials, warehouse slots, or minting 1,000 mRX → 1 scarce RX.',
          progressPct: canMintRx ? 100 : mrxProgressPct,
          progressLabel: canMintRx
            ? sl
              ? `Pripravljeno za kovanje: +${mintableNow} RX!`
              : `Ready to mint: +${mintableNow} RX!`
            : sl
              ? `Do naslednjega 1 RX: ${Math.floor(player.coins % MRX_PER_RX)} / ${MRX_PER_RX} mRX`
              : `Toward next 1 RX: ${Math.floor(player.coins % MRX_PER_RX)} / ${MRX_PER_RX} mRX`,
          progressColor: 'from-emerald-400 to-[#F5B951]',
          ctaLabel: sl ? 'Odpri RX Menjalnico' : 'Open RX Exchange',
          onCta: onOpenExchange,
        };
      case 'rx':
        return {
          eyebrow: sl ? 'REDKI EKOSISTEMNI KOVANEC' : 'SCARCE ECOSYSTEM COIN',
          title: sl ? 'RX (RAXDEV Coin)' : 'RX (RAXDEV Coin)',
          valueLabel: `${formatCompact(player.rxCoins ?? 0, 0)} RX`,
          accentClass: 'text-[#F5B951]',
          what: sl
            ? 'Redka glavna valuta celotnega RAXDEV ekosistema s fiksnim tečajem 1.000 mRX = 1 RX.'
            : 'The scarce flagship coin across the RAXDEV ecosystem at a fixed 1,000 mRX = 1 RX rate.',
          howToEarn: sl
            ? 'Pretvori nakopane mRX v Menjalnici, zaključi večje B2B pogodbe ali opravi misije.'
            : 'Convert mined mRX in the Exchange, ship high-tier B2B contracts, or finish quests.',
          howToSpend: sl
            ? 'Gradnja zunanjih parcel, 3D kril, težkih vozil flote, R&D ter teme v Pocket OS.'
            : 'Exterior city plots, 3D wings, heavy fleet trucks, R&D tech, and Pocket OS themes.',
          progressPct: canMintRx ? 100 : mrxProgressPct,
          progressLabel: canMintRx
            ? sl
              ? `Lahko takoj skuješ ${mintableNow} RX`
              : `You can mint ${mintableNow} RX now`
            : sl
              ? `Zberi še ${Math.ceil(MRX_PER_RX - (player.coins % MRX_PER_RX))} mRX za 1 RX`
              : `Collect ${Math.ceil(MRX_PER_RX - (player.coins % MRX_PER_RX))} more mRX for 1 RX`,
          progressColor: 'from-[#E6BE73] to-emerald-400',
          ctaLabel: sl ? 'Odpri RX Menjalnico' : 'Open RX Exchange',
          onCta: onOpenExchange,
        };
      case 'power':
        return {
          eyebrow: sl ? 'ELEKTRO OMREŽJE (OPEX)' : 'HQ POWER GRID (OPEX)',
          title: sl ? 'Moč omrežja (MW)' : 'Power Grid (MW)',
          valueLabel: powerGrid
            ? `${powerGrid.loadMw} / ${powerGrid.supplyMw} MW (${powerGrid.efficiencyPct}%)`
            : '100%',
          accentClass: gridStatusColor,
          what: sl
            ? 'Vsaka delovna postaja, 3D krilo in parcela porablja megavate (MW) elektrike.'
            : 'Every workstation, 3D wing, and city plot draws megawatts (MW) of power.',
          howToEarn: sl
            ? 'Zgradi Zahodno Solarno Polje (Parcele) ali razišči Pametno Omrežje v R&D drevesu.'
            : 'Build the West Solar Park (City Plots) or research Smart Grid in the R&D Tree.',
          howToSpend: sl
            ? 'Če poraba preseže proizvodnjo MW, se hitrost rudarjenja in izdelave zmanjša!'
            : 'If power draw exceeds MW supply, mining and factory crafting speed slows down!',
          progressPct: powerGrid
            ? Math.min(100, Math.round((powerGrid.loadMw / Math.max(1, powerGrid.supplyMw)) * 100))
            : 40,
          progressLabel: powerGrid
            ? powerGrid.status === 'optimal'
              ? sl
                ? `Stabilno (+${powerGrid.netMw} MW rezerve)`
                : `Optimal (+${powerGrid.netMw} MW spare)`
              : sl
                ? 'Omrežje je preobremenjeno — dodaj Solarno polje!'
                : 'Grid strained — build West Solar Park!'
            : '',
          progressColor:
            powerGrid?.status === 'overload'
              ? 'from-rose-500 to-amber-400'
              : powerGrid?.status === 'strained'
                ? 'from-amber-400 to-rose-400'
                : 'from-emerald-400 to-sky-400',
          ctaLabel: sl ? 'Odpri Parcele & Solarno Polje' : 'Open City Plots & Solar',
          onCta: onOpenExpansion,
        };
      case 'crews':
        return {
          eyebrow: sl ? '3D GRADBIŠČA' : '3D CONSTRUCTION QUEUE',
          title: sl ? 'Gradbene Ekipe' : 'Builder Crews',
          valueLabel: `${activeBuildCount} / ${maxBuildCrews} ${sl ? 'aktivnih' : 'active'}`,
          accentClass: 'text-amber-300',
          what: sl
            ? 'Določajo, koliko 3D objektov, parcel ali kril lahko gradiš hkrati.'
            : 'Determines how many 3D buildings, plots, or wings can be constructed in parallel.',
          howToEarn: sl
            ? 'Začneš z 1 ekipo. Dodatne ekipe odkleneš v R&D drevesu (Modularni žerjavi).'
            : 'You start with 1 crew. Unlock extra crews in the R&D Tree (Modular Cranes).',
          howToSpend: sl
            ? 'Gradnje tečejo realnočasovno tudi offline. Pospešiš jih lahko z ⚡ Energijo ali 💎.'
            : 'Builds progress offline in real time. Speed them up by -15m with ⚡ Energy or 💎.',
          progressPct: Math.round((activeBuildCount / Math.max(1, maxBuildCrews)) * 100),
          progressLabel:
            activeBuildCount > 0
              ? sl
                ? `Naslednje dokončanje čez ${formatLongDuration(nextBuildRemainingSec)}`
                : `Next build completes in ${formatLongDuration(nextBuildRemainingSec)}`
              : sl
                ? 'Ekipa je prosta in pripravljena za novo 3D gradnjo!'
                : 'Builder crew is idle and ready for a new 3D build!',
          progressColor: 'from-amber-400 to-emerald-400',
          ctaLabel: sl ? 'Odpri Širitev & Gradbišča' : 'Open Expansion & Builds',
          onCta: onOpenExpansion,
        };
      case 'energy':
        return {
          eyebrow: sl ? 'EKOSISTEMSKO GORIVO' : 'ECOSYSTEM BOOST FUEL',
          title: sl ? '⚡ RAX Energija' : '⚡ RAX Energy',
          valueLabel: `${Math.floor(energy)} / ${maxEnergy} ⚡`,
          accentClass: 'text-sky-300',
          what: sl
            ? 'Hitra energija za aktivacijo 1,5× Turbo pogona in pospeševanje 3D gradenj.'
            : 'Boost fuel for activating 1.5× Turbo Overdrive and speeding up 3D builds.',
          howToEarn: sl
            ? 'Samodejno se polni (+1⚡/2 min) ali takoj +35 ⚡ ob obisku aplikacij v Pocket OS.'
            : 'Regenerates passively (+1⚡/2 min) or grants +35 ⚡ via RAXDEV apps in Pocket OS.',
          howToSpend: sl
            ? '30 ⚡ za 1,5× Turbo celotne baze ali 25 ⚡ za -15 min na aktivni 3D gradnji.'
            : '30 ⚡ for HQ-wide 1.5× Turbo or 25 ⚡ to cut -15 min off an active 3D build.',
          progressPct: Math.min(100, Math.round((energy / Math.max(1, maxEnergy)) * 100)),
          progressLabel: sl
            ? `Napolnjenost baterije: ${Math.round((energy / Math.max(1, maxEnergy)) * 100)} %`
            : `Battery charge: ${Math.round((energy / Math.max(1, maxEnergy)) * 100)}%`,
          progressColor: 'from-sky-400 to-emerald-400',
          ctaLabel: sl ? 'Odpri Pocket OS (+35 ⚡)' : 'Open Pocket OS (+35 ⚡)',
          onCta: onOpenPocketOs,
        };
      case 'gems':
        return {
          eyebrow: sl ? 'PREMIJSKI KRISTALI' : 'PREMIUM CRYSTALS',
          title: sl ? '💎 RAX Diamanti' : '💎 RAX Diamonds',
          valueLabel: `${formatCompact(player.gems, 0)} 💎`,
          accentClass: 'text-amber-300',
          what: sl
            ? 'Redki diamanti za kozmetiko, teme pisarne, skine za RXDEV1 in hitre pospeške.'
            : 'Premium crystals for HQ themes, RXDEV1 robot skins, save slots, and build speedups.',
          howToEarn: sl
            ? 'Dnevne misije, 7-dnevni niz, zlati dostavni droni, napredovanje nivoja in B2B.'
            : 'Daily quests, 7-day streak, golden delivery drones, level-ups, and B2B orders.',
          howToSpend: sl
            ? 'Trgovina RAXDEV (teme, skini, dodatni sloti) ali -15 min pospešek 3D gradnje.'
            : 'RAXDEV Shop (themes, skins, save slots) or -15m speedup on 3D construction.',
          ctaLabel: sl ? 'Odpri RAXDEV Trgovino' : 'Open RAXDEV Shop',
          onCta: onOpenShop,
        };
      case 'rxp':
        return {
          eyebrow: sl ? 'TEKMOVALNA LIGA' : 'SEASONAL LEAGUE',
          title: sl ? 'RXP (Točke Lige)' : 'RXP (League Points)',
          valueLabel: `${formatCompact(player.leaguePoints, 0)} RXP · ${tierInfo.name}`,
          accentClass: 'text-violet-300',
          what: sl
            ? 'Sezonske točke ugleda, ki te uvrščajo v mesečno lestvico RXHQ poveljnikov.'
            : 'Seasonal reputation points ranking you on the monthly RXHQ commander leaderboard.',
          howToEarn: sl
            ? 'Roboti sproti zbirajo RXP, velike skoke pa prinesejo B2B dostave in odobritve.'
            : 'Earned passively by robots plus big bursts from B2B deliveries and approvals.',
          howToSpend: sl
            ? 'Odklepa višje lige (Srebrna, Zlata, Diamantna) in mesečne sezonske nagrade.'
            : 'Unlocks higher leagues (Silver, Gold, Diamond) and monthly season milestone rewards.',
          ctaLabel: sl ? 'Odpri Lestvico Lige' : 'Open League Standings',
          onCta: onOpenLeague,
        };
    }
  };

  const activeContent = activeMetric ? getMetricContent(activeMetric) : null;

  const mobilePopoverTop =
    typeof window !== 'undefined' && window.innerWidth < 640 ? '84px' : '54px';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-30 border-b transition-colors pt-[env(safe-area-inset-top)] ${headerThemeClass}`}
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-0.5 sm:gap-3 px-2.5 sm:px-4 sm:h-[54px] py-1 sm:py-0">
          {/* Zone 1: Back to RAXDEV + RXHQ brand wordmark */}
          <div className="order-1 flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
            <a
              href="https://raxdev-apps.github.io/"
              className="inline-flex items-center gap-1 min-h-[40px] min-w-[34px] justify-center sm:justify-start px-1 text-xs font-medium text-neutral-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
              title="RAXDEV Portal"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.backToPortal}</span>
            </a>
            <span className="text-white/20 text-xs select-none" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              onClick={onOpenWelcome}
              className="flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[40px] px-1.5 rounded-lg hover:bg-white/6 transition-colors cursor-pointer"
              title={
                sl
                  ? 'Dobrodošli v RXHQ 2.1 · Predstavitvena stran'
                  : 'Welcome to RXHQ 2.1 · Overview'
              }
            >
              <RxHqVoxelLogo height={19} />
              <span className="hidden 2xl:inline text-[11px] font-medium text-neutral-400">
                {isLiveMode ? t.modeLive : t.modeSim}
              </span>
            </button>
          </div>

          {/* Zone 2: Full-width Row 2 on Phones, Centered Row 1 on Desktop (zero squishing!) */}
          <div
            ref={metricsRowRef}
            className="order-3 sm:order-2 basis-full sm:basis-auto flex items-center justify-start sm:justify-center sm:flex-1 min-w-0 gap-1 sm:gap-1.5 font-mono tabular-nums text-[12px] sm:text-[13px] overflow-x-auto no-scrollbar pt-1 pb-0.5 sm:py-0 border-t border-[#D6A85A]/15 sm:border-t-0 px-0.5 sm:px-1"
          >
            {/* Working currency: mRX */}
            <button
              type="button"
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType;
              }}
            data-rxcur="mrx"
              onMouseEnter={(e) => handleMetricMouseEnter('mrx', e)}
            onMouseLeave={handleMetricMouseLeave}
            onClick={(e) => handleMetricClick('mrx', e, onOpenExchange)}
            className={`min-h-[38px] px-2 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              activeMetric === 'mrx'
                ? 'bg-emerald-500/14 border-emerald-400/45'
                : 'border-transparent hover:bg-white/[0.06]'
            }`}
          >
            <span className="font-bold text-[#4ADE80] leading-none">
              {formatCompact(player.coins, 1)}
            </span>
            <span className="text-[11px] font-semibold text-emerald-300/80 leading-none">mRX</span>
            <span className="hidden 2xl:inline text-[11px] text-emerald-500/85 ml-0.5 leading-none">
              +{formatRate(rxPerSec)}
            </span>
          </button>

          {/* Scarce Ecosystem Coin: RX */}
          <button
            type="button"
            onPointerDown={(e) => {
              lastPointerTypeRef.current = e.pointerType;
            }}
            data-rxcur="rx"
              onMouseEnter={(e) => handleMetricMouseEnter('rx', e)}
            onMouseLeave={handleMetricMouseLeave}
            onClick={(e) => handleMetricClick('rx', e, onOpenExchange)}
            className={`min-h-[38px] flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 rounded-lg border transition-colors cursor-pointer ${
              activeMetric === 'rx'
                ? 'border-[#F5B951]/85 bg-[#F5B951]/22 text-[#FAF6EF]'
                : canMintRx
                  ? 'border-[#F5B951]/65 bg-[#F5B951]/14 text-[#F6D998] hover:bg-[#F5B951]/22'
                  : 'border-[#D6A85A]/28 bg-white/[0.04] text-[#E6BE73] hover:bg-white/[0.08]'
            }`}
          >
            <span className="font-bold text-[#F5B951] leading-none">
              {formatCompact(player.rxCoins ?? 0, 0)}
            </span>
            <span className="text-[11px] font-semibold leading-none">RX</span>
            <ArrowRightLeft className="w-3 h-3 text-[#E6BE73] shrink-0" />
          </button>

          {/* Power Grid MW Efficiency (OpEx) */}
          {powerGrid && (
            <button
              type="button"
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType;
              }}
              data-rxcur="power"
              onMouseEnter={(e) => handleMetricMouseEnter('power', e)}
              onMouseLeave={handleMetricMouseLeave}
              onClick={(e) => handleMetricClick('power', e, onOpenExpansion)}
              className={`min-h-[38px] px-2 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                activeMetric === 'power'
                  ? 'bg-white/[0.08] border-[#D6A85A]/45'
                  : 'border-transparent hover:bg-white/[0.06]'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 shrink-0 ${gridStatusColor}`} />
              <span className={`font-semibold ${gridStatusColor}`}>
                {powerGrid.loadMw}/{powerGrid.supplyMw}
                <span className="text-[10px] opacity-80">MW</span>
              </span>
              {powerGrid.efficiencyPct < 100 && (
                <span className="text-[10px] text-rose-300">({powerGrid.efficiencyPct}%)</span>
              )}
            </button>
          )}

          {/* Builder Crews / Construction Indicator */}
          <button
            type="button"
            onPointerDown={(e) => {
              lastPointerTypeRef.current = e.pointerType;
            }}
            data-rxcur="crews"
              onMouseEnter={(e) => handleMetricMouseEnter('crews', e)}
            onMouseLeave={handleMetricMouseLeave}
            onClick={(e) => handleMetricClick('crews', e, onOpenExpansion)}
            className={`${
              activeBuildCount > 0 ? 'flex' : 'hidden lg:flex'
            } min-h-[38px] px-2 rounded-lg items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              activeMetric === 'crews'
                ? 'bg-amber-500/14 border-amber-400/45 text-amber-200'
                : activeBuildCount > 0
                  ? 'border-amber-400/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/16'
                  : 'border-transparent text-stone-300 hover:bg-white/[0.06]'
            }`}
          >
            <Hammer className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span className="font-semibold">
              {activeBuildCount}/{maxBuildCrews}
            </span>
            {activeBuildCount > 0 && (
              <span className="text-[11px] text-stone-200">
                {formatLongDuration(nextBuildRemainingSec)}
              </span>
            )}
          </button>

          {/* Ecosystem Energy */}
          <button
            type="button"
            onPointerDown={(e) => {
              lastPointerTypeRef.current = e.pointerType;
            }}
            data-rxcur="energy"
              onMouseEnter={(e) => handleMetricMouseEnter('energy', e)}
            onMouseLeave={handleMetricMouseLeave}
            onClick={(e) => handleMetricClick('energy', e, onOpenPocketOs)}
            className={`min-h-[38px] px-2 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              activeMetric === 'energy'
                ? 'bg-sky-500/14 border-sky-400/45'
                : 'border-transparent hover:bg-white/[0.06]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="font-semibold text-sky-300">
              {Math.floor(energy)}/{maxEnergy}
            </span>
          </button>

          {/* RAX Diamonds */}
          <button
            type="button"
            onPointerDown={(e) => {
              lastPointerTypeRef.current = e.pointerType;
            }}
            data-rxcur="gems"
              onMouseEnter={(e) => handleMetricMouseEnter('gems', e)}
            onMouseLeave={handleMetricMouseLeave}
            onClick={(e) => handleMetricClick('gems', e, onOpenShop)}
            className={`min-h-[38px] px-2 rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              activeMetric === 'gems'
                ? 'bg-amber-500/14 border-amber-400/45'
                : 'border-transparent hover:bg-white/[0.06]'
            }`}
          >
            <Gem className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="font-semibold text-amber-200">{formatCompact(player.gems, 0)}</span>
          </button>

          {/* RXP League Points */}
          <button
            type="button"
            onPointerDown={(e) => {
              lastPointerTypeRef.current = e.pointerType;
            }}
            data-rxcur="rxp"
              onMouseEnter={(e) => handleMetricMouseEnter('rxp', e)}
            onMouseLeave={handleMetricMouseLeave}
            onClick={(e) => handleMetricClick('rxp', e, onOpenLeague)}
            className={`hidden xl:flex min-h-[38px] px-2 rounded-lg items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              activeMetric === 'rxp'
                ? 'bg-violet-500/14 border-violet-400/45'
                : 'border-transparent hover:bg-white/[0.06]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-violet-300 shrink-0" />
            <span className="font-semibold text-violet-200">
              {formatCompact(player.leaguePoints, 0)}
            </span>
            <span className="text-[10px] text-stone-400">{t.lp}</span>
          </button>
        </div>

        {/* Zone 3: Quick Actions (Clean on Mobile with overflow drawer, full row on Desktop) */}
        <div className="order-2 sm:order-3 flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPocketOs}
            className="hidden sm:inline-flex min-h-[38px] px-2 xl:px-2.5 rounded-lg border border-emerald-400/45 bg-emerald-500/16 hover:bg-emerald-500/26 text-xs font-bold text-emerald-200 items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title="RAXDEV Pocket OS & RXDEV1"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
            <span className="hidden xl:inline">Pocket OS</span>
          </button>

          <button
            type="button"
            onClick={onOpenRobotStudio}
            className="min-h-[40px] sm:min-h-[38px] px-2.5 sm:px-2 xl:px-2.5 rounded-lg border border-[#D6A85A]/38 bg-[#1E1913] hover:bg-[#2A231A] text-xs font-semibold text-[#F6D998] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title={t.studio3d.openButton}
          >
            <Box className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="hidden lg:inline">{t.studio3d.openButton}</span>
          </button>

          {SHOW_DEV_TOOLS && (
          <button
            type="button"
            onClick={onOpenStage2}
            className="hidden sm:inline-flex min-h-[38px] px-2 xl:px-2.5 rounded-lg border border-[#D6A85A]/24 bg-[#18140F] hover:bg-[#231D16] text-xs font-medium text-stone-200 items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title={t.stage2.openButton}
          >
            <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="hidden 2xl:inline">SQL &amp; Izvoz</span>
          </button>
          )}

          <button
            type="button"
            onClick={onToggleLang}
            className="hidden sm:inline-flex min-h-[38px] min-w-[34px] px-1.5 items-center justify-center rounded-lg text-xs font-mono font-semibold text-neutral-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap"
            aria-label="Switch language"
          >
            {lang.toUpperCase()}
          </button>

          <button
            ref={audioBtnRef}
            type="button"
            onClick={() => {
              setActiveMetric(null);
              setMobileMenuOpen(false);
              soundEngine.playTap();
              setAudioMixerOpen((prev) => !prev);
            }}
            className={`inline-flex min-h-[40px] sm:min-h-[38px] min-w-[40px] sm:min-w-[36px] px-1.5 items-center justify-center gap-1 rounded-lg border transition-colors cursor-pointer ${
              audioMixerOpen
                ? 'border-[#D6A85A]/55 bg-[#2A2218] text-[#F6D998]'
                : 'border-[#D6A85A]/20 sm:border-transparent bg-white/[0.04] sm:bg-transparent text-neutral-300 hover:text-white hover:bg-white/8'
            }`}
            aria-label={sl ? 'Glasba in zvočni studio' : 'Music & Sound Studio'}
            title={sl ? 'Glasba in zvočni studio' : 'Music & Sound Studio'}
          >
            <Music
              className={`w-4 h-4 ${(musicEnabled || localMusicOn) && !(muted || localMuted) ? 'text-emerald-400' : 'text-neutral-500'}`}
            />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="hidden sm:inline-flex min-h-[38px] min-w-[36px] items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
            aria-label={muted ? t.unmute : t.mute}
            title={muted ? t.unmute : t.mute}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-neutral-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>

          {/* Universal Circular Emerald-White 3D Voxel RX Portal Push-Button */}
          <RxPortalHubButton
            active={googlePortalOpen}
            signedIn={Boolean(authUser)}
            sizeClass="w-9 h-9 sm:w-[38px] sm:h-[38px]"
            onClick={() => {
              setActiveMetric(null);
              setAudioMixerOpen(false);
              setMobileMenuOpen(false);
              onOpenGooglePortal();
            }}
            title={
              authUser
                ? `${badgeIcon ? `${badgeIcon} ` : ''}${authUser.username} · ${sl ? 'RAXDEV Ekosistem · Google Račun, RX Portal & Pocket OS' : 'RAXDEV Ecosystem · Google Account, RX Portal & Pocket OS'}`
                : sl
                  ? 'RAXDEV Ekosistem · Google prijava, 1-klik RX Portal & Pocket OS'
                  : 'RAXDEV Ecosystem · Google Sign-In, 1-Click RX Portal & Pocket OS'
            }
            ariaLabel={sl ? 'Odpri RAXDEV RX Portal in Google okno' : 'Open RAXDEV RX Portal & Google Hub'}
          />

          {/* Mobile Quick Menu Trigger (< sm) */}
          <button
            ref={mobileMenuBtnRef}
            type="button"
            onClick={() => {
              setActiveMetric(null);
              setAudioMixerOpen(false);
              soundEngine.playTap();
              setMobileMenuOpen((prev) => !prev);
            }}
            className={`sm:hidden inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              mobileMenuOpen
                ? 'border-[#D6A85A]/60 bg-[#2A2218] text-[#F6D998]'
                : 'border-[#D6A85A]/25 bg-[#1B1712] text-stone-200'
            }`}
            aria-label={sl ? 'Meni RXHQ' : 'RXHQ Menu'}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
        </div>
      </header>

      {/* Mobile Quick Actions Drawer (Portaled Fixed — Clean Touch Targets >= 44px) */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={mobileMenuRef}
            role="dialog"
            aria-label={sl ? 'Hitri meni' : 'Quick menu'}
            style={{ position: 'fixed', top: '52px', right: '10px' }}
            className="sm:hidden z-[65] pt-1.5 w-[calc(100vw-20px)] max-w-[300px] pointer-events-auto"
          >
            <div className="rxhq-modal-frame rounded-2xl overflow-hidden animate-panel-in">
              <RxFrameCorners sizeClass="w-2 h-2" />
              <div className="rxhq-brass-hairline h-[1.5px] w-full" aria-hidden="true" />
              <div className="p-3 space-y-2">
                <div className="flex items-center justify-between px-1 pb-1 border-b border-white/8">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6BE73]">
                    {sl ? 'HITRI MENI RXHQ' : 'RXHQ QUICK MENU'}
                  </span>
                  <span className="font-mono text-[10px] text-stone-400">
                    {isLiveMode ? t.modeLive : t.modeSim}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPocketOs();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-emerald-400/40 bg-emerald-500/14 text-xs font-bold text-emerald-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#4ADE80]" />
                    <span>RAXDEV Pocket OS (+35 ⚡)</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {SHOW_DEV_TOOLS && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenStage2();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D6A85A]/26 bg-[#1B1712] text-xs font-semibold text-stone-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <span>{t.stage2.openButton}</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-stone-400" />
                </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleLang();
                    }}
                    className="min-h-[44px] px-3 rounded-xl border border-[#D6A85A]/24 bg-black/35 text-xs font-mono font-bold text-[#F6D998] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{sl ? 'Jezik: SL' : 'Lang: EN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="min-h-[44px] px-3 rounded-xl border border-[#D6A85A]/24 bg-black/35 text-xs font-semibold text-stone-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-stone-500" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-emerald-400" />
                    )}
                    <span>{muted ? (sl ? 'Utišano' : 'Muted') : sl ? 'Zvok ON' : 'Sound ON'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenGooglePortal();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D6A85A]/45 bg-[#1B1712] text-xs font-bold text-[#FAF6EF] flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <RxPortalEmblem className="w-6 h-6 shrink-0" />
                    <span className="truncate">
                      {authUser
                        ? `${badgeIcon ? `${badgeIcon} ` : ''}${authUser.username} · RX Portal`
                        : sl
                          ? 'RX Portal, Google & Pocket OS'
                          : 'RX Portal, Google & Pocket OS'}
                    </span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#E6BE73] shrink-0" />
                </button>

                {authUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-white/10 bg-black/30 text-xs font-medium text-stone-300 flex items-center justify-between cursor-pointer"
                  >
                    <span>{sl ? 'Odjava iz Google računa' : 'Sign out of Google'}</span>
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignIn();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl rxhq-btn-emerald text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t.signIn}</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Interactive Warm Obsidian & Brass Explanatory Popover (Portaled Fixed — Zero Map Shift) */}
      {activeMetric &&
        activeContent &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={handleMetricMouseLeave}
            role="tooltip"
            style={{
              position: 'fixed',
              top: mobilePopoverTop,
              ...(popoverLeft !== null && typeof window !== 'undefined' && window.innerWidth >= 640
                ? { left: `${popoverLeft}px`, right: 'auto' }
                : { left: '10px', right: '10px' }),
            }}
            className="z-[60] pt-1.5 sm:w-[340px] pointer-events-auto transition-[left] duration-150 ease-out"
          >
            <div className="rxhq-modal-frame rounded-2xl overflow-hidden animate-panel-in">
              <RxFrameCorners sizeClass="w-2 h-2" />
              <div className="rxhq-brass-hairline h-[1.5px] w-full" aria-hidden="true" />

              <div className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#E6BE73] flex items-center gap-1">
                      <Info className="w-3 h-3 shrink-0" />
                      <span className="truncate">{activeContent.eyebrow}</span>
                    </div>
                    <h4 className="font-display text-sm font-bold text-[#FAF6EF] mt-0.5">
                      {activeContent.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveMetric(null)}
                    className="min-h-[32px] min-w-[32px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label={sl ? 'Zapri razlago' : 'Close tooltip'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-xl bg-black/45 border border-[#D6A85A]/22 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-stone-400">
                    {sl ? 'Trenutno stanje' : 'Current status'}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-xs font-bold ${activeContent.accentClass}`}
                  >
                    {activeContent.valueLabel}
                  </span>
                </div>

                {activeContent.progressPct !== undefined && activeContent.progressLabel && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${activeContent.progressColor ?? 'from-emerald-400 to-[#F5B951]'}`}
                        style={{ width: `${Math.max(4, activeContent.progressPct)}%` }}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-stone-300">
                      {activeContent.progressLabel}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 text-[11px] leading-relaxed text-stone-300">
                  <p>{activeContent.what}</p>
                  <p>
                    <strong className="text-emerald-300 font-semibold">
                      {sl ? 'Kako pridobiš: ' : 'How to earn: '}
                    </strong>
                    {activeContent.howToEarn}
                  </p>
                  <p>
                    <strong className="text-[#F6D998] font-semibold">
                      {sl ? 'Poraba: ' : 'Used for: '}
                    </strong>
                    {activeContent.howToSpend}
                  </p>
                </div>

                {activeContent.ctaLabel && activeContent.onCta && (
                  <button
                    type="button"
                    onClick={() => {
                      const fn = activeContent.onCta;
                      setActiveMetric(null);
                      fn?.();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl rxhq-btn-emerald text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{activeContent.ctaLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Obsidian & Brass Audio Studio Mixer Popover (3 Feel-Good Music Moods + Volume + Dopamine SFX) */}
      {audioMixerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={audioPopoverRef}
            role="dialog"
            aria-label={sl ? 'Zvočni studio RXHQ' : 'RXHQ Sound Studio'}
            style={{
              position: 'fixed',
              top: mobilePopoverTop,
              right: '10px',
            }}
            className="z-[60] pt-1.5 w-[calc(100vw-24px)] max-w-[348px] pointer-events-auto"
          >
            <div className="rxhq-modal-frame rounded-2xl overflow-hidden animate-panel-in">
              <RxFrameCorners sizeClass="w-2 h-2" />
              <div className="rxhq-brass-hairline h-[1.5px] w-full" aria-hidden="true" />

              <div className="p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#E6BE73] flex items-center gap-1.5">
                      <Headphones className="w-3 h-3 shrink-0" />
                      <span>{sl ? 'RXHQ ZVOČNI STUDIO' : 'RXHQ SOUND STUDIO'}</span>
                    </div>
                    <h4 className="font-display text-sm font-bold text-[#FAF6EF] mt-0.5">
                      {sl ? 'Glasba & Dopaminski Zvoki' : 'Music & Feel-Good Audio'}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioMixerOpen(false)}
                    className="min-h-[32px] min-w-[32px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label={sl ? 'Zapri zvočni studio' : 'Close sound studio'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Quick Master Music & Ambient Switches */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMusic();
                      setLocalMusicOn(soundEngine.isMusicEnabled());
                      setLocalMuted(soundEngine.isMuted());
                    }}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                      localMusicOn && !localMuted
                        ? 'border-emerald-400/50 bg-emerald-500/14 text-emerald-200'
                        : 'border-[#D6A85A]/22 bg-black/35 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <span>{sl ? 'Glasba' : 'Music'}</span>
                    <span className="font-mono text-[10px] uppercase">
                      {localMusicOn && !localMuted ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.setAmbientEnabled(!ambientOn);
                      soundEngine.playTap();
                    }}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                      ambientOn && !localMuted
                        ? 'border-[#D6A85A]/50 bg-[#D6A85A]/14 text-[#F6D998]'
                        : 'border-[#D6A85A]/22 bg-black/35 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <span>{sl ? 'ASMR pisarna' : 'HQ Ambience'}</span>
                    <span className="font-mono text-[10px] uppercase">
                      {ambientOn && !localMuted ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>

                {/* 3 Curated Feel-Good Music Channels */}
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">
                    {sl ? 'Izberi zvočno vzdušje (3 slogi)' : 'Choose Music Mood (3 Channels)'}
                  </div>
                  {MUSIC_MOODS.map((m) => {
                    const isActive = audioMood === m.id && localMusicOn && !localMuted;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundEngine.setMood(m.id);
                          setAudioMood(m.id);
                          setLocalMusicOn(true);
                          setLocalMuted(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isActive
                            ? 'border-emerald-400/55 bg-emerald-500/14 shadow-[0_0_20px_rgba(34,197,94,0.12)]'
                            : 'border-[#D6A85A]/20 bg-black/35 hover:border-[#D6A85A]/45 hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              isActive ? 'text-emerald-200' : 'text-[#FAF6EF]'
                            }`}
                          >
                            {sl ? m.nameSl : m.nameEn}
                          </span>
                          <span className="font-mono text-[10px] text-[#E6BE73]">
                            {sl ? m.tagSl : m.tagEn}
                          </span>
                        </div>
                        <p className="text-[11px] leading-snug text-stone-400 mt-0.5">
                          {sl ? m.descSl : m.descEn}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Volume Sliders */}
                <div className="space-y-2 rounded-xl bg-black/40 border border-[#D6A85A]/18 p-2.5">
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-300">
                        {sl ? 'Glasnost glasbe' : 'Music Volume'}
                      </span>
                      <span className="font-mono tabular-nums text-[#E6BE73]">
                        {Math.round(musicVol * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(musicVol * 100)}
                      onChange={(e) => soundEngine.setMusicVolume(Number(e.target.value) / 100)}
                      className="w-full accent-emerald-400 cursor-pointer h-1.5"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-300">
                        {sl ? 'Glasnost učinkov (SFX)' : 'Effects Volume (SFX)'}
                      </span>
                      <span className="font-mono tabular-nums text-[#4ADE80]">
                        {Math.round(sfxVol * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(sfxVol * 100)}
                      onChange={(e) => soundEngine.setSfxVolume(Number(e.target.value) / 100)}
                      className="w-full accent-[#F5B951] cursor-pointer h-1.5"
                    />
                  </label>
                </div>

                {/* Live Dopamine Chime Preview */}
                <button
                  type="button"
                  onClick={() => {
                    if (soundEngine.isMuted()) {
                      soundEngine.setMuted(false);
                    }
                    soundEngine.playFeelGoodPreview();
                  }}
                  className="w-full min-h-[38px] px-3 rounded-xl rxhq-btn-secondary text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F5B951]" />
                  <span>{sl ? 'Preizkusi dopaminski zvonček' : 'Test Feel-Good Reward Chime'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
