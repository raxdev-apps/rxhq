import React from 'react';
import { ArrowLeft, Box, Database, LogIn, LogOut, Music, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { formatCompact, formatRate } from '../data/agents';
import type { TranslationPack } from '../i18n/translations';
import type { AuthUserProfile, Lang, PlayerState } from '../types/bothq';
import {
  PROFILE_BADGE_META,
  type PortalThemeId,
  type ProfileBadgeId,
} from '../data/evolutionAndShop';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';

interface TopHudBarProps {
  t: TranslationPack;
  lang: Lang;
  player: PlayerState;
  energy: number;
  maxEnergy: number;
  rxPerSec: number;
  isLiveMode: boolean;
  authUser: AuthUserProfile | null;
  activeTheme?: PortalThemeId;
  equippedBadge?: ProfileBadgeId;
  muted: boolean;
  musicEnabled: boolean;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onOpenPocketOs: () => void;
  onOpenRobotStudio: () => void;
  onOpenStage2: () => void;
  onOpenWelcome?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  t,
  lang,
  player,
  energy,
  maxEnergy,
  rxPerSec,
  isLiveMode,
  authUser,
  activeTheme = 'obsidian',
  equippedBadge = 'none',
  muted,
  musicEnabled,
  onToggleLang,
  onToggleMute,
  onToggleMusic,
  onOpenPocketOs,
  onOpenRobotStudio,
  onOpenStage2,
  onOpenWelcome,
  onSignIn,
  onSignOut,
}) => {
  const headerThemeClass =
    activeTheme === 'oled_black'
      ? 'bg-black border-white/12'
      : activeTheme === 'emerald_matrix'
        ? 'bg-[#04140c]/96 border-emerald-500/30'
        : activeTheme === 'cyber_cobalt'
          ? 'bg-[#061121]/96 border-sky-500/30'
          : 'bg-[#090C11]/95 border-white/10';
  const badgeIcon = PROFILE_BADGE_META[equippedBadge]?.icon || '';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 h-[52px] px-2.5 sm:px-4 border-b flex items-center justify-between gap-2 sm:gap-3 transition-colors ${headerThemeClass}`}
    >
      {/* Zone 1: Back to RAXDEV + RXHQ brand wordmark */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
        <a
          href="https://raxdev-apps.github.io/"
          className="inline-flex items-center gap-1 min-h-[40px] px-1 text-xs font-medium text-neutral-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
          title="RAXDEV Portal"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">{t.backToPortal}</span>
        </a>
        <span className="text-white/20 text-xs select-none" aria-hidden="true">/</span>
        <button
          type="button"
          onClick={onOpenWelcome}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[38px] px-1 rounded-md hover:bg-white/6 transition-colors cursor-pointer"
          title={lang === 'sl' ? 'Dobrodošli v RXHQ · Predstavitvena stran' : 'Welcome to RXHQ · Overview'}
        >
          <RxHqVoxelLogo height={21} />
          <span className="hidden 2xl:inline text-[11px] font-medium text-neutral-400">
            {isLiveMode ? t.modeLive : t.modeSim}
          </span>
        </button>
      </div>

      {/* Zone 2: 4 Unified Ecosystem Currencies (RX, ⚡ Energy, 💎 Diamonds, RXP) */}
      <div className="flex items-center justify-center flex-1 min-w-0 gap-2 sm:gap-3 font-mono tabular-nums text-xs sm:text-[13px] overflow-x-auto no-scrollbar px-1">
        <div className="flex items-baseline gap-1 whitespace-nowrap shrink-0">
          <span className="font-bold text-[#4ADE80]">{formatCompact(player.coins, 1)}</span>
          <span className="text-[11px] text-neutral-400">{t.rxCoins}</span>
          <span className="hidden 2xl:inline text-[11px] text-emerald-500/80 ml-0.5">
            +{formatRate(rxPerSec)}
          </span>
        </div>

        <span className="text-white/20 select-none shrink-0" aria-hidden="true">·</span>

        <button
          type="button"
          onClick={onOpenPocketOs}
          className="flex items-center gap-1 whitespace-nowrap shrink-0 hover:opacity-85 cursor-pointer"
          title={
            lang === 'sl'
              ? 'Energija (Gorivo za 2× Turbo) — obišči RAXDEV aplikacije za +35 ⚡'
              : 'Energy (Fuel for 2× Turbo) — visit RAXDEV apps for +35 ⚡'
          }
        >
          <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="font-semibold text-sky-300">
            {Math.floor(energy)}/{maxEnergy}
          </span>
        </button>

        <span className="text-white/20 select-none shrink-0" aria-hidden="true">·</span>

        <div className="flex items-baseline gap-1 whitespace-nowrap shrink-0">
          <span className="font-semibold text-amber-300">{formatCompact(player.gems, 0)}</span>
          <span className="text-[11px] text-neutral-400">{t.gems}</span>
        </div>

        <span className="hidden md:inline text-white/20 select-none shrink-0" aria-hidden="true">·</span>

        <div className="hidden md:flex items-baseline gap-1 whitespace-nowrap shrink-0">
          <span className="font-semibold text-violet-300">{formatCompact(player.leaguePoints, 0)}</span>
          <span className="text-[11px] text-neutral-400">{t.lp}</span>
        </div>

        <span className="hidden 2xl:inline text-white/20 select-none shrink-0" aria-hidden="true">·</span>

        <div className="hidden 2xl:flex items-baseline gap-1 whitespace-nowrap shrink-0">
          <span className="text-[11px] text-neutral-400">{t.hqLevel}</span>
          <span className="font-semibold text-[#FAF9F5]">{player.level}</span>
        </div>
      </div>

      {/* Zone 3: Pocket OS, 3D Studio, SQL/Export, Language, Sound Mute, Auth */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenPocketOs}
          className="min-h-[38px] px-2 xl:px-2.5 rounded-lg border border-emerald-400/45 bg-emerald-500/18 hover:bg-emerald-500/28 text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title="RAXDEV Pocket OS & RXDEV1"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
          <span className="hidden xl:inline">Pocket OS</span>
        </button>

        <button
          type="button"
          onClick={onOpenRobotStudio}
          className="min-h-[38px] px-2 xl:px-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 hover:bg-emerald-500/22 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title={t.studio3d.openButton}
        >
          <Box className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">{t.studio3d.openButton}</span>
        </button>

        <button
          type="button"
          onClick={onOpenStage2}
          className="min-h-[38px] px-2 xl:px-2.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#4ADE80] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          title={t.stage2.openButton}
        >
          <Database className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xl:inline">SQL &amp; Izvoz</span>
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          className="min-h-[38px] min-w-[34px] px-1.5 rounded-lg text-xs font-mono font-semibold text-neutral-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap"
          aria-label="Switch language"
        >
          {lang.toUpperCase()}
        </button>

        <button
          type="button"
          onClick={onToggleMusic}
          className="hidden sm:inline-flex min-h-[38px] min-w-[36px] items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          aria-label={lang === 'sl' ? 'Glasba v ozadju' : 'Background music'}
          title={
            musicEnabled && !muted
              ? lang === 'sl'
                ? 'Izklopi glasbo v ozadju'
                : 'Pause background music'
              : lang === 'sl'
                ? 'Vklopi pomirjujočo glasbo'
                : 'Play relaxing music'
          }
        >
          <Music
            className={`w-4 h-4 ${musicEnabled && !muted ? 'text-emerald-400' : 'text-neutral-500'}`}
          />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-[38px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          aria-label={muted ? t.unmute : t.mute}
          title={muted ? t.unmute : t.mute}
        >
          {muted ? <VolumeX className="w-4 h-4 text-neutral-500" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        {authUser ? (
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[38px] px-2 sm:px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title={`${t.signedInAs}: ${authUser.username}`}
          >
            <span className="max-w-[92px] truncate hidden md:inline">
              {badgeIcon ? `${badgeIcon} ` : ''}
              {authUser.username}
            </span>
            <LogOut className="w-3.5 h-3.5 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[38px] px-2.5 sm:px-3 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-xs font-semibold text-black inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{t.signIn}</span>
          </button>
        )}
      </div>
    </header>
  );
};
