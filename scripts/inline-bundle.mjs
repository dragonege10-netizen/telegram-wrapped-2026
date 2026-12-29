import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const indexPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found; run vite build first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

// Remove external font/preconnect tags so offline standalone HTML never blocks on network/DNS
html = html.replace(/<link[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/gi, '');

// Tighten CSP for standalone offline HTML so zero outbound connections are possible even in DevTools
const OFFLINE_CSP =
  "default-src 'self' data: blob: 'unsafe-inline'; connect-src 'none'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; script-src 'self' 'unsafe-inline' blob:; worker-src 'self' blob: data:;";
html = html.replace(
  /<meta\s+http-equiv="Content-Security-Policy"[^>]*>/i,
  `<meta http-equiv="Content-Security-Policy" content="${OFFLINE_CSP}" />`
);

// Inline stylesheet(s) referenced from dist/index.html
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi,
  (full, href) => {
    const cleanRel = href.replace(/^\.\//, '').replace(/^\//, '');
    const assetPath = path.join(distDir, cleanRel);
    if (!fs.existsSync(assetPath)) return full;
    const css = fs.readFileSync(assetPath, 'utf8').replace(/<\/style/gi, '<\\/style');
    return `<style>\n${css}\n</style>`;
  }
);

// Extract module scripts from <head> or <body> and place them BEFORE </body>
// so <div id="root"></div> exists (HTML spec ignores `defer` on inline <script>).
const inlinedScripts = [];
html = html.replace(
  /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>\s*/gi,
  (full, src) => {
    const cleanRel = src.replace(/^\.\//, '').replace(/^\//, '');
    const assetPath = path.join(distDir, cleanRel);
    if (!fs.existsSync(assetPath)) return full;
    const js = fs.readFileSync(assetPath, 'utf8').replace(/<\/script/gi, '<\\/script');
    inlinedScripts.push(`<script>\n${js}\n</script>`);
    return '';
  }
);

html = html.replace(
  '</body>',
  () => `  <!-- WRAPPED_SHARE_SLOT -->\n  ${inlinedScripts.join('\n  ')}\n  </body>`
);

fs.writeFileSync(path.join(distDir, 'standalone.html'), html, 'utf8');
fs.writeFileSync(path.join(distDir, 'share-template.html'), html, 'utf8');

const sizeKb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);
console.log(`Built standalone interactive HTML template (${sizeKb} KB).`);
