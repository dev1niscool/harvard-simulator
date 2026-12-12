// Start a static server before running this optional Chromium/Playwright check.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

function canonical(url){
  const path=new URL(url);path.searchParams.delete('gallery-retry');return path.href;
}

(async()=>{
  const base=new URL(process.env.TEST_URL||'http://127.0.0.1:8775/');
  const entry=new URL('research/architecture.html',base);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:720,height:450},ignoreHTTPSErrors:true});
    const imageResponses=new Map();
    page.on('response',response=>{
      if(response.request().resourceType()==='image')imageResponses.set(canonical(response.url()),'HTTP '+response.status()+' '+response.url());
    });
    page.on('requestfailed',request=>{
      if(request.resourceType()==='image')imageResponses.set(canonical(request.url()),(request.failure()?.errorText||'request failed')+' '+request.url());
    });
    page.setDefaultTimeout(180000);
    await page.goto(entry.href+'#campus/university-hall');
    await page.waitForFunction(()=>document.querySelector('#location').value==='university-hall');
    const records=await page.evaluate(async()=>await (await fetch('campus-elevations.json')).json());
    assert.equal(await page.locator('#location option').count(),41);
    const links=[];
    for(const view of records){
      const expected={
        photo:new URL('../'+view.photo,entry).href,
        model:new URL('campus-elevations/'+view.id+'.webp',entry).href
      };
      await page.locator('#location').selectOption(view.id);
      try{
        await page.waitForFunction(({id,expected})=>location.hash==='#campus/'+id&&
          Object.entries(expected).every(([key,url])=>{
            const image=document.getElementById(key);
            const current=new URL(image.src);current.searchParams.delete('gallery-retry');
            return current.href===url&&['ready','error'].includes(image.dataset.state);
          }),{id:view.id,expected},{timeout:30000});
      }catch(error){
        const status=Object.entries(expected).map(([key,url])=>`${key} ${url} (${imageResponses.get(url)||'no image response'})`);
        throw Error(`${view.place} (${view.id}) did not load the selected images: ${status.join(', ')}. ${error.message}`);
      }
      const failures=await page.evaluate(async expected=>{
        const results=await Promise.all(Object.entries(expected).map(async ([key,url])=>{
          const image=document.getElementById(key);
          try{
            await image.decode();
            const decoded=new URL(image.currentSrc);decoded.searchParams.delete('gallery-retry');
            if(decoded.href!==url||!image.naturalWidth||image.dataset.state!=='ready')throw Error('Unexpected decoded image '+image.currentSrc);
          }catch(error){return {key,url,reason:error.name+': '+error.message}}
        }));
        return results.filter(Boolean);
      },expected);
      for(const {key,url,reason} of failures){
        assert.fail(`${view.place} (${view.id}), ${key} image ${url}: ${reason} (${imageResponses.get(url)||'no image response'})`);
      }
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
    await page.addInitScript(()=>{
      // Watch the entire transition so a slow first render cannot hide an
      // incorrect title that disappears after the welcome animation.
      window.arrivalShown=false;
      new MutationObserver(records=>{
        if(records.some(r=>r.target.id==='arrival'&&r.target.classList.contains('show')))window.arrivalShown=true;
      }).observe(document,{attributes:true,attributeFilter:['class'],subtree:true});
    });
    await page.goto(links[0]);
    await page.waitForFunction(()=>window.testGame&&document.querySelector('#home').hidden);
    const entryPose=await page.evaluate(()=>testGame.viewState());
    assert.equal(await page.evaluate(()=>window.arrivalShown),false,
      'Shared photo viewpoints should open without the nearest unrelated start covering the view');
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
