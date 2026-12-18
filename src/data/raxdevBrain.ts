export type BrainLang = 'sl' | 'en';

export interface RaxdevAppCatalogItem {
  id: string;
  name: string;
  shortDescSl: string;
  shortDescEn: string;
  url: string;
  badge: string;
  accent: string;
  matchTokens: string[];
}

export interface SecretCodeReward {
  code: string;
  rx?: number;
  diamonds?: number;
  energy?: number;
  replySl: string;
  replyEn: string;
}

export interface BrainReply {
  text: string;
  effect?: 'pop3x' | 'vortex';
  rewardCode?: SecretCodeReward;
  openPocketTab?: boolean;
  /** Splošen odgovor (RXHQ info ali pozdrav) — widget najprej vpraša večjo RAXDEV pamet iz /bot-sdk/. */
  generic?: boolean;
}

export const RAXDEV_APP_CATALOG: RaxdevAppCatalogItem[] = [
  {
    id: 'portal',
    name: 'RX Portal',
    shortDescSl: 'Glavna stavba, novice in pregled vseh orodij',
    shortDescEn: 'Main building, news & all tools overview',
    url: 'https://raxdev-apps.github.io/',
    badge: 'HOME',
    accent: '#22c55e',
    matchTokens: ['raxdev-apps.github.io/$', 'index.html'],
  },
  {
    id: 'bothq',
    name: 'RXHQ',
    shortDescSl: '3D pisarne robotkov, proizvodnja RX & liga',
    shortDescEn: '3D robot offices, RX production & league',
    url: 'https://raxdev-apps.github.io/rxhq/',
    badge: '3D HQ',
    accent: '#4ade80',
    matchTokens: ['bothq', 'rxhq', 'localhost', 'run.app'],
  },
  {
    id: 'tools',
    name: 'RAXDEV Orodja',
    shortDescSl: 'Spletna orodja (+⚡ Energija za 2× Turbo)',
    shortDescEn: 'Web tools (+⚡ Energy for 2× Turbo)',
    url: 'https://raxdev-apps.github.io/#apps',
    badge: '+⚡',
    accent: '#38bdf8',
    matchTokens: ['#apps', 'tools', 'calc', 'studio', 'editor'],
  },
  {
    id: 'games',
    name: 'RAXDEV Igre',
    shortDescSl: 'Mini igre za dodatne RX kovance in izzive',
    shortDescEn: 'Mini games for bonus RX coins & challenges',
    url: 'https://raxdev-apps.github.io/#games',
    badge: 'PLAY',
    accent: '#f59e0b',
    matchTokens: ['#games', 'game', 'play', 'arcade'],
  },
];

// 10 Hidden Easter Egg Codes redeemable once each via RXDEV1 chat
export const RXDEV1_SECRET_CODES: Record<string, SecretCodeReward> = {
  RAXDEV: {
    code: 'RAXDEV',
    rx: 100,
    replySl: 'Uradna koda RAXDEV potrjena! Na tvoj račun sem dodal +100 RX kovancev.',
    replyEn: 'Official RAXDEV code verified! Added +100 RX coins to your wallet.',
  },
  ASTRO: {
    code: 'ASTRO',
    rx: 80,
    replySl: 'RX Astro je navdušen! Odklenil si skriti bonus +80 RX.',
    replyEn: 'RX Astro approves! Unlocked hidden bonus +80 RX.',
  },
  KAVA: {
    code: 'KAVA',
    energy: 35,
    rx: 40,
    replySl: 'Sveža skodelica espressa! +35 ⚡ Energije in +40 RX za tvoje pisarne.',
    replyEn: 'Fresh espresso cup! +35 ⚡ Energy and +40 RX for your offices.',
  },
  '3AM': {
    code: '3AM',
    rx: 120,
    replySl: 'Nočna izmena ob 3:00! Ponoči sem našel še +120 RX v skritem predalu.',
    replyEn: '3:00 AM night shift! Found +120 RX during my nightly scout patrol.',
  },
  VRTINEC: {
    code: 'VRTINEC',
    rx: 75,
    replySl: 'Vrtinec kock aktiviran! Užival sem v vrtenju — evo +75 RX!',
    replyEn: 'Cube vortex engaged! That spin felt awesome — here is +75 RX!',
  },
  BOTHQ: {
    code: 'BOTHQ',
    rx: 100,
    energy: 20,
    replySl: 'Dobrodošel v strojnici RXHQ! +100 RX in +20 ⚡ Energije.',
    replyEn: 'Welcome to the RXHQ engine room! +100 RX and +20 ⚡ Energy.',
  },
  ZELENI: {
    code: 'ZELENI',
    rx: 65,
    replySl: 'Zelena je edina prava barva za pomočnika! +65 RX zate.',
    replyEn: 'Emerald green is the best bot color! +65 RX for you.',
  },
  DIAMANT: {
    code: 'DIAMANT',
    diamonds: 2,
    replySl: 'Redka najdba! V trezor sem shranil +2 💎 RAX Diamanta.',
    replyEn: 'Rare find! Stored +2 💎 RAX Diamonds in your vault.',
  },
  POCKETOS: {
    code: 'POCKETOS',
    rx: 90,
    energy: 25,
    replySl: 'Pocket OS sinhroniziran! Prejel si +90 RX in +25 ⚡ Energije.',
    replyEn: 'Pocket OS synced! You received +90 RX and +25 ⚡ Energy.',
  },
  SLOVENIJA: {
    code: 'SLOVENIJA',
    rx: 150,
    diamonds: 1,
    replySl: 'Pozdrav domači ekipi! Skriti paket +150 RX in +1 💎 RAX Diamant je tvoj!',
    replyEn: 'Cheers to the home crew! Secret bundle +150 RX and +1 💎 RAX Diamond unlocked!',
  },
};

