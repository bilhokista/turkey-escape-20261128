// Plays the real game in headless Chromium with simulated key presses and prints what happened:
// a run starts from the title, Tom moves, dashes and jumps, the farmer reacts, the game pauses,
// a run ends CAUGHT and another ends ESCAPED. Screenshots go to the directory given (default .dev-shots).
// Usage: node tools/play-test.cjs [outDir]
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const root = path.resolve(__dirname, '..');
const gameDir = path.join(root, 'game');
const outDir = path.resolve(process.argv[2] || path.join(root, '.dev-shots'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.normalize(path.join(gameDir, decodeURIComponent(url.pathname)));
  if (!file.startsWith(gameDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const snap = (page) => page.evaluate(() => {
  const h = window.notOnTheMenu;
  const g = h.game;
  return {
    mode: h.mode, z: +g.tom.z.toFixed(1), x: +g.tom.x.toFixed(1), y: +g.tom.y.toFixed(2), stamina: Math.round(g.tom.stamina),
    hidden: g.tom.hidden, farmer: g.farmer.state, fz: +g.farmer.z.toFixed(1), lives: g.run.lives, stage: g.run.stageIndex,
    score: Math.round(g.scoring.state.score), result: g.run.result, t: +g.run.elapsed.toFixed(1),
  };
});

(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const browser = await playwright.chromium.launch({
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--disable-vulkan-surface'],
    env: { ...process.env, VK_ICD_FILENAMES: process.env.VK_ICD_FILENAMES || '/usr/share/vulkan/icd.d/lvp_icd.json' },
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html?seed=3`);
  await page.waitForFunction(() => window.notOnTheMenu && window.notOnTheMenu.mode === 'title');
  await page.waitForTimeout(1500);
  console.log('title', await snap(page));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.notOnTheMenu.mode === 'play', null, { timeout: 30000 });
  console.log('after Enter', await snap(page));
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2500);
  console.log('walking', await snap(page));
  await page.keyboard.down('ShiftLeft');
  await page.waitForTimeout(1500);
  console.log('dashing', await snap(page));
  await page.keyboard.up('ShiftLeft');
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  console.log('jumped', await snap(page));
  await page.waitForTimeout(3000);
  console.log('later', await snap(page));
  await page.screenshot({ path: path.join(outDir, 'play-live.jpg'), type: 'jpeg', quality: 80 });
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(300);
  console.log('paused', await snap(page));
  await page.screenshot({ path: path.join(outDir, 'play-paused.jpg'), type: 'jpeg', quality: 80 });
  await page.keyboard.press('KeyP');
  // Stand still in the open near the farmer until he catches Tom three times.
  await page.evaluate(() => {
    const g = window.notOnTheMenu.game;
    g.tom.x = g.farmer.x + 1.5;
    g.tom.z = g.farmer.z + 1.5;
  });
  for (let i = 0; i < 40; i += 1) {
    await page.waitForTimeout(500);
    const s = await snap(page);
    if (i % 4 === 0) console.log('waiting to be caught', s);
    if (s.mode === 'end') break;
    await page.evaluate(() => {
      const g = window.notOnTheMenu.game;
      if (g.tom.invuln <= 0 && !g.run.result) { g.tom.x = g.farmer.x + 0.6; g.tom.z = g.farmer.z + 0.6; }
    });
  }
  console.log('end?', await snap(page));
  await page.screenshot({ path: path.join(outDir, 'play-caught.jpg'), type: 'jpeg', quality: 80 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.notOnTheMenu.mode === 'play', null, { timeout: 30000 });
  console.log('restarted', await snap(page));
  // Jump ahead to the woods and run for the freedom line.
  await page.evaluate(() => {
    const g = window.notOnTheMenu.game;
    g.tom.x = 0; g.tom.z = 570; g.tom.maxZ = 570; g.farmer.z = 540;
  });
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 60; i += 1) {
    await page.waitForTimeout(500);
    const s = await snap(page);
    if (i % 6 === 0) console.log('running for the woods', s);
    if (s.mode === 'end') break;
  }
  await page.keyboard.up('KeyW');
  console.log('escape?', await snap(page));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, 'play-escaped.jpg'), type: 'jpeg', quality: 80 });
  console.log('errors', errors.slice(0, 10));
  await browser.close();
  server.close();
})().catch((err) => { console.error(err); server.close(); process.exit(1); });
