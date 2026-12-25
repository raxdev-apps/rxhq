/* Znaki denarja in materialov. */
import React from 'react';
import { MATERIAL, ZNAKI } from './znaki';

/** Denar in materiali so slike pravih kovancev, povsod enake. Ime (mrx, rx, dia) ali številka robotka (0 do 5). */
export const Ikona = ({ k }: { k: number | string; c?: string }) => <img className={`v-ik znak z-${k}`} src={typeof k === 'number' ? MATERIAL[k] : ZNAKI[k]} alt="" draggable={false} />;

/** Besedilo, v katerem se znak 💎 pokaže kot naš diamant. */
export const Bes: React.FC<{ t: string }> = ({ t }) => <>{t.split('💎').map((d, i) => <React.Fragment key={i}>{i > 0 && <img className="znak-v" src={ZNAKI.dia} alt="💎" draggable={false} style={{ display: 'inline-block', width: '1.5em', height: '1.5em', objectFit: 'contain', verticalAlign: '-.42em', margin: '-.3em 0' }} />}{d}</React.Fragment>)}</>;
