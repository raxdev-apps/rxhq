/* Vmesnik vasi: denar in material zgoraj, naslednji cilj in pet gumbov spodaj, napisi nad hiškami ter vsa okna v istem slogu. */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as G from './pravila';
import { vas } from './stanje';
import type { Igra3D, Izbor, Pogled } from './Vas3D';
import type { Lang } from '../types/bothq';
import { Pisarna } from './Pisarna';
import { Skladisce, skatel } from './Skladisce';
import { igralecNapreduje } from '../services/activity';
import { ORAH_OD } from './orah';
import zeleniOrah from '../assets/orah/zeleni.webp';
import zlatiOrah from '../assets/orah/zlati.webp';
import { Logotip } from '../components/RxHqVoxelLogo';
import { Ikona } from './Ikone';
import { Crta, Gumb, N, Vrsta, Zav } from './okna';
import { Nagrade, type NagradeProps } from './Nagrade';
import { Denarnica, type DenarnicaProps } from './Denarnica';
import { Diamanti } from './Diamanti';
import { DomPrijateljev, oken, prijateljev } from './DomPrijateljev';
import { noviPrijatelji, useEkipa, videniPrijatelji } from '../services/povabi';
import { EVRI } from '../data/evri';
import { getRaxdevBridge } from '../services/raxdevBridge';
import { Trgovina, type TrgovinaProps } from './Trgovina';
import { ROBOT_STILLS } from '../three/robotStills';
import { usePorocilo } from '../services/activity';
import { soundEngine } from '../services/sound';
import { ponoviVodic } from './Vodic';
import { Energija } from './Energija';
import { setUiTheme, useUiTheme } from '../theme/uiTheme';
import type { AgentLogItem } from '../types/bothq';
import znakPortal from '../assets/usnje/portal.webp';
import znakPrijavljen from '../assets/usnje/portal-odprt.webp';
import kov1 from '../assets/kovnice/k1.webp';
import kov2 from '../assets/kovnice/k2.webp';
import kov3 from '../assets/kovnice/k3.webp';
import kov4 from '../assets/kovnice/k4.webp';
import kov5 from '../assets/kovnice/k5.webp';
import kov6 from '../assets/kovnice/k6.webp';
import { korakNaprej, pot } from './pot';
import './vas.css';
import './usnje.css';

const KOV_SLIKA = [kov1, kov2, kov3, kov4, kov5, kov6];

export type Okno = NonNullable<Izbor> | { v: 'vec' | 'nar' | 'sir' | 'nas' | 'mesto' | 'soba' | 'pomoc' | 'mat' | 'nag' | 'den' | 'trg' | 'dod' | 'dne' | 'ene'; i: number } | null;
export interface VasAkcije {
  poberi: () => void;
  dvigniPis: (i: number) => void;
  zbudi: (i: number) => void;
  postaja: (i: number, kol: number) => void;
  kovnica: () => void;
  siri: (s: number) => void;
  novoMesto: () => void;
  oddaj: (id: string) => void;
  tovornjak: () => void;
  skladisce: () => void;
  odpriKovnico: () => void;
  odpriDelavnico: (i: number) => void;
  odpriHiso: (i: number) => void;
  nadstropje: (i: number) => void;
  odpri: (kam: 'portal' | 'studio' | 'sestanek' | 'racun' | 'uvod') => void;
  turbo: () => void;
  zaboj: () => void;
  dron: () => void;
  jezik: () => void;
  zvok: () => void;
}
interface Props {
  lang: Lang; mrx: number; rx: number; gems: number; energy: number; turboDo: number | null;
  zaboj: boolean; dron: boolean; prijavljen: boolean; skupniRacun: boolean; naloge: number; predlogi: number; 
  /** Ali je odprto drugo veliko okno (trgovina, liga ...). */
  zakrito: boolean;
  igra: Igra3D | null;
  pogled: Pogled; okno: Okno;
  nastavi: (p: Pogled, o: Okno) => void;
  akcije: VasAkcije;
  nag: Omit<NagradeProps, 'lang' | 'odprto' | 'turbo' | 'sestanek'>;
  den: Omit<DenarnicaProps, 'lang' | 'mrx' | 'rx' | 'gems' | 'trgovina'>;
  trg: Omit<TrgovinaProps, 'lang' | 'rx' | 'gems'>;
  dnevnik: AgentLogItem[];
}

const Mat = ({ ime, vr, d, c, k }: { ime: string; vr: string; d: number; c: string; k?: number | string }) => <Vrsta ime={<>{k !== undefined && <Ikona k={k} c={c} />}{ime}</>} vr={vr} d={d} c={c} />;
/** Orah na gumbu: ob pobiranju se bo odprl. Zlat, ko je sef poln. */
const Orah = ({ zlat }: { zlat: boolean }) => <i aria-hidden="true" style={{ backgroundImage: `url(${zlat ? zlatiOrah : zeleniOrah})` }} />;
/** Vse, kar okno potrebuje: naslov na leseni plošči, znak ob njem in vsebina. */
interface Vs { n: string; p?: string; z?: string | number; img?: string; spi?: boolean; ik?: React.ReactNode; t: React.ReactNode }
const barva = (c: string) => ({ '--c': c }) as React.CSSProperties;

const NAPISI = [...G.ROB.map((r, i) => ({ v: 'post' as const, i, c: r.c })), { v: 'kov' as const, i: 6, c: '#e9b949' }, ...G.ROB.map((r, i) => ({ v: 'pis' as const, i, c: r.c })), { v: 'skl' as const, i: 0, c: '#35d07f' }, { v: 'soba' as const, i: 0, c: '#e9b949' }, { v: 'soba' as const, i: 1, c: '#35d07f' }, { v: 'dom' as const, i: 0, c: '#35d07f' }];
const zaprta = (i: number) => !(i ? G.studioOdprt(vas) : G.sejnaOdprta(vas));

