// Start a static server before running this optional gallery network regression.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const studies=require('../research/campus-elevations.json');

(async()=>{
  const base=new URL(process.env.TEST_URL||'http://127.0.0.1:8775/');
  const entry=new URL('research/architecture.html',base);
  const view=studies.find(row=>row.id==='lionel-hall');
  const photo=new URL(view.photo,base),model=new URL('campus-elevations/'+view.id+'.webp',entry);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage();
    let photos=0,models=0;
    await page.route(url=>url.pathname===photo.pathname,route=>{
      ++photos;
      if(photos===1)return route.fulfill({status:503,body:'Temporary failure'});
      return route.fulfill({path:path.join(__dirname,'..',view.photo)});
    });
    await page.route(url=>url.pathname===model.pathname,route=>{
      ++models;
      return route.fulfill({status:404,body:'Missing simulator image'});
    });
    await page.goto(entry.href+'#campus/'+view.id);
    await page.locator('#photo[data-state=ready]').waitFor();
    await page.locator('#model-error').waitFor();
    assert.equal(photos,2,'A one-off 503 must recover on the second request');
    assert.equal(models,3,'A permanent 404 must stop after three requests');
    assert.equal(await page.locator('#model').getAttribute('data-state'),'error');
    assert(await page.locator('#photo').evaluate(image=>image.naturalWidth>0));
    assert(await page.locator('#photo-error').isHidden());
    assert.equal(await page.locator('#original-image').getAttribute('href'),photo.href);

    // Schedule another retry, then leave this view before its timer fires.
    const select=page.locator('#location');
    await select.selectOption('university-hall');
    await page.locator('#model[data-state=ready]').waitFor();
    await select.selectOption(view.id);
    await page.locator('#model[data-state=retrying]').waitFor();
    const attemptsBeforeLeaving=models;
    await select.selectOption('harvard-hall');
    await page.locator('#model[data-state=ready]').waitFor();
    await page.waitForTimeout(550);
    assert.equal(models,attemptsBeforeLeaving,'A previous view must not restart its image request');
    assert.equal(await page.locator('#model').evaluate(image=>new URL(image.currentSrc).pathname),new URL('campus-elevations/harvard-hall.webp',entry).pathname);
    assert(await page.locator('#model-error').isHidden());
    console.log('Verified recovery after one 503, exactly three attempts for a persistent 404, and cancellation on a rapid viewpoint switch.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
