import { ROBOT_STILLS } from '../three/robotStills';

/** Slike oken, ki jih igralec vidi takoj po vstopu. Razpakiramo jih vnaprej. */
const usnje = import.meta.glob('../assets/usnje/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const orehi = import.meta.glob('../assets/orah/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const SLIKE_IGRE: string[] = [
  ROBOT_STILLS.scout,
  ...Object.entries(usnje).filter(([k]) => !k.includes('svetl')).map(([, v]) => v),
  ...Object.values(orehi),
];
