/* Bundles the game into one standalone HTML file:  node tools/build-single.js */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => `<style>\n${read(f)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`)
  .replace(/href="assets\/icon\.svg"/, () => `href="data:image/svg+xml,${encodeURIComponent(read('assets/icon.svg'))}"`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/car-rush.html'), html);
console.log('Wrote dist/car-rush.html');
