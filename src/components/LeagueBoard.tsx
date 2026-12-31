import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../types/bothq';
import { rpcLeagueSync, type LeagueBoardData } from '../services/supabase';

interface LeagueBoardProps {
  lang: Lang;
  isLive: boolean;
  rxp: number;
}

/** Mesečna lestvica samo z resničnimi, prijavljenimi igralci. */
export function LeagueBoard({ lang, isLive, rxp }: LeagueBoardProps) {
  const sl = lang === 'sl';
  const [board, setBoard] = useState<LeagueBoardData | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [editing, setEditing] = useState(false);
  const [nick, setNick] = useState('');
  const rxpRef = useRef(rxp);
  rxpRef.current = rxp;

  const load = useCallback(async (newNick?: string) => {
    setState('loading');
    const res = await rpcLeagueSync(rxpRef.current, newNick);
    if (res) setBoard(res);
    setState(res ? 'idle' : 'error');
    return Boolean(res);
  }, []);

  useEffect(() => {
    if (isLive) void load();
    else setBoard(null);
  }, [isLive, load]);

  const me = board?.rows.find((r) => r.me);
  const nickValid = /^[\p{L}\p{N}_. -]{2,16}$/u.test(nick.trim());

  const L = (a: string, b: string) => (sl ? a : b);
  return <section className="l-tab">
    <h3>{L('Mesečna lestvica', 'Monthly leaderboard')}{board && <em>{L('igralcev', 'players')}: {board.players}</em>}</h3>
    {!isLive && <p>{L('Prijavi se z Google računom (gumb G zgoraj) in uvrsti se na lestvico. Drugi vidijo samo tvoje ime.', 'Sign in with Google (the G button above) to join the leaderboard. Others only see your name.')}</p>}
    {isLive && !board && <p>{state === 'error' ? L('Lestvica trenutno ni na voljo. Poskusi pozneje.', 'The leaderboard is unavailable right now. Try again later.') : L('Nalagam lestvico …', 'Loading the leaderboard …')}</p>}
    {board && <ol>{board.rows.map((r) => <li key={r.rank} className={r.me ? 'jaz' : ''}><b>{r.rank}</b><span>{r.nick}{r.me && L(' (ti)', ' (you)')}</span><em>{r.rxp.toLocaleString('sl-SI')}</em></li>)}</ol>}
    {me && !editing && <button type="button" className="l-vzd" onClick={() => { const c = (window as { RXCloud?: { open?: () => void } }).RXCloud; if (c?.open) c.open(); else { setNick(me.nick); setEditing(true); } }}>{L('Ime izbereš v RX Portalu', 'Choose your name in RX Portal')}</button>}
    {editing && <form onSubmit={async (e) => { e.preventDefault(); if (nickValid && (await load(nick.trim()))) setEditing(false); }}><input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={16} autoFocus aria-label={L('Vzdevek v ligi (2–16 znakov)', 'League nickname (2–16 characters)')} /><button type="submit" disabled={!nickValid || state === 'loading'}>{L('Shrani', 'Save')}</button></form>}
  </section>;
}
