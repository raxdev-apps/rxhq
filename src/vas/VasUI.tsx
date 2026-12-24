/* Vmesnik vasi: material, naslednji cilj, napisi nad hiškami, okna postaj, pisarn in Kovnice ter meni Več. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as G from './pravila';
import { vas } from './stanje';
import type { Igra3D, Izbor, Pogled } from './Vas3D';
import type { Lang } from '../types/bothq';
import { Ikona } from './Ikone';
import './vas.css';

export type Okno = NonNullable<Izbor> | { v: 'vec' | 'nar' | 'sir' | 'nas' | 'mesto'; i: number } | null;
export interface VasAkcije {
  poberi: () => void;
  dvigniPis: (i: number) => void;
  zbudi: (i: number) => void;
  postaja: (i: number, kol: number) => void;
  kovnica: () => void;
  siri: (s: number) => void;
  novoMesto: () => void;
  oddaj: (id: string) => void;
  menjalnica: () => void;
  odpri: (kam: 'trgovina' | 'naloge' | 'liga' | 'predlogi' | 'dnevnik' | 'portal' | 'studio' | 'sestanek' | 'racun' | 'uvod' | 'aktivnost') => void;
  turbo: () => void;
  zaboj: () => void;
  dron: () => void;
  jezik: () => void;
  zvok: () => void;
  glasba: () => void;
}
interface Props {
  lang: Lang; mrx: number; rx: number; gems: number; energy: number; turboDo: number | null;
  zaboj: boolean; dron: boolean; prijavljen: boolean; skupniRacun: boolean; naloge: number; predlogi: number; sestanekOk: boolean; muted: boolean; glasba: boolean;
  /** Ali je odprto drugo veliko okno (trgovina, liga ...). */
  zakrito: boolean;
  igra: Igra3D | null;
  pogled: Pogled; okno: Okno;
  nastavi: (p: Pogled, o: Okno) => void;
  akcije: VasAkcije;
}

const Crta = ({ d, c }: { d: number; c?: string }) => <div className="v-crta" style={c ? ({ '--c': c } as React.CSSProperties) : undefined}><u style={{ transform: `scaleX(${Math.max(0, Math.min(1, d || 0)).toFixed(4)})` }} /></div>;
const Mat = ({ ime, vr, d, c, k }: { ime: string; vr: string; d: number; c: string; k?: number | string }) => <div className="v-mat"><span>{k !== undefined && <Ikona k={k} c={c} />}{ime}</span><span>{vr}</span><Crta d={d} c={c} /></div>;
const barva = (c: string) => ({ '--c': c }) as React.CSSProperties;

const NAPISI = [...G.ROB.map((r, i) => ({ v: 'post' as const, i, c: r.c })), { v: 'kov' as const, i: 6, c: '#e9b949' }, ...G.ROB.map((r, i) => ({ v: 'pis' as const, i, c: r.c }))];

