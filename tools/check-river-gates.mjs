import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createCampusCollision, EYE_HEIGHT} from '../src/collision.js';
import {createElevationBatch} from '../src/house-upgrades.js';
import {addRiverStreets} from '../src/river-streets.js';

// A CPU-only scene exercises the rendered gates' real simplified collision mesh.
THREE.TextureLoader.prototype.load = () => new THREE.Texture();
const scene = new THREE.Scene();
addRiverStreets(THREE, scene, createElevationBatch);
const collision = createCampusCollision(THREE, scene, {meta:{bounds:[-600,-100,500,500]}});
const gates = [
  ['Winthrop', -188.65, 50.86, -.971, -.238, 1.65],
  ['Fly Club', -192.77, 95.49, 1, -.011, 1.99],
  ['Eliot', -353.70, 125.47, .997, -.077, 2.18],
  ['Gore', -147.03, 110.34, .9484, .317, 2.12],
  ['Standish', -231.42, 102.53, .989, -.146, 1.79]
];
for (const [name,x,z,ux,uz,pier] of gates) {
  const point = (offset,depth) => new THREE.Vector3(x + ux*offset - uz*depth,EYE_HEIGHT,z + uz*offset + ux*depth);
  for (const offset of [-pier,0,pier]) {
    const start=point(offset,4), end=point(offset,-4), player=start.clone();
    collision.move(player,end.clone().sub(start));
    if (offset===0) assert(player.distanceTo(end)<.06, name+' gate must admit the player');
    else assert(player.distanceTo(start)<4, name+' masonry pier must stop the player');
  }
  if (['Winthrop','Fly Club','Eliot'].includes(name)) {
    const eye=point(0,0);
    collision.move(eye,new THREE.Vector3(0,9,0));
    assert(eye.y<5.9,name+' overhead must stop upward flight');
  }
}
console.log('Verified five river gate openings, ten masonry piers, and three overheads.');
