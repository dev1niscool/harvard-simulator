import assert from 'node:assert/strict';
import {mapCamera} from '../src/map.js';
import {stickVector} from '../src/touch.js';

const camera=mapCamera([-930,-1530,600,740],400,500,[-250,-100],1);
const anchor=[323,126];
const initial=camera.toWorld(...anchor);
camera.zoomAt(...anchor,1.7);
assert.ok(Math.hypot(...camera.toScreen(...initial).map((v,i)=>v-anchor[i]))<1e-7,'Zoom drifted away from the touched spot');
camera.pan(22,-11);
assert.deepEqual(camera.toScreen(...initial).map(Math.round),[345,115]);
for(const [x,z] of [[0,0],[-220,138],[23,-438]]){
  const [xx,zz]=camera.toWorld(...camera.toScreen(x,z));
  assert.ok(Math.hypot(xx-x,zz-z)<1e-8,'Map pick displaced the requested ground point');
}
assert.deepEqual(stickVector(0,0),[0,0]);
assert.deepEqual(stickVector(0,-60),[0,1]);
assert.equal(stickVector(0,-15)[1]<.4,true);
const diagonal=stickVector(80,80);
assert.ok(diagonal[0]>0&&diagonal[1]<0&&Math.abs(Math.hypot(...diagonal)-1)<1e-10);
console.log('Map coordinates, anchored zoom/pan and analog thumbstick verified.');

const {cleanProfile,readLocation}=await import('../src/preferences.js');
const saved=cleanProfile({tag:' visitor ',fov:999,camera:'third',speeds:{run:12,fly:1.7}});
assert.equal(saved.tag,'visitor');assert.equal(saved.fov,105);assert.equal(saved.speeds.run,3);assert.equal(saved.speeds.fly,1.7);
assert.deepEqual(readLocation(new URLSearchParams('spot=21,-210,73,11,28.4,fly')),{x:21,z:-210,heading:73,pitch:11,y:28.4,mode:'fly'});
assert.deepEqual(readLocation(new URLSearchParams('spot=0,0,30,3')),{x:0,z:0,heading:30,pitch:3});
assert.equal(readLocation(new URLSearchParams('spot=NaN,8,4,1')),null);
assert.equal(readLocation(new URLSearchParams('spot=4,0,,3')),null);
const {readFileSync,existsSync}=await import('node:fs');
const cameras=JSON.parse(readFileSync(new URL('../research/street-cameras.json',import.meta.url)));
assert.equal(new Set(cameras.map(v=>v.id)).size,cameras.length);
for(const view of cameras){
  assert.ok([view.x,view.z,view.h].every(Number.isFinite)&&view.h>=0&&view.h<=360);
  assert.ok(/^\d+$/.test(view.seq)&&Number.isInteger(view.frame)&&view.credit.trim()&&/^https:/.test(view.original));
  assert.ok(existsSync(new URL('../assets/references/street-cameras/'+view.id+'.webp',import.meta.url)));
}
console.log('Verified shared views, player settings and '+cameras.length+' individually attributed street-camera locations.');
