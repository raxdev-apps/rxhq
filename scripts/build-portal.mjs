/* Zgradi public/exports/rx-portal.js: okno RX Portal iz RXHQ kot ena samostojna datoteka (React + slogi v senčnem drevesu).
   Kopira se na portal: assets/rx-cloud/rx-portal.js */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import postcss from 'postcss';
import { themeCss } from './rx-theme-plugin.mjs';

const root = process.cwd(), tmp = path.join(root, 'src/portal/.build.css'), out = path.join(root, 'build/portal');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
fs.writeFileSync(tmp, read('src/index.css')
  .replace(/@import "tailwindcss"[^;]*;\s*@source[^;]*;/, '@import "tailwindcss" source(none);\n' +
    ['components/GooglePortalModal', 'components/ThemePicker', 'components/AppIcon', 'components/RxProductArtwork'].map((f) => `@source "../${f}.tsx";`).join('\n')) +
  read('src/theme/themes.css') + read('src/theme/controls.css'));
const entry = path.join(root, 'src/portal/.entry.tsx');
fs.writeFileSync(entry, "import './.build.css';\nimport './portalWindow';\n");
try {
  await build({
    configFile: false, root, publicDir: false, logLevel: 'warn',
    plugins: [react(), tailwindcss(), { name: 'brez-3d', enforce: 'pre', resolveId: (id) => (id.endsWith('three/robotPortraitCache') ? path.join(root, 'src/portal/robotPortraitLite.ts') : id.endsWith('services/sound') ? path.join(root, 'src/portal/zvokLite.ts') : /vas\/znaki$/.test(id) ? path.join(root, 'src/portal/znakiSplet.ts') : null) }],
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 1e6, target: 'es2020', cssCodeSplit: false,
      lib: { entry, formats: ['iife'], name: 'RXPortalBundle', fileName: () => 'rx-portal.js' } },
  });
} finally { fs.rmSync(tmp); fs.rmSync(entry); }

let css = fs.readFileSync(path.join(out, fs.readdirSync(out).find((f) => f.endsWith('.css'))), 'utf8');
css += themeCss(css).css;
const tree = postcss.parse(css), props = postcss.root();
tree.walkAtRules('property', (r) => { props.append(r.clone()); r.remove(); });
tree.walkRules((r) => {
  r.selectors = r.selectors.map((s) => s.replace(/html(\[data-rxui[^\]]*\])/g, ':host($1)').replace(/^:root$/, ':host').replace(/^:root:host$/, ':host'));
  if (/(^|,)\s*body\b/.test(r.selector) && /#root/.test(r.selector)) r.remove(); // pravila za celo stran RXHQ
});
tree.walkDecls((d) => { d.value = d.value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n) => `${+(n * 16).toFixed(3)}px`); }); // ne glede na velikost pisave gostitelja
tree.walkAtRules('media', (m) => { m.params = m.params.replace(/(\d*\.?\d+)rem\b/g, (_, n) => `${n * 16}px`); });
const css2 = tree.toString() + '#root{font-size:16px;line-height:1.5;text-align:left;-webkit-font-smoothing:antialiased;-webkit-user-select:text;user-select:text}';
const js = fs.readFileSync(path.join(out, 'rx-portal.js'), 'utf8');
const final = `/*! RAXDEV · rx-portal.js — okno RX Portal. Zgrajeno iz raxdev-apps/rxhq (scripts/build-portal.mjs); ne popravljaj ročno. */\n(function(){if(window.RXPortal)return;var __RXP_CSS__=${JSON.stringify(css2)},__RXP_PROPS__=${JSON.stringify(props.toString())};\n${js}\n})();\n`;
fs.mkdirSync(path.join(root, 'public/exports'), { recursive: true });
fs.writeFileSync(path.join(root, 'public/exports/rx-portal.js'), final);
console.log(`rx-portal.js ${(final.length / 1024).toFixed(0)} KB / ${(zlib.gzipSync(final).length / 1024).toFixed(0)} KB gz · CSS ${(css2.length / 1024).toFixed(0)} KB`, final.includes('WebGLRenderer') ? 'POZOR: vsebuje three.js' : 'brez 3D');
