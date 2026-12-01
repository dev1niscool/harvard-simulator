// Playwright audio test against a running simulator. Set TEST_URL for GitHub Pages.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function check() {
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  try {
    const page=await browser.newPage({viewport:{width:760,height:540}});
    page.setDefaultTimeout(120000);
    const audioFiles=new Set(),errors=[];
    page.on('request',r=>{if(r.url().includes('/assets/sound/'))audioFiles.add(r.url().split('/').pop())});
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.campusPeak=0;
      const originalStart=AudioBufferSourceNode.prototype.start;
      window.soundStarts=[];
      AudioBufferSourceNode.prototype.start=function(...args){
        window.soundStarts.push({duration:this.buffer?.duration,time:this.context.currentTime});
        return originalStart.apply(this,args);
      };
      const processor=`class WalkMeter extends AudioWorkletProcessor {
        process(inputs) {
          const samples=inputs[0]?.[0];if(!samples || this.reported)return true;
          let peak=0;for(const sample of samples)peak=Math.max(peak,Math.abs(sample));
          if(peak>.005){this.reported=true;this.port.postMessage(peak)}
          return true;
        }
      } registerProcessor('walk-output-meter',WalkMeter);`;
      // Meter the actual final output without changing the route to the speakers.
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(...args) {
        const result=connect.apply(this,args);
        if(args[0]===this.context.destination){
          const meter=this.context.createAnalyser();
          connect.call(this,meter);window.campusMeter=meter;
          // Meter on the render thread. Software WebGL can stall the main thread
          // until a short transient has already died away.
          const context=this.context,url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));
          context.audioWorklet.addModule(url).then(()=>{
            const node=new AudioWorkletNode(context,'walk-output-meter');
            node.port.onmessage=e=>{window.campusPeak=Math.max(window.campusPeak,e.data)};
            connect.call(this,node);connect.call(node,context.destination);
            window.campusWorklet=node;
          }).finally(()=>URL.revokeObjectURL(url));
        }
        return result;
      };
    });
    const base=process.env.TEST_URL || 'http://127.0.0.1:8765/';
    await page.goto(base+'?start=yard');
    await page.locator('.play-game').click();
    await page.waitForFunction(()=>document.querySelector('#home').hidden);
    await page.locator('#mode-toggle').click();
    assert.equal(await page.locator('#campus-sound').getAttribute('aria-pressed'),'false');
    assert.equal(await page.evaluate(()=>!!window.campusMeter),false);
    assert.equal(audioFiles.size,0);
    await page.getByRole('button',{name:'Hear Memorial Church bell'}).click();
    await page.waitForFunction(()=>window.campusPeak>.005 && window.soundStarts.some(s=>Math.abs(s.duration-8.5)<.08),null,{polling:100,timeout:45000}).catch(async error=>{
      const state=await page.evaluate(()=>({state:window.campusMeter?.context.state,active:document.visibilityState,
        worklet:!!window.campusWorklet,peak:window.campusPeak,starts:window.soundStarts,
        dialog:document.querySelector('#panel')?.open,focus:document.activeElement.id}));
      throw Error(error.message+' '+JSON.stringify({state,files:[...audioFiles],errors}));
    });
    assert.ok(audioFiles.has('memorial-bell.mp3'));
    await page.locator('#mode-toggle').click();
    await page.waitForFunction(()=>window.campusMeter.context.state==='suspended');
    assert.equal(await page.locator('#campus-sound').getAttribute('aria-pressed'),'true');
    await page.locator('#close').click();
    await page.keyboard.press('m');
    const dest=page.getByLabel('Starting location');
    await dest.selectOption('lowell');await page.locator('#map-go').click();
    await page.waitForFunction(()=>!document.querySelector('#panel').open);
    await page.waitForFunction(()=>document.querySelector('#here').textContent.includes('Lowell'));
    // Wait for the spatial listener tick after a map jump.
    await page.waitForTimeout(800);
    await page.locator('#mode-toggle').click();
    const peal=page.waitForResponse(r=>r.url().endsWith('/lowell-peal.mp3'));
    await page.getByRole('button',{name:'Hear Lowell House bells'}).click();
    assert.equal((await peal).status(),200);
    await page.keyboard.press('m');
    const street=page.waitForResponse(r=>r.url().endsWith('/harvard-square.mp3'));
    await page.getByLabel('Starting location').selectOption('kiosk');
    await page.locator('#map-go').click();
    assert.equal((await street).status(),200);
    await page.locator('#mode-toggle').click();
    await page.locator('#campus-sound').click();
    assert.equal(await page.locator('#campus-sound').getAttribute('aria-pressed'),'false');
    await page.locator('#close').click();
    await page.waitForFunction(()=>window.campusMeter.context.state==='suspended');
    assert.deepEqual(errors,[]);
    console.log('Verified silent default, audible church output, opt-in, menu suspension, Lowell and Harvard Square placement, and mute.');
  } finally {await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
