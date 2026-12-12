// Optional Chromium/Playwright test. Run from the repository root, no server required.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
  });
  try{
    const page=await browser.newPage();
    const modules=['vendor/three.module.min.js','vendor/three.core.min.js','src/contact-light.js'];
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname.slice(1);
      if(!path)return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
      if(!modules.includes(path))return route.abort();
      return route.fulfill({contentType:'text/javascript',body:readFileSync(path)});
    });
    await page.goto('http://localhost/');
    const samples=await page.evaluate(async()=>{
      const T=await import('./vendor/three.module.min.js');
      const {contactLighting}=await import('./src/contact-light.js');
      const renderer=new T.WebGLRenderer({antialias:true});
      const gl=renderer.getContext(),render=contactLighting(T,renderer,false);
      const camera=new T.PerspectiveCamera(69,1,.12,2000),scene=new T.Scene();
      const grey=new T.MeshBasicMaterial({color:0xa8a8a8,side:T.DoubleSide});
      const plane=new T.Mesh(new T.PlaneGeometry(1000,1000),grey);
      plane.position.z=-12;
      plane.rotation.set(.47,.40,0);
      scene.add(plane);
      function measure(width,height){
        renderer.setSize(width,height);
        camera.aspect=width/height;
        camera.updateProjectionMatrix();
        render(scene,camera,false);
        // Include the edges where nearby tap coordinates extend past the viewport.
        const pixels=new Uint8Array(width*height*4);
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let min=255,max=0;
        for(let i=0;i<pixels.length;i+=4){
          min=Math.min(min,pixels[i]);
          max=Math.max(max,pixels[i]);
        }
        return {width,height,min,max};
      }
      // Exercise full resolution and both odd and even half-resolution layouts.
      const flat=[measure(1280,720),measure(1366,1000),measure(1536,864),
                  measure(1680,1050),measure(1921,1081),measure(1920,1080)];
      // Only real intersections should darken this uniformly coloured surface.
      plane.add(new T.Mesh(new T.BoxGeometry(.6,6,.6),grey));
      const ridge=measure(1920,1080);
      renderer.dispose();
      return {flat,ridge};
    });
    for(const {width,height,min,max} of samples.flat){
      assert(max-min<=1,`Unexpected shading on a flat slope at ${width}×${height} (range ${min}–${max})`);
    }
    assert(samples.ridge.max-samples.ridge.min>=10,'A projecting ridge must still receive contact shading');
    console.log('Uniform slopes and visible contact shadows at the ridge',samples);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
