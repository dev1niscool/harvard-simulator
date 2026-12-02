import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {createCampusCollision} from '../src/collision.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {makeNavigator} from '../src/navigation.js';
import {addHouseUpgrades,elevationFrame} from '../src/house-upgrades.js';

const {addHouseWestRefinements,isBlythPorchWall}=await import('../src/house-west-refinements.js').catch(()=>({}));
assert.equal(typeof addHouseWestRefinements,'function','The five surveyed residential elevations must be available to the game');
const {glazingLayout}=await import('../src/glazing-layouts.js');
const panes=glazingLayout('residential-joinery');
assert(panes,'Photographed residential glass participates in day and evening light');
const inPane=(x,y)=>panes.windows.some(([l,b,r,t])=>x>l&&x<r&&y>b&&y<t);
assert(inPane(.125,.80),'Whitman sash receives the daylight reflection');
assert(!inPane(.125,.25),'The Holmes inscription remains limestone at night');
assert(!inPane(.625,.65),'The painted Holmes door remains blue at night');
const root=new URL('../assets/',import.meta.url);
const world=JSON.parse(await readFile(new URL('world.json',root)));
const buffer=await readFile(new URL('structures.bin',root));
const vertices=new Float32Array(buffer.buffer,buffer.byteOffset,buffer.length/4);
const blyth=world.meshes.find(m=>m.id==='437-7');
let shell=0;
for(let i=blyth.start*3;i<(blyth.start+blyth.count)*3;i+=9){
  if(isBlythPorchWall(vertices.subarray(i,i+3),vertices.subarray(i+3,i+6),vertices.subarray(i+6,i+9)))shell++;
}
assert.equal(shell,6,'The survey has six vertical triangles below the porch deck');

T.TextureLoader.prototype.load=()=>new T.Texture();
const scene=new T.Scene();
addHouseWestRefinements(T,scene,world);
scene.updateMatrixWorld(true);
const group=scene.getObjectByName('Residential exteriors at the river and Quad');
const ray=new T.Raycaster();
function hit(id,f,u,y){
  ray.set(new T.Vector3(...f.at(u,y,6)),new T.Vector3(-f.nx,0,-f.nz));
  return 6-(ray.intersectObjects(group.children.filter(m=>m.name.startsWith(id+'/')),false)[0]?.distance??Infinity);
}
const eliot=elevationFrame(-283.081,118.311,.1646,.9864);
assert(hit('eliot',eliot,0,8.56)+.14<hit('eliot',eliot,.90,8.56),'Eliot sash recess within its brick jamb');
const blythFront=elevationFrame(-95.184,123.954,-.3346,.94235);
assert(hit('winthrop',blythFront,0,2.30)<.55,'Open air in front of the Blyth porch door');
assert(hit('winthrop',blythFront,1.72,2.30)>1.9,'Freestanding Blyth porch column');
const whitman=elevationFrame(-530.637,-1147.709,.5239,.8518);
assert(hit('cabot',whitman,0,3.40)+.13<hit('cabot',whitman,1.05,3.40),'Whitman sash set inside the limestone casing');
const daniels=elevationFrame(-681.339,-1140.485,.5288,.8487);
assert(hit('currier',daniels,-3.15,9.15)>hit('currier',daniels,-5.65,9.15)+.14,'Daniels brick infill stands forward of the ribbon glazing');
const holmes=elevationFrame(-695.437,-1239.034,-.8468,.5319);
assert(hit('pforzheimer',holmes,0,2.55)+.18<hit('pforzheimer',holmes,.92,2.55),'Holmes door recessed behind the stone casing');
assert(hit('pforzheimer',holmes,0,.2)>2.5,'Holmes entrance stair projects onto the approach');
const land=makeNavigator(world);
const atDoor=blythFront.at(-1.10,0,.76);
assert(land.open(atDoor[0],atDoor[2]),'The covered side of the porch remains selectable beside the door');
const collision=createCampusCollision(T,scene,world);
function walk(f,start,end){
  const a=f.at(start[0],0,start[1]),b=f.at(end[0],0,end[1]);
  const player=new T.Vector3(a[0],standingHeight(a[0],a[2]),a[2]);
  const motion=createGroundMotion(T,collision,land);
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])*12);
  for(let i=0;i<count;i++)motion.update(player,(b[0]-a[0])/count,(b[2]-a[2])/count,1/30);
  assert(Math.hypot(player.x-b[0],player.z-b[2])<.14,'Walking route blocked at '+player.toArray());
  return player.y;
}
for(const f of [eliot,blythFront,whitman,daniels,holmes])walk(f,[-2.5,5.5],[2.5,5.5]);
assert(walk(holmes,[0,4.5],[0,1.40])>2.73,'Climb the Holmes stair to its landing');
assert(walk(blythFront,[0,4.50],[0,1.20])>2.14,'Climb onto the covered Blyth porch');
for(const m of group.children){
  assert(m.geometry.attributes.position.array.every(Number.isFinite));
  assert(m.geometry.attributes.uv.array.every(Number.isFinite));
}
console.log('Verified five surveyed residential facades, window and door recesses, six removed porch wall triangles and open porch clearance.');

// Probe the Quad entrance at the measured plane, including its photographed upper storey.
globalThis.fetch = async url => {
  try { return new Response(await readFile(url)); }
  catch { return new Response(null, {status:404}); }
};
const entrances=new T.Scene();
await addHouseUpgrades(T,entrances,{...world, meshes:[], buildings:[]});
entrances.updateMatrixWorld(true);
const upper=entrances.getObjectByName('currier/currier-glass');
const front=elevationFrame(-693.9445,-1204.918,11.912,-7.269);
function paneDepth(u) {
  ray.set(new T.Vector3(...front.at(u,7.1,2)),new T.Vector3(-front.nx,0,-front.nz));
  return 2-(ray.intersectObject(upper,false)[0]?.distance??Infinity);
}
for(const left of [-6.975,-2.325,2.325]){
  assert(paneDepth(left+2.80)-paneDepth(left+.55)>.16,'Each tall Currier light is inset behind the brick panel');
}
