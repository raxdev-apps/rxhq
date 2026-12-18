import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const rootDir = process.cwd();
const entryFile = path.join(rootDir, 'src', 'widget', 'pocketOsWidget.ts');
const outDir = path.join(rootDir, 'public', 'exports');
const outFile = path.join(outDir, 'rxdev-pocket-os.js');

fs.mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [entryFile],
  outfile: outFile,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  platform: 'browser',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  legalComments: 'none',
});

const kb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`Generated standalone RAXDEV Pocket OS widget: public/exports/rxdev-pocket-os.js (${kb} KB)`);
