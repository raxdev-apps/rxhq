/* Za skupno okno RX Portal: slike znakov se naložijo s strani RAXDEV, da datoteka okna ostane majhna. */
const B = 'https://raxdev-apps.github.io/assets/rx-cloud/znaki/', m = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? '-mir' : '';
export const MATERIAL: string[] = [];
export const ZNAKI: Record<string, string> = { mrx: `${B}mrx${m}.webp?v=1`, rx: `${B}rx${m}.webp?v=1`, dia: `${B}diamant${m}.webp?v=1` };
