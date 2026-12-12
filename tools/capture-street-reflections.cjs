// Capture the surroundings visible from five street fronts in the actual game.
// TEST_URL can point at a running checkout or the published project.
const {chromium}=require('playwright');
const {writeFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {join}=require('node:path');

const yard=process.argv.includes('--yard');
// The Northwest stair glass occupies a full four-story wall. A larger
// octahedral probe is needed to retain the facing tree crowns and brick.
const northwest=process.argv.includes('--northwest');
const probes=northwest?[[94,5.4,-931.8]]:yard?[[-54,3.1,-407],[56.53,3.3,-341.31],[109,3.3,-252],[123,3.1,-404]]:[
  [31.2,3.2,-130.2], [47,3.3,-179], [-190.6,4.4,-291.8],
  [-193,4.8,-146], [206,6.0,-354.7]
];
async function capture(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:300,height:300}});
    await page.addInitScript(()=>{
      const next=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='tick'?0:next(fn);
    });
    // The bake instruments the readable walker entry, also included in Pages releases.
    await page.route('**/src/campus-scene.js',route=>route.fulfill({
      contentType:'text/javascript', body:"export {createWalk} from './walk.js';"
    }));
    await page.route('**/src/walk.js',async route=>{
      const response=await route.fetch();
      const insertion=`    enter(place){window.streetProbe={camera,renderer,scene,sky,sun,sunlight,lamps,lighting,visibleFurniture};`;
      const original=await response.text();
      if(!original.includes('    enter(place){'))throw Error('Game entry point missing');
      await route.fulfill({response,body:original.replace('    enter(place){',insertion)});
    });
    const url=process.env.TEST_URL||'http://127.0.0.1:8775/';
    await page.goto(url);await page.locator('.play-game').click();
    await page.waitForFunction(()=>document.querySelector('#home').hidden&&window.streetProbe,null,{timeout:120000});
    const result=await page.evaluate(async ({stations,northwest})=>{
      const {camera,renderer,scene,sky,sun,sunlight,lamps,lighting,visibleFurniture}=streetProbe;
      // World directions for each square camera image; positive Y is up.
      const axes=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]];
      const ups=[[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,0,1],[0,0,-1]];
      const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const dot=(a,b)=>a.reduce((total,n,i)=>total+n*b[i],0);
      const rights=axes.map((f,i)=>cross(f,ups[i]));
      const size=northwest?384:192,gutter=2,samples=northwest?768:size,tile=samples+2*gutter;
      const out=document.createElement('canvas');out.width=tile*stations.length;out.height=tile*2;
      const ctx=out.getContext('2d'),pixels=ctx.createImageData(out.width,out.height);
      const face=document.createElement('canvas');face.width=face.height=size;
      const flat=face.getContext('2d',{willReadFrequently:true});
      renderer.setPixelRatio(1);renderer.setSize(size,size,false);
      camera.fov=90;camera.aspect=1;camera.updateProjectionMatrix();
      for(const night of [0,1]){
        sunlight.set(-100,night?49:185,115);lighting(night,0,!!night);
        for(let index=0;index<stations.length;index++){
          const [x,y,z]=stations[index],faces=[];
          camera.position.set(x,y,z);sky.position.copy(camera.position);
          sun.target.position.set(x,0,z);sun.position.set(x+sunlight.x,sunlight.y,z+sunlight.z);
          renderer.shadowMap.needsUpdate=true;
          scene.userData.updateCanopy?.(x,y,z,!!night,false);scene.userData.updateWindowDetail?.(x,y,z);
          lamps.update(x,y,z,size);
          for(let k=0;k<axes.length;k++){
            const f=axes[k];camera.up.set(...ups[k]);camera.lookAt(x+f[0],y+f[1],z+f[2]);visibleFurniture(camera,false);
            scene.userData.updateYardDetail?.(camera,size);
            scene.userData.updateHouseDetail?.(x,y,z,false);
            renderer.render(scene,camera);flat.drawImage(renderer.domElement,0,0);
            faces.push(flat.getImageData(0,0,size,size).data);
          }
          for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
            let u=2*(Math.max(0,Math.min(samples-1,i-gutter))+.5)/samples-1;
            let v=1-2*(Math.max(0,Math.min(samples-1,j-gutter))+.5)/samples;
            const h=1-Math.abs(u)-Math.abs(v);
            if(h<0){const old=u;u=(1-Math.abs(v))*Math.sign(old);v=(1-Math.abs(old))*Math.sign(v);}
            const d=[u,h,v],distances=axes.map(a=>dot(a,d));
            const nearest=Math.max(...distances),k=distances.indexOf(nearest);
            const clamp=p=>Math.min(size-1,Math.max(0,Math.floor(p*size)));
            const row=clamp(.5-.5*dot(ups[k],d)/nearest),col=clamp(.5+.5*dot(rights[k],d)/nearest);
            const source=4*(row*size+col),dest=4*((night*tile+j)*out.width+index*tile+i);
            for(let c=0;c<4;c++)pixels.data[dest+c]=faces[k][source+c];
          }
        }
      }
      ctx.putImageData(pixels,0,0);return out.toDataURL('image/png').split(',')[1];
    },{stations:probes,northwest});
    const output=join(__dirname,'../assets/environment/',(northwest?'northwest':yard?'yard':'street')+'-window-surroundings.webp');
    const encode='import io,sys; from PIL import Image; Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").save(sys.stdout.buffer, format="WEBP",quality=82,method=6)';
    const encoded=execFileSync('python3',['-c',encode],{input:Buffer.from(result,'base64'),maxBuffer:4e6});
    writeFileSync(output,encoded);console.log('Saved',probes.length,'daytime and dusk reflection probes to',output);
  }finally{await browser.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1});
