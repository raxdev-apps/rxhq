export type BrainLang = 'sl' | 'en';
export type RaxdevAppCategory = 'portal' | 'igre' | 'programi' | 'zabava';
export type RaxdevAppStatus = 'live' | 'soon';

export interface RaxdevAppCatalogItem {
  id: string;
  name: string;
  shortDescSl: string;
  shortDescEn: string;
  url: string;
  badge: string;
  accent: string;
  category: RaxdevAppCategory;
  status: RaxdevAppStatus;
  matchTokens: string[];
  keywords?: string[];
}

export interface SecretCodeReward {
  code: string;
  mRx?: number;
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
  recommendedApps?: RaxdevAppCatalogItem[];
  /** Splošen odgovor (RXHQ info ali pozdrav) — widget najprej vpraša večjo RAXDEV pamet iz /bot-sdk/. */
  generic?: boolean;
}

const PORTAL_ORIGIN = 'https://raxdev-apps.github.io';
const CATALOG_CACHE_KEY = 'raxdev_live_catalog_v2';
const CATALOG_CACHE_TTL_MS = 60 * 60 * 1000; // 1 ura

export const RAXDEV_APP_CATALOG: RaxdevAppCatalogItem[] = [
  {
    id: 'portal',
    name: 'RX Portal',
    shortDescSl: 'Glavna stran RAXDEV, projekti in naročilo po meri',
    shortDescEn: 'Official RAXDEV hub, projects & custom builds',
    url: `${PORTAL_ORIGIN}/`,
    badge: 'PORTAL',
    accent: '#22c55e',
    category: 'portal',
    status: 'live',
    matchTokens: ['raxdev-apps.github.io/$', 'raxdev-apps.github.io/index.html'],
    keywords: ['portal', 'raxdev', 'stran', 'naroči', 'naroci', 'storitev', 'website'],
  },
  {
    id: 'bothq',
    name: 'RXHQ',
    shortDescSl: '3D pisarna RAXDEV s 6 AI robotki, proizvodnjo mRX/RX in ligo',
    shortDescEn: '3D RAXDEV office with 6 AI robots, mRX/RX production & league',
    url: `${PORTAL_ORIGIN}/rxhq/`,
    badge: '3D HQ',
    accent: '#4ade80',
    category: 'igre',
    status: 'live',
    matchTokens: ['/rxhq', '/bothq', 'bothq', 'rxhq', 'localhost', 'run.app'],
    keywords: ['rxhq', 'bothq', 'pisarna', 'robot', 'hq'],
  },
  {
    id: 'casino-tycoon',
    name: 'Casino Tycoon',
    shortDescSl: 'Od treh avtomatov do velikega Las Vegas resorta s hotelom',
    shortDescEn: 'Build your own casino resort empire from three slot machines',
    url: `${PORTAL_ORIGIN}/casino-tycoon/`,
    badge: 'IGRA',
    accent: '#46c98b',
    category: 'igre',
    status: 'live',
    matchTokens: ['/casino-tycoon'],
    keywords: ['casino', 'tycoon', 'resort', 'hotel', 'avtomat', 'igralnic'],
  },
  {
    id: 'ratescape',
    name: 'Ratescape',
    shortDescSl: 'Družabna igra o denarju in finančni svobodi za 1–4 igralce',
    shortDescEn: 'Financial literacy board game to escape the rat race (1–4 players)',
    url: `${PORTAL_ORIGIN}/ratescape/`,
    badge: 'IGRA',
    accent: '#46c98b',
    category: 'igre',
    status: 'live',
    matchTokens: ['/ratescape/'],
    keywords: ['ratescape', 'podgan', 'rat race', 'družabn', 'druzabn', 'finančn', 'financn', 'denar', 'pasivn'],
  },
  {
    id: 'ratescape-academy',
    name: 'Ratescape Academy',
    shortDescSl: 'Finančna akademija, Deal ROI laboratorij in kalkulator svobode',
    shortDescEn: 'Financial academy, cash-flow tracker & Deal ROI lab',
    url: `${PORTAL_ORIGIN}/ratescapeacademy/`,
    badge: 'ORODJE',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/ratescapeacademy', 'ratescape-academy'],
    keywords: ['akademij', 'academy', 'roi', 'cashflow', 'denarni tok', 'investic', 'učenje', 'ucenje'],
  },
  {
    id: 'life-path',
    name: 'Life Path',
    shortDescSl: 'Simulacija življenja in kariere od 15. leta do finančne svobode',
    shortDescEn: 'Warm life-and-money simulation from age 15 to financial freedom',
    url: `${PORTAL_ORIGIN}/lifepath/`,
    badge: 'IGRA',
    accent: '#46c98b',
    category: 'igre',
    status: 'live',
    matchTokens: ['/lifepath', 'life-path'],
    keywords: ['life path', 'lifepath', 'življenj', 'zivljenj', 'karier', 'simulacij'],
  },
  {
    id: 'rakagame',
    name: 'RAKAGAME',
    shortDescSl: '4 3D igre v enem salonu: pikado, šah, biljard in golf',
    shortDescEn: '4-in-1 3D lounge: roulette darts, wizard chess, pool & golf',
    url: `${PORTAL_ORIGIN}/rakagame/`,
    badge: '3D 4v1',
    accent: '#46c98b',
    category: 'igre',
    status: 'live',
    matchTokens: ['/rakagame'],
    keywords: ['rakagame', 'šah', 'sah', 'chess', 'pikado', 'darts', 'biljard', 'pool', 'golf'],
  },
  {
    id: 'cutreceipt',
    name: 'CutReceipt',
    shortDescSl: 'Razrežite račun iz fotografije in vsak dobi SEPA QR za plačilo',
    shortDescEn: 'Split restaurant & shop bills from a photo with SEPA payment QR',
    url: `${PORTAL_ORIGIN}/cutreceipt/`,
    badge: 'ORODJE',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/cutreceipt'],
    keywords: ['cutreceipt', 'račun', 'racun', 'razdeli', 'restavracij', 'sepa', 'bill', 'receipt', 'split'],
  },
  {
    id: 'cleanscan-studio',
    name: 'CleanScan',
    shortDescSl: 'Skenirajte sestavine s kamero za takojšen OK / NOT OK pregled',
    shortDescEn: 'Scan product ingredients with your camera for instant allergen checks',
    url: `${PORTAL_ORIGIN}/CleanScan/`,
    badge: 'ORODJE',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/cleanscan'],
    keywords: ['cleanscan', 'sestavin', 'alergen', 'aditiv', 'skenir', 'kamer', 'hrana', 'ingredient', 'allergen'],
  },
  {
    id: 'chefdice',
    name: 'ChefDice',
    shortDescSl: 'Povej, kaj imaš doma, vrzi kocke in dobi recept v 10 sekundah',
    shortDescEn: 'Suggests what to cook from ingredients you have in 10 seconds',
    url: `${PORTAL_ORIGIN}/chefdice/`,
    badge: 'ORODJE',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/chefdice'],
    keywords: ['chefdice', 'kuh', 'recept', 'kosilo', 'večerj', 'vecerj', 'jesti', 'cook', 'recipe', 'food'],
  },
  {
    id: 'welcomi360',
    name: 'Welcomi360',
    shortDescSl: '360° digitalna recepcija za apartmaje, sobe in hotele (7 jezikov)',
    shortDescEn: '360° digital reception for holiday rentals, rooms & hotels',
    url: `${PORTAL_ORIGIN}/welcomi360/`,
    badge: '360°',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/welcomi360'],
    keywords: ['welcomi', 'apartma', 'hotel', 'soba', 'gost', 'recepcij', 'booking', 'airbnb', 'rental'],
  },
  {
    id: 'dailyfold',
    name: 'DailyFold',
    shortDescSl: 'Dnevni nogometni tiket (2–3 nizke kvote) s tržnim modelom',
    shortDescEn: 'Daily football accumulator ticket (2–3 low-odds picks) & score',
    url: `${PORTAL_ORIGIN}/dailyfold/`,
    badge: 'SPORT',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/dailyfold'],
    keywords: ['dailyfold', 'tiket', 'listek', 'nogomet', 'stave', 'kvot', 'accumulator', 'football', 'bet'],
  },
  {
    id: 'edge1x2',
    name: 'Edge 1X2',
    shortDescSl: 'Statistični 1X2 in dvojna priložnost skener z Edge Scorom',
    shortDescEn: 'Statistical 1X2 & Double Chance value scanner with Edge Score',
    url: `${PORTAL_ORIGIN}/edge1x2/`,
    badge: 'SPORT',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/edge1x2'],
    keywords: ['edge1x2', '1x2', 'skener', 'stav', 'nogomet', 'odds', 'bookmaker', 'value'],
  },
  {
    id: 'goalcompound',
    name: 'GoalCompound',
    shortDescSl: 'Disciplinirane stave na gole s Poisson modelom in 1R vložkom',
    shortDescEn: 'Disciplined single goal bets with Poisson model & 1R bankroll',
    url: `${PORTAL_ORIGIN}/goalcompound/`,
    badge: 'SPORT',
    accent: '#5b9df5',
    category: 'programi',
    status: 'live',
    matchTokens: ['/goalcompound'],
    keywords: ['goalcompound', 'goli', 'gole', 'poisson', 'bankroll', 'nogomet', 'goal'],
  },
  {
    id: 'looloot',
    name: 'LooLoot',
    shortDescSl: 'Koliko zaslužite na stranišču med plačanim delovnim časom',
    shortDescEn: 'Fun live earnings meter for paid toilet breaks + 29 achievements',
    url: `${PORTAL_ORIGIN}/looloot/`,
    badge: 'ZABAVA',
    accent: '#e8c547',
    category: 'zabava',
    status: 'live',
    matchTokens: ['/looloot'],
    keywords: ['looloot', 'wc', 'stranišč', 'stranisc', 'toilet', 'smešn', 'smesn', 'zabav'],
  },
  {
    id: 'mavricni-prijatelji',
    name: 'Mavrični prijatelji',
    shortDescSl: '10 zvočnih zgodbic, pobarvanke in družabna igra za otroke',
    shortDescEn: '10 audio stories, colouring pages & board game for young kids',
    url: `${PORTAL_ORIGIN}/rainbowfriends/`,
    badge: 'OTROCI',
    accent: '#e8c547',
    category: 'zabava',
    status: 'live',
    matchTokens: ['/rainbowfriends', 'mavricni-prijatelji'],
    keywords: ['mavrič', 'mavric', 'otrok', 'otroš', 'zgodbic', 'pobarvank', 'kids', 'stories', 'rainbow'],
  },
  {
    id: 'recovr',
    name: 'Recovr',
    shortDescSl: 'Regeneracija po treningu, obroki po meri in asistentka Maria',
    shortDescEn: 'Post-workout recovery, custom meals & rest protocol',
    url: `${PORTAL_ORIGIN}/izdelki/recovr/`,
    badge: 'KMALU',
    accent: '#94a3b8',
    category: 'programi',
    status: 'soon',
    matchTokens: ['/recovr'],
    keywords: ['recovr', 'trening', 'regeneracij', 'šport', 'fitnes', 'workout', 'recovery'],
  },
  {
    id: 'breath',
    name: 'Breath',
    shortDescSl: 'Dihalne vaje in štetje časa brez cigaret z nivoji za pljuča',
    shortDescEn: 'Breathing exercises & smoke-free tracker with lung milestones',
    url: `${PORTAL_ORIGIN}/izdelki/breath/`,
    badge: 'KMALU',
    accent: '#94a3b8',
    category: 'programi',
    status: 'soon',
    matchTokens: ['/breath'],
    keywords: ['breath', 'dih', 'cigaret', 'kajenj', 'pljuč', 'smoke', 'breathing'],
  },
];

