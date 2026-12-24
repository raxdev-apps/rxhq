import type { AgentId, AgentState, Lang } from '../types/bothq';
import type { RobotShellFinish } from '../three/rxVoxelRobot';

export type EvolutionTierId = 'mk1' | 'mk2' | 'mk3' | 'mk4' | 'apex';

export interface EvolutionMilestone {
  id: EvolutionTierId;
  minLevel: number;
  multiplier: number;
  titleSl: string;
  titleEn: string;
  badgeSl: string;
  badgeEn: string;
  perkSl: string;
  perkEn: string;
  visualSl: string;
  visualEn: string;
  color: string;
}

/**
 * Build Plan Page 3 — Robot Evolution Milestones (Level 10, 25, 50, 100)
 */
export const EVOLUTION_MILESTONES: EvolutionMilestone[] = [
  {
    id: 'mk1',
    minLevel: 1,
    multiplier: 1,
    titleSl: 'Osnovni',
    titleEn: 'Starter',
    badgeSl: 'OSNOVNI',
    badgeEn: 'STARTER',
    perkSl: 'Osnovno delo v pisarni in majnanje mRX.',
    perkEn: 'Standard office workflow and mRX mining.',
    visualSl: 'Standardna postaja',
    visualEn: 'Standard workstation',
    color: '#94A3B8',
  },
  {
    id: 'mk2',
    minLevel: 10,
    multiplier: 1.25,
    titleSl: 'Napredni',
    titleEn: 'Pro',
    badgeSl: 'NAPREDNI',
    badgeEn: 'PRO',
    perkSl: '+25 % osnovne hitrosti majnanja in napredni predlogi.',
    perkEn: '+25% base mining speed and advanced proposals.',
    visualSl: 'Dodaten zaslon/holo na mizi & živahnejša animacija',
    visualEn: 'Extra holo screen on desk & livelier animation',
    color: '#38BDF8',
  },
  {
    id: 'mk3',
    minLevel: 25,
    multiplier: 1.6,
    titleSl: 'Veteran',
    titleEn: 'Master',
    badgeSl: 'MOJSTER',
    badgeEn: 'MASTER',
    perkSl: '+60 % produktivnost + sinergija (+25 %) s sosednjim robotkom.',
    perkEn: '+60% permanent output + neighbor robot synergy (+25%).',
    visualSl: 'Svetleči energijski obroč & pametnejši dialogi',
    visualEn: 'Glowing energy halo & smarter dialogue',
    color: '#A855F7',
  },
  {
    id: 'mk4',
    minLevel: 50,
    multiplier: 2.2,
    titleSl: 'Elita',
    titleEn: 'Elite',
    badgeSl: 'ELITA',
    badgeEn: 'ELITE',
    perkSl: '×2.2 produktivnost, avtomatizira rutino in pospeši predloge.',
    perkEn: '×2.2 productivity, automates routine tasks & speeds proposals.',
    visualSl: 'Premium kovinski/neonski detajli na 3D modelu',
    visualEn: 'Premium metallic & neon accents on 3D model',
    color: '#F97316',
  },
  {
    id: 'apex',
    minLevel: 100,
    multiplier: 3.2,
    titleSl: 'Legenda',
    titleEn: 'Legend',
    badgeSl: 'LEGENDA',
    badgeEn: 'LEGEND',
    perkSl: '×3.2 produktivnost + globalni +15 % bonus celotni tovarni.',
    perkEn: '×3.2 productivity + global +15% bonus to the entire factory.',
    visualSl: 'Zlato-diamantni sijaj pisarne & ekskluzivna aura',
    visualEn: 'Gold-diamond office shimmer & exclusive Legend aura',
    color: '#FBBF24',
  },
];

export function getEvolutionBadge(milestone: EvolutionMilestone, lang: Lang): string {
  return lang === 'sl' ? milestone.badgeSl : milestone.badgeEn;
}

export function getEvolutionMilestone(level: number): EvolutionMilestone {
  let active = EVOLUTION_MILESTONES[0];
  for (const m of EVOLUTION_MILESTONES) {
    if (level >= m.minLevel) {
      active = m;
    }
  }
  return active;
}

