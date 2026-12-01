// Run against a local static server, e.g. TEST_URL=http://127.0.0.1:8775/.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const entry = new URL('research/lidar.html', process.env.TEST_URL || 'http://127.0.0.1:8775/');
const gamePose = values => ({
  x: values[0], z: values[1], heading: values[2], pitch: values[3], y: values[4], mode: 'fly'
});

async function checkChart(context, mobile) {
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {if (r.status() >= 400 && new URL(r.url()).origin === entry.origin) errors.push(r.status()+' '+r.url());});
  // Observe the actual draw, including image decoding. An HTTP 200 for the
  // JPEG or WebP alone would miss accidentally painting the previous roof.
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      const result = original.call(this, image, ...args);
      if (this.canvas.id === 'plan') this.canvas.dataset.aerialSource = image.currentSrc;
      return result;
    };
  });
  await page.goto(entry.href);
  await page.locator('#inspector').waitFor();
  const catalog = await page.evaluate(async () => (await fetch('lidar-sections/index.json')).json());
  assert.equal(await page.locator('#site option').count(), catalog.sites.length);
  const links = new Map();
  const components = new Set();
  let openPart = '', openSite = '';
  for (const site of catalog.sites) {
    await page.locator('#site').selectOption(site.id);
    await page.waitForFunction(id => location.hash === '#'+id || (!location.hash && document.querySelector('#site').value === id), site.id);
    assert.equal(await page.locator('#part option').count(), site.parts.length, site.id);
    const visit = new URL(await page.locator('#play').getAttribute('href'), entry);
    assert.equal(visit.searchParams.get('start'), site.id);
    assert.equal(new URL(await page.locator('#photo').getAttribute('href'),entry).hash,'#campus/'+site.id);
    assert.equal(await page.locator('#part-label').isVisible(), site.parts.length>1);
    if (!site.parts.length) {
      assert.equal(site.id, 'pusey-library');
      assert.match(await page.locator('#status').innerText(), /underground/i);
      assert(await page.locator('#fly').isHidden());
      assert(await page.locator('#inspector').isHidden());
      continue;
    }
    for (const id of site.parts) {
      if (site.parts.length>1) await page.locator('#part').selectOption(id);
      await page.waitForFunction(id => !document.querySelector('#inspector').hidden &&
        document.querySelector('#part').value === id && document.querySelector('#summary').textContent.includes('record '+id+'.'),id);
      const part = catalog.parts[id];
      assert(part.samples && part.returns >= part.samples, id);
      const fly = new URL(await page.locator('#fly').getAttribute('href'), entry);
      assert.equal(fly.searchParams.get('start'), site.id);
      assert.equal(fly.searchParams.get('play'),'1');
      const spot = fly.searchParams.get('spot').split(',');
      assert.equal(spot.pop(),'fly');
      assert.deepEqual(spot.map(Number),part.flight,site.id+' '+id);
      links.set(site.id+'/'+id,fly.href);
      components.add(id);

      await page.locator('#direction').selectOption('east');
      const plan=page.locator('#plan'), size=await plan.boundingBox();
      const move={position:{x:Math.round(size.width*.3),y:Math.round(size.height*.26)}};
      if(mobile) await plan.tap(move); else await plan.click(move);
      assert.notEqual(await page.locator('#cut').inputValue(),'500',id+' plan input');
      await page.locator('#direction').selectOption('south');
      // Read the same released binary independently of the chart's render
      // state and check the exact pairs reported after changing the cut.
      const count=await page.evaluate(async id=>{
        const input=document.getElementById('cut'); input.value='630';input.dispatchEvent(new Event('input',{bubbles:true}));
        const pairs=new DataView(await (await fetch('lidar-sections/'+id+'.bin')).arrayBuffer());
        const xs=[];for(let i=0;i<pairs.byteLength;i+=8)xs.push(pairs.getInt16(i,true)/10);
        const minimum=Math.min(...xs),extent=Math.max(...xs)-minimum;
        const half=Math.max(1.25,Math.min(2.75,extent*.035)),at=minimum+.63*extent;
        return xs.filter(x=>Math.abs(x-at)<=half).length;
      },id);
      const summary=await page.locator('#summary').innerText();
      assert.equal(summary.startsWith(count?count.toLocaleString('en-US')+' displayed pairs':'No displayed building returns'),true,site.id+'/'+id+' '+summary);

      const before=await plan.evaluate(el=>el.toDataURL());
      await plan.evaluate(el=>{delete el.dataset.aerialSource;});
      await page.locator('#aerial').check();
      const aerial=new URL(part.aerial[0],entry).href;
      await page.waitForFunction(src=>document.querySelector('#plan').dataset.aerialSource===src,aerial);
      assert.notEqual(await plan.evaluate(el=>el.toDataURL()),before,id+' painted overhead photograph');
      await page.locator('#aerial').uncheck();
      assert.equal(await plan.evaluate(el=>el.toDataURL()),before,id+' removing aerial restores the plan');

      const layout=await page.evaluate(()=>{
        const a=document.getElementById('plan').getBoundingClientRect(),b=document.getElementById('section').getBoundingClientRect();
        return{fits:document.documentElement.scrollWidth<=innerWidth,stacked:b.top>=a.bottom};
      });
      assert(layout.fits&&layout.stacked===mobile,JSON.stringify({site:site.id,id,mobile,layout}));
      openPart=id;openSite=site.id;
    }
  }
  assert.equal(components.size,Object.keys(catalog.parts).length);
  return {page,links,errors,openPart,openSite,catalog};
}
async function checkFlights({page,links,errors,openPart,openSite,catalog}) {
  page.setDefaultTimeout(180000);
  // Publish the existing engine reference to the test harness for checking
  // the final camera after the normal shared-link parser and collisions.
  await page.route('**/src/app.js',async route=>{
    const response=await route.fetch(),body=await response.text();
    await route.fulfill({response,body:body.replace('engine=await enginePromise','engine=window.testGame=await enginePromise')});
  });
  await page.locator('#fly').click();
  await page.waitForFunction(()=>window.testGame&&document.querySelector('#home').hidden);
  assert.equal(new URL(page.url()).searchParams.get('start'),openSite);
  const expected=gamePose(catalog.parts[openPart].flight);
  const state=await page.evaluate(()=>window.testGame.viewState());
  assert(Math.hypot(expected.x-state.x,expected.y-state.y,expected.z-state.z)<.13&&state.mode==='fly',JSON.stringify({openPart,expected,state}));
  const failures=await page.evaluate(async links=>{
    const {readLocation}=await import('./src/preferences.js'),failed=[];
    for(const [id,url] of links){
      const expected=readLocation(new URL(url).searchParams);
      testGame.restoreView(expected);
      const {x,z,heading,pitch,y,mode}=testGame.viewState();
      if(Math.hypot(x-expected.x,z-expected.z,y-expected.y)>.13||mode!=='fly'||
        Math.abs((heading-expected.heading+540)%360-180)>.05||Math.abs(pitch-expected.pitch)>.05)failed.push({id,expected,actual:{x,z,heading,pitch,y,mode}});
    }
    return failed;
  },[...links]);
  assert.deepEqual(failures,[],'Every roof link must retain its requested aerial camera in the walk');
  assert.deepEqual(errors,[]);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const mobile of [false,true]){
      const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1100,height:740},isMobile:mobile,hasTouch:mobile,locale:'en-US'});
      try{
        const result=await checkChart(context,mobile);
        await checkFlights(result);
        console.log('Verified '+result.catalog.sites.length+' locations, '+Object.keys(result.catalog.parts).length+' aerial images, and '+result.links.size+' site/building flight links on '+(mobile?'mobile':'desktop')+'.');
      }finally{await context.close();}
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
