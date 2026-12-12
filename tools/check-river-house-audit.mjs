import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {addHouseUpgrades,elevationFrame} from '../src/house-upgrades.js';
import {addRiverEastFronts} from '../src/river-east-fronts.js';
import {addRiverWestFronts} from '../src/river-west-fronts.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {makeNavigator} from '../src/navigation.js';

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
const ids=new Set(['389-15','424-3','437-13']);
const sample={...world,buildings:world.buildings.filter(b=>ids.has(b.id))};
const scene=new T.Scene();
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}
  catch{return new Response(null,{status:404})}
};
await addBuildings(T,scene,sample);
await addHouseUpgrades(T,scene,sample);
addRiverEastFronts(T,scene,sample);
addRiverWestFronts(T,scene);
scene.updateMatrixWorld(true);
const ray=new T.Raycaster();
const first=(objects,f,u,y,offset=1)=>{
  ray.set(new T.Vector3(...f.at(u,y,offset)),new T.Vector3(-f.nx,0,-f.nz));
  return ray.intersectObjects(objects,false)[0];
};
const claverly=scene.getObjectByName('Five river House elevations').children.filter(m=>m.name.startsWith('adams/'));
const {ring}=world.buildings.find(b=>b.id==='389-15');
for(const i of [12,17,22,26]){
  const [ax,az]=ring[i],[bx,bz]=ring[i+1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
  const f=elevationFrame((ax+bx)/2,(az+bz)/2,dz/len,-dx/len),half=Math.min(1.08,len*.76)/2;
  for(const y of [.58,2.34,5.83,9.44,12.86,16.38]){
    const glass=first(claverly,f,.14,y),wall=first(claverly,f,half+.085,y);
    assert(Math.abs(glass.distance-wall.distance-.140)<.004,`Claverly wall ${i}, sash at ${y} m`);
  }
}
// Probe the composed clock. The outdated hands used to live on a different
// building-detail layer and covered the photographed enamel at identical XY.
const meshes=[];scene.traverse(obj=>{if(obj.isMesh&&obj.visible)meshes.push(obj)});
const photo=meshes.find(m=>m.name.endsWith('/eliot-clock-face'));
assert(photo,'Eliot circular enamel dial material');
const vertices=photo.geometry.attributes.position;
const center=new T.Vector3();
photo.geometry.computeBoundingBox();photo.geometry.boundingBox.getCenter(center);
for(let i=0;i<4;i++){
  const angle=-.555+i*Math.PI/2,nx=Math.cos(angle),nz=Math.sin(angle);
  const frame=elevationFrame(center.x,center.z,nx,nz);
  for(const [offset,kind] of [[0,'eliot-clock-face'],[1.5,'eliot-clock-face'],[1.75,'solid'],[1.90,'brick']]){
    const hit=first(meshes,frame,offset,center.y,8);
    assert(hit?.object.name.endsWith('/'+kind),`Eliot side ${i}, radius ${offset}, got ${hit?.object.name}`);
  }
}
assert(vertices.count===4*48*3,'Four circular dials, each formed by one 48-triangle disk');
const eliot=elevationFrame(-331.074,70.655,-.850,.527);
assert(first(meshes,eliot,.12,31.79,6)?.object.name.endsWith('/eliot-lantern'),
  'Clock lantern obscured by generic louver slats');
const gore=elevationFrame(-136.56,79.24,-.32,.948);
const hand=first(meshes,gore,.105,1.84),door=first(meshes,gore,.26,1.84);
assert(hand.distance+.05<door.distance,'Gore Hall handles should stand proud of door panels');
// Walk both ways over lidar-observed features using runtime step handling.
const collision=createCampusCollision(T,scene,world),land=makeNavigator(world);
const lowell=elevationFrame(-102.80,-7.81,-.407,.914);
const arms=first(meshes,lowell,0,16.20),pediment=first(meshes,lowell,1.95,16.20);
assert(arms.object.name.endsWith('/lowell-arms')&&arms.distance+.14<pediment.distance,
  'Lowell escutcheon should project from the tympanum');
const walk=(name,points,speed)=>{
  const at=d=>lowell.at(points[0],0,d);
  const [,start,end]=points,origin=at(start),target=at(end);
  const pos=new T.Vector3(origin[0],standingHeight(origin[0],origin[2]),origin[2]);
  const motion=createGroundMotion(T,collision,land),n=Math.ceil(Math.abs(end-start)*30/speed);
  let max=pos.y;
  for(let i=0;i<n;i++){
    motion.update(pos,(target[0]-origin[0])/n,(target[2]-origin[2])/n,1/30);max=Math.max(max,pos.y);
  }
  assert(Math.hypot(pos.x-target[0],pos.z-target[2])<.31,name+' blocked at '+pos.toArray());
  assert(max>EYE_HEIGHT+.98,name+' failed to climb the terrace');
  assert(Math.abs(pos.y-standingHeight(pos.x,pos.z))<.18,name+' did not land at the registered height');
};
for(const speed of [3.1,8.4])for(const [label,u,near,far] of [['main stair, arch and street',.16,-14,13],['west stairs',-31.85,4,13],['sloping bypass',-38.7,5,32]]){
  walk(label+' uphill',[u,far,near],speed);walk(label+' downhill',[u,near,far],speed);
}
console.log('Verified 24 Claverly recesses, four visible Eliot clock dials and 12 two-way Lowell walking/running routes.');
