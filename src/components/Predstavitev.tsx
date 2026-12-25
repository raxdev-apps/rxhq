/* Predstavitvena stran RXHQ. Vse slike so posnete v igri: isti pogled na vas ob različnih dnevih. */
import React, { useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
import r0 from '../assets/pred/rast0.webp';
import r1 from '../assets/pred/rast1.webp';
import r2 from '../assets/pred/rast2.webp';
import r3 from '../assets/pred/rast3.webp';
import r0m from '../assets/pred/rast0m.webp';
import r1m from '../assets/pred/rast1m.webp';
import r2m from '../assets/pred/rast2m.webp';
import r3m from '../assets/pred/rast3m.webp';
import p0 from '../assets/pred/post0.webp';
import p1 from '../assets/pred/post1.webp';
import p2 from '../assets/pred/post2.webp';
import p3 from '../assets/pred/post3.webp';
import p4 from '../assets/pred/post4.webp';
import p5 from '../assets/pred/post5.webp';
import kovnica from '../assets/pred/kovnica.webp';
import sklad from '../assets/pred/sklad.webp';
import pisarne from '../assets/pred/pisarne.webp';
import linija from '../assets/pred/linija.webp';
import denSl from '../assets/pred/den-sl.webp';
import denEn from '../assets/pred/den-en.webp';
import k1 from '../assets/pred/kraj1.webp';
import k2 from '../assets/pred/kraj2.webp';
import k3 from '../assets/pred/kraj3.webp';
import k4 from '../assets/pred/kraj4.webp';
import { ROBOT_STILLS } from '../three/robotStills';
import { soundEngine } from '../services/sound';
import type { AuthUserProfile, Lang } from '../types/bothq';
import { Ikona } from '../vas/Ikone';
import * as G from '../vas/pravila';
import { vas } from '../vas/stanje';
import { RxHqVoxelLogo } from './RxHqVoxelLogo';
import { RxPortalHubButton } from './GooglePortalModal';
import './predstavitev.css';

const RAST = [[r0, r0m], [r1, r1m], [r2, r2m], [r3, r3m]];
const POST = [p0, p1, p2, p3, p4, p5], KRAJ = [k1, k2, k3, k4];
const KOV = Object.entries(import.meta.glob('../assets/pred/kov[0-5].webp', { eager: true, import: 'default' }) as Record<string, string>).sort(([a], [b]) => a.localeCompare(b)).map(([, u]) => u);
const ZIVE = import.meta.glob('../assets/app-icons/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const IGRE: [string, string][] = [['avtoplac', 'Avtoplac'], ['sproxi', 'Sproxi'], ['rakagame', 'RAKAGAME'], ['looloot', 'LooLoot'], ['ratescape', 'RATESCAPE'], ['ratescape-academy', 'Ratescape Academy'], ['life-path', 'Life Path'], ['chefdice', 'ChefDice'], ['breath', 'Breath'], ['kolaps', 'Kolaps SI']];

interface Props {
  lang: Lang;
  authUser?: AuthUserProfile | null;
  skip: boolean;
  onSkip: (v: boolean) => void;
  onToggleLang: () => void;
  onPortal: () => void;
  portalOpen: boolean;
  onEnter: () => void;
}

export const Predstavitev: React.FC<Props> = ({ lang, authUser, skip, onSkip, onToggleLang, onPortal, portalOpen, onEnter }) => {
  const sl = lang === 'sl', L = (a: string, b: string) => (sl ? a : b);
  const [dan, setDan] = useState(3), [post, setPost] = useState(1), dotaknil = useRef(false);
  const [glasba, setGlasba] = useState(() => soundEngine.isMusicEnabled() && !soundEngine.isMuted());
  useEffect(() => soundEngine.subscribe(() => setGlasba(soundEngine.isMusicEnabled() && !soundEngine.isMuted())), []);
  // Enkrat, ob prihodu: vas zraste od prvega dne do ravni 100. Nato vodi samo igralec.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ure = [0, 1, 2, 3].map((d, i) => window.setTimeout(() => { if (!dotaknil.current) setDan(d); }, 500 + i * 1100));
    return () => ure.forEach(clearTimeout);
  }, []);
  const zacel = vas.post[0] > 0 || G.krog(vas) > 0;
  const vstopi = zacel ? L('Nadaljuj igro', 'Continue playing') : L('Začni graditi', 'Start building');
  const DNEVI: [string, string][] = [
    [L('Prvi dan', 'First day'), L('Prazna parcela, prvi robotek in gradbišče za Kovnico.', 'An empty plot, the first robot and a building site for the Mint.')],
    [L('Dan pozneje', 'A day later'), L('Les in opeka tečeta po trakovih, Kovnica že dela.', 'Wood and brick ride the belts and the Mint is running.')],
    [L('Po tednu', 'After a week'), L('Vseh šest delavnic dela, Kovnica dobi zlato kupolo.', 'All six workshops are running and the Mint gets its golden dome.')],
    [L('Raven 100', 'Level 100'), L('Kovnica naredi 40.000 mRX na uro. Mesto je dokončano.', 'The Mint makes 40,000 mRX an hour. The city is complete.')],
  ];
  const r = G.ROB[post];
  return (
    <div className="pr" role="dialog" aria-modal="true" aria-label={L('Dobrodošel v RXHQ', 'Welcome to RXHQ')}>
      <section className="pr-vrh">
        <div className="pr-slike" aria-hidden="true">{RAST.map(([a, m], i) => <picture key={i} className={i <= dan ? 'da' : ''}><source media="(max-width:700px)" srcSet={m} /><img src={a} alt="" decoding="async" /></picture>)}</div>
        <header className="pr-gl">
          <RxHqVoxelLogo height={26} />
          <span className="pr-raz" />
          <button type="button" className="pr-ik" onClick={onToggleLang} aria-label={L('Switch to English', 'Preklopi v slovenščino')}>{sl ? 'EN' : 'SL'}</button>
          <button type="button" className="pr-ik" aria-pressed={glasba} aria-label={glasba ? L('Izklopi glasbo', 'Music off') : L('Vklopi glasbo', 'Music on')} onClick={() => soundEngine.setMusicEnabled(!glasba)}>{glasba ? <Music size={18} /> : <VolumeX size={18} />}</button>
          <RxPortalHubButton active={portalOpen} signedIn={Boolean(authUser)} sizeClass="w-11 h-11" onClick={onPortal} title={L('Google račun in RX Portal', 'Google account and RX Portal')} ariaLabel={L('Odpri Google račun in RX Portal', 'Open Google account and RX Portal')} />
        </header>
        <div className="pr-uvod">
          <h1>{L('Zgradi mesto, ki dela, ko te ni.', 'Build a city that works while you’re away.')}</h1>
          <p>{L('Šest robotkov, šest materialov in Kovnica, ki dela mRX zate. Brezplačno, v brskalniku.', 'Six robots, six materials and a Mint that makes mRX for you. Free, in your browser.')}</p>
          <button type="button" className="pr-cta" onClick={onEnter}>{vstopi}</button>
        </div>
        <div className="pr-cas">
          <p aria-live="polite">{DNEVI[dan][1]}</p>
          <div role="group" aria-label={L('Kako raste mesto', 'How the city grows')}>{DNEVI.map(([n], i) => <button key={n} type="button" aria-pressed={i === dan} className={i <= dan ? 'da' : ''} onClick={() => { dotaknil.current = true; soundEngine.playTap(); setDan(i); }}>{n}</button>)}</div>
        </div>
      </section>

      <main>
        <section className="pr-pot">
          <h2>{L('Od hloda do kovanca', 'From log to coin')}</h2>
          <ol>
            <li><img src={p0} alt="" loading="lazy" /><h3>{L('Delavnica naredi material', 'A workshop makes material')}</h3><p>{L('Mali robotki žagajo, žgejo in talijo, tudi ko igro zapreš.', 'Mini robots saw, fire and smelt, even when the game is closed.')}</p></li>
            <li><img src={sklad} alt="" loading="lazy" /><h3>{L('Skladišče raste v višino', 'The warehouse grows upward')}</h3><p>{L('Vsaka barva ima svoje regale. Dodaš jim nadstropja, vse do šestega.', 'Each colour has its own shelves. Add floors, all the way up to six.')}</p></li>
            <li><img src={kovnica} alt="" loading="lazy" /><h3>{L('Kovnica kuje mRX', 'The Mint makes mRX')}</h3><p>{L('Zaloge porabiš za novo raven, ta pa da več mRX na uro. Poln sef pobereš z enim dotikom.', 'Spend your stock on the next level for more mRX per hour. Collect a full vault with one tap.')}</p></li>
          </ol>
        </section>

        <section className="pr-novo pr-kov">
          <div><h2>{L('Kovnica se šestkrat spremeni', 'The Mint changes six times')}</h2><p>{L('Najprej jo postaviš iz lesa. Vsaka nova barva jo prezida, dokler ne dobi zlate kupole.', 'You first build it from wood. Every new colour rebuilds it, until it gets a golden dome.')}</p></div>
          <ul>{KOV.map((s, i) => <li key={i}><img src={s} alt="" loading="lazy" /><span>{G.KOV_IME[i][lang]}</span></li>)}</ul>
        </section>

        <section className="pr-ekipa">
          <div className="pr-post"><img key={post} src={POST[post]} alt={`${r.postaja[lang]}, ${r.mat[lang]}`} />
            <div className="pr-kdo" style={{ '--c': r.c } as React.CSSProperties}><img src={ROBOT_STILLS[r.id]} alt="" /><div><b>{G.polno(post, lang)}</b><span>{r.postaja[lang]}, {r.mat[lang]}</span></div></div></div>
          <div><h2>{L('Šest robotkov, vsak s svojim poklicem', 'Six robots, each with a trade')}</h2>
            <p>{L('Začneš z Mojstrom in lesom. Vsak naslednji robotek prinese nov material in novo barvo v mesto.', 'You start with Craftsman and wood. Each new robot brings a new material and a new colour to the city.')}</p>
            <div className="pr-izb" role="group" aria-label={L('Izberi robotka', 'Choose a robot')}>{G.ROB.map((x, i) => <button key={x.id} type="button" aria-pressed={i === post} style={{ '--c': x.c } as React.CSSProperties} onClick={() => { soundEngine.playTap(); setPost(i); }}><Ikona k={i} c={x.c} /><b>{x.ime[lang]}</b><span>{x.mat[lang]}</span></button>)}</div>
          </div>
        </section>

        <section className="pr-linija">
          <div><h2>{L('Šest pisarn, en izdelek', 'Six offices, one product')}</h2><p>{L('Izdelek potuje od Mojstra do Bankirja, vsak robotek doda svoj del. Ko je polica polna, tovornjak odpelje škatle, ti pa dobiš mRX.', 'A product travels from Craftsman to Banker and every robot adds a part. When the shelf is full, the truck takes the boxes away and you get mRX.')}</p></div>
          <img src={pisarne} alt={L('Pisarne robotkov', 'The robots’ offices')} loading="lazy" />
          <img src={linija} alt={L('Polne police in tovornjak', 'Full shelves and the truck')} loading="lazy" />
        </section>

        <section className="pr-novo">
          <div><h2>{L('Na ravni 100 se začne Novo mesto', 'At level 100, a New city begins')}</h2><p>{L('Dobiš 300 💎, zlatega robotka in novo pokrajino. Staro mesto ostane ob poti kot maketa, zato se vidi, koliko si jih že zgradil.', 'You get 300 💎, a golden robot and a new landscape. Your old city stays by the path as a model, so everyone can see how many you have built.')}</p></div>
          <ul>{KRAJ.map((s, i) => <li key={i}><img src={s} alt="" loading="lazy" /><span>{G.POKRAJINE[i + 1][lang]}</span></li>)}</ul>
        </section>

        <section className="pr-rx">
          <div className="pr-tel"><img src={sl ? denSl : denEn} alt={L('Denarnica v igri na telefonu', 'The in-game wallet on a phone')} loading="lazy" /></div>
          <div>
            <h2>{L('Kar zaslužiš tukaj, velja povsod', 'What you earn here works everywhere')}</h2>
            <dl><div><dt><Ikona k="mrx" c="#f4f8f6" />1.000 mRX</dt><dd><Ikona k="rx" c="#35d07f" />1 RX</dd></div><div><dt><Ikona k="rx" c="#35d07f" />100 RX</dt><dd><Ikona k="dia" c="#7fd8ff" />1 {L('diamant', 'diamond')}</dd></div></dl>
            <p>{L('En Google račun hrani RX in diamante za vse igre RAXDEV. Porabiš jih, kjer želiš.', 'One Google account keeps your RX and diamonds for every RAXDEV game. Spend them wherever you like.')}</p>
            <ul>{IGRE.map(([id, ime]) => <li key={id}><img src={ZIVE[`../assets/app-icons/${id}.webp`]} alt="" loading="lazy" />{ime}</li>)}</ul>
          </div>
        </section>

        <section className="pr-konec">
          <img src={r0} alt="" loading="lazy" />
          <div><h2>{zacel ? L('Tvoje mesto te čaka', 'Your city is waiting') : L('Tvoja parcela je še prazna', 'Your plot is still empty')}</h2><button type="button" className="pr-cta" onClick={onEnter}>{vstopi}</button><label><input type="checkbox" checked={skip} onChange={(e) => onSkip(e.target.checked)} />{L('Naslednjič odpri kar igro', 'Next time, open the game directly')}</label></div>
        </section>
        <footer><span>© 2026 RAXDEV</span><a href="https://raxdev-apps.github.io/">{L('Vse igre RAXDEV', 'All RAXDEV games')}</a><a href="https://raxdev-apps.github.io/pravice.html#ekonomija">{L('Pravila RX', 'RX rules')}</a><a href="https://raxdev-apps.github.io/zasebnost.html">{L('Zasebnost', 'Privacy')}</a></footer>
      </main>
    </div>
  );
};
