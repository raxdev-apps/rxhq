/* 1 💎 za prvo prijavo z Googlom, enkrat na račun.
   Potrdilo je zapisano pri Google računu (user_metadata.rx_welcome_v1) in se pred izplačilom vedno prebere sveže s strežnika,
   zato druga naprava ali drug zavihek nagrade ne dobi še enkrat. Strežnik poleg tega omeji zaslužene 💎 na dan. */
import { getSupabaseClient } from './supabase';
import { getRaxdevBridge } from './raxdevBridge';

const FLAG = 'rx_welcome_v1';
interface Local { n: string; paid: boolean }
const keyOf = (uid: string) => `rx_welcome_${uid}`;
const read = (uid: string): Local | null => {
  try { return JSON.parse(localStorage.getItem(keyOf(uid)) || 'null'); } catch { return null; }
};
const write = (uid: string, v: Local): boolean => {
  try { localStorage.setItem(keyOf(uid), JSON.stringify(v)); return true; } catch { return false; }
};
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** RXHQ ima svoje stanje 💎, zato nagrado prišteje sam; drugje jo dobi skupna denarnica. */
const payWallet = () => { getRaxdevBridge().addDelta({ raxDiamonds: 1 }); };

async function claim(uid: string, say: () => void, pay: () => void): Promise<void> {
  const bridge = getRaxdevBridge();
  let mine = read(uid);
  if (mine?.paid) return;
  const auth = getSupabaseClient().auth;
  const flagOf = async (): Promise<string | null | undefined> => {
    const { data, error } = await auth.getUser();
    if (error || data.user?.id !== uid) return undefined; // brez zanesljivega odgovora ne izplačamo
    const f = data.user.user_metadata?.[FLAG];
    return typeof f === 'string' ? f : null;
  };
  let flag = await flagOf();
  if (flag === undefined) return;
  if (flag === null) {
    mine = { n: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`, paid: false };
    if (!write(uid, mine)) return;
    const { error } = await auth.updateUser({ data: { [FLAG]: mine.n } });
    if (error) return;
    flag = await flagOf();
    if (!flag) return;
  }
  if (flag !== mine?.n) {
    write(uid, { n: flag, paid: true }); // nagrado je že dobil drugje
    return;
  }
  // počakamo, da denarnica dobi stanje računa; če je današnja meja 💎 dosežena, poskusimo ob naslednjem obisku
  for (let i = 0; i < 60 && !bridge.getWalletLimits(); i++) await wait(300);
  const left = bridge.getWalletLimits()?.gemsLeftToday ?? 0;
  if (left < 1 || bridge.getUser()?.id !== uid || read(uid)?.paid) return;
  if (!write(uid, { n: flag, paid: true })) return;
  pay();
  say();
}

let running = false;
let started = false;

function toast(): void {
  const en = (document.documentElement.lang || 'sl').toLowerCase().startsWith('en');
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.style.cssText = 'position:fixed;left:50%;top:max(16px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483002;width:max-content;padding:13px 20px;border-radius:20px;background:#15803d;color:#fff;font:700 15px/1.25 "Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 12px 34px #0007;max-width:calc(100vw - 32px);text-align:center';
  el.textContent = en ? '+1 💎 for your first sign-in. Your progress is safe.' : '+1\u00a0💎 za prvo prijavo. Tvoj napredek je na varnem.';
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 5200);
}

/** Zažene se enkrat na stran; nagrado preveri ob vsaki prijavi. */
export function watchWelcomeGem(say: () => void = toast, pay: () => void = payWallet): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  getRaxdevBridge().subscribe((_s, user) => {
    if (!user || running || read(user.id)?.paid) return;
    running = true;
    const job = () => claim(user.id, say, pay).catch(() => undefined);
    void (navigator.locks ? navigator.locks.request('raxdev-welcome', job) : job()).finally(() => {
      window.setTimeout(() => { running = false; }, 60_000);
    });
  });
}
