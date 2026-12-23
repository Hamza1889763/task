// Screenshot helper used to produce the report images.
//   node capture.js term <name> "<title>" "<command>" [...more commands]
//       runs each command for real, renders its output in a terminal-style page, saves screenshots/<name>.png
//   node capture.js url <name> <url> [width] [height]
//       screenshots a live web page
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = path.join(__dirname, '..', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

function chromeShot(target, png, w, h) {
  execSync(`"${CHROME}" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=${w},${h} --screenshot="${png}" "${target}"`, { stdio: 'ignore' });
  console.log('saved', png);
}

const [mode, name, ...rest] = process.argv.slice(2);
if (mode === 'term') {
  const [title, ...cmds] = rest;
  let body = '';
  for (const c of cmds) {
    let out;
    try { out = execSync(c, { encoding: 'utf8', shell: 'powershell.exe', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 24 }); }
    catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
    body += `<span class="p">PS C:\\TaskBoard&gt;</span> <span class="c">${esc(c)}</span>\n${esc(stripAnsi(out)).replace(/\s+$/, '')}\n\n`;
  }
  const lines = body.split('\n').length;
  const longest = Math.max(...body.split('\n').map((l) => l.length));
  const w = Math.min(1900, Math.max(1000, longest * 8 + 60));
  const h = Math.max(300, lines * 18 + 90);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#0c0c0c;font-family:Consolas,'Cascadia Mono',monospace}
    .bar{background:#1f1f1f;color:#ddd;font:13px 'Segoe UI';padding:8px 14px;border-bottom:1px solid #333}
    .bar b{color:#fff} .dots{float:right;color:#888;letter-spacing:6px}
    pre{margin:0;padding:12px 16px;color:#cccccc;font-size:13.5px;line-height:18px;white-space:pre}
    .p{color:#16c60c}.c{color:#f9f1a5}
  </style></head><body><div class="bar">Windows PowerShell — <b>${esc(title)}</b> <span class="dots">— ☐ ✕</span>
  </div><pre>${body}</pre></body></html>`;
  const file = path.join(OUT, `${name}.html`);
  fs.writeFileSync(file, html);
  chromeShot(file, path.join(OUT, `${name}.png`), w, h);
  fs.unlinkSync(file);
} else if (mode === 'url') {
  const [url, w = 1366, h = 800] = rest;
  chromeShot(url, path.join(OUT, `${name}.png`), w, h);
}