export function getNextEvolutionMilestone(level: number): EvolutionMilestone | null {
  for (const m of EVOLUTION_MILESTONES) {
    if (level < m.minLevel) return m;
  }
  return null;
}

/**
 * Neighbor Synergy Pairs (activated once a robot reaches Level 25 / Mk III
 * and its neighbor partner is unlocked & at least Level 10).
 */
export const NEIGHBOR_SYNERGY_PARTNER: Record<
  AgentId,
  { partnerId: AgentId; titleSl: string; titleEn: string }
> = {
  scout: {
    partnerId: 'oracle',
    titleSl: 'Ideja → Prompt veriga (z Arhitektom)',
    titleEn: 'Idea → Prompt Chain (with Architect)',
  },
  oracle: {
    partnerId: 'scout',
    titleSl: 'Prompt → Izvedba veriga (z RXDEV1)',
    titleEn: 'Prompt → Execution Chain (with RXDEV1)',
  },
  manager: {
    partnerId: 'closer',
    titleSl: 'Trezor & Vizualna rast (s Kreativcem)',
    titleEn: 'Vault & Brand Growth (with Creative)',
  },
  closer: {
    partnerId: 'manager',
    titleSl: 'Dizajn & Donosnost (z Bankirjem)',
    titleEn: 'Design & Yield (with Banker)',
  },
  sparky: {
    partnerId: 'creator',
    titleSl: 'QA & Avtomatizacija (z Inženirjem)',
    titleEn: 'QA & Automation (with Engineer)',
  },
  creator: {
    partnerId: 'sparky',
    titleSl: 'Koordinacija & Nadzor (z Analitikom)',
    titleEn: 'Coordination & QA (with Analyst)',
  },
};

export function getNeighborSynergyBonus(
  agentId: AgentId,
  agents: Record<AgentId, AgentState>
): { active: boolean; multiplier: number; partnerId: AgentId } {
  const self = agents[agentId];
  const pair = NEIGHBOR_SYNERGY_PARTNER[agentId];
  const partner = agents[pair.partnerId];
  const active = Boolean(
    self?.unlocked && self.level >= 25 && partner?.unlocked && partner.level >= 10
  );
  return {
    active,
    multiplier: active ? 1.25 : 1,
    partnerId: pair.partnerId,
  };
}

// ---------------------------------------------------------------------------
// 7-DAY DAILY STREAK REWARDS (Build Plan Page 6 — concluding in RAX Diamonds!)
// ---------------------------------------------------------------------------

export interface StreakDayReward {
  day: number; // 1..7
  /** Scarce RXcoin reward */
  rx: number;
  /** Working mRX reward inside RXHQ */
  mRx: number;
  diamonds: number;
  energy: number;
  labelSl: string;
  labelEn: string;
}

export const SEVEN_DAY_STREAK_REWARDS: StreakDayReward[] = [
  { day: 1, rx: 0, mRx: 20_000, diamonds: 0, energy: 15, labelSl: '+20.000 mRX · +15 ⚡', labelEn: '+20,000 mRX · +15 ⚡' },
  { day: 2, rx: 0, mRx: 20_000, diamonds: 0, energy: 25, labelSl: '+20.000 mRX · +25 ⚡', labelEn: '+20,000 mRX · +25 ⚡' },
  { day: 3, rx: 0, mRx: 30_000, diamonds: 0, energy: 25, labelSl: '+30.000 mRX · +25 ⚡', labelEn: '+30,000 mRX · +25 ⚡' },
  { day: 4, rx: 0, mRx: 30_000, diamonds: 0, energy: 35, labelSl: '+30.000 mRX · +35 ⚡', labelEn: '+30,000 mRX · +35 ⚡' },
  { day: 5, rx: 0, mRx: 40_000, diamonds: 0, energy: 35, labelSl: '+40.000 mRX · +35 ⚡', labelEn: '+40,000 mRX · +35 ⚡' },
  { day: 6, rx: 0, mRx: 60_000, diamonds: 0, energy: 50, labelSl: '+60.000 mRX · +50 ⚡', labelEn: '+60,000 mRX · +50 ⚡' },
  { day: 7, rx: 0, mRx: 100_000, diamonds: 0, energy: 100, labelSl: '+100.000 mRX · +100 ⚡', labelEn: '+100,000 mRX · +100 ⚡' },
];

