// Adds what phones need to install SomaWay from the browser (Add to Home Screen) to the web export in dist/:
// manifest.json with the name and colours from app.json, and the app icon as icon.png.
// Run it after `npx expo export --platform web`. `npm run web:export` does both.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const { expo } = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const web = expo.web || {};

/** Width and height of a PNG, from its header */
function pngSize(file) {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.toString('ascii', 1, 4) !== 'PNG' || b.toString('ascii', 12, 16) !== 'IHDR') throw new Error(`${file} isn't a PNG`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function main() {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('dist/index.html is missing. Run `npx expo export --platform web` first, or use `npm run web:export`.');
    process.exit(1);
  }
  const icon = path.join(root, expo.icon || './assets/icon.png');
  const { w, h } = pngSize(icon);
  fs.copyFileSync(icon, path.join(dist, 'icon.png'));

  const name = web.name || expo.name;
  const manifest = {
    name,
    short_name: web.shortName || name,
    description: web.description || '',
    lang: web.lang || 'en',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: web.themeColor || '#FFFFFF',
    background_color: web.backgroundColor || '#FFFFFF',
    icons: [{ src: '/icon.png', sizes: `${w}x${h}`, type: 'image/png', purpose: 'any' }],
  };
  fs.writeFileSync(path.join(dist, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Added manifest.json and icon.png (${w}x${h}) to dist/`);
}

main();
