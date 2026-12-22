import React, { useState } from 'react';
import { Award, Check, Flame, Gift, Sparkles, Target, Trophy } from 'lucide-react';
import artQuestsDailyImg from '../assets/images/rxhq_art_quests_daily_1797806717765.webp';
import artLeagueArenaImg from '../assets/images/rxhq_art_league_arena_1797806717722.webp';
import { formatCompact } from '../data/agents';
import type { ExpansionState } from '../data/expansionPhases';
import {
  CAREER_ACHIEVEMENTS,
  DAILY_MASTER_BONUS,
  DAILY_QUESTS,
  getQuestText,
  type AchievementDef,
  type DailyQuestDef,
  type DailyQuestProgressState,
} from '../data/questsAndAchievements';
import type { AgentId, AgentState, Lang, PlayerState } from '../types/bothq';
import { ACTIVITY_OPEN_EVENT } from '../services/activity';
import { RxFrameCorners } from './RxProductArtwork';

interface QuestsPanelProps {
  lang: Lang;
  questState: DailyQuestProgressState;
  agents: Record<AgentId, AgentState>;
  expansion: ExpansionState;
  player: PlayerState;
  onClaimDailyQuest: (quest: DailyQuestDef) => void;
  onClaimDailyMaster: () => void;
  onClaimAchievement: (ach: AchievementDef) => void;
}

