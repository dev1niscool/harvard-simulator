// Exercise the same Three.js raycast, rope and survey roof collisions as the browser.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createSwing} from '../src/swing.js';

let attached=false;
globalThis.document={querySelector:()=>({classList:{
  add:()=>{attached=true},remove:()=>{attached=false},
}})};
const scene=new THREE.Scene();
const architecture=new THREE.Group();
architecture.name='Campus architecture';
const box=new THREE.Mesh(new THREE.BoxGeometry(16,24,8),new THREE.MeshBasicMaterial());
box.position.set(0,12,-23);architecture.add(box);scene.add(architecture);
const world={meta:{bounds:[-100,-100,100,100]},buildings:[{
  ring:[[-8,-27],[8,-27],[8,-19],[-8,-19]],height:24,eave:24,meshes:[0],
}],meshes:[{start:0,count:6}]};
const roof=new Float32Array([-8,24,-27,8,24,-27,8,24,-19,-8,24,-27,8,24,-19,-8,24,-19]);
const messages=[];
const tether=createSwing(THREE,scene,world,roof,message=>messages.push(message));
const camera=new THREE.PerspectiveCamera();
camera.position.set(0,1.76,0);
camera.lookAt(0,17,-23);
assert.ok(tether.fire(camera));assert.ok(attached);
for(let i=0;i<35;i++)tether.update(camera.position,0,1,0,1/90);
assert.ok(camera.position.y>5&&camera.position.z<-1);
const release=camera.position.clone();tether.release();assert.equal(attached,false);
for(let i=0;i<15;i++)tether.update(camera.position,0,0,0,1/90);
assert.ok(camera.position.z<release.z-.2,'release must retain forward velocity');
tether.reset();camera.position.set(0,29,-23);
for(let i=0;i<160;i++)tether.update(camera.position,0,0,0,1/90);
assert.ok(Math.abs(camera.position.y-25.76)<.005,'player must land on measured roof');
camera.position.set(0,1.76,0);camera.lookAt(0,8,35);
assert.equal(tether.fire(camera),false,'an empty ray must miss');assert.equal(attached,false);
console.log('Web traversal verified: attach, climb, release momentum, measured roof landing, and sky miss.');

// A narrow visible wall can sit entirely outside the surveyed footprint.
// The previous point/roof sampler passed straight through this annex.
const annexScene=new THREE.Scene(),annexRoot=new THREE.Group();
annexRoot.name='Campus architecture';annexScene.add(annexRoot);
const annex=new THREE.Mesh(new THREE.BoxGeometry(12,8,.10),new THREE.MeshBasicMaterial());
annex.position.set(0,4,-4);annexRoot.add(annex);
const emptyWorld={meta:{bounds:[-100,-100,100,100]},buildings:[],meshes:[]};
const annexSwing=createSwing(THREE,annexScene,emptyWorld,null,()=>{});
const walker=new THREE.Vector3(0,1.76,0);
for(let i=0;i<195;i++)annexSwing.update(walker,0,1,0,1/90);
assert.ok(walker.z>=-3.67,'the player volume must stop before a thin rendered annex');

