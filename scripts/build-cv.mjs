import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const cvHtml = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Muzaffer Sarıarslan — CV</title>
<link href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;600;700;900&display=swap" rel="stylesheet">
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 297mm;
    background: #ffffff;
    color: #111110;
    font-family: 'Libre Franklin', ui-sans-serif, system-ui, sans-serif;
    font-size: 9.4pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 210mm;
    height: 297mm;
    padding: 13mm 14mm 12mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  a {
    color: #111110;
    text-decoration: underline;
    text-decoration-thickness: 0.75pt;
    text-underline-offset: 1.5pt;
  }
  /* Header */
  .cv-head {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 12px;
    align-items: end;
    padding-bottom: 10px;
    border-bottom: 3px solid #111110;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo-box {
    width: 34px;
    height: 34px;
    background: #111110;
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }
  h1 {
    margin: 0;
    font-size: 21pt;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: -0.03em;
    text-transform: uppercase;
  }
  .subtitle {
    margin-top: 3px;
    font-size: 9.6pt;
    font-weight: 600;
    color: #3f3e3a;
  }
  .head-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
  }
  .site-cta {
    display: inline-block;
    background: #e8f020;
    color: #111110;
    font-weight: 900;
    font-size: 13pt;
    line-height: 1;
    padding: 8px 14px;
    border: 2.5px solid #111110;
    text-transform: uppercase;
    text-decoration: none;
    letter-spacing: -0.01em;
  }
  .badge {
    display: inline-block;
    background: #111110;
    color: #ffffff;
    font-weight: 700;
    font-size: 7.8pt;
    padding: 3px 8px;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }
  .contact-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin-top: 7px;
    font-size: 8.6pt;
    font-weight: 600;
  }
  .contact-grid span {
    white-space: nowrap;
  }

  /* Sections */
  section {
    margin-top: 11px;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 10pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.02em;
    padding-bottom: 3px;
    border-bottom: 2px solid #111110;
  }
  p {
    margin: 0;
  }
  .summary {
    font-size: 9.2pt;
    color: #222220;
  }

  /* Education */
  .edu-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }
  .edu-title {
    font-weight: 700;
    font-size: 9.6pt;
  }
  .edu-meta {
    font-size: 8.8pt;
    color: #3f3e3a;
    font-weight: 600;
  }

  /* Projects */
  .proj {
    padding-bottom: 7px;
    margin-bottom: 7px;
    border-bottom: 1px solid #d4d3cd;
  }
  .proj:last-child {
    border-bottom: 0;
    margin-bottom: 0;
    padding-bottom: 0;
  }
  .proj-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 2px;
  }
  .proj-name {
    font-weight: 900;
    font-size: 9.8pt;
  }
  .proj-stack {
    font-size: 8.2pt;
    font-weight: 700;
    color: #3f3e3a;
  }
  .proj-links {
    font-size: 8.2pt;
    margin-bottom: 3px;
  }
  ul {
    margin: 2px 0 0;
    padding-left: 15px;
  }
  li {
    margin-bottom: 2px;
    font-size: 8.9pt;
    color: #222220;
  }
  li:last-child { margin-bottom: 0; }

  /* Two-column lower grid */
  .two-col {
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 16px;
    margin-top: 11px;
  }
  .two-col section {
    margin-top: 0;
  }
  .skill-list {
    display: grid;
    gap: 4px;
    font-size: 8.8pt;
  }
  .skill-list strong {
    font-weight: 700;
  }
  .compact-list {
    display: grid;
    gap: 5px;
    font-size: 8.8pt;
  }
  .cv-foot {
    margin-top: 8px;
    padding-top: 6px;
    border-top: 1.5px solid #111110;
    display: flex;
    justify-content: space-between;
    font-size: 7.8pt;
    color: #55544e;
  }