export const QuestsPanel: React.FC<QuestsPanelProps> = ({
  lang,
  questState,
  agents,
  expansion,
  player,
  onClaimDailyQuest,
  onClaimDailyMaster,
  onClaimAchievement,
}) => {
  const [section, setSection] = useState<'daily' | 'achievements'>('daily');
  const [shimmerId, setShimmerId] = useState<string | null>(null);

  const dailyClaimedCount = DAILY_QUESTS.filter((q) =>
    questState.claimedQuests.includes(q.id)
  ).length;
  const allDailyClaimed = dailyClaimedCount === DAILY_QUESTS.length;

  const dailyReadyCount =
    DAILY_QUESTS.filter(
      (q) => !questState.claimedQuests.includes(q.id) && q.getCurrent(questState) >= q.target
    ).length + (allDailyClaimed && !questState.dailyMasterClaimed ? 1 : 0);

  const achCtx = { agents, expansion, player };
  const achClaimedCount = CAREER_ACHIEVEMENTS.filter((a) =>
    questState.claimedAchievements.includes(a.id)
  ).length;
  const achReadyCount = CAREER_ACHIEVEMENTS.filter(
    (a) => !questState.claimedAchievements.includes(a.id) && a.getCurrent(achCtx) >= a.target
  ).length;

  const dailyPctTotal = Math.round((dailyClaimedCount / Math.max(1, DAILY_QUESTS.length)) * 100);
  const achPctTotal = Math.round(
    (achClaimedCount / Math.max(1, CAREER_ACHIEVEMENTS.length)) * 100
  );

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(ACTIVITY_OPEN_EVENT))}
        className="w-full min-h-[56px] px-4 py-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/16 border border-emerald-400/35 flex items-center justify-between gap-3 text-left cursor-pointer"
      >
        <span>
          <span className="block text-sm font-bold text-[#FAF9F5]">{lang === 'sl' ? 'Poročilo robotkov' : 'Your robots’ report'}</span>
          <span className="block text-xs text-neutral-300">{lang === 'sl' ? 'Dnevni mRX za aktivnost v vseh RAXDEV igrah' : 'Daily mRX for being active in every RAXDEV game'}</span>
        </span>
        <span className="text-sm font-bold text-emerald-400 whitespace-nowrap">{lang === 'sl' ? 'do 8.900 mRX' : 'up to 8,900 mRX'}</span>
      </button>

      {/* Top Segmented Filter Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#16130F] border border-[#D6A85A]/30">
          <button
            type="button"
            onClick={() => setSection('daily')}
            aria-pressed={section === 'daily'}
            className={`rx-seg min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              section === 'daily'
                ? ''
                : 'text-stone-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Dnevne misije' : 'Daily Quests'}</span>
            <span className="font-mono tabular-nums text-[11px] opacity-85">
              {dailyClaimedCount}/{DAILY_QUESTS.length}
            </span>
            {dailyReadyCount > 0 && section !== 'daily' && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-400 text-black leading-none">
                {dailyReadyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSection('achievements')}
            aria-pressed={section === 'achievements'}
            className={`rx-seg min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              section === 'achievements'
                ? ''
                : 'text-stone-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Dosežki HQ' : 'HQ Achievements'}</span>
            <span className="font-mono tabular-nums text-[11px] opacity-85">
              {achClaimedCount}/{CAREER_ACHIEVEMENTS.length}
            </span>
            {achReadyCount > 0 && section !== 'achievements' && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-black leading-none">
                {achReadyCount}
              </span>
            )}
          </button>
        </div>

        <div className="text-xs text-stone-400 flex items-center gap-2">
          <span>{lang === 'sl' ? 'Dnevni reset ob 00:00' : 'Daily reset at 00:00'}</span>
          <span aria-hidden="true" className="text-stone-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-emerald-400">{questState.dayKey}</span>
        </div>
      </div>

      {section === 'daily' ? (
        <div className="space-y-4">
          {/* Illustrated Daily Master Completion Bonus Hero Card */}
          <div
            className={`rxhq-obsidian-card relative rounded-2xl overflow-hidden ${
              allDailyClaimed && !questState.dailyMasterClaimed
                ? 'border-amber-400/75 shadow-[0_0_28px_rgba(251,191,36,0.22)]'
                : 'border-[#D6A85A]/38'
            }`}
          >
            <RxFrameCorners sizeClass="w-2.5 h-2.5" />
            <img
              src={artQuestsDailyImg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-right opacity-85 select-none pointer-events-none"
              draggable={false}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgb(var(--rx-base, 17 14 11) / calc(0.97 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.92 + var(--rx-veil, 0))) 48%, rgb(var(--rx-base, 17 14 11) / calc(0.45 + var(--rx-veil, 0))) 82%, rgb(var(--rx-base, 17 14 11) / calc(0.22 + var(--rx-veil, 0))) 100%)',
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2 max-w-lg">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6BE73]">
                  {lang === 'sl' ? 'DNEVNI MOJSTRSKI CILJ' : 'DAILY MASTER OBJECTIVE'}
                </div>
                <div className="flex items-center gap-2 font-display text-base sm:text-lg font-bold text-[#FAF6EF]">
                  <Flame className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>
                    {lang === 'sl'
                      ? 'Dnevni mojstrski bonus (4/4 misij)'
                      : 'Daily Master Bonus (4/4 Quests)'}
                  </span>
                </div>
                <div className="text-xs text-stone-300 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="text-emerald-400 font-bold">
                    +{formatCompact(DAILY_MASTER_BONUS.rewardRx, 0)} mRX
                  </span>
                  <span aria-hidden="true" className="text-stone-600">
                    ·
                  </span>
                  <span className="text-amber-300 font-bold">
                    +{DAILY_MASTER_BONUS.scarceRx ?? 0} RX
                  </span>
                  <span aria-hidden="true" className="text-stone-600">
                    ·
                  </span>
                  <span className="text-violet-300 font-bold">
                    +{DAILY_MASTER_BONUS.rewardRxp} RXP
                  </span>
                </div>
                {/* Master progress track */}
                <div className="pt-1 max-w-xs">
                  <div className="h-2 w-full rounded-full bg-black/60 border border-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E6BE73] via-emerald-400 to-amber-300 transition-all duration-300"
                      style={{ width: `${Math.max(dailyPctTotal, 4)}%` }}
                    />
                  </div>
                </div>
              </div>

              {questState.dailyMasterClaimed ? (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/16 border border-emerald-400/45 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'sl' ? 'Prevzeto danes' : 'Claimed today'}</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!allDailyClaimed}
                  onClick={() => {
                    setShimmerId('master');
                    onClaimDailyMaster();
                  }}
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                    allDailyClaimed
                      ? 'rxhq-btn-brass cursor-pointer'
                      : 'bg-black/60 border border-white/12 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {allDailyClaimed
                      ? lang === 'sl'
                        ? 'Prevzemi bonus'
                        : 'Claim Bonus'
                      : `${dailyClaimedCount} / ${DAILY_QUESTS.length}`}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* 4 Daily Quests Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {DAILY_QUESTS.map((q) => {
              const copy = getQuestText(q, lang);
              const cur = Math.min(q.getCurrent(questState), q.target);
              const pct = Math.min(100, Math.round((cur / q.target) * 100));
              const isClaimed = questState.claimedQuests.includes(q.id);
              const isReady = !isClaimed && cur >= q.target;

              return (
                <div
                  key={q.id}
                  className={`rxhq-obsidian-card rounded-xl p-4 flex flex-col justify-between gap-3.5 overflow-hidden ${
                    shimmerId === q.id ? 'rxhq-shimmer-once' : ''
                  } ${
                    isReady
                      ? 'border-emerald-400/65 shadow-[0_0_24px_rgba(52,211,153,0.16)]'
                      : isClaimed
                        ? 'opacity-72'
                        : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        isReady
                          ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.22)]'
                          : isClaimed
                            ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-400'
                            : 'bg-[#221D16] border-[#D6A85A]/30 text-[#E6BE73]'
                      }`}
                    >
                      {isClaimed ? <Check className="w-4 h-4" /> : <Target className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-[#FAF6EF] leading-snug">
                          {copy.title}
                        </h4>
                        <span className="font-mono tabular-nums text-xs font-bold text-[#E6BE73] shrink-0">
                          {cur}/{q.target}
                        </span>
                      </div>
                      <p className="text-xs text-stone-400 leading-relaxed">{copy.desc}</p>
                      <div className="h-2 w-full rounded-full bg-black/55 border border-white/8 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isClaimed || isReady
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                              : 'bg-gradient-to-r from-[#D6A85A] to-sky-400'
                          }`}
                          style={{ width: `${Math.max(pct, 3)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/8">
                    <div className="text-xs font-mono tabular-nums text-stone-300 flex flex-wrap items-center gap-1.5">
                      <span className="text-emerald-400 font-semibold">
                        +{formatCompact(q.rewardRx, 0)} mRX
                      </span>
                      {q.rewardDiamonds > 0 && (
                        <>
                          <span aria-hidden="true" className="text-stone-600">
                            ·
                          </span>
                          <span className="text-amber-300 font-semibold">
                            +{q.rewardDiamonds} 💎
                          </span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-stone-600">
                        ·
                      </span>
                      <span className="text-violet-300">+{q.rewardRxp} RXP</span>
                    </div>

                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        {lang === 'sl' ? 'Opravljeno' : 'Done'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isReady}
                        onClick={() => {
                          setShimmerId(q.id);
                          onClaimDailyQuest(q);
                        }}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                          isReady
                            ? 'rxhq-btn-brass cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {isReady ? (lang === 'sl' ? 'Prevzemi' : 'Claim') : `${pct}%`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Illustrated Career Achievements Hall Hero Banner */}
          <div className="rxhq-obsidian-card relative rounded-2xl overflow-hidden border-[#D6A85A]/38">
            <RxFrameCorners sizeClass="w-2.5 h-2.5" />
            <img
              src={artLeagueArenaImg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-80 select-none pointer-events-none"
              draggable={false}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgb(var(--rx-base, 17 14 11) / calc(0.97 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.90 + var(--rx-veil, 0))) 50%, rgb(var(--rx-base, 17 14 11) / calc(0.42 + var(--rx-veil, 0))) 84%, rgb(var(--rx-base, 17 14 11) / calc(0.2 + var(--rx-veil, 0))) 100%)',
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-lg">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6BE73]">
                  {lang === 'sl' ? 'DVORANA SLAVE RXHQ' : 'RXHQ HALL OF ACHIEVEMENTS'}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#FAF6EF] flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
                  <span>
                    {lang === 'sl'
                      ? `Karierni dosežki (${achClaimedCount} / ${CAREER_ACHIEVEMENTS.length})`
                      : `Career Milestones (${achClaimedCount} / ${CAREER_ACHIEVEMENTS.length})`}
                  </span>
                </h3>
                <p className="text-xs text-stone-300">
                  {lang === 'sl'
                    ? 'Trajni mejniki tvojega RXHQ imperija — vsak prinese velik paket RX kovancev, 💎 diamantov in RXP.'
                    : 'Permanent milestones across your RXHQ empire — each awards RX coins, 💎 diamonds, and RXP.'}
                </p>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-[#110E0B]/88 border border-[#D6A85A]/38 text-right font-mono tabular-nums">
                <div className="text-[10px] text-stone-400 uppercase">
                  {lang === 'sl' ? 'Zbranost' : 'Completion'}
                </div>
                <div className="text-lg font-bold text-amber-300">{achPctTotal}%</div>
              </div>
            </div>
          </div>

          {/* 8 Career Achievements Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {CAREER_ACHIEVEMENTS.map((ach) => {
              const copy = getQuestText(ach, lang);
              const cur = Math.min(ach.getCurrent(achCtx), ach.target);
              const pct = Math.min(100, Math.round((cur / ach.target) * 100));
              const isClaimed = questState.claimedAchievements.includes(ach.id);
              const isReady = !isClaimed && cur >= ach.target;

              return (
                <div
                  key={ach.id}
                  className={`rxhq-obsidian-card rounded-xl p-4 flex flex-col justify-between gap-3.5 overflow-hidden ${
                    shimmerId === ach.id ? 'rxhq-shimmer-once' : ''
                  } ${
                    isReady
                      ? 'border-amber-400/70 shadow-[0_0_24px_rgba(251,191,36,0.18)]'
                      : isClaimed
                        ? 'opacity-72'
                        : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        isReady
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.24)]'
                          : isClaimed
                            ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-400'
                            : 'bg-[#221D16] border-[#D6A85A]/28 text-stone-400'
                      }`}
                    >
                      {isClaimed ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-[#FAF6EF] leading-snug">
                          {copy.title}
                        </h4>
                        <span className="font-mono tabular-nums text-xs font-bold text-[#E6BE73] shrink-0">
                          {cur}/{ach.target}
                        </span>
                      </div>
                      <p className="text-xs text-stone-400 leading-relaxed">{copy.desc}</p>
                      <div className="h-2 w-full rounded-full bg-black/55 border border-white/8 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isClaimed
                              ? 'bg-emerald-500'
                              : isReady
                                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                                : 'bg-gradient-to-r from-[#D6A85A] to-violet-400'
                          }`}
                          style={{ width: `${Math.max(pct, 3)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/8">
                    <div className="text-xs font-mono tabular-nums text-stone-300 flex flex-wrap items-center gap-1.5">
                      <span className="text-emerald-400 font-semibold">
                        +{formatCompact(ach.rewardRx, 0)} mRX
                      </span>
                      <span aria-hidden="true" className="text-stone-600">
                        ·
                      </span>
                      <span className="text-amber-300 font-semibold">
                        {ach.rewardDiamonds > 0 ? `+${ach.rewardDiamonds} 💎` : '—'}
                      </span>
                      <span aria-hidden="true" className="text-stone-600">
                        ·
                      </span>
                      <span className="text-violet-300">+{ach.rewardRxp} RXP</span>
                    </div>

                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        {lang === 'sl' ? 'Odklenjeno' : 'Unlocked'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isReady}
                        onClick={() => {
                          setShimmerId(ach.id);
                          onClaimAchievement(ach);
                        }}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                          isReady
                            ? 'rxhq-btn-brass cursor-pointer'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {isReady ? (lang === 'sl' ? 'Prevzemi' : 'Claim') : `${pct}%`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
