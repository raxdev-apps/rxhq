/* Znaki denarja in materialov. */
import { MATERIAL, ZNAKI } from './znaki';

/** Denar in materiali so slike pravih kovancev, povsod enake. Ime (mrx, rx, dia) ali številka robotka (0 do 5). */
export const Ikona = ({ k }: { k: number | string; c?: string }) => <img className={`v-ik znak z-${k}`} src={typeof k === 'number' ? MATERIAL[k] : ZNAKI[k]} alt="" draggable={false} />;
