import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import * as THREE from '../vendor/three.module.min.js';
import { addRiverHouseOrnaments, ornamentSites } from '../src/river-house-ornaments.js';

const referenceDirectory = new URL('../assets/references/river-house-ornament/',import.meta.url);
const references = JSON.parse(await readFile(new URL('sources.json',referenceDirectory)));
const houses = new Set(references.map(reference=>reference.place));
assert.equal(houses.size,9,'The field study includes all nine river Houses');
for(const ref of references){
  assert(ref.credit && ref.caption && ref.source.startsWith('https://') && ref.original.startsWith('https://'));
  const webp=await readFile(new URL('../'+ref.file,import.meta.url));
  assert.equal(webp.subarray(8,12).toString(),'WEBP');
}
const asset=new URL('../assets/river-house-ornaments.bin',import.meta.url);
const raw=await readFile(asset);
assert.deepEqual(gunzipSync(await readFile(new URL(asset.href+'.gz'))),raw);
globalThis.fetch=async url=>new Response(await readFile(new URL(url)));
const scene=new THREE.Scene();
await addRiverHouseOrnaments(THREE,scene);
const group=scene.getObjectByName('River House architectural ornaments');
assert.equal(group.children.length,6);
assert.equal(new Set(ornamentSites.map(site=>site.model)).size,4);
const minimumNearDepth={smith:.55,mather:.70,stone:1.15,urn:.48};
const camera=new THREE.PerspectiveCamera();
for(const [index,lod] of group.children.entries()){
  const [near,far]=lod.levels.map(level=>level.object);
  const site=ornamentSites[index];
  assert.equal(near.userData.noPlayerCollision,true);
  assert.equal(far.userData.noPlayerCollision,true);
  for(const mesh of [near,far]){
    const geometry=mesh.geometry;
    geometry.computeBoundingBox();
    const count=geometry.attributes.position.count;
    assert.equal(geometry.attributes.normal.count,count);
    assert.equal(geometry.attributes.color.count,count);
    for(const i of geometry.index.array)assert(i<count);
  }
  const size=near.geometry.boundingBox.getSize(new THREE.Vector3());
  assert(size.z>minimumNearDepth[site.model],site.name+' has freestanding relief');
  assert(far.geometry.index.count<near.geometry.index.count/7,site.name+' reduces distant work');
  camera.position.copy(lod.position).add(new THREE.Vector3(0,0,5));
  camera.updateMatrixWorld();lod.updateMatrixWorld();lod.update(camera);
  assert(near.visible&&!far.visible);
  camera.position.z+=200;camera.updateMatrixWorld();lod.update(camera);
  assert(far.visible&&!near.visible);
}
assert.equal(group.children[2].levels[0].object.geometry,group.children[3].levels[0].object.geometry);
assert.equal(group.children[4].levels[0].object.geometry,group.children[5].levels[0].object.geometry);
console.log('Verified four Blender models, six placements, distance levels and '+references.length+' River House photographs.');
