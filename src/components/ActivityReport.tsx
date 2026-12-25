import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ROBOT_STILLS } from '../three/robotStills';
import { vas } from '../vas/stanje';
import * as G from '../vas/pravila';
import { Ikona } from '../vas/Ikone';
import { Crta, Gumb, Sredina } from '../vas/okna';
import { getAppDisplayName } from '../data/raxdevBrain';
import {
  ACTIVITY_APP_BONUS, ACTIVITY_OPEN_EVENT, ACTIVITY_TIERS, claimActivity, loadActivityReport, objaviPorocilo, startActivityPing, type ActivityReport as Report,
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
  useEffect(() => objaviPorocilo(data), [data]);

  const refresh = useCallback(async () => {
    setState('loading');
    const r = await loadActivityReport();
    setData(r);
    setState(r ? 'idle' : 'error');
  }, []);

  useEffect(() => {
    if (!signedIn) { setData(null); return undefined; }
    void refresh();
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') void loadActivityReport().then((r) => r && setData(r)); }, 120_000), konec = startActivityPing();
    return () => { window.clearInterval(id); konec(); };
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
  const next = ACTIVITY_TIERS.find(([m]) => min < m);
  const plural = (n: number, a: string, b: string, c: string, d: string) => { const h = n % 100; return h === 1 ? a : h === 2 ? b : h === 3 || h === 4 ? c : d; };
  const minutes = sl ? `${min} ${plural(min, 'minuto', 'minuti', 'minute', 'minut')}` : `${min} ${min === 1 ? 'minute' : 'minutes'}`;
  const games = sl ? `${apps.length} ${plural(apps.length, 'aplikaciji', 'aplikacijah', 'aplikacijah', 'aplikacijah')}` : `${apps.length} ${apps.length === 1 ? 'app' : 'apps'}`;

  const L = (a: string, b: string) => (sl ? a : b), stv = (n: number) => G.st(n, lang);
  const korak = ACTIVITY_TIERS.reduce((a, [m], i) => { const od = i ? ACTIVITY_TIERS[i - 1][0] : 0; return min >= m ? i + 1 : min > od ? i + (min - od) / (m - od) : a; }, 0) / ACTIVITY_TIERS.length;
  return <Sredina n={L('Današnje poročilo', 'Today’s report')} p={L('nagrada za igranje', 'the reward for playing')} img={ROBOT_STILLS[vas.pis[5] ? 'manager' : 'scout']} zapri={() => setOpen(false)} zapriIme={L('Zapri', 'Close')}>
    {!signedIn ? <><p>{L('Robotki štejejo, koliko si aktiven v RAXDEV igrah, in ti za to vsak dan dajo mRX. Najprej se prijavi z Google računom.', 'The robots count how active you are in RAXDEV games and pay you mRX for it every day. Sign in with Google first.')}</p><Gumb ime={L('Prijava z Google', 'Sign in with Google')} f={onSignIn} /></> : <>
      <p><strong>{!data && state === 'loading' ? L('Robotki preštevajo …', 'The robots are counting …') : min === 0 ? L('Danes še nimamo zapisane aktivnosti. Odigraj kaj in se vrni po nagrado.', 'No activity recorded today yet. Play something and come back for your reward.') : L(`Danes si bil aktiven ${minutes} v ${games}.`, `You were active for ${minutes} today in ${games}.`)}</strong></p>
      <div className="v-akt"><Crta d={korak} c="#35d07f" /><div>{ACTIVITY_TIERS.map(([m, r]) => <span key={m} className={min >= m ? 'je' : ''}><b>{stv(r)}</b>{m < 60 ? `${m} min` : `${m / 60} h`}</span>)}</div></div>
      <p className="v-m">{next ? L(`Do naslednje nagrade še ${next[0] - min} min. `, `${next[0] - min} min to the next reward. `) : L('Vsaka naslednja ura, v kateri napreduješ, prinese še 50.000 mRX. ', 'Every further hour in which you make progress adds 50,000 mRX. ')}{L(`Vsaka dodatna igra (vsaj 5 min) prinese še ${stv(ACTIVITY_APP_BONUS)} mRX, največ tri na dan.`, `Each extra game (5 min or more) adds ${stv(ACTIVITY_APP_BONUS)} mRX, up to three a day.`)}</p>
      {apps.length > 1 && <ul className="v-igre">{apps.map(([id, m]) => <li key={id}><span>{id === 'rxhq' ? 'RXHQ' : getAppDisplayName(id, lang)}</span><b>{m} min</b></li>)}</ul>}
      {got > 0 && <p role="status"><strong className="zel">{L('Vzeto', 'Taken')}: +{stv(got)} mRX</strong></p>}
      {state === 'error' && <p role="status">{L('Poročila ni bilo mogoče naložiti. Nagrada te počaka, poskusi znova.', 'The report could not load. Your reward will wait, try again.')}</p>}
      {state === 'error' ? <button type="button" className="v-dr" onClick={() => void refresh()}>{L('Poskusi znova', 'Try again')}</button>
        : data && data.open > 0 ? <Gumb zlat on={state !== 'claiming'} f={() => void claim()} ime={L('Vzemi nagrado', 'Take the reward')} cena={<><Ikona k="mrx" c="#5a3c00" />{stv(data.open)}</>} />
          : <button type="button" className="v-dr" onClick={() => setOpen(false)}>{L('V redu', 'OK')}</button>}</>}
  </Sredina>;
};