// ---------------------------------------------------------------------------
// UNIFIED RAXDEV SHOP (Cosmetic + Practical Rewards priced in scarce RX & 💎)
// ---------------------------------------------------------------------------

export type PortalThemeId = 'obsidian' | 'oled_black' | 'emerald_matrix' | 'cyber_cobalt';

export type Rxdev1SkinId =
  | 'classic'
  | 'cyber_neon'
  | 'obsidian_stealth'
  | 'gold_founder'
  | 'diamond_apex';

export type ProfileBadgeId =
  | 'none'
  | 'founder_v1'
  | 'hq_builder'
  | 'chain_master'
  | 'rax_visionary'
  | 'ceo_month';

export type ShopCategory = 'themes' | 'skins' | 'badges' | 'practical' | 'boosters';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  currency: 'rx' | 'diamonds';
  price: number;
  consumable?: boolean;
  nameSl: string;
  nameEn: string;
  descSl: string;
  descEn: string;
  previewColor: string;
  themeId?: PortalThemeId;
  skinId?: Rxdev1SkinId;
  badgeId?: ProfileBadgeId;
  promptPackId?: string;
  saveSlotUnlock?: number;
  permanentMultBonus?: number;
  boosterEffect?: 'rx_2x_30m' | 'full_energy';
}

export const RXDEV1_SKIN_STYLES: Record<
  Rxdev1SkinId,
  { accentHex: string; shellFinish: RobotShellFinish; labelSl: string; labelEn: string }
> = {
  classic: {
    accentHex: '#22C55E',
    shellFinish: 'ivory',
    labelSl: 'Klasični RXDEV1',
    labelEn: 'Classic RXDEV1',
  },
  cyber_neon: {
    accentHex: '#00F5D4',
    shellFinish: 'mint',
    labelSl: 'Cyber Neon',
    labelEn: 'Cyber Neon',
  },
  obsidian_stealth: {
    accentHex: '#4ADE80',
    shellFinish: 'obsidian',
    labelSl: 'Obsidian Stealth',
    labelEn: 'Obsidian Stealth',
  },
  gold_founder: {
    accentHex: '#FBBF24',
    shellFinish: 'gold',
    labelSl: 'Zlati Founder',
    labelEn: 'Gold Founder',
  },
  diamond_apex: {
    accentHex: '#38BDF8',
    shellFinish: 'titanium',
    labelSl: 'Diamantni Apex',
    labelEn: 'Diamond Apex',
  },
};

export const PROFILE_BADGE_META: Record<
  ProfileBadgeId,
  { icon: string; labelSl: string; labelEn: string; color: string }
> = {
  none: { icon: '', labelSl: 'Brez značke', labelEn: 'No badge', color: '#94A3B8' },
  founder_v1: { icon: '🏛️', labelSl: 'Ustanovitelj 1.0', labelEn: 'Founder 1.0', color: '#F5B951' },
  hq_builder: { icon: '🏗️', labelSl: 'Graditelj HQ', labelEn: 'HQ Builder', color: '#22C55E' },
  chain_master: { icon: '⚡', labelSl: 'Mojster Verige', labelEn: 'Chain Master', color: '#38BDF8' },
  rax_visionary: { icon: '💎', labelSl: 'RAX Vizionar', labelEn: 'RAX Visionary', color: '#A855F7' },
  ceo_month: { icon: '👑', labelSl: 'CEO Meseca', labelEn: 'CEO of the Month', color: '#FBBF24' },
};

