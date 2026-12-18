/**
 * Shared Logo #1 Core — Classic Crisp 3D Beveled Voxel "RXHQ" Wordmark:
 * - "RX" in vibrant glowing emerald-green 3D beveled cubes
 * - "HQ" in pure ceramic white 3D beveled cubes
 * Framework-free so React UI, Three.js Canvas2D textures, and the standalone Pocket OS widget
 * all render the exact same brand mark with zero extra bundle overhead.
 */

export interface VoxelGlyph {
  char: string;
  tone: 'green' | 'white';
  rows: string[];
}

export const RXHQ_VOXEL_GLYPHS: VoxelGlyph[] = [
  {
    char: 'R',
    tone: 'green',
    rows: [
      '11110',
      '10001',
      '10001',
      '11110',
      '10100',
      '10010',
      '10001',
    ],
  },
  {
    char: 'X',
    tone: 'green',
    rows: [
      '10001',
      '10001',
      '01010',
      '00100',
      '01010',
      '10001',
      '10001',
    ],
  },
  {
    char: 'H',
    tone: 'white',
    rows: [
      '10001',
      '10001',
      '10001',
      '11111',
      '10001',
      '10001',
      '10001',
    ],
  },
  {
    char: 'Q',
    tone: 'white',
    rows: [
      '01110',
      '10001',
      '10001',
      '10001',
      '10001',
      '10010',
      '01101',
    ],
  },
];

export const RXHQ_LOGO_V1_PALETTE = {
  green: {
    base: '#22C55E',
    top: '#86EFAC',
    left: '#4ADE80',
    right: '#15803D',
    bottom: '#14532D',
    glow: 'rgba(34, 197, 94, 0.78)',
  },
  white: {
    base: '#F1F5F9',
    top: '#FFFFFF',
    left: '#F8FAFC',
    right: '#CBD5E1',
    bottom: '#94A3B8',
    glow: 'rgba(248, 250, 252, 0.45)',
  },
} as const;

/**
 * Draws Logo #1 (crisp front-facing 3D beveled voxel blocks) onto any 2D Canvas
 * (3D North wall HQ plaque, East 3D Studio wall screen, full-screen curved 3D Studio backdrop).
 */
export function drawRxHqVoxelLogoCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  cubeSize: number,
  gap = Math.max(1.5, cubeSize * 0.16)
): { width: number; height: number } {
  const pitch = cubeSize + gap;
  const letterGap = pitch * 1.05;
  const glyphW = 5 * pitch - gap;
  const totalW =
    RXHQ_VOXEL_GLYPHS.length * glyphW + (RXHQ_VOXEL_GLYPHS.length - 1) * letterGap;
  const totalH = 7 * pitch - gap;
  const b = Math.max(1.2, cubeSize * 0.21);

  ctx.save();
  RXHQ_VOXEL_GLYPHS.forEach((glyph, gi) => {
    const pal = RXHQ_LOGO_V1_PALETTE[glyph.tone];
    const gx = startX + gi * (glyphW + letterGap);

    // Soft emerald / white ambient aura behind each letter
    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = cubeSize * (glyph.tone === 'green' ? 1.6 : 0.9);
    ctx.fillStyle = pal.base;
    glyph.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== '1') continue;
        ctx.fillRect(gx + rx * pitch, startY + ry * pitch, cubeSize, cubeSize);
      }
    });
    ctx.restore();

    // Crisp 3D beveled voxel cube facets
    glyph.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== '1') continue;
        const x = gx + rx * pitch;
        const y = startY + ry * pitch;

        // Center cube face
        ctx.fillStyle = pal.base;
        ctx.fillRect(x, y, cubeSize, cubeSize);

        // Top bevel highlight
        ctx.fillStyle = pal.top;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cubeSize, y);
        ctx.lineTo(x + cubeSize - b, y + b);
        ctx.lineTo(x + b, y + b);
        ctx.closePath();
        ctx.fill();

        // Left bevel highlight
        ctx.fillStyle = pal.left;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + b, y + b);
        ctx.lineTo(x + b, y + cubeSize - b);
        ctx.lineTo(x, y + cubeSize);
        ctx.closePath();
        ctx.fill();

        // Right shaded bevel
        ctx.fillStyle = pal.right;
        ctx.beginPath();
        ctx.moveTo(x + cubeSize, y);
        ctx.lineTo(x + cubeSize, y + cubeSize);
        ctx.lineTo(x + cubeSize - b, y + cubeSize - b);
        ctx.lineTo(x + cubeSize - b, y + b);
        ctx.closePath();
        ctx.fill();

        // Bottom shaded bevel
        ctx.fillStyle = pal.bottom;
        ctx.beginPath();
        ctx.moveTo(x, y + cubeSize);
        ctx.lineTo(x + cubeSize, y + cubeSize);
        ctx.lineTo(x + cubeSize - b, y + cubeSize - b);
        ctx.lineTo(x + b, y + cubeSize - b);
        ctx.closePath();
        ctx.fill();
      }
    });
  });
  ctx.restore();

  return { width: totalW, height: totalH };
}

/**
 * Safely constructs a crisp standalone DOM SVG element of Logo #1 using createElementNS
 * (zero innerHTML, zero React dependency — used in the standalone Pocket OS widget).
 */
export function createRxHqVoxelLogoSvgElement(height = 17): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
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
  const b = 1.7;

  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'RXHQ');
  svg.style.display = 'inline-block';
  svg.style.flexShrink = '0';
  svg.style.filter = 'drop-shadow(0 0 6px rgba(34, 197, 94, 0.4))';

  RXHQ_VOXEL_GLYPHS.forEach((glyph, gi) => {
    const pal = RXHQ_LOGO_V1_PALETTE[glyph.tone];
    const gx = padX + gi * (glyphW + letterGap);
    const g = document.createElementNS(ns, 'g');

    glyph.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== '1') continue;
        const x = gx + rx * pitch;
        const y = padY + ry * pitch;

        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(cube));
        rect.setAttribute('height', String(cube));
        rect.setAttribute('rx', '1.15');
        rect.setAttribute('fill', pal.base);
        g.appendChild(rect);

        const addPoly = (pts: string, fill: string) => {
          const p = document.createElementNS(ns, 'polygon');
          p.setAttribute('points', pts);
          p.setAttribute('fill', fill);
          g.appendChild(p);
        };

        addPoly(`${x},${y} ${x + cube},${y} ${x + cube - b},${y + b} ${x + b},${y + b}`, pal.top);
        addPoly(`${x},${y} ${x + b},${y + b} ${x + b},${y + cube - b} ${x},${y + cube}`, pal.left);
        addPoly(
          `${x + cube},${y} ${x + cube},${y + cube} ${x + cube - b},${y + cube - b} ${x + cube - b},${y + b}`,
          pal.right
        );
        addPoly(
          `${x},${y + cube} ${x + cube},${y + cube} ${x + cube - b},${y + cube - b} ${x + b},${y + cube - b}`,
          pal.bottom
        );
      }
    });

    svg.appendChild(g);
  });

  return svg;
}