export function detectCurrentAppId(href?: string): string {
  const url = (href || (typeof window !== 'undefined' ? window.location.href : '')).toLowerCase();
  if (url.includes('bothq') || url.includes('rxhq') || url.includes('localhost') || url.includes('run.app')) {
    return 'bothq';
  }
  if (url.includes('#games') || url.includes('game') || url.includes('play') || url.includes('arcade')) {
    return 'games';
  }
  if (
    url.includes('#apps') ||
    url.includes('tool') ||
    url.includes('studio') ||
    url.includes('calc') ||
    url.includes('editor')
  ) {
    return 'tools';
  }
  return 'portal';
}

export function getAppDisplayName(appId: string, lang: BrainLang): string {
  const found = RAXDEV_APP_CATALOG.find((a) => a.id === appId);
  if (found) return found.name;
  return lang === 'sl' ? 'RAXDEV Aplikacija' : 'RAXDEV App';
}

export function getContextualQuickActions(
  appId: string,
  lang: BrainLang
): Array<{ label: string; prompt: string }> {
  if (appId === 'bothq') {
    return lang === 'sl'
      ? [
          { label: '⚡ Kako dobim Energijo?', prompt: 'kako dobim energijo' },
          { label: '🕒 Pohod ob 3:00', prompt: 'kaj delas ob 3 zjutraj' },
          { label: '😄 Povej šalo', prompt: 'povej salo' },
        ]
      : [
          { label: '⚡ How to get Energy?', prompt: 'how to get energy' },
          { label: '🕒 3:00 AM Patrol', prompt: 'what do you do at 3am' },
          { label: '😄 Tell a joke', prompt: 'tell me a joke' },
        ];
  }

  if (appId === 'tools') {
    return lang === 'sl'
      ? [
          { label: '⚡ Energija za RXHQ', prompt: 'kako dobim energijo' },
          { label: '💰 Stanje valut', prompt: 'razlozi valute' },
          { label: '🎁 Skrita koda?', prompt: 'namig za kodo' },
        ]
      : [
          { label: '⚡ Energy for RXHQ', prompt: 'how to get energy' },
          { label: '💰 My wallet', prompt: 'explain currencies' },
          { label: '🎁 Secret code?', prompt: 'code hint' },
        ];
  }

  if (appId === 'games') {
    return lang === 'sl'
      ? [
          { label: '🌀 Zavrti vrtinec!', prompt: 'zavrti vrtinec' },
          { label: '😄 Povej šalo', prompt: 'povej salo' },
          { label: '🏢 Odpri RXHQ', prompt: 'kaj je rxhq' },
        ]
      : [
          { label: '🌀 Spin vortex!', prompt: 'spin vortex' },
          { label: '😄 Tell a joke', prompt: 'tell me a joke' },
          { label: '🏢 Open RXHQ', prompt: 'what is rxhq' },
        ];
  }

  return lang === 'sl'
    ? [
        { label: '🎮 Priporoči igro', prompt: 'priporoči mi igro' },
        { label: '🧰 Katere aplikacije?', prompt: 'katere aplikacije imate' },
        { label: '🏢 Kaj je RXHQ?', prompt: 'kaj je rxhq' },
        { label: '💰 Kako dobim RX?', prompt: 'kako dobim rx kovance' },
        { label: '✉️ Naroči projekt', prompt: 'želim naročiti spletno stran' },
        { label: '🎁 Skrita koda?', prompt: 'namig za kodo' },
      ]
    : [
        { label: '🎮 Recommend a game', prompt: 'recommend a game' },
        { label: '🧰 Which apps?', prompt: 'which apps do you have' },
        { label: '🏢 What is RXHQ?', prompt: 'what is rxhq' },
        { label: '💰 How to get RX?', prompt: 'how do i earn rx coins' },
        { label: '✉️ Order a project', prompt: 'i want to order a website' },
        { label: '🎁 Secret code?', prompt: 'code hint' },
      ];
}

