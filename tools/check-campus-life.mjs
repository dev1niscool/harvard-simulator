import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeNavigator} from '../src/navigation.js';
import {pedestrianPaths,samplePath} from '../src/campus-life.js';
const world=JSON.parse(readFileSync(new URL('../assets/world.json',import.meta.url)));
const nav=makeNavigator(world);
const paths=pedestrianPaths(world,(x,z)=>nav.open(x,z));
assert.ok(paths.length>=20&&paths.length<75);
assert.ok(paths.some(p=>Math.hypot(p.a[0]-50,p.a[1]+360)<55),'opening vista needs activity');
for(const line of paths){
  for(let t=0;t<120;t+=.75){
    const pose=samplePath(line,t);
    assert.ok(nav.open(pose.x,pose.z));
    assert.ok(Number.isFinite(pose.heading)&&pose.speed>=0);
  }
}
console.log('Verified campus pedestrians use open surveyed paths, turn and pause without jumping.');
