// Capture identical, HUD-free perspectives for a web/Blender comparison.
// Serve the built Pages directory locally before running this optional check.
const {chromium} = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  const [base, out] = process.argv.slice(2);
  if (!base || !out) throw Error('Usage: node reference-views.cjs <website URL> <output directory>');
  const {places} = await import('../../src/places.js');
  const {quadPlaces} = await import('../../src/quad-places.js');
  const {yardPlaces} = await import('../../src/yard-guide.js');
  const {localPoint} = await import('../../src/navigation.js');
  const ids = ['yard', 'widener-library', 'kirkland', 'mather', 'pforzheimer'];
  const views = ids.map(id => {
    const place = [...places,...quadPlaces,...yardPlaces].find(p=>p.id===id);
    const [x,z]=localPoint(place);
    return {id,name:place.name,x,z,heading:place.heading,pitch:place.pitch,y:1.76,mode:'walk'};
  });
  views.push({id:'el-jefes-jfk',name:'El Jefe’s on JFK Street',x:-229.61,y:1.76,z:-227.92,heading:319.2624,pitch:8,mode:'walk'});
  // A fixed aerial view spanning the river, Harvard Square and the Yard.
  views.push({id:'river-to-yard',name:'Charles River to Harvard Yard',x:-413,y:245,z:396,heading:31,pitch:-26,mode:'fly'});
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try {
    const page=await browser.newPage({viewport:{width:960,height:540}});
    const faults=[];
    page.on('pageerror', e=>faults.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('harvard-player-v2',JSON.stringify({people:false,dusk:false,liveTime:false})));
    await page.route('**/src/app.js',async route=>{
      const response=await route.fetch(), src=await response.text();
      const script=src.replace('engine=await enginePromise','engine=window.mapEvidence=await enginePromise');
      if (src===script) throw Error('Simulation entry point changed');
      await route.fulfill({response,body:script});
    });
    await page.goto(new URL('?start=yard&play=1&camera=first&light=day',base).href);
    await page.waitForFunction(()=>window.mapEvidence && document.querySelector('#home').hidden,null,{timeout:180000});
    await page.keyboard.press('p');
    await page.addStyleTag({content:'#show-hud{visibility:hidden!important}'});
    const records=[];
    for(const view of views) {
      const actual=await page.evaluate(v=>{
        const game=window.mapEvidence;
        game.restoreView(v);
        return {...game.viewState(),verticalFov:game.setFov()};
      },view);
      await page.waitForFunction(()=>{const c=document.querySelector('#viewport canvas');return c.width>=c.clientWidth*.98},null,{timeout:60000});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.screenshot({path:path.join(out,view.id+'.jpg'),quality:91});
      records.push({id:view.id,name:view.name,...actual,aspect:960/540});
    }
    if(faults.length)throw Error(faults.join('\n'));
    await fs.writeFile(path.join(out,'reference-views.json'),JSON.stringify(records,null,2));
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