export const RAXDEV_SHOP_ITEMS: ShopItem[] = [
  // Portal Themes (including Pure OLED Black per Build Plan!)
  {
    id: 'theme_obsidian',
    category: 'themes',
    currency: 'rx',
    price: 0,
    nameSl: 'Privzeti okvir',
    nameEn: 'Default frame',
    descSl: 'Osnovni rob menija in vrstice. Svetlo ali temno izbereš brezplačno v oknu RX Portal.',
    descEn: 'Standard menu and top bar edge. Light or dark is a free choice in the RX Portal window.',
    previewColor: '#111622',
    themeId: 'obsidian',
  },
  {
    id: 'theme_oled_black',
    category: 'themes',
    currency: 'rx',
    price: 400,
    nameSl: 'Pure OLED Black',
    nameEn: 'Pure OLED Black',
    descSl: 'V Čisti temni temi naredi ozadje oken popolnoma črno (#000000). V vseh temah doda zlat rob.',
    descEn: 'Turns window backgrounds true black (#000000) in the Clean dark theme. Adds a gold edge in every theme.',
    previewColor: '#000000',
    themeId: 'oled_black',
  },
  {
    id: 'theme_emerald_matrix',
    category: 'themes',
    currency: 'rx',
    price: 800,
    nameSl: 'Emerald Matrix',
    nameEn: 'Emerald Matrix',
    descSl: 'Smaragdno zelen rob menija in zgornje vrstice. Deluje v vseh temah.',
    descEn: 'Emerald green edge on the menu and top bar. Works in every theme.',
    previewColor: '#062014',
    themeId: 'emerald_matrix',
  },
  {
    id: 'theme_cyber_cobalt',
    category: 'themes',
    currency: 'rx',
    price: 1200,
    nameSl: 'Cyber Cobalt',
    nameEn: 'Cyber Cobalt',
    descSl: 'Kobaltno moder rob menija in zgornje vrstice. Deluje v vseh temah.',
    descEn: 'Cobalt blue edge on the menu and top bar. Works in every theme.',
    previewColor: '#071426',
    themeId: 'cyber_cobalt',
  },

  // RXDEV1 3D Skins
  {
    id: 'skin_classic',
    category: 'skins',
    currency: 'rx',
    price: 0,
    nameSl: 'Klasični RXDEV1',
    nameEn: 'Classic RXDEV1',
    descSl: 'Izvirno belo ohišje in smaragdno zeleni vizir.',
    descEn: 'Original ivory shell and emerald green visor.',
    previewColor: '#22C55E',
    skinId: 'classic',
  },
  {
    id: 'skin_cyber_neon',
    category: 'skins',
    currency: 'rx',
    price: 1000,
    nameSl: 'RXDEV1 · Cyber Neon',
    nameEn: 'RXDEV1 · Cyber Neon',
    descSl: 'Mint ohišje z intenzivnim turkizno-neonskim sijajem v 3D pisarni.',
    descEn: 'Mint shell with bright turquoise neon glow in 3D HQ.',
    previewColor: '#00F5D4',
    skinId: 'cyber_neon',
  },
  {
    id: 'skin_obsidian_stealth',
    category: 'skins',
    currency: 'rx',
    price: 1600,
    nameSl: 'RXDEV1 · Obsidian Stealth',
    nameEn: 'RXDEV1 · Obsidian Stealth',
    descSl: 'Mat črno taktično ohišje s svetlečim smaragdnim jedrom.',
    descEn: 'Matte stealth black shell with glowing emerald visor.',
    previewColor: '#1E293B',
    skinId: 'obsidian_stealth',
  },
  {
    id: 'skin_gold_founder',
    category: 'skins',
    currency: 'diamonds',
    price: 150,
    nameSl: 'RXDEV1 · Zlati Founder',
    nameEn: 'RXDEV1 · Gold Founder',
    descSl: 'Prestižna zlata kovinska preobleka za prve graditelje RAXDEV.',
    descEn: 'Prestigious metallic gold skin for RAXDEV founders.',
    previewColor: '#FBBF24',
    skinId: 'gold_founder',
  },
  {
    id: 'skin_diamond_apex',
    category: 'skins',
    currency: 'diamonds',
    price: 350,
    nameSl: 'RXDEV1 · Diamantni Apex',
    nameEn: 'RXDEV1 · Diamond Apex',
    descSl: 'Legendarna titan-diamantna preobleka z ledenim neonskim sijajem.',
    descEn: 'Legendary titanium-diamond skin with crystalline blue glow.',
    previewColor: '#38BDF8',
    skinId: 'diamond_apex',
  },

  // Profile Badges
  {
    id: 'badge_hq_builder',
    category: 'badges',
    currency: 'rx',
    price: 300,
    nameSl: 'Značka: Graditelj HQ',
    nameEn: 'Badge: HQ Builder',
    descSl: 'Prikaže značko 🏗️ ob tvojem profilu v Pocket OS in na lestvici.',
    descEn: 'Displays the 🏗️ badge next to your Pocket OS & league profile.',
    previewColor: '#22C55E',
    badgeId: 'hq_builder',
  },
  {
    id: 'badge_chain_master',
    category: 'badges',
    currency: 'rx',
    price: 700,
    nameSl: 'Značka: Mojster Verige',
    nameEn: 'Badge: Chain Master',
    descSl: 'Značka ⚡ za igralce z aktivno verigo robotkov.',
    descEn: '⚡ badge for commanders running an active robot chain.',
    previewColor: '#38BDF8',
    badgeId: 'chain_master',
  },
  {
    id: 'badge_rax_visionary',
    category: 'badges',
    currency: 'diamonds',
    price: 120,
    nameSl: 'Značka: RAX Vizionar',
    nameEn: 'Badge: RAX Visionary',
    descSl: 'Redka diamantna značka 💎 v tvojem enotnem Google profilu.',
    descEn: 'Rare 💎 badge on your unified Google profile.',
    previewColor: '#A855F7',
    badgeId: 'rax_visionary',
  },
  {
    id: 'badge_ceo_month',
    category: 'badges',
    currency: 'diamonds',
    price: 250,
    nameSl: 'Značka: CEO Meseca',
    nameEn: 'Badge: CEO of the Month',
    descSl: 'Prestižna zlata krona 👑 ob imenu na lestvici in v Pocket OS.',
    descEn: 'Prestigious gold crown 👑 next to your leaderboard & profile name.',
    previewColor: '#FBBF24',
    badgeId: 'ceo_month',
  },

  // Practical Rewards: Extra Save Slots + Architect Offline Prompt Packs
  {
    id: 'save_slot_2',
    category: 'practical',
    currency: 'rx',
    price: 600,
    nameSl: 'Dodatni Save Slot #2',
    nameEn: 'Extra Save Slot #2',
    descSl: 'Shrani drugo različico svoje pisarne in preklapljaj kadar koli.',
    descEn: 'Save a second snapshot of your HQ build and switch anytime.',
    previewColor: '#22C55E',
    saveSlotUnlock: 2,
  },
  {
    id: 'save_slot_3',
    category: 'practical',
    currency: 'rx',
    price: 1500,
    nameSl: 'Dodatni Save Slot #3',
    nameEn: 'Extra Save Slot #3',
    descSl: 'Tretji varnostni slot za testiranje strategij nadgradenj.',
    descEn: 'Third backup slot for testing upgrade strategies.',
    previewColor: '#38BDF8',
    saveSlotUnlock: 3,
  },
  {
    id: 'prompts_dev_pack',
    category: 'practical',
    currency: 'rx',
    price: 400,
    nameSl: 'Arhitekt Prompti: Koda & Hitrost',
    nameEn: 'Architect Prompts: Code & Speed',
    descSl: 'Odklene 4 pripravljene offline prompte za razvoj in optimizacijo pri Arhitektu.',
    descEn: 'Unlocks 4 ready-to-copy offline dev & speed prompts in Architect.',
    previewColor: '#10B981',
    promptPackId: 'dev_pack',
  },
  {
    id: 'prompts_growth_pack',
    category: 'practical',
    currency: 'rx',
    price: 900,
    nameSl: 'Arhitekt Prompti: Rast & Prodaja',
    nameEn: 'Architect Prompts: Growth & Sales',
    descSl: 'Odklene 4 napredne offline prompte za oglase, landing strani in SEO.',
    descEn: 'Unlocks 4 advanced offline prompts for copy, landing pages & SEO.',
    previewColor: '#F59E0B',
    promptPackId: 'growth_pack',
  },
  {
    id: 'prompts_auto_pack',
    category: 'practical',
    currency: 'rx',
    price: 1800,
    nameSl: 'Arhitekt Prompti: AI Avtomatizacija Pro',
    nameEn: 'Architect Prompts: AI Automation Pro',
    descSl: 'Odklene 4 profesionalne prompte za verige agentov in Supabase tokove.',
    descEn: 'Unlocks 4 pro prompts for agent pipelines & Supabase workflows.',
    previewColor: '#8B5CF6',
    promptPackId: 'auto_pack',
  },

  // Boosters & Disciplined Permanent Bonuses
  {
    id: 'booster_rx_2x_30m',
    category: 'boosters',
    currency: 'rx',
    price: 200,
    consumable: true,
    nameSl: 'Pospešek: +35 % materiala (30 min)',
    nameEn: 'Booster: +35% materials (30 min)',
    descSl: '30 minut vse postaje v vasi delajo 35 % hitreje. Deluje skupaj s Turbo.',
    descEn: 'For 30 minutes every village station works 35% faster. Stacks with Turbo.',
    previewColor: '#F59E0B',
    boosterEffect: 'rx_2x_30m',
  },
  {
    id: 'booster_full_energy',
    category: 'boosters',
    currency: 'rx',
    price: 300,
    consumable: true,
    nameSl: 'Polna Energija (+100 ⚡)',
    nameEn: 'Full Energy Refill (+100 ⚡)',
    descSl: 'Takoj napolni baterijo Energije na 100 ⚡ za Turbo ali pospešitev gradenj.',
    descEn: 'Instantly refills Energy to 100 ⚡ for Turbo or construction speedups.',
    previewColor: '#38BDF8',
    boosterEffect: 'full_energy',
  },
  {
    id: 'perm_mult_x2',
    category: 'boosters',
    currency: 'diamonds',
    price: 180,
    nameSl: 'Trajni modul: +35 % materiala',
    nameEn: 'Permanent Module: +35% materials',
    descSl: 'Vse postaje v vasi za vedno delajo 35 % hitreje.',
    descEn: 'Every village station works 35% faster forever.',
    previewColor: '#A855F7',
    permanentMultBonus: 0.35,
  },
  {
    id: 'perm_mult_x5',
    category: 'boosters',
    currency: 'diamonds',
    price: 450,
    nameSl: 'Trajni modul: +75 % materiala',
    nameEn: 'Permanent Module: +75% materials',
    descSl: 'Vse postaje v vasi za vedno delajo 75 % hitreje.',
    descEn: 'Every village station works 75% faster forever.',
    previewColor: '#FBBF24',
    permanentMultBonus: 0.75,
  },
];

