/* Nagrade: vse, kar igralec dobi za prihod in igranje, na enem mestu. Danes, dosežki in liga. */
import React, { useState } from 'react';
import type { Lang, ApprovalItem } from '../types/bothq';
import { CAREER_ACHIEVEMENTS, DAILY_MASTER_BONUS, DAILY_QUESTS, getQuestText, type AchievementDef, type DailyQuestDef, type DailyQuestProgressState } from '../data/questsAndAchievements';
import { SEVEN_DAY_STREAK_REWARDS } from '../data/evolutionAndShop';
import { MONTHLY_SEASON_MILESTONES, type SeasonMilestoneReward } from '../data/expansionPhases';
import { ACTIVITY_OPEN_EVENT, ACTIVITY_TIERS, usePorocilo } from '../services/activity';
import { LeagueBoard } from '../components/LeagueBoard';
import * as G from './pravila';
import { Ikona } from './Ikone';
import { Crta, Gumb, N, Vrsta, Zav } from './okna';

export interface NagradeProps {
  lang: Lang;
  quest: DailyQuestProgressState;
  ctx: Parameters<AchievementDef['getCurrent']>[0];
  niz: { dan: number; on: boolean; vzemi: () => void };
  naloga: (q: DailyQuestDef) => void;
  mojster: () => void;
  dosezek: (a: AchievementDef) => void;
  predlog: ApprovalItem | undefined;
  odobri: (id: string) => void;
  sestanekOk: boolean;
  sestanek: () => void;
  turbo: { do: number; energija: number; f: () => void };
  odprto: { naloge: boolean; liga: boolean; predlogi: boolean };
  rxp: number; prijavljen: boolean; prevzeti: string[]; mejnik: (m: SeasonMilestoneReward) => void;
}
const IK: Record<string, string> = { daily_taps: 'roka', daily_upgrades: 'gor', daily_standup: 'mize', daily_turbo: 'str' };
const tis = (n: number) => (n >= 1000 ? `${n / 1000}k` : `${n}`);

