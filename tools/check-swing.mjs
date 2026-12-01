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
