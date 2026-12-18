import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '/home/hatch/workspace/tools/node_modules/playwright-core/index.mjs';

const origin = 'http://localhost:3019';
const server = spawn(process.execPath, ['serve.ts'], { env: { ...process.env, PORT: '3019' }, stdio: 'inherit' });
let browser;
const errors = [], external = [];
function monitor(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('data:')) external.push(request.url()); });
}
async function fits(page, label) {
  const geometry = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
  assert.ok(geometry.width <= 768 && geometry.height <= 800, `${label}: ${JSON.stringify(geometry)}`);
  console.log(label, JSON.stringify(geometry));
}
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 768, height: 800 } });
  context.on('page', monitor);
  const page = await context.newPage();
  await page.goto(`${origin}/?seed=7`);
  await page.waitForFunction(() => window.vesperline);
  assert.deepEqual(await page.evaluate(() => {
    const a = window.vesperline.audit();
    return [a.cards, a.rivals, a.duels, a.boons, a.feats, a.omens, a.stars];
  }), [1536, 12, 36, 48, 36, 36, 108]);
  assert.equal(await page.locator('.title-rivals > div').count(), 12);
  assert.equal(await page.locator('.mode-scale').innerText(), '3 modes · 3 nights');
  const titleScale = await page.locator('.title-copy .scale-strip').evaluate(el => {
    const boxes = [...el.children].map(c => c.getBoundingClientRect());
    return { text: el.innerText, rows: new Set(boxes.map(b => b.top)).size, fits: boxes.every(b => b.left >= 0 && b.right <= innerWidth) };
  });
  assert.ok(titleScale.fits); assert.equal(titleScale.rows, 2);
  for (const term of ['1,536', '12', '36', '48', 'omens']) assert.ok(titleScale.text.includes(term));
  await fits(page, 'TITLE 768x800');
  await page.locator('[data-action="campaign"]').first().click();
  assert.equal(await page.locator('.rival-row').count(), 12);
  assert.equal(await page.locator('.boss-row h3').innerText(), 'Saint Absence');
  await page.locator('[data-duel="0"]').click();
  assert.equal(await page.evaluate(() => window.vesperline.screen), 'omen');
  assert.equal(await page.locator('[data-omen]').count(), 3);
  const omenName = await page.locator('[data-omen="0"] h3').innerText();
  await page.locator('[data-omen="0"]').click();
  assert.equal(await page.evaluate(() => window.vesperline.screen), 'play');
  assert.ok((await page.locator('.active-omen').innerText()).includes(omenName));
  assert.equal(await page.evaluate(() => window.vesperline.save.stats.omenPicks), 1);
  // New tempers: mouse and keyboard use real catalogue objects, neutral suit, no passive bonuses.
  await page.evaluate(() => {
    const qa = window.vesperline, d = qa.state;
    d.omen = { id: 'fixture', name: 'Clear Sky', text: 'No modifiers.', effects: {} };
    d.hand = ['ember-1-chiming-blade', 'ember-1-vigilant-aegis'].map(id => qa.catalogue().find(c => c.id === id));
    d.enemy.hp = d.enemy.maxHP = 100; d.player.guard = 0; d.pips = 0; d.energy = 9;
    d.intent = { verb: 'Strike', suit: 'ember', power: 1, threshold: 3 };
    d.onChange('play');
  });
  assert.ok((await page.locator('[data-card="0"]').innerText()).includes('Gain 1 universal counter pip.'));
  await page.locator('[data-card="0"]').click();
  assert.equal(await page.evaluate(() => window.vesperline.state.pips), 1);
  assert.ok((await page.locator('[data-card="0"]').innerText()).includes('Gain 4 guard.'));
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(() => window.vesperline.state.player.guard), 8);
  await page.evaluate(() => {
    const qa = window.vesperline, d = qa.state;
    d.hand = Array(3).fill(qa.catalogue().find(c => c.id === 'star-1-swift-lantern'));
    d.energy = 9; d.pips = 0; d.chain = 0; d.chainSuit = null; d.stats.chain2 = 0; d.stats.chain3 = 0;
    d.intent = { verb: 'Strike', suit: 'tide', power: 1, threshold: 3 }; d.onChange('play');
  });
  await page.locator('[data-card="0"]').click(); await page.keyboard.press('1'); await page.keyboard.press('1');
  assert.deepEqual(await page.evaluate(() => {
    const d = window.vesperline.state;
    return [d.chain, d.stats.chain2, d.stats.chain3, d.stats.counters, d.cancelled];
  }), [3, 1, 1, 1, true]);
  assert.ok((await page.locator('.resonance').innerText()).includes('×3'));
  const queued = await page.evaluate(() => ({ ...window.vesperline.state.nextIntent }));
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(() => ({ ...window.vesperline.state.intent })), queued);
  assert.deepEqual(await page.evaluate(() => [window.vesperline.state.pips, window.vesperline.state.chain]), [1, 0]);
  await page.evaluate(() => window.vesperline.forceWin());
  assert.equal(await page.locator('.result-seal').innerText(), 'WIN');
  assert.equal(await page.evaluate(() => window.vesperline.save.stats.chain3), 1);
  assert.equal(await page.evaluate(() => window.vesperline.save.stats.carries), 1);
  assert.equal(await page.evaluate(() => window.vesperline.save.boons.length), 1);
  await page.locator('[data-action="draft"]').click(); await page.locator('[data-draft="0"]').click();
  assert.equal(await page.evaluate(() => window.vesperline.screen), 'omen');
  assert.equal(await page.evaluate(() => window.vesperline.save.stats.drafts), 1);
  await page.keyboard.press('2'); await page.evaluate(() => window.vesperline.forceLoss());
  assert.equal(await page.locator('.result-seal').innerText(), 'LOSE');
  await page.evaluate(() => window.vesperline.navigate('quick'));
  assert.equal(await page.locator('.quick-rival').count(), 12);
  await page.locator('[data-rival="11"]').click();
  // Play through the half-HP boundary; compare existing and generated intents with identical RNG.
  const phase = await page.evaluate(async () => {
    const { Duel } = await import('/engine.js');
    const qa = window.vesperline, d = qa.state;
    d.enemy.hp = d.enemy.maxHP / 2 + 1; d.enemy.guard = 0;
    d.hand = [qa.catalogue().find(c => c.id === 'tide-1-vigilant-blade')]; d.energy = 9;
    d.intent.suit = 'tide'; d.chain = 0; d.chainSuit = null;
    const before = [d.intent.power, d.nextIntent.power];
    qa.play(0);
    const normal = new Duel({ rival: 11, seed: 'phase-browser', omen: 'late-moon' });
    const low = new Duel({ rival: 11, seed: 'phase-browser', omen: 'late-moon' });
    low.enemy.hp = low.enemy.maxHP / 2;
    const generated = [normal.createIntent(3).power, low.createIntent(3).power];
    return { active: d.bossPhaseII, before, after: [d.intent.power, d.nextIntent.power], generated };
  });
  assert.equal(phase.active, true);
  assert.deepEqual(phase.after, phase.before.map(p => p + 2));
  assert.equal(phase.generated[1], phase.generated[0] + 2);
  assert.equal(await page.locator('.boss-phase').innerText(), 'PHASE II — THE LAST MINUTE');
  await fits(page, 'BOSS PHASE II 768x800');
  await page.evaluate(() => window.vesperline.navigate('codex'));
  await page.selectOption('#form-filter', 'lantern');
  assert.ok((await page.locator('.codex-count').innerText()).startsWith('384'));
  assert.equal(await page.locator('.codex-grid .card').count(), 8);
  for (const temper of ['chiming', 'vigilant']) {
    await page.selectOption('#temper-filter', temper);
    assert.ok((await page.locator('.codex-count').innerText()).startsWith('48'));
    assert.ok((await page.locator('.codex-grid .card').first().innerText()).includes(temper === 'chiming' ? 'Chiming' : 'Vigilant'));
  }
  for (const [tab, selector, count] of [['rivals', '.dossier-grid article', 12], ['boons', '.boon-grid article', 48], ['feats', '.boon-grid article', 36], ['omens', '.boon-grid article', 36]]) {
    await page.locator(`[data-tab="${tab}"]`).click(); assert.equal(await page.locator(selector).count(), count);
  }
  // All 48 boons are collectable through real first-win finish/reward logic.
  await page.evaluate(() => {
    const qa = window.vesperline;
    for (let r = 0; r < qa.audit().rivals; r++) for (let b = 0; b < 3; b++) {
      qa.start(r, b, 'campaign'); qa.chooseOmen(0); qa.forceWin();
    }
  });
  assert.equal(await page.evaluate(() => window.vesperline.save.boons.length), 48);
  // Modes, difficulty selector, daily seed, and sound remain operational.
  await page.evaluate(() => window.vesperline.navigate('title'));
  await page.locator('[data-difficulty="0"]').click();
  assert.equal(await page.evaluate(() => window.vesperline.save.difficulty), 0);
  await page.locator('[data-action="sound"]').click();
  await page.locator('[data-action="daily"]').click();
  assert.equal(await page.evaluate(() => window.vesperline.state.mode), 'daily');
  assert.equal(await page.evaluate(() => window.vesperline.state.seed), new Date().toISOString().slice(0, 10));
  const shots = await browser.newContext({ viewport: { width: 768, height: 800 } });
  await shots.addInitScript(() => {
    window.storageWrites = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) { window.storageWrites++; return original.apply(this, args); };
  });
  const shotPage = await shots.newPage(); monitor(shotPage);
  for (const shot of ['title', 'play', 'campaign', 'endings']) {
    await shotPage.goto(`${origin}/?shot=${shot}&seed=7`); await shotPage.waitForFunction(() => window.vesperline);
    assert.equal(await shotPage.evaluate(() => window.vesperline.screen), shot);
    assert.equal(await shotPage.evaluate(() => window.storageWrites), 0);
    const scale = await shotPage.locator(shot === 'play' ? '.duel-meta' : '.scale-strip').first().innerText();
    for (const term of ['1,536', '12', '36', '48', 'omens']) assert.ok(scale.includes(term), `${shot}: missing ${term}`);
    const scaleFits = await shotPage.locator(shot === 'play' ? '.duel-meta' : '.scale-strip').first().evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && el.scrollWidth <= el.clientWidth;
    });
    assert.ok(scaleFits, `${shot} scale clips`);
    if (['play', 'title'].includes(shot)) await fits(shotPage, `STAGED ${shot} 768x800`);
    if (shot === 'play') { await shotPage.evaluate(() => window.vesperline.forceWin()); assert.equal(await shotPage.evaluate(() => window.storageWrites), 0); }
  }
  assert.equal(await shotPage.locator('.ending-rivals figure').count(), 12);
  await shotPage.setViewportSize({ width: 1280, height: 800 });
  await shotPage.goto(`${origin}/?shot=campaign&seed=7`);
  const campaign = await shotPage.evaluate(() => {
    const grid = document.querySelector('.relic-icons'), r = grid.getBoundingClientRect();
    return { count: grid.children.length, height: document.documentElement.scrollHeight,
      fits: [...grid.children].every(el => { const b = el.getBoundingClientRect(); return b.left >= r.left && b.right <= r.right + 1 && b.bottom <= r.bottom + 1; }) };
  });
  assert.equal(campaign.count, 48); assert.ok(campaign.fits); assert.ok(campaign.height <= 800, JSON.stringify(campaign));
  console.log('CAMPAIGN 1280x800', JSON.stringify(campaign));
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
  console.log('PASS: tempers; omen pick; resonance/counter/carry/queue/end turn; QA win/loss/draft; Phase II generation + telegraphs + print; all 48 rewards; codex; modes; shot isolation; console errors 0; external requests 0. No screenshots taken.');
} finally {
  await browser?.close(); server.kill();
}
