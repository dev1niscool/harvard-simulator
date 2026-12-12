// Run against the source server or a Pages build with TEST_URL.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

// Survey-space metres, starting on Brattle Street, crossing the two dining
// areas, and finishing on the JFK sidewalk.
const route = [
  [-242.11, -259.88], [-240.87, -253.50], [-241.86, -246.55],
  [-241.18, -241.79], [-240.19, -238.52], [-238.36, -236.66],
  [-237.55, -234.99], [-237.29, -232.52], [-236.31, -231.92], [-232.90, -229.82],
];
const displays = [
  {street: 'Brattle', center: [-244.29, -256.87], normal: [-.20556, -.97865]},
  {street: 'JFK', center: [-233.18, -234.12], normal: [.8510, .5253]},
];

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({viewport: {width: 300, height: 240}});
    await page.addInitScript(() => {
      const nativeFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => {
        if (callback.name !== 'tick') return nativeFrame(callback);
        window.nextGameFrame = callback;
        return 0;
      };
    });
    // Use the same position/heading API as a shared view. All movement
    // through the shop uses the game's normal input and collision systems.
    await page.route('**/src/app.js', async request => {
      const response = await request.fetch();
      const source = await response.text();
      const body = source.replace('engine=await enginePromise', 'engine=window.game=await enginePromise');
      assert.notEqual(body, source, 'Could not find the public engine handle');
      await request.fulfill({response, body});
    });
    const url = new URL(process.env.TEST_URL || 'http://127.0.0.1:8765/');
    url.searchParams.set('start', 'el-jefes');
    url.searchParams.set('camera', 'first');
    url.searchParams.set('light', 'day');
    await page.goto(url.href);
    await page.locator('.play-game').click();
    await page.waitForFunction(() => window.game && document.querySelector('#home').hidden, null, {timeout: 180000});
    await page.evaluate(() => {
      window.gameTime = performance.now();
      window.nextGameFrame(window.gameTime);
    });

    async function arrive(point) {
      const actual = await page.evaluate(([x, z]) => game.teleportPoint(x, z), point);
      assert.deepEqual(actual, point, 'Map moved the requested arrival at ' + point);
    }
    async function walk(point) {
      const distance = await page.evaluate(([x, z]) => {
        const current = game.viewState();
        const dx = x - current.x, dz = z - current.z;
        game.look((Math.atan2(dx, -dz) - current.heading * Math.PI / 180) / .0031, 0);
        return Math.hypot(dx, dz);
      }, point);
      await page.keyboard.down('w');
      const spot = await page.evaluate(distance => {
        const duration = distance / 3.1;
        const frames = Math.ceil(duration / .22);
        for (let i = 0; i < frames; i++) nextGameFrame(gameTime += 1000 * duration / frames);
        return game.viewState();
      }, distance);
      await page.keyboard.up('w');
      return spot;
    }
    for (const target of [...route, ...route.slice(0, -1).reverse()]) {
      const spot = await walk(target);
      const miss = Math.hypot(spot.x - target[0], spot.z - target[1]);
      assert(miss < .55, 'Walk to ' + target + ' stopped ' + miss.toFixed(2) + ' m short at ' + spot.x.toFixed(2) + ',' + spot.z.toFixed(2));
      if (target === route[1]) assert(Math.abs(spot.y - 1.864) < .2, 'Missed the Brattle floor');
      if (route.indexOf(target) >= 4 && target !== route.at(-1)) assert(Math.abs(spot.y - 3.464) < .2, 'Missed the upper dining floor');
      if (target === route.at(-1)) assert(Math.abs(spot.y - 3.464) < .2, 'Missed the JFK sidewalk elevation');
    }
    for (const {street, center: [x, z], normal: [nx, nz]} of displays) {
      await arrive([x + 2.4 * nx, z + 2.4 * nz]);
      const stopped = await walk([x - 1.8 * nx, z - 1.8 * nz]);
      const clearance = (stopped.x - x) * nx + (stopped.z - z) * nz;
      assert(clearance > .1 && clearance < 1.45, street + ' display clearance was ' + clearance.toFixed(2) + ' m');
    }
    await arrive(route[2]);
    await page.locator('#walk [data-action="map"]').first().click();
    await page.getByRole('combobox', {name: 'Starting location'}).selectOption('el-jefes-jfk');
    await page.locator('#map-go').click();
    await page.waitForFunction(() => !document.querySelector('#panel').open);
    const jfk = await page.evaluate(() => game.viewState());
    const fromDoor = Math.hypot(jfk.x + 235.03, jfk.z + 231.13);
    const outward = (jfk.x + 235.03) * .851 + (jfk.z + 231.13) * .5253;
    assert(outward > 3 && fromDoor < 24, 'JFK named arrival missed its sidewalk');
    console.log('Walked between Brattle and JFK in both directions, stopped at both display windows, landed inside, and selected the JFK entrance on the map.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
