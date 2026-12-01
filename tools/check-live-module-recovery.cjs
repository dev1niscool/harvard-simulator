// Run against the built Pages site. This exercises Play through real HTTP module
// failures, including a persistent bundle failure that requires public sources.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.env.TEST_URL||'http://127.0.0.1:8765/');
const launchFiles=['app.js','campus-menu.js','campus-scene.js'];

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    for(const mode of ['normal','one-off','source-fallback']){
      const page=await browser.newPage({viewport:{width:320,height:240}});
      const seen=new Map(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route(url=>url.pathname.endsWith('.js'),async route=>{
        const url=new URL(route.request().url());
        const name=url.pathname.split('/').pop();
        const hits=seen.get(name)||[];
        hits.push(url.href);
        seen.set(name,hits);
        if((mode==='one-off'&&launchFiles.includes(name)&&hits.length===1)||
            (mode==='source-fallback'&&name==='campus-scene.js')){
          await route.fulfill({status:503,contentType:'text/javascript',body:'Temporarily unavailable'});
        }else await route.continue();
      });
      await page.goto(base.href);
      await page.locator('.play-game').click();
      await page.waitForFunction(()=>document.querySelector('#home').hidden,null,{timeout:120000});
      assert(await page.locator('#viewport canvas').isVisible());
      assert.deepEqual(errors,[]);
      if(mode==='source-fallback'){
        assert.equal(seen.get('campus-scene.js').length,2);
        assert.equal(seen.get('walk.js').length,1);
        assert.equal(seen.get('yard-closeup.js').length,1);
      }else{
        assert.deepEqual([...seen.keys()].sort(),[...launchFiles].sort());
        for(const name of launchFiles){
          const urls=seen.get(name);
          assert.equal(urls.length,mode==='one-off'?2:1,name);
          assert.equal(new Set(urls).size,urls.length,'Each retry must have a fresh module URL');
        }
      }
      console.log(mode+': entered the campus after '+[...seen.values()].reduce((count,hits)=>count+hits.length,0)+' JavaScript requests');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
