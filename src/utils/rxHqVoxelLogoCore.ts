/**
 * Shared Logo #1 Core — Classic Crisp 3D Beveled Voxel "RXHQ" Wordmark:
 * - "RX" in ceramic white 3D beveled cubes
 * - "HQ" in emerald-green 3D beveled cubes, same order as the RAXDEVLAB logo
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
    tone: 'white',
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
    tone: 'white',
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
    tone: 'green',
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
    tone: 'green',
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

/** Napis RXHQ iz istih kock kot znak RX: R in X sta prepisana kocka za kocko, H in Q imata isto višino in debelino. w = bela, g = zelena. */
const MREZA = [
  'wwwwwwwwg......gww........www...ggg......ggg......ggggggg...',
  'wwgwgwwwwww....gwww......wwwg...ggg......ggg....wgggggggggg.',
  'wwwwwwwwwwww....www.....wwww....ggg......ggg....ggggggggwgg.',
  'www.....wwwww...wwww....gwww....ggg......ggg...gggg.....gggg',
  'www......wwww....wwgw..wwww.....ggg......ggg...ggw.......ggg',
  'www......gwww....wwww..gww......wgg......ggg...ggg.......wgg',
  'www......wwww.....wwwwwwww......ggg......ggg...ggg.......ggg',
  'ggg......www.......wwwwwg.......ggg......ggg...ggg.......ggg',
  'wwwwwwwwwwww.......wwwwww.......gwgggggggggg...ggg.......gwg',
  'wwwwgwwwwww........wwwwww.......gggggggggwgg...ggg.......ggg',
  'wwwwwwwwwwww.......wwwwww.......gggggggggggg...ggg.......ggg',
  'www.....wwww......wwwwggwg......ggw......ggg...ggg.......ggw',
  'www......www.....wwww..www......ggg......gwg...ggg...gg..ggg',
  'www......www.....ggww..wwww.....ggg......ggg...ggg...ggg.ggg',
  'wwg......www....wgww....wwww....ggg......ggg...gggg...gggggg',
  'www......wwg....wwww....wwww....ggg......ggw....ggggggggggg.',
  'www......www...wwww......gwgw...ggg......ggg....gggggwgggggg',
  'www......www...www.......wgww...ggg......ggg......gggggg.ggg',
] as const;
const ST = MREZA[0].length;
const NAKLON = [-0.1, 0.05, 0, 0.09, -0.04, 0.12, -0.07, 0.02, -0.12, 0.06, 0, -0.02, 0.08];
const BARVE = { w: ['#e9ebe5', '#f7f8f4', '#dcded6'], g: ['#35bf69', '#4ad486', '#2ba65a'] } as const;
const kocke = (f: (x: number, y: number, barva: string, naklon: number) => void) =>
  MREZA.forEach((vrsta, r) => {
    for (let q = 0; q < vrsta.length; q++) {
      const k = vrsta[q]; if (k === '.') continue;
      const n = q * 31 + r * 17; f(q, r, BARVE[k as 'w' | 'g'][n % 3], NAKLON[n % NAKLON.length]);
    }
  });

/** Nariše napis na platno (table v pisarnah in 3D studiu). Mere so iste kot pri starem napisu: 7 polj višine. */
export function drawRxHqVoxelLogoCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  cubeSize: number,
  gap = Math.max(1.5, cubeSize * 0.16)
): { width: number; height: number } {
  const height = 7 * (cubeSize + gap) - gap, p = height / 18, a = p * 0.92, width = p * ST;
  ctx.save();
  kocke((x, y, barva, naklon) => {
    ctx.save();
    ctx.translate(startX + (x + 0.5) * p, startY + (y + 0.5) * p);
    ctx.rotate(naklon);
    ctx.fillStyle = barva;
    ctx.fillRect(-a / 2, -a / 2, a, a);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(-a / 2, -a / 2, a, a * 0.18);
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.fillRect(-a / 2, a * 0.32, a, a * 0.18);
    ctx.restore();
  });
  ctx.restore();
  return { width, height };
}

