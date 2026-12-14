// Run against an unmodified source or Pages server with Playwright installed.
// TEST_URL=http://127.0.0.1:8049/ node tools/check-live-lampoon.cjs
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.env.TEST_URL||'http://127.0.0.1:8049/'
const timeout=120000

async function test(browser,layout,door,touch){
  const front=door==='front',place=front?'Freedom Square':'Bow Street'
  const start=front?[-4,3.17,0]:[3.16,1.76,-4]
  const [x,y,z]=layout.castlePoint(...start)
  const url=new URL(base)
  url.search=new URLSearchParams({play:1,camera:'first',light:'day',spot:[x,z,front?112.5:202.5,0,y,'walk'].join(',')})
  const context=await browser.newContext({
    viewport:touch?{width:390,height:740}:{width:720,height:460},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
    permissions:['clipboard-read','clipboard-write']
  })
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&/THREE.WebGLProgram|Shader Error/.test(m.text()))errors.push(m.text())})
  page.setDefaultTimeout(timeout)
  const button=page.locator('#castle-door')
  const state=inside=>page.waitForFunction(({inside,place})=>{
    const prompt=document.querySelector('#castle-door')
    return document.querySelector('#walk:not(.booting):not([hidden])')&&
      document.querySelector('#walk').classList.contains('in-castle')===inside&&
      !prompt.hidden&&prompt.querySelector('strong').textContent===(inside?'Exit to '+place:'Enter Lampoon Castle')&&
      prompt.querySelector('small').textContent===(inside?'Lampoon Castle':place)
  },{inside,place})
  // Use the same map link a visitor gets. It encodes the eye in campus
  // coordinates to one decimal place, including the scale conversion indoors.
  async function location(inside){
    await page.locator('.mini-wrap').click()
    await page.locator('#copy-spot').click()
    await page.getByText('Link copied.',{exact:true}).waitFor()
    const href=await page.evaluate(()=>navigator.clipboard.readText())
    const [x,z,heading,,height,mode]=new URL(href).searchParams.get('spot').split(',')
    const [u,v]=layout.castleLocal(+x,+z)
    await page.locator('#close').click()
    await page.locator('dialog[open]').waitFor({state:'hidden'})
    const expected=inside?(front?[-1.95,-.081]:[3.16,-1.41]):(front?[-3.99,0]:[3.16,-3.66])
    assert.equal(layout.inCastle(+x,+z),inside)
    assert(Math.hypot(u-expected[0],v-expected[1])<.16,JSON.stringify({u,v,expected}))
    assert.equal(mode,'walk')
    if(inside){
      assert(Math.abs(+height-(1.4+1.76/1.14))<.08,'Indoor camera scale '+height)
      assert(Math.abs(+heading-(front?112.51:214))<.1,'Incorrect room orientation')
    }
    if(!inside)assert(Math.abs(+height-(front?3.16:1.76))<.09,'Outdoor return elevation '+height)
    return [x,height,z].map(Number)
  }
  try{
    console.log('Testing',touch?'touch':'keyboard',place)
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    await state(false)
    await button.waitFor({state:'visible'})
    assert.equal(await button.locator('.hold-cue').isVisible(),!touch)
    if(touch)await button.tap()
    else{
      await page.keyboard.press('e')
      await page.waitForTimeout(690)
      await state(false)
      // A partial hold must be canceled on keyup without a delayed entry.
      await page.keyboard.down('e')
      await page.waitForTimeout(170)
      await page.keyboard.up('e')
      await page.waitForTimeout(650)
      assert.equal(await button.evaluate(el=>el.style.getPropertyValue('--hold')),'')
      await state(false)
      assert.equal(await page.locator('dialog[open]').count(),0)
      await page.keyboard.down('e')
      try{await state(true)}finally{await page.keyboard.up('e')}
    }
    await state(true)
    await page.waitForTimeout(650)
    await state(true)
    const indoor=await location(true)
    await state(true)
    if(touch)await button.tap()
    else await button.click()
    await state(false)
    const outdoor=await location(false)
    assert.deepEqual(errors,[])
    console.log(place,{indoor,outdoor})
  }catch(error){
    console.error(await page.evaluate(()=>({
      name:document.querySelector('#here')?.textContent,
      walk:document.querySelector('#walk')?.className,
      prompt:document.querySelector('#castle-door')?.innerText,
      loading:document.querySelector('#load')?.textContent
    })).catch(()=>null),errors)
    throw error
  }finally{await context.close()}
}

async function run(){
  const layout=await import('../src/lampoon-layout.js')
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  })
  try{
    await test(browser,layout,'front',false)
    await test(browser,layout,'front',true)
    await test(browser,layout,'bow',true)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
