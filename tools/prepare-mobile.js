/* Copies the existing browser game into Capacitor's web asset directory. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const item of ['index.html', 'css', 'js', 'assets']) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
console.log('Prepared CAR RUSH mobile web assets in www/');
