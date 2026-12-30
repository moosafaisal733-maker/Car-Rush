/* End-to-end checks in a real browser. Needs Playwright: npm i -D playwright && npx playwright install chromium */
const path = require('path'), fs = require('fs');
const { chromium, devices } = require('playwright');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const shots = process.env.SHOTS;
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };

/* Plays the game headlessly with a bot that reacts `delay` seconds after a row is cleared. */
function bot({ mode, stage, seconds, delay }) {
  const G = CR.Game, S = CR.Store.data;
  S.mode = mode; if (!S.stages.includes(stage)) S.stages.push(stage); S.stage = stage;
  CR.UI.startRun();
  const dt = 1 / 60; let target = null, wait = 0, t = 0;
  while (t < seconds && G.state !== 'crashing' && G.state !== 'over') {
    const next = G.rows.find(r => !r.passed);
    if (next !== target) { target = next; wait = delay; }
    wait -= dt;
    if (target && wait <= 0 && G.lane !== target.safe) G.steer(Math.sign(target.safe - G.lane));
    G.update(dt); t += dt;
  }
  const r = G.run;
  return { alive: G.state === 'playing', t: Math.round(t), passed: r.passed, score: r.score, coins: r.coins, kmh: Math.round(G.speed * 0.3) };
}

(async () => {
  const exe = ['/usr/bin/google-chrome', process.env.CHROME_PATH].find(p => p && fs.existsSync(p));
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const errors = [];
  const open = async opts => {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    await page.goto(url);
    return page;
  };
  const page = await open({ viewport: { width: 1280, height: 800 } });
  const click = id => page.click(`#ui [data-id="${id}"], #modal-root [data-id="${id}"]`);
  const ev = (f, a) => page.evaluate(f, a);
  const snap = async (p, n) => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };

  console.log('Navigation');
  await snap(page, 'menu');
  for (const id of ['play', 'garage', 'shop', 'stages', 'upgrades', 'leaderboard', 'settings', 'achievements']) {
    await click(id); check(await ev(() => CR.UI.screen) === id, 'open ' + id);
    await page.waitForTimeout(350); await snap(page, id);
    await click('back'); check(await ev(() => CR.UI.screen) === 'menu', 'back from ' + id);
  }

  console.log('Economy');
  await click('garage'); await click('car-muscle'); await click('buycar');
  check(await ev(() => !CR.Store.data.cars.includes('muscle') && CR.Store.data.coins === 0), 'cannot buy with no coins');
  await ev(() => CR.Store.addCoins(5000)); await click('back'); await click('garage'); await click('car-muscle'); await click('buycar'); await click('confirm');
  check(await ev(() => CR.Store.data.coins === 4600 && CR.Store.data.cars.includes('muscle')), 'car purchase deducts 400');
  await click('equip'); check(await ev(() => CR.Store.data.car === 'muscle'), 'equip car');
  check(await ev(() => CR.Store.buyCar('muscle') === 'owned' && CR.Store.data.coins === 4600), 'no duplicate car purchase');
  await click('back'); await click('shop'); await click('tab-paint'); await click('item-blue');
  check(await ev(() => CR.Store.look().paint === 'factory' && CR.Store.data.coins === 4600), 'preview does not spend or equip');
  await click('buyitem'); await click('confirm');
  check(await ev(() => CR.Store.look().paint === 'blue' && CR.Store.data.coins === 4500), 'buy paint');
  for (const [cat, id] of [['stripes', 'twin'], ['skin', 'flames'], ['wheels', 'neon'], ['spoiler', 'gt'], ['glow', 'cyan'], ['effect', 'flame']]) {
    await click('tab-' + cat); await click('item-' + id); await click('buyitem'); await click('confirm');
    check(await ev(c => CR.Store.look()[c[0]] === c[1], [cat, id]), `buy ${cat} ${id}`);
  }
  await snap(page, 'shop-custom');
  await click('daily'); check(await ev(() => !CR.Store.dailyStatus().available), 'daily reward once per day');
  await click('back'); await click('stages'); await click('unlock-halloween'); await click('cancel');
  check(await ev(() => !CR.Store.data.stages.includes('halloween')), 'cancel keeps stage locked');
  await click('unlock-halloween'); await click('confirm');
  check(await ev(() => CR.Store.data.stages.includes('halloween') && CR.Store.data.stage === 'halloween'), 'unlock stage');
  await click('back'); await click('upgrades'); await click('up-magnet'); await click('confirm');
  check(await ev(() => CR.Store.level('magnet') === 1), 'buy upgrade');
  check(await ev(() => CR.Store.spend(1e9) === false && CR.Store.spend(-5) === false && CR.Store.data.coins >= 0), 'balance can never go negative');
  const before = await ev(() => JSON.stringify(CR.Store.data));
  await page.reload();
  check(await ev(() => JSON.stringify(CR.Store.data)) === before, 'progress identical after refresh');

  console.log('Fairness: bot, 180 simulated seconds per mode, 0.12s reaction delay');
  await ev(() => { CR.Store.data.upgrades = {}; });
  for (const mode of ['easy', 'normal', 'hard']) for (const stage of ['city', 'neon']) {
    const r = await ev(bot, { mode, stage, seconds: 180, delay: 0.12 });
    check(r.alive, `${mode}/${stage} ${JSON.stringify(r)}`);
  }
  for (const stage of ['halloween', 'summer', 'winter', 'tropical']) {
    const r = await ev(bot, { mode: 'hard', stage, seconds: 90, delay: 0.1 });
    check(r.alive, `hard/${stage} passed ${r.passed}`);
    await page.waitForTimeout(250); await snap(page, 'play-' + stage);
  }

  console.log('Crash, game over, leaderboard');
  await ev(() => { CR.Game.attract(); CR.UI.show('menu'); CR.Store.data.mode = 'normal'; CR.Store.data.stage = 'city'; });
  await click('play'); await click('start');
  const coinsBefore = await ev(() => CR.Store.data.coins);
  await ev(bot, { mode: 'normal', stage: 'city', seconds: 20, delay: 0 });
  await page.waitForTimeout(400); await snap(page, 'play-city');
  await page.waitForSelector('#ui [data-id="save"]', { timeout: 20000 });
  const res = await ev(() => ({ r: CR.Game.run, coins: CR.Store.data.coins }));
  check(res.r.passed > 0 && res.r.score > 0, 'score counted: ' + res.r.score);
  check(res.coins >= coinsBefore + res.r.coins + res.r.reward, 'coins and reward banked');
  await page.fill('#ui [data-id="name"]', '<img src=x>ad'); await click('save');
  await page.waitForTimeout(1500); await snap(page, 'gameover');
  await click('board');
  check(await ev(() => CR.Store.data.board.length === 1 && !document.querySelector('#ui .board img')), 'score saved, name shown as plain text');
  await page.reload(); check(await ev(() => CR.Store.data.board.length === 1 && CR.Store.bestOverall() > 0), 'leaderboard and best persist');

  console.log('Shield, boost, pause, keyboard, audio');
  await click('play'); await ev(() => { CR.Store.data.upgrades = { shield: 1 }; }); await click('start');
  await page.waitForFunction(() => CR.Game.state === 'playing');
  await page.keyboard.press('ArrowLeft'); check(await ev(() => CR.Game.lane) === 0, 'arrow key steers');
  await page.keyboard.press('d'); check(await ev(() => CR.Game.lane) === 1, 'D key steers');
  await page.keyboard.press('Escape'); check(await ev(() => CR.Game.state) === 'paused', 'Esc pauses');
  const y = await ev(() => CR.Game.rows[0] && CR.Game.rows[0].y); await page.waitForTimeout(300);
  check(y === await ev(() => CR.Game.rows[0] && CR.Game.rows[0].y), 'world frozen while paused');
  await snap(page, 'pause'); await click('resume');
  await page.waitForFunction(() => CR.Game.state === 'playing');
  const hit = await ev(() => { const G = CR.Game; while (G.state === 'playing' && G.run.shields) { const r = G.rows.find(x => !x.passed); if (r) G.lane = r.cells[0].lane; G.update(1 / 60); } return { s: G.run.shields, st: G.state }; });
  check(hit.s === 0 && hit.st === 'playing', 'shield absorbs one hit');
  await page.click('#hud [data-id="pause"]'); await click('quit');
  check(await ev(() => CR.Game.state === 'attract' && CR.UI.screen === 'menu'), 'quit to menu');
  check(await ev(() => !!CR.Sound.ctx && CR.Sound.track === 'menu' && !CR.Sound.engine), 'audio: one menu track, engine stopped');
  for (const name of Object.keys(await ev(() => CR.TRACKS))) await ev(n => { CR.Sound.play(n); CR.Sound.schedule(); }, name);
  for (const n of ['click', 'coin', 'move', 'crash', 'shield', 'gameover', 'unlock', 'buy', 'upgrade', 'achievement', 'error', 'boost', 'count', 'go']) await ev(x => CR.Sound.fx(x), n);
  await click('settings'); await click('muted-true'); await page.fill('#ui [data-id="music"]', '20');
  await page.reload(); check(await ev(() => CR.Store.data.settings.muted && CR.Store.data.settings.music === 0.2), 'audio preferences persist');
  await click('settings'); await click('reset'); await click('confirm');
  check(await ev(() => CR.Store.data.coins === 0 && CR.Store.data.cars.length === 1 && CR.Store.data.board.length === 0), 'reset progress');
  await ev(() => localStorage.setItem(CR.SAVE_KEY, '{"coins":-50,"cars":"x","board":[null]}')); await page.reload();
  check(await ev(() => CR.Store.data.coins === 0 && CR.Store.data.cars[0] === 'starter'), 'corrupt save is repaired');

  console.log('Boost, magnet, custom colour, achievements');
  const extra = await ev(() => {
    const G = CR.Game, St = CR.Store, step = n => { for (let i = 0; i < n; i++) G.update(1 / 60); };
    St.data.upgrades = { boost: 3, magnet: 5 }; St.data.mode = 'hard'; CR.UI.startRun(); step(120);
    let crashed = false; for (let i = 0; i < 200; i++) { step(1); if (G.state === 'crashing') crashed = true; }
    const boostOk = !crashed && G.state === 'playing';
    G.rows.length = 0; G.coins.clear(); G.run.grace = 99;
    const c = G.coins.get(); c.x = G.carX + 90; c.y = G.carY - 40; c.phase = 0; const n = G.run.coins; step(40);
    St.addCoins(2000); const bought = St.buyItem('paint', 'custom'), mixed = St.setCustomColor(St.data.car, '#123456'), bad = St.setCustomColor(St.data.car, 'red');
    G.finish(); const bank = St.data.coins; G.finish();
    return { boostOk, magnet: G.run.coins > n, custom: bought === 'ok' && mixed && !bad, once: St.data.coins === bank, first: St.data.achievements.includes('first') };
  });
  for (const [k, v] of Object.entries(extra)) check(v, k);

  console.log('Responsive layouts');
  const sizes = { 'iphone-se': devices['iPhone SE'], 'pixel': devices['Pixel 7'], 'ipad': devices['iPad (gen 7)'], 'landscape': devices['iPhone 13 landscape'], 'tiny': { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true } };
  for (const [name, d] of Object.entries(sizes)) {
    const { defaultBrowserType, ...opts } = d;
    const p = await open(opts);
    let bad = [];
    for (const s of ['menu', 'play', 'garage', 'shop', 'stages', 'upgrades', 'leaderboard', 'settings', 'achievements']) {
      await p.evaluate(s => CR.UI.show(s), s); await p.waitForTimeout(350);
      const over = await p.evaluate(() => [...document.querySelectorAll('#ui button, #ui .card, #ui canvas, #ui input')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).length);
      if (over) bad.push(`${s}:${over}`);
      if (s === 'menu' && !await p.evaluate(() => { const l = document.querySelector('.logo').getBoundingClientRect(); return [...document.querySelectorAll('.logo span')].every(e => e.getBoundingClientRect().right <= innerWidth && e.getBoundingClientRect().left >= 0); })) bad.push('logo clipped');
      if (name === 'iphone-se' || (name === 'landscape' && s === 'menu')) await snap(p, `${name}-${s}`);
    }
    check(!bad.length, `${name}: no horizontal overflow ${bad.join(' ')}`);
    await p.evaluate(() => CR.UI.startRun()); await p.waitForTimeout(2600);
    const lane = await p.evaluate(() => CR.Game.lane);
    await p.tap('#hud [data-id="left"]');
    check(await p.evaluate(() => CR.Game.lane) === lane - 1, `${name}: touch arrow steers`);
    await p.mouse.move(100, 250); await p.mouse.down(); await p.mouse.move(180, 250, { steps: 4 }); await p.mouse.up();
    check(await p.evaluate(() => CR.Game.lane) === lane, `${name}: swipe steers`);
    await snap(p, name + '-play');
    await p.evaluate(() => { CR.Game.run.score = 7; CR.Game.finish(); }); await p.waitForTimeout(600); await snap(p, name + '-over');
    await p.context().close();
  }

  console.log('Frame rate');
  const fp = await open({ viewport: { width: 1280, height: 800 } });
  await fp.evaluate(() => { CR.Store.data.stage = 'neon'; CR.UI.startRun(); });
  const ms = await fp.evaluate(() => new Promise(res => { const c = document.getElementById('game').getContext('2d'); const a = performance.now(); for (let i = 0; i < 200; i++) { CR.Game.update(1 / 120); CR.Game.render(c); } c.getImageData(0, 0, 1, 1); res((performance.now() - a) / 200); }));
  console.log(`  info update+render ${ms.toFixed(2)} ms/frame on this machine (60 FPS budget 16.7)`);

  check(errors.length === 0, 'no console errors or warnings ' + [...new Set(errors)].slice(0, 5).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
