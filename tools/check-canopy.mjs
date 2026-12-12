import assert from 'node:assert/strict';
import {trackSun} from '../src/sun-shadow.js';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import {addCanopy,makeTreeForm,presentTree,treeSize,trunkPoint} from '../src/canopy.js';

const inventory=JSON.parse(readFileSync(new URL('../assets/world.json',import.meta.url)));
const tree=treeSize({id:'sample',species:'American elm',diameter:23,height:26.2,radius:10.6});
assert.equal(tree.height,26.2);
assert.equal(tree.radius,10.6);
assert.equal(tree.trunkRadius,23*.0127);
for(const [i,row] of inventory.treeData.entries()){
  const measured=treeSize(row,i);
  if(row.height)assert.equal(measured.height,row.height);
  if(row.radius)assert.equal(measured.radius,row.radius);
  if(row.diameter>0)assert.equal(measured.trunkRadius,row.diameter*.0127);
}
assert.deepEqual(treeSize({id:'missing',species:'Honeylocust'}),treeSize({id:'missing',species:'Honeylocust'}));
const oldRamp=inventory.treeData.filter(row=>!presentTree(row)).map(row=>row.id).sort();
assert.deepEqual(oldRamp,['H1545120','H1545121']);

for(const kind of ['elm','compound','oak','round','plane','small','conifer']){
  for(const variant of [0,1]){
    const model=makeTreeForm(THREE,kind,variant),p=model.leaves.attributes.position;
    let radius=0,height=0;
    for(let i=0;i<p.count;i++){
      radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)));
      height=Math.max(height,p.getY(i));
    }
    assert.ok(Math.abs(height-1)<1e-5&&Math.abs(radius-1)<1e-5,kind+' fits its survey envelope');
  }
}
// Replay one low-memory walk and one high-altitude teleport. Leaf geometry must
// stay bounded to nearby trees and every distant tree must return after takeoff.
const gardenIndex=inventory.treeData.findIndex(row=>row.id==='H1543914');
const beech=inventory.treeData[gardenIndex],gardenPoint=trunkPoint(inventory.trees[gardenIndex],beech);
assert.deepEqual(gardenPoint,[-258.3,-6.5]);
assert.deepEqual(inventory.trees[gardenIndex],[-260.7,-2.7]);
assert.equal(treeSize(beech,gardenIndex).height,10.8);
assert.equal(treeSize(beech,gardenIndex).radius,6.3);
const group=new THREE.Group(),canopy=addCanopy(THREE,group,inventory,()=>new THREE.Texture(),true);
canopy.update(56.5,1.8,-341.3,false);
const nearTrees=()=>group.children.filter(m=>m.name.startsWith('Nearby')&&m.name.endsWith('foliage')).reduce((n,m)=>n+m.count,0);
const settled=nearTrees();
assert.ok(settled>10&&settled<110);
// Rotate without moving. Off-camera stems and crowns must still participate
// in the shadow pass, with exactly the same scale and species tint.
const camera=new THREE.PerspectiveCamera(65,1.6,.1,1250);
camera.position.set(56.5,1.8,-341.3);
const batches=group.children.filter(m=>m.name.startsWith('Nearby'));
function instances(mesh){
  const result=[],extra=mesh.instanceColor||mesh.geometry.attributes.stemScale;
  for(let i=0;i<mesh.count;i++){
    const transform=mesh.instanceMatrix.array.subarray(16*i,16*i+16);
    const attribute=extra.array.subarray(i*extra.itemSize,(i+1)*extra.itemSize);
    result.push([...transform,...attribute].join(','));
  }
  return result.sort();
}
const all=batches.map(instances);
function turn(angle){
  camera.rotation.y=angle;
  canopy.update(56.5,1.8,-341.3,false,false,camera);
  assert(nearTrees()>0&&nearTrees()<settled);
  const visible=batches.map(instances);
  for(const [i,m] of batches.entries()){
    m.onBeforeShadow();
    assert.deepEqual(instances(m),all[i]);
    m.onAfterShadow();
    assert.deepEqual(instances(m),visible[i]);
  }
  return visible;
}
const north=turn(0);
const versions=batches.map(m=>m.instanceMatrix.version);
assert.deepEqual(turn(0),north);
assert.deepEqual(batches.map(m=>m.instanceMatrix.version),versions);
assert.notDeepEqual(turn(Math.PI),north);
assert.deepEqual(turn(0),north);
canopy.update(56.5,1.8,-341.3,false);
assert.deepEqual(batches.map(instances),all);
canopy.update(56.5,1.8,-341.3,false,true);
assert.ok(nearTrees()<settled);
canopy.update(56.5,1.8,-341.3,false,false);
assert.equal(nearTrees(),settled);
canopy.update(56.5,300,-341.3,false);
assert.equal(nearTrees(),0);
for(const t of canopy.data)assert.ok(t.tile.mesh.instanceMatrix.array[t.slot*16]>0);
const far=group.children.find(m=>m.name==='Distant Cambridge tree crowns');
assert.ok(far.castShadow&&far.customDepthMaterial.map===far.material.map);
const wood=group.children.find(m=>m.name.endsWith('trunks and branches'));
assert.equal(wood.customDepthMaterial.onBeforeCompile,wood.material.onBeforeCompile);
const sun=new THREE.DirectionalLight(),light=new THREE.Vector3(-100,185,115);
const track=trackSun(THREE,sun);
assert.ok(track(10,2,-20,light));
const closeRange=sun.shadow.camera.right;
assert.ok(!track(10,5,-21,light));
assert.ok(track(10,145,-21,light));
const highRange=sun.shadow.camera.right;
assert.ok(highRange>closeRange*4);
assert.ok(!track(10,144,-21,light));
assert.ok(track(10,2,-21,light));
assert.equal(sun.shadow.camera.right,closeRange);
assert.ok(track(10,2,-21,light.set(-100,49,115)));
assert.ok(sun.position.clone().sub(sun.target.position).angleTo(light)<1e-6);
console.log('Verified surveyed tree dimensions, 14 crown forms, ramp clearance and airborne foliage switching.');
