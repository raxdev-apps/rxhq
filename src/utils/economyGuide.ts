/** Skupna razlaga ekonomije (portal: assets/rx-cloud/rx-economy.js). Besedila se urejajo samo tam. */
const GUIDE_URL = 'https://raxdev-apps.github.io/assets/rx-cloud/rx-economy.js?v=1';

interface EconomyGuideApi {
  open: (o?: { lang?: 'sl' | 'en'; app?: { sl: string[]; en: string[] } }) => void;
}

const RXHQ_LINES = {
  sl: [
    'mRX ustvarjajo robotki, proizvodnja in dostave, tudi ko te ni.',
    'Z mRX odklepaš robotke in gradiš pisarne.',
    'V RX Menjalnici (klik na RX zgoraj) mRX pretvoriš v RX in RX v 💎.',
    '1 💎 skrajša gradnjo za 15 minut, v Trgovini pa so še posebni videzi in bonusi.',
    'VIP dron pride le nekajkrat na dan. Diamant prinese po ogledanem oglasu.',
  ],
  en: [
    'Robots, production and deliveries earn mRX, even while you are away.',
    'Spend mRX to unlock robots and build offices.',
    'In the RX Exchange (tap RX at the top) turn mRX into RX and RX into 💎.',
    '1 💎 cuts a build by 15 minutes; the Shop has special looks and boosts.',
    'The VIP drone comes only a few times a day. It brings a diamond after you watch an ad.',
  ],
};

let loading: Promise<void> | null = null;

export function openEconomyGuide(lang: 'sl' | 'en', inRxhq = true): void {
  const w = window as Window & { RXEconomy?: EconomyGuideApi };
  const show = () => w.RXEconomy?.open(inRxhq ? { lang, app: RXHQ_LINES } : { lang });
  if (w.RXEconomy) {
    show();
    return;
  }
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GUIDE_URL;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('rx-economy'));
    document.head.appendChild(s);
  });
  loading.then(show, () => {
    loading = null;
  });
}
