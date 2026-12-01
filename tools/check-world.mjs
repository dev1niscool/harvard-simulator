import {corridorPlaces} from '../src/corridor-places.js';
// A 1 m flood fill catches courtyard starts trapped by an overhanging building footprint.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {makeNavigator,localPoint} from '../src/navigation.js';
import {connectedGround} from './reachable-ground.mjs';
import {places} from '../src/places.js';
import {yardPlaces} from '../src/yard-guide.js';
import {quadPlaces} from '../src/quad-places.js';
import {firstYearPlaces} from '../src/first-year-places.js';
import {clubPlaces} from '../src/club-places.js';
import {landmarkPlaces} from '../src/landmark-places.js';
import {squarePlaces} from '../src/square-places.js';
import {carpenterRampHeight,carpenterRoutes} from '../src/carpenter-ramp.js';

const asset=name=>new URL('../assets/'+name,import.meta.url);
const world=JSON.parse(readFileSync(asset('world.json'),'utf8'));
const streetStarts=JSON.parse(readFileSync(new URL('../research/address-viewpoints.json',import.meta.url)));
const all=[...streetStarts,...places,...yardPlaces,...quadPlaces,...firstYearPlaces,...clubPlaces,...landmarkPlaces,...squarePlaces,...corridorPlaces],nav=makeNavigator(world);
assert.equal(places.filter(p=>p.group==='River Houses').length,9);
assert.equal(quadPlaces.length,3);
assert.equal(yardPlaces.length,29);
const freshmanHalls=['Apley Court','Canaday','Grays','Greenough','Hollis','Holworthy','Hurlbut','Lionel',
  'Massachusetts','Matthews','Mower','Pennypacker','Stoughton','Straus','Thayer','Weld','Wigglesworth'];
for(const name of freshmanHalls){
  assert.ok([...firstYearPlaces,...yardPlaces].some(p=>p.name===name||p.name===name+' Hall'),
    'Missing first-year dorm '+name);
}
assert.equal(new Set(all.map(p=>p.id)).size,all.length);
for(const [id,point] of [['999-964',[53.4,-382.1]],['999-966',[53.1,-390.1]]]){
  assert.ok(world.surveyOnlyBuildings.some(b=>b.id===id&&b.sourceAttributes.TYPE==='OUTBLDG'));
  assert.ok(!world.buildings.some(b=>b.id===id)&&nav.open(...point),id+' obstructs Tercentenary Theatre');
}
// All three sections of the Carpenter Center ramp admit a continuous walk
// between Quincy and Prescott streets at the modeled height.
for(const route of carpenterRoutes){
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.18);
    for(let j=0;j<=steps;j++){
      const t=j/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      assert.ok(nav.open(x,z),'Blocked Carpenter Center ramp');
      assert.ok(Math.abs(carpenterRampHeight(x,z)-(a.y+(b.y-a.y)*t))<.05,'Discontinuous ramp height');
    }
  }
}
const vertices=world.meshes.reduce((sum,m)=>sum+m.count,0);
assert.equal(statSync(asset('structures.bin')).size,vertices*3*4);
for(const name of ['world.json','structures.bin']){
  assert.ok(gunzipSync(readFileSync(asset(name+'.gz'))).equals(readFileSync(asset(name))),
    'Compressed asset differs from '+name);
}
const reachable=connectedGround(world,nav,localPoint(places[0]));
for(const p of all){
  const xy=localPoint(p);
  assert.deepEqual(nav.spawn(p),xy,p.name+' has an obstructed starting point');
  assert.ok(reachable(...xy),p.name+' is disconnected from the Yard');
}
const osmRoute=JSON.parse(readFileSync(new URL('../research/quad-walk.geojson',import.meta.url)));
const path=osmRoute.geometry.coordinates.map(([lon,lat])=>localPoint({lon,lat}));
let metres=0,samples=0;
for(let k=1;k<path.length;k++){
  const [ax,az]=path[k-1], [bx,bz]=path[k];
  const length=Math.hypot(bx-ax,bz-az), steps=Math.ceil(length/.5);
  metres+=length;
  for(let j=0;j<=steps;j++){
    assert.ok(nav.open(ax+(bx-ax)*j/steps,az+(bz-az)*j/steps),'Blocked OpenStreetMap route segment '+k);
    samples++;
  }
}
console.log(`Verified ${all.length} connected destinations, ${world.meshes.length} meshes, and ${samples} samples on the ${Math.round(metres)} m Yard–Quad walk.`);
