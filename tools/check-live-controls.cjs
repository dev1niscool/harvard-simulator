// Optional browser regression test. Use the same Playwright and Chromium setup
// as check-live-room.cjs. TEST_URL can point to localhost or the published game.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function checkControls() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({
      isMobile: true, hasTouch: true, viewport: {width: 400, height: 720}
    });
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:8765/');
    await page.locator('.play-game').tap();
    await page.waitForFunction(() => document.querySelector('#home').hidden, null, {timeout: 120000});
    await page.locator('#mode-toggle').tap();
    // Both events occur in one frame, before the browser queues a native close event.
    const result = await page.evaluate(() => {
      document.querySelector('#panel [data-mode=web]').click();
      const key = {key: '2', code: 'Digit2', bubbles: true};
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', key));
      document.activeElement.dispatchEvent(new KeyboardEvent('keyup', key));
      return {focus: document.activeElement.id, mode: document.querySelector('#mode-label').textContent};
    });
    assert.deepEqual(result, {focus: 'viewport', mode: 'RUN'});
    await page.locator('[data-quick-mode=fly]').tap();
    await page.locator('[data-lift="1"]').waitFor({state: 'visible'});
    const pressed = await page.locator('[data-quick-mode=fly]').getAttribute('aria-pressed');
    assert.equal(pressed, 'true');
    console.log('Verified immediate movement input after a dialog and the one-tap mobile flight control.');
  } finally {
    await browser.close();
  }
}

checkControls().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
