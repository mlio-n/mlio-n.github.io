import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const innerPolys = `
    <polygon points="4,88 22,12 40,12 22,88"/>
    <polygon points="44,12 60,12 48,64 32,64"/>
    <polygon points="62,88 80,12 96,12 78,88"/>`;

const makeSvg = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Muzaffer Sarıarslan M Monogram">
  <g fill="${fill}">${innerPolys}
  </g>
</svg>
`;

fs.writeFileSync(path.join(distDir, 'ms-logo-dark.svg'), makeSvg('#000000'));
fs.writeFileSync(path.join(distDir, 'ms-logo-light.svg'), makeSvg('#FFFFFF'));
fs.writeFileSync(path.join(distDir, 'ms-logo-currentcolor.svg'), makeSvg('currentColor'));
fs.writeFileSync(path.join(distDir, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Muzaffer Sarıarslan M Monogram">
  <rect width="100" height="100" fill="#FFFFFF"/>
  <g fill="#000000" transform="translate(12 12) scale(0.76)">${innerPolys}
  </g>
</svg>
`);

// Pack multiple PNG buffers into a standard multi-layer ICO container
function packIco(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);     // reserved
  header.writeUInt16LE(1, 2);     // type = 1 (ICO)
  header.writeUInt16LE(count, 4); // image count

  const entries = [];
  for (const { size, buf } of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);              // palette
    entry.writeUInt8(0, 3);              // reserved
    entry.writeUInt16LE(1, 4);           // color planes
    entry.writeUInt16LE(32, 6);          // bits per pixel
    entry.writeUInt32LE(buf.length, 8);  // size in bytes
    entry.writeUInt32LE(offset, 12);     // offset
    offset += buf.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.buf)]);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profDir = path.join(root, '.hallmark', 'logo_build_prof_' + Date.now());
fs.mkdirSync(profDir, { recursive: true });

const cdpPort = 9341;
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${cdpPort}`,
  `--user-data-dir=${profDir}`,
  '--no-first-run',
  '--disable-gpu',
  '--hide-scrollbars',
  'about:blank'
], { stdio: 'ignore' });

try {
  let target = null;
  for (let i = 0; i < 30; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (target) break;
    } catch {}
  }
  if (!target) throw new Error('Chrome CDP unavailable');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let idSeq = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = idSeq++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');

  async function renderPng(size, fg, bg, padPct = 0) {
    await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    const bgCss = bg ? `background:${bg};` : 'background:transparent;';
    const pad = Math.round(size * padPct);
    const svgSize = size - pad * 2;
    const html = `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;${bgCss}overflow:hidden;"><svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 100 100"><g fill="${fg}">${innerPolys}</g></svg></body></html>`;
    await send('Page.navigate', { url: 'data:text/html;charset=utf-8,' + encodeURIComponent(html) });
    await sleep(180);
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      omitBackground: !bg,
      clip: { x: 0, y: 0, width: size, height: size, scale: 1 }
    });
    return Buffer.from(shot.data, 'base64');
  }

  // 1024px exports: transparent, white-bg, black-bg
  fs.writeFileSync(path.join(distDir, 'ms-logo-1024.png'), await renderPng(1024, '#000000', null, 0.08));
  fs.writeFileSync(path.join(distDir, 'ms-logo-1024-light-bg.png'), await renderPng(1024, '#000000', '#FFFFFF', 0.12));
  fs.writeFileSync(path.join(distDir, 'ms-logo-1024-dark-bg.png'), await renderPng(1024, '#FFFFFF', '#000000', 0.12));

  // Apple touch icon (180x180, crisp black mark on solid white square)
  fs.writeFileSync(path.join(distDir, 'apple-touch-icon.png'), await renderPng(180, '#000000', '#FFFFFF', 0.14));

  // Multi-layer favicon.ico (16x16, 32x32, 48x48 — crisp black mark inside solid white square)
  const icoFrames = [];
  for (const sz of [16, 32, 48]) {
    icoFrames.push({ size: sz, buf: await renderPng(sz, '#000000', '#FFFFFF', 0.12) });
  }
  const icoBuf = packIco(icoFrames);
  fs.writeFileSync(path.join(distDir, 'favicon.ico'), icoBuf);
  fs.writeFileSync(path.join(root, 'favicon.ico'), icoBuf);

  ws.close();
  console.log('Generated dist/ logo package successfully.');
} finally {
  chrome.kill();
  await sleep(250);
  try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {}
}
