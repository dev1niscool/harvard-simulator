// Exercise both ends of the full-page room transition on a subpath deployment.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function run(){
  const base=(process.env.TEST_URL||'http://localhost:3000/').replace(/\/?$/,'/');
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  });
  try{
    const page=await browser.newPage({viewport:{width:900,height:580}});
    page.setDefaultTimeout(120000);
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(base+'?start=memorial-hall&play=1&light=day&camera=first',{waitUntil:'domcontentloaded'});
    const entry=page.getByRole('link',{name:'Enter Annenberg dining hall'});
    await entry.click();
    await page.waitForURL('**/research/annenberg.html?**');
    const spot=new URL(page.url()).searchParams.get('spot');
    assert(spot && Math.abs(Number(spot.split(',')[0])-162)<1,'lost the exterior entrance position');
    const gallery=page.getByRole('button',{name:'Gallery view'});
    await gallery.click();assert.equal(await gallery.getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'Dining floor'}).click();
    const back=page.locator('#back-to-campus');
    assert.equal(new URL(await back.getAttribute('href')).searchParams.get('spot'),spot);
    await back.click();await entry.waitFor({state:'visible'});
    await page.goto(base+'?guide=Science%20Center',{waitUntil:'domcontentloaded'});
    const science=page.locator('.guide-list details').filter({has:page.locator('summary',{hasText:/^Science Center$/})});
    await page.waitForFunction(()=>[...document.querySelectorAll('.guide-list details')]
      .some(d=>d.querySelector('summary')?.textContent==='Science Center'&&d.querySelector('small')?.textContent.includes('photograph')));
    if(!await science.evaluate(details=>details.open))await science.locator('summary').click();
    assert(await science.locator('.reference-gallery img').count()>0,'Science Center has no playable field-guide references');
    const study=science.getByRole('link',{name:'Architecture study'});
    await study.click();await page.getByRole('heading',{name:/^Science Center$/}).waitFor();
    assert.equal(new URL(page.url()).hash,'#science-center');
    assert.deepEqual(errors,[]);
    console.log('Verified Memorial Hall → dining floor → gallery → original outdoor position, plus the Science Center photo guide and study.');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
