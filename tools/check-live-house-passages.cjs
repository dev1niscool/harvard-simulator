// Optional Playwright integration check against a running game. All walking
// goes through the actual keyboard listeners and the rendered campus scene.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function run(){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  try{
    const page=await browser.newPage({viewport:{width:280,height:220}});
    // Advance the game clock in repeatable intervals. Software-rendered frames
    // can otherwise take longer than an entire walk through a small arch.
    await page.addInitScript(()=>{
      const next=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>{
        if(callback.name!=='tick')return next(callback);
        window.nextGameFrame=callback;return 0;
      };
    });
    // Keep production builds free of debug globals. Read position through the
    // same public engine API as the map, and use it to select named arrivals.
    await page.route('**/src/app.js',async route=>{
      const res=await route.fetch();
      const body=(await res.text()).replace('engine=await enginePromise','engine=window.game=await enginePromise');
      await route.fulfill({response:res,body});
    });
    const url=new URL(process.env.TEST_URL||'http://127.0.0.1:8765/');
    url.searchParams.set('start','kirkland');
    await page.goto(url.href);await page.locator('.play-game').click();
    await page.waitForFunction(()=>document.querySelector('#home').hidden,null,{timeout:120000});
    const arrived=await page.evaluate(async()=>{
      const {landmarkPlaces}=await import('./src/landmark-places.js');
      window.gates=landmarkPlaces;window.frameTime=performance.now();
      return game.viewState();
    });
    async function hold(label,key,seconds,target){
      await page.keyboard.down(key);
      await page.evaluate(seconds=>{
        const frames=Math.ceil(seconds/.4);
        for(let j=0;j<frames;j++)nextGameFrame(frameTime+=1000*seconds/frames);
      },seconds);
      await page.keyboard.up(key);
      const spot=await page.evaluate(()=>game.viewState());
      const error=Math.hypot(spot.x-target[0],spot.z-target[1]);
      assert(error<.9,label+' finished '+error.toFixed(2)+' m from its destination');
    }
    async function leg(label,target,run=false){
      const distance=await page.evaluate(([x,z])=>{
        const {x:ax,z:az,heading}=game.viewState(),dx=x-ax,dz=z-az;
        game.look((Math.atan2(dx,-dz)-heading*Math.PI/180)/.0031,0);
        return Math.hypot(dx,dz);
      },target);
      await page.keyboard.press(run?'2':'1');
      await hold(label,'w',distance/(run?8.4:3.1),target);
    }
    const forward=(s,d)=>[s.x+d*Math.sin(s.heading*Math.PI/180),s.z-d*Math.cos(s.heading*Math.PI/180)];
    await hold('Kirkland start to Dunster Street','w',64/3.1,forward(arrived,64));
    await leg('Dunster Street into Smith Court',[-307,7.95]);
    await leg('Smith Court out onto JFK Street',[-347.4,-17.65],true);
    await leg('JFK Street into Smith Court',[-325.4,-3.56]);
    for(const [id,reach] of [['kirkland-jfk',35],['kirkland-annex',17]]){
      const start=await page.evaluate(id=>{
        game.enter(gates.find(gate=>gate.id===id));frameTime=performance.now();
        return game.viewState();
      },id);
      await hold(id+' forward','w',reach/3.1,forward(start,reach));
      if(id==='kirkland-annex')await hold('Garden back to Dunster sidewalk','s',reach/3.1,[start.x,start.z]);
    }
    const plympton=[-41,46.08],court=[-22.8,54.30];
    await page.evaluate(point=>game.teleportPoint(...point),plympton);
    await leg('Plympton Street into Old Quincy',court);
    await leg('Old Quincy out onto Plympton Street',plympton,true);
    const west=[5.87,170.60],east=[28,178.60];
    await page.evaluate(point=>game.teleportPoint(...point),west);
    await leg('Leverett Library from the west court',east);
    await leg('Leverett Library down to the west court',west,true);
    // Roof footprints conceal these floors from a top-down map. A destination
    // inside the passage must remain in place, including on the sloping treads.
    for(const point of [[-291.2,18.12],[-285,22.2],[-279.2,26],[-277.98,26.78],[-336,-10.45],
      [-31.82,50.225],[16.465,174.43],[24.425,177.3],[25.55,177.71],[-100.575,-13.445]]){
      const drop=await page.evaluate(point=>game.teleportPoint(...point),point);
      assert.deepEqual(drop,point,'Map arrival shifted from the walkable arch floor');
    }
    // Shared walking views close to the JFK jamb use walking shoulder
    // clearance even when the recipient is currently flying.
    const close={x:-334.9544408704522,y:1.80,z:-11.271559889604879,mode:'walk',heading:23,pitch:0};
    const restored=await page.evaluate(spot=>{game.setMode('fly');return game.restoreView(spot)},close);
    assert.deepEqual(restored,[close.x,close.z],'Shared viewpoint beside the JFK jamb');
    const landing={x:91.61,y:-.254,z:-294.42,mode:'walk',heading:283.32,pitch:0};
    const start=await page.evaluate(spot=>game.restoreView(spot),landing);
    assert.deepEqual(start,[landing.x,landing.z],'Start between the Pusey entrance rails');
    await hold('Pusey stair exit to Harvard Yard','w',7.204/3.1,[84.60,-296.08]);
    const sidewalk=await page.evaluate(()=>game.viewState());
    assert(Math.abs(sidewalk.y-1.76)<.04,'Pusey exit must reach the Yard sidewalk elevation');
    console.log('Verified twelve keyboard routes, including the Pusey stairs, ten exact map arrivals and a shared walking view beside the JFK jamb.');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
