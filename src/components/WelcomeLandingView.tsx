import { rxInk } from '../theme/uiTheme';
import React, { useCallback, useState } from 'react';
import {
  ArrowRight,
  Box,
  Building2,
  Compass,
  ExternalLink,
  Factory,
  Globe,
  Layers,
  Music,
  Play,
  Sparkles,
  Target,
  VolumeX,
} from 'lucide-react';
import artWelcomeHeroBgImg from '../assets/images/rxhq_art_welcome_hero_bg_1797806720824.webp';
import bannerProductionImg from '../assets/images/rxhq_banner_production_1797804927848.webp';
import wingSkyDeckImg from '../assets/images/rxhq_wing_skydeck_1797804932870.webp';
import artShopVaultImg from '../assets/images/rxhq_art_shop_vault_1797806718651.webp';
import artPocketOsBannerImg from '../assets/images/rxhq_art_pocketos_banner_1797806891098.webp';
import { AGENT_ORDER, formatCompact, formatRate } from '../data/agents';
import type { TranslationPack } from '../i18n/translations';
import type { InnerCoreColorMode } from '../three/rxVoxelRobot';
import type { AgentId, AgentState, AuthUserProfile, Lang, PlayerState } from '../types/bothq';
import { MUSIC_MOODS, soundEngine, type MusicMoodId } from '../services/sound';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';
import { RxFrameCorners } from './RxProductArtwork';
import { RxPortalHubButton } from './GooglePortalModal';
import {
  WelcomeHero3DStage,
  type CapturedHqSnapshots,
  type WelcomeStageMode,
} from './WelcomeHero3DStage';

interface WelcomeLandingViewProps {
  lang: Lang;
  t: TranslationPack;
  player: PlayerState;
  agents: Record<AgentId, AgentState>;
  authUser?: AuthUserProfile | null;
  rxPerSec: number;
  miniRobotsCount: number;
  innerCoreMode: InnerCoreColorMode;
  skipOnNextVisit: boolean;
  onToggleSkipOnNextVisit: (skip: boolean) => void;
  onToggleLang: () => void;
  onOpenGooglePortal?: () => void;
  googlePortalOpen?: boolean;
  onEnterHq: (focusAgentId?: AgentId) => void;
}

const AGENT_ACCENT_HEX: Record<AgentId, string> = {
  scout: '#4ADE80',
  oracle: '#34D399',
  manager: '#FBBF24',
  closer: '#C4B5FD',
  sparky: '#38BDF8',
  creator: '#FB923C',
};

