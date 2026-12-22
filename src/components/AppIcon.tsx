import React, { useState } from 'react';

const files = import.meta.glob('../assets/app-icons/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const ICONS: Record<string, string> = {};
for (const [p, url] of Object.entries(files)) ICONS[p.split('/').pop()!.replace('.webp', '')] = url;
ICONS.bothq = ICONS.rxhq;

/** Prava ikona RAXDEV aplikacije; če je še ni, ploščica z začetnico v barvi aplikacije. */
export const AppIcon: React.FC<{ id: string; name: string; accent: string; className?: string }> = ({
  id,
  name,
  accent,
  className = 'w-10 h-10',
}) => {
  // ikona nove aplikacije, ki je še ni v igri, pride s portala
  const [missing, setMissing] = useState(false);
  const src = ICONS[id] ?? (missing ? '' : `https://raxdev-apps.github.io/assets/icons/apps/${id}.png`);
  return src ? (
    <img src={src} alt="" width={96} height={96} draggable={false} onError={() => setMissing(true)} className={`rx-app-icon ${className} object-cover shrink-0 select-none`} />
  ) : (
    <span
      aria-hidden="true"
      className={`rx-app-icon ${className} shrink-0 inline-flex items-center justify-center font-display text-base font-bold text-white`}
      style={{ background: `linear-gradient(160deg, ${accent}, color-mix(in oklab, ${accent}, #000 38%))` }}
    >
      {name.slice(0, 1)}
    </span>
  );
};
