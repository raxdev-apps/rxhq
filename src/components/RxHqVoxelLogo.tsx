/* Logotip RXHQ: ikona z omrežjem pisarn in napis iz kock, kot logotip RAXDEVLAB. Na svetli temi sta črki RX temni. */
import React from 'react';
import { RXHQ_VOXEL_GLYPHS, drawRxHqVoxelLogoCanvas } from '../utils/rxHqVoxelLogoCore';
import velik from '../assets/znaki/logotip.webp';
import velikT from '../assets/znaki/logotip-t.webp';
import mali from '../assets/znaki/logotip-m.webp';
import maliT from '../assets/znaki/logotip-m-t.webp';

export { RXHQ_VOXEL_GLYPHS, drawRxHqVoxelLogoCanvas };

/** Višina napisa v majhnih vrsticah; ikona sega malo čezenj. */
export const RxHqVoxelLogo: React.FC<{ height?: number; className?: string; glow?: boolean }> = ({ height = 22, className = '' }) => {
  const style = { height: Math.round(height * 1.4), width: 'auto' };
  return (
    <>
      <img src={mali} alt="RXHQ" draggable={false} className={`lg-t inline-block shrink-0 ${className}`} style={style} />
      <img src={maliT} alt="" aria-hidden="true" draggable={false} className={`lg-s inline-block shrink-0 ${className}`} style={style} />
    </>
  );
};

/** Velik logotip: začetna stran, meni in nalaganje. */
export const Logotip: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`rx-lg ${className}`}><img className="lg-t" src={velik} alt="RXHQ" draggable={false} /><img className="lg-s" src={velikT} alt="" aria-hidden="true" draggable={false} /></span>
);
