import React, { useState } from 'react';
import { Award, Check, Flame, Gift, Sparkles, Target } from 'lucide-react';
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

  return (
    <div className="space-y-4">
      {/* Top Segmented Filter Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0F141D] border border-white/10">
          <button
            type="button"
            onClick={() => setSection('daily')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              section === 'daily'
                ? 'bg-[#22C55E] text-black'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Dnevne misije' : 'Daily Quests'}</span>
            <span className="font-mono tabular-nums text-[11px] opacity-80">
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
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              section === 'achievements'
                ? 'bg-amber-400 text-black'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{lang === 'sl' ? 'Dosežki HQ' : 'HQ Achievements'}</span>
            <span className="font-mono tabular-nums text-[11px] opacity-80">
              {achClaimedCount}/{CAREER_ACHIEVEMENTS.length}
            </span>
            {achReadyCount > 0 && section !== 'achievements' && (
              <span className="font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-black leading-none">
                {achReadyCount}
              </span>
            )}
          </button>
        </div>

        <div className="text-xs text-neutral-400 flex items-center gap-2">
          <span>{lang === 'sl' ? 'Dnevni reset ob 00:00' : 'Daily reset at 00:00'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-emerald-400">{questState.dayKey}</span>
        </div>
      </div>

      {section === 'daily' ? (
        <div className="space-y-3">
          {/* Daily Master Completion Bonus Banner */}
          <div
            className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              allDailyClaimed && !questState.dailyMasterClaimed
                ? 'bg-amber-500/12 border-amber-400/60'
                : 'bg-[#101520] border-white/10'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FAF9F5]">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {lang === 'sl'
                    ? 'Dnevni mojstrski bonus (4/4 misij)'
                    : 'Daily Master Bonus (4/4 Quests)'}
                </span>
              </div>
              <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                <span className="text-emerald-400">+{formatCompact(DAILY_MASTER_BONUS.rewardRx, 0)} RX</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">+{DAILY_MASTER_BONUS.rewardDiamonds} RAX 💎</span>
                <span aria-hidden="true">·</span>
                <span className="text-violet-300">+{DAILY_MASTER_BONUS.rewardRxp} RXP</span>
              </div>
            </div>

            {questState.dailyMasterClaimed ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Check className="w-4 h-4" />
                <span>{lang === 'sl' ? 'Prevzeto danes' : 'Claimed today'}</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!allDailyClaimed}
                onClick={onClaimDailyMaster}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  allDailyClaimed
                    ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                    : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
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

          {/* 4 Daily Quests Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {DAILY_QUESTS.map((q) => {
              const copy = getQuestText(q, lang);
              const cur = Math.min(q.getCurrent(questState), q.target);
              const pct = Math.min(100, Math.round((cur / q.target) * 100));
              const isClaimed = questState.claimedQuests.includes(q.id);
              const isReady = !isClaimed && cur >= q.target;

              return (
                <div
                  key={q.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    isReady
                      ? 'bg-emerald-500/10 border-emerald-400/60'
                      : isClaimed
                        ? 'bg-[#0C1018] border-white/6 opacity-75'
                        : 'bg-[#10151F] border-white/10'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[#FAF9F5]">{copy.title}</h4>
                      <span className="font-mono tabular-nums text-xs text-neutral-300 shrink-0">
                        {cur}/{q.target}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400 leading-relaxed">{copy.desc}</p>
                    <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isClaimed || isReady ? 'bg-[#22C55E]' : 'bg-sky-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="text-xs font-mono tabular-nums text-neutral-300 flex flex-wrap items-center gap-1.5">
                      <span className="text-emerald-400">+{formatCompact(q.rewardRx, 0)} RX</span>
                      {q.rewardDiamonds > 0 && (
                        <>
                          <span aria-hidden="true" className="text-neutral-600">·</span>
                          <span className="text-amber-300">+{q.rewardDiamonds} 💎</span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-neutral-600">·</span>
                      <span className="text-violet-300">+{q.rewardRxp} RXP</span>
                    </div>

                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        {lang === 'sl' ? 'Opravljeno' : 'Done'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isReady}
                        onClick={() => onClaimDailyQuest(q)}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          isReady
                            ? 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
                            : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                        }`}
                      >
                        {isReady
                          ? lang === 'sl'
                            ? 'Prevzemi'
                            : 'Claim'
                          : `${pct}%`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* 8 Career Achievements Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CAREER_ACHIEVEMENTS.map((ach) => {
            const copy = getQuestText(ach, lang);
            const cur = Math.min(ach.getCurrent(achCtx), ach.target);
            const pct = Math.min(100, Math.round((cur / ach.target) * 100));
            const isClaimed = questState.claimedAchievements.includes(ach.id);
            const isReady = !isClaimed && cur >= ach.target;

            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  isReady
                    ? 'bg-amber-500/12 border-amber-400/65'
                    : isClaimed
                      ? 'bg-[#0C1018] border-white/6 opacity-75'
                      : 'bg-[#10151F] border-white/10'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#FAF9F5] flex items-center gap-1.5">
                      <Sparkles
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isClaimed
                            ? 'text-emerald-400'
                            : isReady
                              ? 'text-amber-300'
                              : 'text-neutral-500'
                        }`}
                      />
                      <span>{copy.title}</span>
                    </h4>
                    <span className="font-mono tabular-nums text-xs text-neutral-300 shrink-0">
                      {cur}/{ach.target}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 leading-relaxed">{copy.desc}</p>
                  <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isClaimed
                          ? 'bg-emerald-500'
                          : isReady
                            ? 'bg-amber-400'
                            : 'bg-violet-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-xs font-mono tabular-nums text-neutral-300 flex flex-wrap items-center gap-1.5">
                    <span className="text-emerald-400">+{formatCompact(ach.rewardRx, 0)} RX</span>
                    <span aria-hidden="true" className="text-neutral-600">·</span>
                    <span className="text-amber-300">+{ach.rewardDiamonds} 💎</span>
                    <span aria-hidden="true" className="text-neutral-600">·</span>
                    <span className="text-violet-300">+{ach.rewardRxp} RXP</span>
                  </div>

                  {isClaimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <Check className="w-3.5 h-3.5" />
                      {lang === 'sl' ? 'Odklenjeno' : 'Unlocked'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!isReady}
                      onClick={() => onClaimAchievement(ach)}
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        isReady
                          ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                          : 'bg-white/6 text-neutral-500 cursor-not-allowed'
                      }`}
                    >
                      {isReady
                        ? lang === 'sl'
                          ? 'Prevzemi'
                          : 'Claim'
                        : `${pct}%`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
