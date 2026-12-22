import React, { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { RXHQ_VERSION } from '../version';
import { glGpuName, glLevel, retryGlNow, useGl3d } from '../three/gl3d';
import { ROBOT_STILLS } from '../three/robotStills';
import type { AgentId, Lang } from '../types/bothq';
import type { WelcomeStageMode } from './WelcomeHero3DStage';
import heroCampus from '../assets/fallback/hero-campus.webp';
import heroEntrance from '../assets/fallback/hero-entrance.webp';
import heroLineup from '../assets/fallback/hero-lineup.webp';
import heroMeeting from '../assets/fallback/hero-meeting.webp';
import heroOffices from '../assets/fallback/hero-offices.webp';
import officeStill from '../assets/fallback/office-still.webp';

const SLOW_MS = 5000;

/** Stanje, dokler brskalnik ne da 3D. Poskusi tečejo sami; pomoč se pokaže šele, če traja. */
export const Gl3dStatus: React.FC<{ lang: Lang }> = ({ lang }) => {
  const sl = lang === 'sl';
  const { reason, since } = useGl3d();
  const [slow, setSlow] = useState(() => Date.now() - since > SLOW_MS);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), Math.max(0, SLOW_MS - (Date.now() - since)));
    return () => window.clearTimeout(id);
  }, [since]);

  if (!slow) {
    return (
      <div role="status" className="rx-gl rx-gl-wait">
        <LoaderCircle className="w-4 h-4 animate-spin" />
        {sl ? '3D se nalaga …' : 'Loading 3D …'}
      </div>
    );
  }
  return (
    <div role="status" className="rx-gl rx-gl-card">
      <b>{sl ? 'Brskalnik je 3D ustavil' : 'The browser has stopped 3D'}</b>
      <p>
        {sl
          ? 'Popolnoma zapri brskalnik (vsa okna) in ga znova odpri. Tvoj napredek je shranjen. Medtem poskušamo tudi sami.'
          : 'Fully close the browser (all windows) and open it again. Your progress is saved. We also keep trying on our own.'}
      </p>
      {reason && <code>{reason}</code>}
      <div>
        <button type="button" className="rxhq-btn-emerald" onClick={() => retryGlNow()}>
          {sl ? 'Poskusi zdaj' : 'Try now'}
        </button>
        <button
          type="button"
          className="rxhq-btn-secondary"
          onClick={() => {
            navigator.clipboard
              ?.writeText(`RXHQ ${RXHQ_VERSION} 3D: ${reason}\nGPU: ${glGpuName() || '-'} · stopnja ${glLevel()}\n${navigator.userAgent}`)
              .then(() => setCopied(true))
              .catch(() => undefined);
          }}
        >
          {copied ? (sl ? 'Kopirano' : 'Copied') : sl ? 'Kopiraj razlog' : 'Copy reason'}
        </button>
      </div>
    </div>
  );
};

/** Zajem 3D pisarne, viden le, dokler se 3D ne zažene. */
export const Office3DWait: React.FC<{ lang: Lang }> = ({ lang }) => (
  <div className="relative w-full h-full bg-[#070A0F]">
    <img src={officeStill} alt="" className="w-full h-full object-cover" />
    <Gl3dStatus lang={lang} />
  </div>
);

const HERO: Record<Exclude<WelcomeStageMode, 'spotlight'>, string> = {
  entrance: heroEntrance,
  meeting: heroMeeting,
  squad: heroLineup,
  office: heroOffices,
  campus: heroCampus,
};

/** Zajem 3D odra pod živim prikazom: viden, dokler se 3D ne naloži. */
export const HeroStill: React.FC<{ lang: Lang; mode: WelcomeStageMode; agent: AgentId }> = ({ lang, mode, agent }) => (
  <div className="rx-hero-still">
    {mode === 'spotlight' ? (
      <img src={ROBOT_STILLS[agent]} alt="" className="rx-hero-robot" />
    ) : (
      <img src={HERO[mode]} alt={lang === 'sl' ? 'Šest RX robotkov v pisarni RXHQ' : 'Six RX robots in the RXHQ office'} />
    )}
  </div>
);
