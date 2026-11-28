// Renders the screenshots listed in shots.json with headless Chromium (Playwright) and saves them
// as JPEGs in screenshots/ (or the directory given as the first argument). It serves game/ itself
// on 127.0.0.1, opens each ?shot= query at 1280x720, waits for window.__shotReady and prints any
// page errors. Usage: node tools/take-screenshots.cjs [outDir] [onlyName]
// PLAYWRIGHT_PATH may point at the playwright package if it is not resolvable from here.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.resolve(__dirname, '..');
const gameDir = path.join(root, 'game');
const outDir = path.resolve(process.argv[2] || path.join(root, 'screenshots'));
const only = process.argv[3] || null;
const shots = JSON.parse(fs.readFileSync(path.join(root, 'shots.json'), 'utf8'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let file = path.normalize(path.join(gameDir, decodeURIComponent(url.pathname)));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (!file.startsWith(gameDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  fs.mkdirSync(outDir, { recursive: true });
  // WebGL through ANGLE's Vulkan backend on Mesa's lavapipe (software Vulkan). On this build
  // machine (ARM64 under proot) SwiftShader's GPU process crashed whenever a frame with more than a
  // couple of draws was read back; lavapipe renders the same frames reliably. VK_ICD_FILENAMES may
  // point elsewhere; set SHOTS_SWIFTSHADER=1 to use Chrome's own SwiftShader instead.
  const swift = process.env.SHOTS_SWIFTSHADER === '1';
  const args = swift
    ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--disable-vulkan-surface'];
  const env = { ...process.env, VK_ICD_FILENAMES: process.env.VK_ICD_FILENAMES || '/usr/share/vulkan/icd.d/lvp_icd.json' };
  for (const shot of shots) {
    if (only && !shot.name.includes(only)) continue;
    // A fresh browser per shot: software WebGL is happier without a previous page's context.
    const browser = await playwright.chromium.launch({ args, env });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    let logged = 0;
    const log = (text) => { if (logged++ < 6) console.log(`[${shot.name}] ${text.slice(0, 400)}`); };
    page.on('pageerror', (err) => log(`page error: ${err.message}`));
    page.on('console', (msg) => { if (msg.type() === 'error' || msg.type() === 'warning') log(`${msg.type()}: ${msg.text()}`); });
    page.on('requestfailed', (req) => console.log(`[${shot.name}] request failed: ${req.url()}`));
    const started = Date.now();
    try {
      await page.goto(`http://127.0.0.1:${port}/index.html${shot.query}`);
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
      const file = path.join(outDir, shot.name);
      await page.screenshot({ path: file, type: 'jpeg', quality: shot.quality || 88 });
      const info = await page.evaluate(() => JSON.stringify(window.__renderInfo || {}));
      console.log(`${shot.name}: ${fs.statSync(file).size} bytes, ${Date.now() - started} ms ${info}`);
    } catch (err) {
      console.log(`${shot.name}: FAILED ${String(err.message).split('\n')[0]}`);
      process.exitCode = 1;
    }
    await browser.close();
  }
  server.close();
})().catch((err) => {
  console.error(err);
  server.close();
  process.exit(1);
});
