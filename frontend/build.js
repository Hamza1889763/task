// Frontend "build": validates the source files and copies them into dist/.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'src');
const dist = path.join(__dirname, 'dist');
const required = ['index.html', 'app.js', 'style.css'];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const f of required) {
  const p = path.join(src, f);
  if (!fs.existsSync(p)) { console.error(`Missing ${f}`); process.exit(1); }
  fs.copyFileSync(p, path.join(dist, f));
  console.log(`  copied ${f} (${fs.statSync(p).size} bytes)`);
}
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
if (!html.includes('app.js') || !html.includes('style.css')) { console.error('index.html must reference app.js and style.css'); process.exit(1); }
console.log('Frontend build OK -> dist/');