</style>
</head>
<body>
  <div class="page">
    <div>
      <header class="cv-head">
        <div>
          <div class="brand-row">
            <div class="logo-box" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 100 100">
                <g fill="#ffffff">
                  <polygon points="4,88 22,12 40,12 22,88"/>
                  <polygon points="44,12 60,12 48,64 32,64"/>
                  <polygon points="62,88 80,12 96,12 78,88"/>
                </g>
              </svg>
            </div>
            <div>
              <h1>Muzaffer Sarıarslan</h1>
              <div class="subtitle">Bilgisayar Mühendisliği 4. Sınıf Öğrencisi · Backend, Mobil &amp; Yapay Zeka Sistemleri</div>
            </div>
          </div>
          <div class="contact-grid">
            <span>Denizli, Türkiye</span>
            <span>+90 551 979 23 84</span>
            <span><a href="mailto:muzaffersariarslan@gmail.com">muzaffersariarslan@gmail.com</a></span>
            <span><a href="https://github.com/mlio-n">github.com/mlio-n</a></span>
            <span><a href="https://www.linkedin.com/in/muzaffer-sariarslan/">linkedin.com/in/muzaffer-sariarslan</a></span>
          </div>
        </div>
        <div class="head-right">
          <a class="site-cta" href="https://muzaffer.me">muzaffer.me</a>
          <div class="badge">2027 Bahar Stajına Açık</div>
        </div>
      </header>

      <section>
        <h2>Özet</h2>
        <p class="summary">
          Kod yazmaya ortaokul yıllarında HTML ve C ile başlayan; bugün Python (FastAPI), Kotlin (Jetpack Compose), C# / .NET 10 ve React / TypeScript ekosistemlerinde temiz mimarili, ölçeklenebilir ve gerçek problemleri çözen ürünler geliştiren Bilgisayar Mühendisliği 4. sınıf öğrencisi. 2027 bahar dönemi için teknik olarak zorlayıcı bir ekibe gerçek katkı sunabileceği yazılım mühendisliği stajı arıyor.
        </p>
      </section>

      <section>
        <h2>Eğitim</h2>
        <div class="edu-row">
          <span class="edu-title">Pamukkale Üniversitesi — Bilgisayar Mühendisliği (Lisans)</span>
          <span class="edu-meta">4. Sınıf · Beklenen Mezuniyet: 2027</span>
        </div>
      </section>

      <section>
        <h2>Öne Çıkan Projeler</h2>

        <div class="proj">
          <div class="proj-head">
            <span class="proj-name">Burner-Key — LLM API Reverse Proxy &amp; Kontrol Geçidi</span>
            <span class="proj-stack">Python · FastAPI · SQLite WAL · HTTPX · SSE</span>
          </div>
          <div class="proj-links"><a href="https://github.com/mlio-n/Burner-Key">github.com/mlio-n/Burner-Key</a></div>
          <ul>
            <li>Üçüncü parti BYOK uygulamalara ana API anahtarlarını vermeden bütçe, süre (TTL) ve istek limitli geçici <code>brk_live_...</code> anahtarları üreten tek süreçli (zero-ops) reverse proxy mimarisi geliştirdi.</li>
            <li>SQLite WAL modu ve <code>BEGIN IMMEDIATE</code> atomik rezervasyonlarıyla eşzamanlı yarış durumlarını önledi; SSE akışı ortasında anlık Kill Switch ve süre kesintisi uyguladı.</li>
            <li>4 kişilik hackathon proje fikri olarak ortaya çıktı; etkinlik sonrasında geliştirme potansiyeli görülerek ürünleştirilmeye devam edildi.</li>
          </ul>
        </div>

        <div class="proj">
          <div class="proj-head">
            <span class="proj-name">BISTAI &amp; Paper Trading Double-Entry Ledger API</span>
            <span class="proj-stack">Kotlin · Jetpack Compose · C# · .NET 10 · PostgreSQL</span>
          </div>
          <div class="proj-links">
            <a href="https://github.com/mlio-n/BISTAI">github.com/mlio-n/BISTAI</a> · <a href="https://github.com/mlio-n/bistai-paper-trading-api">github.com/mlio-n/bistai-paper-trading-api</a>
          </div>
          <ul>
            <li>Kullanıcıların kendi portföylerini girip takip edebildiği ve BYOK (kendi API anahtarını getir) mimarisiyle kendi anahtarları üzerinden yapay zeka analizleri çalıştırabildiği Android Borsa İstanbul terminali geliştirdi.</li>
            <li>Bağımsız .NET 10 ve PostgreSQL mikroservisinde değişmez çift kayıtlı muhasebe defteri (double-entry ledger, <code>numeric(18,4)</code>), ACID eşzamanlılık koruması, idempotent mutasyon uç noktaları ve RFC 7807 hata standardı kurguladı.</li>
          </ul>
        </div>

        <div class="proj">
          <div class="proj-head">
            <span class="proj-name">Smart Fleet Dashboard — Kurye Rota Optimizasyon Paneli</span>
            <span class="proj-stack">Python · FastAPI · React · TypeScript · OSRM · Shapely</span>
          </div>
          <div class="proj-links"><a href="https://github.com/mlio-n/smart-fleet-dashboard">github.com/mlio-n/smart-fleet-dashboard</a></div>
          <ul>
            <li>Denizli deposu senaryosu için yük bağımlı genetik algoritma (OX1 çaprazlama, 2-Opt / swap mutasyonu) ve gerçek OSRM yol ağı mesafeleriyle tek araçlı CVRP teslimat rota çözücüsü geliştirdi.</li>
            <li>OpenStreetMap Nominatim adres çözümleme ve Shapely coğrafi anomali doğrulaması ile operatörlerin hatalı konumları düzeltip sürücüye aktarmasını sağlayan yönetim arayüzü kurdu.</li>
          </ul>
        </div>

        <div class="proj">
          <div class="proj-head">
            <span class="proj-name">TurtleFace-ID — Bireysel Deniz Kaplumbağası Tanıma Sistemi</span>
            <span class="proj-stack">Python · PyTorch · Siamese Network · FAISS</span>
          </div>
          <div class="proj-links"><a href="https://github.com/mlio-n/TurtleFace-ID">github.com/mlio-n/TurtleFace-ID</a></div>
          <ul>
            <li>Göz çevresi pul desenlerinden bireysel tanıma yapan Siamese Network (Contrastive Loss) ve FAISS vektör veritabanı tabanlı, SOLID prensiplerine uygun modüler görüntü işleme hattı tasarladı.</li>
          </ul>
        </div>
      </section>

      <div class="two-col">
        <section>
          <h2>Teknik Yetkinlikler</h2>
          <div class="skill-list">
            <div><strong>Diller:</strong> Python, Kotlin, C#, TypeScript, JavaScript, SQL, C, HTML/CSS</div>
            <div><strong>Backend &amp; Veri:</strong> FastAPI, .NET 10, EF Core, PostgreSQL, SQLite (WAL), REST API, SSE, Çift Kayıtlı Muhasebe</div>
            <div><strong>Mobil &amp; Frontend:</strong> Android, Jetpack Compose, React</div>
            <div><strong>Yapay Zeka &amp; Algoritma:</strong> BYOK LLM Entegrasyonu, Siamese Network, FAISS, Genetik Algoritmalar, OSRM, Shapely GIS</div>
            <div><strong>Araçlar:</strong> Git, GitHub, GitHub Actions (CI)</div>
          </div>
        </section>

        <section>
          <h2>Topluluk, Dil &amp; İlgi Alanları</h2>
          <div class="compact-list">
            <div><strong>Topluluk &amp; Etkinlikler:</strong> Hackathonlar ve <strong>GDG on Campus Pamukkale University</strong> etkinliklerinde aktif katılım, ekip içi prototipleme ve teknik paylaşımlar.</div>
            <div><strong>Yabancı Dil:</strong> İngilizce — B2 (Üst-Orta)</div>
            <div><strong>İlgi Alanları:</strong> Düzenli ağırlık antrenmanı, felsefe ve klasik edebiyat okumaları, DJ miksajı.</div>
          </div>
        </section>
      </div>
    </div>

    <footer class="cv-foot">
      <span>Muzaffer Sarıarslan — Yazılım Mühendisliği Özgeçmişi</span>
      <span>muzaffer.me · github.com/mlio-n</span>
    </footer>
  </div>
