import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();
const outFile = path.join(root, 'og-image.png');
const profDir = path.join(root, '.hallmark', 'og_build_prof_' + Date.now());
fs.mkdirSync(profDir, { recursive: true });

const ogHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@700;900&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: 1200px;
    height: 630px;
    background: #111110;
    color: #f7f6f2;
    font-family: 'Libre Franklin', ui-sans-serif, system-ui, sans-serif;
    padding: 24px;
  }
  .frame {
    width: 100%;
    height: 100%;
    border: 10px solid #f7f6f2;
    display: grid;
    grid-template-rows: 106px 1fr 114px;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20px;
    border-bottom: 8px solid #f7f6f2;
    font-size: 46px;
    font-weight: 900;
    letter-spacing: -0.03em;
    color: #f7f6f2;
  }
  .mid {
    display: grid;
    place-items: center;
  }
  .name-stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }
  .first,
  .last {
    font-size: 86px;
    font-weight: 900;
    letter-spacing: -0.035em;
    line-height: 0.96;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .first {
    color: #f7f6f2;
  }
  .last {
    background: #e8f020;
    color: #111110;
    padding: 6px 22px 10px;
  }
  .bot {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f7f6f2;
    color: #111110;
    font-size: 44px;
    font-weight: 900;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="top">
      <svg width="56" height="56" viewBox="0 0 100 100" aria-hidden="true">
        <g fill="#f7f6f2">
          <polygon points="4,88 22,12 40,12 22,88"/>
          <polygon points="44,12 60,12 48,64 32,64"/>
          <polygon points="62,88 80,12 96,12 78,88"/>
        </g>
      </svg>
      <span>muzaffer.me</span>
    </div>
    <div class="mid">
      <div class="name-stack">
        <span class="first">MUZAFFER</span>
        <mark class="last">SARIARSLAN</mark>
      </div>
    </div>
    <div class="bot">BACKEND / MOBILE / AI</div>
  </div>
</body>
</html>`;

const srv = http.createServer((q, s) => {
  s.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
  s.end(ogHtml);
});

srv.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const c = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new',
    '--user-data-dir=' + profDir,
    '--no-first-run',
    '--disable-gpu',
    '--hide-scrollbars',
    '--virtual-time-budget=3500',
    '--window-size=1200,630',
    '--screenshot=' + outFile,
    url
  ], { stdio: 'ignore' });
  c.on('exit', () => {
    srv.close();
    try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {}
    console.log('Generated og-image.png:', fs.statSync(outFile).size, 'bytes');
  });
});
