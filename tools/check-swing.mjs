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
  const {addSquareHub}=await import('../src/square-hub.js');
  addSquareHub(THREE,squareScene,{buildings:[{id:'357-1'}]});
}finally{globalThis.fetch=originalFetch;THREE.TextureLoader.prototype.load=originalLoad}
const squareCollision=createCampusCollision(THREE,squareScene,{meta:{bounds:[-700,-1400,820,580]}});
const frame=(u,y,v)=>new THREE.Vector3(-161.37+.346*u+.938*v,y,-285.48-.938*u+.346*v);
const outside=frame(0,EYE_HEIGHT,3.6),lift=new THREE.Vector3(0,85,0);
assert.ok(squareCollision.move(outside,lift).ceiling&&outside.y>2.6&&outside.y<3.8,'the restored kiosk canopy stops a flying head from underneath');
const glass=frame(3.7,2,14),towardGlazing=new THREE.Vector3(-.938,0,-.346).multiplyScalar(70);
assert.ok(squareCollision.move(glass,towardGlazing).wall,'the actual kiosk glazing stops a fast horizontal approach');
const grounded=frame(0,90,0);
assert.ok(squareCollision.move(grounded,new THREE.Vector3(0,-150,0)).grounded&&grounded.y>5.5&&grounded.y<6.5,'web falls land on the restored curved kiosk roof');
console.log('Continuous player volume verified at walls, edges, roofs, undersides, 3× fly speed and the Harvard Square kiosk.');

const {createGroundMotion,standingHeight}=await import('../src/ground-motion.js');
const {carpenterRoutes}=await import('../src/carpenter-ramp.js');
const groundMotion=createGroundMotion(THREE,squareCollision,{open:()=>true});
const threshold=frame(0,EYE_HEIGHT,5);
for(let i=0;i<100;i++)groundMotion.update(threshold,-.0938,-.0346,1/31);
assert.ok(threshold.distanceTo(frame(0,EYE_HEIGHT,-5))<.025,'the gap between the angled kiosk doors is walkable across the raised floor');
groundMotion.reset(true);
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

// The shallow trim on these two otherwise open piers leaves 0.61 m between
// them. Walking shoulders can brush past; airborne and web bodies still have
// the original 0.64 m lateral clearance, even at maximum speed.
const trimScene=new THREE.Scene(),jambs=new THREE.Group();
jambs.userData.webAnchor=true;trimScene.add(jambs);
for(const x of [-1.305,1.305]){
  const jamb=new THREE.Mesh(new THREE.BoxGeometry(2,4,.12),new THREE.MeshBasicMaterial());
  jamb.position.set(x,2,0);jambs.add(jamb);
}
const trim=createCampusCollision(THREE,trimScene,emptyWorld);
const onFoot=createGroundMotion(THREE,trim,{open:()=>true});
const foot=new THREE.Vector3(0,EYE_HEIGHT,2),stone=new THREE.Vector3(.75,EYE_HEIGHT,2);
for(const p of [foot,stone]){
  onFoot.reset(true);
  for(let j=0;j<40;j++)onFoot.update(p,0,-.1,1/30);
}
assert(foot.z< -1.98,'A walker clears the two projecting jambs');
assert(stone.z>.34&&stone.z<.36,'Walking directly at a stone pier stays blocked');
const inFlight=createFlight(THREE,trim),inWeb=createSwing(THREE,trimScene,emptyWorld,null,()=>{},trim);
const flyer=new THREE.Vector3(0,2.1,2),swinger=flyer.clone();
for(let j=0;j<90;j++){
  inFlight.update(flyer,0,1,0,0,false,1/60,3);
  inWeb.update(swinger,0,1,0,1/60,3);
}
for(const p of [flyer,swinger])assert(p.z>.37&&p.z<.40,'Airborne mode keeps full clearance against doorway trim');
// Switching modes while one's shoulders are already touching the trim must
// permit backing out and prevent deeper motion through the stone.
const shoulder=new THREE.Vector3(-.97,EYE_HEIGHT,stone.z);
trim.move(shoulder,new THREE.Vector3(0,0,-15));
assert(shoulder.z>.34,'Mode change against a pier cannot tunnel forward');
trim.move(shoulder,new THREE.Vector3(0,0,.75));
assert(shoulder.z>1,'A player can back out after switching modes beside a pier');
console.log('Verified walking clearance at shallow trim, solid piers, unchanged fly/web volume and recovery after a mode switch.');
