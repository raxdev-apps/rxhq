import React, { useCallback, useState } from 'react';
import {
  ArrowRight,
  Box,
  Building2,
  ExternalLink,
  Factory,
  Globe,
  Play,
  Sparkles,
} from 'lucide-react';
import { AGENT_ORDER, formatCompact, formatRate } from '../data/agents';
import type { TranslationPack } from '../i18n/translations';
import type { InnerCoreColorMode } from '../three/rxVoxelRobot';
import type { AgentId, AgentState, Lang, PlayerState } from '../types/bothq';
import { soundEngine } from '../services/sound';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';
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
  rxPerSec: number;
  miniRobotsCount: number;
  innerCoreMode: InnerCoreColorMode;
  skipOnNextVisit: boolean;
  onToggleSkipOnNextVisit: (skip: boolean) => void;
  onToggleLang: () => void;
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
  rxPerSec,
  miniRobotsCount,
  innerCoreMode,
  skipOnNextVisit,
  onToggleSkipOnNextVisit,
  onToggleLang,
  onEnterHq,
}) => {
  const isSl = lang === 'sl';
  const unlockedCount = AGENT_ORDER.filter((id) => agents[id]?.unlocked).length;

  const [stageMode, setStageMode] = useState<WelcomeStageMode>('meeting');
  const [spotlightAgent, setSpotlightAgent] = useState<AgentId>('scout');
  const [waveTriggerNonce, setWaveTriggerNonce] = useState<number>(0);
  const [snapshots, setSnapshots] = useState<CapturedHqSnapshots>({
    officeUrl: '',
    campusUrl: '',
    robotsCloseUrl: '',
    agentPortraits: {},
  });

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

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#110E0B] text-[#FAF6EF] selection:bg-amber-400/30 selection:text-amber-100"
      role="dialog"
      aria-modal="true"
      aria-label={isSl ? 'Dobrodošli v RXHQ' : 'Welcome to RXHQ'}
    >
      {/* Subtle warm golden-hour ambient backdrop glow */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 48% at 50% -6%, rgba(245, 158, 11, 0.14), rgba(34, 197, 94, 0.05) 42%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Top Bar — strict 3-zone contract: Wordmark — 4 Nav Links — 1 Primary CTA */}
      <header className="sticky top-0 z-30 h-16 border-b border-amber-100/10 bg-[#110E0B]/92 backdrop-blur-md">
        <div className="max-w-[1280px] h-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => scrollToSection('welcome-overview')}
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-md"
            aria-label="RXHQ"
          >
            <RxHqVoxelLogo height={22} />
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
              onClick={() => scrollToSection('welcome-ecosystem')}
              className="hover:text-[#FAF6EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSl ? 'Ekosistem' : 'Ecosystem'}
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterHq()}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-black text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_24px_rgba(34,197,94,0.25)]"
            >
              <span>{isSl ? 'Vstopi v RXHQ' : 'Enter RXHQ'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Hero Proposition + Interactive Live 3D RX Robot Stage */}
        <section id="welcome-overview" className="pt-10 pb-14 lg:pt-14 lg:pb-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-amber-200/80 tracking-wide mb-4">
              <span>RAXDEV Headquarters</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-300">
                {isSl ? 'Topel 3D AI dom za tvoje RX robotke' : 'Interactive 3D AI Headquarters for your RX robots'}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <button
                type="button"
                onClick={onToggleLang}
                className="inline-flex items-center gap-1 text-stone-300 hover:text-[#FAF6EF] transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isSl ? 'Switch to EN' : 'Preklopi na SL'}</span>
              </button>
            </div>

            <h1
              className="font-bold tracking-tight text-[#FAF6EF] text-balance"
              style={{
                fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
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

            <div className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5">
              <button
                type="button"
                onClick={() => onEnterHq()}
                className="min-h-[48px] px-6 py-3 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-black text-sm sm:text-base font-semibold inline-flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shadow-[0_12px_32px_rgba(34,197,94,0.28)]"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isSl ? 'Vstopi v RXHQ' : 'Enter RXHQ'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  if (stageMode !== 'meeting' && stageMode !== 'squad') {
                    setStageMode('meeting');
                  }
                  setWaveTriggerNonce((n) => n + 1);
                  scrollToSection('welcome-stage');
                }}
                className="min-h-[48px] px-5 py-3 rounded-lg border border-amber-200/20 bg-amber-500/10 hover:bg-amber-500/18 text-amber-100 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{isSl ? 'Preizkusi Voxel Val' : 'Try Voxel Wave'}</span>
              </button>

              <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-stone-400 hover:text-stone-200 cursor-pointer select-none min-h-[40px]">
                <input
                  type="checkbox"
                  checked={skipOnNextVisit}
                  onChange={(e) => onToggleSkipOnNextVisit(e.target.checked)}
                  className="w-4 h-4 rounded border-amber-100/25 bg-[#1B1612] accent-emerald-500 cursor-pointer"
                />
                <span>
                  {isSl ? 'Naslednjič vstopi neposredno v RXHQ' : 'Enter RXHQ directly next time'}
                </span>
              </label>
            </div>
          </div>

          {/* Dominant Interactive 3D Hero Stage (100% Real RX Voxel Robots + Offices + Campus) */}
          <div id="welcome-stage" className="mt-10 lg:mt-12 scroll-mt-20">
            <WelcomeHero3DStage
              lang={lang}
              t={t}
              mode={stageMode}
              spotlightAgent={spotlightAgent}
              innerCoreMode={innerCoreMode}
              waveTriggerNonce={waveTriggerNonce}
              onChangeMode={setStageMode}
              onSelectSpotlightAgent={setSpotlightAgent}
              onTriggerWave={() => setWaveTriggerNonce((n) => n + 1)}
              onSnapshotsCaptured={handleSnapshotsCaptured}
            />

            {/* Full-width 4-column Live HQ Summary Strip directly below hero stage */}
            <div className="mt-4 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-amber-100/10 border border-amber-100/12 bg-[#181410]">
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Aktivni RX robotki' : 'Active RX Robots'}
                </div>
                <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#FAF6EF]">
                  {unlockedCount} / {AGENT_ORDER.length}
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Trenutna proizvodnja' : 'Current Output'}
                </div>
                <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#4ADE80]">
                  +{formatRate(rxPerSec)} RX
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Baby robotki v kampusu' : 'Campus Baby Robots'}
                </div>
                <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-amber-300">
                  {miniRobotsCount}
                </div>
              </div>
              <div className="px-5 py-4">
                <div className="text-xs text-stone-400">
                  {isSl ? 'Stanje RX blagajne' : 'RX Treasury'}
                </div>
                <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#FAF6EF]">
                  {formatCompact(player.coins, 1)} RX
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: 3 Razor-Sharp 1:1 Aspect-Matched Real RXHQ Visual Cards */}
        <section id="welcome-production" className="py-12 lg:py-16 border-t border-amber-100/10 scroll-mt-16">
          <div className="max-w-2xl mb-8">
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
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
            <article className="flex flex-col rounded-2xl overflow-hidden border border-amber-100/14 bg-[#181410] transition-all duration-200 hover:border-amber-200/30 hover:-translate-y-0.5">
              <div className="relative aspect-[16/10] w-full bg-[#14110E] overflow-hidden">
                {snapshots.officeUrl ? (
                  <img
                    src={snapshots.officeUrl}
                    alt={
                      isSl
                        ? 'Resnični 3D stekleni pisarni RXHQ z monitorji, komodami in baby robotkom pri drsnih vratih'
                        : 'Real 3D RXHQ glass offices with monitors, warm oak floor, and baby robot walking through sliding doors'
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#1C1712] text-xs text-stone-400">
                    {isSl ? '3D Pisarne RXHQ' : '3D RXHQ Offices'}
                  </div>
                )}
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-[#FAF6EF]">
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
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-amber-200/20 bg-amber-500/12 hover:bg-amber-500/22 text-amber-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Building2 className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{isSl ? 'Odpri pisarne v 3D' : 'View Offices in 3D'}</span>
                </button>
              </div>
            </article>

            {/* Card 2: Real Northern Campus, Factory & Golden Drone */}
            <article className="flex flex-col rounded-2xl overflow-hidden border border-amber-100/14 bg-[#181410] transition-all duration-200 hover:border-amber-200/30 hover:-translate-y-0.5">
              <div className="relative aspect-[16/10] w-full bg-[#141821] overflow-hidden">
                {snapshots.campusUrl ? (
                  <img
                    src={snapshots.campusUrl}
                    alt={
                      isSl
                        ? 'Oster 3D posnetek severnega kampusa RXHQ s stolpnico, tovarno baby robotkov in zlatim dronom'
                        : 'Sharp 3D capture of the RXHQ northern campus with skyscraper, baby-robot factory, and golden drone'
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#19202B] text-xs text-stone-400">
                    {isSl ? '3D Severni Kampus' : '3D Northern Campus'}
                  </div>
                )}
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-[#FAF6EF]">
                    {isSl ? 'Severni kampus, tovarna & Zlati dron' : 'Northern Campus, Factory & Drone'}
                  </h3>
                  <p className="mt-2 text-sm text-stone-300 leading-relaxed">
                    {isSl
                      ? 'RAXDEV stolpnica, tekoči trak za izdelavo baby voxel robotkov in podatkovni kampus. Vsakih 5 minut čez nebo prileti Zlati dron z bogatim paketom nagrad.'
                      : 'The RAXDEV Skyscraper, automated baby-robot conveyor bay, and Data Park — plus a Golden Delivery Drone crossing the sky every 5 minutes.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={inspectCampusInHero}
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-amber-200/20 bg-amber-500/12 hover:bg-amber-500/22 text-amber-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Factory className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{isSl ? 'Poglej kampus v 3D' : 'View Campus in 3D'}</span>
                </button>
              </div>
            </article>

            {/* Card 3: Real 6 RX Voxel Robots + Voxel Vortex */}
            <article className="flex flex-col rounded-2xl overflow-hidden border border-amber-100/14 bg-[#181410] transition-all duration-200 hover:border-amber-200/30 hover:-translate-y-0.5">
              <div className="relative aspect-[16/10] w-full bg-[#16120E] overflow-hidden">
                {snapshots.robotsCloseUrl ? (
                  <img
                    src={snapshots.robotsCloseUrl}
                    alt={
                      isSl
                        ? 'Oster 3D posnetek vseh šestih RX voxel robotkov in baby robotkov na lesenem odru'
                        : 'Sharp 3D capture of all six RX voxel robots and baby robots on the warm oak stage'
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#1C1712] text-xs text-stone-400">
                    {isSl ? 'Naši RX Robotki' : 'Our RX Robots'}
                  </div>
                )}
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-[#FAF6EF]">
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
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-amber-200/20 bg-amber-500/12 hover:bg-amber-500/22 text-amber-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{isSl ? 'Poglej v isti vrsti' : 'View Single Row'}</span>
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Section 2: Best-in-Class UI/UX — 6 Spacious Interactive Robot Cards with Real 3D Portraits & Dual Action Buttons */}
        <section id="welcome-robots" className="py-12 lg:py-16 border-t border-amber-100/10 scroll-mt-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                {isSl ? '02. Spoznaj naših šest RX robotkov' : '02. Meet Our Six Real RX Robots'}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-stone-400 leading-relaxed">
                {isSl
                  ? 'Vsak robotek ima svoj 3D portret, unikatno vlogo in neposreden dostop — preglej ga v 360° ali pa z enim klikom vstopi naravnost v njegovo pisarno.'
                  : 'Every agent features a real 3D portrait, full role specialty, and direct controls — inspect in 360° or jump straight into their office.'}
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-stone-400 whitespace-nowrap">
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
              const progressPct = isUnlocked ? Math.min(100, Math.max(10, ((level % 10) || 10) * 10)) : 0;

              return (
                <article
                  key={id}
                  className="group rounded-2xl border border-amber-100/14 bg-[#181410] p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-200 hover:border-amber-200/32 hover:bg-[#1D1813] hover:-translate-y-0.5"
                >
                  {/* Top Header: Real 3D Robot Portrait + Identity + Level */}
                  <div>
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => inspectRobotInHero(id)}
                        className="relative w-20 h-24 sm:w-24 sm:h-28 shrink-0 bg-transparent border-0 p-0 flex items-end justify-center cursor-pointer transition-transform duration-200 group-hover:scale-[1.06] group-hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-lg"
                        title={isSl ? `Ogled ${info.name} v 3D` : `Inspect ${info.name} in 3D`}
                      >
                        {portraitUrl ? (
                          <img
                            src={portraitUrl}
                            alt={info.name}
                            className="w-full h-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.58)]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs font-mono text-stone-500">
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
                            className="text-xs font-mono font-semibold tabular-nums whitespace-nowrap"
                            style={{ color: isUnlocked ? accent : '#8A8176' }}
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

                        <h3 className="mt-1 text-lg font-bold tracking-tight text-[#FAF6EF] truncate">
                          {info.name}
                        </h3>
                        <p className="text-xs text-amber-200/80 truncate">{info.role}</p>

                        {/* Clean hairline progress bar */}
                        <div className="mt-2.5 h-1 w-full rounded-full bg-white/8 overflow-hidden">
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

                    {/* Full Bio */}
                    <p className="mt-4 text-sm text-stone-300 leading-relaxed">{info.bio}</p>

                    {/* Complete Untruncated Ability Panel */}
                    <div className="mt-3.5 rounded-xl bg-[#120F0C] border border-amber-100/10 px-3.5 py-2.5">
                      <div className="text-[11px] font-medium text-stone-400 mb-0.5">
                        {isSl ? 'Posebna sposobnost' : 'Special Ability'}
                      </div>
                      <p className="text-xs text-stone-200 leading-relaxed">{info.ability}</p>
                    </div>
                  </div>

                  {/* Dual Tactile Action Buttons */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => inspectRobotInHero(id)}
                      className="min-h-[40px] px-3 py-2 rounded-lg border border-amber-200/20 bg-amber-500/10 hover:bg-amber-500/20 text-amber-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Box className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>{isSl ? 'Ogled v 3D' : 'Inspect 3D'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEnterHq(id)}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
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

        {/* Section 3: Warm Final Invitation CTA */}
        <section id="welcome-ecosystem" className="py-12 lg:py-20 border-t border-amber-100/10 scroll-mt-16">
          <div className="rounded-2xl border border-amber-200/18 bg-gradient-to-br from-[#1E1812] via-[#181410] to-[#131814] p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF6EF] text-balance"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                {isSl
                  ? '03. Vse je pripravljeno — robotki te že čakajo v pisarni'
                  : '03. Everything is ready — your robots are waiting inside'}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-stone-300 leading-relaxed max-w-2xl">
                {isSl
                  ? 'Tvoji RX kovanci, energija za 2× Turbo, diamanti in napredek kampusa se samodejno sinhronizirajo s Pocket OS in tvojim RAXDEV računom. Na to predstavitveno stran se lahko kadarkoli vrneš s klikom na logotip RXHQ.'
                  : 'Your RX Coins, 2× Turbo energy, diamonds, and campus progress sync seamlessly with Pocket OS and your RAXDEV account. Return to this showcase anytime by clicking the RXHQ wordmark.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-stone-400">
                <span>RX {isSl ? 'kovanci' : 'Coins'}</span>
                <span aria-hidden="true">·</span>
                <span>{isSl ? 'Energija (2× Turbo)' : 'Energy (2× Turbo)'}</span>
                <span aria-hidden="true">·</span>
                <span>{isSl ? 'VIP naročila & Zlati dron' : 'VIP Contracts & Golden Drone'}</span>
                <span aria-hidden="true">·</span>
                <span>Pocket OS &amp; Supabase</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                type="button"
                onClick={() => onEnterHq()}
                className="w-full sm:w-auto min-h-[50px] px-7 py-3 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-black text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shadow-[0_12px_32px_rgba(34,197,94,0.28)]"
              >
                <span>{isSl ? 'Vstopi v RXHQ' : 'Enter RXHQ'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-amber-100/10 py-8 mt-4">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-4">
            <RxHqVoxelLogo height={18} />
            <span aria-hidden="true">·</span>
            <span>RAXDEV Headquarters</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href="https://raxdev-apps.github.io/"
              className="inline-flex items-center gap-1.5 hover:text-stone-200 transition-colors whitespace-nowrap"
            >
              <span>RAXDEV Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onToggleLang}
              className="hover:text-stone-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSl ? 'English' : 'Slovenščina'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