// ---------------------------------------------------------------------------
// ARCHITECT OFFLINE PROMPT LIBRARY (Base Free + Unlockable Shop Packs)
// ---------------------------------------------------------------------------

export interface OfflinePromptEntry {
  id: string;
  packId: 'free' | 'dev_pack' | 'growth_pack' | 'auto_pack';
  titleSl: string;
  titleEn: string;
  promptSl: string;
  promptEn: string;
}

export const ARCHITECT_OFFLINE_PROMPTS: OfflinePromptEntry[] = [
  {
    id: 'p_free_1',
    packId: 'free',
    titleSl: 'Hitri pregled ideje (MVP)',
    titleEn: 'Quick Idea MVP Review',
    promptSl: 'Razčleni mojo idejo na 3 jedrne funkcije za 48-urni MVP, navedi glavno tveganje in predlagaj najhitrejši test na uporabnikih.',
    promptEn: 'Break my idea into 3 core features for a 48-hour MVP, highlight the #1 risk, and suggest the fastest user validation test.',
  },
  {
    id: 'p_free_2',
    packId: 'free',
    titleSl: 'Čist opis spletne aplikacije',
    titleEn: 'Crisp Web App Pitch',
    promptSl: 'Napiši 1 močan naslov, 1 podnaslov in 3 kratke koristi aplikacije brez praznih fraz — fokus na konkretnem prihranku časa.',
    promptEn: 'Write 1 sharp headline, 1 subheadline, and 3 concise benefits with zero fluff — focused on concrete time saved.',
  },
  {
    id: 'p_dev_1',
    packId: 'dev_pack',
    titleSl: '60 FPS WebGL / React Audit',
    titleEn: '60 FPS WebGL / React Audit',
    promptSl: 'Preglej mojo React + Three.js komponento za ponovne izrise, uhajanje pomnilnika (dispose) in preveč draw-callov ter vrni seznam 5 konkretnih popravkov.',
    promptEn: 'Audit my React + Three.js component for wasted re-renders, memory leaks (dispose), and excessive draw calls, returning 5 concrete fixes.',
  },
  {
    id: 'p_dev_2',
    packId: 'dev_pack',
    titleSl: 'Refaktor brez lomljenja',
    titleEn: 'Zero-Regression Refactor',
    promptSl: 'Razdeli to datoteko na čiste module s strogimi TypeScript tipi, pri čemer ohrani 100 % obstoječih podpisov funkcij in localStorage ključev.',
    promptEn: 'Split this file into clean modules with strict TypeScript types while preserving 100% of existing signatures and localStorage keys.',
  },
  {
    id: 'p_dev_3',
    packId: 'dev_pack',
    titleSl: 'Supabase RLS varnostni pregled',
    titleEn: 'Supabase RLS Security Audit',
    promptSl: 'Preveri moje SQL tabele in RPC funkcije za anti-cheat ter Row Level Security (auth.uid()) in napiši manjkajoče politike.',
    promptEn: 'Audit my SQL tables and RPC functions for anti-cheat and Row Level Security (auth.uid()), then generate any missing policies.',
  },
  {
    id: 'p_dev_4',
    packId: 'dev_pack',
    titleSl: 'Mobilna odzivnost (Tap Targets)',
    titleEn: 'Mobile Ergonomics Check',
    promptSl: 'Prilagodi Tailwind razporeditev za 390px zaslon: vsi gumbi naj imajo vsaj 44px višine, brez vodoravnega prelivanja in s čistim kontrastom.',
    promptEn: 'Optimize this Tailwind layout for 390px screens: 44px+ tap targets, zero horizontal overflow, and crisp WCAG contrast.',
  },
  {
    id: 'p_growth_1',
    packId: 'growth_pack',
    titleSl: 'Konverzijska Hero sekcija',
    titleEn: 'High-Conversion Hero Copy',
    promptSl: 'Pripravi 3 različice Hero sekcije za RAXDEV orodje: (1) hitrost, (2) prihranek, (3) igra + rezultat, vsaka z jasnim CTA gumbom.',
    promptEn: 'Draft 3 Hero section variants for a RAXDEV tool: (1) speed, (2) savings, (3) gamified value, each with a sharp CTA.',
  },
  {
    id: 'p_growth_2',
    packId: 'growth_pack',
    titleSl: 'SEO & OpenGraph paket',
    titleEn: 'SEO & OpenGraph Pack',
    promptSl: 'Zgeneriraj optimiziran title (<60 znakov), meta description (<155 znakov), OpenGraph besedilo in 5 ključnih besed za slovenski in angleški trg.',
    promptEn: 'Generate an optimized title (<60 chars), meta description (<155 chars), OpenGraph copy, and 5 target keywords in SL & EN.',
  },
  {
    id: 'p_growth_3',
    packId: 'growth_pack',
    titleSl: 'Kratek TikTok/Reels scenarij',
    titleEn: '15s Short-Form Video Script',
    promptSl: 'Napiši 15-sekundni scenarij za predstavitev 3D aplikacije: 2s močan vizualni kavelj, 8s prikaz v živo, 5s poziv k preizkusu.',
    promptEn: 'Write a 15-second app showcase script: 2s visual hook, 8s live action demo, 5s clear try-it-free CTA.',
  },
  {
    id: 'p_growth_4',
    packId: 'growth_pack',
    titleSl: 'Zadrževanje igralcev (D1/D7)',
    titleEn: 'Player Retention Loop (D1/D7)',
    promptSl: 'Predlagaj 3 etične mehanike vračanja uporabnikov brez Pay-to-Win: dnevni izziv, sinergije napredka in opazni vizualni mejniki.',
    promptEn: 'Design 3 ethical non-P2W retention hooks: daily challenge, progression synergies, and visible cosmetic milestones.',
  },
  {
    id: 'p_auto_1',
    packId: 'auto_pack',
    titleSl: 'Nočni GitHub Actions Scout',
    titleEn: 'Nightly GitHub Actions Scout',
    promptSl: 'Napiši YAML workflow za GitHub Actions, ki ob 03:00 CET posodobi statični JSON z dnevnim izzivom in ga samodejno potisne v repozitorij.',
    promptEn: 'Write a GitHub Actions cron YAML running at 03:00 CET that updates a static daily JSON and commits it cleanly.',
  },
  {
    id: 'p_auto_2',
    packId: 'auto_pack',
    titleSl: 'Veriga 6 agentov (Specifikacija)',
    titleEn: '6-Agent Pipeline Spec',
    promptSl: 'Zasnovaj JSON protokol predaje nalog: Scout -> Arhitekt -> Bankir -> Kreativc -> QA -> Koordinator z validacijo na vsakem koraku.',
    promptEn: 'Design a typed JSON handoff protocol: Scout -> Architect -> Banker -> Creative -> QA -> Coordinator with validation gates.',
  },
  {
    id: 'p_auto_3',
    packId: 'auto_pack',
    titleSl: 'Offline-first Bridge sinhronizacija',
    titleEn: 'Offline-First Bridge Sync',
    promptSl: 'Oblikuj deterministično združevanje stanja med localStorage in Supabase ob ponovni povezavi brez izgube napredka ali podvajanja nagrad.',
    promptEn: 'Design deterministic conflict-free merging between localStorage and Supabase on reconnect without losing progress or duplicating rewards.',
  },
  {
    id: 'p_auto_4',
    packId: 'auto_pack',
    titleSl: 'Avtomatski test pred objavo',
    titleEn: 'Pre-Deploy Smoke Checklist',
    promptSl: 'Pripravi 10-točkovni kontrolni seznam pred objavo na GitHub Pages (build, singlefile, konzola, mobilni pogled, prijava, shranjevanje).',
    promptEn: 'Create a 10-point GitHub Pages pre-deploy checklist (build, singlefile, console, mobile view, auth, persistence).',
  },
];

