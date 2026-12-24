/** Skupna razlaga ekonomije (portal: assets/rx-cloud/rx-economy.js). Besedila se urejajo samo tam. */
const GUIDE_URL = 'https://raxdev-apps.github.io/assets/rx-cloud/rx-economy.js?v=1';

interface EconomyGuideApi {
  open: (o?: { lang?: 'sl' | 'en'; app?: { sl: string[]; en: string[] } }) => void;
}

const RXHQ_LINES = {
  sl: [
    'Kovnica dela mRX, tudi ko te ni. Sef drži 8 ur.',
    'Z mRX nadgrajuješ pisarne, vas pa gradiš s kockami.',
    'V RX Menjalnici 1.000 mRX zamenjaš za 1 RX in 100 RX za 1 💎.',
    'Na ravni 100 lahko začneš Novo mesto: 300 💎, zlat robotek in 5 % več mRX za vedno.',
    'Zlati zaboj po 5-sekundni reklami prinese material, VIP dron pa po 15 ali 30 sekundah material in energijo za Turbo.',
  ],
  en: [
    'The Mint makes mRX even while you are away. The vault holds 8 hours.',
    'Upgrade offices with mRX and build the village with cubes.',
    'In the RX Exchange 1,000 mRX becomes 1 RX and 100 RX becomes 1 💎.',
    'At level 100 you can start a New city: 300 💎, a golden robot and 5% more mRX forever.',
    'After a 5-second ad the golden crate brings materials; after 15 or 30 seconds the VIP drone brings materials and Turbo energy.',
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
