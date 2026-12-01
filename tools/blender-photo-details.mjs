// Three.js supplies the same positions, instance transforms, UVs and tint as
// the game. Export only the described details; the survey itself stays separate.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {relative} from 'node:path';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {addYardMonuments} from '../src/yard-monuments.js';
import {addEastHouseDetails} from '../src/house-east-refinements.js';
import {addHouseWestRefinements} from '../src/house-west-refinements.js';
import {addRiverWestFronts} from '../src/river-west-fronts.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const world=JSON.parse(readFileSync(new URL('../assets/world.json',import.meta.url)));
T.TextureLoader.prototype.load=function(url) {
  const map=new T.Texture();
  map.userData.filename=relative(root,fileURLToPath(url));
  return map;
};
const records=[];
function encode(values,type) {
  return Buffer.from(new type(values).buffer).toString('base64');
}
function recordMeshes(group,subject,accept) {
  group.updateMatrixWorld(true);
  group.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const id=typeof subject==='string'?subject:subject[mesh.name.split('/')[0]];
    if(!id)return;
    const g=mesh.geometry, pos=g.attributes.position, uv=g.attributes.uv, colors=g.attributes.color;
    const index=g.index?.array, map=mesh.material.map;
    const start=g.drawRange.start, end=Math.min(start+g.drawRange.count,index?.length??pos.count);
    const xyz=[],uvs=[],rgb=[],instance=new T.Matrix4(),transform=new T.Matrix4(),pt=new T.Vector3(),shade=new T.Color(),tint=new T.Color();
    const count=mesh.isInstancedMesh?mesh.count:1;
    for(let k=0;k<count;k++) {
      if(mesh.isInstancedMesh){mesh.getMatrixAt(k,instance);if(mesh.instanceColor)mesh.getColorAt(k,shade)}
      transform.multiplyMatrices(mesh.matrixWorld,instance);
      for(let j=start;j<end;j++){
        if(accept && (j-start)%3===0){
          const points=[j,j+1,j+2].map(k=>index?index[k]:k);
          const x=points.reduce((sum,k)=>sum+pos.getX(k),0)/3;
          const z=points.reduce((sum,k)=>sum+pos.getZ(k),0)/3;
          if(!accept(x,z)){j+=2;continue}
        }
        const i=index?index[j]:j;
        pt.fromBufferAttribute(pos,i).applyMatrix4(transform);xyz.push(pt.x,pt.y,pt.z);
        if(map&&uv)uvs.push(uv.getX(i)*map.repeat.x+map.offset.x,uv.getY(i)*map.repeat.y+map.offset.y);
        tint.copy(mesh.material.color).multiply(shade);
        if(colors)tint.multiply(new T.Color(colors.getX(i),colors.getY(i),colors.getZ(i)));
        // Store sRGB bytes for the Blender color-attribute layer.
        tint.convertLinearToSRGB();
        rgb.push(Math.round(255*Math.min(1,tint.r)),Math.round(255*Math.min(1,tint.g)),Math.round(255*Math.min(1,tint.b)));
      }
    }
    if(!xyz.length)return;
    records.push({id,name:mesh.name||group.name,image:map?.userData.filename??'',
      positions:encode(xyz,Float32Array),uv:encode(uvs,Float32Array),tint:encode(rgb,Uint8Array)});
  });
}
// Load local assets through the same public API as the browser game.
globalThis.fetch=async url=>{
  try {return new Response(readFileSync(new URL(url)),{status:200})}
  catch {return new Response(null,{status:404})}
};
const playableIDs=new Set(['318-24','318-13','437-1','437-3','437-9','437-12']);
const buildings=world.buildings.filter(b=>playableIDs.has(b.id));
const playable=new T.Scene();
const shells=await addBuildings(T,playable,{...world,buildings});
// addBuildings also emits the separate Lampoon, Johnston and street geometry.
// Recover only material batches at the selected halls; the Cambridge outlines
// determine component ownership where the Kirkland wings meet.
function footprintDistance(x,z,b){
  let inside=false,distance=Infinity;
  for(let i=0,j=b.ring.length-1;i<b.ring.length;j=i++){
    const [ax,az]=b.ring[j],[bx,bz]=b.ring[i];
    const dx=bx-ax,dz=bz-az,length=dx*dx+dz*dz;
    if((bz>z)!==(az>z)&&x<(ax-bx)*(z-bz)/(az-bz)+bx)inside=!inside;
    const t=length?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/length)):0;
    distance=Math.min(distance,(x-ax-t*dx)**2+(z-az-t*dz)**2);
  }
  return inside?0:distance;
}
for(const b of buildings){
  const xs=b.ring.map(p=>p[0]),zs=b.ring.map(p=>p[1]);
  const bounds=[Math.min(...xs)-9,Math.min(...zs)-9,Math.max(...xs)+9,Math.max(...zs)+9];
  recordMeshes(shells,b.id,(x,z)=>{
    if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3])return false;
    const here=footprintDistance(x,z,b);
    if(here>81)return false;
    return buildings.every(other=>other===b||footprintDistance(x,z,other)>=here);
  });
}
for(const id of ['318-24','318-13','318-17','318-16','318-2','318-12','318-26']){
  const scene=new T.Scene();
  addYardMonuments(T,scene,{...world,buildings:world.buildings.filter(b=>b.id===id)});
  recordMeshes(scene,id);
}
const east=new T.Scene();
addEastHouseDetails(T,east,world);
recordMeshes(east,{adams:'395-5',dunster:'513-1',leverett:'438-2',lowell:'424-3',mather:'513-4',quincy:'438-8'});
const west=new T.Scene();
addHouseWestRefinements(T,west);
recordMeshes(west,{eliot:'437-2',winthrop:'437-7',cabot:'206-6',currier:'206-15',pforzheimer:'206-4'});
const courtyard=new T.Scene();
addRiverWestFronts(T,courtyard);
recordMeshes(courtyard,{kirkland:'437-1'});
console.log(JSON.stringify(records));
