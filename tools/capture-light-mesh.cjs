// Export the same static architecture the walker sees for the offline skylight bake.
// Run a local simulator, then use node tools/capture-light-mesh.cjs /tmp/harvard-light.bin.
const {chromium}=require('playwright');
const fs=require('node:fs');
const output=process.argv[2];
const roofs=process.argv.includes('--roofs');
if(!output)throw Error('Supply an output .bin path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const handle=fs.openSync(output,'w');
  try{
    const page=await browser.newPage({viewport:{width:480,height:320}});
    await page.exposeFunction('writeLightMesh',bytes=>fs.writeSync(handle,Buffer.from(bytes,'base64')));
    // The bake instruments the readable walker entry, also included in Pages releases.
    await page.route('**/src/campus-scene.js',route=>route.fulfill({
      contentType:'text/javascript', body:"export {createWalk} from './walk.js';"
    }));
    if(roofs){
      for(const [name,binding] of [['lidar-ridge-data','lidarRidges'],['lidar-tower-offsets','towerPhotoOffsets']]){
        await page.route('**/src/'+name+'.js',route=>route.fulfill({
          contentType:'text/javascript',body:'export const '+binding+'={};'
        }));
      }
    }
    await page.route('**/src/walk.js',async route=>{
      const r=await route.fetch();
      const original=await r.text();
      const source=original.replace('    requestedAll=true;', '    window.bakeScene={T:THREE,scene}; requestedAll=true;');
      if(original===source)throw Error('Scene build marker is missing.');
      await route.fulfill({response:r,body:source});
    });
    await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765/');
    await page.locator('.play-game').click();
    await page.waitForFunction(()=>!!window.bakeScene,null,{timeout:120000});
    const n=await page.evaluate(async roofs=>{
      const {T,scene}=window.bakeScene,point=new T.Vector3();
      scene.updateMatrixWorld(true);
      let buffer=[],triangles=0;
      async function flush(){
        const bytes=new Uint8Array(Float32Array.from(buffer).buffer);
        let binary='';
        for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        await window.writeLightMesh(btoa(binary));buffer=[];
      }
      for(const root of scene.children){
        if(!root.userData.webAnchor||(roofs&&root.name==='USGS measured roof surfaces'))continue;
        const meshes=[];
        root.traverseVisible(mesh=>{if(mesh.isMesh&&(roofs||!mesh.material.transparent))meshes.push(mesh)});
        for(const mesh of meshes){
          const g=mesh.geometry,p=g.getAttribute('position'),idx=g.getIndex();
          if(!p)continue;
          const count=idx?.count||p.count;
          const instances=mesh.isInstancedMesh?mesh.count:1,model=new T.Matrix4();
          for(let instance=0;instance<instances;instance++){
            if(mesh.isInstancedMesh){mesh.getMatrixAt(instance,model);model.premultiply(mesh.matrixWorld)}
            else model.copy(mesh.matrixWorld);
            for(let i=0;i+2<count;i+=3){
              const tri=[];
              for(let k=0;k<3;k++){
                point.fromBufferAttribute(p,idx?idx.getX(i+k):i+k).applyMatrix4(model);
                tri.push(point.x,point.y,point.z);
              }
              if(roofs){
                const area=(tri[3]-tri[0])*(tri[8]-tri[2])-(tri[5]-tri[2])*(tri[6]-tri[0]);
                if(Math.max(tri[1],tri[4],tri[7])<3||Math.abs(area)<.0001)continue;
              }else if(Math.max(tri[0],tri[3],tri[6]) < -608 || Math.min(tri[0],tri[3],tri[6])>504 ||
                 Math.max(tri[2],tri[5],tri[8]) < -812 || Math.min(tri[2],tri[5],tri[8])>540)continue;
              buffer.push(...tri);triangles++;
              if(buffer.length>=100000)await flush();
            }
          }
        }
      }
      if(buffer.length)await flush();
      return triangles;
    },roofs);
    console.log('Exported '+n+' static architecture triangles.');
  }finally{fs.closeSync(handle);await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
