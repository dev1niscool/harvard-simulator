import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {lidarRoofForms} from '../src/lidar-roof-data.js';
import {lidarRidges} from '../src/lidar-ridge-data.js';
import {measuredRoofVertices,measuredSeamY} from '../src/lidar-ridges.js';
import {addLidarRoofForms} from '../src/lidar-roof-forms.js';
import {createCampusCollision} from '../src/collision.js';
import {towerPhotoOffsets} from '../src/lidar-tower-offsets.js';

const read=name=>readFile(new URL('../'+name,import.meta.url));
const world=JSON.parse(await read('assets/world.json'));
const archive=JSON.parse(await read('research/lidar-roof-registration.json')).buildings;
const structures=await read('assets/structures.bin');
const scene=new T.Scene(),architecture=new T.Group(),texture=new T.MeshLambertMaterial();
architecture.name='Campus architecture';
const existing=new T.Group();
existing.name='Building surfaces/roof-photo-0';
existing.material=texture;
architecture.add(existing);
scene.add(architecture);
const measured=addLidarRoofForms(T,scene,world);
const collision=createCampusCollision(T,scene,world);
const forms=Object.values(lidarRoofForms).flat();
const reviewedForms=(await read('research/lidar-roof-review.csv')).toString().trim().split('\n').slice(1);
const reviewedRidges=JSON.parse(await read('research/lidar-ridge-review.json'));
assert.equal(forms.length,reviewedForms.length);
assert.equal(Object.values(lidarRidges).flat().length,reviewedRidges.length);
assert.equal(collision.triangleCount,forms.length*10);
assert.equal(measured.children.length,2);
const caps=measured.children.find(m=>m.material===texture);
assert.equal(caps.geometry.getAttribute('uv').count,forms.length*6);
for(const form of forms){
  assert(form.holdout>=5 && form.training>form.holdout && form.before-form.after>.32);
  const top=new T.Vector3();
  for(const [x,z,low,y] of form.ring){
    assert(y>low+.19);
    top.add(new T.Vector3(x,y,z));
  }
  top.divideScalar(4);
  const hit=collision.raycast(top.clone().add(new T.Vector3(0,2,0)),new T.Vector3(0,-1,0),4);
  assert(hit?.webAnchor && Math.abs(hit.point.y-top.y)<.01,'Missing measured roof collision '+top.toArray());
}
for(const [id,ridges] of Object.entries(lidarRidges)){
  const record=world.meshes.find(m=>m.id===id);
  const original=new Float32Array(structures.buffer,structures.byteOffset+record.start*12,record.count*3);
  const updated=measuredRoofVertices(id,original);
  const counts=new Map();
  for(let j=0;j<original.length;j+=3){
    assert.equal(updated[j],original[j]);
    assert.equal(updated[j+2],original[j+2]);
    const row=ridges.find(r=>r.vertices.some(v=>v.every((p,k)=>Math.round(p*100)===Math.round(original[j+k]*100))));
    if(!row){assert.equal(updated[j+1],original[j+1]);continue}
    assert(Math.abs(updated[j+1]-(original[j+1]+row.delta))<.00002);
    assert(Math.abs(measuredSeamY(...original.subarray(j,j+3))-updated[j+1])<.00002);
    counts.set(row,(counts.get(row)||0)+1);
  }
  for(const ridge of ridges){
    assert(counts.get(ridge)>=4);
    assert(ridge.training>ridge.holdout && ridge.after<ridge.before);
  }
}
for(const row of archive){
  assert(row.training>0 && row.holdout>0 && row.after<row.before);
  assert(Math.hypot(...row.photoOffsetM.map((p,i)=>p-row.independentOffsetM[i]))<.60);
  assert(row.brightnessEdgeGain>=.11);
  if(row.atHeightOffsetM)assert(row.afterWithRelief<row.after && row.referenceHeightM>4);
  if(towerPhotoOffsets[row.id]){
    const deck={'498-2':[34.63,-2.43,-1.05],'498-6':[34.87,-2.10,-.49],'513-4':[56.85,-2.25,2.20]}[row.id];
    const expected=row.atHeightOffsetM?.map((v,i)=>(v+deck[i+1])*deck[0]/row.referenceHeightM-deck[i+1])||row.photoOffsetM;
    assert(expected.every((v,i)=>Math.abs(towerPhotoOffsets[row.id][i]-v)<.001));
  }
}
console.log('Verified '+forms.length+' measured roof forms in rendering and collision, '+Object.values(lidarRidges).flat().length+' ridge corrections, and '+archive.length+' registered roof photographs.');
