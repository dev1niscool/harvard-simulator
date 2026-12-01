// Start a static server before running this optional Chromium/Playwright check.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
  const base=new URL(process.env.TEST_URL||'http://127.0.0.1:8775/');
  const entry=new URL('research/architecture.html',base);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:720,height:450},ignoreHTTPSErrors:true});
    page.setDefaultTimeout(180000);
    await page.goto(entry.href+'#campus/university-hall');
    await page.waitForFunction(()=>document.querySelector('#location').value==='university-hall');
    const records=await page.evaluate(async()=>await (await fetch('campus-elevations.json')).json());
    assert.equal(await page.locator('#location option').count(),41);
    const links=[];
    for(const view of records){
      await page.locator('#location').selectOption(view.id);
      await page.waitForFunction(id=>location.hash==='#campus/'+id&&document.querySelector('#model').src.endsWith('/'+id+'.webp'),view.id);
      await page.locator('#photo,#model').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
      const href=await page.locator('#play').getAttribute('href');
      const target=new URL(href,entry);
      const values=target.searchParams.get('spot').split(',');
      assert.equal(target.searchParams.get('start'),view.id);
      assert.deepEqual(values.slice(0,5).map(Number),view.pose);
      assert.equal(values[5],view.mode||'walk');
      assert.equal(target.searchParams.get('play'),'1');
      links.push(target.href);
    }
    await page.goto(entry.href+'#kirkland');
    await page.waitForFunction(()=>document.querySelector('#collection').value==='archive'&&document.querySelector('#location').value==='kirkland');
    assert.equal(await page.locator('#location option').count(),16);
    await page.locator('#collection').selectOption('campus');
    await page.waitForFunction(()=>document.querySelector('#location').value==='university-hall');
    await page.setViewportSize({width:390,height:720});
    const stacked=await page.evaluate(()=>{
      const [photo,model]=Array.from(document.querySelectorAll('figure'),figure=>figure.getBoundingClientRect());
      return document.documentElement.scrollWidth<=innerWidth&&model.top>=photo.bottom;
    });
    assert(stacked,'A narrow display must stack the comparisons and keep both selectors within the viewport');
    await page.setViewportSize({width:720,height:450});
    await page.route('**/src/app.js',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('engine=await enginePromise','engine=window.testGame=await enginePromise');
      await route.fulfill({response,body});
    });
    await page.goto(links[0]);
    await page.waitForFunction(()=>window.testGame&&document.querySelector('#home').hidden);
    const entryPose=await page.evaluate(()=>testGame.viewState());
    const [x,z,heading,pitch,y]=records[0].pose;
    assert(Math.hypot(entryPose.x-x,entryPose.y-y,entryPose.z-z)<.12,'Opening a gallery link must spawn at the pictured viewpoint');
    assert(Math.abs(((entryPose.heading-heading+540)%360)-180)<.05&&Math.abs(entryPose.pitch-pitch)<.05,'Opening a gallery link must preserve the camera angles');
    // Apply the coordinates embedded by every gallery link through the same
    // public shared-view entry the game uses when a visitor opens that URL.
    const mismatches=await page.evaluate(async links=>{
      const {readLocation}=await import('./src/preferences.js');
      const mismatches=[];
      for(const link of links){
        const search=new URL(link).searchParams;
        const wanted=readLocation(search);
        testGame.restoreView(wanted);
        const actual=testGame.viewState();
        if(Math.hypot(actual.x-wanted.x,actual.z-wanted.z,actual.y-wanted.y)>.12||
          Math.abs(actual.pitch-wanted.pitch)>.05||Math.abs(((actual.heading-wanted.heading+540)%360)-180)>.05||actual.mode!==wanted.mode)mismatches.push([search.get('start'),actual]);
      }
      return mismatches;
    },links);
    assert.deepEqual(mismatches,[],'Gallery positions must survive the production collision and shared-view checks');
    console.log('Verified both collections, 82 loaded comparison images and 41 playable exterior cameras.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
