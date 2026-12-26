// Optional browser checks. Run with node tests/layout.mjs and playwright-core on NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const server = await createServer({ server: { host: '127.0.0.1', port: 5196, open: false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  for (const touch of [false, true]) {
    const sizes = touch
      ? [[844,390], [390,844], [667,375], [360,800], [768,1024]]
      : [[1280,720], [1024,768], [1440,900]];
    const page = await browser.newPage({ hasTouch: touch, isMobile: touch });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.setDefaultTimeout(10000);
    await page.addInitScript(() => {
      localStorage.slot_1 = JSON.stringify({
        version: 10, day: 1, coins: 777, inventory: {},
        v3: { introSeen: false, kalimbaOwned: true, checklist: { dismissed: false } },
      });
      localStorage.cozy_game_settings = JSON.stringify({ shadows: 'Off' });
    });
    await page.goto(server.resolvedUrls.local[0]);
    const press = selector => touch ? page.tap(selector) : page.click(selector);
    await press('nav button');
    await page.waitForSelector('#intro-skip-btn');
    assert.equal(await page.isVisible('#pause-btn'), false);
    await press('#intro-skip-btn');
    await page.waitForSelector('#pause-btn');
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForSelector('.minimap-canvas');
      await page.waitForFunction(() => !document.querySelector('.toast-banner.visible, .zone-banner.visible'));
      const misses = await page.evaluate(() => {
        const blocked = [];
        const bar = document.querySelector('.hotbar-wrap');
        for (const el of document.querySelectorAll(
          '.hud-top button, .checklist-card button, .touch-btn, .touch-joy-base, .hotbar-slot, .minimap-canvas'
        )) {
          if (!el.offsetWidth) continue;
          if (el.parentElement === bar) bar.scrollLeft = el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2;
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!el.contains(hit)) blocked.push([el.id || el.className, hit?.id || hit?.className]);
        }
        bar.scrollLeft = 0;
        return blocked;
      });
      assert.deepEqual(misses, []);
      assert.equal(await page.isVisible('.intro-overlay, .kalimba-bar'), false);
      await press('#pause-btn');
      await page.waitForSelector('body[data-state="PAUSED"]');
      await page.keyboard.press('Escape');
      await page.waitForSelector('body[data-state="PLAYING"]');
      await page.keyboard.press('k');
      await press('#kalimba-close');
      assert.equal(await page.isVisible('.kalimba-bar'), false);
      for (const button of ['#quick-shop-btn', '#journal-toggle-btn']) {
        await press(button);
        await page.waitForSelector('.modal-backdrop.open');
        assert.equal(await page.isVisible('#intro-skip-btn'), false);
        await page.keyboard.press('Escape');
        await page.waitForSelector('.modal-backdrop.open', { state: 'hidden' });
      }
      await press('.minimap-canvas');
      await page.waitForSelector('.minimap-wrap.expanded');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.minimap-wrap:not(.expanded)');
      assert.deepEqual(errors, []);
      console.log(width, height, 'passed');
    }
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
