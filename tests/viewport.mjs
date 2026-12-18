import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '/home/hatch/workspace/tools/node_modules/playwright-core/index.mjs';

const server = spawn(process.execPath, ['serve.ts'], { env: { ...process.env, PORT: '3020' }, stdio: 'inherit' });
let browser;
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://localhost:3020')).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 768, height: 800 } });
  await page.goto('http://localhost:3020/?seed=7');
  await page.waitForFunction(() => window.vesperline);
  const result = await page.evaluate(async () => {
    const { RIVALS, OMENS, CARD_MAP } = await import('/data.js');
    const qa = window.vesperline, failures = [];
    let cases = 0, maxBottom = 0;
    function check(d, extra = {}) {
      const footer = document.querySelector('footer').getBoundingClientRect();
      maxBottom = Math.max(maxBottom, footer.bottom); cases++;
      const name = document.querySelector('.opponent-name').getBoundingClientRect();
      const systems = document.querySelector('.duel-systems').getBoundingClientRect();
      const meta = document.querySelector('.duel-meta');
      if (document.documentElement.scrollHeight > 800 || footer.bottom > 800 || document.documentElement.scrollWidth > 768 || name.bottom > systems.top || meta.scrollWidth > meta.clientWidth) {
        failures.push({ rival: d.rival.id, omen: d.omen.id, phase: d.phase, height: document.documentElement.scrollHeight, bottom: footer.bottom, nameBottom: name.bottom, systemsTop: systems.top, ...extra });
      }
    }
    for (let rival = 0; rival < RIVALS.length; rival++) {
      qa.start(rival, 2, 'quick');
      const d = qa.state;
      for (const omen of OMENS) for (const phase of [0, Math.ceil(d.clockMax / 2), d.clockMax]) {
        d.clock = phase; d.omen = omen; d.onChange('turn'); check(d);
      }
      for (const count of [6, 7, 10]) {
        d.hand = Array(count).fill(CARD_MAP.get('star-12-piercing-lantern')); d.onChange('play'); check(d, { hand: count });
      }
      if (d.rival.id === 'absence') {
        d.enemy.hp = d.enemy.maxHP / 2; d.checkDeath();
        for (const omen of OMENS) {
          d.omen = omen; d.onChange('turn'); check(d, { bossPhaseII: true });
        }
      }
    }
    return { cases, maxBottom, failures };
  });
  console.log('VIEWPORT MATRIX', JSON.stringify(result));
  assert.deepEqual(result.failures, []);
} finally {
  await browser?.close(); server.kill();
}
