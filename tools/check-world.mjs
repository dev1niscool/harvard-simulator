// A 1 m flood fill catches courtyard starts trapped by an overhanging building footprint.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {makeNavigator,localPoint} from '../src/navigation.js';
import {puseyOpen} from '../src/pusey.js';
import {places} from '../src/places.js';
import {yardPlaces} from '../src/yard-guide.js';

const asset=name=>new URL('../assets/'+name,import.meta.url);
const world=JSON.parse(readFileSync(asset('world.json'),'utf8'));
const all=[...places,...yardPlaces],nav=makeNavigator(world);
assert.equal(places.filter(p=>p.group==='River Houses').length,9);
assert.equal(yardPlaces.length,29);
assert.equal(new Set(all.map(p=>p.id)).size,all.length);
const vertices=world.meshes.reduce((sum,m)=>sum+m.count,0);
assert.equal(statSync(asset('structures.bin')).size,vertices*3*4);
const [west,north,east,south]=[-570,-645,410,450];
const width=east-west+1,height=south-north+1;
const walkable=new Uint8Array(width*height),queue=new Int32Array(width*height);
const index=([x,z])=>Math.round(x)-west+(Math.round(z)-north)*width;
for(let j=0;j<height;j++){
  for(let i=0;i<width;i++){
    const x=west+i,z=north+j;
    if(nav.open(x,z)&&puseyOpen(x,z))walkable[i+j*width]=1;
  }
}
let head=0,tail=0;
const start=index(localPoint(places.find(p=>p.id==='yard')));
assert.equal(walkable[start],1);
queue[tail++]=start;walkable[start]=2;
while(head<tail){
  const k=queue[head++];
  for(const n of [k-1,k+1,k-width,k+width]){
    if(n<0||n>=walkable.length||walkable[n]!==1||Math.abs(n%width-k%width)>1)continue;
    walkable[n]=2;queue[tail++]=n;
  }
}
for(const p of all){
  const xy=localPoint(p);
  assert.deepEqual(nav.spawn(p),xy,p.name+' has an obstructed starting point');
  assert.equal(walkable[index(xy)],2,p.name+' is disconnected from the Yard');
}
console.log('Verified '+all.length+' accessible destinations and '+world.meshes.length+' building meshes.');
