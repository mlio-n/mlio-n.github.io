import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();
const outFile = path.join(root, 'og-image.png');
const profDir = path.join(root, '.hallmark', 'og_build_prof_' + Date.now());
fs.mkdirSync(profDir, { recursive: true });

const ogHtml = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;700;900&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: 1200px;
    height: 630px;
    background: #f7f6f2;
    color: #111110;
    font-family: 'Libre Franklin', ui-sans-serif, system-ui, sans-serif;
    display: grid;
    padding: 28px;
  }
  .frame {
    display: grid;
    grid-template-rows: 108px 1fr 104px;
    border: 6px solid #111110;
    background: #f7f6f2;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 44px;
    background: #111110;
    color: #f7f6f2;
    border-bottom: 6px solid #111110;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .brand-name {
    font-size: 34px;
    font-weight: 900;
    letter-spacing: -0.02em;
    text-transform: uppercase;
  }
  .status {
    background: #e8f020;
    color: #111110;
    font-size: 20px;
    font-weight: 900;
    padding: 10px 18px;
    text-transform: uppercase;
  }
  .mid {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 44px;
  }
  h1 {
    margin: 0;
    font-size: 76px;
    font-weight: 900;
    line-height: 1.04;
    letter-spacing: -0.03em;
    text-transform: uppercase;
  }
  .sub {
    margin: 22px 0 0;
    font-size: 26px;
    font-weight: 700;
    color: #3f3e3a;
  }
  .sub mark {
    background: #e8f020;
    color: #111110;
    padding: 2px 8px;
  }
  .bottom {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: stretch;
    border-top: 6px solid #111110;
  }
  .stack {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 0 44px;
    font-size: 22px;
    font-weight: 700;
  }
  .chip {
    border: 3px solid #111110;
    padding: 6px 14px;
    background: #f7f6f2;
  }
  .domain {
    display: flex;
    align-items: center;
    padding: 0 44px;
    background: #111110;
    color: #e8f020;
    font-size: 32px;
    font-weight: 900;
    letter-spacing: -0.02em;
    text-transform: uppercase;
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="top">
      <div class="brand">
        <svg width="48" height="48" viewBox="0 0 100 100">
          <g fill="#f7f6f2">
            <polygon points="4,88 22,12 40,12 22,88"/>
            <polygon points="44,12 60,12 48,64 32,64"/>
            <polygon points="62,88 80,12 96,12 78,88"/>
          </g>
        </svg>
        <span class="brand-name">Muzaffer Sarıarslan</span>
      </div>
      <span class="status">2027 Bahar Stajı</span>
    </div>
    <div class="mid">
      <h1>Proxy Sistemleri,<br>Mobil ve Yapay Zeka</h1>
      <p class="sub">Temiz mimari ve <mark>ölçeklenebilir sistemler</mark> geliştiren Bilgisayar Mühendisliği öğrencisi.</p>
    </div>
    <div class="bottom">
      <div class="stack">
        <span class="chip">Python / FastAPI</span>
        <span class="chip">C# / .NET 10</span>
        <span class="chip">Kotlin</span>
        <span class="chip">React</span>
      </div>
      <div class="domain">muzaffer.me</div>
    </div>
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