let liveCatalogCache: RaxdevAppCatalogItem[] | null = null;
let liveCatalogPromise: Promise<RaxdevAppCatalogItem[]> | null = null;

function resolveCatalogUrl(rawPath: string | undefined, id: string, status: RaxdevAppStatus): string {
  if (status === 'soon') return `${PORTAL_ORIGIN}/izdelki/${id}/`;
  if (!rawPath) return `${PORTAL_ORIGIN}/izdelki/${id}/`;
  if (/^https?:\/\//i.test(rawPath)) return rawPath;
  return `${PORTAL_ORIGIN}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
}

function mapCategory(cat: unknown): RaxdevAppCategory {
  if (cat === 'igre' || cat === 'programi' || cat === 'zabava') return cat;
  return 'programi';
}

function badgeForProject(type: unknown, status: RaxdevAppStatus): string {
  if (status === 'soon') return 'KMALU';
  if (type === 'game') return 'IGRA';
  if (type === 'fun') return 'ZABAVA';
  return 'ORODJE';
}

function accentForProject(type: unknown, status: RaxdevAppStatus): string {
  if (status === 'soon') return '#94a3b8';
  if (type === 'game') return '#46c98b';
  if (type === 'fun') return '#e8c547';
  return '#5b9df5';
}

function mergeCatalogWithRemote(remoteProjects: Array<Record<string, any>>): RaxdevAppCatalogItem[] {
  const byId = new Map<string, RaxdevAppCatalogItem>();
  for (const item of RAXDEV_APP_CATALOG) {
    byId.set(item.id, { ...item });
  }

  for (const raw of remoteProjects) {
    const rawId = typeof raw?.id === 'string' ? raw.id.trim() : '';
    if (!rawId) continue;
    const mappedId = rawId === 'rxhq' ? 'bothq' : rawId;
    const status: RaxdevAppStatus = raw.status === 'soon' ? 'soon' : 'live';
    const existing = byId.get(mappedId);
    const name =
      (typeof raw.name === 'string' ? raw.name : raw.name?.sl || raw.name?.en) ||
      existing?.name ||
      rawId;
    const descSl =
      (typeof raw.desc === 'string' ? raw.desc : raw.desc?.sl) ||
      existing?.shortDescSl ||
      '';
    const descEn =
      (typeof raw.desc === 'string' ? raw.desc : raw.desc?.en) ||
      existing?.shortDescEn ||
      descSl;
    const url = resolveCatalogUrl(typeof raw.path === 'string' ? raw.path : undefined, rawId, status);

    if (existing) {
      byId.set(mappedId, {
        ...existing,
        name,
        shortDescSl: descSl.length > 96 ? `${descSl.slice(0, 93).trimEnd()}…` : descSl,
        shortDescEn: descEn.length > 96 ? `${descEn.slice(0, 93).trimEnd()}…` : descEn,
        url,
        status,
        // aplikacija, ki je bila »KMALU«, dobi ob objavi pravo oznako
        ...(existing.status === status ? {} : { badge: badgeForProject(raw.type, status), accent: accentForProject(raw.type, status) }),
      });
    } else {
      const slugToken = `/${rawId.toLowerCase()}`;
      byId.set(mappedId, {
        id: mappedId,
        name,
        shortDescSl: descSl.length > 96 ? `${descSl.slice(0, 93).trimEnd()}…` : descSl,
        shortDescEn: descEn.length > 96 ? `${descEn.slice(0, 93).trimEnd()}…` : descEn,
        url,
        badge: badgeForProject(raw.type, status),
        accent: accentForProject(raw.type, status),
        category: mapCategory(raw.category),
        status,
        matchTokens: [slugToken],
        keywords: [rawId.toLowerCase(), name.toLowerCase()],
      });
    }
  }

  return Array.from(byId.values());
}

/** Vrne trenutno najbolj svež katalog (takoj vgrajeni + po potrebi dopolnjeni iz živega catalog.json). */
export function getActiveRaxdevCatalog(): RaxdevAppCatalogItem[] {
  return liveCatalogCache ?? RAXDEV_APP_CATALOG;
}

/** Ne-blokirajoče prenese svež /catalog.json s portala (z 1-urnim predpomnilnikom v sessionStorage). */
export function fetchLiveRaxdevCatalog(): Promise<RaxdevAppCatalogItem[]> {
  if (liveCatalogCache) return Promise.resolve(liveCatalogCache);
  if (liveCatalogPromise) return liveCatalogPromise;

  if (typeof window !== 'undefined') {
    try {
      const cachedRaw = window.sessionStorage.getItem(CATALOG_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as { ts?: number; items?: RaxdevAppCatalogItem[] };
        if (
          parsed &&
          typeof parsed.ts === 'number' &&
          Date.now() - parsed.ts < CATALOG_CACHE_TTL_MS &&
          Array.isArray(parsed.items) &&
          parsed.items.length >= RAXDEV_APP_CATALOG.length
        ) {
          liveCatalogCache = parsed.items;
          return Promise.resolve(liveCatalogCache);
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  liveCatalogPromise = fetch(`${PORTAL_ORIGIN}/catalog.json`, { cache: 'default' })
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      if (json && Array.isArray(json.projects)) {
        const merged = mergeCatalogWithRemote(json.projects);
        liveCatalogCache = merged;
        try {
          window.sessionStorage.setItem(
            CATALOG_CACHE_KEY,
            JSON.stringify({ ts: Date.now(), items: merged })
          );
        } catch {
          // ignore storage errors
        }
        return merged;
      }
      return RAXDEV_APP_CATALOG;
    })
    .catch(() => RAXDEV_APP_CATALOG);

  return liveCatalogPromise;
}

// 10 Hidden Easter Egg Codes redeemable once each via RXDEV1 chat
export const RXDEV1_SECRET_CODES: Record<string, SecretCodeReward> = {
  RAXDEV: {
    code: 'RAXDEV',
    mRx: 250,
    rx: 1,
    replySl: 'Uradna koda RAXDEV potrjena! Dodal sem +250 mRX in +1 redki RX na tvoj račun.',
    replyEn: 'Official RAXDEV code verified! Added +250 mRX and +1 scarce RX to your wallet.',
  },
  ASTRO: {
    code: 'ASTRO',
    mRx: 200,
    replySl: 'RX Astro je navdušen! Odklenil si skriti bonus +200 mRX.',
    replyEn: 'RX Astro approves! Unlocked hidden bonus +200 mRX.',
  },
  KAVA: {
    code: 'KAVA',
    energy: 35,
    mRx: 150,
    replySl: 'Sveža skodelica espressa! +35 ⚡ Energije in +150 mRX za tvoje pisarne.',
    replyEn: 'Fresh espresso cup! +35 ⚡ Energy and +150 mRX for your offices.',
  },
  '3AM': {
    code: '3AM',
    mRx: 300,
    replySl: 'Nočna izmena ob 3:00! Ponoči sem našel še +300 mRX v skritem predalu.',
    replyEn: '3:00 AM night shift! Found +300 mRX during my nightly scout patrol.',
  },
  VRTINEC: {
    code: 'VRTINEC',
    mRx: 180,
    replySl: 'Vrtinec kock aktiviran! Užival sem v vrtenju — evo +180 mRX!',
    replyEn: 'Cube vortex engaged! That spin felt awesome — here is +180 mRX!',
  },
  BOTHQ: {
    code: 'BOTHQ',
    mRx: 250,
    energy: 20,
    replySl: 'Dobrodošel v strojnici RXHQ! +250 mRX in +20 ⚡ Energije.',
    replyEn: 'Welcome to the RXHQ engine room! +250 mRX and +20 ⚡ Energy.',
  },
  ZELENI: {
    code: 'ZELENI',
    mRx: 160,
    replySl: 'Zelena je edina prava barva za pomočnika! +160 mRX zate.',
    replyEn: 'Emerald green is the best bot color! +160 mRX for you.',
  },
  DIAMANT: {
    code: 'DIAMANT',
    rx: 100,
    replySl: 'Redka najdba! V trezor sem shranil +100 RX, kar je ravno dovolj za 1 💎.',
    replyEn: 'Rare find! Stored +100 RX in your vault, exactly enough for 1 💎.',
  },
  POCKETOS: {
    code: 'POCKETOS',
    mRx: 220,
    energy: 25,
    replySl: 'Pocket OS sinhroniziran! Prejel si +220 mRX in +25 ⚡ Energije.',
    replyEn: 'Pocket OS synced! You received +220 mRX and +25 ⚡ Energy.',
  },
  SLOVENIJA: {
    code: 'SLOVENIJA',
    mRx: 400,
    rx: 1,
    replySl: 'Pozdrav domači ekipi! Skriti paket +400 mRX in +1 redki RX je tvoj!',
    replyEn: 'Cheers to the home crew! Secret bundle +400 mRX & +1 scarce RX unlocked!',
  },
};

export function detectCurrentAppId(href?: string): string {
  const url = (href || (typeof window !== 'undefined' ? window.location.href : '')).toLowerCase();
  const catalog = getActiveRaxdevCatalog();
  for (const app of catalog) {
    if (app.id === 'portal') continue;
    if (app.matchTokens.some((tok) => url.includes(tok.toLowerCase()))) {
      return app.id;
    }
  }
  return 'portal';
}

export function getAppDisplayName(appId: string, lang: BrainLang): string {
  const found = getActiveRaxdevCatalog().find((a) => a.id === appId);
  if (found) return found.name;
  // igra v izdelavi še ni v katalogu: pokažemo vsaj njeno ime iz oznake
  if (appId) return appId.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return lang === 'sl' ? 'RAXDEV Aplikacija' : 'RAXDEV App';
}

export function findRecommendedApps(query: string, limit = 3): RaxdevAppCatalogItem[] {
  const lower = query.toLowerCase();
  const catalog = getActiveRaxdevCatalog().filter((a) => a.id !== 'portal' && a.status === 'live');
  const scored: Array<{ app: RaxdevAppCatalogItem; score: number }> = [];

  for (const app of catalog) {
    let score = 0;
    if (lower.includes(app.name.toLowerCase()) || lower.includes(app.id.toLowerCase())) {
      score += 5;
    }
    if (app.keywords) {
      for (const kw of app.keywords) {
        if (lower.includes(kw)) score += 3;
      }
    }
    if (score > 0) scored.push({ app, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.app);
}

export function getContextualQuickActions(
  appId: string,
  lang: BrainLang
): Array<{ label: string; prompt: string }> {
  if (appId === 'bothq') {
    return lang === 'sl'
      ? [
          { label: '⚡ Kako dobim Energijo?', prompt: 'kako dobim energijo' },
          { label: '🎮 Priporoči RAXDEV igro', prompt: 'priporoči mi igro' },
          { label: '🧰 Vse aplikacije', prompt: 'katere aplikacije imate' },
          { label: '😄 Povej šalo', prompt: 'povej salo' },
        ]
      : [
          { label: '⚡ How to get Energy?', prompt: 'how to get energy' },
          { label: '🎮 Recommend a game', prompt: 'recommend a game' },
          { label: '🧰 All apps', prompt: 'which apps do you have' },
          { label: '😄 Tell a joke', prompt: 'tell me a joke' },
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
    mRxCoins?: number;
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
          ? `Trenutno imaš ${context.energy} ⚡ Energije. Dobiš jo z obiskom različnih RAXDEV aplikacij v zavihku Aplikacije (do 3× na dan po +35 ⚡), v RXHQ pa z njo aktiviraš 2× Turbo način!`
          : `You currently have ${context.energy} ⚡ Energy. Earn +35 ⚡ by opening different RAXDEV apps in the Apps tab (up to 3×/day), then spend it in RXHQ for 2× Turbo mode!`,
      openPocketTab: true,
    };
  }

  // 5. 3:00 AM Nightly Scout Patrol
  if (lower.includes('3:00') || lower.includes('3am') || lower.includes('pohod') || lower.includes('pono') || lower.includes('scout')) {
    return {
      text:
        lang === 'sl'
          ? 'Vsako noč ob 03:00 opravim avtomatski pohod po RAXDEV ekosistemu in prinesem svež dnevni izziv, popravke ter ideje za Arhitekta v RXHQ — popolnoma brez stroškov!'
          : 'Every night at 03:00 I patrol the RAXDEV ecosystem and bring back a fresh daily challenge, bugfix ideas, and prompts for the Architect in RXHQ — completely free!',
    };
  }

  // 6. Currencies & Wallet summary (Economy 2.0: mRX + scarce RX)
  if (lower.includes('valut') || lower.includes('rx kovanc') || lower.includes('mrx') || lower.includes('diamant') || lower.includes('denar') || lower.includes('currenc') || lower.includes('wallet')) {
    const mrxPart =
      typeof context.mRxCoins === 'number'
        ? `${Math.floor(context.mRxCoins).toLocaleString('en-US')} mRX · `
        : '';
    return {
      text:
        lang === 'sl'
          ? `Tvoje stanje: ${mrxPart}${Number(context.rxCoins).toLocaleString('en-US', { maximumFractionDigits: 1 })} redkih RX · ${context.diamonds} 💎 · ${context.energy} ⚡. Delovne mRX pretvarjaš v redke RX po fiksnem tečaju 1.000 mRX = 1 RX; v Trgovini veljajo samo redki RX in 💎!`
          : `Your wallet: ${mrxPart}${Number(context.rxCoins).toLocaleString('en-US', { maximumFractionDigits: 1 })} scarce RX · ${context.diamonds} 💎 · ${context.energy} ⚡. Convert working mRX into scarce RX at 1,000 mRX = 1 RX; Shop items require scarce RX or 💎!`,
      openPocketTab: true,
    };
  }

  // 7. Google / Sync / Pocket OS
  if (lower.includes('google') || lower.includes('prijav') || lower.includes('sync') || lower.includes('pocket') || lower.includes('oblak')) {
    return {
      text:
        lang === 'sl'
          ? context.signedIn
            ? 'Prijavljen si z Google računom! Tvoji RX kovanci, Diamanti in Energija se samodejno prenašajo med vsemi 15 živimi RAXDEV aplikacijami.'
            : 'Preklopi na zavihek Aplikacije in klikni Google prijava — tako se tvoj napredek varno sinhronizira v oblak (Supabase) po celotnem RAXDEV portalu!'
          : context.signedIn
            ? 'You are signed in with Google! Your RX coins, Diamonds, and Energy sync across all 15 live RAXDEV apps automatically.'
            : 'Switch to the Apps tab and tap Google Sign-In to sync your wallet and progress across the entire RAXDEV portal!',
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

  // 9. Recommend games / list all apps
  if (lower.includes('priporoči mi igro') || lower.includes('priporoci mi igro') || lower.includes('recommend a game')) {
    const games = getActiveRaxdevCatalog().filter((a) => a.category === 'igre' && a.status === 'live' && a.id !== context.appId);
    const pick = games.slice(0, 4);
    const names = pick.map((g) => g.name).join(', ');
    return {
      text:
        lang === 'sl'
          ? `V RAXDEV zbirki imamo več odličnih iger brez reklam: ${names}. Vsak obisk nove aplikacije ti prinese tudi +35 ⚡ Energije za RXHQ!`
          : `The RAXDEV collection has several ad-free browser games: ${names}. Visiting a new app also awards +35 ⚡ Energy for RXHQ!`,
      recommendedApps: pick,
      openPocketTab: true,
    };
  }

  if (lower.includes('katere aplikacije') || lower.includes('vse aplikacije') || lower.includes('which apps') || lower.includes('all apps')) {
    const liveApps = getActiveRaxdevCatalog().filter((a) => a.id !== 'portal' && a.status === 'live');
    const featured = liveApps.filter((a) => a.id !== context.appId).slice(0, 4);
    return {
      text:
        lang === 'sl'
          ? `V ekosistemu RAXDEV je trenutno ${liveApps.length} živih aplikacij in iger (od ChefDice in CutReceipt do Casino Tycoon, Ratescape, RAKAGAME in Welcomi360). Vse najdeš v zavihku Aplikacije!`
          : `The RAXDEV ecosystem currently has ${liveApps.length} live apps and games (from ChefDice and CutReceipt to Casino Tycoon, Ratescape, RAKAGAME, and Welcomi360). Browse all of them in the Apps tab!`,
      recommendedApps: featured,
      openPocketTab: true,
    };
  }

  // 10. Smart topic-to-app recommendation (cooking, bills, allergens, kids, sports, hotels, etc.)
  const matchedApps = findRecommendedApps(clean, 3).filter((a) => a.id !== context.appId);
  if (matchedApps.length > 0 && !lower.includes('rxhq') && !lower.includes('bothq')) {
    const listText = matchedApps
      .map((a) => `• ${a.name} — ${lang === 'sl' ? a.shortDescSl : a.shortDescEn}`)
      .join('\n');
    return {
      text:
        lang === 'sl'
          ? `Za to imamo v RAXDEV ekosistemu pravo aplikacijo:\n${listText}`
          : `We have the right RAXDEV app for that:\n${listText}`,
      recommendedApps: matchedApps,
      openPocketTab: true,
    };
  }

  // 11. RXHQ info
  if (lower.includes('bothq') || lower.includes('rxhq') || lower.includes('rx hq') || lower.includes('pisarn') || lower.includes('robot')) {
    return {
      text:
        lang === 'sl'
          ? 'RXHQ je 3D strojnica RAXDEV ekosistema: v njej 6 živih robotkov dela v pisarnah, pije kavo in proizvaja RX kovance za celoten portal. Odpreš ga lahko v zavihku Aplikacije!'
          : 'RXHQ is the 3D engine room of RAXDEV: 6 living robots work in offices, grab espresso, and generate RX coins for the entire portal. Launch it from the Apps tab!',
      openPocketTab: true,
    };
  }

  // Default warm offline helper greeting
  return {
    text:
      lang === 'sl'
        ? 'Živjo! Sem zeleni RXDEV1 — tvoj stalni pomočnik vseh 17 RAXDEV aplikacij. Vprašaj me za priporočilo igre ali orodja, o Energiji ⚡, valutah ali vpiši skrito kodo!'
        : 'Hi! I am green RXDEV1 — your permanent helper across all 17 RAXDEV apps. Ask me to recommend a game or tool, explain Energy ⚡ or currencies, or enter a secret code!',
    generic: true,
  };
}
