// The world contains both narrow tower ends, open belfry stages, and an occupied
// floor over the Quincy courtyard. Probe the same triangles as the walking game.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js';
import {createGroundMotion} from '../src/ground-motion.js';
import {makeNavigator} from '../src/navigation.js';
import {addBuildings} from '../src/buildings.js';
import {addHouseUpgrades,elevationFrame} from '../src/house-upgrades.js';
import {addRiverEastFronts} from '../src/river-east-fronts.js';

const world = JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
T.TextureLoader.prototype.load = () => new T.Texture();
const selected = new Set(['395-5','513-1','438-2','424-3','513-4','438-8','999-559']);
const district = {...world, buildings:world.buildings.filter(b=>selected.has(b.id))};
globalThis.fetch = async url => {
  try{return new Response(await readFile(url))}
  catch{return new Response(null,{status:404})}
};
const scene = new T.Scene();
await addBuildings(T,scene,district);
await addHouseUpgrades(T,scene,district);
addRiverEastFronts(T, scene, district);
for(const root of scene.children)root.userData.webAnchor=true;
scene.updateMatrixWorld(true);
const group = scene.getObjectByName('East House architectural details');
assert(group, 'The walking game includes the six revised eastern House exteriors');

function hits(house, origin, direction, length) {
  const ray = new T.Raycaster(new T.Vector3(...origin), new T.Vector3(...direction).normalize(), 0, length);
  return ray.intersectObjects(group.children.filter(m=>m.name.startsWith(house+'/')));
}
function inward(f, house, u, y, start, length) {
  return hits(house,f.at(u,y,start),[-f.nx,0,-f.nz],length);
}
const lowell = elevationFrame(-100.588,-14.311,-.382,.924);
const dunster = elevationFrame(86.9103,254.6805,-.914,.406);
for (const [house,f,y] of [['lowell',lowell,29.8],['dunster',dunster,33.3]]) {
  assert.equal(inward(f,house,0,y,8,3.5).length,0,house+' belfry has an open central arch');
  const p = house==='lowell'?1.34:1.03;
  assert(inward(f,house,p,y,8,5.1).length,house+' belfry has solid piers');
}
const lantern = elevationFrame(137.45,334.7,-.99,-.17);
const stair = inward(lantern,'mather',1.1,38.8,3,4);
const wall = inward(lantern,'mather',-3.02,38.8,3,4);
assert(stair.length && wall.length && stair[0].distance-wall[0].distance>.28,'Mather glazing sits inside the stair slot');
const qube = elevationFrame(2.01,65.16,-.407,.914);
assert.equal(inward(qube,'quincy',0,1.72,7,13).length,0,'Qube has a through-view at walking height');
assert(inward(qube,'quincy',0,6.7,8,5).length,'Qube upper wall');
assert(hits('quincy',qube.at(0,.8,0),[0,1,0],4).length,'Qube concrete soffit over the footpath');
const gate = elevationFrame(-48.6,142.7,-.313,.95);
assert.equal(inward(gate,'leverett',0,1.69,1.5,3).length,0,'McKinlock gate path');
assert(inward(gate,'leverett',2.14,2.0,2,4).length,'McKinlock brick gatepost');
const garden = elevationFrame(-4.14,-126.30,-.326,.945);
assert(inward(garden,'adams',2.23,4.9,3,3).length,'Apthorp garden pilaster');
for (const model of group.children) assert(model.geometry.attributes.position.array.every(Number.isFinite),model.name);
// Compare against all layers as well. A solid survey backing or the old
// painted lantern could otherwise cover a correct opening in the new batch.
const all=scene.children.flatMap(root=>{
  const meshes=[];root.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)});
  return meshes;
});
for(const [house,f,u,y] of [['dunster',dunster,0,33.3],['lowell',lowell,2.85,30.2],['quincy',qube,0,1.74]]){
  const ray=new T.Raycaster(new T.Vector3(...f.at(u,y,7.5)),new T.Vector3(-f.nx,0,-f.nz),0,15);
  assert.equal(ray.intersectObjects(all,false).length,0,house+' retains a through-view in the assembled world');
}
const sightline=new T.Raycaster(new T.Vector3(...lantern.at(1.1,38.8,3)),new T.Vector3(-lantern.nx,0,-lantern.nz),0,4);
assert(sightline.intersectObjects(all,false)[0].object.name.startsWith('mather/'),'The surveyed Mather wall is behind the stairwell');
const collision=createCampusCollision(T,scene,district);
const navigation=makeNavigator(world),land=makeNavigator({...world,buildings:[]});
for(const [f,u,from,to] of [[qube,-1.0,-7.1,14.1],[gate,0,2.6,-3.8]]){
  for(const [start,end] of [[from,to],[to,from]]){
    const pos=new T.Vector3(...f.at(u,EYE_HEIGHT+.002,start));
    const motion=createGroundMotion(T,collision,land);
    const steps=Math.ceil(Math.abs(end-start)/.11),stride=(end-start)/steps;
    for(let j=0;j<steps;j++)motion.update(pos,f.nx*stride,f.nz*stride,1/30);
    const target=f.at(u,EYE_HEIGHT,end);
    assert(Math.hypot(pos.x-target[0],pos.z-target[2])<.06,'Walk '+[f.x,f.z,start,end]+' stops at '+pos.toArray()+' instead of '+target);
    assert(navigation.open(pos.x,pos.z));
  }
}
// The separate terrace polygon once stood on the ground as a brick shed.
const stairStart=3.48,stairEnd=10.06,stairLength=stairEnd-stairStart;
const walker=new T.Vector3(...qube.at(-6.55,EYE_HEIGHT+.002,stairStart));
const motion=createGroundMotion(T,collision,land);
for(let j=0;j<100;j++)motion.update(walker,qube.nx*stairLength/100,qube.nz*stairLength/100,1/30);
const landing=qube.at(-6.55,EYE_HEIGHT+3.11,stairEnd);
assert(walker.distanceTo(new T.Vector3(...landing))<.12,'Qube stair reaches the terrace '+walker.toArray());
// The slightly angled approach from the Qube court stays inside this flight at
// both ends. A fast runner must clear the narrow treads at a low frame rate.
const angledStart=new T.Vector3(...qube.at(-7.2,EYE_HEIGHT,stairStart));
const diagonal=new T.Vector3(...landing).sub(angledStart);
const frames=Math.ceil(Math.hypot(diagonal.x,diagonal.z)*24/25.2);
const runner=createGroundMotion(T,collision,land);
for(let i=0;i<frames;i++)runner.update(angledStart,diagonal.x/frames,diagonal.z/frames,1/24);
// A runner can slide sideways against the stair edging while reaching the deck.
assert(Math.hypot(angledStart.x-landing[0],angledStart.z-landing[2])<.25 && Math.abs(angledStart.y-landing[1])<.04,
  'Angled run up the Qube staircase should reach the terrace: '+angledStart.toArray());
