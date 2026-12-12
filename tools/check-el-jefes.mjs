import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {createCampusCollision} from '../src/collision.js';
import {addEnvironment} from '../src/environment.js';
import {addElJefesExterior} from '../src/el-jefes-exterior.js';
import {addJefesInterior} from '../src/el-jefes-interior.js';
import {addElJefesSidewalk} from '../src/el-jefes-sidewalk.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {jefesBase,jefesRise,jefesFronts,jefesLocal,jefesOutline,jefesPoint,jefesSurfaceHeight} from '../src/jefes-layout.js';
import {makeNavigator} from '../src/navigation.js';
import {addStorefronts} from '../src/storefronts.js';

T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url));}
  catch{return new Response(null,{status:404});}
};
const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
const plan=JSON.parse(await readFile(new URL('../research/el-jefes-lease-registration.json',import.meta.url)));
for(const [u,v] of plan.leaseOutlineUV){
  assert(jefesOutline.some(([x,z])=>Math.hypot(x-u,z-v)<.012),'Model lost a registered lease corner');
}
const scene=new T.Scene();
await addBuildings(T,scene,{...world,buildings:world.buildings.filter(b=>b.id==='376-1')});
const street=new T.Group();street.userData.webAnchor=true;scene.add(street);
addStorefronts(T,street,world);
addElJefesExterior(T,street);
addElJefesSidewalk(T,street);
addJefesInterior(T,scene);
// Generate the same seeded benches and lamp positions as the main world.
// Collision adds the municipal tree trunks from the original inventory.
await addEnvironment(T,scene,{...world,trees:[],treeData:[]},true);
scene.updateMatrixWorld(true);
const collision=createCampusCollision(T,scene,world);
const land=makeNavigator({...world,buildings:[]}),navigation=makeNavigator(world);
const brattle=(u,v)=>new T.Vector3(...jefesPoint(u,0,v));
const jfk=(t,d)=>new T.Vector3(...jefesFronts.jfk.at(t,0,d));
function eyeAt(p){return new T.Vector3(p.x,standingHeight(p.x,p.z),p.z);}

const path=[brattle(1.1,-4),brattle(1.1,0),brattle(1.2,4),brattle(3.6,10.6),
  brattle(3.91,15.4),brattle(3.61,18.8),brattle(2.2,21.0),brattle(1.75,22.8),
  jfk(2.1,2.65),jfk(2.1,1.5),jfk(2.1,-.75),jfk(2.1,-3)];
const stairs=[brattle(4.92,13.0),...Array.from({length:8},(_,i)=>brattle(4.92,13.85+i*.65)),brattle(4.92,18.9)];
function walk(points,speed){
  const player=eyeAt(points[0]),motion=createGroundMotion(T,collision,land);
  for(const target of points.slice(1)){
    const dx=target.x-player.x,dz=target.z-player.z;
    const count=Math.ceil(Math.hypot(dx,dz)*30/speed);
    for(let i=0;i<count;i++)motion.update(player,dx/count,dz/count,1/30);
    const gap=Math.hypot(player.x-target.x,player.z-target.z);
    assert(gap<.045,'Walk stopped '+gap.toFixed(2)+' m from '+jefesLocal(target.x,target.z));
    assert(Math.abs(player.y-standingHeight(player.x,player.z))<.16,'Player left the visible floor');
  }
}
const grade=[-17,-15,-13,-11,-9,-7,-5,-4,-3,-2,-1,0,1,2].map(d=>jfk(2.1,d));
const sidewalk=[-10,-7,-5,-3,0,3,6,9,11,13,15,18].map(t=>jfk(t,-1.85));
for(const route of [path,stairs,grade,sidewalk])for(const speed of [3.1,8.4]){
  walk(route,speed);walk(route.slice().reverse(),speed);
}
for(const target of path.slice(1,-1)){
  const p=eyeAt(target);p.y+=.008;
  assert(navigation.open(p.x,p.z)&&collision.clear(p,true),'Covered map arrival is blocked at '+jefesLocal(p.x,p.z)+' nav='+navigation.open(p.x,p.z)+' body='+collision.clear(p,true));
}
const outside=jfk(-1.25,.9);
assert(!navigation.open(outside.x,outside.z),'Neighboring tenant was opened with the restaurant');
const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
for(const target of [brattle(1.2,4),brattle(3.64,18.70)]){
  const floor=jefesSurfaceHeight(target.x,target.z),p=eyeAt(target);
  const slab=collision.raycast(p,down,2.1),ceiling=collision.raycast(p,up,6);
  assert(slab&&Math.abs(slab.point.y-floor)<.025,'Walking height does not match built slab');
  assert(ceiling&&ceiling.point.y-floor>3,'Upper survey mesh intrudes into the restaurant');
}
assert(Math.abs(jefesSurfaceHeight(path[5].x,path[5].z)-jefesBase-1.60)<.015,'Lost the measured room-to-room rise');
for(let i=0;i<10;i++){
  const p=brattle(3.8,14.56+i*.32);p.y=jefesBase+jefesRise+.32;
  const slab=collision.raycast(p,down,2.3);
  assert(slab&&Math.abs(slab.point.y-jefesBase-.16*(i+1))<.01,'Incorrect stair height at tread '+i);
}
for(const d of [-3,-1,.4,2,4]){
  const p=jfk(2.1,d);
  assert(Math.abs(eyeAt(p).y-3.467)<.01,'Unexpected ramp across the JFK dining room or threshold at '+d);
}
for(const d of [.9,2.88,4,5.6]){
  const p=jfk(7.48,d);p.y=jefesRise+.24;
  const slab=collision.raycast(p,down,.23);
  assert(slab&&Math.abs(slab.point.y-jefesBase-jefesRise)<.01,'A window table lost its street-level apron');
}
for(const [side,t] of [[jefesFronts.brattle,3.85],[jefesFronts.jfk,6.1]]){
  const sidewalk=new T.Vector3(...side.at(t,0,-2.4)),arrival=eyeAt(sidewalk);arrival.y+=.008;
  assert(navigation.open(arrival.x,arrival.z)&&collision.clear(arrival,true),'Map drop must stand on the brick paving in front of each display');
  const direction=new T.Vector3(side.inward[0],0,side.inward[1]);
  const start=eyeAt(new T.Vector3(...side.at(t,0,-2))),end=start.clone();
  const ray=collision.raycast(start,direction,4);
  assert(ray&&ray.distance>1.80&&ray.distance<2.42,'Recessed display glazing missing');
  collision.moveOnFoot(end,direction.multiplyScalar(4));
  assert(end.distanceTo(start)>1.44&&end.distanceTo(start)<ray.distance-.12,'Display lost its physical glass');
}
// The municipal frontage stops 1.22 m above the flat game street beside JFK.
// Its continuation to grade stops interior white plaster showing beneath the brick.
const neighbor=new T.Vector3(...jefesFronts.jfk.at(-.5,.44,-1));
const inward=new T.Vector3(jefesFronts.jfk.inward[0],0,jefesFronts.jfk.inward[1]);
const base=collision.raycast(neighbor,inward,1.2);
assert(base&&Math.abs(base.distance-1)<.07,'Neighboring brick base exposes the room');
console.log('Verified both El Jefe’s entrances, walking and running both ways, ten steps, the graded JFK approach, map arrivals, real display colliders and the elevated JFK street-level seating apron.');
