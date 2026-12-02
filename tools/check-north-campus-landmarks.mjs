// Keep the public north-campus camera links, recorded Plaza walk and modeled
// depth in the actual architecture builder under one integration check.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {addYardPerimeter} from '../src/yard-perimeter.js';
import {createCampusCollision} from '../src/collision.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {makeNavigator} from '../src/navigation.js';
import {readLocation} from '../src/preferences.js';
import {landmarkPlaces} from '../src/landmark-places.js';

T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}
  catch{return new Response(null,{status:404})}
};
const loadJSON=async file=>JSON.parse(await readFile(new URL(file,import.meta.url)));
const world=await loadJSON('../assets/world.json');
const study=await loadJSON('../research/north-campus/views.json');
const scene=new T.Scene();
const buildings=world.buildings.filter(b=>b.ring.some(([x,z])=>x>-60&&x<250&&z>-680&&z<-450));
assert(buildings.some(b=>b.id==='266-20')&&buildings.some(b=>b.id==='266-18'),'Missing municipal landmark footprint');
await addBuildings(T,scene,{...world,buildings});
addYardPerimeter(T,scene);
// The runtime collision builder includes the surveyed trunk radii if its
// landscape root exists. The entire public walk is replayed in Chromium too.
const landscape=new T.Group();landscape.name='Cambridge landscape';scene.add(landscape);
const collision=createCampusCollision(T,scene,world),land=makeNavigator({...world,buildings:[]});
const map=makeNavigator(world);
for(const item of study.comparisons.flatMap(group=>group.views)){
  const query=new URL(item.url,'https://example.org/research/north-campus/').searchParams;
  const pose=readLocation(query);
  assert(pose,'Invalid public camera link for '+item.name);
  const eye=new T.Vector3(pose.x,pose.y,pose.z),walking=pose.mode==='walk';
  assert(collision.clear(eye,walking),'Camera intersects scenery at '+item.name);
  if(walking){
    assert(map.open(pose.x,pose.z),'Standing camera is inside a mapped building at '+item.name);
    assert(Math.abs(pose.y-standingHeight(pose.x,pose.z))<.04,'Eye level changed at '+item.name);
  }
}
for(const [id,group,view] of [['science-center',1,0],['memorial-hall',0,0],['annenberg',0,1]]){
  const place=landmarkPlaces.find(p=>p.id===id);
  assert(place,'Missing named campus starting point '+id);
  const {url}=study.comparisons[group].views[view];
  const pose=readLocation(new URL(url,'https://example.org/').searchParams);
  const [x,z]=map.spawn(place);
  assert(Math.hypot(x-pose.x,z-pose.z)<.15,'Named start moved off the public camera '+id);
  assert(Math.abs(place.heading-pose.heading)<.15&&Math.abs(place.pitch-pose.pitch)<.15,'Named start changed sightline '+id);
}
function travel(route,speed){
  const [startX,startZ]=route[0],body=new T.Vector3(startX,standingHeight(startX,startZ),startZ);
  const motion=createGroundMotion(T,collision,land);
  for(const [x,z] of route.slice(1)){
    const dx=x-body.x,dz=z-body.z,steps=Math.ceil(Math.hypot(dx,dz)/(speed/30));
    for(let i=0;i<steps;i++)motion.update(body,dx/steps,dz/steps,1/30);
    assert(Math.hypot(body.x-x,body.z-z)<.13,'Plaza route obstructed at '+[x,z]+' at '+speed+' m/s');
    assert(Math.abs(body.y-standingHeight(x,z))<.13,'Plaza route lost ground contact at '+[x,z]);
  }
}
for(const speed of [study.walk.speedMetersPerSecond,study.walk.runSpeedMetersPerSecond]){
  travel(study.walk.waypoints,speed);travel([...study.walk.waypoints].reverse(),speed);
}
const targets=[];scene.getObjectByName('Campus architecture').traverseVisible(m=>{if(m.isMesh)targets.push(m)});
const ray=new T.Raycaster();
function firstHit(origin,direction,range){
  ray.set(origin,direction);ray.far=range;
  return ray.intersectObjects(targets,false)[0];
}
// Independent observations in the south (Plaza) facade's measured frame.
// The visor, doorway and sunshades must remain at distinct, visible depths.
const sciU=new T.Vector3(.9635,0,-.2677).normalize();
const sciV=new T.Vector3(-sciU.z,0,sciU.x);const sciOrigin=new T.Vector3(20,0,-605);
function southFace(u,y){
  const start=sciOrigin.clone().addScaledVector(sciU,u).addScaledVector(sciV,55);
  start.y=y;const hit=firstHit(start,sciV.clone().negate(),18);
  assert(hit,'Missing Science Center facade at '+[u,y]);return {v:55-hit.distance,name:hit.object.name};
}
function doorwayPoint(v){
  const p=sciOrigin.clone().addScaledVector(sciU,3.20).addScaledVector(sciV,v);
  return [p.x,p.z];
}
const approach=[53.8,48.4,46.5,44.8].map(doorwayPoint);
for(const [x,z] of approach)assert(map.open(x,z),'Walkable Science Center canopy was closed by the footprint');
travel(approach,3.1);travel([...approach].reverse(),8.4);
const last=approach.at(-1),eye=new T.Vector3(last[0],standingHeight(...last),last[1]);
const start=eye.clone();
collision.move(eye,sciV.clone().multiplyScalar(-1.6));
assert(eye.distanceTo(start)>.08&&eye.distanceTo(start)<.55,'Walker must reach the vestibule and stop at its glass doors');
const window=southFace(4,7.1),fin=southFace(5.04,7.1),door=southFace(1,1.85),canopy=southFace(1.4,4.5),sign=southFace(3.2,2.68);
assert(fin.v-window.v>.48&&fin.v-window.v<.90,'Science Center upper blades must stand clear of the glass');
assert(canopy.v-door.v>3.6&&canopy.v-door.v<4.4,'South entrance must be recessed under its canopy');
assert.match(sign.name,/science-entrance-sign/,'Science Center sign must face the public walk');

// Rays through the independent survey frame test the relief of the transept,
// the glazing behind the west gable, and open air between the belfry piers.
const ridge=new T.Vector3(23.9,0,4.19).normalize(),south=new T.Vector3(-ridge.z,0,ridge.x);
function hallPoint(u,y,v){
  return new T.Vector3(146,y,-553).addScaledVector(ridge,u).addScaledVector(south,v);
}
const southward=south.clone().negate();
const westRose=firstHit(hallPoint(-42,17,2.3),ridge,14);
assert(westRose&&westRose.object.name.includes('/memorial-west-rose')&&westRose.distance>8.6,
  'Annenberg western stained glass must sit behind the gable');
const doorLeaf=firstHit(hallPoint(27.4,2.4,29),southward,14);
const jamb=firstHit(hallPoint(29.1,2.4,29),southward,14);
assert(jamb&&doorLeaf&&doorLeaf.distance-jamb.distance>.50,'South transept door lost its recessed leaf');
const bay=firstHit(hallPoint(22.88,36.5,13),southward,11);
const pier=firstHit(hallPoint(23.71,36.5,13),southward,11);
assert(!bay&&pier&&pier.distance<4.7,'Memorial Hall belfry needs both an open bay and a solid intervening pier');

console.log('Verified north-campus camera links, three named arrivals, Plaza walking and running, Science Center shade and entrance relief, and Memorial Hall stained glass, portal and open belfry.');
