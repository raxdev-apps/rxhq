/* Logotip RXHQ: črke v srebrnem okvirju z emajlom in Mojster ob njih. Ena slika za vsa mesta v igri. */
import React from 'react';
import { RXHQ_VOXEL_GLYPHS, drawRxHqVoxelLogoCanvas } from '../utils/rxHqVoxelLogoCore';
import slika from '../assets/znaki/logotip.webp';

export { RXHQ_VOXEL_GLYPHS, drawRxHqVoxelLogoCanvas };

/** height je višina črk; robotek sega malo čeznje. */
export const RxHqVoxelLogo: React.FC<{ height?: number; className?: string; glow?: boolean }> = ({ height = 22, className = '' }) => (
  <img src={slika} alt="RXHQ" draggable={false} className={`inline-block shrink-0 ${className}`} style={{ height: Math.round(height * 1.4), width: 'auto' }} />
);

/** Cel logotip s podpisom, kot v drugih aplikacijah RAXDEV. */
export const Logotip: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`rx-lg ${className}`}><img src={slika} alt="RXHQ" draggable={false} /><small>by RAXDEV</small></span>
);
