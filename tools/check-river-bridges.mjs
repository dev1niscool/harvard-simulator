// Cross the real decks in both directions, including the banks and the
// sidewalk next to the parapet. Use the same swept capsule as the game.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js';
import {addEnvironment} from '../src/environment.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {makeNavigator} from '../src/navigation.js';

T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>new Response(await readFile(url));
const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
const scene=new T.Scene();
await addEnvironment(T,scene,{...world,trees:[],treeData:[]},true);
scene.updateMatrixWorld(true);
const collision=createCampusCollision(T,scene,world);
const land=makeNavigator({...world,buildings:[]});

function cross(name,x,z,ax,az,first,last,width,crown,stations){
  const length=Math.hypot(ax-x,az-z), tx=(ax-x)/length, tz=(az-z)/length;
  // Flying just above the river should pass through the three archways,
  // while the two piers between them should stop the same trajectory.
  for(const [i,s] of stations.entries()){
    const pos=new T.Vector3(x+tx*s-16*tz,2.6,z+tz*s+16*tx);
    const hit=collision.move(pos,new T.Vector3(32*tz,0,-32*tx));
    assert.equal(hit.wall,i%2!==0,name+' clearance at station '+s);
  }
  for(const [dir,offset,speed] of [[1,0,8.4],[-1,width,8.4],[1,-width,25.2]]){
    const entry=dir===1?first:last,exit=dir===1?last:first;
    const pos=new T.Vector3(x+entry*tx+offset*tz,EYE_HEIGHT,z+entry*tz-offset*tx);
    const motion=createGroundMotion(T,collision,land);
    const dt=1/20, step=dir*speed*dt;
    let peak=0;
    for(let i=0;i<Math.ceil((last-first)/Math.abs(step));i++){
      motion.update(pos,tx*step,tz*step,dt);
      peak=Math.max(peak,pos.y-EYE_HEIGHT);
      assert(Math.abs(standingHeight(pos.x,pos.z)-pos.y)<.32,name+' lost the deck');
    }
    const station=(pos.x-x)*tx+(pos.z-z)*tz;
    assert(dir*(exit-station)<.6,name+' blocked on the approach or a span');
    assert(Math.abs(peak-crown)<.2,name+' incorrect crown height');
    assert(Math.abs(pos.y-EYE_HEIGHT)<.15,name+' did not return to the riverwalk');
  }
}
cross('Weeks',-58.9,237.7,-126.6,323.4,-7,115,2.5,6.55,[24.7,37.9,52.9,67.9,81.9]);
cross('Anderson',-472,173.4,-528.1,262.8,-5,132,8.15,6.91,[38.9,50.75,64.1,77.5,89.05]);
console.log('Weeks and Anderson bridge decks, sidewalks, arches and bank transitions passed.');
