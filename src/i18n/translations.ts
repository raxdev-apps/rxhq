import type { AgentId, Lang, LeagueTier } from '../types/bothq';

export interface AgentCopy {
  name: string;
  role: string;
  workstation: string;
  ability: string;
  bio: string;
}

export interface TranslationPack {
  backToPortal: string;
  modeLive: string;
  modeSim: string;
  signIn: string;
  signOut: string;
  signedInAs: string;
  rxCoins: string;
  gems: string;
  lp: string;
  hqLevel: string;
  mute: string;
  unmute: string;
  tabs: {
    office: string;
    approvals: string;
    logs: string;
    league: string;
  };
  overdrive: {
    cta: string;
    active: string;
    readyHint: string;
  };
  inspector: {
    level: string;
    locked: string;
    outputRx: string;
    outputLp: string;
    overclockProgress: string;
    nextOverclock: string;
    upgrade: string;
    unlock: string;
    tapBoost: string;
    needMoreRx: string;
    teamBuff: string;
    offlineCap: string;
    overdriveBonus: string;
    crateFinder: string;
    close: string;
  };
  office: {
    title: string;
    subtitle: string;
    vaultTitle: string;
    vaultEmpty: string;
    vaultCap: string;
    claimNormal: string;
    claimOverdrive: string;
    agentsHeading: string;
    unlockedCount: string;
    focusStation: string;
  };
  approvals: {
    title: string;
    subtitleLive: string;
    subtitleSim: string;
    approve: string;
    reject: string;
    approved: string;
    rejected: string;
    emptyTitle: string;
    emptyBody: string;
    refresh: string;
    generateSim: string;
  };
  logs: {
    title: string;
    subtitleLive: string;
    subtitleSim: string;
    empty: string;
  };
  league: {
    title: string;
    subtitle: string;
    yourRank: string;
    promotionZone: string;
    prizePoolTitle: string;
    prizePoolSubtitle: string;
    poolPlayerShare: string;
    poolPlatformShare: string;
    weeklyPoolValue: string;
    rewardGemsTier: string;
    tiers: Record<LeagueTier, { name: string; perk: string }>;
  };
  toasts: {
    unlocked: string;
    upgraded: string;
    overclockHit: string;
    overdriveStarted: string;
    approvedTitle: string;
    rejectedTitle: string;
    vaultClaimed: string;
    crateClaimed: string;
    levelUp: string;
    authFallback: string;
    syncError: string;
  };
  canvasHints: {
    tapBot: string;
    unlockAt: string;
    goldenCrate: string;
    resetView: string;
  };
  stage2: {
    openButton: string;
    title: string;
    subtitle: string;
    authorityLabel: string;
    modes: {
      simulation: string;
      basic_live: string;
      rpc_verified: string;
    };
    healthTitle: string;
    testConnection: string;
    testing: string;
    checkAuth: string;
    checkProfiles: string;
    checkApprovals: string;
    checkPool: string;
    checkRpc: string;
    ready: string;
    pendingSetup: string;
    signInNeeded: string;
    sqlTitle: string;
    sqlSubtitle: string;
    copySql: string;
    copiedSql: string;
    downloadSql: string;
    exportTitle: string;
    exportSubtitle: string;
    downloadSingleFile: string;
    exportStep1: string;
    exportStep2: string;
    exportReadyToast: string;
    exportMissingToast: string;
  };
  studio3d: {
    openButton: string;
    backToWorkshop: string;
    soloView: string;
    lineupView: string;
    cornerView: string;
    heroSubtitle: string;
    lineupTitle: string;
    cornerTitle: string;
    cornerHint: string;
    cornerCardTitle: string;
    cornerCardBody: string;
    cornerChatGreeting: string;
    cornerChatPlaceholder: string;
    cornerBubbles: string[];
    autoSpin: string;
    hideControls: string;
    showControls: string;
    dragHint: string;
    tapTest: string;
    vortexBtn: string;
    pop3xBtn: string;
    poses: {
      idle: string;
      walk: string;
      work: string;
      coffee: string;
      overdrive: string;
    };
  };
  agents: Record<AgentId, AgentCopy>;
}

