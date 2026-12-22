/**
 * RXHQ teme: iz obstoječih Tailwind barvnih razredov samodejno naredi svetle različice.
 * Vsaka barva se po vlogi (ozadje / besedilo / rob) preslika v žeton --rx-*,
 * vrednosti žetonov pa so v src/theme/themes.css. Temna tema ostane nespremenjena.
 */
import postcss from 'postcss';

const SCOPE = 'html[data-rxui]';
const FAMILY = {
  emerald: 'emerald', green: 'emerald', teal: 'emerald', lime: 'emerald',
  amber: 'brass', yellow: 'brass', orange: 'brass',
  sky: 'sky', cyan: 'sky', blue: 'sky', indigo: 'violet',
  violet: 'violet', purple: 'violet', fuchsia: 'violet', rose: 'rose', red: 'rose', pink: 'rose',
};
const NEUTRAL = new Set(['stone', 'neutral', 'slate', 'zinc', 'gray']);
const v = (n) => `var(--rx-${n})`;
const mix = (c, pct) => `color-mix(in srgb, ${c} ${Math.min(100, Math.round(pct))}%, transparent)`;

function hexInfo(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let family = 'neutral';
  if (max - min > 46) {
    if (g === max && g - r > 40) family = 'emerald';
    else if (b === max) family = 'sky';
    else family = 'brass';
  }
  return { max, family };
}

