import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build } from 'esbuild';

const rootDir = process.cwd();
const loaderEntry = path.join(rootDir, 'src', 'widget', 'pocketOsLoader.ts');
const coreEntry = path.join(rootDir, 'src', 'widget', 'pocketOsWidget.ts');
const walletEntry = path.join(rootDir, 'src', 'widget', 'walletOnly.ts');
const outDir = path.join(rootDir, 'public', 'exports');
const loaderOutFile = path.join(outDir, 'rxdev-pocket-os.js');
const coreOutFile = path.join(outDir, 'rxdev-pocket-os-core.js');
const walletOutFile = path.join(outDir, 'rx-wallet.js'); // portal: assets/rx-cloud/rx-wallet.js

fs.mkdirSync(outDir, { recursive: true });

const commonOpts = {
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  platform: 'browser',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  legalComments: 'none',
};

await Promise.all([
  build({ ...commonOpts, entryPoints: [loaderEntry], outfile: loaderOutFile }),
  build({ ...commonOpts, entryPoints: [coreEntry], outfile: coreOutFile }),
  build({ ...commonOpts, entryPoints: [walletEntry], outfile: walletOutFile }),
]);

for (const file of [loaderOutFile, coreOutFile, walletOutFile]) {
  const buf = fs.readFileSync(file);
  const rawKb = (buf.length / 1024).toFixed(1);
  const gzKb = (zlib.gzipSync(buf).length / 1024).toFixed(1);
  console.log(`Generated ${path.relative(rootDir, file)} (${rawKb} KB raw / ${gzKb} KB gz)`);
}
