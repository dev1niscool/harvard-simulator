// Run against the development server or the deployed GitHub Pages URL.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = process.env.TEST_URL || 'http://127.0.0.1:8765/';
// Mount Auburn Street crosses the screenshot perimeter obliquely. Start on
// the open road four metres inside the steel barricade and walk towards it.
const boundaryCrossing = {
  touch: [-293.444, -193.358],
  inward: [.756516, .653976],
  start: {x: -290.4179, z: -190.7423, y: 1.76, heading: 310.842, pitch: 0, mode: 'walk'},
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

async function instrument(page) {
  await page.addInitScript(() => {
    // Advance ordinary movement at repeatable intervals even with software WebGL.
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => {
      if (callback.name !== 'tick') return raf(callback);
      window.tourTestFrame = callback;
      return 0;
    };
    localStorage.setItem('harvard-player-v2', JSON.stringify({people: false, liveTime: false}));
  });
  await page.route('**/src/app.js', async route => {
    const response = await route.fetch();
    const src = await response.text();
    const patched = src.replace(/engine\s*=\s*await enginePromise/, 'engine=window.tourTestGame=await enginePromise');
    assert.notEqual(src, patched, 'Entry point for shared-view tests moved');
    await route.fulfill({response, body: patched});
  });
}

async function start(page, params) {
  const url = new URL(base);
  url.search = new URLSearchParams({play: '1', camera: 'first', light: 'day', ...params});
  await page.goto(url.href);
  await page.waitForFunction(() => window.tourTestFrame && window.tourTestGame && document.querySelector('#home').hidden, null, {timeout: 180000});
  await page.evaluate(() => {
    window.tourTestTime = performance.now();
    window.tourTestFrame(window.tourTestTime);
    document.querySelector('#viewport').focus();
  });
}

const state = page => page.evaluate(() => window.tourTestGame.viewState());

async function frames(page, count) {
  await page.evaluate(count => {
    for (let i = 0; i < count; i++) window.tourTestFrame(window.tourTestTime += 200);
  }, count);
}

async function move(page, key, count) {
  await page.keyboard.down(key);
  try { await frames(page, count); } finally { await page.keyboard.up(key); }
  return state(page);
}

async function testDesktop(browser, crossing) {
  const page = await browser.newPage({viewport: {width: 760, height: 500}});
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin: new URL(base).origin});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await instrument(page);
    await start(page, {tour: 'freewalk'});
    const spawned = await state(page);
    assert.equal(spawned.mode, 'walk');
    assert(await page.locator('#viewport canvas').evaluate(c => c.width > 0 && c.height > 0 && !!c.getContext('webgl2')));
    await page.keyboard.press('3');
    await page.keyboard.press('f');
    assert.equal((await state(page)).mode, 'walk');
    await page.keyboard.press('2');
    assert.equal((await state(page)).mode, 'run');
    await page.keyboard.press('1');
    const at = await page.evaluate(p => window.tourTestGame.restoreView(p), crossing.start);
    assert(at, 'Map did not admit the inside curb');
    const before = await state(page);
    const stopped = await move(page, 'w', 20);
    const continued = await move(page, 'w', 5);
    assert(distance(before, stopped) > 1.7, 'Player could not walk up to the barrier');
    assert(distance(stopped, continued) < .08, 'Holding forward kept moving through the barrier');
    const signed = (stopped.x - crossing.touch[0]) * crossing.inward[0] + (stopped.z - crossing.touch[1]) * crossing.inward[1];
    assert(signed >= .28 && signed <= .85, 'Visitor stopped ' + signed + ' m from the physical boundary line');
    assert(distance(continued, await move(page, 's', 3)) > 1, 'Visitor could not back away');

    await page.keyboard.press('m');
    const options = page.locator('#panel select[aria-label="Starting location"] option');
    await page.locator('.map').waitFor();
    assert(await options.evaluateAll(rows => rows.some(r => r.value === 'yard') && !rows.some(r => r.value === 'pforzheimer')));
    const map = page.locator('canvas.map');
    await page.locator('[data-map-control="campus"]').click();
    const box = await map.boundingBox();
    // The northwest corner of the framed map lies outside the screenshot outline. A click beyond the tour
    // stays on the map and leaves the visitor in the same position.
    const position = await state(page);
    await map.click({position: {x: box.width * .13, y: box.height * .18}});
    assert(await page.locator('#panel').evaluate(p => p.open));
    assert.match(await page.locator('.map-feedback').textContent(), /inside|outside|boundary|barricade|tour/i);
    assert(distance(position, await state(page)) < .001);
    await page.getByRole('button', {name: 'Copy location link'}).click();
    const link = await page.evaluate(async () => document.querySelector('input[aria-label="Location link"]')?.value || navigator.clipboard.readText());
    assert.equal(new URL(link).searchParams.get('tour'), 'freewalk');
    await page.keyboard.press('Escape');

    // A normal visit reuses the same campus and keeps the original mode keys.
    await start(page, {start: 'pforzheimer'});
    const unrestricted = await state(page);
    assert(distance(unrestricted, spawned) > 500);
    await page.keyboard.press('3');
    assert.equal((await state(page)).mode, 'fly');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function testTouch(browser) {
  const page = await browser.newPage({isMobile: true, hasTouch: true, viewport: {width: 390, height: 780}});
  try {
    await instrument(page);
    await start(page, {tour: 'freewalk', spot: '-645,-1125,0,0,45,fly'});
    const before = await state(page);
    assert.equal(before.mode, 'walk');
    assert(Math.hypot(before.x + 645, before.z + 1125) > 500, 'Accepted outside, airborne shared view');
    const client = await page.context().newCDPSession(page);
    const touch = (type, points) => client.send('Input.dispatchTouchEvent', {type, touchPoints: points});
    await touch('touchStart', [{x: 85, y: 488, id: 1}]);
    await touch('touchMove', [{x: 120, y: 465, id: 1}]);
    assert(await page.locator('#joystick').isVisible());
    await frames(page, 4);
    await touch('touchEnd', []);
    assert(distance(before, await state(page)) > .8, 'Thumbstick did not move the visitor');
    assert(!await page.locator('#joystick').isVisible());
    await page.locator('#mode-toggle').tap();
    assert(await page.locator('#panel [data-mode="run"]').isVisible());
    assert(!await page.locator('#panel [data-mode="fly"]').isVisible());
    await page.locator('#panel [data-mode="run"]').tap();
    assert.equal((await state(page)).mode, 'run');
  } finally {
    await page.close();
  }
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  });
  try {
    await testDesktop(browser, boundaryCrossing);
    await testTouch(browser);
    console.log('Checked the actual barricade on foot, map and shared-link confinement, desktop and touch navigation, and the unrestricted simulator.');
  } finally {
    await browser.close();
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
