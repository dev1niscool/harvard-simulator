import assert from 'node:assert/strict';
import {createRenderBudget,surveyFurniture} from '../src/render-budget.js';
import * as THREE from '../vendor/three.module.min.js';
import {campusLife} from '../src/campus-life.js';

const soft=createRenderBudget(1.25,true);
assert.deepEqual(soft.setting(0,false),{ratio:1.25,compactCrowns:false});
assert.ok(soft.setting(100,true).ratio<1);
assert.equal(soft.peopleInterval,Infinity);
assert.equal(soft.setting(950,false).ratio,1.25);
const normal=createRenderBudget(1.5,false);
let t=0;
function frames(controller,interval,count){
  for(let i=0;i<count;i++){controller.submitted(t);t+=interval;controller.frame(t)}
}
frames(normal,16.67,30);
assert.equal(normal.setting(t,true).ratio,1.5);
frames(normal,85,18);
assert.ok(normal.setting(t,true).ratio<1);
assert.equal(normal.peopleInterval,Infinity);
normal.resetTiming();
normal.frame(t+5000);
assert.equal(normal.setting(t+5100,false).ratio,1.5);
t+=5200;frames(normal,16.67,240);
assert.equal(normal.setting(t,true).ratio,1.5);
assert.ok(Number.isFinite(normal.peopleInterval));
const idle=createRenderBudget(1,false);
for(let i=0;i<24;i++){idle.frame(i*800);idle.frame(i*800+16)}
assert.equal(idle.setting(23000,true).ratio,1);
globalThis.matchMedia=()=>({matches:false});
const world={roads:[{kind:'path',line:[[29,-352],[69,-352]]}]};
const scene=new THREE.Scene(),people=campusLife(THREE,scene,world,{open:()=>true},{clear:()=>true});
assert.ok(people.update(0,45,1.8,-350,true,Infinity));
assert.ok(scene.getObjectByName('People on the surveyed campus paths').count);
assert.equal(people.update(15000,45,1.8,-350,true,Infinity),false);
assert.ok(people.update(16000,45,1.8,-350,false,Infinity));
assert.equal(scene.getObjectByName('People on the surveyed campus paths').count,0);
assert.ok(people.update(17000,45,1.8,-350,true,100));
assert.equal(people.update(17050,45,1.8,-350,true,100),false);
assert.ok(people.update(17110,45,1.8,-350,true,100));
const grounds=new THREE.Group();grounds.name='Cambridge landscape';scene.add(grounds);
const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.2),new THREE.MeshBasicMaterial(),3);
lamps.name='Lamp shafts';grounds.add(lamps);
for(const [index,z] of [-60,260,-650].entries())lamps.setMatrixAt(index,new THREE.Matrix4().makeTranslation(0,3,z));
const camera=new THREE.PerspectiveCamera(65,1,.1,2000);camera.position.y=1.8;
const furniture=surveyFurniture(THREE,scene);
const lampZ=()=>Array.from({length:lamps.count},(_,i)=>lamps.instanceMatrix.array[i*16+14]).sort((a,b)=>a-b);
furniture(camera,false);assert.deepEqual(lampZ(),[-650,-60]);
furniture(camera,true);assert.deepEqual(lampZ(),[-60]);
camera.rotation.y=Math.PI;furniture(camera,false);assert.ok(lampZ().includes(260));
camera.rotation.y=0;furniture(camera,false);assert.deepEqual(lampZ(),[-650,-60]);
console.log('Verified full-resolution arrival and rest, paced recovery, software idle rendering and actual post-draw frame thresholds.');
