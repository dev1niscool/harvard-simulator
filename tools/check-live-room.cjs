// Optional network integration test. Start the site locally, install Playwright
// and Chromium, then run TEST_URL=http://localhost:8765/ node tools/check-live-room.cjs.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = new URL(process.env.TEST_URL || 'http://127.0.0.1:8765/');
const launch = {
  executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args:['--no-sandbox']
};

async function client(browser, url, tag, x) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const publications = [];
  await page.addInitScript(() => {
    delete window.BroadcastChannel;
    Object.defineProperty(window, 'RTCPeerConnection', {value:undefined});
    const Socket = window.WebSocket;
    window.roomSockets = [];
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args);
        if (this.url.includes('test.mosquitto.org')) window.roomSockets.push(this);
      }
    };
  });
  page.on('websocket', socket => {
    if (!socket.url().includes('test.mosquitto.org')) return;
    socket.on('framesent', ({payload}) => {
      const bytes = Buffer.from(payload);
      if ((bytes[0] >> 4) === 3) publications.push(bytes);
    });
  });
  await page.goto(url.href);
  await page.evaluate(async ({tag, x}) => {
    const {createRoom} = await import('./src/room.js');
    window.roomX = x;
    document.body.innerHTML = '<main></main>';
    const room = createRoom(
      () => ({x:window.roomX, y:1.76, z:3, heading:55, pitch:0, mode:'walk'}),
      () => ({tag}),
      roster => {window.otherPlayers = roster;}
    );
    room.panel(document.querySelector('main'));
  }, {tag,x});
  assert.equal(await page.evaluate(() => window.roomSockets.length), 0);
  return {page, publications};
}

async function sees(page, tag, x) {
  await page.waitForFunction(({tag,x}) => window.otherPlayers?.some(p => p.tag === tag && p.x === x), {tag,x}, {timeout:30000});
}

async function main() {
  const browsers = await Promise.all([chromium.launch(launch), chromium.launch(launch)]);
  try {
    const testPage = new URL('credits.html', base);
    const host = await client(browsers[0], testPage, 'IntegrationHost', 2);
    await host.page.getByText('Create a room', {exact:true}).click();
    const invitation = new URL(await host.page.locator('.room-link').inputValue());
    assert.equal(invitation.search, '');
    assert.ok(invitation.hash.startsWith('#room='));
    const guest = await client(browsers[1], invitation, 'IntegrationGuest', 4);
    await guest.page.getByText('Join invited room', {exact:true}).click();
    await Promise.all([sees(host.page,'IntegrationGuest',4), sees(guest.page,'IntegrationHost',2)]);
    await host.page.evaluate(() => {window.roomX = 104;});
    await sees(guest.page, 'IntegrationHost', 104);
    await guest.page.evaluate(() => {
      window.roomSockets[0].close();
      window.roomX = 76;
    });
    await sees(host.page, 'IntegrationGuest', 76);
    const key = new URLSearchParams(invitation.hash.slice(1)).get('room').split('.')[0];
    for (const {publications} of [host, guest]) {
      assert.ok(publications.length >= 2);
      for (const packet of publications) {
        assert.ok(!packet.includes('IntegrationHost') && !packet.includes('IntegrationGuest'));
        assert.ok(!packet.includes('"world"') && !packet.includes(key));
      }
    }
    await guest.page.getByText('Leave room', {exact:true}).click();
    await host.page.waitForFunction(() => window.otherPlayers.length === 0);
    console.log('Two independent browsers exchanged encrypted remote poses, recovered a dropped relay socket and observed departure.');
  } finally {
    await Promise.all(browsers.map(browser => browser.close()));
  }
}
main().catch(error => {console.error(error);process.exitCode = 1;});