/** Razčleni npr. "bg-[#110E0B]/88" ali "text-emerald-300/80". */
function parse(token) {
  const m = token.match(/^(bg|text|border|border-[trblxy]|from|via|to|divide|ring|fill|stroke)-(?:\[(#[0-9a-fA-F]{3,6})\]|(white|black)|([a-z]+)-(\d{2,3}))(?:\/(?:\[([\d.]+)\]|([\d.]+)))?$/);
  if (!m) return null;
  const alpha = m[6] ? Number(m[6]) * 100 : m[7] ? Number(m[7]) : 100;
  const prop = m[1].split('-')[0];
  if (m[2]) {
    const { max, family } = hexInfo(m[2]);
    return { prop, alpha, dark: max < 80, level: max, family, shade: max < 80 ? 950 : 400 };
  }
  if (m[3]) return { prop, alpha, dark: m[3] === 'black', level: m[3] === 'black' ? 0 : 255, family: 'neutral', pure: m[3], shade: m[3] === 'black' ? 950 : 50 };
  const shade = Number(m[5]);
  if (NEUTRAL.has(m[4])) return { prop, alpha, dark: shade >= 800, level: shade >= 800 ? 14 : 200, family: 'neutral', shade };
  if (!FAMILY[m[4]]) return null;
  return { prop, alpha, dark: shade >= 900, level: 20, family: FAMILY[m[4]], shade };
}

function surface(c) {
  const base = c.level <= 0x13 ? 's0' : c.level <= 0x1a ? 's1' : c.level <= 0x24 ? 's2' : 's3';
  let col = v(base);
  if (c.family !== 'neutral') col = `color-mix(in srgb, ${v(c.family)} 13%, ${v('s1')})`;
  return c.alpha < 100 ? mix(col, Math.max(c.alpha, 90)) : col;
}

function mapColor(c) {
  switch (c.prop) {
    case 'bg':
      if (c.pure === 'black') return c.alpha > 72 && c.alpha < 100 ? v('scrim') : c.alpha === 100 ? null : v('well');
      if (c.dark) return surface(c);
      if (c.pure === 'white') return c.alpha < 50 ? mix(v('tint'), c.alpha * 0.9) : null;
      if (c.alpha <= 45) return mix(v(c.family === 'neutral' ? 'tint' : `${c.family}-fill`), c.alpha * 1.15);
      return null;
    case 'text':
      if (c.dark) return null;
      if (c.family === 'neutral') {
        if (c.pure === 'white' && c.alpha < 50) return v('ink4');
        return v(c.shade <= 200 || c.level > 240 && c.shade === 400 ? 'ink1' : c.shade <= 300 ? 'ink2' : c.shade <= 400 ? 'ink3' : 'ink4');
      }
      return v(c.family);
    case 'border': case 'divide': case 'ring':
      if (c.dark) return v('s1');
      if (c.family === 'neutral') return c.alpha < 100 ? mix(v('line'), 40 + c.alpha * 2.4) : v('line');
      if (c.family === 'brass') return mix(v('brass-line'), 22 + c.alpha * 1.25);
      return mix(v(`${c.family}-fill`), 18 + c.alpha);
    case 'from': case 'via': case 'to':
      if (c.dark) return c.alpha < 100 ? mix(v('s0'), c.alpha + 26) : v('s0');
      return null;
    case 'fill': case 'stroke':
      return c.dark ? null : c.family === 'neutral' ? v('ink2') : v(c.family);
  }
  return null;
}

const COLOR_PROP = /^(color|background-color|border(-[a-z]+)*-color|fill|stroke|--tw-gradient-(from|via|to)|--tw-ring-color)$/;

export function themeCss(css) {
  const root = postcss.parse(css);
  const out = postcss.root();
  const done = new Set();
  let n = 0;
  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && rule.parent.name === 'supports') return;
    const raw = rule.selector;
    if (!raw.includes('.') || raw.includes(SCOPE)) return;
    const plain = raw.replace(/\\/g, '');
    const tk = plain.match(/(?:^|[.:>(\s])((?:bg|text|border|from|via|to|divide|ring|fill|stroke)-(?:\[#[0-9a-fA-F]+\]|[a-z]+(?:-\d+)?)(?:\/(?:\[[\d.]+\]|[\d.]+))?)(?=[:>)\s,]|$)/);
    const decls = [];
    const parsed = tk && parse(tk[1]);
    const mapped = parsed && mapColor(parsed);
    if (mapped) rule.nodes.forEach((d) => { if (d.type === 'decl' && COLOR_PROP.test(d.prop)) decls.push([d.prop, mapped]); });
    // Težke črne sence in neonski sij so na svetlem umazani: mehka topla senca.
    if (/(^|:)\.?[\w:]*shadow-\[/.test(plain) && !plain.includes('drop-shadow')) {
      rule.nodes.forEach((d) => { if (d.type === 'decl' && d.prop === '--tw-shadow') decls.push([d.prop, plain.includes('inset') ? '0 0 #0000' : /rgba\(0,0,0/.test(plain) ? 'var(--rx-shadow)' : '0 0 #0000']); });
    }
    if (!decls.length) return;
    const wraps = [];
    for (let p = rule.parent; p && p.type !== 'root'; p = p.parent) if (p.type === 'atrule' && p.name === 'media') wraps.push(p.params);
    const sel = rule.selectors.map((s) => `${SCOPE} ${s}`).join(',');
    const key = wraps.join('|') + sel + decls.map((d) => d.join()).join();
    if (done.has(key)) return;
    done.add(key);
    let node = postcss.rule({ selector: sel });
    decls.forEach(([prop, value]) => node.append({ prop, value }));
    for (const params of wraps) { const at = postcss.atRule({ name: 'media', params }); at.append(node); node = at; }
    out.append(node);
    n++;
  });
  return { css: `\n@layer utilities{${out.toString()}}\n`, count: n };
}

export default function rxThemePlugin() {
  return {
    name: 'rx-theme-plugin',
    enforce: 'post',
    generateBundle(_o, bundle) {
      for (const f of Object.values(bundle)) {
        if (f.type !== 'asset' || !f.fileName.endsWith('.css')) continue;
        const { css, count } = themeCss(String(f.source));
        f.source = String(f.source) + css;
        console.log(`[rx-theme] ${f.fileName}: ${count} preslikanih pravil`);
      }
    },
  };
}
