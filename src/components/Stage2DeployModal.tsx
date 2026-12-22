import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import artPocketOsBannerImg from '../assets/images/rxhq_art_pocketos_banner_1797806891098.webp';
import artPortalHomeImg from '../assets/images/rxhq_art_portal_home_1797806891571.webp';
import { STAGE2_SUPABASE_SQL } from '../data/stage2Sql';
import type { TranslationPack } from '../i18n/translations';
import { probeSupabaseHealth, SUPABASE_PUBLIC_URL } from '../services/supabase';
import type { SupabaseHealthStatus, SyncAuthorityMode } from '../types/bothq';
import { RxFrameCorners } from './RxProductArtwork';

interface Stage2DeployModalProps {
  t: TranslationPack;
  syncMode: SyncAuthorityMode;
  userId: string | null;
  onClose: () => void;
  onNotify: (title: string, detail?: string, tone?: 'emerald' | 'amber' | 'neutral') => void;
}

export const Stage2DeployModal: React.FC<Stage2DeployModalProps> = ({
  t,
  syncMode,
  userId,
  onClose,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [checking, setChecking] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [health, setHealth] = useState<SupabaseHealthStatus | null>(null);

  const runHealthCheck = async () => {
    setChecking(true);
    try {
      const result = await probeSupabaseHealth(userId);
      setHealth(result);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void runHealthCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const WIDGET_EMBED_SNIPPET = '<script src="./rxdev-pocket-os.js" defer></script>';

  const handleCopyWidgetSnippet = async () => {
    try {
      await navigator.clipboard.writeText(WIDGET_EMBED_SNIPPET);
      setCopiedSnippet(true);
      onNotify('HTML vrstica kopirana', 'Prilepi pred </body> na RAXDEV strani', 'emerald');
      window.setTimeout(() => setCopiedSnippet(false), 2400);
    } catch {
      onNotify('Clipboard unavailable', undefined, 'neutral');
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(STAGE2_SUPABASE_SQL);
      setCopied(true);
      onNotify(t.stage2.copiedSql, 'Supabase SQL Editor', 'emerald');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      onNotify('Clipboard unavailable', undefined, 'neutral');
    }
  };

  const handleDownloadSql = () => {
    const blob = new Blob([STAGE2_SUPABASE_SQL], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bothq_stage2_schema_and_rpc.sql';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSingleFileHtml = async () => {
    setDownloadingHtml(true);
    try {
      const res = await fetch('/exports/bothq-index.html', { cache: 'no-store' });
      if (!res.ok) {
        onNotify(t.stage2.exportMissingToast, undefined, 'neutral');
        return;
      }
      const htmlText = await res.text();
      if (!htmlText.includes('<!doctype html>') && !htmlText.includes('<!DOCTYPE html>')) {
        onNotify(t.stage2.exportMissingToast, undefined, 'neutral');
        return;
      }
      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'index.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify(t.stage2.exportReadyToast, 'raxdev-apps.github.io/rxhq/index.html', 'emerald');
    } catch {
      onNotify(t.stage2.exportMissingToast, undefined, 'neutral');
    } finally {
      setDownloadingHtml(false);
    }
  };

  const statusRows = [
    {
      label: t.stage2.checkAuth,
      ok: Boolean(health?.signedIn),
      fallbackLabel: t.stage2.signInNeeded,
    },
    {
      label: t.stage2.checkProfiles,
      ok: Boolean(health?.profilesReachable),
      fallbackLabel: health?.signedIn ? t.stage2.pendingSetup : t.stage2.signInNeeded,
    },
    {
      label: t.stage2.checkApprovals,
      ok: Boolean(health?.approvalsReachable),
      fallbackLabel: health?.signedIn ? t.stage2.pendingSetup : t.stage2.signInNeeded,
    },
    {
      label: t.stage2.checkPool,
      ok: Boolean(health?.prizePoolReachable),
      fallbackLabel: t.stage2.pendingSetup,
    },
    {
      label: t.stage2.checkRpc,
      ok: Boolean(health?.rpcVerified),
      fallbackLabel: health?.signedIn ? t.stage2.pendingSetup : t.stage2.signInNeeded,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/78 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="rxhq-modal-frame relative w-full sm:max-w-2xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl overflow-hidden animate-panel-in"
        role="dialog"
        aria-modal="true"
        aria-label={t.stage2.title}
      >
        <RxFrameCorners />
        <div className="rxhq-brass-hairline h-[2px] w-full shrink-0" aria-hidden="true" />

        {/* Illustrated Obsidian & Brass Header Banner */}
        <div className="relative h-[110px] sm:h-[124px] w-full shrink-0 overflow-hidden border-b border-[#D6A85A]/24 bg-[#110E0B]">
          <img
            src={artPocketOsBannerImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80 select-none pointer-events-none"
            draggable={false}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(95deg, rgb(var(--rx-base, 17 14 11) / calc(0.97 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.88 + var(--rx-veil, 0))) 52%, rgb(var(--rx-base, 17 14 11) / calc(0.38 + var(--rx-veil, 0))) 100%)',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full px-5 py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E6BE73] font-semibold">
                RXHQ · PORTAL & DEPLOYMENT
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#FAF6EF] truncate mt-0.5">
                {t.stage2.title}
              </h2>
              <p className="text-xs text-stone-300/90 mt-0.5 truncate">{t.stage2.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#16130F]/90 border border-[#D6A85A]/35 text-stone-300 hover:text-white hover:border-[#E6BE73]/70 transition-colors cursor-pointer shrink-0"
              aria-label={t.inspector.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#110E0B]">
          {/* Authority Mode & Connection Health */}
          <section className="rxhq-obsidian-card rounded-2xl border-[#D6A85A]/28 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 ${
                    syncMode === 'rpc_verified'
                      ? 'text-[#22C55E]'
                      : syncMode === 'basic_live'
                      ? 'text-amber-300'
                      : 'text-stone-400'
                  }`}
                />
                <div>
                  <div className="text-[11px] text-stone-400">{t.stage2.authorityLabel}</div>
                  <div className="text-sm font-semibold text-[#FAF6EF]">
                    {t.stage2.modes[syncMode]}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={runHealthCheck}
                disabled={checking}
                className="min-h-[38px] px-3 rounded-lg bg-[#1A1612] border border-[#D6A85A]/30 hover:border-[#E6BE73]/60 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                {checking ? t.stage2.testing : t.stage2.testConnection}
              </button>
            </div>

            <div className="mt-3 pt-3 border-t border-white/8 text-[11px] font-mono text-stone-400 truncate">
              {SUPABASE_PUBLIC_URL}
            </div>

            <div className="mt-3 divide-y divide-white/6 border-t border-white/8">
              {statusRows.map((row) => (
                <div
                  key={row.label}
                  className="py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-stone-300">{row.label}</span>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      row.ok ? 'text-[#4ADE80]' : 'text-stone-400'
                    }`}
                  >
                    {row.ok ? t.stage2.ready : row.fallbackLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Section 1B: Global Green 3D RXDEV1 + Google Pocket OS Widget */}
          <section className="rxhq-obsidian-card relative rounded-2xl border-emerald-400/32 overflow-hidden">
            <RxFrameCorners sizeClass="w-2.5 h-2.5" />
            <div className="relative h-24 w-full overflow-hidden border-b border-[#D6A85A]/22">
              <img
                src={artPortalHomeImg}
                alt="RAXDEV Portal"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center opacity-75"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(95deg, rgb(var(--rx-base, 17 14 11) / calc(0.96 + var(--rx-veil, 0))) 0%, rgb(var(--rx-base, 17 14 11) / calc(0.7 + var(--rx-veil, 0))) 58%, rgb(var(--rx-base, 17 14 11) / calc(0.3 + var(--rx-veil, 0))) 100%)',
                }}
                aria-hidden="true"
              />
              <div className="relative z-10 h-full px-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-emerald-300 font-semibold">
                    POCKET OS · PORTAL WIDGET
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#FAF6EF] mt-0.5">
                    Globalni Zeleni 3D RXDEV1 + Google Pocket OS
                  </h3>
                </div>
                <FileCode2 className="w-5 h-5 text-[#E6BE73] shrink-0" />
              </div>
            </div>
            <div className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-xs text-stone-300 leading-relaxed min-w-0 flex-1">
                  Ena samostojna datoteka z zaklenjenim zelenim 3D robotkom, Google prijavo, RAXDEV_BRIDGE valutami, slikicami portala in offline pomočnikom za glavno RAXDEV stran ter vse igre.
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyWidgetSnippet}
                    className="min-h-[38px] px-3 rounded-lg bg-[#1A1612] hover:bg-[#241E17] border border-[#D6A85A]/28 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedSnippet ? (
                      <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedSnippet ? 'Kopirano' : 'Kopiraj <script>'}</span>
                  </button>
                  <a
                    href="/exports/rxdev-pocket-os.js"
                    download="rxdev-pocket-os.js"
                    className="min-h-[38px] px-3.5 rounded-lg rxhq-btn-emerald text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>rxdev-pocket-os.js</span>
                  </a>
                </div>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-lg bg-black/80 border border-[#D6A85A]/20 px-3 py-2 font-mono text-[11px] text-emerald-300 select-all">
                {WIDGET_EMBED_SNIPPET}
              </pre>
            </div>
          </section>

          {/* Section 2: GitHub Pages Single-File Export */}
          <section className="rxhq-obsidian-card rounded-2xl border-[#D6A85A]/28 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-[#FAF6EF] flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-[#E6BE73]" />
                  {t.stage2.exportTitle}
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                  {t.stage2.exportSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href="/exports/rxhq-bothq-backup.zip"
                  download="rxhq-bothq-backup.zip"
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#1A1612] hover:bg-[#241E17] border border-[#D6A85A]/30 text-xs font-semibold text-stone-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#E6BE73]" />
                  <span>Backup .zip</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownloadSingleFileHtml}
                  disabled={downloadingHtml}
                  className="min-h-[42px] px-4 rounded-xl rxhq-btn-brass text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  {t.stage2.downloadSingleFile}
                </button>
              </div>
            </div>

            <ol className="mt-3 pt-3 border-t border-white/8 space-y-1.5 text-xs text-stone-300 list-decimal list-inside">
              <li>{t.stage2.exportStep1}</li>
              <li>{t.stage2.exportStep2}</li>
            </ol>

            <div className="mt-3">
              <a
                href="https://raxdev-apps.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6BE73] hover:text-emerald-300 transition-colors"
              >
                <span>raxdev-apps.github.io</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </section>

          {/* Section 1: Anti-Cheat SQL Script */}
          <section className="rxhq-obsidian-card rounded-2xl border-[#D6A85A]/24 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#FAF6EF] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#22C55E]" />
                  {t.stage2.sqlTitle}
                </h3>
                <p className="text-xs text-stone-400 mt-1">{t.stage2.sqlSubtitle}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadSql}
                  className="min-h-[38px] px-3 rounded-lg bg-[#1A1612] hover:bg-[#241E17] border border-[#D6A85A]/24 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t.stage2.downloadSql}
                </button>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="min-h-[38px] px-3.5 rounded-lg rxhq-btn-emerald text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.stage2.copiedSql : t.stage2.copySql}
                </button>
              </div>
            </div>

            <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-black/80 border border-white/8 p-3 font-mono text-[11px] leading-relaxed text-stone-300 select-all">
              {STAGE2_SUPABASE_SQL}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
};
