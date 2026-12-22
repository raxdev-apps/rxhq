import { rxInk } from '../theme/uiTheme';
import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AGENT_CONFIGS,
  formatCompact,
  formatDuration,
  formatRate,
  getAgentLpPerSec,
  getAgentRxPerSec,
  getOfflineCapSeconds,
  getUnlockRequirementStatus,
  getUpgradeCost,
} from '../data/agents';
import {
  ARCHITECT_OFFLINE_PROMPTS,
  NEIGHBOR_SYNERGY_PARTNER,
  getEvolutionBadge,
  getEvolutionMilestone,
  getNeighborSynergyBonus,
  getNextEvolutionMilestone,
  getUnlockedPromptPacks,
} from '../data/evolutionAndShop';
import type { TranslationPack } from '../i18n/translations';
import type { RaxdevBridgeState } from '../services/raxdevBridge';
import type { InnerCoreColorMode } from '../three/rxVoxelRobot';
import { useRobotPortraits } from '../three/robotPortraitCache';
import type { AgentId, AgentState, Lang } from '../types/bothq';
import { RxFrameCorners } from './RxProductArtwork';

interface WorkstationInspectorProps {
  agentId: AgentId;
  agents: Record<AgentId, AgentState>;
  bridgeState: Pick<RaxdevBridgeState, 'visitedAppsAllTime' | 'streakDays' | 'ownedShopItems'>;
  lang: Lang;
  coins: number;
  managerMultiplier: number;
  isOverdriveActive: boolean;
  innerCoreMode?: InnerCoreColorMode;
  t: TranslationPack;
  onUpgrade: (id: AgentId) => void;
  onUnlock: (id: AgentId) => void;
  onTapBoost: (id: AgentId) => void;
  onOpenPocketOs: () => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export const WorkstationInspector: React.FC<WorkstationInspectorProps> = ({
  agentId,
  agents,
  bridgeState,
  lang,
  coins,
  managerMultiplier,
  isOverdriveActive,
  innerCoreMode = 'ivory',
  t,
  onUpgrade,
  onUnlock,
  onTapBoost,
  onOpenPocketOs,
  onOpenShop,
  onClose,
}) => {
  const [showPrompts, setShowPrompts] = useState(false);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const portraits = useRobotPortraits(innerCoreMode);

  const cfg = AGENT_CONFIGS[agentId];
  const portraitUrl = portraits[agentId];
  const state = agents[agentId];
  const copy = t.agents[agentId];

  const req = getUnlockRequirementStatus(agentId, agents, bridgeState, lang);
  const upgradeCost = getUpgradeCost(agentId, state.level);
  const canAffordUpgrade = coins >= upgradeCost;
  const canAffordUnlock = coins >= cfg.unlockCost;
  const canUnlockNow = req.met && canAffordUnlock;

  const evo = getEvolutionMilestone(state.level);
  const nextEvo = getNextEvolutionMilestone(state.level);
  const synergy = getNeighborSynergyBonus(agentId, agents);
  const synergyMeta = NEIGHBOR_SYNERGY_PARTNER[agentId];

  const overdriveMult = isOverdriveActive ? 1.5 : 1;
  const rxRate = getAgentRxPerSec(
    agentId,
    state.level,
    managerMultiplier,
    overdriveMult,
    synergy.multiplier
  );
  const lpRate = getAgentLpPerSec(
    agentId,
    state.level,
    managerMultiplier,
    overdriveMult,
    synergy.multiplier
  );
  const nextRxRate = getAgentRxPerSec(
    agentId,
    state.level + 1,
    managerMultiplier,
    overdriveMult,
    synergy.multiplier
  );

  const evoProgressPct = nextEvo
    ? Math.min(
        100,
        Math.max(
          6,
          ((state.level - evo.minLevel) / Math.max(1, nextEvo.minLevel - evo.minLevel)) * 100
        )
      )
    : 100;

  const unlockedPacks = getUnlockedPromptPacks(bridgeState.ownedShopItems);
  const availablePrompts = ARCHITECT_OFFLINE_PROMPTS.filter((p) => unlockedPacks.has(p.packId));

  const handleCopyPrompt = (id: string, text: string) => {
    try {
      void navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedPromptId(id);
    window.setTimeout(() => setCopiedPromptId((cur) => (cur === id ? null : cur)), 1600);
  };

  return (
    <aside
      className="rxhq-modal-frame fixed z-30 bottom-[76px] inset-x-2.5 sm:inset-x-auto sm:bottom-auto sm:top-[64px] sm:right-4 sm:w-[376px] max-h-[68dvh] sm:max-h-[78vh] overflow-y-auto rounded-2xl p-4 animate-panel-in"
      aria-label={copy.name}
    >
      <RxFrameCorners sizeClass="w-2.5 h-2.5" />
      <div
        className="sm:hidden w-10 h-1 rounded-full bg-[#D6A85A]/35 mx-auto mb-2.5"
        aria-hidden="true"
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-14 h-14 p-1.5 rounded-xl border border-[#D6A85A]/38 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
            style={{
              background: `radial-gradient(circle at 50% 44%, ${cfg.accent}34 0%, rgb(var(--rx-base, 17 14 11) / calc(0.96 + var(--rx-veil, 0))) 78%)`,
            }}
          >
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt={copy.name}
                className="w-full h-full object-contain scale-[0.90] drop-shadow-[0_5px_8px_rgba(0,0,0,0.65)] select-none pointer-events-none"
                draggable={false}
              />
            ) : (
              <span
                className="font-display font-bold text-sm"
                style={{ color: rxInk(cfg.accent) }}
              >
                {copy.name.slice(0, 2)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="font-display text-base font-bold text-[#FAF6EF] truncate">
                {copy.name}
              </h2>
              <span className="font-mono tabular-nums text-xs text-neutral-400 shrink-0">
                {state.unlocked ? `${t.inspector.level} ${state.level}` : t.inspector.locked}
              </span>
              {state.unlocked && (
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-black shrink-0"
                  style={{ backgroundColor: evo.color }}
                >
                  {getEvolutionBadge(evo, lang)}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400 truncate">{copy.role}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] min-w-[40px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          aria-label={t.inspector.close}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Bio & Ability */}
      <p className="mt-3 text-xs leading-relaxed text-neutral-300">{copy.ability}</p>

      {/* Portal Unlock Condition Card (when locked) */}
      {!state.unlocked && (
        <div
          className={`mt-3 rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 ${
            req.met
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
              : 'bg-amber-500/8 border-amber-400/30 text-amber-100'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {req.met ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-semibold leading-snug">{req.label}</div>
              <div className="font-mono text-[10px] opacity-80 mt-0.5">
                {lang === 'sl' ? 'Napredek' : 'Progress'}: {req.progress}
              </div>
            </div>
          </div>
          {req.actionHint === 'open_pocket' && (
            <button
              type="button"
              onClick={onOpenPocketOs}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-semibold text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Apps</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Metrics */}
      <div className="mt-3.5 pt-3.5 border-t border-white/8 grid grid-cols-2 gap-3">
        <div>
          <div className="text-[11px] text-neutral-400">{t.inspector.outputRx}</div>
          <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-[#4ADE80]">
            {formatRate(rxRate)}
          </div>
          {state.unlocked && (
            <div className="font-mono tabular-nums text-[11px] text-neutral-500">
              → {formatRate(nextRxRate)}
            </div>
          )}
        </div>
        <div>
          <div className="text-[11px] text-neutral-400">{t.inspector.outputLp}</div>
          <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-violet-300">
            {formatRate(lpRate)}
          </div>
          {agentId === 'manager' && (
            <div className="font-mono tabular-nums text-[11px] text-amber-300">
              {t.inspector.offlineCap}: {formatDuration(getOfflineCapSeconds(agents))}
            </div>
          )}
          {agentId === 'sparky' && (
            <div className="font-mono tabular-nums text-[11px] text-cyan-300">+15% HQ Bonus</div>
          )}
          {agentId === 'creator' && (
            <div className="font-mono tabular-nums text-[11px] text-orange-300">+20% HQ Bonus</div>
          )}
          {agentId === 'oracle' && (
            <div className="text-[11px] text-emerald-300">{t.inspector.crateFinder}</div>
          )}
        </div>
      </div>

      {/* Korak 3 — Evolution Milestone Card (Lvl 10, 25, 50, 100) + Neighbor Synergy */}
      {state.unlocked && (
        <div className="mt-3.5 rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold" style={{ color: rxInk(evo.color) }}>
              {lang === 'sl' ? evo.titleSl : evo.titleEn} · ×{evo.multiplier}
            </span>
            <span className="font-mono text-neutral-400">
              {nextEvo
                ? `${lang === 'sl' ? 'Naslednji' : 'Next'}: Lv.${nextEvo.minLevel} (${getEvolutionBadge(nextEvo, lang)})`
                : lang === 'sl'
                  ? 'MAX LEGENDA'
                  : 'MAX LEGEND'}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{ width: `${evoProgressPct}%`, backgroundColor: evo.color }}
            />
          </div>

          <p className="text-[11px] text-neutral-300 leading-snug">
            {lang === 'sl' ? evo.perkSl : evo.perkEn}
          </p>

          {/* Neighbor Synergy Status (activates at Mk III / Lvl 25) */}
          <div
            className={`pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-[11px] ${
              synergy.active ? 'text-emerald-300' : 'text-neutral-400'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {lang === 'sl' ? synergyMeta.titleSl : synergyMeta.titleEn}
              </span>
            </span>
            <span className="font-mono font-bold shrink-0">
              {synergy.active ? '+25% ✓' : 'Lv.25'}
            </span>
          </div>
        </div>
      )}

      {/* Architect Offline Prompt Library (Arhitekt / oracle office) */}
      {agentId === 'oracle' && state.unlocked && (
        <div className="mt-3 rounded-xl bg-emerald-500/8 border border-emerald-400/25 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowPrompts((v) => !v)}
              className="text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {lang === 'sl'
                  ? `Offline knjižnica promptov (${availablePrompts.length}/${ARCHITECT_OFFLINE_PROMPTS.length})`
                  : `Offline Prompt Library (${availablePrompts.length}/${ARCHITECT_OFFLINE_PROMPTS.length})`}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <ShoppingBag className="w-3 h-3" />
              <span>{lang === 'sl' ? 'Paketi' : 'Packs'}</span>
            </button>
          </div>

          {showPrompts && (
            <div className="space-y-2 pt-1 max-h-48 overflow-y-auto pr-1">
              {availablePrompts.map((p) => {
                const promptText = lang === 'sl' ? p.promptSl : p.promptEn;
                const copied = copiedPromptId === p.id;
                return (
                  <div
                    key={p.id}
                    className="rounded-lg bg-[#0A0E15] border border-white/10 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-white">
                        {lang === 'sl' ? p.titleSl : p.titleEn}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(p.id, promptText)}
                        className="px-2 py-0.5 rounded bg-white/10 hover:bg-emerald-500 hover:text-black text-[10px] font-semibold text-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copied ? 'OK' : lang === 'sl' ? 'Kopiraj' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">{promptText}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-4 flex items-center gap-2">
        {state.unlocked ? (
          <>
            <button
              type="button"
              onClick={() => onUpgrade(agentId)}
              disabled={!canAffordUpgrade}
              data-rxtarget="upgrade"
              className={`flex-1 min-h-[44px] px-3.5 rounded-xl font-bold text-xs flex items-center justify-between gap-2 whitespace-nowrap ${
                canAffordUpgrade
                  ? 'rxhq-btn-emerald cursor-pointer'
                  : 'bg-white/6 text-stone-500 cursor-not-allowed'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <ArrowUpRight className="w-4 h-4" />
                {t.inspector.upgrade}
              </span>
              <span className="font-mono tabular-nums">{formatCompact(upgradeCost, 1)} mRX</span>
            </button>

            <button
              type="button"
              onClick={() => onTapBoost(agentId)}
              className="min-h-[44px] px-3 rounded-xl bg-[#221D16] hover:bg-[#2E271E] border border-[#D6A85A]/30 text-xs font-medium text-[#FAF6EF] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title={t.inspector.tapBoost}
            >
              <Coffee className="w-3.5 h-3.5 text-amber-300" />
              <span className="font-mono tabular-nums">+{isOverdriveActive ? 2 : 1}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onUnlock(agentId)}
            disabled={!canUnlockNow}
            className={`w-full min-h-[46px] px-4 rounded-xl font-bold text-xs flex items-center justify-between gap-2 whitespace-nowrap ${
              canUnlockNow
                ? 'rxhq-btn-emerald cursor-pointer'
                : 'bg-white/6 text-stone-400 cursor-not-allowed'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {canUnlockNow ? <Sparkles className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
              {!req.met
                ? lang === 'sl'
                  ? 'Izpolni pogoj'
                  : 'Complete condition'
                : canAffordUnlock
                  ? t.inspector.unlock
                  : t.inspector.needMoreRx}
            </span>
            <span className="font-mono tabular-nums">{formatCompact(cfg.unlockCost, 1)} mRX</span>
          </button>
        )}
      </div>
    </aside>
  );
};
