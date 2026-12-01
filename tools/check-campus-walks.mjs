import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {makeNavigator} from '../src/navigation.js';
import {routePosition,advanceWalk,loadJournal} from '../src/campus-walks.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const routes=read('../src/campus-walks.json'),world=read('../assets/world.json');
const navigation=makeNavigator(world),ids=new Set();
for(const route of routes){
  assert.ok(!ids.has(route.id));ids.add(route.id);
  assert.ok(route.stops.length>2&&route.legs.length===route.stops.length-1);
  for(const stop of route.stops){
    assert.ok(existsSync(new URL('../'+stop.image,import.meta.url)),stop.image);
    assert.match(stop.source,/^https:\/\//);
    if(stop.archive)assert.ok(existsSync(new URL('../'+stop.archive.file,import.meta.url)),stop.archive.file);
    assert.ok(navigation.open(...stop.point),stop.title+' needs an open approach');
  }
  for(const [i,line] of route.legs.entries()){
    const start=route.stops[i].point,end=route.stops[i+1].point;
    assert.deepEqual(line[0],start);assert.deepEqual(line.at(-1),end);
    for(let j=1;j<line.length;j++){
      const [x,z]=line[j-1],[xx,zz]=line[j],steps=Math.ceil(Math.hypot(xx-x,zz-z)*2);
      for(let k=0;k<=steps;k++)assert.ok(navigation.open(x+(xx-x)*k/steps,z+(zz-z)*k/steps),route.id+' path enters a footprint');
    }
    assert.ok(routePosition(line,start).distance>12);
    assert.ok(routePosition(line,end).distance<.01);
  }
}
const data={id:'test',stops:[{id:'a',point:[0,0]},{id:'b',point:[20,20]}]};
const empty={seen:[],active:'test',index:0};
assert.equal(advanceWalk(data,empty,20,0,1.8),false);
assert.equal(advanceWalk(data,empty,0,0,50),false);
assert.equal(advanceWalk(data,empty,0,0,1.8),true);
assert.deepEqual(empty.seen,['a']);assert.equal(empty.index,1);
assert.equal(advanceWalk(data,empty,20,20,1.8),true);assert.equal(empty.active,null);
assert.deepEqual(loadJournal([data],'{bad json'),{active:null,index:0,seen:[]});
console.log('Verified guided walk routes, photographs, on-foot arrivals and journal progress.');
