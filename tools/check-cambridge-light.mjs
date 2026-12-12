import * as T from '../vendor/three.module.min.js';
import {lampField} from '../src/architectural-light.js';
import assert from 'node:assert/strict';
import {cambridgeSun,cambridgeClock} from '../src/cambridge-light.js';
const midsummer=cambridgeSun(new Date('2026-06-21T16:45:00Z'));
const midwinter=cambridgeSun(new Date('2026-12-21T16:45:00Z'));
assert.ok(midsummer.altitude>69&&midsummer.altitude<73);
assert.ok(midwinter.altitude>23&&midwinter.altitude<26);
assert.ok(midsummer.south>.2);
assert.ok(cambridgeSun(new Date('2026-06-21T11:00:00Z')).east>0);
assert.ok(cambridgeSun(new Date('2026-06-21T22:00:00Z')).east<0);
assert.ok(cambridgeSun(new Date('2026-12-21T05:00:00Z')).altitude<-45);
assert.match(cambridgeClock(new Date('2026-06-21T16:45:00Z')),/12:45/);
console.log('Verified Cambridge winter and summer sun, bearing, local time and night.');

// Static pools are in world metres, independent of which two poles are
// currently nearest the player. A lamp over the river must leave it dark.
const globes=new T.InstancedMesh(new T.SphereGeometry(),new T.MeshBasicMaterial(),4);
for(const [i,x] of [0,30,60,15].entries()){
  globes.setMatrixAt(i,new T.Matrix4().makeTranslation(x,i===3?9:3.67,0));
}
const {texture,extent}=lampField(T,globes);
const {data,width,height}=texture.image;
const value=(x,z,channel)=>{
  const col=Math.floor((x-extent.x)*width/extent.z);
  const row=Math.floor((z-extent.y)*height/extent.w);
  return data[4*(row*width+col)+channel];
};
for(const x of [0,30,60]){
  assert.ok(value(x,0,0)>value(x+5,0,0));
  assert.ok(value(x-2,0,1)>128&&value(x+2,0,1)<128);
  assert.ok(value(x,-2,2)>128&&value(x,2,2)<128);
}
assert.equal(value(15,0,0),0);
assert.equal(value(45,0,0),0);
