/**
 * Trajni nakupi v RXHQ gredo prek skupnega RXShop (assets/rx-cloud/rx-shop.js): strežnik v enem koraku
 * odšteje RX ali diamante in zapiše lastništvo v Google račun. Cene so v tabeli rx_shop_items (app 'rxhq').
 */
import { RAXDEV_SHOP_ITEMS } from '../data/evolutionAndShop';

export type BuyResult = 'bought' | 'owned' | 'insufficient' | 'unknown' | 'signin' | 'busy' | 'error';
interface ShopApp { owned: (item: string) => boolean; buy: (item: string) => Promise<BuyResult>; onChange: (f: () => void) => void; refresh: () => Promise<boolean>; use?: (item: string) => Promise<BuyResult | 'spent'>; used?: (item: string) => void }

function shop(): ShopApp | null {
  const s = (window as unknown as { RXShop?: { app?: (id: string) => ShopApp } }).RXShop;
  return s && s.app ? s.app('rxhq') : null;
}

export async function buyPermanent(itemId: string): Promise<BuyResult> {
  const s = shop();
  return s ? s.buy(itemId) : 'error';
}

/** Pokliče cb s kupljenimi stvarmi zdaj in ob vsaki spremembi (prijava, nakup na drugi napravi). */
export function watchOwned(cb: (ids: string[]) => void): void {
  const s = shop();
  if (!s) return;
  const pull = () => { const ids = RAXDEV_SHOP_ITEMS.filter((i) => s.owned(i.id)).map((i) => i.id); if (ids.length) cb(ids); };
  s.onChange(pull);
  pull();
  void s.refresh();
}

/** Enkratni pospešek: strežnik odšteje RX, šele nato ga igra podeli. Ponovitev po napaki ne stane še enkrat. */
export async function spendOnce(itemId: string, give: () => void): Promise<BuyResult | 'spent'> {
  const s = shop();
  if (!s?.use || !s.used) return 'error';
  const r = await s.use(itemId);
  if (r === 'spent') { give(); s.used(itemId); }
  return r;
}
