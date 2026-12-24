/* Nagrade v 💎 (dosežki, liga, Novo mesto): znesek in enkratnost drži strežnik (rx_reward).
   Prevzeta nagrada čaka v vrsti na napravi, dokler je strežnik ne potrdi, zato je prekinjena povezava ne izgubi in ne podvoji. */
type Izid = 'given' | 'already' | 'early' | 'unknown' | 'signin' | 'busy' | 'error';
interface Shop { app?: (id: string) => { reward?: (key: string, round?: number) => Promise<Izid> }; signedIn?: () => boolean }
interface Cakajoca { key: string; round?: number; gems: number }
export const NAGRADE_KEY = 'rxhq_nagrade_v1';
const shop = () => (window as unknown as { RXShop?: Shop }).RXShop;
const beri = (): Cakajoca[] => { try { const a = JSON.parse(localStorage.getItem(NAGRADE_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const pisi = (a: Cakajoca[]) => { try { localStorage.setItem(NAGRADE_KEY, JSON.stringify(a)); } catch { /* brez shrambe */ } };
export const prijavljenVTrgovini = () => Boolean(shop()?.signedIn?.());

let dela = false;
/** Pošlje čakajoče nagrade. dobil dobi samo tiste, ki jih je strežnik pravkar izplačal; stanje 💎 popravi denarnica sama. */
export async function izplacajNagrade(dobil: (gems: number) => void): Promise<void> {
  const a = shop()?.app?.('rxhq');
  if (dela || !a?.reward || !prijavljenVTrgovini()) return;
  dela = true;
  try {
    for (const n of beri()) {
      const r = await a.reward(n.key, n.round);
      if (r === 'given' || r === 'already' || r === 'unknown') pisi(beri().filter((x) => x.key !== n.key || x.round !== n.round));
      if (r === 'given') dobil(n.gems);
      if (r === 'signin' || r === 'error') break;
    }
  } finally { dela = false; }
}
export function dodajNagrado(n: Cakajoca): void {
  const a = beri();
  if (!a.some((x) => x.key === n.key && x.round === n.round)) pisi([...a, n]);
}
