// Serve the Pages build at /harvard-simulator/ and set TEST_URL to that URL,
// or use the published project URL to check the deployment for this checkout.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = new URL(process.env.TEST_URL || 'http://127.0.0.1:8775/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const entry = new URL('stats.html', base);
const numberIn = text => Number(text.replace(/[^\d]/g, ''));
const photos = require('../research/stats-photos.json');
const references = require('../research/stats-references.json');
const guide = require('../research/photo-guide.json');
const photoCounts = new Map(photos.sources.map(record => [record.url,record.files]));
const recordCounts = new Map(references.sources.map(record => [record.url,record.ledgers.length]));

async function headlineCounts() {
  const {presentTree} = await import('../src/canopy.js');
  const {squareReplacement} = await import('../src/square-landmarks.js');
  const world = require('../assets/world.json');
  const scans = require('../research/stats-surveys.json');
  const laser = scans.sections.flatMap(section => section.rows).find(row => row.id === 'lidar-returns');
  assert(laser, 'The survey inventory must identify the clipped LiDAR return count');
  const measured = world.buildings.filter(building =>
    building.ring?.length >= 3 && !squareReplacement(building.id) &&
    !['424-2','318-8','438-8','999-559'].includes(building.id));
  return {
    photos: new Set(Object.values(guide).flatMap(place => place.photos.map(photo => photo.file))).size,
    lidar: laser.value,
    buildings: new Set(measured.flatMap(building => building.meshes || [])).size,
    trees: world.treeData.filter(record => presentTree(record)).length
  };
}

async function enterFrom(page, url) {
  await page.goto(url.href, {waitUntil:'domcontentloaded'});
  const link = page.locator('a[href$="stats.html"]').first();
  await link.waitFor({state:'visible'});
  assert.equal(new URL(await link.getAttribute('href'), page.url()).href, entry.href);
  await link.click();
  await page.waitForURL(entry.href);
}

