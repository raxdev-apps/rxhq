import React, { useState } from 'react';
import { Box, FileText, Plane, X } from 'lucide-react';
import { retryGlNow } from '../three/gl3d';
import type { AgentId, Lang } from '../types/bothq';
import { IsometricWorkshopCanvas } from './IsometricWorkshopCanvas';
import type { VipFlashContract } from './RxHqOffice3D';
import type { WelcomeStageMode } from './WelcomeHero3DStage';
import heroCampus from '../assets/fallback/hero-campus.webp';
import heroEntrance from '../assets/fallback/hero-entrance.webp';
import heroLineup from '../assets/fallback/hero-lineup.webp';
import heroMeeting from '../assets/fallback/hero-meeting.webp';
import heroOffices from '../assets/fallback/hero-offices.webp';
import { ROBOT_STILLS } from '../three/robotStills';

/** Diskretna oznaka namesto velikega opozorila; igra medtem normalno teče. */
export const No3DChip: React.FC<{ lang: Lang; playable?: boolean }> = ({ lang, playable = false }) => {
  const sl = lang === 'sl';
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className="rx-no3d">
      {open ? (
        <div role="status" className="rx-no3d-card">
          <button type="button" className="rx-no3d-x" aria-label={sl ? 'Zapri' : 'Close'} onClick={() => setOpen(false)}>
            <X className="w-4 h-4" />
          </button>
          <b>{sl ? '3D se vklopi sam' : '3D turns on by itself'}</b>
          <p>
            {sl
              ? `Brskalnik trenutno ne da na voljo grafike za 3D. ${playable ? 'V 2D pisarni igraš popolnoma normalno. ' : ''}Ko bo na voljo, preklopimo samodejno.`
              : `Your browser is not offering 3D graphics right now. ${playable ? 'The 2D office is fully playable. ' : ''}We switch automatically once it does.`}
          </p>
          {failed && (
            <p>
              {sl
                ? 'Še ne gre. Najhitreje pomaga, da brskalnik popolnoma zapreš in znova odpreš. Preveri tudi, da je v nastavitvah brskalnika vklopljeno grafično (strojno) pospeševanje.'
                : 'Not yet. The quickest fix is to fully close and reopen the browser. Also check that graphics (hardware) acceleration is on in the browser settings.'}
            </p>
          )}
          <button type="button" className="rxhq-btn-emerald" onClick={() => setFailed(!retryGlNow())}>
            {sl ? 'Vklopi 3D zdaj' : 'Turn on 3D now'}
          </button>
        </div>
      ) : (
        <button type="button" className="rxhq-btn-secondary rx-no3d-chip" onClick={() => setOpen(true)}>
          <Box className="w-4 h-4" />
          {playable ? (sl ? '2D pogled' : '2D view') : sl ? 'Slika · 3D se pripravlja' : 'Still · 3D is getting ready'}
        </button>
      )}
    </div>
  );
};

type OfficeProps = React.ComponentProps<typeof IsometricWorkshopCanvas> & {
  lang: Lang;
  vipContract?: VipFlashContract | null;
  goldenDroneActive?: boolean;
  onCompleteVipContract?: (id: string) => void;
  onClaimGoldenDrone?: () => void;
  dailyMeetingClaimed?: boolean;
  onClaimDailyMeetingBonus?: () => void;
};

/** Igralna 2D pisarna; dogodki, ki v 3D letijo po prizoru, so tu gumbi. */
export const Office2D: React.FC<OfficeProps> = ({
  lang,
  vipContract,
  goldenDroneActive,
  onCompleteVipContract,
  onClaimGoldenDrone,
  dailyMeetingClaimed,
  onClaimDailyMeetingBonus,
  ...canvas
}) => {
  const sl = lang === 'sl';
  return (
    <div className="relative w-full h-full">
      <IsometricWorkshopCanvas {...canvas} />
      <div className="rx-2d-events">
        <No3DChip lang={lang} playable />
        {vipContract && onCompleteVipContract && (
          <button type="button" className="rxhq-btn-brass" onClick={() => onCompleteVipContract(vipContract.id)}>
            <FileText className="w-4 h-4" />
            {sl ? 'VIP naročilo' : 'VIP contract'} · +{Math.round(vipContract.rewardRx)} mRX
          </button>
        )}
        {goldenDroneActive && onClaimGoldenDrone && (
          <button type="button" className="rxhq-btn-brass" onClick={onClaimGoldenDrone}>
            <Plane className="w-4 h-4" />
            {sl ? 'VIP dron' : 'VIP drone'}
          </button>
        )}
        {!dailyMeetingClaimed && onClaimDailyMeetingBonus && (
          <button type="button" className="rxhq-btn-brass" onClick={onClaimDailyMeetingBonus}>
            {sl ? 'Dnevni sestanek: prevzemi bonus' : 'Daily meeting: claim bonus'}
          </button>
        )}
      </div>
    </div>
  );
};

const HERO: Record<Exclude<WelcomeStageMode, 'spotlight'>, string> = {
  entrance: heroEntrance,
  meeting: heroMeeting,
  squad: heroLineup,
  office: heroOffices,
  campus: heroCampus,
};

/** Slika 3D odra na predstavitveni strani; sledi istim gumbom kot živi 3D. */
export const HeroStill: React.FC<{ lang: Lang; mode: WelcomeStageMode; agent: AgentId; chip?: boolean }> = ({ lang, mode, agent, chip = true }) => (
  <div className="rx-hero-still">
    {mode === 'spotlight' ? (
      <img src={ROBOT_STILLS[agent]} alt="" className="rx-hero-robot" />
    ) : (
      <img src={HERO[mode]} alt={lang === 'sl' ? 'Šest RX robotkov v pisarni RXHQ' : 'Six RX robots in the RXHQ office'} />
    )}
    {chip && <No3DChip lang={lang} />}
  </div>
);
