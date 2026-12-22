import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, RefreshCw } from 'lucide-react';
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

  return (
    <section className="rxhq-obsidian-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-bold text-[#FAF6EF]">
            {sl ? 'Mesečna lestvica' : 'Monthly leaderboard'}
          </h3>
          <p className="text-[11px] text-stone-400">
            {board
              ? sl
                ? `${board.month} · igralcev: ${board.players}`
                : `${board.month} · players: ${board.players}`
              : sl
                ? 'Samo resnični igralci'
                : 'Real players only'}
          </p>
        </div>
        {isLive && (
          <button
            type="button"
            onClick={() => void load()}
            aria-label={sl ? 'Osveži lestvico' : 'Refresh leaderboard'}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-stone-300 hover:bg-white/8 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${state === 'loading' ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {!isLive && (
        <p className="rounded-lg bg-black/30 px-3 py-4 text-sm text-stone-300">
          {sl
            ? 'Prijavi se z Google računom (zeleni gumb RX) in uvrsti se na lestvico. Drugi vidijo samo tvoj vzdevek.'
            : 'Sign in with Google (the green RX button) to join the leaderboard. Others only see your nickname.'}
        </p>
      )}
      {isLive && state === 'error' && !board && (
        <p className="rounded-lg bg-black/30 px-3 py-4 text-sm text-stone-300">
          {sl ? 'Lestvica trenutno ni na voljo. Poskusi pozneje.' : 'The leaderboard is unavailable right now. Try again later.'}
        </p>
      )}

      {me && !editing && (
        <button
          type="button"
          onClick={() => {
            setNick(me.nick);
            setEditing(true);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-300 hover:text-emerald-200 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          {sl ? `Vzdevek: ${me.nick} · spremeni` : `Nickname: ${me.nick} · change`}
        </button>
      )}
      {editing && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (nickValid && (await load(nick.trim()))) setEditing(false);
          }}
        >
          <input
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            maxLength={16}
            autoFocus
            aria-label={sl ? 'Vzdevek v ligi (2–16 znakov)' : 'League nickname (2–16 characters)'}
            className="min-w-0 flex-1 rounded-lg border border-white/14 bg-black/40 px-3 text-base sm:text-sm text-white outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={!nickValid || state === 'loading'}
            className="min-h-[40px] rounded-lg rxhq-btn-emerald px-4 text-xs font-bold cursor-pointer disabled:opacity-45"
          >
            {sl ? 'Shrani' : 'Save'}
          </button>
        </form>
      )}

      {board && (
        <ol className="divide-y divide-white/8">
          {board.rows.map((r) => (
            <li
              key={r.rank}
              className={`flex items-center justify-between gap-3 py-2.5 ${
                r.me ? '-mx-2.5 rounded-lg border border-emerald-400/30 bg-emerald-500/12 px-2.5' : ''
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="w-8 font-mono text-xs font-bold tabular-nums text-amber-300">#{r.rank}</span>
                <span className="truncate text-sm text-[#FAF6EF]">
                  {r.nick}
                  {r.me && <span className="ml-2 font-mono text-[10px] text-emerald-400">{sl ? 'TI' : 'YOU'}</span>}
                </span>
              </span>
              <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-violet-300">
                {r.rxp.toLocaleString('sl-SI')} RXP
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