export const WelcomeLandingView: React.FC<WelcomeLandingViewProps> = ({
  lang,
  t,
  player,
  agents,
  authUser,
  rxPerSec,
  miniRobotsCount,
  innerCoreMode,
  skipOnNextVisit,
  onToggleSkipOnNextVisit,
  onToggleLang,
  onOpenGooglePortal,
  googlePortalOpen = false,
  onEnterHq,
}) => {
  const isSl = lang === 'sl';
  const unlockedCount = AGENT_ORDER.filter((id) => agents[id]?.unlocked).length;

  const [stageMode, setStageMode] = useState<WelcomeStageMode>('entrance');
  const [spotlightAgent, setSpotlightAgent] = useState<AgentId>('scout');
  const [waveTriggerNonce, setWaveTriggerNonce] = useState<number>(0);
  const [entranceReplayNonce, setEntranceReplayNonce] = useState<number>(0);
  const [musicMood, setMusicMood] = useState<MusicMoodId>(() => soundEngine.getMood());
  const [musicActive, setMusicActive] = useState<boolean>(
    () => soundEngine.isMusicEnabled() && !soundEngine.isMuted()
  );
  const [snapshots, setSnapshots] = useState<CapturedHqSnapshots>({
    officeUrl: '',
    campusUrl: '',
    robotsCloseUrl: '',
    agentPortraits: {},
  });

  React.useEffect(() => {
    const sync = () => {
      setMusicMood(soundEngine.getMood());
      setMusicActive(soundEngine.isMusicEnabled() && !soundEngine.isMuted());
    };
    return soundEngine.subscribe(sync);
  }, []);

  const cycleWelcomeMood = () => {
    if (!musicActive) {
      soundEngine.setMood(musicMood);
      return;
    }
    const idx = MUSIC_MOODS.findIndex((m) => m.id === musicMood);
    if (idx === MUSIC_MOODS.length - 1) {
      soundEngine.setMusicEnabled(false);
    } else {
      soundEngine.setMood(MUSIC_MOODS[idx + 1].id);
    }
  };
  const currentMoodMeta = MUSIC_MOODS.find((m) => m.id === musicMood) ?? MUSIC_MOODS[0];

  const handleSnapshotsCaptured = useCallback((snaps: CapturedHqSnapshots) => {
    setSnapshots(snaps);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const inspectRobotInHero = (id: AgentId) => {
    soundEngine.playTap();
    setSpotlightAgent(id);
    setStageMode('spotlight');
    scrollToSection('welcome-stage');
  };

  const inspectOfficeInHero = () => {
    soundEngine.playTap();
    setStageMode('office');
    scrollToSection('welcome-stage');
  };

  const inspectCampusInHero = () => {
    soundEngine.playTap();
    setStageMode('campus');
    scrollToSection('welcome-stage');
  };

  const inspectSquadInHero = () => {
    soundEngine.playTap();
    setStageMode('squad');
    setWaveTriggerNonce((n) => n + 1);
    scrollToSection('welcome-stage');
  };

  const osShowcaseCards = [
    {
      id: 'production',
      image: bannerProductionImg,
      eyebrow: isSl ? 'Proizvodnja & Trg' : 'Production & Market',
      title: isSl ? 'AI čipi, skladišče in B2B naročila' : 'AI Chips, Warehouse & B2B Orders',
      desc: isSl
        ? 'Izdeluj izdelke na štirih linijah, lovi ugodne tržne cene in pošiljaj pogodbe z visokim donosom.'
        : 'Craft goods across four lines, ride live market pricing, and dispatch high-payout B2B shipments.',
      icon: <Factory className="w-4 h-4 text-emerald-300" />,
    },
    {
      id: 'wings',
      image: wingSkyDeckImg,
      eyebrow: isSl ? '3D Krila & Faze' : '3D Wings & Phases',
      title: isSl ? 'R&D krilo, terminal in Sky-Deck' : 'R&D Wing, Cargo Terminal & Sky-Deck',
      desc: isSl
        ? 'Razširi stavbo v vse smeri z vidnimi 3D nadgradnjami, izstrelitvijo tovorne ladje in Prestige sistemom.'
        : 'Expand your 3D headquarters with visible wings, cargo shuttle launches, and permanent Prestige tiers.',
      icon: <Layers className="w-4 h-4 text-[#E6BE73]" />,
    },
    {
      id: 'shop',
      image: artShopVaultImg,
      eyebrow: isSl ? 'Misije & Trgovina' : 'Quests & Shop',
      title: isSl ? '7-dnevni niz, skini in sezonska liga' : '7-Day Streak, Skins & Season League',
      desc: isSl
        ? 'Opravljaj dnevne naloge, zbiraj RAX diamante, odkleni teme pisarne in napreduj po mesečni lestvici.'
        : 'Finish daily quests, collect RAX diamonds, unlock HQ themes, and climb the monthly league.',
      icon: <Target className="w-4 h-4 text-amber-300" />,
    },
    {
      id: 'portal',
      image: artPocketOsBannerImg,
      eyebrow: isSl ? 'Pocket OS & RX Portal' : 'Pocket OS & RX Portal',
      title: isSl ? 'Enotni Google račun in vodnik RXDEV1' : 'Unified Google Sync & RXDEV1 Guide',
      desc: isSl
        ? 'Poveži RX kovance, 💎 diamante in ⚡ energijo z glavnim RAXDEV portalom ter uživaj v pomoči vodnika.'
        : 'Sync RX coins, 💎 diamonds, and ⚡ energy across the RAXDEV portal with live in-game robot coaching.',
      icon: <Compass className="w-4 h-4 text-sky-300" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#110E0B] text-[#FAF6EF] selection:bg-amber-400/30 selection:text-amber-100"
      role="dialog"
      aria-modal="true"
      aria-label={isSl ? 'Dobrodošli v RXHQ' : 'Welcome to RXHQ'}
    >
      {/* Atmospheric Architectural Atrium Backdrop fading seamlessly into warm obsidian */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[560px] z-0 overflow-hidden" aria-hidden="true">
        <img
          src={artWelcomeHeroBgImg}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-22"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.52 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.82 + var(--rx-veil, 0))) 55%, rgb(var(--rx-base, 17 14 11)) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 48% at 50% 0%, rgba(214, 168, 90, 0.16), rgba(34, 197, 94, 0.06) 44%, transparent 72%)',
          }}
        />
      </div>

      {/* Top Bar — strict 3-zone contract matching Obsidian & Brushed Brass HUD */}
      <header className="sticky top-0 z-30 rxhq-hud-surface border-b border-[#D6A85A]/22 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1280px] h-14 sm:h-16 mx-auto px-3.5 sm:px-8 flex items-center justify-between gap-3 sm:gap-8">
          <button
            type="button"
            onClick={() => scrollToSection('welcome-overview')}
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-md"
            aria-label="RXHQ"
          >
            <RxHqVoxelLogo height={20} />
          </button>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-400"
            aria-label={isSl ? 'Glavna navigacija' : 'Main navigation'}
          >
            <button
              type="button"
              onClick={() => scrollToSection('welcome-overview')}
              className="hover:text-[#FAF6EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSl ? 'Pregled' : 'Overview'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('welcome-production')}
              className="hover:text-[#FAF6EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSl ? 'Resnični RXHQ' : 'Real RXHQ'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('welcome-robots')}
              className="hover:text-[#FAF6EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSl ? 'Naši robotki' : 'Our Robots'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('welcome-systems')}
              className="hover:text-[#FAF6EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSl ? 'Sistemi & Portal' : 'Systems & Portal'}
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onOpenGooglePortal && (
              <RxPortalHubButton
                active={googlePortalOpen}
                signedIn={Boolean(authUser)}
                sizeClass="w-10 h-10"
                onClick={onOpenGooglePortal}
                title={
                  authUser
                    ? `${authUser.username} · ${isSl ? 'RAXDEV Ekosistem · Google Račun, RX Portal & Pocket OS' : 'RAXDEV Ecosystem · Google Account, RX Portal & Pocket OS'}`
                    : isSl
                      ? 'RAXDEV Ekosistem · Google prijava, 1-klik RX Portal & Pocket OS'
                      : 'RAXDEV Ecosystem · Google Sign-In, 1-Click RX Portal & Pocket OS'
                }
                ariaLabel={isSl ? 'Odpri RAXDEV RX Portal in Google okno' : 'Open RAXDEV RX Portal & Google Hub'}
              />
            )}
            <button
              type="button"
              onClick={cycleWelcomeMood}
              className={`min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                musicActive
                  ? 'border-[#D6A85A]/40 bg-[#1B1611] text-[#F6D998] hover:border-emerald-400/50'
                  : 'border-white/12 bg-black/40 text-stone-400 hover:text-stone-200'
              }`}
              title={
                isSl
                  ? 'Klikni za preklop glasbenega sloga (Studio Lo-Fi / Solar Zen / Tycoon Groove)'
                  : 'Click to cycle music mood (Studio Lo-Fi / Solar Zen / Tycoon Groove)'
              }
            >
              {musicActive ? (
                <Music className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-stone-500 shrink-0" />
              )}
              <span className="hidden lg:inline">
                {musicActive
                  ? isSl
                    ? currentMoodMeta.nameSl
                    : currentMoodMeta.nameEn
                  : isSl
                    ? 'Glasba OFF'
                    : 'Music OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onEnterHq()}
              className="min-h-[42px] px-3.5 sm:px-4 py-2 rounded-xl rxhq-btn-emerald text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
            >
              <span>{isSl ? 'Vstopi v RXHQ' : 'Enter RXHQ'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
        <div className="rxhq-brass-hairline h-[1.5px] w-full" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-8 pb-[max(24px,env(safe-area-inset-bottom))]">
        {/* Hero Proposition + Architectural Double-Rimmed Interactive Live 3D Stage */}
        <section id="welcome-overview" className="pt-10 pb-14 lg:pt-14 lg:pb-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#E6BE73] tracking-wide mb-4">
              <span className="font-mono font-semibold">RAXDEV Headquarters</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-300">
                {isSl
                  ? 'Obsidian & Brass 3D AI poveljstvo za tvoje RX robotke'
                  : 'Obsidian & Brass 3D AI Headquarters for your RX robots'}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <button
                type="button"
                onClick={onToggleLang}
                className="inline-flex items-center gap-1 text-stone-300 hover:text-[#FAF6EF] transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#E6BE73]" />
                <span>{isSl ? 'Switch to EN' : 'Preklopi na SL'}</span>
              </button>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-[#FAF6EF] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
              style={{
                fontSize: 'clamp(2.25rem, 4.3vw, 3.75rem)',
                lineHeight: 1.06,
              }}
            >
              {isSl
                ? 'Dobrodošli v RXHQ — kjer naši voxel robotki delajo, gradijo in ustvarjajo.'
                : 'Welcome to RXHQ — where our voxel robots work, build, and grow your campus.'}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-stone-300 leading-relaxed max-w-2xl">
              {isSl
                ? 'Spoznaj vseh šest resničnih RXHQ voxel robotkov, njihove steklene pisarne in severni kampus neposredno v živo. Klikni kateregakoli robotka za 360° Voxel Vortex efekt ali takoj vstopi v pisarno.'
                : 'Meet all six real RXHQ voxel robots, explore their glass offices and northern campus live right here. Click any robot for a 360° Voxel Vortex burst or step straight into your headquarters.'}
            </p>

            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onEnterHq()}
                className="w-full sm:w-auto justify-center min-h-[48px] px-6 py-3 rounded-xl rxhq-btn-emerald text-sm sm:text-base font-bold inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap active:scale-95"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isSl ? 'Vstopi v RXHQ' : 'Enter RXHQ'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setStageMode('entrance');
                  setEntranceReplayNonce((n) => n + 1);
                  scrollToSection('welcome-stage');
                }}
                className="w-full sm:w-auto justify-center min-h-[48px] px-5 py-3 rounded-xl rxhq-btn-brass text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{isSl ? 'Ponovi 3D vstop' : 'Replay 3D Entrance'}</span>
              </button>

              <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-stone-300 hover:text-[#FAF6EF] cursor-pointer select-none min-h-[40px]">
                <input
                  type="checkbox"
                  checked={skipOnNextVisit}
                  onChange={(e) => onToggleSkipOnNextVisit(e.target.checked)}
                  className="w-4 h-4 rounded border-[#D6A85A]/40 bg-[#1B1612] accent-emerald-500 cursor-pointer"
                />
                <span>
                  {isSl ? 'Naslednjič vstopi neposredno v RXHQ' : 'Enter RXHQ directly next time'}
                </span>
              </label>
            </div>
          </div>

          {/* Dominant Interactive 3D Hero Stage framed in Signature RXHQ OS Modal Frame */}
          <div id="welcome-stage" className="mt-10 lg:mt-12 scroll-mt-20">
            <div className="rxhq-modal-frame relative rounded-2xl overflow-hidden p-1.5 sm:p-2">
              <RxFrameCorners />
              <div className="rxhq-brass-hairline h-[2px] w-full mb-1.5 rounded-full" aria-hidden="true" />
              <WelcomeHero3DStage
                lang={lang}
                t={t}
                mode={stageMode}
                spotlightAgent={spotlightAgent}
                innerCoreMode={innerCoreMode}
                waveTriggerNonce={waveTriggerNonce}
                entranceReplayNonce={entranceReplayNonce}
                onChangeMode={setStageMode}
                onSelectSpotlightAgent={setSpotlightAgent}
                onTriggerWave={() => setWaveTriggerNonce((n) => n + 1)}
                onReplayEntrance={() => setEntranceReplayNonce((n) => n + 1)}
                onSnapshotsCaptured={handleSnapshotsCaptured}
              />
            </div>

            {/* Full-width 4-column Live HQ Summary Strip directly below hero stage */}
            <div className="mt-4 rxhq-obsidian-card relative rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#D6A85A]/15 border-[#D6A85A]/28 overflow-hidden">
              <RxFrameCorners sizeClass="w-2 h-2" />
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Aktivni RX robotki' : 'Active RX Robots'}
                </div>
                <div className="mt-1 text-xl font-mono font-bold tabular-nums text-[#FAF6EF]">
                  {unlockedCount} / {AGENT_ORDER.length}
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Trenutna proizvodnja' : 'Current Output'}
                </div>
                <div className="mt-1 text-xl font-mono font-bold tabular-nums text-[#4ADE80]">
                  +{formatRate(rxPerSec)} mRX
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Baby robotki v kampusu' : 'Campus Baby Robots'}
                </div>
                <div className="mt-1 text-xl font-mono font-bold tabular-nums text-[#E6BE73]">
                  {miniRobotsCount}
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Stanje mRX blagajne' : 'mRX Treasury'}
                </div>
                <div className="mt-1 text-xl font-mono font-bold tabular-nums text-[#FAF6EF]">
                  {formatCompact(player.coins, 1)} mRX
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 01: 3 Razor-Sharp Real RXHQ 3D Visual Cards */}
        <section
          id="welcome-production"
          className="py-12 lg:py-16 border-t border-[#D6A85A]/16 scroll-mt-16"
        >
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance">
              {isSl
                ? '01. Resnične pisarne, severni kampus in naši voxel robotki'
                : '01. Real Glass Offices, Northern Campus & Our Voxel Robots'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-stone-400 leading-relaxed">
              {isSl
                ? 'Trije ostri, neposredni zajemi našega resničnega 3D sveta v polni ločljivosti — brez raztegovanja. Z gumbom na vsaki kartici prizor takoj oživiš na zgornjem 3D odru.'
                : 'Three crisp 1:1 captures directly from our real Three.js engine — click any button below to jump straight into that live 3D scene.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Card 1: Real RXHQ Glass Offices */}
            <article className="group rxhq-obsidian-card relative flex flex-col rounded-2xl overflow-hidden border-[#D6A85A]/28 hover:border-[#E6BE73]/60 transition-all duration-200 hover:-translate-y-0.5">
              <RxFrameCorners sizeClass="w-2.5 h-2.5" />
              <div className="rxhq-brass-hairline h-[1.5px] w-full shrink-0" aria-hidden="true" />
              <div className="relative aspect-[16/10] w-full bg-[#14110E] overflow-hidden border-b border-[#D6A85A]/18">
                {snapshots.officeUrl ? (
                  <img
                    src={snapshots.officeUrl}
                    alt={
                      isSl
                        ? 'Resnični 3D stekleni pisarni RXHQ z monitorji, komodami in baby robotkom pri drsnih vratih'
                        : 'Real 3D RXHQ glass offices with monitors, warm oak floor, and baby robot walking through sliding doors'
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#1C1712] text-xs text-stone-400">
                    {isSl ? '3D Pisarne RXHQ' : '3D RXHQ Offices'}
                  </div>
                )}
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF]">
                    {isSl ? 'Resnične steklene pisarne RXHQ' : 'Real RXHQ Glass Offices'}
                  </h3>
                  <p className="mt-2 text-sm text-stone-300 leading-relaxed">
                    {isSl
                      ? 'Svetle moderne pisarne z lesenim podom, zasloni za statistiko, delovnimi mizami in prostimi steklenimi drsnimi vrati, skozi katera prehajajo baby robotki.'
                      : 'Warm glass offices with oak flooring, live telemetry screens, walnut workstations, and clear sliding glass doors for commuting baby robots.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={inspectOfficeInHero}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[#D6A85A]/38 bg-[#D6A85A]/12 hover:bg-[#D6A85A]/24 text-[#FAF6EF] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Building2 className="w-4 h-4 text-[#E6BE73] shrink-0" />
                  <span>{isSl ? 'Odpri pisarne v 3D' : 'View Offices in 3D'}</span>
                </button>
              </div>
            </article>

            {/* Card 2: Real Northern Campus, Factory & Golden Drone */}
            <article className="group rxhq-obsidian-card relative flex flex-col rounded-2xl overflow-hidden border-[#D6A85A]/28 hover:border-[#E6BE73]/60 transition-all duration-200 hover:-translate-y-0.5">
              <RxFrameCorners sizeClass="w-2.5 h-2.5" />
              <div className="rxhq-brass-hairline h-[1.5px] w-full shrink-0" aria-hidden="true" />
              <div className="relative aspect-[16/10] w-full bg-[#141821] overflow-hidden border-b border-[#D6A85A]/18">
                {snapshots.campusUrl ? (
                  <img
                    src={snapshots.campusUrl}
                    alt={
                      isSl
                        ? 'Oster 3D posnetek severnega kampusa RXHQ s stolpnico, tovarno baby robotkov in zlatim dronom'
                        : 'Sharp 3D capture of the RXHQ northern campus with skyscraper, baby-robot factory, and golden drone'
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#19202B] text-xs text-stone-400">
                    {isSl ? '3D Severni Kampus' : '3D Northern Campus'}
                  </div>
                )}
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF]">
                    {isSl ? 'Severni kampus, tovarna & VIP dron' : 'Northern Campus, Factory & Drone'}
                  </h3>
                  <p className="mt-2 text-sm text-stone-300 leading-relaxed">
                    {isSl
                      ? 'RAXDEV stolpnica, tekoči trak za izdelavo baby voxel robotkov in podatkovni kampus. Nekajkrat na dan prileti VIP dron z redkim paketom.'
                      : 'The RAXDEV Skyscraper, automated baby-robot conveyor bay, and Data Park — plus a rare VIP drone that visits only a few times a day.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={inspectCampusInHero}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[#D6A85A]/38 bg-[#D6A85A]/12 hover:bg-[#D6A85A]/24 text-[#FAF6EF] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Factory className="w-4 h-4 text-[#E6BE73] shrink-0" />
                  <span>{isSl ? 'Poglej kampus v 3D' : 'View Campus in 3D'}</span>
                </button>
              </div>
            </article>

            {/* Card 3: Real 6 RX Voxel Robots + Voxel Vortex */}
            <article className="group rxhq-obsidian-card relative flex flex-col rounded-2xl overflow-hidden border-[#D6A85A]/28 hover:border-[#E6BE73]/60 transition-all duration-200 hover:-translate-y-0.5">
              <RxFrameCorners sizeClass="w-2.5 h-2.5" />
              <div className="rxhq-brass-hairline h-[1.5px] w-full shrink-0" aria-hidden="true" />
              <div className="relative aspect-[16/10] w-full bg-[#16120E] overflow-hidden border-b border-[#D6A85A]/18">
                {snapshots.robotsCloseUrl ? (
                  <img
                    src={snapshots.robotsCloseUrl}
                    alt={
                      isSl
                        ? 'Oster 3D posnetek vseh šestih RX voxel robotkov in baby robotkov na lesenem odru'
                        : 'Sharp 3D capture of all six RX voxel robots and baby robots on the warm oak stage'
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#1C1712] text-xs text-stone-400">
                    {isSl ? 'Naši RX Robotki' : 'Our RX Robots'}
                  </div>
                )}
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF]">
                    {isSl ? 'Vseh 6 robotkov v isti vrsti' : 'All 6 Robots in a Single Row'}
                  </h3>
                  <p className="mt-2 text-sm text-stone-300 leading-relaxed">
                    {isSl
                      ? 'Preklopi med sestankom v konferenčni sobi in poravnano vrsto vseh šestih voxel robotkov — z živim mežikanjem in 360° Voxel Vortex efektom ob kliku.'
                      : 'Switch seamlessly between the boardroom meeting and all six voxel robots lined up in a single row — with blinking eyes and 360° Voxel Vortex on click.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={inspectSquadInHero}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[#D6A85A]/38 bg-[#D6A85A]/12 hover:bg-[#D6A85A]/24 text-[#FAF6EF] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-[#E6BE73] shrink-0" />
                  <span>{isSl ? 'Poglej v isti vrsti' : 'View Single Row'}</span>
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Section 02: 6 Architectural Interactive Robot Cards with Real 3D Full-Body Transparent Portraits */}
        <section
          id="welcome-robots"
          className="py-12 lg:py-16 border-t border-[#D6A85A]/16 scroll-mt-16"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance">
                {isSl ? '02. Spoznaj naših šest RX robotkov' : '02. Meet Our Six Real RX Robots'}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-stone-400 leading-relaxed">
                {isSl
                  ? 'Vsak robotek ima svoj 3D portret, unikatno vlogo in neposreden dostop — preglej ga v 360° ali pa z enim klikom vstopi naravnost v njegovo pisarno.'
                  : 'Every agent features a real 3D portrait, full role specialty, and direct controls — inspect in 360° or jump straight into their office.'}
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-[#E6BE73] whitespace-nowrap">
              {isSl
                ? `Odklenjenih ${unlockedCount} od ${AGENT_ORDER.length} pisarn`
                : `${unlockedCount} of ${AGENT_ORDER.length} offices unlocked`}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {AGENT_ORDER.map((id, idx) => {
              const info = t.agents[id];
              const st = agents[id];
              const accent = AGENT_ACCENT_HEX[id];
              const portraitUrl = snapshots.agentPortraits[id];
              const isUnlocked = Boolean(st?.unlocked);
              const level = st?.level ?? 0;
              const progressPct = isUnlocked
                ? Math.min(100, Math.max(10, (level % 10 || 10) * 10))
                : 0;

              return (
                <article
                  key={id}
                  className="group rxhq-obsidian-card relative rounded-2xl border-[#D6A85A]/26 hover:border-[#E6BE73]/60 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-0.5 overflow-hidden"
                >
                  <RxFrameCorners sizeClass="w-2.5 h-2.5" />

                  <div>
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => inspectRobotInHero(id)}
                        className="relative w-[68px] h-[82px] sm:w-[80px] sm:h-[94px] shrink-0 rounded-xl bg-[#16120E]/75 border border-[#D6A85A]/22 p-1.5 flex items-end justify-center cursor-pointer transition-transform duration-200 group-hover:scale-[1.05] group-hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 overflow-hidden"
                        title={isSl ? `Ogled ${info.name} v 3D` : `Inspect ${info.name} in 3D`}
                      >
                        {/* Subtle ambient role glow behind the full-body transparent robot */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 rounded-full opacity-25 group-hover:opacity-45 transition-opacity"
                          style={{
                            background: `radial-gradient(circle, ${accent} 0%, transparent 72%)`,
                          }}
                        />
                        {portraitUrl ? (
                          <img
                            src={portraitUrl}
                            alt={info.name}
                            referrerPolicy="no-referrer"
                            className="relative z-10 w-full h-full object-contain scale-[0.94] drop-shadow-[0_10px_14px_rgba(0,0,0,0.65)]"
                          />
                        ) : (
                          <div className="relative z-10 w-full h-full flex items-center justify-center text-xs font-mono text-stone-500">
                            0{idx + 1}
                          </div>
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tabular-nums text-stone-500">
                            0{idx + 1} · {info.workstation}
                          </span>
                          <span
                            className="text-xs font-mono font-bold tabular-nums whitespace-nowrap"
                            style={{ color: rxInk(isUnlocked ? accent : '#8A8176') }}
                          >
                            {isUnlocked
                              ? isSl
                                ? `Stopnja ${level}`
                                : `Lvl ${level}`
                              : isSl
                                ? 'Zaklenjen'
                                : 'Locked'}
                          </span>
                        </div>

                        <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-[#FAF6EF] truncate">
                          {info.name}
                        </h3>
                        <p className="text-xs text-[#E6BE73] truncate">{info.role}</p>

                        <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${progressPct}%`,
                              backgroundColor: isUnlocked ? accent : '#57534E',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 text-sm text-stone-300 leading-relaxed">{info.bio}</p>

                    <div className="mt-3.5 rounded-xl bg-[#110E0B]/85 border border-[#D6A85A]/18 px-3.5 py-2.5">
                      <div className="text-[11px] font-medium text-[#E6BE73]/85 mb-0.5">
                        {isSl ? 'Posebna sposobnost' : 'Special Ability'}
                      </div>
                      <p className="text-xs text-stone-200 leading-relaxed">{info.ability}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => inspectRobotInHero(id)}
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-[#D6A85A]/34 bg-[#D6A85A]/10 hover:bg-[#D6A85A]/22 text-[#FAF6EF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Box className="w-3.5 h-3.5 text-[#E6BE73] shrink-0" />
                      <span>{isSl ? 'Ogled v 3D' : 'Inspect 3D'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEnterHq(id)}
                      className="min-h-[40px] px-3 py-2 rounded-xl rxhq-btn-emerald text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>{isSl ? 'V pisarno' : 'Open Office'}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 03: Unified RXHQ OS Command Suite Showcase (4 Illustrated Visual Cards) */}
        <section
          id="welcome-systems"
          className="py-12 lg:py-16 border-t border-[#D6A85A]/16 scroll-mt-16"
        >
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance">
              {isSl
                ? '03. Enotni RXHQ OS — proizvodnja, krila, trgovina in Pocket OS'
                : '03. Unified RXHQ OS — Production, Wings, Shop & Pocket OS'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-stone-400 leading-relaxed">
              {isSl
                ? 'Vsako okno v igri sledi istemu arhitekturnemu Obsidian & Brass slogu z jasnim vodenjem pomočnika RXDEV1 od prvega klika do Prestige nivoja.'
                : 'Every in-game command window shares the same Obsidian & Brass visual craft, backed by live RXDEV1 step-by-step guidance.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {osShowcaseCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onEnterHq()}
                className="group text-left rxhq-obsidian-card relative rounded-2xl overflow-hidden border-[#D6A85A]/28 hover:border-[#E6BE73]/65 transition-all duration-200 hover:-translate-y-0.5 flex flex-col cursor-pointer"
              >
                <RxFrameCorners sizeClass="w-2 h-2" />
                <div className="relative h-36 w-full overflow-hidden border-b border-[#D6A85A]/20 bg-[#0D0A08]">
                  <img
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.06]"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(var(--rx-base, 17 14 11) / calc(0.1 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.88 + var(--rx-veil, 0))) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#E6BE73] font-semibold truncate">
                      {card.eyebrow}
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#110E0B]/85 border border-[#D6A85A]/35 flex items-center justify-center shrink-0">
                      {card.icon}
                    </span>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF] group-hover:text-emerald-300 transition-colors">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6BE73] pt-1">
                    <span>{isSl ? 'Odpri v RXHQ' : 'Open in RXHQ'}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Section 04: Final Architectural Invitation CTA Banner */}
        <section
          id="welcome-ecosystem"
          className="py-12 lg:py-20 border-t border-[#D6A85A]/16 scroll-mt-16"
        >
          <div className="rxhq-modal-frame relative rounded-2xl overflow-hidden">
            <RxFrameCorners />
            <div className="rxhq-brass-hairline h-[2px] w-full" aria-hidden="true" />
            <img
              src={artWelcomeHeroBgImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-right opacity-38 pointer-events-none select-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(95deg, rgb(var(--rx-base, 17 14 11) / calc(0.97 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.90 + var(--rx-veil, 0))) 56%, rgb(var(--rx-base, 17 14 11) / calc(0.52 + var(--rx-veil, 0))) 100%)',
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8">
                <div className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#E6BE73] font-semibold">
                  {isSl ? 'RXHQ · PRIPRAVLJENO ZA ZAGON' : 'RXHQ · READY FOR LAUNCH'}
                </div>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance">
                  {isSl
                    ? '04. Vse je pripravljeno — robotki in vodnik te že čakajo v pisarni'
                    : '04. Everything is ready — your robots and guide are waiting inside'}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-stone-300 leading-relaxed max-w-2xl">
                  {isSl
                    ? 'Tvoji mRX & RX kovanci (1.000 mRX = 1 RX), energija za 1,5× Turbo, diamanti in napredek kampusa se samodejno sinhronizirajo s Pocket OS in tvojim RAXDEV računom. Na to predstavitveno stran se lahko kadarkoli vrneš s klikom na logotip RXHQ.'
                    : 'Your mRX & RX Coins (1,000 mRX = 1 RX), 1.5× Turbo energy, diamonds, and campus progress sync seamlessly with Pocket OS and your RAXDEV account. Return to this showcase anytime by clicking the RXHQ wordmark.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-stone-400">
                  <span>{isSl ? 'mRX → RX kovanci' : 'mRX → RX Coins'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isSl ? 'Energija (1,5× Turbo)' : 'Energy (1.5× Turbo)'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isSl ? 'RXDEV1 Vodnik v živo' : 'Live RXDEV1 Guide'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Pocket OS &amp; RAXDEV Portal</span>
                </div>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <button
                  type="button"
                  onClick={() => onEnterHq()}
                  className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-xl rxhq-btn-emerald text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                >
                  <span>{isSl ? 'Vstopi v RXHQ' : 'Enter RXHQ'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-[#D6A85A]/16 py-8 mt-4">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <div className="flex items-center gap-4">
            <RxHqVoxelLogo height={18} />
            <span aria-hidden="true">·</span>
            <span>RAXDEV Headquarters</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href="https://raxdev-apps.github.io/"
              className="inline-flex items-center gap-1.5 hover:text-[#E6BE73] transition-colors whitespace-nowrap"
            >
              <span>RAXDEV Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onToggleLang}
              className="hover:text-[#FAF6EF] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSl ? 'English' : 'Slovenščina'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