async function checkDirectory(page, mobile) {
  await page.locator('#source-directory').scrollIntoViewIfNeeded();
  const search = page.locator('#source-search');
  const filter = page.locator('#source-kind');
  const status = page.locator('#source-status');
  const next = page.locator('#source-next');
  const previous = page.locator('#source-prev');
  const firstLink = page.locator('#source-results tbody tr a[href]').first();
  await firstLink.waitFor();
  const original = await firstLink.getAttribute('href');
  const firstStatus = await status.innerText();
  const measuredSources = await page.locator('[data-source-url]').evaluateAll(elements =>
    elements.map(element => element.dataset.sourceUrl).filter(url => /^https?:\/\//i.test(url)));
  const expectedUrls = new Set([...photoCounts.keys(),...recordCounts.keys(),...measuredSources]);
  assert.equal(numberIn(firstStatus.match(/of (.+) sources/)[1]),expectedUrls.size);
  const firstRow = page.locator('#source-results tbody tr').first();
  assert.equal(numberIn(await firstRow.locator('td').nth(1).innerText()),photoCounts.get(original) || 0);
  assert.equal(numberIn(await firstRow.locator('td').nth(2).innerText()),recordCounts.get(original) || 0);
  const photoButton = firstRow.locator('td:nth-child(2) button[aria-expanded]');
  await photoButton.click();
  const photoPanel = page.locator('#source-results tr.photo-detail');
  const files = photoPanel.locator('li a[href]');
  await photoPanel.waitFor({state:'visible'});
  assert.equal(await files.count(),12);
  await photoPanel.getByRole('button',{name:/show more/i}).click();
  assert.equal(await files.count(),36);
  const linkedFiles = await files.evaluateAll(links => links.map(link => link.href));
  const sourceFiles = new Set(Object.values(guide).flatMap(place => place.photos)
    .filter(photo => photo.source === original).map(photo => new URL(photo.file,entry).href));
  assert.equal(new Set(linkedFiles).size,linkedFiles.length);
  assert(linkedFiles.every(url => sourceFiles.has(url)),'Expanded photo links must belong to the selected original source');
  const imageWidth = await page.evaluate(async url => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image.naturalWidth;
  },linkedFiles[0]);
  assert(imageWidth>0,'The linked file must decode as an actual project image');
  const citation = firstRow.locator('td:nth-child(3) button[aria-expanded]');
  const expectedLinks = numberIn(await citation.innerText());
  await citation.click();
  assert.equal(await photoPanel.count(),0);
  assert.equal(await photoButton.getAttribute('aria-expanded'),'false');
  const expanded = page.locator('#source-results tr.citation-detail');
  assert.equal(await expanded.locator('a[href]').count(),expectedLinks);
  await citation.click();
  assert.equal(await expanded.count(),0);
  assert(await previous.isDisabled(), 'The first page must disable Previous');
  assert(await next.isEnabled(), 'The source directory needs another page');
  if (mobile) await next.tap();
  else { await next.focus(); await page.keyboard.press('Enter'); }
  await page.waitForFunction(before => document.querySelector('#source-results tbody tr a[href]')?.getAttribute('href') !== before, original);
  assert(await previous.isEnabled());
  await previous.click();
  await page.waitForFunction(before => document.querySelector('#source-results tbody tr a[href]')?.getAttribute('href') === before, original);

  await filter.selectOption('photos');
  await search.fill('KartaView');
  await page.waitForFunction(() => {
    const row = document.querySelector('#source-results tbody tr');
    return row && [...row.querySelectorAll('a')].some(link => /kartaview/i.test(link.href));
  });
  const source = await page.locator('#source-results tbody a[href*="kartaview.org"]').first().getAttribute('href');
  assert(new URL(source,entry).hostname.includes('kartaview'), source);
  await search.fill(source);
  await page.waitForFunction(url => [...document.querySelectorAll('#source-results tbody tr a[href]')]
    .some(link => link.getAttribute('href') === url), source);
  await search.fill('no-such-source-zxqy98483');
  await page.waitForFunction(() => !document.querySelector('#source-results tbody tr a[href]'));
  assert(await next.isDisabled());
  assert(await previous.isDisabled());
  assert.match(await status.innerText(), /\b0\b|no\s+(matching|results|sources)/i);
  await search.fill('');
  await filter.selectOption({index:0});
  await page.waitForFunction(before => document.querySelector('#source-status').textContent.trim() === before, firstStatus.trim());
  assert.equal(await firstLink.getAttribute('href'),original);
}

async function checkScreen(browser, expected, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? {width:390,height:844} : {width:1280,height:820},
    hasTouch:mobile, isMobile:mobile, ignoreHTTPSErrors:true
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await enterFrom(page, mobile ? new URL('credits.html',base) : base);
    for (const [id,count] of Object.entries(expected)) {
      const metric = page.locator(`#headline-metrics [data-metric="${id}"] strong`);
      await metric.waitFor();
      assert.equal(numberIn(await metric.innerText()), count, 'Wrong displayed total for '+id);
    }
    const publishers = page.locator('#photo-publishers');
    if (!await publishers.evaluate(element => element.open)) await publishers.locator('summary').click();
    const tableRows = page.locator('#photo-hosts tbody tr');
    await tableRows.first().waitFor();
    assert.match(await page.locator('#photo-hosts').innerText(), /KartaView/i);
    assert.equal(await tableRows.count(), photos.hosts.length);
    const creators = page.locator('#photo-creators');
    if (!await creators.evaluate(element => element.open)) await creators.locator('summary').click();
    const credits = await creators.innerText();
    assert.match(credits,/Daderot/i);
    assert.match(credits,/Stephanie Mitchell/i);
    await checkDirectory(page, mobile);
    const photographer = creators.locator('[data-creator="Daderot"]');
    const byline = photos.credits.find(record => record.label === 'Daderot');
    assert.equal(numberIn(await photographer.locator('xpath=ancestor::tr').locator('td').last().innerText()),byline.files);
    await photographer.click();
    const creditedUrls = new Set(photos.sources.filter(source => source.credits.includes('Daderot')).map(source => source.url));
    await page.waitForFunction(() => document.getElementById('source-search').value === 'Daderot');
    const resultUrls = await page.locator('#source-results tbody tr td:first-child a:first-child').evaluateAll(links => links.map(link => link.getAttribute('href')));
    assert(resultUrls.length && resultUrls.every(url => creditedUrls.has(url)),'Each byline result must match an actual photo credit');
    const layout = await page.evaluate(() => {
      const input = document.getElementById('source-search').getBoundingClientRect();
      const select = document.getElementById('source-kind').getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth &&
        [input,select].every(box => box.left >= 0 && box.right <= innerWidth + 1);
    });
    assert(layout,'Keep document and directory controls inside the viewport');
    assert.deepEqual(errors,[]);
    console.log('Verified source totals, photo publishers, source and URL search, pagination, empty results and navigation on '+(mobile?'mobile.':'desktop.'));
  } finally { await context.close(); }
}

async function checkInterruptedDirectory(browser, expectedPhotos) {
  const page = await browser.newPage({ignoreHTTPSErrors:true});
  try {
    // A mobile connection can interrupt the separate bibliography download.
    await page.route('**/research/stats-references.json',route => route.abort(),{times:1});
    await page.goto(entry.href);
    const retry = page.locator('#retry-directory');
    await retry.waitFor({state:'visible'});
    assert.equal(numberIn(await page.locator('[data-metric="photos"] strong').innerText()),expectedPhotos);
    await retry.click();
    await page.locator('#source-results tbody tr a[href]').first().waitFor();
    assert.equal(await retry.isVisible(),false);
    console.log('Verified that the static figures stay readable during a directory interruption and the retry restores the source list.');
  } finally { await page.close(); }
}

(async () => {
  const counts = await headlineCounts();
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    await checkScreen(browser, counts, false);
    await checkScreen(browser, counts, true);
    await checkInterruptedDirectory(browser,counts.photos);
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
