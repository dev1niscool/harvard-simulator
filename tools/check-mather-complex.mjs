// Full-scene ray tests catch the real failure mode: valid detail hidden behind
// the survey shell on one side, although isolated elevation tests looked right.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {addRiverEastFronts} from '../src/river-east-fronts.js';
import {elevationFrame} from '../src/house-upgrades.js';
import {matherTowerRing,matherWallFrame} from '../src/mather-complex.js';

T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>new Response(await readFile(url));
const campus=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
const mather={...campus,buildings:campus.buildings.filter(b=>['513-3','513-4','999-373','999-398','999-3453','999-4240'].includes(b.id))};
const scene=new T.Scene();
await addBuildings(T,scene,mather);
addRiverEastFronts(T,scene,mather);
scene.updateMatrixWorld(true);
const meshes=[];
scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m);});

const ray=new T.Raycaster();
function sample(f,u,y) {
  ray.set(new T.Vector3(...f.at(u,y,2)),new T.Vector3(-f.nx,0,-f.nz));ray.far=2.8;
  const hit=ray.intersectObjects(meshes,false)[0];
  assert.ok(hit,'missing facade at '+[f.x,f.z,u,y]);
  return {key:hit.object.name,depth:2-hit.distance};
}
const south=matherWallFrame(elevationFrame,matherTowerRing[0],matherTowerRing[1]);
const north=matherWallFrame(elevationFrame,matherTowerRing[2],matherTowerRing[3]);
for(const f of [south,north]){
  const bay=f.width*.832/7;
  const y=f===south?19.64:24.51;
  const samples=Array.from({length:61},(_,j)=>sample(f,(j/60-.5)*bay*6.8,y));
  const windows=samples.filter(p=>p.key==='mather/solid-glass');
  const matrix=samples.filter(p=>p.key==='mather/solid-aggregate');
  assert.ok(windows.length>=7 && matrix.length>=7,'exposed glass and textured concrete on both elevations');
  assert.ok(Math.max(...matrix.map(p=>p.depth))-Math.min(...windows.map(p=>p.depth))>.34,'real sloped reveal');
  assert.ok(samples.every(p=>p.key.startsWith('mather/')),'original closed city facade cannot mask new glazing');
}
// Gazette's straight-on courtyard view shows a broad faceted centre post in
// every second bay. Its two shoulders recede from the middle toward the glass.
const northBay=north.width*.832/7,finU=-2*northBay-.018;
const finCentre=sample(north,finU,24.51);
for(const offset of [-.36,.36]){
  const shoulder=sample(north,finU+offset,24.51);
  assert.equal(shoulder.key,'mather/solid-aggregate');
  assert.ok(finCentre.depth-shoulder.depth>.10,'broad warm centre post with two sloping shoulders');
}
const beltY=11.74;
assert.match(sample(south,0,beltY).key,/board-concrete/,'the centre bay of the river belt is concrete');
assert.equal(sample(south,-south.width*.832/7,beltY).key,'mather/solid-glass');
assert.doesNotMatch(sample(north,0,beltY).key,/board-concrete/,'no intermediate belt across the north face');
const hall=matherWallFrame(elevationFrame,[97.71,341.67],[123.03,350.73],[-.336,.942]);
assert.equal(sample(hall,.65,4.1).key,'mather/solid-glass','upper glazing on the river-facing dining commons');
assert.equal(sample(hall,-.52,.13).key,'mather/solid-concrete','pale base under the dining room');
const westEnd=matherWallFrame(elevationFrame,[94.08,337.14],[96.97,329.02],[-.943,-.334]);
assert.match(sample(westEnd,0,3.2).key,/mather-brick/,'the archival west end wall is solid brick');
const flaggBlock=matherWallFrame(elevationFrame,[124.31,351.19],[128.54,351.19],[0,1]);
const cowperthwaiteBlock=matherWallFrame(elevationFrame,[139.80,252.3],[144.50,254.0],[.34,-.94]);
assert.match(sample(flaggBlock,0,1.25).key,/board-concrete/,'river-side accessory has a solid exterior');
assert.equal(sample(cowperthwaiteBlock,.45,1.25).key,'mather/solid-glass','the street entrance booth has glazing under a projecting cap');
console.log('Verified paired Mather curtain walls, asymmetric tower belts, dining-hall glazing and survey shell registration.');