</body>
</html>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profDir = path.join(root, '.hallmark', 'cv_pdf_prof_' + Date.now());
fs.mkdirSync(profDir, { recursive: true });

const srv = http.createServer((q, s) => {
  s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  s.end(cvHtml);
});

srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port;
  const pageUrl = `http://127.0.0.1:${port}/`;
  const cdpPort = 9345;
  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profDir}`,
    '--no-first-run',
    '--disable-gpu',
    '--hide-scrollbars',
    pageUrl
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
    if (!target) throw new Error('CDP target not ready');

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
    await send('Page.navigate', { url: pageUrl });
    await sleep(2200);

    // Capture preview PNG of the A4 sheet (794x1123 at 96dpi)
    await send('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 2, mobile: false });
    await sleep(300);
    const pngShot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: 794, height: 1123, scale: 1 }
    });
    fs.writeFileSync('C:\\Users\\Muzaffer\\.gemini\\antigravity\\brain\\08546226-a034-4583-b14e-7f77ebda60d1\\cv_preview_a4.png', Buffer.from(pngShot.data, 'base64'));

    // Print crisp vector PDF (exact 1 A4 page)
    const pdfRes = await send('Page.printToPDF', {
      printBackground: true,
      preferCSSPageSize: true,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      pageRanges: '1'
    });
    const outPdf = path.join(distDir, 'Muzaffer-Sariarslan-CV.pdf');
    fs.writeFileSync(outPdf, Buffer.from(pdfRes.data, 'base64'));
    console.log('Generated:', outPdf, fs.statSync(outPdf).size, 'bytes');

    ws.close();
  } finally {
    chrome.kill();
    srv.close();
    await sleep(300);
    try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {}
  }
});
