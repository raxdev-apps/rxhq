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

/**
 * Framework-free SVG builder for the universal RAXDEV circular 3D Voxel RX Push-Button.
 * - Idle (`active = false`): Vivid Emerald Green 3D button + Ceramic White beveled RX voxel cubes
 * - Active (`active = true`): Luminous Ceramic White 3D button + Glowing Emerald beveled RX voxel cubes
 */
export function createRxPortalButtonSvgElement(size = 38, active = false): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const uid = `rxp-${active ? 'act' : 'idl'}-${Math.random().toString(36).slice(2, 7)}`;

  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'RX Portal');
  svg.style.display = 'block';
  svg.style.flexShrink = '0';

  const defs = document.createElementNS(ns, 'defs');

  const addStop = (grad: SVGElement, offset: string, color: string, opacity?: string) => {
    const s = document.createElementNS(ns, 'stop');
    s.setAttribute('offset', offset);
    s.setAttribute('stop-color', color);
    if (opacity !== undefined) s.setAttribute('stop-opacity', opacity);
    grad.appendChild(s);
  };

  // Outer metallic 3D button bezel
  const rimGrad = document.createElementNS(ns, 'linearGradient');
  rimGrad.setAttribute('id', `${uid}-rim`);
  rimGrad.setAttribute('x1', '14');
  rimGrad.setAttribute('y1', '8');
  rimGrad.setAttribute('x2', '86');
  rimGrad.setAttribute('y2', '92');
  rimGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  if (active) {
    addStop(rimGrad, '0%', '#86EFAC');
    addStop(rimGrad, '48%', '#22C55E');
    addStop(rimGrad, '100%', '#15803D');
  } else {
    addStop(rimGrad, '0%', '#FFFFFF');
    addStop(rimGrad, '35%', '#86EFAC');
    addStop(rimGrad, '72%', '#16A34A');
    addStop(rimGrad, '100%', '#0B3B22');
  }
  defs.appendChild(rimGrad);

  // Tactile 3D button face dome
  const faceGrad = document.createElementNS(ns, 'radialGradient');
  faceGrad.setAttribute('id', `${uid}-face`);
  faceGrad.setAttribute('cx', '38%');
  faceGrad.setAttribute('cy', '26%');
  faceGrad.setAttribute('r', '74%');
  if (active) {
    addStop(faceGrad, '0%', '#FFFFFF');
    addStop(faceGrad, '62%', '#F0FDF4');
    addStop(faceGrad, '100%', '#D1FAE5');
  } else {
    addStop(faceGrad, '0%', '#34D399');
    addStop(faceGrad, '44%', '#16A34A');
    addStop(faceGrad, '100%', '#0A4626');
  }
  defs.appendChild(faceGrad);

  // Top glossy specular dome highlight
  const specGrad = document.createElementNS(ns, 'linearGradient');
  specGrad.setAttribute('id', `${uid}-spec`);
  specGrad.setAttribute('x1', '50');
  specGrad.setAttribute('y1', '10');
  specGrad.setAttribute('x2', '50');
  specGrad.setAttribute('y2', '52');
  specGrad.setAttribute('gradientUnits', 'userSpaceOnUse');
  addStop(specGrad, '0%', '#FFFFFF', active ? '0.65' : '0.36');
  addStop(specGrad, '100%', '#FFFFFF', '0');
  defs.appendChild(specGrad);

  svg.appendChild(defs);

  const addCircle = (cx: number, cy: number, r: number, fill: string, stroke?: string, strokeW?: number, strokeOp?: number) => {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', String(cx));
    c.setAttribute('cy', String(cy));
    c.setAttribute('r', String(r));
    c.setAttribute('fill', fill);
    if (stroke) c.setAttribute('stroke', stroke);
    if (strokeW) c.setAttribute('stroke-width', String(strokeW));
    if (strokeOp !== undefined) c.setAttribute('stroke-opacity', String(strokeOp));
    svg.appendChild(c);
  };

  // Outer 3D button housing & luminous ring
  addCircle(50, 50, 48.5, `url(#${uid}-rim)`);
  addCircle(50, 50, 42.5, `url(#${uid}-face)`, active ? '#16A34A' : '#06321B', 1.8);
  // Subtle upper glass dome sheen
  const dome = document.createElementNS(ns, 'ellipse');
  dome.setAttribute('cx', '50');
  dome.setAttribute('cy', '27');
  dome.setAttribute('rx', '29');
  dome.setAttribute('ry', '15');
  dome.setAttribute('fill', `url(#${uid}-spec)`);
  svg.appendChild(dome);

  // 4 tactile compass micro-cubes anchored at N / S / E / W
  const microFill = active ? '#16A34A' : '#FFFFFF';
  const microCoords: Array<[number, number, number, number]> = [
    [47.5, 11.2, 5, 5],
    [47.5, 83.8, 5, 5],
    [11.2, 47.5, 4.4, 4.4],
    [84.4, 47.5, 4.4, 4.4],
  ];
  microCoords.forEach(([x, y, w, h], i) => {
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(x));
    r.setAttribute('y', String(y));
    r.setAttribute('width', String(w));
    r.setAttribute('height', String(h));
    r.setAttribute('rx', '0.9');
    r.setAttribute('fill', microFill);
    r.setAttribute('fill-opacity', i < 2 ? '0.95' : '0.72');
    svg.appendChild(r);
  });

  // Exact RAXDEV 3D beveled voxel cubes for 'R' and 'X'
  const rxGlyphs = RXHQ_VOXEL_GLYPHS.slice(0, 2);
  const pal = RXHQ_LOGO_V1_PALETTE[active ? 'green' : 'white'];
  const pitch = 4.9;
  const cube = 4.3;
  const bevel = 0.9;
  const glyphW = 5 * pitch;
  const letterGap = 4.2;
  const totalW = glyphW * 2 + letterGap;
  const totalH = 7 * pitch;
  const startX = (100 - totalW) / 2;
  const startY = (100 - totalH) / 2 + 0.4;

  const g = document.createElementNS(ns, 'g');
  rxGlyphs.forEach((glyph, gi) => {
    const gx = startX + gi * (glyphW + letterGap);
    glyph.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== '1') continue;
        const x = gx + rx * pitch;
        const y = startY + ry * pitch;

        // Subtle dark grounding shadow behind each cube for crisp 3D depth
        const sh = document.createElementNS(ns, 'rect');
        sh.setAttribute('x', String(x + 0.65));
        sh.setAttribute('y', String(y + 0.95));
        sh.setAttribute('width', String(cube));
        sh.setAttribute('height', String(cube));
        sh.setAttribute('rx', '0.6');
        sh.setAttribute('fill', active ? 'rgba(6, 78, 59, 0.25)' : 'rgba(4, 34, 18, 0.42)');
        g.appendChild(sh);

        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(cube));
        rect.setAttribute('height', String(cube));
        rect.setAttribute('rx', '0.6');
        rect.setAttribute('fill', pal.base);
        g.appendChild(rect);

        const addPoly = (pts: string, fill: string) => {
          const p = document.createElementNS(ns, 'polygon');
          p.setAttribute('points', pts);
          p.setAttribute('fill', fill);
          g.appendChild(p);
        };

        addPoly(`${x},${y} ${x + cube},${y} ${x + cube - bevel},${y + bevel} ${x + bevel},${y + bevel}`, pal.top);
        addPoly(`${x},${y} ${x + bevel},${y + bevel} ${x + bevel},${y + cube - bevel} ${x},${y + cube}`, pal.left);
        addPoly(
          `${x + cube},${y} ${x + cube},${y + cube} ${x + cube - bevel},${y + cube - bevel} ${x + cube - bevel},${y + bevel}`,
          pal.right
        );
        addPoly(
          `${x},${y + cube} ${x + cube},${y + cube} ${x + cube - bevel},${y + cube - bevel} ${x + bevel},${y + cube - bevel}`,
          pal.bottom
        );
      }
    });
  });
  svg.appendChild(g);

  return svg;
}
