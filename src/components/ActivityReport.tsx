import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ROBOT_STILLS } from '../three/robotStills';
import { vas } from '../vas/stanje';
import { getAppDisplayName } from '../data/raxdevBrain';
import {
  ACTIVITY_APP_BONUS, ACTIVITY_OPEN_EVENT, ACTIVITY_TIERS, claimActivity, loadActivityReport, startActivityPing, type ActivityReport as Report,
} from '../services/activity';
import type { Lang } from '../types/bothq';

interface Props {
  lang: Lang;
  signedIn: boolean;
  /** true, ko igralca ne moti drugo okno: takrat se poročilo s pripravljeno nagrado pokaže samo */
  canPopUp: boolean;
  onReward: (mrx: number) => void;
  onSignIn: () => void;
}

/** Poročilo robotkov: koliko je bil igralec danes aktiven v vseh RAXDEV igrah in koliko mRX dobi za to. */
export const ActivityReport: React.FC<Props> = ({ lang, signedIn, canPopUp, onReward, onSignIn }) => {
  const sl = lang === 'sl';
  const [data, setData] = useState<Report | null>(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'claiming' | 'error'>('idle');
  const [got, setGot] = useState(0);
  const popped = useRef(false);

  const refresh = useCallback(async () => {
    setState('loading');
    const r = await loadActivityReport();
    setData(r);
    setState(r ? 'idle' : 'error');
  }, []);

  useEffect(() => {
    if (!signedIn) { setData(null); return undefined; }
    void refresh();
    return startActivityPing();
  }, [signedIn, refresh]);

  useEffect(() => {
    const show = () => { setGot(0); setOpen(true); if (signedIn) void refresh(); };
    window.addEventListener(ACTIVITY_OPEN_EVENT, show);
    return () => window.removeEventListener(ACTIVITY_OPEN_EVENT, show);
  }, [signedIn, refresh]);

  useEffect(() => {
    if (!popped.current && canPopUp && data && data.open > 0) { popped.current = true; setOpen(true); }
  }, [canPopUp, data]);

  useEffect(() => {
    if (!open) return undefined;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  if (!open) return null;

  const claim = async () => {
    if (state === 'claiming') return;
    setState('claiming');
    const r = await claimActivity(onReward);
    if (!r) { setState('error'); return; }
    setGot(r.got); setData(r); setState('idle');
  };

  const min = data?.today?.minutes ?? 0;
  const apps = Object.entries(data?.today?.apps ?? {}).sort((a, b) => b[1] - a[1]);
  const top = ACTIVITY_TIERS[ACTIVITY_TIERS.length - 1][0];
  const next = ACTIVITY_TIERS.find(([m]) => min < m);
  const plural = (n: number, a: string, b: string, c: string, d: string) => { const h = n % 100; return h === 1 ? a : h === 2 ? b : h === 3 || h === 4 ? c : d; };
  const minutes = sl ? `${min} ${plural(min, 'minuto', 'minuti', 'minute', 'minut')}` : `${min} ${min === 1 ? 'minute' : 'minutes'}`;
  const games = sl ? `${apps.length} ${plural(apps.length, 'aplikaciji', 'aplikacijah', 'aplikacijah', 'aplikacijah')}` : `${apps.length} ${apps.length === 1 ? 'app' : 'apps'}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="w-full max-w-md my-auto rounded-2xl bg-[#0D1017] border border-emerald-400/35 shadow-2xl overflow-hidden animate-panel-in" role="dialog" aria-modal="true" aria-labelledby="akt-h">
        <div className="flex items-center gap-3 pl-5 pr-3 pt-4 pb-3 border-b border-white/8">
          {/* Nagrado izplača Bankir, dokler spi, pa zeleni Mojster */}
          <img src={ROBOT_STILLS[vas.pis[2] ? 'manager' : 'scout']} alt="" className="w-16 h-[76px] object-contain shrink-0" />
          <h2 id="akt-h" className="flex-1 font-display text-lg font-bold text-[#FAF9F5]">{sl ? 'Poročilo robotkov' : 'Your robots’ report'}</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label={sl ? 'Zapri' : 'Close'} className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-neutral-300 hover:text-white hover:bg-white/8 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-neutral-200">
          {!signedIn ? (
            <>
              <p>{sl ? 'Robotki štejejo, koliko si aktiven v RAXDEV igrah, in ti za to vsak dan dajo mRX. Najprej se prijavi z Google računom.' : 'The robots count how active you are in RAXDEV games and pay you mRX for it every day. Sign in with Google first.'}</p>
              <button type="button" onClick={onSignIn} className="w-full min-h-[48px] rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-black font-bold cursor-pointer">{sl ? 'Prijava z Google' : 'Sign in with Google'}</button>
            </>
          ) : (
            <>
              <p className="text-base text-[#FAF9F5]">
                {!data && state === 'loading' ? (sl ? 'Robotki preštevajo …' : 'The robots are counting …')
                  : min === 0 ? (sl ? 'Danes še nimamo zapisane aktivnosti. Odigraj kaj in se vrni po nagrado.' : 'No activity recorded today yet. Play something and come back for your reward.')
                  : sl ? `Danes si bil aktiven ${minutes} v ${games}.` : `You were active for ${minutes} today in ${games}.`}
              </p>

              <div>
                <div className="h-3 rounded-full bg-white/8 overflow-hidden"><div className="h-full rounded-full bg-[#4ADE80]" style={{ width: `${Math.min(100, (Math.sqrt(min) / Math.sqrt(top)) * 100)}%` }} /></div>
                <ul className="mt-3 space-y-1.5">
                  {ACTIVITY_TIERS.map(([m, r]) => (
                    <li key={m} className={`flex items-center justify-between gap-3 ${min >= m ? 'text-[#4ADE80] font-semibold' : 'text-neutral-300'}`}>
                      <span className="inline-flex items-center gap-1.5">{min >= m && <Check className="w-4 h-4" />}{m < 60 ? `${m} min` : `${m / 60} h`}</span>
                      <span className="font-mono tabular-nums">{r.toLocaleString(sl ? 'sl-SI' : 'en-GB', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)} mRX</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-neutral-400">
                  {!next ? (sl ? 'Vsaka naslednja ura, v kateri v igri napreduješ, prinese še 50.000 mRX. ' : 'Every further hour in which you make progress adds 50,000 mRX. ') : ''}{next ? (sl ? `Do naslednje nagrade še ${next[0] - min} min. ` : `${next[0] - min} min to the next reward. `) : ''}
                  {sl ? `Vsaka dodatna igra (vsaj 5 min) prinese še ${ACTIVITY_APP_BONUS.toLocaleString('sl-SI')} mRX, največ tri na dan.` : `Each extra game (5 min or more) adds ${ACTIVITY_APP_BONUS} mRX, up to three a day.`}
                </p>
              </div>

              {apps.length > 0 && (
                <ul className="rounded-xl bg-black/40 border border-white/10 px-4 py-3 space-y-1 max-h-36 overflow-y-auto">
                  {apps.map(([id, m]) => (<li key={id} className="flex justify-between gap-3"><span>{id === 'rxhq' ? 'RXHQ' : getAppDisplayName(id, lang)}</span><span className="font-mono tabular-nums text-neutral-400">{m} min</span></li>))}
                </ul>
              )}

              {got > 0 && <p role="status" className="text-[#4ADE80] font-bold">{sl ? 'Prevzeto' : 'Claimed'}: +{got.toLocaleString(sl ? 'sl-SI' : 'en-GB', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)} mRX</p>}
              {state === 'error' && <p role="status" className="text-amber-300">{sl ? 'Poročila ni bilo mogoče naložiti. Nagrada te počaka, poskusi znova.' : 'The report could not load. Your reward will wait, try again.'}</p>}

              {state === 'error' ? (
                <button type="button" onClick={() => void refresh()} className="w-full min-h-[48px] rounded-xl bg-white/8 hover:bg-white/14 font-bold cursor-pointer">{sl ? 'Poskusi znova' : 'Try again'}</button>
              ) : data && data.open > 0 ? (
                <button type="button" onClick={() => void claim()} disabled={state === 'claiming'} className="w-full min-h-[48px] rounded-xl bg-[#22C55E] hover:bg-[#16A34A] disabled:opacity-60 text-black font-bold cursor-pointer">
                  {sl ? 'Prevzemi' : 'Claim'} {data.open.toLocaleString(sl ? 'sl-SI' : 'en-GB', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)} mRX
                </button>
              ) : (
                <button type="button" onClick={() => setOpen(false)} className="w-full min-h-[48px] rounded-xl bg-white/8 hover:bg-white/14 font-bold cursor-pointer">{sl ? 'V redu' : 'OK'}</button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
