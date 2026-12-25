import React from 'react';
import type { AgentId, AgentState, Lang } from '../types/bothq';
import { ROBOT_STILLS } from '../three/robotStills';
import { imeIzdelka, izdelek } from '../vas/izdelki';
import { Gumb, N } from '../vas/okna';
import * as G from '../vas/pravila';
import { vas } from '../vas/stanje';

interface MeetingRoomBriefCardProps {
  lang: Lang; agents: Record<AgentId, AgentState>; agentLabels?: Record<AgentId, string>; rxPerSec: number; pendingApprovalsCount: number;
  isClockMeetingHour: boolean; manualMeetingActive: boolean; dailyMeetingClaimed: boolean;
  onToggleManualMeeting: () => void; onClaimDailyPlan: () => void; onClose: () => void;
}

/** Sejna soba: robotki povedo, kaj bodo danes delali, igralec plan potrdi in dobi nagrado. */
export const MeetingRoomBriefCard: React.FC<MeetingRoomBriefCardProps> = ({ lang, isClockMeetingHour, manualMeetingActive, dailyMeetingClaimed, onToggleManualMeeting, onClaimDailyPlan, onClose }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), budni = G.ROB.filter((_, i) => vas.pis[i]), spi = G.ROB.find((_, i) => !vas.pis[i]);
  const niz = [0, 1, 2].map((k) => imeIzdelka(izdelek(vas.lin.n + k * 12), lang)), nad = vas.post.findIndex((n, i) => !!n && vas.his[i] && G.lahkoNad(vas, i)), cilj = G.cilj(vas, 0, lang);
  const tocka = (ik: string, a: string, b: string) => <div className="v-vr" key={a}><i className="v-zn"><N k={ik} s={19} /></i><span><b>{a}</b><small>{b}</small></span></div>;
  return <div className="vas-ui v-samo" data-rx-keep><section className="v-okno" aria-label={L('Sejna soba', 'Meeting room')}><div className="v-deska"><i><N k="mize" s={27} c="#ffc93c" /></i><div><h2>{L('Sejna soba', 'Meeting room')}</h2><p>{isClockMeetingHour || manualMeetingActive ? L('sestanek poteka', 'the meeting is on') : L('vsak dan od 9. do 10. ure', 'every day from 9 to 10')}</p></div><button type="button" className="v-zapri" aria-label={L('Zapri', 'Close')} onClick={onClose}><N k="x" s={24} w={2.6} /></button></div>
    <div className="v-telo"><div className="m-ekipa" role="img" aria-label={L(`Budnih ${budni.length} od 6`, `${budni.length} of 6 awake`)}>{G.ROB.map((r, i) => <img key={r.id} src={ROBOT_STILLS[r.id]} alt="" className={vas.pis[i] ? '' : 'spi'} />)}</div>
      <h3>{L('Plan za danes', "Today's plan")}</h3>
      {budni.length > 2 && tocka('rob', L('V pisarnah delamo', 'In the offices we make'), niz.filter((x, i) => niz.indexOf(x) === i).join(', '))}
      {tocka('gor', L('Naslednji cilj', 'Next goal'), cilj.txt)}
      {nad >= 0 ? tocka('ska', L('Skladišče lahko raste', 'A warehouse can grow'), G.ROB[nad].mat[lang]) : spi && tocka('luna', L(`Zbuditi moramo: ${spi.ime.sl}`, `We need to wake the ${spi.ime.en}`), L('prinese nov material', 'brings a new material'))}
      {!isClockMeetingHour && <button type="button" className="v-dr" onClick={onToggleManualMeeting}>{manualMeetingActive ? L('Robotki nazaj na delo', 'Robots back to work') : L('Skliči robotke za mizo', 'Call the robots to the table')}</button>}
      <Gumb on={!dailyMeetingClaimed} f={onClaimDailyPlan} ime={dailyMeetingClaimed ? L('Plan je potrjen', 'The plan is confirmed') : L('Potrdi plan', 'Confirm the plan')} cena={dailyMeetingClaimed ? undefined : '+10.000 mRX'} /></div></section></div>;
};