const JOKES_SL = [
  'Zakaj robotek v RXHQ vedno pije espresso? Ker brez kave teče samo na 15 FPS!',
  'Kaj reče zeleni RXDEV1, ko najde bug ob 3:00 zjutraj? "Ni bug, to je predčasna funkcija!"',
  'Zakaj se kocke pri meni rade zavrtijo v vrtinec? Ker sem po duši še vedno majhen tornado!',
  'Koliko robotkov je potrebnih za menjavo žarnice? Nobenega — Sparky samo prižge 2× Overdrive!',
];

const JOKES_EN = [
  'Why does RX Astro drink espresso all day? Without coffee I only render at 15 FPS!',
  'What does RXDEV1 say when finding a bug at 3:00 AM? "Not a bug, it is an early feature!"',
  'Why do my cubes love spinning into a vortex? Because deep down I am a tiny green tornado!',
  'How many robots does it take to change a bulb? Zero — we just trigger 2× Overdrive!',
];

let jokeCursor = 0;

export function askRaxdevBrain(
  rawInput: string,
  lang: BrainLang,
  context: {
    appId: string;
    rxCoins: number;
    diamonds: number;
    energy: number;
    seasonalRxp: number;
    signedIn: boolean;
    alreadyRedeemed: string[];
  }
): BrainReply {
  const clean = rawInput.trim();
  const upper = clean.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const lower = clean.toLowerCase();

  // 1. Check 10 Secret Easter Egg Codes
  if (upper && RXDEV1_SECRET_CODES[upper]) {
    const reward = RXDEV1_SECRET_CODES[upper];
    if (context.alreadyRedeemed.includes(reward.code)) {
      return {
        text:
          lang === 'sl'
            ? `Kodo ${reward.code} si že unovčil! Poskusi najti še kakšno drugo skrito besedo.`
            : `You already redeemed ${reward.code}! Try discovering another hidden word.`,
        effect: 'pop3x',
      };
    }
    return {
      text: lang === 'sl' ? reward.replySl : reward.replyEn,
      effect: 'vortex',
      rewardCode: reward,
    };
  }

  // 2. Spin / Vortex command
  if (lower.includes('vrtin') || lower.includes('spin') || lower.includes('vortex') || lower.includes('zavrti')) {
    return {
      text:
        lang === 'sl'
          ? 'Drži se — zaganjam polni 360° vrtinec kock! (Namig: deluje tudi na dvojni klik na mene.)'
          : 'Hold on — launching a full 360° cube vortex! (Tip: double-clicking me triggers this too.)',
      effect: 'vortex',
    };
  }

  // 3. Jokes
  if (lower.includes('sal') || lower.includes('šal') || lower.includes('joke') || lower.includes('vic')) {
    const pool = lang === 'sl' ? JOKES_SL : JOKES_EN;
    const joke = pool[jokeCursor % pool.length];
    jokeCursor += 1;
    return { text: joke, effect: 'pop3x' };
  }

  // 4. Energy / Turbo explanation
  if (lower.includes('energ') || lower.includes('goriv') || lower.includes('turbo') || lower.includes('⚡')) {
    return {
      text:
        lang === 'sl'
          ? `Trenutno imaš ${context.energy} ⚡ Energije. Dobiš jo z obiskom različnih RAXDEV aplikacij (do 3× na dan po +35 ⚡), v RXHQ pa z njo aktiviraš 2× Turbo način!`
          : `You currently have ${context.energy} ⚡ Energy. Earn +35 ⚡ by opening different RAXDEV apps (up to 3×/day), then spend it in RXHQ for 2× Turbo mode!`,
    };
  }

  // 5. 3:00 AM Nightly Scout Patrol
  if (lower.includes('3:00') || lower.includes('3am') || lower.includes('pohod') || lower.includes('pono') || lower.includes('scout')) {
    return {
      text:
        lang === 'sl'
          ? 'Vsako noč ob 03:00 opravim avtomatski pohod po RAXDEV ekosistemu in prinesem svež dnevni izziv, popravke ter ideje za Arhitekta v RXHQ — popolnoma brez stroškov!'
          : 'Every night at 03:00 I patrol the RAXDEV ecosystem and bring back a fresh daily challenge, bugfix ideas, and prompts for the Architect in RXHQ — at 0 € cost!',
    };
  }

  // 6. Currencies & Wallet summary
  if (lower.includes('valut') || lower.includes('rx') || lower.includes('diamant') || lower.includes('denar') || lower.includes('currenc') || lower.includes('wallet')) {
    return {
      text:
        lang === 'sl'
          ? `Tvoje stanje: ${Math.floor(context.rxCoins)} RX · ${context.diamonds} 💎 · ${context.energy} ⚡ · ${Math.floor(context.seasonalRxp)} RXP. RX in 💎 sta trajna, RXP pa se vsakega 1. v mesecu ponastavi za pošteno sezonsko lestvico!`
          : `Your wallet: ${Math.floor(context.rxCoins)} RX · ${context.diamonds} 💎 · ${context.energy} ⚡ · ${Math.floor(context.seasonalRxp)} RXP. RX & 💎 stay forever while RXP resets every 1st of the month!`,
      openPocketTab: true,
    };
  }

  // 7. Google / Sync / Pocket OS
  if (lower.includes('google') || lower.includes('prijav') || lower.includes('sync') || lower.includes('pocket') || lower.includes('oblak')) {
    return {
      text:
        lang === 'sl'
          ? context.signedIn
            ? 'Prijavljen si z Google računom! Tvoji RX kovanci, Diamanti in Energija se samodejno prenašajo med vsemi RAXDEV aplikacijami.'
            : 'Preklopi na zavihek Pocket OS in klikni Google prijava — tako se tvoj napredek varno sinhronizira v oblak (Supabase) in sledi po vseh aplikacijah!'
          : context.signedIn
            ? 'You are signed in with Google! Your RX coins, Diamonds, and Energy sync across every RAXDEV app automatically.'
            : 'Switch to the Pocket OS tab and tap Google Sign-In to sync your wallet and progress across every RAXDEV app via Supabase!',
      openPocketTab: true,
    };
  }

  // 8. Secret code hint
  if (lower.includes('kod') || lower.includes('namig') || lower.includes('hint') || lower.includes('secret') || lower.includes('easter')) {
    const remaining = Object.keys(RXDEV1_SECRET_CODES).length - context.alreadyRedeemed.length;
    return {
      text:
        lang === 'sl'
          ? `V moji bazi je skritih 10 kod (še ${Math.max(0, remaining)} neodkritih). Namig: poskusi vpisati besedo kot je KAVA, VRTINEC ali RAXDEV!`
          : `There are 10 hidden codes in my memory (${Math.max(0, remaining)} left). Hint: try typing KAVA, VRTINEC, or RAXDEV!`,
    };
  }

  // 9. RXHQ info
  if (lower.includes('bothq') || lower.includes('rxhq') || lower.includes('rx hq') || lower.includes('pisarn') || lower.includes('igra') || lower.includes('robot')) {
    return {
      text:
        lang === 'sl'
          ? 'RXHQ je 3D strojnica RAXDEV ekosistema: v njej 6 živih robotkov dela v pisarnah, pije kavo in proizvaja RX kovance za celoten portal. Odpreš ga lahko v zavihku Pocket OS!'
          : 'RXHQ is the 3D engine room of RAXDEV: 6 living robots work in offices, grab espresso, and generate RX coins for the entire portal. Launch it from the Pocket OS tab!',
      openPocketTab: true,
      generic: true,
    };
  }

  // Default warm offline helper greeting
  return {
    text:
      lang === 'sl'
        ? `Živjo! Sem zeleni RXDEV1 — tvoj stalni offline pomočnik na vseh RAXDEV straneh. Vprašaj me o Energiji ⚡, valutah, Google prijavi, nočnem pohodu ob 3:00 ali vpiši skrito kodo!`
        : `Hi! I am green RXDEV1 — your permanent offline helper across all RAXDEV apps. Ask me about Energy ⚡, currencies, Google sync, my 3:00 AM patrol, or enter a secret code!`,
    generic: true,
  };
}
