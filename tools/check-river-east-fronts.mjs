// Run from Node without a WebGL context; the geometry is identical to the game.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import { elevationFrame } from '../src/house-upgrades.js';
import { addRiverEastFronts } from '../src/river-east-fronts.js';

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
T.TextureLoader.prototype.load=()=>new T.Texture();
const scene=new T.Scene();
let baseDusk;
scene.userData.setWindowDusk=value=>{baseDusk=value};
addRiverEastFronts(T,scene,world);
scene.updateMatrixWorld(true);
const group=scene.getObjectByName('Five river House elevations');
assert(group?.userData.webAnchor);
const ray=new T.Raycaster();

function depth(house,f,u,y) {
  ray.set(new T.Vector3(...f.at(u,y,1)),new T.Vector3(-f.nx,0,-f.nz));
  return 1-ray.intersectObjects(group.children.filter(m=>m.visible&&m.name.startsWith(house+'/')),false)[0]?.distance;
}
function setback(house,f,wall,glass,y,expected,tolerance=.004){
  const solid=depth(house,f,wall,y),pane=depth(house,f,glass,y);
  assert(Math.abs(solid-pane-expected)<tolerance,house+' recessed glass depth '+[solid,pane,expected]);
  return Math.round((solid-pane)*1000);
}
const frames={
  adams:elevationFrame(-65.80,-98.40,-.33035,.94386),
  quincy:elevationFrame(-26.45,52.65,.9145,.4046),
  mather:elevationFrame(126.30,283.55,.9429,.3332),
  lowell:elevationFrame(-102.80,-7.81,-.407,.914),
  leverett:elevationFrame(21.25,181.15,.94165,.33661)
};
const offsets={
  claverly:setback('adams',frames.adams,-6.135,-6.97,12.9,.175),
  stone:setback('quincy',frames.quincy,-5.31,-6.18,9.11,.190),
  lowell:setback('lowell',frames.lowell,-3.09,-3.80,9.55,.17),
  mather:setback('mather',frames.mather,1.58,3.58,7.31,.27,.025)
};
function through(house,f,u,y,range){
  ray.set(new T.Vector3(...f.at(u,y,4)),new T.Vector3(-f.nx,0,-f.nz));
  const hits=ray.intersectObjects(group.children.filter(m=>m.visible&&m.name.startsWith(house+'/')),false);
  return !hits.length||hits[0].distance>range;
}
for(const offset of [-1.25,0,1.25]){
  assert(through('quincy',frames.quincy,offset,1.78,17),'Old Quincy open axis');
  assert(through('leverett',frames.leverett,4.694+offset,2.46,18),'Leverett through-library entrance');
  assert(through('lowell',frames.lowell,offset,1.85,10),'Lowell retained public passage');
}
assert(depth('lowell',frames.lowell,0,16.50)>.30,'Lowell sculpted tympanum');
assert(depth('leverett',frames.leverett,0,5.63)>.42,'Leverett projecting screen');
const light=group.getObjectByName('mather/night-pane');
assert(light&&!light.visible);
for(const dusk of [true,false]){
  scene.userData.setWindowDusk(dusk);
  assert.equal(dusk,baseDusk);
  assert.equal(light.visible,dusk);
}
let triangles=0;
for(const mesh of group.children){
  const positions=mesh.geometry.attributes.position;
  assert(positions.array.every(Number.isFinite));
  triangles+=positions.count/3;
}
console.log('Registered river House facades',JSON.stringify({glassSetbackMillimetres:offsets,meshes:group.children.length,triangles,openTraversals:9,afterDark:true}));
