import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js';
import {makeNavigator} from '../src/navigation.js';
import {passages} from '../src/passages.js';

import {addYardPerimeter} from '../src/yard-perimeter.js';
import {addBuildings} from '../src/buildings.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
T.TextureLoader.prototype.load=()=>new T.Texture();
const scene=new T.Scene();
addYardPerimeter(T,scene);
const collision=createCampusCollision(T,scene,world);

function cross(label,x,z,tx,tz,open,range=2.5) {
  for(const side of [-1,1]){
    const begin=new T.Vector3(x-tz*range*side,EYE_HEIGHT,z+tx*range*side);
    const end=new T.Vector3(x+tz*range*side,EYE_HEIGHT,z-tx*range*side);
    const eye=begin.clone();
    collision.moveOnFoot(eye,end.clone().sub(begin));
    if(open)assert(eye.distanceTo(end)<.04,label+' must admit walkers from both directions');
    else assert(eye.distanceTo(end)>range*.8,label+' must stop a crossing');
  }
}
// Independent sample points from the city basemap and campus gate map.
for(const row of [
  ['Mass Ave railing',-137.3,-353.7,.20,-.98], ['North railing',-13,-525.3,.967,.255],
  ['1875 north side screen',-143.56,-317.44,.04,-.999],['1875 south side screen',-143.80,-311.51,.04,-.999],
  ['Quincy railing',184.8,-341.1,.19,-.98], ['South railing',45,-201.25,.94,.34],
  ['1870 gate',-112.73,-478.91,.19,-.98], ['Fire Station gate',152.84,-457.52,.79,.61]
])cross(...row,false);
for(const row of [
  ['Johnston north pedestrian gate',-124.69,-418.56,.20,-.98],['Johnston south pedestrian gate',-128.98,-401.11,.20,-.98],
  ['Bradstreet',52.73,-508.51,.966,.26],['Meyer',21.73,-510.63,.966,.26],
  ['Meyer east wicket',26.92,-509.53,.975,.23],['Holworthy inner opening',-40.02,-528.84,.977,.21],
  ['Holworthy',-39.14,-533.73,.974,.23],['1875',-142.67,-315.09,.04,1],
  ['McKean',-54.25,-242.95,.94,.34],['Morgan',27.24,-212.06,.94,.34],
  ['Sever',187.67,-359,.19,-.98],['Emerson',182.01,-327.76,.19,-.98],
  ['Eliot',175.69,-294.94,.19,-.98],['Loeb',169.9,-263.18,.19,-.98],['Solomon',159.53,-213.21,.19,-.98]
])cross(...row,true);
for(const id of ['318-32','318-36']){
  const route=passages[id];assert(route,'Wigglesworth must have a through-passage for '+id);
  const mid=route.street.map((v,k)=>(v+route.court[k])/2);
  assert(makeNavigator(world).open(...mid),'Walkable arch under '+id);
}
let visibleDraws=0,triangles=0;
scene.traverseVisible(obj=>{
  if(!obj.isMesh)return;
  visibleDraws++;
  triangles+=(obj.geometry.index?.count??obj.geometry.attributes.position.count)/3*(obj.isInstancedMesh?obj.count:1);
});
assert(visibleDraws<45,'Fence should batch by region');
assert(triangles<155000,'Budget includes every instance on the full perimeter');
// Count the actual draw set after the same camera-distance selection and
// frustum rejection as the renderer. The outer pickets still use a textured
// rail silhouette beyond the switch distance.
scene.updateMatrixWorld(true);
const camera=new T.PerspectiveCamera(69,16/9,.12,2000);
camera.position.set(178,EYE_HEIGHT,-326);camera.rotation.y=-273*Math.PI/180;camera.updateMatrixWorld(true);
const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
scene.traverse(o=>{if(o.isLOD)o.update(camera)});
let submitted=0,physicalBars=0,maskedRuns=0;
scene.traverseVisible(o=>{
  if(!o.isMesh||!frustum.intersectsObject(o))return;
  submitted+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
  if(o.name==='Forged spear pickets')physicalBars+=o.count;
  if(o.name==='Distant picket silhouettes')maskedRuns++;
});
assert(physicalBars>100&&maskedRuns>1,'Near ironwork and distant fence panels both remain in view');
assert(submitted<46000,'Emerson gate view should cull distant picket triangles');

// Exercise the finished gate leaf, facade cut, soffit, both faces of the
// measured dorm walls, and surveyed tree trunks with the production body.
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}catch{return new Response(null,{status:404})}
};
const yardBuildings=world.buildings.filter(b=>['318-32','318-36','318-28','318-20'].includes(b.id));
await addBuildings(T,scene,{...world,buildings:yardBuildings});
const landscape=new T.Group();landscape.name='Cambridge landscape';scene.add(landscape);
const built=createCampusCollision(T,scene,world),land=makeNavigator({...world,buildings:[]});
for(const [label,x,z] of [['north Johnston',-124.69,-418.56],['south Johnston',-128.98,-401.11],['central Johnston',-122.36,-408.85]]){
  const tx=.234,tz=-.972;
  for(const sign of [-1,1]){
    const start=new T.Vector3(x+tz*sign*6,EYE_HEIGHT,z-tx*sign*6),end=new T.Vector3(x-tz*sign*6,EYE_HEIGHT,z+tx*sign*6);
    const player=start.clone();built.moveOnFoot(player,end.clone().sub(start));
    assert(player.distanceTo(end)<.04,label+' actual brick wing must leave its through-path clear');
  }
}

for(const id of ['318-32','318-36']){
  const {street:[x,z],nx,nz,len}=passages[id];
  for(const offset of [-.56,0,.56])for(const reverse of [false,true]){
    const point=d=>[x+nx*d-nz*offset,z+nz*d+nx*offset];
    const a=point(reverse?-len-1.7:4.7),b=point(reverse?4.7:-len-1.7);
    const eye=new T.Vector3(a[0],standingHeight(...a),a[1]),walk=createGroundMotion(T,built,land);
    const steps=Math.ceil((len+6.4)/.14);
    for(let i=0;i<steps;i++)walk.update(eye,(b[0]-a[0])/steps,(b[1]-a[1])/steps,1/35);
    assert(Math.hypot(eye.x-b[0],eye.z-b[1])<.09,id+' passage blocked at offset '+offset+' around '+eye.toArray());
  }
}
console.log('Verified surveyed Yard barriers, pedestrian and service openings, and both Wigglesworth routes ('+visibleDraws+' batches, '+triangles+' full-detail triangles, '+submitted+' submitted in the Emerson view).');