export const TRANSLATIONS: Record<Lang, TranslationPack> = {
  sl: {
    backToPortal: 'RAXDEV',
    modeLive: 'Live Sync',
    modeSim: 'Simulacija',
    signIn: 'Prijava',
    signOut: 'Odjava',
    signedInAs: 'Prijavljen',
    rxCoins: 'RX',
    gems: '💎',
    lp: 'RXP',
    hqLevel: 'HQ',
    mute: 'Izklopi zvok',
    unmute: 'Vklopi zvok',
    tabs: {
      office: 'Pisarna',
      approvals: 'Predlogi',
      logs: 'Dnevnik',
      league: 'Liga',
    },
    overdrive: {
      cta: '2× Turbo',
      active: '2× Turbo',
      readyHint: 'Porabi 35 ⚡ Energije za 2 uri 2× Turbo proizvodnje',
    },
    inspector: {
      level: 'Stopnja',
      locked: 'Zaklenjena pisarna',
      outputRx: 'Proizvodnja RX',
      outputLp: 'Sezonske RXP',
      overclockProgress: 'Naslednji Overclock (+5 %)',
      nextOverclock: 'Mejnik Lvl',
      upgrade: 'Nadgradi',
      unlock: 'Odkleni',
      tapBoost: 'Spodbudi (+RX)',
      needMoreRx: 'Premalo RX',
      teamBuff: 'Ekipni bonus HQ',
      offlineCap: 'Offline meja',
      overdriveBonus: 'HQ Optimizacija',
      crateFinder: 'Knjižnica promptov',
      close: 'Zapri',
    },
    office: {
      title: 'Nadzorna pisarna',
      subtitle: 'Upravljaj vseh 6 RAXDEV postaj in pasivni trezor.',
      vaultTitle: 'Pasivni & Offline trezor',
      vaultEmpty: 'Trezor se polni, ko si odsoten ali med delovanjem postaj.',
      vaultCap: 'Kapaciteta',
      claimNormal: 'Poberi 100 %',
      claimOverdrive: 'Poberi 2x + Overdrive',
      agentsHeading: 'Delovne postaje',
      unlockedCount: 'odklenjenih',
      focusStation: 'Prikaži',
    },
    approvals: {
      title: 'Čakalna vrsta predlogov',
      subtitleLive: 'Resnični nočni predlogi iz tvoje RAXDEV Supabase baze.',
      subtitleSim: 'Simulirani Scout predlogi (prijavi se z Google za Live Sync).',
      approve: 'Odobri',
      reject: 'Zavrni',
      approved: 'Odobreno',
      rejected: 'Zavrnjeno',
      emptyTitle: 'Vsi predlogi so obdelani',
      emptyBody: 'Scout že skenira nove priložnosti za naslednji cikel.',
      refresh: 'Osveži',
      generateSim: 'Nov Scout sken',
    },
    logs: {
      title: 'Dnevnik agentov',
      subtitleLive: 'Živa poročila iz tabele agent_logs in zadnje akcije.',
      subtitleSim: 'Zgodovina simuliranih nalog in aktivnosti pisarne.',
      empty: 'Dnevnik še nima zapisov.',
    },
    league: {
      title: 'Tedenska liga',
      subtitle: 'Zbiraj League Points (LP) za napredovanje in delež nagradnega sklada.',
      yourRank: 'Tvoje mesto',
      promotionZone: 'Napredovanje (Top 15)',
      prizePoolTitle: 'Model A · Tedenski nagradni sklad',
      prizePoolSubtitle: 'Transparentna delitev prihodkov brez vložkov igralcev.',
      poolPlayerShare: '40 % sklad za igralce',
      poolPlatformShare: '60 % razvoj platforme',
      weeklyPoolValue: 'Ocenjeni tedenski sklad',
      rewardGemsTier: 'Nagrada za Top uvrstitev',
      tiers: {
        bronze: { name: 'Bronze Garage', perk: 'Top 15 napreduje v Silver Workshop' },
        silver: { name: 'Silver Workshop', perk: 'Top 15 napreduje v Gold Lab' },
        gold: { name: 'Gold Lab', perk: 'Top 10 napreduje · Top 3 prejmejo Reward Gems' },
        diamond: { name: 'Diamond HQ', perk: 'Elitna liga · Top 10 si deli tedenski sklad' },
      },
    },
    toasts: {
      unlocked: 'Postaja odklenjena',
      upgraded: 'Nadgradnja uspešna',
      overclockHit: 'Overclock mejnik dosežen (+5 %)',
      overdriveStarted: '2x Coffee Overdrive aktiven',
      approvedTitle: 'Predlog odobren',
      rejectedTitle: 'Predlog zavrnjen',
      vaultClaimed: 'Trezor izpraznjen',
      crateClaimed: 'Zlata skrinjica odprta',
      levelUp: 'HQ stopnja povišana',
      authFallback: 'Prijava preusmerjena — do zaključka deluje Simulacija.',
      syncError: 'Baza ni dosegljiva — deluje lokalna Simulacija.',
    },
    canvasHints: {
      tapBot: 'Klikni robota za +RX ali odpri postajo',
      unlockAt: 'Odkleni',
      goldenCrate: 'Zlata skrinjica!',
      resetView: 'Centriraj pogled',
    },
    stage2: {
      openButton: 'Supabase SQL & GitHub izvoz',
      title: 'Stopnja 2 · Strežniški Anti-Cheat & Objava',
      subtitle: 'Poveži strežniške RPC funkcije v Supabase in prenesi samostojno datoteko za GitHub Pages.',
      authorityLabel: 'Avtoriteta ekonomije',
      modes: {
        simulation: 'Lokalna simulacija',
        basic_live: 'Supabase osnovna sinhronizacija',
        rpc_verified: 'Strežniški RPC Anti-Cheat aktiven',
      },
      healthTitle: 'Stanje RAXDEV Supabase povezave',
      testConnection: 'Preveri povezavo',
      testing: 'Preverjam...',
      checkAuth: 'Google Auth seja',
      checkProfiles: 'Deljena denarnica (profiles)',
      checkApprovals: 'Čakalna vrsta (approvals)',
      checkPool: 'Nagradni sklad (weekly_prize_pool)',
      checkRpc: 'Anti-Cheat RPC funkcije (Stopnja 2)',
      ready: 'Aktivno',
      pendingSetup: 'Zaženi SQL',
      signInNeeded: 'Potrebna prijava',
      sqlTitle: '1. Supabase Anti-Cheat SQL migracija',
      sqlSubtitle: 'Prilepi to skripto v Supabase SQL Editor (idempotentna — varna za večkratni zagon).',
      copySql: 'Kopiraj SQL',
      copiedSql: 'SQL kopiran',
      downloadSql: 'Prenesi .sql',
      exportTitle: '2. Objava na raxdev-apps.github.io/bothq/',
      exportSubtitle: 'Prenesi popolnoma samostojno, eno-datotečno verzijo index.html z vgrajenim 60 FPS pogonom in Supabase klientom.',
      downloadSingleFile: 'Prenesi bothq/index.html',
      exportStep1: 'V namenskem repozitoriju raxdev-apps/bothq shrani preneseno datoteko v koren kot index.html in vklopi GitHub Pages.',
      exportStep2: 'Po objavi bo naslov raxdev-apps.github.io/bothq/ samodejno aktiven in povezan s portalom RAXDEV.',
      exportReadyToast: 'Datoteka index.html za raxdev-apps/bothq prenesena',
      exportMissingToast: 'Izvozna datoteka ni bila najdena — poskusi ponovno po osvežitvi.',
    },
    studio3d: {
      openButton: '3D Studio',
      backToWorkshop: 'Delavnica',
      soloView: 'RX Astro',
      lineupView: 'Vseh 6',
      cornerView: 'V kotu',
      heroSubtitle: 'Glavni RAXDEV RX Astro lik',
      lineupTitle: 'Ekipa vseh 6 RX Astro agentov',
      cornerTitle: 'Predogled v spodnjem desnem kotu (RAXDEV & Google)',
      cornerHint: '1 klik = 3x + Chat · 2 klika = Vrtinec · Povleci za premik',
      cornerCardTitle: 'RAXDEV Portal & Google Meni',
      cornerCardBody: 'Tako bo RX Astro deloval na RAXDEV strani: na 1 klik se 3x poveča in odpre chat, na 2 klika se zavrti v vrtinec kock, lahko pa ga tudi prosto premikaš po strani.',
      cornerChatGreeting: 'Živjo! Sem RX Astro. Spremljam tvoje RX točke skozi vse RAXDEV aplikacije — kako ti lahko pomagam?',
      cornerChatPlaceholder: 'Vprašaj RX Astro...',
      cornerBubbles: [
        '+25 RX!',
        'Živjo! Sem RX Astro — kako ti pomagam?',
        'RX točke iz BotHQ odklepajo nagrade povsod!',
        'Z veseljem te spremljam po RAXDEV aplikacijah!',
      ],
      autoSpin: 'Vrtenje',
      hideControls: 'Skrij kontrole',
      showControls: 'Pokaži kontrole',
      dragHint: 'Povleci za 360° · Klikni robota',
      tapTest: 'Tap odziv',
      vortexBtn: 'Vrtinec kock',
      pop3xBtn: '3x Povečava',
      poses: {
        idle: 'Sproščeno',
        walk: 'Hoja',
        work: 'Delo',
        coffee: 'Kava',
        overdrive: 'Overdrive',
      },
    },
    agents: {
      scout: {
        name: 'RXDEV1',
        role: '1. Pisarna · Globalni pomočnik',
        workstation: 'Glavna RXDEV1 radarska pisarna',
        ability: 'Edini pomočnik na portalu in v igrah. Ob 3:00 ponoči opravi avtomatski pohod in prinese sveže ideje, popravke ter dnevni izziv.',
        bio: 'Zeleni RXDEV1 povezuje celoten RAXDEV ekosistem in hrani vse pisarne z idejami.',
      },
      oracle: {
        name: 'ARHITEKT',
        role: '2. Pisarna · Prompti & načrti',
        workstation: 'Holografska načrtovalna miza',
        ability: 'Prevzame ideje od RXDEV1 in iz njih ustvarja uporabne prompte, bližnjice in načrte (offline knjižnica promptov).',
        bio: 'Pretvarja surove nočne ideje v jasne načrte in pripravljene prompte.',
      },
      manager: {
        name: 'BANKIR',
        role: '3. Pisarna · Trezor & statistika',
        workstation: 'Osrednji finančni trezor',
        ability: 'Beleži osebno statistiko, dnevni niz, donosnost pisarn in sezonsko lestvico. Upravlja 8-urni trezor in svetuje pri vlaganju RX.',
        bio: 'S skodelico espressa skrbi za rast tvojega RX premoženja in sezonskih RXP točk.',
      },
      closer: {
        name: 'KREATIVC',
        role: '4. Pisarna · Teme, zvok & skini',
        workstation: 'Kreativni dizajnerski studio',
        ability: 'Skrbi za izgled portala, zvočne profile, vizualne teme in preobleke (skine) za vse odklenjene 3D robotke.',
        bio: 'Oblikuje prepoznaven slog celotnega portala in skrbi za vizualne nadgradnje.',
      },
      sparky: {
        name: 'ANALITIK / QA',
        role: '5. Pisarna (Extra) · +15 % HQ',
        workstation: 'Diagnostični QA laboratorij',
        ability: 'Pregleduje ideje in prompte, predlaga hitre popravke (bugfixe), optimizira proizvodnjo (+15 % celotnemu HQ) in pripravlja poročila.',
        bio: 'Dodatni specialist, ki z natančno diagnostiko dvigne izkoristek celotne stavbe.',
      },
      creator: {
        name: 'INŽENIR',
        role: '6. Pisarna (Extra) · +20 % HQ',
        workstation: 'Koordinacijska inženirska miza',
        ability: 'Povezuje pisarne v samodejni tok dela, pripravlja prehod v Fazo 2–3 in pospeši nabiranje RX za vse aktivne robotke (+20 % HQ).',
        bio: 'Dodatni specialist za avtomatizacijo delovne verige in širitev v stolpnico.',
      },
    },
  },
  en: {
    backToPortal: 'RAXDEV',
    modeLive: 'Live Sync',
    modeSim: 'Simulation',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    signedInAs: 'Signed in',
    rxCoins: 'RX',
    gems: '💎',
    lp: 'RXP',
    hqLevel: 'HQ',
    mute: 'Mute audio',
    unmute: 'Unmute audio',
    tabs: {
      office: 'Office',
      approvals: 'Approvals',
      logs: 'Logs',
      league: 'League',
    },
    overdrive: {
      cta: '2× Turbo',
      active: '2× Turbo',
      readyHint: 'Spend 35 ⚡ Energy for 2 hours of 2× Turbo production',
    },
    inspector: {
      level: 'Level',
      locked: 'Locked Office',
      outputRx: 'RX Production',
      outputLp: 'Seasonal RXP',
      overclockProgress: 'Next Overclock (+5%)',
      nextOverclock: 'Milestone Lvl',
      upgrade: 'Upgrade',
      unlock: 'Unlock',
      tapBoost: 'Boost (+RX)',
      needMoreRx: 'Need more RX',
      teamBuff: 'HQ Team Bonus',
      offlineCap: 'Offline Cap',
      overdriveBonus: 'HQ Optimization',
      crateFinder: 'Prompt Library',
      close: 'Close',
    },
    office: {
      title: 'Command Office',
      subtitle: 'Manage all 6 RAXDEV stations and your offline earnings vault.',
      vaultTitle: 'Passive & Offline Vault',
      vaultEmpty: 'Vault accumulates earnings while away and during operations.',
      vaultCap: 'Capacity',
      claimNormal: 'Claim 100%',
      claimOverdrive: 'Claim 2x + Overdrive',
      agentsHeading: 'Workstations',
      unlockedCount: 'unlocked',
      focusStation: 'Focus',
    },
    approvals: {
      title: 'Approvals Inbox',
      subtitleLive: 'Real nightly proposals synced from your RAXDEV Supabase database.',
      subtitleSim: 'Simulated Scout proposals (sign in with Google for Live Sync).',
      approve: 'Approve',
      reject: 'Reject',
      approved: 'Approved',
      rejected: 'Rejected',
      emptyTitle: 'All proposals processed',
      emptyBody: 'Scout is scanning fresh opportunities for the next cycle.',
      refresh: 'Refresh',
      generateSim: 'Run Scout Scan',
    },
    logs: {
      title: 'Agent Logs',
      subtitleLive: 'Live reports from agent_logs paired with recent office actions.',
      subtitleSim: 'History of simulated agent completions and workshop events.',
      empty: 'No log entries recorded yet.',
    },
    league: {
      title: 'Weekly League',
      subtitle: 'Earn League Points (LP) to climb divisions and share the weekly prize pool.',
      yourRank: 'Your Rank',
      promotionZone: 'Promotion Zone (Top 15)',
      prizePoolTitle: 'Model A · Weekly Prize Pool',
      prizePoolSubtitle: 'Transparent ad & sponsor pool split with zero player wagers.',
      poolPlayerShare: '40% Player Prize Pool',
      poolPlatformShare: '60% Platform Operations',
      weeklyPoolValue: 'Estimated Weekly Pool',
      rewardGemsTier: 'Top Placement Reward',
      tiers: {
        bronze: { name: 'Bronze Garage', perk: 'Top 15 promote to Silver Workshop' },
        silver: { name: 'Silver Workshop', perk: 'Top 15 promote to Gold Lab' },
        gold: { name: 'Gold Lab', perk: 'Top 10 promote · Top 3 earn Reward Gems' },
        diamond: { name: 'Diamond HQ', perk: 'Elite division · Top 10 share the weekly pool' },
      },
    },
    toasts: {
      unlocked: 'Workstation Unlocked',
      upgraded: 'Station Upgraded',
      overclockHit: 'Overclock Milestone (+5%)',
      overdriveStarted: '2x Coffee Overdrive Engaged',
      approvedTitle: 'Proposal Approved',
      rejectedTitle: 'Proposal Rejected',
      vaultClaimed: 'Vault Collected',
      crateClaimed: 'Golden Crate Opened',
      levelUp: 'HQ Level Up',
      authFallback: 'Sign-in redirect triggered — Simulation stays active.',
      syncError: 'Database unreachable — running local Simulation.',
    },
    canvasHints: {
      tapBot: 'Tap a bot for +RX or inspect station',
      unlockAt: 'Unlock',
      goldenCrate: 'Golden Crate!',
      resetView: 'Reset View',
    },
    stage2: {
      openButton: 'Supabase SQL & GitHub Export',
      title: 'Stage 2 · Server Anti-Cheat & Deploy',
      subtitle: 'Enable server-authoritative Supabase RPC functions and download the standalone GitHub Pages bundle.',
      authorityLabel: 'Economy Authority',
      modes: {
        simulation: 'Local Simulation',
        basic_live: 'Supabase Basic Sync',
        rpc_verified: 'Server RPC Anti-Cheat Verified',
      },
      healthTitle: 'RAXDEV Supabase Connection Status',
      testConnection: 'Test Connection',
      testing: 'Checking...',
      checkAuth: 'Google Auth Session',
      checkProfiles: 'Shared Wallet (profiles)',
      checkApprovals: 'Approvals Queue (approvals)',
      checkPool: 'Prize Pool (weekly_prize_pool)',
      checkRpc: 'Anti-Cheat RPC Functions (Stage 2)',
      ready: 'Active',
      pendingSetup: 'Run SQL',
      signInNeeded: 'Sign-in required',
      sqlTitle: '1. Supabase Anti-Cheat SQL Migration',
      sqlSubtitle: 'Paste this idempotent script into your Supabase SQL Editor to activate server-validated upgrades and offline claims.',
      copySql: 'Copy SQL',
      copiedSql: 'SQL Copied',
      downloadSql: 'Download .sql',
      exportTitle: '2. Deploy to raxdev-apps.github.io/bothq/',
      exportSubtitle: 'Download a completely self-contained single-file index.html bundle with the 60 FPS Canvas engine and Supabase client built in.',
      downloadSingleFile: 'Download bothq/index.html',
      exportStep1: 'Save the downloaded file as index.html in the root of your dedicated raxdev-apps/bothq repository and enable GitHub Pages.',
      exportStep2: 'Once published, raxdev-apps.github.io/bothq/ goes live automatically with your RAXDEV portal link.',
      exportReadyToast: 'Downloaded index.html for raxdev-apps/bothq',
      exportMissingToast: 'Standalone export bundle not found — please refresh and retry.',
    },
    studio3d: {
      openButton: '3D Studio',
      backToWorkshop: 'Workshop',
      soloView: 'RX Astro',
      lineupView: 'All 6',
      cornerView: 'Corner',
      heroSubtitle: 'Flagship RAXDEV RX Astro Mascot',
      lineupTitle: 'All 6 RX Astro Agents',
      cornerTitle: 'Live Bottom-Right Corner Preview (Portal & Google)',
      cornerHint: '1 click = 3x + Chat · 2 clicks = Vortex · Drag to move',
      cornerCardTitle: 'RAXDEV Portal & Google Menu',
      cornerCardBody: 'Live preview of RX Astro on the RAXDEV portal: 1 click pops 3x & opens chat, 2 clicks spins the cube vortex, and you can drag him anywhere on the page.',
      cornerChatGreeting: 'Hi! I am RX Astro. I track your RX points across every RAXDEV app — how can I help?',
      cornerChatPlaceholder: 'Ask RX Astro...',
      cornerBubbles: [
        '+25 RX!',
        'Hi! I am RX Astro — how can I help?',
        'BotHQ RX points unlock rewards across all apps!',
        'Happy to guide you across RAXDEV!',
      ],
      autoSpin: 'Auto-Spin',
      hideControls: 'Hide Controls',
      showControls: 'Show Controls',
      dragHint: 'Drag to orbit 360° · Tap bot',
      tapTest: 'Tap Burst',
      vortexBtn: 'Cube Vortex',
      pop3xBtn: '3x Pop',
      poses: {
        idle: 'Idle',
        walk: 'Walk',
        work: 'Work',
        coffee: 'Coffee',
        overdrive: 'Overdrive',
      },
    },
    agents: {
      scout: {
        name: 'RXDEV1',
        role: '1st Office · Global Helper',
        workstation: 'Primary RXDEV1 Radar Office',
        ability: 'Sole helper across the portal and games. Runs the 3:00 AM automated patrol for fresh ideas, bugfixes, and daily challenges.',
        bio: 'Emerald RXDEV1 connects the entire RAXDEV ecosystem and feeds every office with ideas.',
      },
      oracle: {
        name: 'ARCHITECT',
        role: '2nd Office · Prompts & Blueprints',
        workstation: 'Holographic Blueprint Table',
        ability: 'Takes RXDEV1 ideas and turns them into actionable prompts, shortcuts, and plans (offline prompt library).',
        bio: 'Transforms raw nightly discoveries into crisp blueprints and reusable prompts.',
      },
      manager: {
        name: 'BANKER',
        role: '3rd Office · Vault & Analytics',
        workstation: 'Central Financial Vault',
        ability: 'Tracks personal stats, daily streaks, office ROI, and seasonal rankings. Manages the 8-hour vault and investment guidance.',
        bio: 'Keeps your RX vault thriving and guides smart reinvestment across offices.',
      },
      closer: {
        name: 'CREATIVE',
        role: '4th Office · Themes, Audio & Skins',
        workstation: 'Creative Design Studio',
        ability: 'Manages portal visuals, sound profiles, visual themes, and 3D robot skins across your unlocked crew.',
        bio: 'Crafts the signature look and feel of the portal and robot customizations.',
      },
      sparky: {
        name: 'ANALYST / QA',
        role: '5th Office (Extra) · +15% HQ',
        workstation: 'Diagnostic QA Laboratory',
        ability: 'Reviews ideas and prompts, suggests quick bugfixes, optimizes output (+15% to entire HQ), and prepares reports.',
        bio: 'Extra specialist boosting whole-building efficiency through precision QA.',
      },
      creator: {
        name: 'ENGINEER',
        role: '6th Office (Extra) · +20% HQ',
        workstation: 'Automation & Coordination Desk',
        ability: 'Links offices into an automated workflow, prepares Phase 2–3 expansion, and accelerates RX output for all active bots (+20% HQ).',
        bio: 'Extra specialist uniting the production chain for future tower expansion.',
      },
    },
  },
};
