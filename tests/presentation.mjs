import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '/home/hatch/workspace/tools/node_modules/playwright-core/index.mjs';

// Unlike the synchronous rules viewport matrix, yield after every render so
// the printed-state layer is measured, including long omens and boss phase II.
const origin = 'http://localhost:3024';
const server = spawn(process.execPath, ['serve.ts'], { env: { ...process.env, PORT: '3024' }, stdio: 'inherit' });
let browser;
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.storageWrites = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) { window.storageWrites++; return original.apply(this, args); };
  });
  const page = await context.newPage();
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) external.push(r.url()); });
  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const shot of ['title', 'play', 'campaign', 'endings']) {
      await page.goto(`${origin}/?shot=${shot}&seed=7`);
      await page.waitForFunction(() => window.vesperline);
      const state = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight, writes: window.storageWrites }));
      assert.ok(state.width <= width && state.height <= 800, `${width} ${shot}: ${JSON.stringify(state)}`);
      assert.equal(state.writes, 0);
      if (shot === 'endings') {
        assert.equal(await page.locator('.phase-table').count(), 2);
        assert.equal(await page.locator('.archive-wheel .wheel-node').count(), 8);
        assert.equal(await page.locator('.archive-counts').count(), 2);
        assert.equal(await page.locator('.ending-rivals figure').count(), 12);
        assert.equal(await page.locator('.archive-boss').count(), 2);
      }
      if (shot === 'campaign') {
        assert.equal(await page.locator('.bell-modifier').count(), 36);
        assert.equal(await page.locator('.relic-icons span').count(), 48);
        assert.ok(await page.locator('.feat-box').isVisible());
        assert.ok((await page.locator('.campaign-omen-count').innerText()).includes('36 OMENS'));
      }
      if (shot === 'title') {
        assert.ok((await page.locator('.gallery-note small').innerText()).startsWith('4 × 12 × 8 × 4'));
        const formula = await page.locator('.gallery-note small').evaluate(el => ({ font: parseFloat(getComputedStyle(el).fontSize), fits: el.getBoundingClientRect().right <= innerWidth }));
        assert.ok(formula.font >= 14 && formula.fits);
      }
      if (shot === 'play') {
        assert.equal(await page.locator('.hand .temper-chiming').count(), 1);
        assert.equal(await page.locator('.chain-ladder .current').innerText(), '×2 +1 pip');
        assert.ok((await page.locator('.active-omen').innerText()).includes('maximum and starting HP -4'));
      }
    }
    await page.goto(`${origin}/?shot=title&seed=7`);
    const matrix = await page.evaluate(async () => {
      const { OMENS, RIVALS } = await import('/data.js');
      const qa = window.vesperline, failures = [];
      let cases = 0, maxBottom = 0;
      for (let rival = 0; rival < RIVALS.length; rival++) {
        qa.start(rival, 2, 'quick');
        const d = qa.state;
        if (rival === RIVALS.length - 1) { d.enemy.hp = d.enemy.maxHP / 2; d.checkDeath(); }
        for (const omen of OMENS) for (const clock of [0, Math.ceil(d.clockMax / 2), d.clockMax]) {
          d.omen = omen; d.clock = clock; d.onChange('turn');
          await Promise.resolve();
          const name = document.querySelector('.opponent-name').getBoundingClientRect();
          const systems = document.querySelector('.duel-systems').getBoundingClientRect();
          const bottom = document.querySelector('footer').getBoundingClientRect().bottom;
          maxBottom = Math.max(maxBottom, bottom); cases++;
          if (bottom > 800 || document.documentElement.scrollWidth > innerWidth || name.bottom > systems.top) failures.push({ rival, omen: omen.id, clock, bottom, name: name.bottom, systems: systems.top });
          const rule = document.querySelector('.active-omen').textContent;
          if (!rule.includes(omen.text)) failures.push({ rival, omen: omen.id, missing: 'full rule' });
        }
      }
      return { cases, maxBottom, failures: failures.slice(0, 8), writes: window.storageWrites };
    });
    console.log('PRINTED MATRIX', width, JSON.stringify(matrix));
    assert.deepEqual(matrix.failures, []);
    assert.equal(matrix.writes, 0);
  }
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
  console.log('PASS: density at both sizes; printed rules refresh; all omens/rivals/phases; boss overlap; counts; formula; temper accent; no storage writes/errors/external requests.');
} finally { await browser?.close(); server.kill(); }
