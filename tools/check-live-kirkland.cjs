// TEST_URL may point at the source tree, the packaged site, or GitHub Pages.
// Use the real input handlers and map. The game exposes no test-only controls.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  })
  try{
    const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:1})
    const errors=[]
    page.setDefaultTimeout(140000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|Shader Error/.test(m.text()))errors.push(m.text().slice(0,300))})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    const dest=new URL('?play=1&camera=first&light=day&start=hicks-house',process.env.TEST_URL||'http://127.0.0.1:8765/')
    const entry=page.locator('#walk:not(.booting):not(.in-house) #house-door:visible')
    const room=page.locator('#walk.in-house')
    const exit=room.locator('#house-door:visible')
    const here=text=>page.locator('#here').filter({hasText:text}).waitFor({state:'visible',timeout:60000})
    async function hold(keys,arrived){
      for(const key of keys)await page.keyboard.down(key)
      try{await arrived()}finally{for(const key of keys)await page.keyboard.up(key)}
    }
    async function travel(id){
      await page.locator('#mini-map').tap()
      await page.locator('.map-select select').selectOption(id)
      await page.locator('#map-go').tap()
    }
    await page.goto(dest.href,{waitUntil:'domcontentloaded'})
    await entry.waitFor()
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('kirkland-interiors.js'))),false)
    await entry.tap()
    await room.waitFor()
    await here('Kirkland library')
    await page.keyboard.press('3')
    assert.equal(await room.getAttribute('data-mode'),'walk')
    await hold(['a','s'],()=>exit.waitFor({timeout:30000}))
    await exit.tap()
    await entry.waitFor()
    await here('Hicks House Library')
    console.log('Hicks House tap entry, mode restriction and JFK door exit passed.')
    await travel('kirkland-dining')
    await entry.filter({hasText:/dining/i}).waitFor()
    await page.keyboard.press('e')
    await page.waitForTimeout(580)
    assert(!await room.isVisible(),'A short tap of E should not enter the hall')
    await hold(['e'],()=>room.waitFor())
    await here('Courtyard entrance')
    await hold(['a'],()=>exit.waitFor({timeout:30000}))
    await hold(['e'],()=>entry.waitFor())
    await here('Kirkland House Dining Hall')
    console.log('Smith Court hold, release, entry and courtyard exit passed.')
    await entry.tap()
    await room.waitFor()
    await here('Courtyard entrance')
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:65,y,id:2,radiusX:3,radiusY:3}]:[]})
    await touch('touchStart',388)
    await touch('touchMove',322)
    await page.locator('#joystick:visible').waitFor()
    await here('Dining Hall')
    await touch('touchEnd')
    await travel('hicks-house')
    await entry.filter({hasText:/library/i}).waitFor()
    await here('Hicks House Library')
    assert.deepEqual(errors,[])
    console.log('Joystick movement, map departure from inside and module loading passed.')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