// Across the Yard the crown openings, terrace and stairs are still modeled.
// Walking back must restore the exact full-detail geometry used by collision.
const update=scene.userData.updateHouseDetail;
assert.equal(typeof update,'function','House render distance follows the walking camera');
const tracked=group.children.filter(m=>m.userData.collisionGeometry);
assert(tracked.length>=6,'Each new House has distance-dependent fine details');
const near=new Map(tracked.map(m=>[m,m.geometry]));
const triangles=m=>Math.min(m.geometry.drawRange.count,m.geometry.index?.count??m.geometry.attributes.position.count)/3;
const total=()=>tracked.reduce((sum,m)=>sum+triangles(m),0);
const detailed=total();
update(2200,20,-2000,true);
assert(total()<detailed-10000,'Distant ornaments cost at least 10,000 fewer triangles across the six new models');
assert(tracked.every(m=>triangles(m)>0),'Each modeled building retains distant architecture');
assert(inward(dunster,'dunster',1.03,33.3,8,5.1).length,'Distant belfry pier');
assert(!inward(dunster,'dunster',0,33.3,8,3.5).length,'Distant belfry opening');
assert(hits('quincy',qube.at(0,.8,0),[0,1,0],4).length,'Distant Qube soffit');
const farCollision=createCampusCollision(T,scene,district);
assert.equal(farCollision.triangleCount,collision.triangleCount,'Physics retains full triangle sources at distant settings');
for(const [m,full] of near){
  const c=full.boundingSphere.center;
  update(c.x,c.y,c.z,false);
  assert.equal(m.geometry,full,m.name+' restores exact architectural geometry on approach');
}
const tower=tracked.find(m=>m.name==='dunster/solid'),sphere=near.get(tower).boundingSphere;
function towerView(edgeDistance,compact){
  const {center,radius}=sphere;
  update(center.x+radius+edgeDistance,center.y,center.z,compact);
  return tower.geometry===near.get(tower);
}
assert(towerView(20,true));
assert(towerView(155,true),'Outward movement retains full detail in the transition band');
assert(!towerView(170,true));
assert(!towerView(155,true),'Inward movement retains the distant model in the transition band');
assert(towerView(145,true));
assert(towerView(200,false),'Desktop retains fine work at larger viewing distances');
const one=new T.Scene();
addRiverEastFronts(T,one,{buildings:district.buildings.filter(b=>b.id==='438-8')});
const isolated=one.getObjectByName('East House architectural details');
assert(isolated.children.length&&isolated.children.every(m=>m.name.startsWith('quincy/')),'Only the selected House is built');
const none=new T.Scene();
addRiverEastFronts(T,none,{buildings:[]});
assert(none.children.every(root=>!root.children.length),'An empty district has no House geometry');
console.log('Verified six House exteriors, open clock and bell stages, two traversable court entrances, recessed stair glazing and Apthorp garden pavilion, including distant architecture and unaltered collision.');