export function getShopAdditiveBonus(ownedIds: string[]): number {
  let bonus = 0;
  if (ownedIds.includes('perm_mult_x2')) bonus += 0.35;
  if (ownedIds.includes('perm_mult_x5')) bonus += 0.75;
  return bonus;
}

export function getShopPermanentMultiplier(ownedIds: string[]): number {
  return 1 + getShopAdditiveBonus(ownedIds);
}

export function getMaxSaveSlots(ownedIds: string[]): number {
  let slots = 1;
  if (ownedIds.includes('save_slot_2')) slots = Math.max(slots, 2);
  if (ownedIds.includes('save_slot_3')) slots = Math.max(slots, 3);
  return slots;
}

export function getUnlockedPromptPacks(ownedIds: string[]): Set<string> {
  const packs = new Set<string>(['free']);
  if (ownedIds.includes('prompts_dev_pack')) packs.add('dev_pack');
  if (ownedIds.includes('prompts_growth_pack')) packs.add('growth_pack');
  if (ownedIds.includes('prompts_auto_pack')) packs.add('auto_pack');
  return packs;
}

export function getShopItemName(item: ShopItem, lang: Lang): string {
  return lang === 'sl' ? item.nameSl : item.nameEn;
}

export function getShopItemDesc(item: ShopItem, lang: Lang): string {
  return lang === 'sl' ? item.descSl : item.descEn;
}