export const VasUI: React.FC<Props> = (p) => {
  const { lang, igra, pogled, okno, nastavi, akcije } = p, sl = lang === 'sl', t = vas;
  const L = (a: string, b: string) => (sl ? a : b), st = (n: number) => G.st(n, lang);
  const [potrdi, setPotrdi] = useState(false), [kol, setKol] = useState(1), [zav, setZav] = useState('a'), zavB = useRef(false), [, risi] = useState(0), akt = usePorocilo(), eki = useEkipa(), novih = eki ? noviPrijatelji() : 0;
  const nap = useRef<(HTMLButtonElement | null)[]>([]);
  // številke osvežimo 4-krat na sekundo; elementi ostanejo isti, zato nič ne utripne
  useEffect(() => { const id = window.setInterval(() => { if (document.visibilityState === 'visible') risi((n) => n + 1); }, 250); return () => window.clearInterval(id); }, []);

  const lahkoPis = (i: number) => (t.pis[i] ? p.mrx >= G.cenaPis(t.pis[i]) && t.his[i] && t.post[i] >= G.maxP(t, i) : G.lahkoZbudi(t, i));
  const proste = !okno && !p.zakrito;

  // napisi nad prizorom: lega gre naravnost na element, brez izrisa Reacta
  const viden = useRef<boolean[]>([]), glava = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!igra) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), na = (x: number) => (Math.round(x * dpr) / dpr).toFixed(2);
    igra.naSlicico = (g) => {
      const e0 = g.x.renderer.domElement, w = e0.clientWidth, h = e0.clientHeight, ozko = w < 700; let lv = 0, ds = 0; const zas: number[][] = [];
      NAPISI.forEach((a, n) => {
        const e = nap.current[n]; if (!e) return;
        let kaze = proste && !g.prenasa && (a.v === 'pis' || a.v === 'skl' || a.v === 'soba' || a.v === 'dom' ? pogled === 'pisarne' : pogled === 'vas');
        if (a.v === 'soba') kaze = proste && !g.prenasa && pogled === 'pisarne' && zaprta(a.i);
        if (kaze && a.v === 'post') kaze = !!vas.pis[a.i] || a.i < 2 || !!vas.pis[a.i - 1];
        let x = 0, y = 0;
        if (kaze) {
          const q = g.oznaka(a.v, a.i), rob = viden.current[n] ? 0.03 : 0; x = q.x; y = q.y;
          const stran = ozko && a.v === 'post' && !!vas.pis[a.i];
          kaze = q.ok && y > (glava.current?.offsetHeight ?? 60) / h + 0.055 - rob && y < 1 - (ozko ? 156 : 100) / h + rob && (stran ? x > -0.9 && x < 2 : x > 0.02 - rob && x < 0.98 + rob);
          if (kaze && stran && (x < 0.02 || x > 0.98)) y = 0.5 + 0.08 * (x < 0.5 ? lv++ : ds++);
        }
        if (kaze !== viden.current[n]) { viden.current[n] = kaze; e.classList.toggle('da', kaze); }
        const m = kaze ? e.offsetWidth / 2 + 6 : 0;
        if (kaze) {
          // napisa se ne smeta prekrivati: poznejši se umakne za svojo višino
          const px = Math.max(m, Math.min(w - m, x * w)); let py = y * h;
          for (const [qx, qy, qm] of zas) if (Math.abs(px - qx) < m + qm - 8 && Math.abs(py - qy) < 40) py = py < qy ? qy - 40 : qy + 40;
          zas.push([px, py, m]); e.style.transform = `translate3d(${na(px)}px,${na(py)}px,0) translate(-50%,-100%)`;
        }
      });
    };
    return () => { igra.naSlicico = null; };
  }, [igra, pogled, proste]);

  const w0 = window.innerWidth < 700;
  /** Kratek zapis za ozka mesta: 52k namesto 52 tisoč. */
  const kr = (n: number) => G.st(n, lang, true).replace(' tisoč', 'k'), naUro = G.mrxUra(t) + (G.linOdprta(t) ? G.linUra(t, false) * G.SKATLA : 0);
  const turboOk = t.post[0] >= 10 || G.krog(t) > 0, kor = G.korak(t), c = G.cilj(t, p.mrx, lang), sf = Math.floor(t.sef), poln = t.sef >= G.sefMax(t) - 1, turbo = p.turboDo ? Math.max(0, (p.turboDo - Date.now()) / 36e5) : 0;
  const budne = G.ROB.map((_, i) => i).filter((i) => i < G.kovBarv(t) || t.post[i]), polnost = budne.reduce((x, i) => x + G.zaloga(t, i), 0) / budne.length;
  const imaDen = t.post[0] > 0 || G.krog(t) > 0;
  const star = G.krog(t) > 0, a2 = star || t.post[0] >= 10, a3 = star || t.pis[1] > 0, a4 = star || t.pis[2] > 0, a5 = G.barv(t) === G.N, lin = G.linOdprta(t), narOk = a4 && !lin ? t.nar.l.filter((o) => G.lahkoNar(t, o)).length : 0;
  const nagSt = imaDen ? (p.nag.niz.on ? 1 : 0) + (akt?.open ? 1 : 0) + (a2 ? p.naloge : 0) + (a4 && p.predlogi ? 1 : 0) : 0, meniNovo = novih > 0 || narOk > 0 || G.lahkoMesto(t) || (lin && t.lin.sk >= G.VELIKA);
  /** Delavnica, odprta na zavihku Skladišče. */
  const naSkl = (i: number) => { zavB.current = true; nastavi('vas', { v: 'post', i }); };
  const naCilj = () => {
    if (c.skl) { naSkl(c.i); return; }
    if (c.kam === 'sef') { akcije.poberi(); const n = G.cilj(t, p.mrx + sf, lang); if (n.kam === 'pis') nastavi('pisarne', { v: 'pis', i: n.i }); return; }
    if (c.kam === 'skl') { nastavi('pisarne', { v: 'skl', i: 0 }); return; }
    if (c.kam === 'mesto') nastavi('vas', { v: 'mesto', i: 0 }); else if (c.kam === 'pis') nastavi('pisarne', { v: 'pis', i: c.i }); else nastavi('vas', { v: c.kam as 'post' | 'kov', i: c.i });
  };
  const naDom = () => nastavi('pisarne', { v: 'dom', i: novih ? 1 : 0 });
  // prihod novega prijatelja: minibus pripelje, ko igralec odpre Dom
  useEffect(() => { if (okno?.v === 'dom' && okno.i === 1) { igra?.dom?.prihod(); videniPrijatelji(); } }, [okno]);
  const zapri = useCallback(() => nastavi(pogled, null), [nastavi, pogled]);
  // korak nazaj: okno, zavihek in mesto drsenja, kjer je igralec bil
  const telo = useRef<HTMLDivElement | null>(null), zad = useRef<{ p: Pogled; o: Okno }>({ p: pogled, o: null }), vrni = useRef<{ zav: string; y: number } | null>(null), yR = useRef(0);
  const nazaj = useCallback(() => { const k = pot.l.pop(); if (!k) { nastavi(pogled, null); return; } vrni.current = { zav: k.zav, y: k.y }; nastavi(k.p, k.o); }, [nastavi, pogled]);
  /** Spodnji zavihki začnejo novo pot. */
  const koren = (q: Pogled, o: Okno) => { pot.l = []; zad.current = { p: q, o: null }; nastavi(q, o); };
  useLayoutEffect(() => {
    const v0 = vrni.current, pr = zad.current; vrni.current = null;
    if (!okno) { if (!pot.drzi) pot.l = []; } else { pot.drzi = null; if (!v0 && pr.o) korakNaprej({ p: pr.p, o: pr.o, zav, y: yR.current }, okno); }
    zad.current = { p: pogled, o: okno };
    setPotrdi(false); setZav(v0 ? v0.zav : zavB.current ? 'b' : 'a'); zavB.current = false; risi((n) => n + 1);
    const y = v0?.y ?? 0; yR.current = y; requestAnimationFrame(() => { if (telo.current) telo.current.scrollTop = y; });
  }, [okno]);
  useEffect(() => { if (!okno) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') nazaj(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [okno, nazaj]);

  const vsebina = (): Vs | null => {
    if (!okno) return null;
    const i = okno.i, r = G.ROB[i] ?? G.ROB[0], ime = r.ime[lang], mat = r.mat[lang], rod = r.rod[lang];
    if (okno.v === 'mat') return { n: L('Materiali', 'Materials'), p: L('dotik te pelje v delavnico', 'tap one to go to its workshop'), ik: <Ikona k={0} c={G.ROB[0].c} />, t: <div className="m-l">{G.ROB.map((x, k) => t.pis[k] ? <button type="button" key={x.id} onClick={() => nastavi('vas', { v: 'post', i: k })}><Ikona k={k} c={x.c} /><span><span><b>{x.mat[lang]}</b><b>{st(t.mat[k])}</b></span><Crta d={t.his[k] ? G.zaloga(t, k) && t.nad[k] >= G.NADSTROPIJ ? G.zaloga(t, k) : t.mat[k] / G.drzi(t, k) : Math.min(1, t.mat[k] / G.HIS_CENA[k])} c={x.c} /><small>+{st(G.proizv(t, k) * (turbo > 0 ? 2 : 1))} {L('na uro', 'per hour')}{t.his[k] && G.polnoSkl(t, k) ? L(', skladišče je polno', ', the warehouse is full') : ''}</small></span></button>
      : <button type="button" key={x.id} className="zakl" onClick={() => nastavi('pisarne', { v: 'pis', i: k })}><Ikona k={k} c={x.c} /><span><b>{x.mat[lang]}</b><small>{L(`ko zbudiš: ${x.ime.sl}`, `when the ${x.ime.en} wakes up`)}</small></span><N k="klj" s={20} /></button>)}</div> };
    if (okno.v === 'nag') return { n: L('Nagrade', 'Rewards'), p: nagSt ? `${nagSt} ${L(nagSt === 1 ? 'čaka nate' : nagSt === 2 ? 'čakata nate' : nagSt < 5 ? 'čakajo nate' : 'čaka nate', 'waiting for you')}` : L('vse je pobrano', 'all collected'), ik: <N k="dar" s={27} c="#ffc93c" />, t: <Nagrade lang={lang} {...p.nag} odprto={{ naloge: a2, liga: a3, predlogi: a4 }} turbo={{ do: turbo, energija: p.energy, f: () => nastavi(pogled, { v: 'ene', i: 0 }) }} sestanek={() => akcije.odpri('sestanek')} /> };
    if (okno.v === 'ene') return { n: L('Energija', 'Energy'), p: L('poganja 2× Turbo', 'it powers 2× Turbo'), ik: <N k="str" s={27} c="#ffc93c" />, z: Math.floor(p.energy), t: <Energija lang={lang} odprt={turboOk} energija={p.energy} turbo={turbo} niz={p.nag.niz} vklopi={akcije.turbo} nagrade={() => nastavi(pogled, { v: 'nag', i: 0 })} trgovina={() => nastavi(pogled, { v: 'trg', i: 0 })} /> };
    if (okno.v === 'den') return { n: L('Denarnica', 'Wallet'), p: L('zamenjaj in porabi', 'convert and spend'), ik: <N k="me" s={27} w={2.4} c="#ffc93c" />, t: <Denarnica lang={lang} mrx={p.mrx} rx={p.rx} gems={p.gems} {...p.den} trgovina={() => nastavi(pogled, { v: 'trg', i: 0 })} dodaj={EVRI ? () => nastavi(pogled, { v: 'dod', i: 0 }) : undefined} /> };
    if (okno.v === 'dod') return { n: L('Dodaj diamante', 'Add diamonds'), p: L('veljajo v vseh igrah RAXDEV', 'they work in every RAXDEV game'), ik: <Ikona k="dia" />, t: <Diamanti lang={lang} gems={p.gems} racun={getRaxdevBridge().getUser()?.email ?? null} /> };
    if (okno.v === 'trg') return { n: L('Trgovina', 'Shop'), p: `${L('imaš', 'you have')} ${st(p.rx)} RX ${L('in', 'and')} ${st(p.gems)} ${L('diam.', 'diamonds')}`, ik: <N k="vre" s={27} c="#ffc93c" />, t: <Trgovina lang={lang} rx={p.rx} gems={p.gems} {...p.trg} /> };
    if (okno.v === 'dne') return { n: L('Dnevnik', 'Activity log'), p: L('zadnjih 30 dogodkov', 'last 30 events'), ik: <N k="dne" s={27} c="#fbf5ec" />, t: p.dnevnik.length ? <div className="v-dos">{p.dnevnik.slice(0, 30).map((d) => { const x = G.ROB.find((q) => q.id === d.agentId) ?? G.ROB[0]; return <div className="v-vr" key={d.id}><i className="v-zn"><img src={ROBOT_STILLS[x.id]} alt="" /></i><span><b>{d.title}</b><small>{d.details}</small></span><em>{new Date(d.createdAt).toLocaleTimeString(sl ? 'sl-SI' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}</em></div>; })}</div> : <p>{L('Tu se zapisuje, kaj so naredili robotki.', 'This is where the robots’ work is noted.')}</p> };
    if (okno.v === 'dom') { if (!eki) return null; const p0 = eki.prijatelji[0], prihod = i === 1 && !!p0; return { n: prihod ? p0.ime ? `${L('Nov prijatelj', 'New friend')}: ${p0.ime}` : L('Nov prijatelj!', 'A new friend!') : eki.stevilo >= 100 ? L('Stolp prijateljev', "Friends' Tower") : L('Dom prijateljev', "Friends' House"), p: prihod ? L(`${eki.stevilo}. okno v tvojem domu`, `window ${eki.stevilo} in your house`) : eki.stevilo ? `${prijateljev(eki.stevilo, sl)}, ${oken(eki.danes, sl)}` : L('vsako okno je en prijatelj', 'every window is a friend'), img: prihod ? ROBOT_STILLS[G.ROB[(eki.stevilo - 1) % 6].id] : undefined, ik: <N k="dom" s={27} c="#35d07f" />, t: <DomPrijateljev lang={lang} del={i} vse={() => nastavi('pisarne', { v: 'dom', i: 2 })} konec={() => nastavi('pisarne', { v: 'dom', i: 0 })} /> }; }
    if (okno.v === 'skl') return { n: L('Skladišče', 'Warehouse'), p: lin ? `${skatel(Math.floor(t.lin.sk), lang)} ${L('od', 'of')} ${G.sklMax(t)}` : L('odpre ga Analitik', 'opened by the Analyst'), ik: <N k="ska" s={27} c="#ff9d6b" />, t: <>{lin && <Zav ime={L('Skladišče', 'Warehouse')} k={zav} f={setZav} l={[['a', L('Tovornjak', 'Truck')], ['b', L('Zbirka', 'Collection')]]} />}<Skladisce del={zav} lang={lang} mrx={p.mrx} aktiven={igralecNapreduje()} doma={igra?.linija?.doma ?? true} poslji={akcije.tovornjak} vecje={akcije.skladisce} /></> };
    if (okno.v === 'soba') return { n: i ? L('3D studio', '3D studio') : L('Sejna soba', 'Meeting room'), p: L('zaklenjeno', 'locked'), ik: <N k="klj" s={26} c="#fbf5ec" />, t: <><p>{i ? L('Odpre se, ko zbudiš Arhitekta. Tu robotkom izbereš barve in videz.', 'It opens when the Architect wakes up. Here you pick colours and looks for your robots.') : L('Odpre se, ko je Žaga na ravni 10. Tu se robotki vsako jutro med 9. in 10. uro dogovorijo, kaj bodo delali.', 'It opens at Sawmill level 10. Every morning between 9 and 10 the robots decide here what to make.')}</p>{!i && <Mat k={0} ime={G.ROB[0].postaja[lang]} vr={`${L('raven', 'level')} ${t.post[0]} ${L('od', 'of')} 10`} d={t.post[0] / 10} c={G.ROB[0].c} />}</> };
    if (okno.v === 'kov' && !t.odp) return { n: L('Zgradi prvo Kovnico', 'Build your first Mint'), p: L('zdaj je tu samo gradbišče', 'just a building site for now'), ik: <Ikona k="mrx" c="#ffd166" />, t: <><div className="k-nasl"><img src={kov1} alt="" /><div><small>{L('Prva', 'First')}</small><b>{G.KOV_IME[0][lang]}</b><small>{L('kuje mRX ves čas, tudi ko te ni', 'makes mRX all the time, even while you are away')}</small></div></div>{t.his[0] && <Mat k={0} ime={G.ROB[0].mat[lang]} vr={`${st(Math.min(G.KOV_CENA, t.mat[0]))} ${L('od', 'of')} ${G.KOV_CENA}`} d={t.mat[0] / G.KOV_CENA} c={G.ROB[0].c} />}<Gumb zlat on={G.lahkoKovnica(t)} d={t.his[0] ? t.mat[0] / G.KOV_CENA : undefined} f={akcije.odpriKovnico} ime={!t.his[0] ? L('Najprej kupi malo pisarno Mojstra', "Buy the Craftsman's small office first") : L('Zgradi', 'Build')} cena={!t.his[0] ? undefined : G.lahkoKovnica(t) ? <><Ikona k={0} c="#5a3c00" />{G.KOV_CENA}</> : `${L('čez', 'in')} ${G.cas((G.KOV_CENA - t.mat[0]) / G.proizv(t, 0), lang)}`} /></> };
    if (okno.v === 'kov') {
      const konec = G.lahkoMesto(t), ce = G.cenaK(t.kov), pot = G.kovBarv(t), n = { ...t, kov: t.kov + 1 }, u = G.mrxUra(t), nova = t.kov < 5;
      const cakaj = Math.max(...G.ROB.map((_, k) => (k < pot || t.post[k]) ? (t.post[k] ? (ce - t.mat[k]) / (G.proizv(t, k) || 1e-9) : Infinity) : 0)), nizko = G.ROB.findIndex((_, k) => !!t.post[k] && t.his[k] && G.drzi(t, k) < ce);
      return { n: G.KOV_IME[G.kovStopnja(t.kov) - 1][lang], p: L(`Kovnica RX, raven ${t.kov}`, `RX Mint, level ${t.kov}`), ik: <Ikona k="mrx" c="#ffd166" />, t: <>
        {konec ? <p>{L('Kovnica je na najvišji ravni. Mesto je dokončano!', 'The Mint is at its highest level. The city is complete!')}</p> : <div className="k-nasl"><img src={KOV_SLIKA[Math.min(5, t.kov + 1)]} alt="" /><div><small>{nova ? L('Naslednja', 'Next') : L('Palača zraste na raven', 'The palace grows to level')}</small><b>{nova ? G.KOV_IME[t.kov + 1][lang] : t.kov + 1}</b><span><s>{st(u)}</s><N k="des" s={13} w={3} /><strong>{st(G.mrxUra(n))}</strong></span><small>{L('mRX na uro', 'mRX per hour')}</small></div></div>}
        {konec ? <Gumb zlat ime={L('Poglej Novo mesto', 'See the New city')} f={() => nastavi('vas', { v: 'mesto', i: 0 })} /> : <>
          <div className="k-mat" style={{ gridTemplateColumns: `repeat(${Math.max(pot, G.barv(t)) > 4 ? 3 : Math.max(pot, G.barv(t), 2)},minmax(0,1fr))` }}>{G.ROB.map((x, k) => { if (!t.post[k] && k >= pot) return null; const ok = t.post[k] > 0 && t.mat[k] >= ce, nz = t.post[k] > 0 && G.drzi(t, k) < ce && G.polnoSkl(t, k), kam = () => nastavi(t.post[k] ? 'vas' : 'pisarne', { v: t.post[k] ? 'post' : 'pis', i: k }); return <button type="button" key={x.id} className={ok ? 'ok' : nz ? 'nz' : ''} style={barva(x.c)} onClick={kam} aria-label={`${x.mat[lang]}: ${st(Math.min(t.mat[k], ce))} ${L('od', 'of')} ${st(ce)}`}><i><Ikona k={k} c={x.c} />{ok && <u><N k="kl" s={12} w={3.5} /></u>}</i><b>{!t.post[k] ? <N k="klj" s={16} /> : ok ? st(ce) : G.st(Math.min(t.mat[k], ce), lang, true)}</b><small>{!t.post[k] ? x.ime[lang] : nz ? L('nizko skladišče', 'low warehouse') : ok ? L('zbrano', 'ready') : `${L('od', 'of')} ${G.st(ce, lang, true)}`}</small><Crta d={t.mat[k] / ce} c={x.c} /></button>; })}</div>
          <Gumb zlat={!G.lahkoK(t) && G.barv(t) >= pot && nizko >= 0} on={G.lahkoK(t) || (G.barv(t) >= pot && nizko >= 0)} f={() => (G.lahkoK(t) ? akcije.kovnica() : naSkl(nizko))} ime={G.barv(t) < pot ? L('Najprej zbudi robotka', 'Wake up a robot first') : !G.lahkoK(t) && nizko >= 0 ? L(`Povišaj skladišče: ${G.ROB[nizko].mat.sl}`, `Raise the warehouse: ${G.ROB[nizko].mat.en}`) : nova ? L('Zgradi', 'Build') : L('Pošlji zaloge', 'Send the stock')} cena={G.lahkoK(t) ? (nova ? G.KOV_IME[t.kov + 1][lang] : L(`raven ${t.kov + 1}`, `level ${t.kov + 1}`)) : G.barv(t) < pot || nizko >= 0 || !Number.isFinite(cakaj) || cakaj <= 0 ? undefined : `${L('čez', 'in')} ${G.cas(cakaj, lang)}`} /></>}
        <div className="k-sef"><Vrsta ime={L(`Sef za ${G.SEF} ur`, `${G.SEF}-hour vault`)} vr={`${st(t.sef)} ${L('od', 'of')} ${st(G.sefMax(t))} mRX`} d={t.sef / G.sefMax(t)} c="#ffc93c" /></div>
      </> };
    }
    if (okno.v === 'mesto') {
      const kr = G.krog(t), nasl = G.POKRAJINE[(kr + 1) % G.POKRAJINE.length][lang], zl = kr < G.N ? G.ROB[kr] : null;
      return { n: L('Novo mesto', 'New city'), p: nasl, ik: <N k="mes" s={27} c="#ffc93c" />, t: <>
        <p>{L('Dokončal si celo mesto. Lahko igraš naprej ali začneš novo, hitrejše in v drugi pokrajini.', 'You completed the whole city. Keep playing here or start a new, faster one in another landscape.')}</p>
        <ul className="v-dobis"><li><Ikona k="dia" /> <b>+{G.NOVO_GEMS}</b> {L('diamantov', 'diamonds')}</li>{zl && <li>🤖 <b>{G.polno(kr, lang)}</b> {L('postane zlat za vedno', 'turns golden forever')}</li>}{kr < 5 && <li><Ikona k="mrx" /> <b>+5 % mRX</b> {L('za vedno', 'forever')}</li>}
          <li>🏭 {L('Kovnica takoj dela', 'The Mint starts at')} <b>{st(G.TEMELJ)} mRX</b> {L('na uro', 'per hour')}</li><li>📦 <b>+30 %</b> {L('hitrejši material', 'faster materials')}</li><li>🏙️ {L('Staro mesto ostane kot maketa ob poti', 'Your old city stays as a model by the path')}</li></ul>
        <div className="v-prim"><div><b>{L('Gre na začetek', 'Starts over')}</b>{L('vas, pisarne, Kovnica, Širitev in zaloge', 'village, offices, Mint, Expansion and stock')}</div><div><b>{L('Ostane', 'Stays')}</b>{L('mRX, RX, diamanti, nakupi, skladišče, zbirka in dosežki', 'mRX, RX, diamonds, purchases, warehouse, collection and achievements')}</div></div>
        {!G.lahkoMesto(t) ? <button type="button" className="v-gl" disabled>{L(`Kovnica je na ravni ${t.kov} od 100`, `Mint level ${t.kov} of 100`)}</button>
          : potrdi ? <><p><strong>{L('Res začnem Novo mesto? Tega ni mogoče razveljaviti.', "Really start a New city? This can't be undone.")}</strong></p><button type="button" className="v-gl v-zlat" onClick={akcije.novoMesto}>{L('Da, začni Novo mesto', 'Yes, start the New city')}</button><button type="button" className="v-dr" onClick={zapri}>{L('Ne, igram naprej tukaj', 'No, I keep playing here')}</button></>
            : <button type="button" className="v-gl v-zlat" onClick={() => setPotrdi(true)}>{L('Začni Novo mesto', 'Start a New city')}</button>}
      </> };
    }
    if (okno.v === 'post' && G.lahkoDelavnica(t, i)) {
      const ce = G.DEL_CENA[i];
      return { n: r.postaja[lang], p: L('nova delavnica', 'a new workshop'), img: ROBOT_STILLS[r.id], t: <><p>{L(`${ime} dobi prvega malega robotka. Ta dela ves čas, tudi ko te ni.`, `${ime} gets his first mini robot. It works all the time, even while you are away.`)}</p>
        <div className="v-vr"><i className="v-zn"><Ikona k={i} c={r.c} /></i><span><b>{L('Nov material', 'New material')}: {mat}</b><small>{L('z njim kupuješ, nadgrajuješ in odpiraš naprej', 'use it to buy, upgrade and unlock more')}</small></span></div>
        <Gumb zlat on={p.mrx >= ce} d={ce ? p.mrx / ce : 1} f={() => akcije.odpriDelavnico(i)} ime={L('Odpri delavnico', 'Open the workshop')} cena={!ce ? L('darilo', 'a gift') : p.mrx < ce ? L(`še ${st(ce - p.mrx)} mRX`, `${st(ce - p.mrx)} mRX to go`) : <><Ikona k="mrx" c="#5a3c00" />{st(ce)}</>} />
        {p.mrx < ce && t.sef >= 1 && <button type="button" className="v-dr" onClick={akcije.poberi}>{L(`Poberi ${st(t.sef)} mRX iz Kovnice`, `Collect ${st(t.sef)} mRX from the Mint`)}</button>}</> };
    }
    if (okno.v === 'post' && G.cakaHisa(t, i)) {
      const ce = G.HIS_CENA[i];
      return { n: L('Mala pisarna', 'Small office'), p: `${ime}, ${r.postaja[lang]}`, img: ROBOT_STILLS[r.id], t: <><p>{L(`Od tu ${ime} vodi delavnico. Brez nje raste samo do ravni ${G.BREZ_HISE}.`, `${ime} runs the workshop from here. Without it, the workshop stops at level ${G.BREZ_HISE}.`)}</p>
        <div className="v-vr"><i className="v-zn"><N k="gor" s={19} /></i><span><b>{r.postaja[lang]} {L(`do ravni ${t.pis[i] * 25}`, `up to level ${t.pis[i] * 25}`)}</b><small>{L('in naprej z nivoji glavne pisarne', 'and further with main office levels')}</small></span></div>
        <div className="v-vr"><i className="v-zn"><N k="ska" s={19} /></i><span><b>{L('Skladišče za hišo', 'Warehouse behind the house')}</b><small>{L('raste v višino, največ šest nadstropij', 'grows taller, up to six floors')}</small></span></div>
        <Mat k={i} ime={mat} vr={`${st(Math.min(ce, t.mat[i]))} ${L('od', 'of')} ${st(ce)}`} d={t.mat[i] / ce} c={r.c} />
        <Gumb zlat on={G.lahkoHisa(t, i)} d={t.mat[i] / ce} f={() => akcije.odpriHiso(i)} ime={L('Kupi malo pisarno', 'Buy the small office')} cena={G.lahkoHisa(t, i) ? <><Ikona k={i} c="#5a3c00" />{st(ce)}</> : `${L('čez', 'in')} ${G.cas((ce - t.mat[i]) / G.proizv(t, i), lang)}`} /></> };
    }
    if (okno.v === 'pis' || (okno.v === 'post' && !t.post[i])) {
      return { n: G.polno(i, lang), p: t.pis[i] ? L(`pisarna, nivo ${t.pis[i]}`, `office, level ${t.pis[i]}`) : L('še spi', 'still asleep'), z: t.pis[i] || undefined, img: ROBOT_STILLS[r.id], spi: !t.pis[i],
        t: <Pisarna i={i} lang={lang} mrx={p.mrx} igra={igra} pojdi={(k) => nastavi('pisarne', { v: 'pis', i: k })} zbudi={() => akcije.zbudi(i)} nadgradi={() => akcije.dvigniPis(i)} poberi={akcije.poberi} delavnica={() => nastavi('vas', { v: 'post', i })} /> };
    }
    if (okno.v === 'post') {
      const n = t.post[i], m = G.maxP(t, i), mej = (Math.floor(n / 25) + 1) * 25, kk = kol === 25 ? mej - n : kol, q = G.nakup(t, i, kk), s = { ...t, post: t.post.map((v, k) => (k === i ? v + Math.max(1, q.k) : v)) }, tb = turbo > 0 ? 2 : 1, imaSkl = t.his[i], polna = imaSkl && G.polnoSkl(t, i);
      const premalo = !q.ok && q.c > G.drzi(t, i);
      return { n: r.postaja[lang], p: `${st(G.proizv(t, i) * tb)} ${rod} ${L('na uro', 'per hour')}${tb > 1 ? ', 2×' : ''}`, z: n, img: ROBOT_STILLS[r.id], t: <>
        {imaSkl && <Zav ime={r.postaja[lang]} k={zav} f={setZav} l={[['a', L('Nadgradi', 'Upgrade')], ['b', L('Skladišče', 'Warehouse'), polna || G.lahkoNad(t, i) ? 1 : 0]]} />}
        {zav === 'a' || !imaSkl ? <>
          <div className="v-rast"><Ikona k={i} c={r.c} />{n < m && <><span><b>{st(G.proizv(t, i) * tb)}</b><small>{L('zdaj na uro', 'per hour now')}</small></span><N k="des" s={20} w={3} /><span className="nov"><b>{st(G.proizv(s, i) * tb)}</b><small>{L(`na ravni ${n + Math.max(1, q.k)}`, `at level ${n + Math.max(1, q.k)}`)}</small></span></>}{n >= m && <span><b>{st(G.proizv(t, i) * tb)}</b><small>{L('na uro', 'per hour')}</small></span>}</div>
          <div className="v-mat"><span>{L('Do dvojne proizvodnje', 'To double output')}</span><span>{L(`raven ${mej}`, `level ${mej}`)}</span></div>
          <div className="v-zob" style={barva(r.c)} role="img" aria-label={`${n % 25} ${L('od', 'of')} 25`}>{Array.from({ length: 25 }, (_, k) => <i key={k} className={k < n % 25 ? 'je' : ''} />)}</div>
          {n >= m ? <><p>{L(`Delavnica je na vrhu. Nadgradi robotka v pisarni in raste naprej.`, `The workshop is at its top. Upgrade ${ime} in the office and it grows again.`)}</p><Gumb ime={L('Pojdi v pisarno', 'Go to the office')} f={() => nastavi('pisarne', { v: 'pis', i })} /></>
            : <><div className="v-kol" role="group" aria-label={L('Koliko ravni', 'How many levels')}>{[1, 10, 25].map((x) => { const zel = x === 25 ? mej - n : x, k = G.nakup(t, i, zel); return <button type="button" key={x} aria-pressed={kol === x} onClick={() => setKol(x)}><b>{x === 25 ? `${L('do', 'to')} ${mej}` : `+${x}`}</b><small className={k.ok ? 'je' : ''}>{k.ok && k.k < Math.min(zel, m - n) ? L(`imaš za +${k.k}`, `enough for +${k.k}`) : G.st(k.c, lang, true)}</small></button>; })}</div>
              <Gumb m={i} on={q.ok} d={t.mat[i] / q.c} f={() => akcije.postaja(i, kk)} ime={L('Nadgradi', 'Upgrade')} pod={L(`na raven ${n + q.k}`, `to level ${n + q.k}`)} cena={<><Ikona k={i} />{st(q.c)}</>} />
              <p className="v-m sr">{premalo ? <button type="button" className="v-pov" onClick={() => setZav('b')}>{L('Toliko ne gre v skladišče. Dodaj nadstropje.', 'That much does not fit. Add a floor.')}<N k="des" s={15} /></button> : q.ok ? L(`Imaš ${st(t.mat[i])} ${rod}.`, `You have ${st(t.mat[i])} ${rod}.`) : L(`Imaš ${st(t.mat[i])}. Dovolj bo čez ${G.cas((q.c - t.mat[i]) / (G.proizv(t, i) * tb), lang)}.`, `You have ${st(t.mat[i])}. Ready in ${G.cas((q.c - t.mat[i]) / (G.proizv(t, i) * tb), lang)}.`)}</p></>}</>
          : <><div className="v-nadst" style={barva(r.c)}><div role="img" aria-label={`${t.nad[i]} ${L('od', 'of')} ${G.NADSTROPIJ}`}>{Array.from({ length: G.NADSTROPIJ }, (_, k) => { const e = G.NADSTROPIJ - 1 - k, pl = t.nad[i] < G.NADSTROPIJ ? (t.mat[i] / G.drzi(t, i)) * t.nad[i] : G.zaloga(t, i) * G.NADSTROPIJ; return <i key={k} className={e >= t.nad[i] ? 'ni' : ''}><u style={{ transform: `scaleX(${Math.max(0, Math.min(1, pl - e))})` }} /></i>; })}</div>
            <div><b>{t.nad[i]} {L('od', 'of')} {G.NADSTROPIJ} {L('nadstropij', 'floors')}</b><small>{t.nad[i] < G.NADSTROPIJ ? `${st(t.mat[i])} ${L('od', 'of')} ${st(G.drzi(t, i))}` : `${st(t.mat[i])} ${rod}`}</small>{polna && <strong>{L('Polno, delavnica čaka.', 'Full, the workshop waits.')}</strong>}</div></div>
            {t.nad[i] < G.NADSTROPIJ ? <><Gumb m={i} on={G.lahkoNad(t, i)} d={t.mat[i] / G.SKM_CENA[t.nad[i] - 1]} f={() => akcije.nadstropje(i)} ime={L(`Dodaj ${t.nad[i] + 1}. nadstropje`, `Add floor ${t.nad[i] + 1}`)} cena={<><Ikona k={i} c={G.lahkoNad(t, i) ? '#5a3c00' : r.c} />{st(G.SKM_CENA[t.nad[i] - 1])}</>} /><p className="v-m sr">{t.nad[i] === G.NADSTROPIJ - 1 ? L('Šesto nadstropje nima več omejitve.', 'The sixth floor has no limit.') : L('Višje skladišče rabiš za večjo Kovnico.', 'A bigger Mint needs a taller warehouse.')}</p></> : <p className="v-m sr">{L('Skladišče je na vrhu in nima več omejitve.', 'The warehouse is at its top and has no limit.')}</p>}</>}</> };
    }
    if (okno.v === 'nar') {
      const os = Math.max(0, G.NAR_DAN - t.nar.opr), ck = (t.nar.naslednje - Date.now()) / 36e5;
      return { n: L('Naročila', 'Orders'), p: L(`danes še ${os} od ${G.NAR_DAN}`, `${os} of ${G.NAR_DAN} left today`), ik: <N k="ska" s={27} c="#ff9d6b" />, t: <><p>{L(`Oddaj material in dobiš ${st(G.NAR_MRX)} mRX ter ${G.NAR_RXP} RXP za ligo.`, `Deliver material for ${st(G.NAR_MRX)} mRX and ${G.NAR_RXP} league RXP.`)}</p>
        {t.nar.l.map((o) => <div className="v-kart" key={o.id}>{o.b.map((b, k) => <Mat key={b} k={b} ime={G.ROB[b].mat[lang]} vr={`${st(Math.min(t.mat[b], o.kol[k]))} ${L('od', 'of')} ${st(o.kol[k])}`} d={t.mat[b] / o.kol[k]} c={G.ROB[b].c} />)}
          <Gumb on={G.lahkoNar(t, o)} f={() => akcije.oddaj(o.id)} ime={L('Oddaj', 'Deliver')} cena={<>+<Ikona k="mrx" c="#0b5b31" />{st(G.NAR_MRX)}</>} /></div>)}
        {t.nar.l.length < 3 && <p className="v-m">{os <= t.nar.l.length ? L('Nova naročila pridejo jutri.', 'New orders arrive tomorrow.') : ck > 0 ? L(`Novo naročilo čez ${G.cas(ck, lang)}.`, `Next order in ${G.cas(ck, lang)}.`) : ''}</p>}</> };
    }
    if (okno.v === 'sir') return { n: L('Širitev', 'Expansion'), p: L('vsaka raven doda 5 % vsem materialom', 'each level adds 5% to every material'), ik: <N k="sir" s={27} c="#ffc93c" />, t: <>{G.SIR.map((x, s) => { const ce = G.cenaS(t, s), min = Math.min(...t.mat); return <div className="v-kart" key={x.en}><Mat ime={`${x[lang]}, ${L('raven', 'level')} ${t.sir[s]}`} vr={`${st(Math.min(min, ce))} ${L('od', 'of')} ${st(ce)}`} d={min / ce} c="#e9b949" />
        <Gumb on={G.lahkoS(t, s)} d={min / ce} f={() => akcije.siri(s)} ime={t.sir[s] ? L('Nadgradi', 'Upgrade') : L('Zgradi', 'Build')} cena={`${st(ce)} ${L('vsakega', 'of each')}`} /></div>; })}</> };
    if (okno.v === 'pomoc') return { n: L('Kako igram', 'How to play'), p: L('pet korakov in znaš vse', 'five steps and you know it all'), ik: <N k="vpr" s={27} c="#fbf5ec" />, t: <><ol className="v-pom">{([['pis', L('Zbudi robotka', 'Wake a robot'), L('Vsak ima svojo glavno pisarno. Zbudiš ga z materialom prejšnjega.', "Each has a main office. Wake him with the previous robot's material.")], ['vas', L('Kupi mu delavnico in malo pisarno', 'Buy him a workshop and a small office'), L('Mali robotki tam delajo material, tudi ko te ni.', 'Mini robots make material there, even while you are away.')], ['mrx', L('Zgradi in nadgrajuj Kovnico', 'Build and upgrade the Mint'), L('Iz materiala raste in kuje vedno več mRX.', 'It grows from material and makes more and more mRX.')], ['ska', L('Napolni skladišče', 'Fill the warehouse'), L('Vseh šest robotkov skupaj dela izdelke, tovornjak jih odpelje za mRX.', 'All six robots make products together and the truck sells them for mRX.')], ['dia', L('Zamenjaj', 'Exchange'), L('1.000 mRX je 1 RX, 100 RX je 1 diamant. Veljajo v vseh igrah RAXDEV.', '1,000 mRX is 1 RX, 100 RX is 1 diamond. They work in all RAXDEV games.')]] as [string, string, string][]).map(([ik, n, o]) => <li key={n}><i className="v-zn">{ik === 'mrx' || ik === 'dia' ? <Ikona k={ik} c={ik === 'mrx' ? 'var(--kov)' : '#7fd8ff'} /> : <N k={ik} s={21} />}</i><div><b>{n}</b><span>{o}</span></div></li>)}</ol><p className="v-m">{L('Ne veš, kaj naprej? Dotakni se vrstice nad gumbi, pelje te naravnost tja.', 'Not sure what is next? Tap the line above the buttons and it takes you there.')}</p><button type="button" className="v-dr" onClick={() => { nastavi(pogled, null); ponoviVodic(); }}>{L('Ponovi uvod z Mojstrom', 'Replay the introduction')}</button></> };
    if (okno.v === 'nas') return { n: L('Nastavitve', 'Settings'), p: L('shranijo se same', 'saved automatically'), ik: <N k="zob" s={27} c="#fbf5ec" />, t: <Nastavitve p={p} L={L} /> };
    // Meni: štiri velike ploščice, tri majhne in pot do Novega mesta. Zaklenjeno pove, kako se odpre.
    const pl = (ik: string, c: string, n: string, op: string, odprt: boolean, f: () => void, pika = 0) => <button type="button" key={n} disabled={!odprt} onClick={f} className={pika ? 'pika' : ''}><span><N k={ik} s={30} w={1.8} c={odprt ? c : undefined} />{!odprt && <N k="klj" s={17} />}</span><b>{n}</b><small>{op}</small></button>;
    const mala = (ik: string, n: string, f: () => void) => <button type="button" key={n} onClick={f}><N k={ik} s={23} />{n}</button>;
    return { n: L('Meni', 'Menu'), p: L('vse ostalo na enem mestu', 'everything else in one place'), ik: <N k="men" s={27} w={2.4} c="#fbf5ec" />, t: <>
      <Logotip className="v-lg" /><button type="button" className="n-portal" onClick={() => akcije.odpri('portal')}><i><img className="n-znak" src={p.prijavljen ? znakPrijavljen : znakPortal} alt="" /></i><span><b>RX Portal</b><small>{L('vse igre, en račun, isti RX', 'every game, one account, the same RX')}</small></span><N k="des" s={20} w={2.6} /></button>
      {eki && <button type="button" className={`n-dom${novih ? ' pika' : ''}`} onClick={naDom}><N k="dom" s={28} w={1.8} c="#35d07f" /><span><b>{L('Dom prijateljev', "Friends' House")}</b><small>{novih ? L('nov prijatelj je tu!', 'a new friend is here!') : eki.stevilo ? `${prijateljev(eki.stevilo, sl)}, ${oken(eki.danes, sl)}` : L('povabi prijatelje v svoje mesto', 'invite friends to your city')}</small></span>{eki.stevilo < 50 && <em>+20 <Ikona k="dia" /></em>}</button>}
      <div className="n-pl">
        {pl('vre', 'var(--i1)', L('Trgovina', 'Shop'), imaDen ? L('pospeški in videz', 'boosts and looks') : L('po prvi delavnici', 'after the first workshop'), imaDen, () => nastavi(pogled, { v: 'trg', i: 0 }))}
        {pl('rob', 'var(--i2)', L('3D studio', '3D studio'), a3 ? L('obleci robotke', 'dress the robots') : L('ko zbudiš Arhitekta', 'when the Architect wakes up'), a3, () => akcije.odpri('studio'))}
        {lin ? pl('ska', 'var(--i3)', L('Skladišče', 'Warehouse'), `${skatel(Math.floor(t.lin.sk), lang)} ${L('od', 'of')} ${G.sklMax(t)}`, true, () => nastavi('pisarne', { v: 'skl', i: 0 }), t.lin.sk >= G.VELIKA ? 1 : 0) : pl('ska', 'var(--i3)', L('Naročila', 'Orders'), a4 ? L(`danes še ${Math.max(0, G.NAR_DAN - t.nar.opr)}`, `${Math.max(0, G.NAR_DAN - t.nar.opr)} left today`) : L('ko zbudiš Inženirja', 'when the Engineer wakes up'), a4, () => nastavi('vas', { v: 'nar', i: 0 }), narOk)}
        {pl('sir', 'var(--i1)', L('Širitev', 'Expansion'), a5 ? L('+5 % vsem materialom', '+5% to every material') : L('ko dela vseh šest barv', 'when all six colours work'), a5, () => nastavi('vas', { v: 'sir', i: 0 }))}
      </div>
      <div className="n-mala">{mala('zob', L('Nastavitve', 'Settings'), () => nastavi(pogled, { v: 'nas', i: 0 }))}{mala('vpr', L('Kako igram', 'How to play'), () => nastavi(pogled, { v: 'pomoc', i: 0 }))}{mala('dne', L('Dnevnik', 'Log'), () => nastavi(pogled, { v: 'dne', i: 0 }))}</div>
      <button type="button" className={`n-mesto${G.lahkoMesto(t) ? ' pika' : ''}`} disabled={t.kov < 50 && !star} onClick={() => nastavi('vas', { v: 'mesto', i: 0 })}><N k="mes" s={26} w={1.8} /><span><b>{L('Novo mesto', 'New city')}</b><Crta d={t.kov / (t.kov < 50 && !star ? 50 : 100)} c="#ffc93c" /><small>{L(`Kovnica raven ${t.kov} od ${t.kov < 50 && !star ? 50 : 100}`, `Mint level ${t.kov} of ${t.kov < 50 && !star ? 50 : 100}`)}</small></span></button></> };
  };

  const prejsnje = pot.l[pot.l.length - 1];
  const imeOkna = (o: NonNullable<Okno>) => ({ vec: L('Meni', 'Menu'), nas: L('Nastavitve', 'Settings'), nag: L('Nagrade', 'Rewards'), den: L('Denarnica', 'Wallet'), dod: L('Dodaj diamante', 'Add diamonds'), trg: L('Trgovina', 'Shop'), mat: L('Materiali', 'Materials'), ene: L('Energija', 'Energy'), kov: L('Kovnica', 'Mint'), skl: L('Skladišče', 'Warehouse'), nar: L('Naročila', 'Orders'), sir: L('Širitev', 'Expansion'), dom: L('Dom prijateljev', "Friends' House"), post: G.ROB[o.i]?.postaja[lang], pis: G.ROB[o.i]?.ime[lang] } as Record<string, string>)[o.v] ?? '';
  const v = vsebina(), sefD = t.odp ? t.sef / G.sefMax(t) : 0, orah = sefD >= ORAH_OD, zeton = 'var(--kov)';
  const zavih = (k: 'vas' | 'pisarne' | 'nag' | 'vec', akt1: boolean, ik: string, n: string, pika: number | boolean, f: () => void, zakl = false) => <button type="button" data-z={k} aria-pressed={akt1} disabled={zakl} onClick={f}><N k={zakl ? 'klj' : ik} s={zakl ? 20 : 23} />{n}{pika ? <i className={typeof pika === 'number' ? '' : 'p'}>{typeof pika === 'number' ? pika : ''}</i> : null}</button>;
  const meniOkna = okno && ['vec', 'nas', 'pomoc', 'dne', 'trg', 'mesto', 'sir', 'nar'].includes(okno.v), brezZav = okno && ['den', 'nag', 'mat'].includes(okno.v);
  return (
    <div className={`vas-ui${p.zakrito ? ' zakrito' : ''}${okno ? ' odprto' : ''}${meniOkna || brezZav || okno?.v === 'skl' ? ' menu' : ''}`} data-rx-keep onClickCapture={(e) => { if ((e.target as Element).closest?.('button')) soundEngine.playTap(); }}>
      <div className="v-nap" aria-hidden={!proste}>{NAPISI.map((a, n) => {
        const r = G.ROB[a.i]; let ok = false, z: React.ReactNode, ime = '', op = '';
        if (a.v === 'post') { const dela = !!t.post[a.i]; ok = (G.lahkoDelavnica(t, a.i) && p.mrx >= G.DEL_CENA[a.i]) || G.lahkoHisa(t, a.i) || (G.lahkoNad(t, a.i) && G.polnoSkl(t, a.i)) || (dela && G.nakup(t, a.i, 1).ok); z = dela ? t.post[a.i] : ok ? <N k="gor" s={14} w={3} /> : <N k="klj" s={13} w={2.5} />; ime = r.postaja[lang]; op = dela ? `${L('raven', 'level')} ${t.post[a.i]}` : ok ? L('odpri me', 'open me') : L('zaklenjeno', 'locked'); }
        else if (a.v === 'skl') { const q = Math.floor(t.lin.sk); ok = lin && q >= G.VELIKA; z = lin ? q : <N k="klj" s={13} w={2.5} />; ime = ok ? L('Pošlji tovornjak', 'Send the truck') : L('Skladišče', 'Warehouse'); }
        else if (a.v === 'dom') { z = eki?.stevilo ?? 0; ok = novih > 0; ime = novih ? L('Nov prijatelj!', 'A new friend!') : (eki?.stevilo ?? 0) >= 100 ? L('Stolp prijateljev', "Friends' Tower") : L('Dom prijateljev', "Friends' House"); }
        else if (a.v === 'soba') { z = <N k="klj" s={13} w={2.5} />; ime = a.i ? L('3D studio', '3D studio') : L('Sejna soba', 'Meeting room'); }
        else if (a.v === 'kov') { ok = t.odp ? G.lahkoK(t) || G.lahkoMesto(t) : G.lahkoKovnica(t); z = t.odp ? t.kov : <N k="sir" s={14} w={2.4} />; ime = t.odp ? L('Kovnica', 'Mint') : ok ? L('Zgradi Kovnico', 'Build the Mint') : L('Gradbišče', 'Building site'); }
        else { ok = lahkoPis(a.i); z = t.pis[a.i] || <N k="luna" s={14} w={2.5} />; ime = t.pis[a.i] ? r.ime[lang] : ok ? L(`Zbudi: ${r.ime.sl}`, `Wake: ${r.ime.en}`) : r.ime[lang]; op = t.pis[a.i] ? `${L('nivo', 'level')} ${t.pis[a.i]}` : L('spi', 'asleep'); }
        return <button type="button" key={n} ref={(e) => { nap.current[n] = e; }} tabIndex={proste ? 0 : -1} style={barva(a.c)} className={`${ok ? 'ok' : ''}${viden.current[n] ? ' da' : ''}`} aria-label={`${ime}${op ? `, ${op}` : ''}`} onClick={() => (a.v === 'dom' ? naDom() : nastavi(pogled, { v: a.v, i: a.i }))}><i>{z}</i><b>{ime}</b>{ok && (a.v !== 'post' || !!t.post[a.i]) && a.v !== 'skl' && a.v !== 'dom' && !!(a.v !== 'pis' || t.pis[a.i]) && <N k="gor" s={16} w={3} />}</button>;
      })}</div>
      <header className="v-gl0" ref={glava}>
        <div className="v-den">
          <button type="button" className="v-chip velik" disabled={!imaDen} onClick={() => nastavi(pogled, okno?.v === 'den' ? null : { v: 'den', i: 0 })} aria-label={`${st(p.mrx)} mRX, ${L('denarnica', 'wallet')}`}><Ikona k="mrx" c={zeton} /><span><b>{st(p.mrx)}</b><small>{t.odp ? <><em className="u-d">+{st(naUro)} {L('na uro', 'per hour')}</em><em className="u-k">+{kr(naUro)}/h</em></> : L('prvi zaslužek čaka', 'first earnings await')}</small></span></button>
          {imaDen && <div className="v-par"><button type="button" className="v-chip" onClick={() => nastavi(pogled, okno?.v === 'den' ? null : { v: 'den', i: 0 })} aria-label={`${st(p.rx)} RX`}><Ikona k="rx" c="#35d07f" /><b>{st(p.rx)}</b></button><button type="button" className="v-chip" onClick={() => nastavi(pogled, okno?.v === 'trg' ? null : { v: 'trg', i: 0 })} aria-label={`${st(p.gems)} ${L('diamantov', 'diamonds')}`}><Ikona k="dia" c="#7fd8ff" /><b>{st(p.gems)}</b></button></div>}
        </div>
        {p.skupniRacun ? <div data-rx-slot data-compact className="v-racun" /> : <button type="button" className="v-racun" onClick={() => akcije.odpri('racun')} aria-label={L('Račun in prijava', 'Account and sign-in')}>{p.prijavljen ? <N k="rob" s={24} /> : 'G'}</button>}
        {t.post[0] > 0 && <button type="button" className="v-mats" aria-expanded={okno?.v === 'mat'} aria-label={L('Materiali', 'Materials')} onClick={() => nastavi(pogled, okno?.v === 'mat' ? null : { v: 'mat', i: 0 })}>{G.ROB.map((r, i) => <span key={r.id} className={t.his[i] && G.polnoSkl(t, i) ? 'poln' : ''} style={barva(r.c)}>{t.pis[i] ? <><Ikona k={i} c={r.c} /><em>{G.st(t.mat[i], lang, true)}</em><u><s style={{ transform: `scaleX(${Math.min(1, t.his[i] ? (t.nad[i] < G.NADSTROPIJ ? t.mat[i] / G.drzi(t, i) : G.zaloga(t, i)) : t.mat[i] / G.HIS_CENA[i]).toFixed(3)})` }} /></u></> : <><N k="klj" s={17} /><u /></>}</span>)}<N k="des" s={16} /></button>}
        {proste && <div className="v-ob">
          {p.zaboj && <button type="button" onClick={akcije.zaboj} aria-label={L('Zlati zaboj', 'Golden crate')}><N k="dar" s={25} /></button>}
          {novih > 0 && <button type="button" onClick={naDom} aria-label={L('Nov prijatelj', 'New friend')}><N k="dom" s={25} /></button>}
          {p.dron && <button type="button" onClick={akcije.dron} aria-label={L('VIP dron', 'VIP drone')}><N k="dron" s={25} /></button>}
          {(turbo > 0 || turboOk) && <button type="button" className={`v-ene${turbo > 0 ? ' tece' : ''}`} onClick={() => nastavi(pogled, { v: 'ene', i: 0 })} aria-label={turbo > 0 ? L(`2× Turbo teče še ${G.cas(turbo, lang)}`, `2× Turbo is on for ${G.cas(turbo, lang)}`) : `${L('Energija', 'Energy')}: ${Math.floor(p.energy)}`}><N k="str" s={17} />{turbo > 0 ? G.cas(turbo, lang) : Math.floor(p.energy)}</button>}
        </div>}
      </header>
      {v && <section className={`v-okno o-${okno!.v}`} aria-label={v.n}><div className={`v-deska${v.img && !prejsnje ? ' z-img' : ''}`}>{prejsnje ? <button type="button" className="v-nazaj" aria-label={`${L('Nazaj', 'Back')}: ${imeOkna(prejsnje.o)}`} onClick={nazaj}><N k="naz" s={26} w={2.8} /></button> : v.img ? <img src={v.img} alt="" className={v.spi ? 'spi' : ''} /> : <i>{v.ik}</i>}<div><h2>{v.n}</h2>{v.p && <p>{v.p}</p>}</div>{v.z !== undefined && <strong>{v.z}</strong>}<button type="button" className="v-zapri" aria-label={L('Zapri', 'Close')} onClick={zapri}><N k="x" s={24} w={2.6} /></button></div><div className="v-telo" ref={telo} onScroll={(e) => { yR.current = e.currentTarget.scrollTop; }}>{v.t}</div></section>}
      <footer className="v-dno">
        {!okno && <button type="button" className={`v-cilj${c.d >= 1 ? ' poln' : ''}${kor ? ' korak' : ''}`} onClick={naCilj}>
          {kor ? <img src={ROBOT_STILLS[G.ROB[0].id]} alt="" /> : <i className="v-zn">{c.kam === 'pis' || c.kam === 'post' ? <Ikona k={c.i} c={G.ROB[c.i]?.c} /> : c.kam === 'skl' ? <N k="ska" s={22} /> : <Ikona k="mrx" c={zeton} />}</i>}
          <span>{kor && <u role="img" aria-label={L(`Korak ${kor.n} od ${G.KORAKOV}`, `Step ${kor.n} of ${G.KORAKOV}`)}>{Array.from({ length: G.KORAKOV }, (_, k) => <s key={k} className={k < kor.n ? 'je' : ''} />)}</u>}<b>{c.txt}</b>{kor && <em>{kor.o[lang]}</em>}{!kor && <Crta d={Math.max(0.03, c.d)} />}</span>
          <strong>{kor ? L('Pokaži mi', 'Show me') : c.kam === 'sef' ? L('Poberi', 'Collect') : L('Pojdi', 'Go')}</strong></button>}
        <nav className="v-zav" aria-label={L('Glavni meni', 'Main menu')}>
          {zavih('vas', !meniOkna && !brezZav && pogled === 'vas', 'vas', L('Vas', 'Village'), pogled !== 'vas' && (G.lahkoK(t) || t.post.some((n, i) => n && G.nakup(t, i, 1).ok)), () => koren('vas', null))}
          {zavih('pisarne', !meniOkna && !brezZav && pogled === 'pisarne', 'pis', L('Pisarne', 'Offices'), pogled !== 'pisarne' && G.ROB.some((_, i) => lahkoPis(i)), () => koren('pisarne', null))}
          <button type="button" className={`v-pober${poln ? ' poln' : ''}${orah ? ' orah' : ''}${t.odp ? '' : ' zakl'}`} disabled={!t.odp || sf < 1} onClick={akcije.poberi} aria-label={t.odp ? `${L('Poberi', 'Collect')} ${st(sf)} mRX` : L('Sef se odpre s Kovnico', 'The vault opens with the Mint')} style={{ '--d': `${(sefD * 100).toFixed(1)}%` } as React.CSSProperties}><span><Orah zlat={poln} /></span><b>{t.odp ? <>{L('Poberi', 'Collect')} {kr(sf)}</> : L('Zaprto', 'Closed')}</b></button>
          {zavih('nag', okno?.v === 'nag', 'dar', L('Nagrade', 'Rewards'), nagSt, () => koren(pogled, okno?.v === 'nag' ? null : { v: 'nag', i: 0 }), !imaDen)}
          {zavih('vec', !!meniOkna, 'men', L('Meni', 'Menu'), meniNovo, () => koren(pogled, okno?.v === 'vec' ? null : { v: 'vec', i: 0 }))}
        </nav>
      </footer>
    </div>
  );
};

type Nac = 'day' | 'sunset' | 'night' | 'auto';
function Nastavitve({ p, L }: { p: Props; L: (a: string, b: string) => string }) {
  const beri = (k: string, z: string) => { try { return localStorage.getItem(k) ?? z; } catch { return z; } };
  const [nac, setNac] = useState<Nac>(() => beri('rxhq_svetloba_v2', 'auto') as Nac), [eco, setEco] = useState(() => beri('rxhq_eco_3d_v2', '0') === '1'), tema = useUiTheme(), [, r] = useState(0);
  useEffect(() => soundEngine.subscribe(() => r((n) => n + 1)), []);
  const poslji = (d: { atmos?: Nac; eco?: boolean }) => window.dispatchEvent(new CustomEvent('rxhq:3d', { detail: d }));
  const vr = (ime: string, l: [string, string][], k: string, f: (k: string) => void) => <div className="v-nast"><span>{ime}</span><Zav ime={ime} l={l} k={k} f={f} /></div>;
  const zvok = soundEngine.isMuted() ? 'brez' : soundEngine.getSfxVolume() < 0.45 ? 'tiho' : 'vsi';
  return <>
    {vr(L('Jezik', 'Language'), [['sl', 'Slovenščina'], ['en', 'English']], p.lang, (k) => { if (k !== p.lang) p.akcije.jezik(); })}
    {vr(L('Videz', 'Look'), [['t', L('Temna', 'Dark')], ['s', L('Svetla', 'Light')]], tema === 'cista-temna' ? 't' : 's', (k) => setUiTheme(k === 't' ? 'cista-temna' : 'cista'))}
    {vr(L('Glasba', 'Music'), [['lounge', L('Topla', 'Warm')], ['zen', L('Mirna', 'Calm')], ['groove', L('Živahna', 'Lively')], ['brez', L('Brez', 'Off')]], soundEngine.isMusicEnabled() && !soundEngine.isMuted() ? soundEngine.getMood() : 'brez', (k) => { if (k === 'brez') { soundEngine.setMusicEnabled(false); return; } if (soundEngine.isMuted()) soundEngine.setMuted(false); soundEngine.setMood(k as 'lounge'); soundEngine.setMusicEnabled(true); })}
    {vr(L('Zvoki', 'Sounds'), [['vsi', L('Vsi', 'All')], ['tiho', L('Tiho', 'Quiet')], ['brez', L('Brez', 'Off')]], zvok, (k) => { soundEngine.setMuted(k === 'brez'); if (k !== 'brez') { soundEngine.setSfxVolume(k === 'vsi' ? 0.8 : 0.35); soundEngine.playCoin(); } })}
    {vr(L('Svetloba v vasi', 'Village light'), [['auto', L('Kot zunaj', 'Real time')], ['day', L('Dan', 'Day')], ['sunset', L('Večer', 'Evening')], ['night', L('Noč', 'Night')]], nac, (k) => { setNac(k as Nac); poslji({ atmos: k as Nac }); })}
    {vr(L('Slika', 'Graphics'), [['o', L('Ostra', 'Sharp')], ['v', L('Varčna z baterijo', 'Battery saver')]], eco ? 'v' : 'o', (k) => { setEco(k === 'v'); poslji({ eco: k === 'v' }); })}
    <button type="button" className="v-dr" onClick={() => p.akcije.odpri('uvod')}>{L('Predstavitvena stran', 'Welcome page')}</button></>;
}
