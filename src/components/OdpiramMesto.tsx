import React, { useEffect, useState } from 'react';
import { ROBOT_STILLS } from '../three/robotStills';
import { Logotip } from './RxHqVoxelLogo';
import type { Lang } from '../types/bothq';
import './odpiram-mesto.css';

/** Zastor, dokler se mesto gradi. Giba se samo s transform, zato teče gladko tudi med gradnjo. */
export const OdpiramMesto: React.FC<{ lang: Lang; da: boolean }> = ({ lang, da }) => {
  const [je, setJe] = useState(da);
  useEffect(() => {
    if (da) { setJe(true); return; }
    const id = window.setTimeout(() => setJe(false), 380);
    return () => window.clearTimeout(id);
  }, [da]);
  if (!da && !je) return null;
  return (
    <div className={`om${da ? '' : ' om-gre'}`} role="status" aria-live="polite">
      <img src={ROBOT_STILLS.scout} alt="" width={132} height={132} className="om-ro" />
      <Logotip />
      <b>{lang === 'sl' ? 'Odpiram tvoje mesto' : 'Opening your city'}</b>
      <i aria-hidden="true"><u /></i>
    </div>
  );
};
