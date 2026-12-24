import React from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Play,
  Square,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { AGENT_ORDER, formatCompact } from '../data/agents';
import type { AgentId, AgentState, Lang } from '../types/bothq';

interface MeetingRoomBriefCardProps {
  lang: Lang;
  agents: Record<AgentId, AgentState>;
  agentLabels?: Record<AgentId, string>;
  rxPerSec: number;
  pendingApprovalsCount: number;
  isClockMeetingHour: boolean;
  manualMeetingActive: boolean;
  dailyMeetingClaimed: boolean;
  onToggleManualMeeting: () => void;
  onClaimDailyPlan: () => void;
  onClose: () => void;
}

export const MeetingRoomBriefCard: React.FC<MeetingRoomBriefCardProps> = ({
  lang,
  agents,
  agentLabels,
  rxPerSec,
  pendingApprovalsCount,
  isClockMeetingHour,
  manualMeetingActive,
  dailyMeetingClaimed,
  onToggleManualMeeting,
  onClaimDailyPlan,
  onClose,
}) => {
  const isMeetingLive = isClockMeetingHour || manualMeetingActive;
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const unlockedAgents = AGENT_ORDER.filter((id) => agents[id]?.unlocked);
  const lockedAgents = AGENT_ORDER.filter((id) => !agents[id]?.unlocked);
  const totalTasks = AGENT_ORDER.reduce((sum, id) => sum + (agents[id]?.tasksCompleted ?? 0), 0);

  // Pick lowest-level unlocked agent for today's upgrade priority
  const lowestUnlocked = unlockedAgents.reduce<AgentId | null>((best, id) => {
    if (!best) return id;
    return agents[id].level < agents[best].level ? id : best;
  }, null);

  const nextLocked = lockedAgents[0] ?? null;
  const bonusRxPreview = 10_000;

  const nameOf = (id: AgentId) => agentLabels?.[id] ?? id.toUpperCase();

  return (
    <aside
      className="fixed z-30 bottom-[68px] inset-x-3 sm:inset-x-auto sm:bottom-auto sm:top-[64px] sm:left-4 sm:w-[374px] max-h-[76vh] overflow-y-auto rounded-2xl bg-[#0D1118]/98 border border-amber-400/35 shadow-2xl p-4 animate-panel-in"
      aria-label={lang === 'sl' ? 'Sejna soba · Dnevni sestanek' : 'Boardroom · Daily Standup'}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-400/18 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-base font-bold text-[#FAF9F5] truncate">
                {lang === 'sl' ? 'Sejna soba · RXHQ' : 'RXHQ Boardroom'}
              </h2>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                  isMeetingLive
                    ? 'bg-emerald-500 text-black'
                    : 'bg-white/10 text-neutral-300'
                }`}
              >
                {isMeetingLive
                  ? lang === 'sl'
                    ? 'V TEKU'
                    : 'LIVE'
                  : '09:00–10:00'}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5 inline-flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-amber-300" />
              <span>
                {isClockMeetingHour
                  ? lang === 'sl'
                    ? `Redni jutranji sestanek (${timeStr})`
                    : `Scheduled morning standup (${timeStr})`
                  : manualMeetingActive
                    ? lang === 'sl'
                      ? `Ročno sklican sestanek (${timeStr})`
                      : `Manual standup in progress (${timeStr})`
                    : lang === 'sl'
                      ? `Vsak dan 09:00–10:00 · Zdaj je ${timeStr}`
                      : `Daily 09:00–10:00 · Local time ${timeStr}`}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] min-w-[38px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          aria-label={lang === 'sl' ? 'Zapri' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 1. Retrospective (Pogovor za nazaj) */}
      <div className="mt-3.5 rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 inline-flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          {lang === 'sl' ? '1. Pregled za nazaj' : '1. Retrospective Review'}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
          <div className="rounded-lg bg-black/40 border border-white/8 py-2 px-1.5">
            <div className="text-[10px] text-neutral-400">
              {lang === 'sl' ? 'Ekipa' : 'Team'}
            </div>
            <div className="text-sm font-bold text-[#FAF9F5]">{unlockedAgents.length}/6</div>
          </div>
          <div className="rounded-lg bg-black/40 border border-white/8 py-2 px-1.5">
            <div className="text-[10px] text-neutral-400">
              {lang === 'sl' ? 'Naloge' : 'Tasks'}
            </div>
            <div className="text-sm font-bold text-amber-300">{formatCompact(totalTasks, 0)}</div>
          </div>
          <div className="rounded-lg bg-black/40 border border-white/8 py-2 px-1.5">
            <div className="text-[10px] text-neutral-400">mRX/h</div>
            <div className="text-sm font-bold text-emerald-400">{Math.round(rxPerSec * 3600).toLocaleString(lang === 'sl' ? 'sl-SI' : 'en-US')}</div>
          </div>
        </div>
      </div>

      {/* 2. Today's Work Plan (Plan dela za naprej) */}
      <div className="mt-3 rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 inline-flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5" />
          {lang === 'sl' ? '2. Plan dela za naprej' : '2. Today’s Action Plan'}
        </div>

        <ul className="space-y-1.5 text-xs text-neutral-200 leading-snug">
          {pendingApprovalsCount > 0 && (
            <li className="flex items-start gap-2">
              <span className="text-amber-300 font-mono">▸</span>
              <span>
                {lang === 'sl'
                  ? `Potrdi ${pendingApprovalsCount} čakajočih predlogov v Nabiralniku.`
                  : `Approve ${pendingApprovalsCount} pending team proposals in Approvals.`}
              </span>
            </li>
          )}
          {lowestUnlocked && (
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-mono">▸</span>
              <span>
                {lang === 'sl'
                  ? `Fokus nadgradnje: ${nameOf(lowestUnlocked)} (trenutno Lvl ${agents[lowestUnlocked].level}).`
                  : `Upgrade priority: ${nameOf(lowestUnlocked)} (currently Lvl ${agents[lowestUnlocked].level}).`}
              </span>
            </li>
          )}
          {nextLocked ? (
            <li className="flex items-start gap-2">
              <span className="text-sky-300 font-mono">▸</span>
              <span>
                {lang === 'sl'
                  ? `Naslednja širitev pisarne: zbudi in odkleni ${nameOf(nextLocked)}.`
                  : `Next office unlock: wake up and unlock ${nameOf(nextLocked)}.`}
              </span>
            </li>
          ) : (
            <li className="flex items-start gap-2">
              <span className="text-violet-300 font-mono">▸</span>
              <span>
                {lang === 'sl'
                  ? 'Vseh 6 robotkov je aktivnih — nadaljuj v Širitvi (Stolpnica, Tovarna, Kampus).'
                  : 'All 6 robots active — push HQ Expansion (Skyscraper, Factory, Campus).'}
              </span>
            </li>
          )}
        </ul>
      </div>

      {/* Controls */}
      <div className="mt-4 space-y-2">
        {!isClockMeetingHour && (
          <button
            type="button"
            onClick={onToggleManualMeeting}
            className={`w-full min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              manualMeetingActive
                ? 'bg-white/10 hover:bg-white/16 text-amber-200 border border-amber-400/40'
                : 'bg-amber-400/18 hover:bg-amber-400/26 text-amber-200 border border-amber-400/40'
            }`}
          >
            {manualMeetingActive ? (
              <>
                <Square className="w-3.5 h-3.5" />
                {lang === 'sl'
                  ? 'Zaključi sestanek (robotki nazaj za mize)'
                  : 'End standup (robots return to desks)'}
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                {lang === 'sl'
                  ? 'Skliči sestanek zdaj (robotki v sejno sobo)'
                  : 'Call standup now (robots gather in boardroom)'}
              </>
            )}
          </button>
        )}

        <button
          type="button"
          disabled={dailyMeetingClaimed}
          onClick={onClaimDailyPlan}
          className={`w-full min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
            dailyMeetingClaimed
              ? 'bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 cursor-default'
              : 'bg-[#22C55E] hover:bg-[#16A34A] text-black cursor-pointer'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {dailyMeetingClaimed ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <ClipboardCheck className="w-4 h-4" />
            )}
            {dailyMeetingClaimed
              ? lang === 'sl'
                ? 'Dnevni plan potrjen ✓'
                : 'Daily plan confirmed ✓'
              : lang === 'sl'
                ? 'Potrdi dnevni plan'
                : 'Confirm daily plan'}
          </span>
          {!dailyMeetingClaimed && (
            <span className="font-mono tabular-nums">
              +{formatCompact(bonusRxPreview, 0)} mRX · +10 ⚡
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};