export const Nagrade: React.FC<NagradeProps> = (p) => {
  const { lang, quest } = p, L = (a: string, b: string) => (lang === 'sl' ? a : b), st = (n: number) => G.st(n, lang);
  const [zav, setZav] = useState('danes'), [vsi, setVsi] = useState(false), akt = usePorocilo();
  const min = akt?.today?.minutes ?? 0, nasl = ACTIVITY_TIERS.find(([m]) => min < m), vrh = ACTIVITY_TIERS.length;
  // črta gre enakomerno od nagrade do nagrade, da se vidi vsak korak
  const korak = ACTIVITY_TIERS.reduce((a, [m], i) => { const od = i ? ACTIVITY_TIERS[i - 1][0] : 0; return min >= m ? i + 1 : min > od ? i + (min - od) / (m - od) : a; }, 0) / vrh;
  const cakaD = CAREER_ACHIEVEMENTS.filter((a) => !quest.claimedAchievements.includes(a.id) && a.getCurrent(p.ctx) >= a.target).length;
  const cakaN = DAILY_QUESTS.filter((q) => !quest.claimedQuests.includes(q.id) && q.getCurrent(quest) >= q.target).length, vse = DAILY_QUESTS.every((q) => quest.claimedQuests.includes(q.id));
  // najprej pripravljeni, nato najbližji cilju, na koncu že vzeti
  const red = (a: AchievementDef) => (quest.claimedAchievements.includes(a.id) ? -1 : Math.min(1, a.getCurrent(p.ctx) / a.target)), dos = [...CAREER_ACHIEVEMENTS].sort((a, b) => red(b) - red(a));
  const vrstica = (k: string, ik: string, ime: string, op: React.ReactNode, desno: React.ReactNode, ok = false) => <div className={`v-vr${ok ? ' konec' : ''}`} key={k}><i className="v-zn">{ok ? <N k="kl" s={18} w={3} /> : <N k={ik} s={19} />}</i><span><b>{ime}</b>{op && <small>{op}</small>}</span>{desno}</div>;
  const vzemi = (n: React.ReactNode, f: () => void) => <button type="button" className="v-vzemi" onClick={f}>{L('Vzemi', 'Take')} {n}</button>;
  return <>
    <Zav ime={L('Nagrade', 'Rewards')} k={zav} f={setZav} l={[['danes', L('Danes', 'Today'), (p.niz.on ? 1 : 0) + (akt?.open ? 1 : 0)], ['nal', L('Naloge', 'Quests'), p.odprto.naloge ? cakaN + (vse && !quest.dailyMasterClaimed ? 1 : 0) + (p.odprto.predlogi && p.predlog ? 1 : 0) : 0], ['dos', L('Dosežki', 'Goals'), cakaD], ['liga', L('Liga', 'League')]]} />
    {zav === 'danes' && <>
      <div className="v-niz" role="img" aria-label={L(`Sedemdnevni niz, dan ${p.niz.dan}`, `Seven-day streak, day ${p.niz.dan}`)}>{SEVEN_DAY_STREAK_REWARDS.map((r) => <span key={r.day} className={r.day < p.niz.dan ? 'je' : r.day === p.niz.dan && p.niz.on ? 'zdaj' : ''}><b>{r.day}</b>{r.day < p.niz.dan ? <N k="kl" s={14} w={3.500} /> : tis(r.mRx)}</span>)}</div>
      {p.niz.on ? <Gumb zlat ime={L(`Vzemi nagrado za ${p.niz.dan}. dan`, `Take the day ${p.niz.dan} reward`)} cena={<><Ikona k="mrx" c="#5a3c00" />{st(SEVEN_DAY_STREAK_REWARDS[Math.min(6, p.niz.dan - 1)].mRx)}</>} f={p.niz.vzemi} /> : <p className="v-m">{L('Današnja nagrada je vzeta. Jutri te čaka naslednja.', "Today's reward is taken. The next one waits tomorrow.")}</p>}
      <div className="v-akt"><Vrsta ime={L('Čas igranja danes', 'Playing time today')} vr={min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`} d={korak} c="#35d07f" />
        <div>{ACTIVITY_TIERS.map(([m, v]) => <span key={m} className={min >= m ? 'je' : ''}><b>{tis(v)}</b>{m < 60 ? `${m} min` : `${m / 60} h`}</span>)}</div></div>
      {akt && akt.open > 0 ? <Gumb zlat ime={L('Vzemi za igranje', 'Take for playing')} cena={<><Ikona k="mrx" c="#5a3c00" />{st(akt.open)}</>} f={() => window.dispatchEvent(new Event(ACTIVITY_OPEN_EVENT))} />
        : <button type="button" className="v-pov" onClick={() => window.dispatchEvent(new Event(ACTIVITY_OPEN_EVENT))}>{nasl ? L(`Še ${nasl[0] - min} min do ${st(nasl[1])} mRX`, `${nasl[0] - min} min to ${st(nasl[1])} mRX`) : L('Vsaka ura naprej: 50.000 mRX', 'Every further hour: 50,000 mRX')}<N k="des" s={15} /></button>}
    </>}
    {zav === 'nal' && <>
      {!p.odprto.naloge ? vrstica('zakl', 'klj', L('Dnevne naloge', 'Daily quests'), L('odprejo se, ko je Žaga na ravni 10', 'open at Sawmill level 10'), null)
        : <>{DAILY_QUESTS.map((q) => { const cur = Math.min(q.getCurrent(quest), q.target), ok = quest.claimedQuests.includes(q.id), t = getQuestText(q, lang); const pojdi = q.id === 'daily_standup' ? p.sestanek : q.id === 'daily_turbo' && p.turbo.energija >= 35 ? p.turbo.f : null;
          return vrstica(q.id, IK[q.id] ?? 'kl', t.title, ok ? null : t.desc, ok ? null : cur >= q.target ? vzemi(tis(q.rewardRx), () => p.naloga(q)) : pojdi ? <button type="button" className="v-vzemi t" onClick={pojdi}>{L('Pojdi', 'Go')}</button> : <em>{tis(q.rewardRx)}{q.target > 1 && <small>{cur} {L('od', 'of')} {q.target}</small>}</em>, ok); })}
          {vrstica('mojster', 'dar', L('Vse štiri naloge', 'All four quests'), quest.dailyMasterClaimed ? null : `${quest.claimedQuests.length} ${L('od', 'of')} ${DAILY_QUESTS.length}`, quest.dailyMasterClaimed ? null : vse ? vzemi(tis(DAILY_MASTER_BONUS.rewardRx), p.mojster) : <em>{tis(DAILY_MASTER_BONUS.rewardRx)}</em>, quest.dailyMasterClaimed)}</>}
      {p.odprto.predlogi && p.predlog && <div className="v-vr v-predlog"><i className="v-zn"><N k="zarn" s={19} /></i><span><b>{L(`${G.ROB.find((r) => r.id === p.predlog!.agentId)?.ime.sl ?? 'Robotek'} ima predlog`, `${G.ROB.find((r) => r.id === p.predlog!.agentId)?.ime.en ?? 'A robot'} has an idea`)}</b><small>{L('za boljše delo pisarne', 'for a better working office')}</small></span><button type="button" className="v-vzemi t" onClick={() => p.odobri(p.predlog!.id)}>{L('Odobri', 'Approve')} +{tis(p.predlog.rewardRx)}</button></div>}
    </>}
    {zav === 'dos' && <div className="v-dos">{(vsi ? dos : dos.slice(0, 5)).map((a) => { const cur = Math.min(a.getCurrent(p.ctx), a.target), ok = quest.claimedAchievements.includes(a.id), t = getQuestText(a, lang), nag = a.rewardDiamonds > 0 ? <>{a.rewardDiamonds}<Ikona k="dia" /></> : tis(a.rewardRx);
      return <div className={`v-vr${ok ? ' konec' : ''}`} key={a.id}><i className="v-zn">{ok ? <N k="kl" s={18} w={3} /> : <N k="znac" s={19} />}</i><span><b>{t.title}</b>{!ok && <><small>{t.desc}</small><Crta d={cur / a.target} c="#ffc93c" /></>}</span>{ok ? null : cur >= a.target ? vzemi(nag, () => p.dosezek(a)) : <em>{nag}</em>}</div>; })}{!vsi && <button type="button" className="v-pov" onClick={() => setVsi(true)}>{L(`Pokaži vseh ${dos.length}`, `Show all ${dos.length}`)}</button>}</div>}
    {zav === 'liga' && (!p.odprto.liga ? vrstica('zakl', 'klj', L('Mesečna liga', 'Monthly league'), L('odpre se, ko zbudiš Arhitekta', 'opens when the Architect wakes up'), null) : <>
      <Vrsta ime={L('Tvoje točke ta mesec', 'Your points this month')} vr={`${st(p.rxp)} RXP`} />
      {MONTHLY_SEASON_MILESTONES.map((m) => { const ok = p.prevzeti.includes(m.id), je = p.rxp >= m.rxpRequired; return vrstica(m.id, 'pok', `${st(m.rxpRequired)} RXP`, null, ok ? null : je ? vzemi(<>{m.diamonds}<Ikona k="dia" /></>, () => p.mejnik(m)) : <em>{m.diamonds}<Ikona k="dia" /></em>, ok); })}
      <LeagueBoard lang={lang} isLive={p.prijavljen} rxp={p.rxp} /></>)}
  </>;
};
