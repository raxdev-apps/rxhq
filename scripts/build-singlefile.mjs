import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distIndexPath = path.join(distDir, 'index.html');
const outDir = path.join(rootDir, 'public', 'exports');
const outFilePath = path.join(outDir, 'bothq-index.html');

if (!fs.existsSync(distIndexPath)) {
  console.error('Missing dist/index.html. Run `npm run build` first.');
  process.exit(1);
}

let html = fs.readFileSync(distIndexPath, 'utf8');

// Inline local stylesheet links (<link rel="stylesheet" ... href="/assets/...">)
html = html.replace(
  /<link\s+[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi,
  (match, href) => {
    if (/^https?:\/\//i.test(href)) return match;
    const assetPath = path.join(distDir, href.replace(/^\//, ''));
    if (!fs.existsSync(assetPath)) return match;
    const css = fs.readFileSync(assetPath, 'utf8');
    return `<style>\n${css}\n</style>`;
  }
);

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const inlineDistImages = (content) =>
  content.replace(/["'`](\/?assets\/[^"'`\s]+\.(?:jpg|jpeg|png|webp|svg))["'`]/gi, (match, assetUrl) => {
    const cleanRel = assetUrl.replace(/^\//, '');
    const fullPath = path.join(distDir, cleanRel);
    if (!fs.existsSync(fullPath)) return match;
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext];
    if (!mime) return match;
    const quote = match[0];
    const b64 = fs.readFileSync(fullPath).toString('base64');
    return `${quote}data:${mime};base64,${b64}${quote}`;
  });

// Inline local module scripts (<script type="module" ... src="/assets/..."></script>)
html = html.replace(
  /<script\s+[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/gi,
  (match, src) => {
    if (/^https?:\/\//i.test(src)) return match;
    const assetPath = path.join(distDir, src.replace(/^\//, ''));
    if (!fs.existsSync(assetPath)) return match;
    // Inline emitted image asset references and neutralize literal </script> inside bundled JS strings
    const js = inlineDistImages(fs.readFileSync(assetPath, 'utf8')).replace(/<\/script/gi, '<\\/script');
    return `<script type="module">\n${js}\n</script>`;
  }
);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFilePath, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Generated standalone GitHub Pages bundle: public/exports/bothq-index.html (${kb} KB)`);
