/* Energija: za kaj se porabi, koliko je je in kje jo igralec dobi. Porabi jo samo 2× Turbo. */
import React from 'react';
import { TURBO_ENERGY_COST } from '../data/agents';
import { SEVEN_DAY_STREAK_REWARDS } from '../data/evolutionAndShop';
import type { Lang } from '../types/bothq';
import { OGLAS_NAGRADA } from '../components/OglasDron';
import * as G from './pravila';
import { Crta, Gumb, N } from './okna';

export const Energija: React.FC<{ lang: Lang; odprt: boolean; energija: number; turbo: number; niz: { dan: number; on: boolean }; vklopi: () => void; nagrade: () => void; trgovina: () => void }> = ({ lang, odprt, energija, turbo, niz, vklopi, nagrade, trgovina }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), e = Math.floor(energija), C = TURBO_ENERGY_COST, dan = SEVEN_DAY_STREAK_REWARDS[Math.max(0, Math.min(6, niz.dan - 1))];
  const vir = (ik: string, ime: string, op: string, koliko: string, f?: () => void) => <div className="v-vr" key={ime}><i className="v-zn"><N k={ik} s={19} /></i><span><b>{ime}</b><small>{op}</small></span>{f ? <button type="button" className="v-vzemi t" onClick={f}>{koliko}</button> : <em>{koliko}</em>}</div>;
  return <>
    <p>{L('Energija se porabi samo, ko vklopiš 2× Turbo. Sama od sebe se ne prazni, zato jo lahko mirno hraniš.', 'Energy is only used when you turn on 2× Turbo. It never drains by itself, so you can keep it for later.')}</p>
    <div className="v-ener"><Crta d={e / 100} c="#ffc93c" /><small>{L(`${e} od 100`, `${e} of 100`)}</small></div>
    {turbo > 0 ? <p className="v-tece"><N k="str" s={20} />{L(`Turbo teče še ${G.cas(turbo, lang)}. Vse delavnice delajo dvojno.`, `Turbo is on for ${G.cas(turbo, lang)}. Every workshop makes double.`)}</p>
      : <Gumb zlat on={odprt && e >= C} d={e / C} ime={L('Vklopi 2× Turbo', 'Turn on 2× Turbo')} pod={!odprt ? L('odpre se, ko je Žaga na ravni 10', 'opens at Sawmill level 10') : e >= C ? L('2 uri dvojno materiala', 'double material for 2 hours') : L(`manjka še ${C - e} energije`, `${C - e} more energy needed`)} cena={<><N k="str" s={17} />{C}</>} f={vklopi} />}
    <h3>{L('Kje jo dobiš', 'Where to get it')}</h3>
    {vir('dom', L('Vsak dan ob prihodu', 'Every day you visit'), L('ko prvič tisti dan odpreš RXHQ', 'the first time you open RXHQ that day'), '+35')}
    {vir('dar', L('Dnevna nagrada', 'Daily reward'), niz.on ? L(`danes je ${niz.dan}. dan, čaka te`, `today is day ${niz.dan}, waiting for you`) : L(`danes vzeta, na vrsti je ${niz.dan}. dan`, `taken today, day ${niz.dan} is next`), `+${dan.energy}`, niz.on ? nagrade : undefined)}
    {vir('dron', L('VIP dron', 'VIP drone'), L('prileti na 8 do 12 ur', 'visits every 8 to 12 hours'), L(`${OGLAS_NAGRADA.mala.energija} ali ${OGLAS_NAGRADA.velika.energija}`, `${OGLAS_NAGRADA.mala.energija} or ${OGLAS_NAGRADA.velika.energija}`))}
    {vir('vre', L('Polna energija', 'Full energy'), L('v Trgovini za 300 RX', 'in the Shop for 300 RX'), '100', trgovina)}
  </>;
};
