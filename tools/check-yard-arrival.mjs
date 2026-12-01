// Guard against the historical tree points and narrow turns that previously
// obstructed the Memorial Church ramp, using the walk controller's player volume.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {addYardArrival} from '../src/yard-arrival.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js';
import {createGroundMotion} from '../src/ground-motion.js';

const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const world=read('../assets/world.json');
const {lawns}=read('../assets/environment/lawns.json');
const scene=new T.Scene(),landscape=new T.Group();
landscape.name='Cambridge landscape';scene.add(landscape);
const texture=new T.Texture();
addYardArrival(T,landscape,world,lawns,()=>texture);

const upright=landscape.getObjectByName('Old Yard slatted side chairs');
const low=landscape.getObjectByName('Old Yard low armchairs');
assert.equal(upright.count+low.count,42);
const chairBodies=landscape.getObjectByName('Old Yard chair seats and backs');
assert.equal(chairBodies.count,84);
assert.equal(chairBodies.visible,false);
const collision=createCampusCollision(T,scene,world);
const motion=createGroundMotion(T,collision,{open:()=>true});
const position=(u,y,v)=>new T.Vector3(73+.97365908*u-.22800877*v,y,-412.25+.22800877*u+.97365908*v);
const eye=position(-13.12,EYE_HEIGHT,1.78);
const route=[[-13.12,-7.6],[-13.12,-8.62],[-11.38,-8.62],[-11.38,-7.55],[-11.38,0],[-9.16,0],[-8.20,0],[-7.70,0]];
for(const [u,v] of route){
  const target=position(u,0,v),start=eye.clone(),distance=Math.hypot(target.x-start.x,target.z-start.z);
  const steps=Math.ceil(distance/.035);
  for(let j=0;j<steps;j++)motion.update(eye,(target.x-start.x)/steps,(target.z-start.z)/steps,1/85);
  assert.ok(Math.hypot(eye.x-target.x,eye.z-target.z)<.12,'Failed to clear the ramp turn at '+u+', '+v);
}
assert.ok(Math.abs(eye.y-EYE_HEIGHT-1.46)<.02);

// An invisible physical seat may live below a transformed group anywhere in
// the scene. It must still stop a player at speed.
const room=new T.Scene(),wrapper=new T.Group();wrapper.position.x=5;room.add(wrapper);
const barrier=new T.Mesh(new T.BoxGeometry(.15,3,3),new T.MeshBasicMaterial());
barrier.visible=false;barrier.userData.playerSolid=true;wrapper.add(barrier);
const probe=createCampusCollision(T,room,{meta:world.meta},()=>0);
const runner=new T.Vector3(1,EYE_HEIGHT,0);
assert.ok(probe.move(runner,new T.Vector3(10,0,0)).wall);
assert.ok(runner.x<5);
console.log('Verified the Memorial Church switchback, 42 physical Yard seats and invisible nested collision meshes.');
