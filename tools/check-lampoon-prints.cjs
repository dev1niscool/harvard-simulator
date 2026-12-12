// Optional integration test on the source server, with Chromium and Playwright.
// TEST_URL=http://127.0.0.1:8049/ node tools/check-lampoon-prints.cjs
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const dimensions={'bow-street':[1046,3200],landing:[1008,3137]}

async function run(){
  const {castlePoint}=await import('../src/lampoon-layout.js')
  const [x,y,z]=castlePoint(3.16,3.17,-3.07)
  const url=new URL(process.env.TEST_URL||'http://127.0.0.1:8049/')
  url.search=new URLSearchParams({play:1,camera:'first',light:'day',spot:[x,z,202.5,0,y,'walk'].join(',')})
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  })
  const page=await browser.newPage({viewport:{width:880,height:680},hasTouch:true,reducedMotion:'reduce'})
  const errors=[],images=new Set()
  page.setDefaultTimeout(25000)
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|Shader Error/.test(m.text()))errors.push(m.text())})
  page.on('response',r=>{
    if(r.ok()&&/\/assets\/lampoon\/(bow-street|landing)\.webp$/.test(r.url()))images.add(r.url())
  })
  // Only expose the real room to this test. The meshes, movements, image
  // requests, door selection, keyboard and modal all use the production code.
  await page.route('**/src/lampoon-room.js',async route=>{
    const response=await route.fetch(),js=await response.text()
    const body=js.replace('function castleVisit(T,section,transition){',s=>
      s+"Object.defineProperty(section,'testRoom',{get:()=>room});")
    await route.fulfill({response,body})
  })
  const prompt=page.locator('#castle-door[data-print]')
  const panel=page.locator('#panel.print-view[open]')
  const zoom=panel.locator('#print-zoom')
  const paper=async file=>page.locator('#walk').evaluate((el,id)=>{
    let data
    el.testRoom.scene.traverse(m=>{
      if(m.userData.castlePrint?.file!==id)return
      const tex=m.material.map
      data={url:tex.image?.src,size:[tex.image?.naturalWidth,tex.image?.naturalHeight],visible:m.visible,
        mesh:m.isMesh&&tex.isTexture,nonblocking:m.userData.noPlayerCollision}
    })
    return data
  },file)
  async function displayedStrip(enlarged){
    const size=await zoom.locator('img').evaluate(image=>{
      const rect=image.getBoundingClientRect()
      const paper=image.closest('.print-paper').getBoundingClientRect()
      const width=Math.min(rect.right,paper.right,innerWidth)-Math.max(rect.left,paper.left,0)
      const height=Math.min(rect.bottom,paper.bottom,innerHeight)-Math.max(rect.top,paper.top,0)
      const top=document.elementFromPoint(rect.left+rect.width/2,Math.max(rect.top,paper.top)+height*.5)
      return {width,height,view:paper.height,fullHeight:rect.height,
        visible:image.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}),
        exposed:image===top}
    })
    const detail=JSON.stringify(size)
    assert(size.visible&&size.exposed,'Strip hidden or painted behind the dialog '+detail)
    assert(size.width>125&&size.height>380,'Strip does not fill the available space '+detail)
    if(enlarged)assert(size.fullHeight>size.view,'Zoom did not enlarge the strip '+detail)
    else assert(size.height>=size.fullHeight-2,'Fitted strip clipped by dialog '+detail)
    return size
  }
  async function inspect(file,tap,close){
    await prompt.waitFor()
    const mesh=await paper(file)
    assert(mesh.mesh&&mesh.visible&&mesh.nonblocking)
    assert.deepEqual(mesh.size,dimensions[file])
    assert(images.has(mesh.url)&&mesh.url.endsWith('/'+file+'.webp'))
    if(tap)await prompt.tap()
    else await page.keyboard.press('e')
    await panel.waitFor()
    const img=await zoom.locator('img').evaluate(async image=>{
      await image.decode()
      return {src:image.currentSrc,size:[image.naturalWidth,image.naturalHeight]}
    })
    assert.equal(img.src,mesh.url)
    assert.deepEqual(img.size,dimensions[file])
    assert(!(await paper(file)).visible,'Paper should leave the floor during inspection')
    assert.equal(await zoom.getAttribute('aria-pressed'),'false')
    const fitted=await displayedStrip(false)
    if(file==='bow-street'&&process.env.PRINTS_SAMPLE){
      await page.screenshot({path:process.env.PRINTS_SAMPLE,animations:'disabled',quality:91,type:'jpeg'})
    }
    if(tap)await zoom.tap()
    else await zoom.click()
    assert.equal(await zoom.getAttribute('aria-pressed'),'true')
    const large=await displayedStrip(true)
    assert(large.width>fitted.width,'Zoomed strip should be wider than its fitted view')
    if(close==='button')await panel.locator('#close').tap()
    else await page.keyboard.press(close)
    await panel.waitFor({state:'hidden'})
    assert((await paper(file)).visible,'Closing the viewer should return the paper')
    await prompt.waitFor()
    console.log('Verified',file,tap?'touch':'keyboard',close,Math.round(fitted.width),Math.round(fitted.height),'zoom',Math.round(large.width))
  }
  try{
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    const entry=page.locator('#walk:not(.booting) #castle-door:visible')
    await entry.waitFor({timeout:150000})
    assert.equal(await entry.locator('small').textContent(),'Bow Street')
    assert.equal(images.size,0,'Street scene should not request Castle prints')
    await entry.tap()
    await page.locator('#walk.in-castle #castle-door:visible:not([data-print])').waitFor({timeout:65000})
    assert.equal(await entry.locator('strong').textContent(),'Exit to Bow Street')
    await page.waitForFunction(()=>{
      const room=document.querySelector('#walk').testRoom
      let n=0
      room?.scene.traverse(m=>{if(m.userData.castlePrint&&m.material.map.image?.complete)n++})
      return n===2
    })
    // Turn from the Bow entrance into the passage. Feed the same walking
    // steps as the production controller at 30 Hz, independent of GPU speed.
    await page.mouse.move(745,320)
    await page.mouse.down()
    await page.mouse.move(745-101.5*Math.PI/(180*.0031),320)
    await page.mouse.up()
    const move=points=>page.locator('#walk').evaluate(async(el,list)=>{
      const {castlePoint}=await import('./src/lampoon-layout.js')
      const {step,scale}=el.testRoom
      const p=step(0,0,1/30)
      for(const [u,v] of list){
        const [x,,z]=castlePoint(u,0,v)
        const dx=(x-p.x)*scale,dz=(z-p.z)*scale,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*30/2.46))
        for(let i=0;i<n;i++)step(dx/n,dz/n,1/30)
        if(Math.hypot(x-p.x,z-p.z)>.10)throw Error('Blocked approaching '+[u,v])
      }
    },points)
    await move([[4.62,-1.25]])
    await inspect('bow-street',false,'e')
    const stairs=Array.from({length:19},(_,i)=>{
      const a=Math.PI*(1-i/18)
      return [1.16*Math.cos(a),.538+1.16*Math.sin(a)]
    })
    await move([[3.16,-1.14],[1.44,-.13],[-1.25,-.13],[-1.95,-.081],[-1.36,0],...stairs,[1.16,0],[6.12,.17]])
    await inspect('landing',true,'button')
    await inspect('landing',false,'Escape')
    assert.deepEqual(errors,[])
  }catch(e){
    console.error(await page.evaluate(()=>['#here','#castle-door','#panel-title'].map(s=>document.querySelector(s)?.innerText)),errors)
    throw e
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
