// Soak test: loads the game in headless Chromium and plays whole runs by stepping the real rules
// (no rendering) under a simple bot: run forward, dash when chased, jump knives/rollers/lunges,
// hug the far wall when an oven warms up. Prints, per seed, how the run ended, how far it got and
// how often each event fired, so balance and crashes show up without watching every frame.
// Usage: node tools/soak-test.cjs [runs]
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const root = path.resolve(__dirname, '..');
const gameDir = path.join(root, 'game');
const runs = Number(process.argv[2] || 8);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.normalize(path.join(gameDir, decodeURIComponent(url.pathname)));
  if (!file.startsWith(gameDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const browser = await playwright.chromium.launch({
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--disable-vulkan-surface'],
    env: { ...process.env, VK_ICD_FILENAMES: process.env.VK_ICD_FILENAMES || '/usr/share/vulkan/icd.d/lvp_icd.json' },
  });
  for (let r = 0; r < runs; r += 1) {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?seed=${100 + r}&shot=none-for-soak`);
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
    const result = await page.evaluate((skill) => {
      const { game } = window.notOnTheMenu;
      game.reset();
      const counts = {};
      const stageTimes = [0, 0, 0, 0];
      let jumpCooldown = 0;
      for (let i = 0; i < 60 * 300 && !game.run.result; i += 1) {
        const { tom, farmer } = game;
        const dist = Math.hypot(farmer.x - tom.x, farmer.z - tom.z);
        const chased = farmer.state === 'CHASING' || farmer.state === 'CORNERING';
        let moveX = 0;
        let jump = false;
        // Ovens: when one ahead is warming up, steer to the side away from it.
        for (const oven of game.ovens.ovens) {
          const ahead = oven.def.z - tom.z;
          if (ahead > -2 && ahead < 7 && oven.phase !== 'idle') moveX = oven.def.side > 0 ? 1 : -1;
        }
        // Knives and rollers close by: hop.
        for (const s of game.knives.sliders) if (s.active && Math.abs(s.z - tom.z) < 1.6 && Math.abs(s.x - tom.x) < 3.5) jump = true;
        if (farmer.state === 'CORNERING' && farmer.lungePhase === 'windup' && farmer.stateTime > 0.3) jump = true;
        if (Math.random() < skill * 0.02) jump = true;
        if (jumpCooldown > 0) { jumpCooldown -= 1; jump = false; }
        if (jump) jumpCooldown = 20;
        // Steer: look 1.5 m ahead; if something solid is there, sidestep toward the freer side
        // (or hop it if it is low); otherwise drift toward the middle, where the doorways are.
        const { level } = window.notOnTheMenu;
        const solidAt = (x, z) => {
          for (const box of level.grid.near(z - 0.7, z + 0.7)) {
            if (box.h <= tom.y + 0.05) continue;
            if (x > box.minX - 0.6 && x < box.maxX + 0.6 && z > box.minZ - 0.6 && z < box.maxZ + 0.6) return box;
          }
          return null;
        };
        const blocker = solidAt(tom.x, tom.z + 1.5);
        if (blocker && blocker.h < 1.0 && !jump && jumpCooldown === 0 && tom.onGround) jump = true;
        if (moveX === 0 && blocker && blocker.h >= 1.0) moveX = !solidAt(tom.x + 2.5, tom.z + 1.5) && tom.x < 8 ? 1 : -1;
        if (moveX === 0 && Math.abs(tom.x) > 2) moveX = tom.x > 0 ? -1 : 1;
        // moveX above is in world +x; the game's moveX is screen-right, which is world -x.
        const controls = { moveX: -moveX, moveY: 1, dash: chased && dist < 10, flapHeld: jump || !tom.onGround, jump, hide: false };
        game.step(1 / 60, controls);
        stageTimes[game.run.stageIndex] += 1 / 60;
        for (const e of game.run.events) counts[e.type === 'popup' ? `popup:${e.text}` : e.type] = (counts[`${e.type === 'popup' ? `popup:${e.text}` : e.type}`] ?? 0) + 1;
        game.run.events.length = 0;
      }
      return {
        result: game.run.result ?? 'timeout',
        cause: game.run.endCause,
        z: Math.round(game.tom.z),
        stage: game.run.stageIndex,
        score: Math.round(game.scoring.state.score),
        seconds: Math.round(game.run.elapsed),
        stageTimes: stageTimes.map((t) => Math.round(t)),
        counts,
      };
    }, 0.5);
    console.log(JSON.stringify(result));
    if (errors.length) console.log('ERRORS', errors.slice(0, 5));
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((err) => { console.error(err); server.close(); process.exit(1); });