const {createCampusCollision,EYE_HEIGHT}=await import('../src/collision.js');
const {createFlight}=await import('../src/swing.js');
const volumeScene=new THREE.Scene(),volumeGroup=new THREE.Group();
volumeGroup.userData.webAnchor=true;volumeScene.add(volumeGroup);
function solid(x,y,z,w,h,d){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial());
  mesh.position.set(x,y,z);volumeGroup.add(mesh);
}
solid(0,4,-4,12,8,.1);solid(0,10,-3,14,.12,14);
const collision=createCampusCollision(THREE,volumeScene,emptyWorld);
const swept=(from,travel)=>{
  const pos=new THREE.Vector3(...from),velocity=new THREE.Vector3(...travel);
  const flags=collision.move(pos,velocity.clone(),velocity);
  return {pos,velocity,...flags};
};
let hit=swept([0,2,0],[3,0,-80]);
assert.ok(hit.wall&&hit.pos.z> -3.64&&hit.pos.z< -3.61,'an 80 m sweep must stop before the 10 cm wall');
assert.ok(Math.abs(hit.pos.x-3)<.001&&hit.velocity.z===0,'oblique contact retains tangential movement');
hit=swept([0,4,0],[0,90,0]);
assert.ok(hit.ceiling&&hit.pos.y<9.77&&hit.velocity.y===0,'swept head must stop below an overhang');
hit=swept([0,80,0],[0,-150,0]);
assert.ok(hit.grounded&&Math.abs(hit.pos.y-(10.06+EYE_HEIGHT))<.004,'falling onto a thin roof must not tunnel');
assert.ok(swept([6.2,2,0],[0,0,-80]).wall,'outer shoulder catches the wall corner');
assert.ok(!swept([6.4,2,0],[0,0,-80]).wall,'clearance beyond the player radius remains passable');
const fly=createFlight(THREE,collision),pilot=new THREE.Vector3(0,EYE_HEIGHT,0);
fly.update(pilot,0,0,0,1,false,.05);const initialLift=pilot.y-EYE_HEIGHT;
assert.ok(initialLift>0&&initialLift<.4,'flight eases into ascent');
for(let i=0;i<6;i++)fly.update(pilot,0,0,0,1,true,.5,3);
assert.ok(pilot.y<9.77&&pilot.y>9.7,'maximum-speed fly mode must stop against the underside');
fly.reset();pilot.set(0,3,0);fly.update(pilot,0,1,0,0,true,.65,3);
assert.ok(pilot.z> -3.64&&pilot.z< -3.61,'102 m/s flight must respect the thin wall even at low frame rate');

// Use the actual generated, instanced Harvard Square architecture to exercise
// the canopy and transparent glass beyond the municipal building polygons.
const {addSquareLandmarks}=await import('../src/square-landmarks.js');
const {readFile}=await import('node:fs/promises');
const originalFetch=globalThis.fetch,originalLoad=THREE.TextureLoader.prototype.load;
const squareScene=new THREE.Scene();
try{
  globalThis.fetch=async url=>new Response(await readFile(url),{status:200});
  THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
  await addSquareLandmarks(THREE,squareScene);
}finally{globalThis.fetch=originalFetch;THREE.TextureLoader.prototype.load=originalLoad}
const squareCollision=createCampusCollision(THREE,squareScene,{meta:{bounds:[-700,-1400,820,580]}});
const frame=(u,y,v)=>new THREE.Vector3(-161.37+.346*u+.938*v,y,-285.48-.938*u+.346*v);
const outside=frame(0,EYE_HEIGHT,3.6),lift=new THREE.Vector3(0,85,0);
assert.ok(squareCollision.move(outside,lift).ceiling&&outside.y>2.6&&outside.y<3.8,'the restored kiosk canopy stops a flying head from underneath');
const glass=frame(0,2,14),towardGlazing=new THREE.Vector3(-.938,0,-.346).multiplyScalar(70);
assert.ok(squareCollision.move(glass,towardGlazing).wall,'the actual kiosk glazing stops a fast horizontal approach');
const grounded=frame(0,90,0);
assert.ok(squareCollision.move(grounded,new THREE.Vector3(0,-150,0)).grounded&&grounded.y>5.5&&grounded.y<6.5,'web falls land on the restored curved kiosk roof');
console.log('Continuous player volume verified at walls, edges, roofs, undersides, 3× fly speed and the Harvard Square kiosk.');

const {createGroundMotion,standingHeight}=await import('../src/ground-motion.js');
const {carpenterRoutes}=await import('../src/carpenter-ramp.js');
const groundMotion=createGroundMotion(THREE,squareCollision,{open:()=>true});
for(const route of carpenterRoutes){
  const start=route[0],end=route.at(-1);
  const body=new THREE.Vector3(start.x,standingHeight(start.x,start.z),start.z);
  groundMotion.reset(true);
  for(let j=1;j<route.length;j++){
    const dx=route[j].x-route[j-1].x,dz=route[j].z-route[j-1].z;
    const steps=Math.ceil(Math.hypot(dx,dz)/.12);
    for(let k=0;k<steps;k++)groundMotion.update(body,dx/steps,dz/steps,.035);
  }
  assert.ok(Math.hypot(body.x-end.x,body.z-end.z)<.04,'body must follow the actual curved Carpenter ramp through its turns');
  assert.ok(Math.abs(body.y-EYE_HEIGHT-end.y)<.10,'body must arrive at the modeled deck height');
}
console.log('Both sloping Carpenter approaches and the raised central through-passage admit continuous movement.');