export const VasUI: React.FC<Props> = (p) => {
  const { lang, igra, pogled, okno, nastavi, akcije } = p, sl = lang === 'sl', t = vas;
  const L = (a: string, b: string) => (sl ? a : b), st = (n: number) => G.st(n, lang);
  const [potrdi, setPotrdi] = useState(false), [kol, setKol] = useState(1), [, risi] = useState(0);
  const nap = useRef<(HTMLButtonElement | null)[]>([]);
  // številke osvežimo 4-krat na sekundo; elementi ostanejo isti, zato nič ne utripne
  useEffect(() => { const id = window.setInterval(() => { if (document.visibilityState === 'visible') risi((n) => n + 1); }, 250); return () => window.clearInterval(id); }, []);

  const lahkoPis = (i: number) => (t.pis[i] ? p.mrx >= G.cenaPis(t.pis[i]) && (t.pis[i] < G.ODPRE || t.post[i] >= G.maxP(t, i)) : G.lahkoZbudi(t, i));
  const proste = !okno && !p.zakrito;

  // napisi nad prizorom: lega gre naravnost na element, brez izrisa Reacta
  const viden = useRef<boolean[]>([]), glava = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!igra) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), na = (x: number) => (Math.round(x * dpr) / dpr).toFixed(2);
    igra.naSlicico = (g) => {
      const e0 = g.x.renderer.domElement, w = e0.clientWidth, h = e0.clientHeight, ozko = w < 700; let lv = 0, ds = 0;
      NAPISI.forEach((a, n) => {
        const e = nap.current[n]; if (!e) return;
        let kaze = proste && !g.prenasa && (a.v === 'pis' ? pogled === 'pisarne' : pogled === 'vas');
        if (kaze && a.v === 'post') kaze = !!vas.pis[a.i] || a.i < 2 || !!vas.pis[a.i - 1];
        let x = 0, y = 0;
        if (kaze) {
          const q = g.oznaka(a.v, a.i), rob = viden.current[n] ? 0.03 : 0; x = q.x; y = q.y;
          const stran = ozko && a.v === 'post' && !!vas.pis[a.i];
          kaze = q.ok && y > (glava.current?.offsetHeight ?? 60) / h + 0.055 - rob && y < 0.84 + rob && (stran ? x > -0.9 && x < 2 : x > 0.02 - rob && x < 0.98 + rob);
          if (kaze && stran && (x < 0.02 || x > 0.98)) y = 0.5 + 0.08 * (x < 0.5 ? lv++ : ds++);
        }
        if (kaze !== viden.current[n]) { viden.current[n] = kaze; e.classList.toggle('da', kaze); }
        const m = kaze ? e.offsetWidth / 2 + 6 : 0;
        if (kaze) e.style.transform = `translate3d(${na(Math.max(m, Math.min(w - m, x * w)))}px,${na(y * h)}px,0) translate(-50%,-100%)`;
      });
    };
    return () => { igra.naSlicico = null; };
  }, [igra, pogled, proste]);

  const w0 = window.innerWidth < 700;
  const c = G.cilj(t, p.mrx, lang), sf = Math.floor(t.sef), poln = t.sef >= G.sefMax(t) - 1, turbo = p.turboDo ? Math.max(0, (p.turboDo - Date.now()) / 36e5) : 0;
  const budne = G.ROB.map((_, i) => i).filter((i) => i < G.kovBarv(t) || t.post[i]), polnost = budne.reduce((x, i) => x + G.zaloga(t, i), 0) / budne.length;
  const imaDen = t.post[0] > 0 || G.krog(t) > 0;
  const vecNovo = p.naloge + p.predlogi > 0 && (t.post[0] >= 10 || G.krog(t) > 0) || (t.pis[2] > 0 && t.nar.l.some((o) => G.lahkoNar(t, o)));
  const naCilj = () => {
    if (c.kam === 'sef') { akcije.poberi(); const n = G.cilj(t, p.mrx + sf, lang); if (n.kam === 'pis') nastavi('pisarne', { v: 'pis', i: n.i }); return; }
    if (c.kam === 'mesto') nastavi('vas', { v: 'mesto', i: 0 }); else if (c.kam === 'pis') nastavi('pisarne', { v: 'pis', i: c.i }); else nastavi('vas', { v: c.kam as 'post' | 'kov', i: c.i });
  };
  const zapri = useCallback(() => nastavi(pogled, null), [nastavi, pogled]);
  useEffect(() => { setPotrdi(false); }, [okno]);
  useEffect(() => { if (!okno) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') zapri(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [okno, zapri]);

  const vsebina = () => {
    if (!okno) return null;
    const i = okno.i, r = G.ROB[i] ?? G.ROB[0], ime = r.ime[lang], mat = r.mat[lang], rod = r.rod[lang];
    if (okno.v === 'kov') {
      const konec = G.lahkoMesto(t), ce = G.cenaK(t.kov), pot = G.kovBarv(t), n = { ...t, kov: t.kov + 1 }, u = G.mrxUra(t);
      return <>
        <h2>{L('Kovnica RX, raven', 'RX Mint, level')} {t.kov}</h2>
        <div className="v-dve"><div><b>{st(u)}</b><small>{L('mRX na uro zdaj', 'mRX per hour now')}</small></div>{!konec && <><i>→</i><div className="nov"><b>{st(G.mrxUra(n))}</b><small>{L('na naslednji ravni', 'at the next level')}</small></div></>}</div>
        <Mat k="mrx" ime={L(`Sef za ${G.SEF} ur`, `${G.SEF}-hour vault`)} vr={`${st(t.sef)} ${L('od', 'of')} ${st(G.sefMax(t))} mRX`} d={t.sef / G.sefMax(t)} c="#f4f8f6" />
        <button type="button" className="v-dr" disabled={t.sef < 1} onClick={akcije.poberi}>{L('Poberi', 'Collect')} {st(t.sef)} mRX</button>
        {konec ? <><p>{L('Kovnica je na najvišji ravni. Mesto je dokončano!', 'The Mint is at its highest level. The city is complete!')}</p><button type="button" className="v-gl v-zlat" onClick={() => nastavi('vas', { v: 'mesto', i: 0 })}>{L('Poglej Novo mesto', 'See the New city')}</button></> : <>
          <p>{L('Ko so skladišča polna, zaloge odletijo v Kovnico in zraste.', 'When the warehouses are full, the stock flies into the Mint and it grows.')}</p>
          {G.ROB.map((x, k) => t.post[k] ? <Mat key={x.id} k={k} ime={x.mat[lang]} vr={`${st(Math.min(t.mat[k], ce))} ${L('od', 'of')} ${st(ce)}`} d={t.mat[k] / ce} c={x.c} />
            : k < pot ? <Mat key={x.id} k={k} ime={x.mat[lang]} vr={L(`zbudi: ${x.ime.sl}`, `needs ${x.ime.en}`)} d={0} c={x.c} /> : null)}
          <button type="button" className="v-gl" disabled={!G.lahkoK(t)} onClick={akcije.kovnica}>{G.barv(t) < pot ? L('Najprej zbudi naslednjega robotka', 'Wake up the next robot first') : L('Pošlji zaloge in nadgradi', 'Send the stock and upgrade')}</button>
          <p className="v-m">{L('Na ravni 100 je mesto dokončano in lahko začneš Novo mesto.', 'At level 100 the city is complete and you can start a New city.')}</p></>}
      </>;
    }
    if (okno.v === 'mesto') {
      const kr = G.krog(t), nasl = G.POKRAJINE[(kr + 1) % G.POKRAJINE.length][lang], zl = kr < G.N ? G.ROB[kr] : null;
      return <>
        <h2>{L('Novo mesto', 'New city')}: {nasl}</h2>
        <p>{L('Dokončal si celo mesto. Lahko igraš naprej ali začneš novo, hitrejše in v drugi pokrajini.', 'You completed the whole city. Keep playing here or start a new, faster one in another landscape.')}</p>
        <ul className="v-dobis"><li>💎 <b>+{G.NOVO_GEMS} 💎</b></li>{zl && <li>🤖 <b>{G.polno(kr, lang)}</b> {L('postane zlat za vedno', 'turns golden forever')}</li>}{kr < 5 && <li>🪙 <b>+5 % mRX</b> {L('za vedno', 'forever')}</li>}
          <li>🏭 {L('Kovnica takoj dela', 'The Mint starts at')} <b>{st(G.TEMELJ)} mRX</b> {L('na uro', 'per hour')}</li><li>📦 <b>+30 %</b> {L('hitrejši material', 'faster materials')}</li><li>🏙️ {L('Staro mesto ostane kot maketa ob poti', 'Your old city stays as a model by the path')}</li></ul>
        <div className="v-prim"><div><b>{L('Gre na začetek', 'Starts over')}</b>{L('vas, pisarne, Kovnica, Širitev in zaloge', 'village, offices, Mint, Expansion and stock')}</div><div><b>{L('Ostane', 'Stays')}</b>{L('mRX, RX, 💎, nakupi, videzi in dosežki', 'mRX, RX, 💎, purchases, looks and achievements')}</div></div>
        {!G.lahkoMesto(t) ? <button type="button" className="v-gl" disabled>{L(`Kovnica je na ravni ${t.kov} od 100`, `Mint level ${t.kov} of 100`)}</button>
          : potrdi ? <><p><strong>{L('Res začnem Novo mesto? Tega ni mogoče razveljaviti.', "Really start a New city? This can't be undone.")}</strong></p><button type="button" className="v-gl v-zlat" onClick={akcije.novoMesto}>{L('Da, začni Novo mesto', 'Yes, start the New city')}</button><button type="button" className="v-dr" onClick={zapri}>{L('Ne, igram naprej tukaj', 'No, I keep playing here')}</button></>
            : <button type="button" className="v-gl v-zlat" onClick={() => setPotrdi(true)}>{L('Začni Novo mesto', 'Start a New city')}</button>}
      </>;
    }
    if (okno.v === 'pis' || (okno.v === 'post' && !t.post[i])) {
      const l = t.pis[i];
      if (!l) {
        const q = G.ROB[i - 1], ce = G.ODKLEP[i], cakam = !t.pis[i - 1] || !t.post[i - 1];
        return <><h2>{G.polno(i, lang)} {L('še spi', 'is still asleep')}</h2>
          <p>{cakam ? L(`Najprej mora delati ${q.ime.sl}.`, `${q.ime.en} has to work first.`) : L(`Zbudiš ga z materialom prejšnjega robotka. Prinese nov material: ${mat}.`, `Wake him up with the previous robot's material. He brings a new one: ${mat}.`)}</p>
          <Mat k={i - 1} ime={q.mat[lang]} vr={`${st(Math.min(ce, t.mat[i - 1]))} ${L('od', 'of')} ${st(ce)}`} d={t.mat[i - 1] / ce} c={q.c} />
          <button type="button" className="v-gl" disabled={!G.lahkoZbudi(t, i)} onClick={() => akcije.zbudi(i)}>{L('Zbudi robotka', 'Wake up')} {ime}</button></>;
      }
      const ce = G.cenaPis(l), m = G.maxP(t, i);
      return <><h2>{G.polno(i, lang)}, {L('nivo', 'level')} {l}</h2>
        <p>{l < G.ODPRE ? L(`Na nivoju ${G.ODPRE} dobi malega robotka, ki začne v vasi delati svoj material: ${mat}.`, `At level ${G.ODPRE} he gets a mini robot that starts making ${mat} in the village.`)
          : L(`Njegova postaja lahko zraste do ravni ${m}. Naslednji nivo jo odpre do ravni ${m + 25}.`, `His station can grow to level ${m}. The next level opens it up to ${m + 25}.`)}</p>
        <Mat ime="mRX" vr={`${st(Math.min(ce, p.mrx))} ${L('od', 'of')} ${st(ce)}`} d={p.mrx / ce} c="#e9b949" />
        <button type="button" className="v-gl" disabled={p.mrx < ce} onClick={() => akcije.dvigniPis(i)}>{L('Nadgradi na nivo', 'Upgrade to level')} {l + 1}: {st(ce)} mRX</button>
        {p.mrx < ce && t.sef >= 1 && <button type="button" className="v-dr" onClick={akcije.poberi}>{L(`Poberi ${st(t.sef)} mRX iz Kovnice`, `Collect ${st(t.sef)} mRX from the Mint`)}</button>}
        {!!t.post[i] && <button type="button" className="v-dr" onClick={() => nastavi('vas', { v: 'post', i })}>{L('Pokaži postajo v vasi', 'Show the station in the village')}</button>}</>;
    }
    if (okno.v === 'post') {
      const n = t.post[i], m = G.maxP(t, i), mej = (Math.floor(n / 25) + 1) * 25, kk = kol === 25 ? mej - n : kol, q = G.nakup(t, i, kk), s = { ...t, post: t.post.map((v, k) => (k === i ? v + Math.max(1, q.k) : v)) }, tb = turbo > 0 ? 2 : 1;
      return <><h2>{r.postaja[lang]}, {L('raven', 'level')} {n}</h2>
        <p>{st(G.proizv(t, i) * tb)} {rod} {L('na uro', 'per hour')}{tb > 1 ? L(', 2× Turbo teče', ', 2× Turbo is on') : ''}</p>
        <Mat ime={L('Do dvojne proizvodnje', 'To double output')} vr={`${L('raven', 'level')} ${mej}`} d={(n % 25) / 25} c={r.c} />
        <Mat ime={L('Skladišče za Kovnico', 'Warehouse for the Mint')} vr={`${Math.floor(G.zaloga(t, i) * 100)} %`} d={G.zaloga(t, i)} c="#ffc93c" />
        {n >= m ? <><p><strong>{L('Postaja je polna.', 'The station is full.')}</strong> {L(`Nadgradi ${ime} v pisarni in raste naprej.`, `Upgrade ${ime} in the office and it grows again.`)}</p>
          <button type="button" className="v-gl" onClick={() => nastavi('pisarne', { v: 'pis', i })}>{L('Pojdi v pisarno', 'Go to the office')}</button></>
          : <><div className="v-kol" role="group" aria-label={L('Koliko ravni', 'How many levels')}>{[1, 10, 25].map((x) => <button type="button" key={x} aria-pressed={kol === x} onClick={() => setKol(x)}>{x === 25 ? `${L('do', 'to')} ${mej}` : `+${x}`}</button>)}</div>
            <button type="button" className="v-gl" disabled={!q.ok} onClick={() => akcije.postaja(i, kk)}>{L(`Nadgradi za ${q.k} ${q.k === 1 ? 'raven' : 'ravni'}`, `Upgrade ${q.k} level${q.k === 1 ? '' : 's'}`)}: {st(q.c)} {rod}</button>
            <p className="v-m">{q.ok ? L(`Potem ${st(G.proizv(s, i) * tb)} na uro.`, `Then ${st(G.proizv(s, i) * tb)} per hour.`) : L(`Na voljo čez ${G.cas((q.c - t.mat[i]) / (G.proizv(t, i) * tb), lang)}.`, `Ready in ${G.cas((q.c - t.mat[i]) / (G.proizv(t, i) * tb), lang)}.`)}</p></>}</>;
    }
    if (okno.v === 'nar') {
      const os = Math.max(0, G.NAR_DAN - t.nar.opr), ck = (t.nar.naslednje - Date.now()) / 36e5;
      return <><h2>{L('Naročila', 'Orders')}</h2><p>{L(`Oddaj material in dobiš ${st(G.NAR_MRX)} mRX ter ${G.NAR_RXP} RXP za ligo. Danes še ${os} od ${G.NAR_DAN}.`, `Deliver material for ${st(G.NAR_MRX)} mRX and ${G.NAR_RXP} league RXP. ${os} of ${G.NAR_DAN} left today.`)}</p>
        {t.nar.l.map((o) => <div className="v-nar" key={o.id}>{o.b.map((b, k) => <Mat key={b} k={b} ime={G.ROB[b].mat[lang]} vr={`${st(Math.min(t.mat[b], o.kol[k]))} ${L('od', 'of')} ${st(o.kol[k])}`} d={t.mat[b] / o.kol[k]} c={G.ROB[b].c} />)}
          <button type="button" className="v-gl" disabled={!G.lahkoNar(t, o)} onClick={() => akcije.oddaj(o.id)}>{L('Oddaj za', 'Deliver for')} {st(G.NAR_MRX)} mRX</button></div>)}
        {t.nar.l.length < 3 && <p className="v-m">{os <= t.nar.l.length ? L('Nova naročila pridejo jutri.', 'New orders arrive tomorrow.') : ck > 0 ? L(`Novo naročilo čez ${G.cas(ck, lang)}.`, `Next order in ${G.cas(ck, lang)}.`) : ''}</p>}</>;
    }
    if (okno.v === 'sir') return <><h2>{L('Širitev', 'Expansion')}</h2><p>{L('Vsaka raven doda 5 % k vsem materialom. Prva raven stavbo postavi za pisarnami.', 'Each level adds 5% to every material. The first one raises the building behind the offices.')}</p>
      {G.SIR.map((x, s) => { const ce = G.cenaS(t, s), min = Math.min(...t.mat); return <div className="v-nar" key={x.en}><Mat ime={`${x[lang]}, ${L('raven', 'level')} ${t.sir[s]}`} vr={`${st(Math.min(min, ce))} ${L('od', 'of')} ${st(ce)}`} d={min / ce} c="#e9b949" />
        <button type="button" className="v-gl" disabled={!G.lahkoS(t, s)} onClick={() => akcije.siri(s)}>{t.sir[s] ? L('Nadgradi', 'Upgrade') : L('Zgradi', 'Build')}: {st(ce)} {L('vsakega materiala', 'of every material')}</button></div>; })}</>;
    if (okno.v === 'nas') return <Nastavitve p={p} L={L} />;
    // Več: polni se počasi, zaklenjeno pove, kako se odpre
    const star = G.krog(t) > 0, a1 = star || t.post[0] > 0, a2 = star || t.post[0] >= 10, a3 = star || t.pis[1] > 0, a4 = star || t.pis[2] > 0, a5 = G.barv(t) === G.N;
    const m0 = L('po prvem malem robotku', 'after the first mini robot'), m10 = L('ko je Žaga na ravni 10', 'at Sawmill level 10');
    const V: [string, string, boolean, string, () => void, number?][] = [
      ['✅', L('Naloge', 'Quests'), a2, m10, () => akcije.odpri('naloge'), p.naloge],
      ['⚡', turbo > 0 ? `Turbo ${G.cas(turbo, lang)}` : L(`2× Turbo, ${Math.floor(p.energy)} od 35 ⚡`, `2× Turbo, ${Math.floor(p.energy)} of 35 ⚡`), a2, m10, akcije.turbo],
      ['🛍️', L('Trgovina', 'Shop'), a1, m0, () => akcije.odpri('trgovina')],
      ['📅', p.sestanekOk ? L('Sestanek opravljen', 'Meeting done') : L('Dnevni sestanek', 'Daily meeting'), a2, m10, () => akcije.odpri('sestanek'), p.sestanekOk ? 0 : 1],
      ['🏆', L('Liga', 'League'), a3, L('ko zbudiš Arhitekta', 'when the Architect wakes up'), () => akcije.odpri('liga')],
      ['📦', L('Naročila', 'Orders'), a4, L('ko zbudiš Bankirja', 'when the Banker wakes up'), () => nastavi('vas', { v: 'nar', i: 0 }), t.nar.l.filter((o) => G.lahkoNar(t, o)).length],
      ['💡', L('Predlogi robotkov', 'Robot proposals'), a4, L('ko zbudiš Bankirja', 'when the Banker wakes up'), () => akcije.odpri('predlogi'), p.predlogi],
      ['🏗️', L('Širitev', 'Expansion'), a5, L('ko dela vseh šest barv', 'when all six colours work'), () => nastavi('vas', { v: 'sir', i: 0 })],
      ['🏙️', L('Novo mesto', 'New city'), t.kov >= 50 || G.krog(t) > 0, L('ko je Kovnica na ravni 50', 'at Mint level 50'), () => nastavi('vas', { v: 'mesto', i: 0 }), G.lahkoMesto(t) ? 1 : 0],
      ['⏱️', L('Nagrada za igranje', 'Play reward'), true, '', () => akcije.odpri('aktivnost')],
      ['🤖', L('3D studio robotkov', '3D robot studio'), true, '', () => akcije.odpri('studio')],
      ['🌐', 'RX Portal', true, '', () => akcije.odpri('portal')],
      ['📜', L('Dnevnik', 'Activity log'), true, '', () => akcije.odpri('dnevnik')],
      ['⚙️', L('Nastavitve', 'Settings'), true, '', () => nastavi(pogled, { v: 'nas', i: 0 })],
    ];
    return <><h2>{L('Več', 'More')}</h2><div className="v-vec">{V.map(([ik, n, odprt, kdaj, f, st1]) => <button type="button" key={n} disabled={!odprt} onClick={f} className={odprt && st1 ? 'pika' : ''}><i aria-hidden="true">{ik}</i><b>{n}</b>{!odprt && <small>{kdaj.startsWith('ko ') ? 'Odpre se,' : L('Odpre se', 'Opens')} {kdaj}</small>}</button>)}</div></>;
  };

  const okB = okno ? (okno.v === 'kov' || okno.v === 'sir' || okno.v === 'mesto' ? '#e9b949' : okno.v === 'post' || okno.v === 'pis' ? G.ROB[okno.i]?.c ?? '#35d07f' : '#35d07f') : '';
  const chip = (c1: string, v: string, m: string, k: string, f?: () => void) => { const E = f ? 'button' : 'div'; return <E key={k} type={f ? 'button' : undefined} onClick={f} className="v-chip" style={barva(c1)}><Ikona k={k} c={c1} /><b>{v}</b><small>{m}</small></E>; };
  return (
    <div className={`vas-ui${p.zakrito ? ' zakrito' : ''}${okno ? ' odprto' : ''}`} data-rx-keep>
      <div className="v-nap" aria-hidden={!proste}>{NAPISI.map((a, n) => {
        const r = G.ROB[a.i]; let s: string, ok = false;
        if (a.v === 'post') { ok = !!t.post[a.i] && G.nakup(t, a.i, 1).ok; s = !t.pis[a.i] ? L('spi', 'asleep') : t.post[a.i] ? `${L('raven', 'level')} ${t.post[a.i]}` : L('čaka malega', 'needs a mini'); }
        else if (a.v === 'kov') { ok = G.lahkoK(t) || G.lahkoMesto(t); s = G.lahkoMesto(t) ? L('raven 100!', 'level 100!') : ok ? L('nadgradi me!', 'upgrade me!') : `${L('raven', 'level')} ${t.kov}`; } else { ok = lahkoPis(a.i); s = t.pis[a.i] ? `${L('nivo', 'level')} ${t.pis[a.i]}` : ok ? L('zbudi me!', 'wake me up!') : L('spi', 'asleep'); }
        return <button type="button" key={n} ref={(e) => { nap.current[n] = e; }} tabIndex={proste ? 0 : -1} style={barva(a.c)} className={`${ok ? 'ok' : ''}${viden.current[n] ? ' da' : ''}`} onClick={() => nastavi(pogled, { v: a.v, i: a.i })}><b>{a.v === 'kov' ? L('Kovnica RX', 'RX Mint') : G.polno(a.i, lang)}</b><span>{s}</span>{((a.v === 'post' && !!t.post[a.i]) || (a.v === 'kov' && !!t.post[0])) && <Crta d={a.v === 'kov' ? polnost : G.zaloga(t, a.i)} c={a.v === 'kov' ? '#ffc93c' : ok ? '#0a1218' : a.c} />}</button>;
      })}</div>
      <header className="v-gl0" ref={glava}>
        <div className="v-den">
          {chip('#f4f8f6', st(p.mrx), 'mRX', 'mrx', imaDen ? akcije.menjalnica : undefined)}
          {imaDen && chip('#35d07f', st(p.rx), 'RX', 'rx', akcije.menjalnica)}
          {imaDen && chip('#7fd8ff', st(p.gems), L('diamanti', 'diamonds'), 'dia', () => akcije.odpri('trgovina'))}
        </div>
        {p.skupniRacun ? <div data-rx-slot data-compact className="v-racun" /> : <button type="button" className="v-racun" onClick={() => akcije.odpri('racun')} aria-label={L('Račun in prijava', 'Account and sign-in')}>{p.prijavljen ? '👤' : 'G'}</button>}
        <div className="v-mats">{G.ROB.map((r, i) => t.pis[i] ? <button type="button" key={r.id} className="v-mt" style={barva(r.c)} onClick={() => nastavi('vas', { v: 'post', i })} aria-label={`${r.mat[lang]}: ${st(t.mat[i])}, +${st(G.proizv(t, i))} ${L('na uro', 'per hour')}`}><Ikona k={i} c={r.c} /><b>{G.st(t.mat[i], lang, w0)}</b><small>{r.mat[lang]}{w0 ? '' : `, +${G.st(G.proizv(t, i) * (turbo > 0 ? 2 : 1), lang, true)}/h`}</small></button> : null)}</div>
      </header>
      {proste && <div className="v-ob">
        {p.zaboj && <button type="button" onClick={akcije.zaboj}>🎁 {L('Zlati zaboj', 'Golden crate')}</button>}
        {p.dron && <button type="button" onClick={akcije.dron}>🛸 {L('VIP dron', 'VIP drone')}</button>}
        {turbo > 0 && <span>⚡ 2× {G.cas(turbo, lang)}</span>}
      </div>}
      {okno && <section className="v-okno" style={barva(okB)} aria-label={L('Podrobnosti', 'Details')}><button type="button" className="v-zapri" aria-label={L('Zapri', 'Close')} onClick={zapri}>×</button><div>{vsebina()}</div></section>}
      <footer className="v-dno">
        {sf >= 10 && <button type="button" className={`v-pober${poln ? ' poln' : ''}`} onClick={akcije.poberi}>{poln ? L('Sef je poln! ', 'The vault is full! ') : ''}{L('Poberi', 'Collect')} {st(sf)} mRX</button>}
        <button type="button" className={`v-cilj${c.d >= 1 ? ' poln' : ''}`} onClick={naCilj}><small>{L('Naslednji cilj', 'Next goal')}</small><span>{c.txt}</span><Crta d={Math.max(0.03, c.d)} /></button>
        <nav className="v-zav" aria-label={L('Pogled', 'View')}>
          <button type="button" aria-pressed={pogled === 'vas'} className={pogled !== 'vas' && (G.lahkoK(t) || t.post.some((n, i) => n && G.nakup(t, i, 1).ok)) ? 'pika' : ''} onClick={() => nastavi('vas', null)}>{L('Vas', 'Village')}</button>
          <button type="button" aria-pressed={pogled === 'pisarne'} className={pogled !== 'pisarne' && G.ROB.some((_, i) => lahkoPis(i)) ? 'pika' : ''} onClick={() => nastavi('pisarne', null)}>{L('Pisarne', 'Offices')}</button>
          {imaDen && <button type="button" aria-pressed={false} className={p.mrx >= 1000 ? 'pika' : ''} onClick={akcije.menjalnica}>{L('Menjalnica', 'Exchange')}</button>}
          <button type="button" aria-pressed={false} className={vecNovo ? 'pika' : ''} onClick={() => nastavi(pogled, { v: 'vec', i: 0 })}>{L('Več', 'More')}</button>
        </nav>
      </footer>
    </div>
  );
};

type Nac = 'day' | 'sunset' | 'night' | 'auto';
function Nastavitve({ p, L }: { p: Props; L: (a: string, b: string) => string }) {
  const beri = (k: string, z: string) => { try { return localStorage.getItem(k) ?? z; } catch { return z; } };
  const [nac, setNac] = useState<Nac>(() => beri('rxhq_atmosphere_mode', 'day') as Nac), [eco, setEco] = useState(() => beri('rxhq_eco_3d_v2', '0') === '1');
  const poslji = (d: { atmos?: Nac; eco?: boolean }) => window.dispatchEvent(new CustomEvent('rxhq:3d', { detail: d }));
  const vr = (ime: string, vse: [string, boolean, () => void][]) => <div className="v-nast"><span>{ime}</span><div className="v-kol" style={{ gridTemplateColumns: `repeat(${vse.length},1fr)` }}>{vse.map(([n, a, f]) => <button type="button" key={n} aria-pressed={a} onClick={f}>{n}</button>)}</div></div>;
  const n1 = (v: Nac) => () => { setNac(v); poslji({ atmos: v }); };
  return <><h2>{L('Nastavitve', 'Settings')}</h2>
    {vr(L('Jezik', 'Language'), [['Slovenščina', p.lang === 'sl', () => p.lang !== 'sl' && p.akcije.jezik()], ['English', p.lang === 'en', () => p.lang !== 'en' && p.akcije.jezik()]])}
    {vr(L('Zvok', 'Sound'), [[L('Vklopljen', 'On'), !p.muted, () => p.muted && p.akcije.zvok()], [L('Izklopljen', 'Off'), p.muted, () => !p.muted && p.akcije.zvok()]])}
    {vr(L('Glasba', 'Music'), [[L('Vklopljena', 'On'), p.glasba, () => !p.glasba && p.akcije.glasba()], [L('Izklopljena', 'Off'), !p.glasba, () => p.glasba && p.akcije.glasba()]])}
    {vr(L('Svetloba', 'Light'), [[L('Dan', 'Day'), nac === 'day', n1('day')], [L('Zahod', 'Sunset'), nac === 'sunset', n1('sunset')], [L('Noč', 'Night'), nac === 'night', n1('night')], [L('Po uri', 'By clock'), nac === 'auto', n1('auto')]])}
    {vr(L('Slika', 'Graphics'), [[L('Ostra', 'Sharp'), !eco, () => { setEco(false); poslji({ eco: false }); }], [L('Varčna z baterijo', 'Battery saver'), eco, () => { setEco(true); poslji({ eco: true }); }]])}
    <button type="button" className="v-dr" onClick={() => p.akcije.odpri('uvod')}>{L('Uvodna stran', 'Welcome page')}</button></>;
}
