// Exercise the actual measured shell, instanced finish meshes and character
// controller together, without a WebGL context or a browser image decoder.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {addBuildings} from '../src/buildings.js';
import {addYardMonuments} from '../src/yard-monuments.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js';
import {createGroundMotion} from '../src/ground-motion.js';

const world=JSON.parse(readFileSync(new URL('../assets/world.json',import.meta.url)));
const selected={...world,trees:[],buildings:world.buildings.filter(b=>b.id==='318-24')};
const scene=new T.Scene(),load=T.TextureLoader.prototype.load,fetchAsset=globalThis.fetch;
try{
  T.TextureLoader.prototype.load=url=>{
    const texture=new T.Texture();texture.name=new URL(url).pathname.split('/').pop();return texture;
  };
  globalThis.fetch=async url=>new Response(readFileSync(new URL(url)));
  await addBuildings(T,scene,selected);
  addYardMonuments(T,scene,selected).userData.webAnchor=true;
}finally{
  T.TextureLoader.prototype.load=load;
  globalThis.fetch=fetchAsset;
}

const collision=createCampusCollision(T,scene,selected);
const normal=new T.Vector3(9.6,0,-40.9).normalize(),bay=37.7/11;
function pose(u,y,v){
  return new T.Vector3(51.05+u*normal.z,y,-312.6-u*normal.x).addScaledVector(normal,v);
}
function probe(u,y,expected){
  const ray=new T.Raycaster(pose(u,y,6),normal.clone().negate());
  const hit=ray.intersectObjects(scene.children)[0];
  assert.equal(hit?.object.material.map?.name,expected,'Visible surface at '+[u,y]);
  return hit;
}
const left=probe(-8,19.9,'widener-frieze.webp'),right=probe(8,19.9,'widener-frieze.webp');
assert(left.uv.x<right.uv.x,'Inscription must read left to right from the Yard');
for(let i=-5;i<=5;i++){
  const x=i*bay;
  probe(x,14.44,'widener-sash.webp');
  if(Math.abs(i)<2)probe(x+.29,6.56,'widener-door.webp');
  else{
    const glass=probe(x,6.56,'widener-sash.webp');
    const wall=probe(x+.86,6.56,'brick.webp');
    assert(Math.abs(glass.distance-wall.distance-.24)<.005,'24 cm glazing recess');
  }
}

for(const u of [-4*bay,0,4*bay]){
  const motion=createGroundMotion(T,collision,{open:()=>true});
  const start=pose(u,EYE_HEIGHT,13.5),visitor=start.clone();
  function walk(step){
    for(let i=0;i<145;i++)motion.update(visitor,step*normal.x,step*normal.z,1/60);
  }
  walk(-.10);
  assert(visitor.distanceTo(pose(u,EYE_HEIGHT+4.78,-1))<.03,'Clear path onto landing at '+u);
  walk(.10);
  assert(visitor.distanceTo(start)<.03,'Clear path down to the Yard at '+u);
}
console.log('Verified Widener inscription, 22 openings and three uphill and downhill stair paths.');
