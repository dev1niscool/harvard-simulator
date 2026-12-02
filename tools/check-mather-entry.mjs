// Walk the actual Cowperthwaite opening in the composed scene. The control
// stations follow the surveyed north wall and the published first-floor plan.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {addHouseUpgrades} from '../src/house-upgrades.js';
import {addRiverEastFronts} from '../src/river-east-fronts.js';
import {createCampusCollision} from '../src/collision.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {makeNavigator} from '../src/navigation.js';
import {places} from '../src/places.js';

T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}
  catch{return new Response(null,{status:404})}
};
const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
const blocks=new Set(['513-3','513-4','999-373','999-398','999-3453','999-4240']);
const mather={...world,buildings:world.buildings.filter(b=>blocks.has(b.id))};
const scene=new T.Scene();
await addBuildings(T,scene,mather);
await addHouseUpgrades(T,scene,mather);
addRiverEastFronts(T,scene,mather);
for(const child of scene.children)child.userData.webAnchor=true;
// Include the same surveyed trunks the game uses around the landing.
const landscape=new T.Group();landscape.name='Cambridge landscape';scene.add(landscape);
const collision=createCampusCollision(T,scene,world),map=makeNavigator(world);
const land=makeNavigator({...world,buildings:[]});
const shown=[];scene.traverseVisible(m=>{if(m.isMesh)shown.push(m)});
const ray=new T.Raycaster();
const along=new T.Vector3(-.3371,0,.9415).normalize(),across=new T.Vector3(along.z,0,-along.x);
const at=(u,d)=>new T.Vector3(124.79,0,248.76).addScaledVector(across,u).addScaledVector(along,d);
const eye=p=>new T.Vector3(p.x,standingHeight(p.x,p.z),p.z);
const cast=(from,dir,far)=>{
  ray.set(from,dir);ray.far=far;return ray.intersectObjects(shown,false)[0];
};

function walk(waypoints,speed,label){
  const player=eye(waypoints[0]),motion=createGroundMotion(T,collision,land);
  for(let i=1;i<waypoints.length;i++){
    const a=waypoints[i-1],b=waypoints[i],steps=Math.ceil(a.distanceTo(b)/(speed/30));
    for(let j=0;j<steps;j++)motion.update(player,(b.x-a.x)/steps,(b.z-a.z)/steps,1/30);
    const gap=Math.hypot(player.x-b.x,player.z-b.z);
    assert(gap<.16,`${label} at ${speed} m/s stopped ${gap.toFixed(2)} m before (${b.x.toFixed(2)}, ${b.z.toFixed(2)})`);
    assert(Math.abs(player.y-standingHeight(player.x,player.z))<.26,`${label} left the walking surface`);
  }
}
const lane=21.55,street=at(lane,-5.8),centreCourt=new T.Vector3(140.6,0,295.2);
const entrance=places.find(p=>p.id==='mather'),[x,z]=map.spawn(entrance);
assert(Math.hypot(x-street.x,z-street.z)<.10,'Mather selection must arrive on the surveyed exterior approach');
const heading=entrance.heading*Math.PI/180;
assert(along.dot(new T.Vector3(Math.sin(heading),0,-Math.cos(heading)))>.999,'Mather selection must face the gate');
const route=[new T.Vector3(x,0,z),at(lane,4.5),at(lane,12.1),at(lane,20),centreCourt];
for(const speed of [3.1,8.4]){
  walk(route,speed,'Cowperthwaite sidewalk into planted court');
  walk([...route].reverse(),speed,'Court back to Cowperthwaite sidewalk');
}
assert(world.trees.some(([x,z])=>Math.hypot(x-centreCourt.x,z-centreCourt.z)<4),'route ends beside a surveyed courtyard tree');
for(const d of [.5,3.2,6.1,8.8,11.15]){
  const p=at(lane,d);
  const arrival=eye(p);arrival.y+=.008; // Same feet clearance as the in-game map.
  assert(map.open(p.x,p.z)&&collision.clear(arrival,true),'a footprint or floor closed a walkable map arrival at '+d);
}
// A visual opening with invisible colliders, or a physically clear lane hidden
// behind a glass photo or an intact survey wall, are both regressions.
assert(!cast(eye(street),along,20),'eye-level view from sidewalk into courtyard is obstructed');
assert(!cast(eye(at(lane,14)),along.clone().negate(),18),'street return is hidden behind a facade');
const ceiling=cast(eye(at(lane,6.1)),new T.Vector3(0,1,0),12);
assert(ceiling&&Math.abs(ceiling.point.y-5.37)<.45,'covered passage lost its soffit over the walking lane');
for(const [u,d] of [[19.87,.48],[22.70,4.50],[22.70,7.15],[19.85,11.15]]){
  const clear=eye(at(lane,d)),body=clear.clone(),dir=across.clone().multiplyScalar(Math.sign(u-lane));
  const span=Math.abs(u-lane);
  const support=cast(clear,dir,span+.2);
  assert(support&&support.distance>.16&&support.distance<span,'missing exposed face on a surveyed support at '+[u,d]);
  collision.move(body,dir.clone().multiplyScalar(span+1.5));
  const traveled=body.distanceTo(clear);
  assert(traveled>.04&&traveled<support.distance+.04,'player passed through a structural support at '+[u,d]);
}
for(const [u,d] of [[14.23,6],[28.28,6.5]]){
  const direction=Math.sign(u-lane),dir=across.clone().multiplyScalar(direction);
  const start=eye(at(u-direction*.90,d)),player=start.clone();
  const wall=cast(start,dir,1.5);
  assert(wall&&wall.distance>.15&&wall.distance<1.4,'missing side-wall surface at '+[u,d]);
  collision.move(player,dir.clone().multiplyScalar(2));
  assert(player.distanceTo(start)<wall.distance+.02,'walker crossed a side wall at '+[u,d]);
}
console.log('Verified Mather street/courtyard walking and running, interior arrivals, eye-level views, concrete soffit, two side walls and four solid piers.');
