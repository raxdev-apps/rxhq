import React from 'react';
import {
  RXHQ_LOGO_V1_PALETTE,
  RXHQ_VOXEL_GLYPHS,
  drawRxHqVoxelLogoCanvas,
} from '../utils/rxHqVoxelLogoCore';

export { RXHQ_VOXEL_GLYPHS, drawRxHqVoxelLogoCanvas };

interface RxHqVoxelLogoProps {
  height?: number;
  className?: string;
  glow?: boolean;
}

/**
 * Logo #1 — Crisp inline SVG 3D-beveled voxel RXHQ wordmark (glowing emerald RX + ceramic white HQ).
 */
export const RxHqVoxelLogo: React.FC<RxHqVoxelLogoProps> = ({
  height = 22,
  className = '',
  glow = true,
}) => {
  const pitch = 10;
  const cube = 8.6;
  const letterGap = 10;
  const glyphW = 5 * pitch;
  const padX = 4;
  const padY = 4;
  const totalW =
    padX * 2 +
    RXHQ_VOXEL_GLYPHS.length * glyphW +
    (RXHQ_VOXEL_GLYPHS.length - 1) * letterGap;
  const totalH = padY * 2 + 7 * pitch;
  const width = Math.round((totalW / totalH) * height);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${totalW} ${totalH}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="RXHQ"
      className={`inline-block shrink-0 ${className}`}
    >
      {glow && (
        <defs>
          <filter id="rxhq-v1-green-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#22C55E" floodOpacity="0.72" />
          </filter>
          <filter id="rxhq-v1-white-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.1" floodColor="#FFFFFF" floodOpacity="0.38" />
          </filter>
        </defs>
      )}
      {RXHQ_VOXEL_GLYPHS.map((glyph, gi) => {
        const pal = RXHQ_LOGO_V1_PALETTE[glyph.tone];
        const gx = padX + gi * (glyphW + letterGap);
        const filterAttr = glow
          ? glyph.tone === 'green'
            ? 'url(#rxhq-v1-green-glow)'
            : 'url(#rxhq-v1-white-glow)'
          : undefined;
        const b = 1.7;

        return (
          <g key={glyph.char} className={`rx-glyph-${glyph.tone}`} filter={filterAttr}>
            {glyph.rows.map((row, ry) =>
              Array.from(row).map((ch, rx) => {
                if (ch !== '1') return null;
                const x = gx + rx * pitch;
                const y = padY + ry * pitch;
                return (
                  <g key={`${rx}-${ry}`}>
                    {/* Center cube face */}
                    <rect x={x} y={y} width={cube} height={cube} rx={1.15} fill={pal.base} />
                    {/* Top bevel highlight */}
                    <polygon
                      points={`${x},${y} ${x + cube},${y} ${x + cube - b},${y + b} ${x + b},${y + b}`}
                      fill={pal.top}
                    />
                    {/* Left bevel highlight */}
                    <polygon
                      points={`${x},${y} ${x + b},${y + b} ${x + b},${y + cube - b} ${x},${y + cube}`}
                      fill={pal.left}
                      opacity={0.9}
                    />
                    {/* Right shaded bevel */}
                    <polygon
                      points={`${x + cube},${y} ${x + cube},${y + cube} ${x + cube - b},${y + cube - b} ${x + cube - b},${y + b}`}
                      fill={pal.right}
                    />
                    {/* Bottom shaded bevel */}
                    <polygon
                      points={`${x},${y + cube} ${x + cube},${y + cube} ${x + cube - b},${y + cube - b} ${x + b},${y + cube - b}`}
                      fill={pal.bottom}
                    />
                  </g>
                );
              })
            )}
          </g>
        );
      })}
    </svg>
  );
};
