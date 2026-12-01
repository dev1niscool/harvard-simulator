import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {addYardMonuments} from '../src/yard-monuments.js';
import {createCampusCollision} from '../src/collision.js';
import {createGroundMotion} from '../src/ground-motion.js';
import {windowLayout} from '../src/window-layouts.js';

const world=JSON.parse(fs.readFileSync(new URL('../assets/world.json',import.meta.url)));
const sources=JSON.parse(fs.readFileSync(new URL('../assets/references/yard-facade-depth/sources.json',import.meta.url)));
for(const source of sources){
  assert(source.credit&&source.source.startsWith('https://'));
  for(const file of [source.file,...(source.materials||[])])assert(fs.existsSync(new URL('../'+file,import.meta.url)),file);
}
assert.equal(windowLayout('../dorms/hollis-east').windows.length,44);
assert.equal(windowLayout('../dorms/grays-north').windows.length,47);

// Construct the live architecture batches without an image decoder or WebGL.
// Exercise the same collision grid and step heights used by a walking visitor.
const saved=THREE.TextureLoader.prototype.load;
THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
const scene=new THREE.Scene();
try{
  const ids=new Set(['318-17','318-2','318-12']);
  const selected={...world,trees:[],buildings:world.buildings.filter(b=>ids.has(b.id))};
  const monuments=addYardMonuments(THREE,scene,selected);
  monuments.userData.webAnchor=true;
  const collision=createCampusCollision(THREE,scene,selected);
  const paths=[
    ['Sever',111.74,-377.04,-.973,-.230,3.5,.74,.916],
    ['Thayer',13.3888,-450.0011,-.9746,-.2238,3.2,.84,.622],
    ['Hollis',-63.1096,-445.5092,.973,.2309,2.5,.58,.322]
  ];
  for(const [name,x,z,nx,nz,start,end,height] of paths){
    const motion=createGroundMotion(THREE,collision,{open:()=>true});
    const visitor=new THREE.Vector3(x+nx*start,1.76,z+nz*start);
    for(let i=0;i<160;i++)motion.update(visitor,(end-start)*nx/160,(end-start)*nz/160,1/85);
    const offset=Math.hypot(visitor.x-(x+nx*end),visitor.z-(z+nz*end));
    assert(offset<.16&&Math.abs(visitor.y-1.76-height)<.02,name+' entrance threshold');
  }
}finally{THREE.TextureLoader.prototype.load=saved}
console.log('Verified the Sever, Thayer and Hollis thresholds and 91 photo-registered dormitory openings.');