/** Ime RAXDEVLAB kot v logotipu na raxdevlab.com: iste črke, RAXDEV belo in LAB zeleno. visina je višina velikih črk; vrne širino. */
const LAB_BELO = 'M0 100V0H43.4Q52.9 0 59.9 3.3Q66.9 6.6 70.7 12.6Q74.6 18.6 74.6 26.7V28.4Q74.6 37.4 70.3 43Q66 48.6 59.7 51.1V53.7Q65.4 54 68.6 57.6Q71.7 61.3 71.7 67.3V100H52.9V70Q52.9 66.6 51.1 64.4Q49.3 62.3 45.1 62.3H18.9V100ZM18.9 45.1H41.4Q48.1 45.1 51.9 41.5Q55.7 37.9 55.7 31.9V30.4Q55.7 24.4 52 20.8Q48.3 17.1 41.4 17.1H18.9ZM88.4 100 114.7 0H147.6L173.9 100H154.4L149 78H113.3L107.9 100ZM117.7 60.6H144.6L132.4 11.9H129.9ZM181.7 100 211 49.6 182 0H203.4L223.3 36.1H225.9L245.7 0H267.1L238.1 49.6L267.4 100H246L225.9 63H223.3L203.1 100ZM283.6 100V83.4H296.7V16.6H283.6V0H324.7Q344.9 0 355.4 10.2Q365.9 20.4 365.9 40.6V59.4Q365.9 79.6 355.4 89.8Q344.9 100 324.7 100ZM315.6 82.9H325Q336.4 82.9 341.7 76.9Q347 70.9 347 60V40Q347 29 341.7 23.1Q336.4 17.1 325 17.1H315.6ZM388 100V0H452.3V17.1H406.9V41H448.3V58.1H406.9V82.9H453.1V100ZM490.7 100 465.3 0H484.7L505.9 87.9H507.9L529 0H548.4L523 100Z';
const LAB_ZELENO = 'M566.9 100V0H585.7V82.9H631.4V100ZM641 100 667.3 0H700.1L726.4 100H707L701.6 78H665.9L660.4 100ZM670.3 60.6H697.1L685 11.9H682.4ZM742 100V83.4H755.1V16.6H742V0H793.4Q802.6 0 809.4 3.1Q816.1 6.1 819.9 11.8Q823.7 17.4 823.7 25.3V26.7Q823.7 33.6 821.1 37.9Q818.6 42.3 815.1 44.6Q811.6 47 808.4 48V50.6Q811.6 51.4 815.3 53.8Q819 56.1 821.6 60.6Q824.3 65 824.3 72.1V73.6Q824.3 81.9 820.4 87.8Q816.6 93.7 809.8 96.9Q803 100 794 100ZM774 82.9H791.7Q797.9 82.9 801.6 79.9Q805.4 76.9 805.4 71.3V69.9Q805.4 64.3 801.7 61.3Q798 58.3 791.7 58.3H774ZM774 41.1H791.4Q797.3 41.1 801.1 38.1Q804.9 35.1 804.9 29.9V28.4Q804.9 23 801.1 20.1Q797.4 17.1 791.4 17.1H774Z';
export function narisiRaxdevlab(ctx: CanvasRenderingContext2D, x: number, y: number, visina: number): number {
  const k = visina / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = '#f4f6f2';
  ctx.fill(new Path2D(LAB_BELO));
  ctx.fillStyle = '#3fcf7c';
  ctx.fill(new Path2D(LAB_ZELENO));
  ctx.restore();
  return 820.9 * k;
}

/** Isti napis kot samostojen SVG (Pocket OS). */
export function createRxHqVoxelLogoSvgElement(height = 17): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(Math.round((height * ST) / 18)));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', `-0.3 -0.3 ${ST + 0.6} 18.6`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'RXHQ');
  svg.style.display = 'inline-block';
  svg.style.flexShrink = '0';
  kocke((x, y, barva, naklon) => {
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(x + 0.03)); r.setAttribute('y', String(y + 0.03));
    r.setAttribute('width', '.94'); r.setAttribute('height', '.94'); r.setAttribute('rx', '.16');
    r.setAttribute('fill', barva);
    r.setAttribute('transform', `rotate(${(naklon * 57.3).toFixed(1)} ${x + 0.5} ${y + 0.5})`);
    svg.appendChild(r);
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
