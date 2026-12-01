import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {createCampusCollision} from '../src/collision.js';
import {addBuildings} from '../src/buildings.js';
import {addHouseUpgrades} from '../src/house-upgrades.js';
import {addRiverEastFronts} from '../src/river-east-fronts.js';
import {addRiverWestFronts} from '../src/river-west-fronts.js';
import {addSmithGarden,smithCourt} from '../src/court-garden.js';
import {makeNavigator,localPoint} from '../src/navigation.js';
import {createGroundMotion,standingHeight} from '../src/ground-motion.js';
import {landmarkPlaces} from '../src/landmark-places.js';
import {places} from '../src/places.js';
import {passages} from '../src/passages.js';

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)));
const blocks=new Set(['437-1','437-3','437-9','438-6','498-3','424-3']);
const scene=new T.Scene(),landscape=new T.Group();
landscape.name='Cambridge landscape';scene.add(landscape);
addSmithGarden(T,landscape,smithCourt(world));
// Build the actual measured walls, facades, ironwork, paving, and any new
// House detailing. Rendering textures is unnecessary for checking triangles.
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}
  catch{return new Response(null,{status:404})}
};
const models={...world,buildings:world.buildings.filter(b=>blocks.has(b.id))};
await addBuildings(T,scene,models);
await addHouseUpgrades(T,scene,models);
addRiverEastFronts(T,scene,world);
addRiverWestFronts(T,scene);
for(const child of scene.children)if(child!==landscape)child.userData.webAnchor=true;
const collision=createCampusCollision(T,scene,world);
const land=makeNavigator({...world,buildings:[]}),nav=makeNavigator(world);

function walk(label,route,rate=3.1,tolerance=.31){
  const [x,z]=route[0],player=new T.Vector3(x,standingHeight(x,z),z);
  const motion=createGroundMotion(T,collision,land);
  for(let i=1;i<route.length;i++){
    const [ax,az]=route[i-1],[bx,bz]=route[i];
    const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)/(rate/30));
    for(let j=0;j<n;j++)motion.update(player,dx/n,dz/n,1/30);
    assert(Math.hypot(player.x-bx,player.z-bz)<tolerance,
      label+' stops before '+[bx,bz].map(v=>v.toFixed(2))+' at '+player.toArray().map(v=>v.toFixed(2)));
  }
}
for(const [id,name] of [['437-1','Dunster'],['437-jfk','JFK'],['438-6','Old Quincy'],['498-3','Leverett Library'],['424-3','Lowell']]){
  const {court,len,nx,nz,ceiling}=passages[id];
  const point=(d,w=0)=>[court[0]+d*nx-w*nz,court[1]+d*nz+w*nx];
  // A centered Dunster entry formerly passed while all five outward paths
  // stopped against the back of its top step. JFK's offset rows catch the
  // formerly misaligned stone post even when the centerline remains clear.
  for(const offset of [-.85,-.45,0,.45,.85]){
    const route=[point(-4.5,offset),point(len+5.5,offset)];
    for(const rate of [3.1,8.4,25.2]){
      walk(name+' outward '+offset,route,rate);
      walk(name+' inward '+offset,[...route].reverse(),rate);
    }
  }
  const center=point(len/2),eye=new T.Vector3(center[0],standingHeight(...center),center[1]);
  assert(nav.open(...center)&&collision.clear(eye),name+' map drop must clear the vault');
  for(const side of [-1,1]){
    const body=eye.clone();collision.move(body,new T.Vector3(-nz*side*5,0,nx*side*5));
    const span=Math.hypot(body.x-eye.x,body.z-eye.z);
    assert(span>.7&&span<1.5,name+' side wall must stop a fast sideways crossing');
  }
  const head=eye.clone();collision.move(head,new T.Vector3(0,10,0));
  assert(ceiling?head.y>2.7&&head.y<3:head.y>3&&head.y<4,name+' overhead must stop flight');
}
// Brush the JFK moulding and the corner of a surveyed Smith Court seat.
// A full flight-width box overcorrects both of these clear walking lines.
walk('Walking alongside the JFK arch jamb',[[-329.08114,-4.62879],[-345.94048,-15.38811]],3.1,.065);
walk('Walking past a Smith Court bench corner',[[-327.88619,-5.47258],[-318.62577,.46414]],3.1,.055);
const tours=JSON.parse(await readFile(new URL('../src/campus-walks.json',import.meta.url)));
const firstLeg=tours.find(tour=>tour.id==='river-gates').legs[0];
walk('Guided walk from the annex sidewalk through the Dunster arch',firstLeg);
walk('Guided walk from Smith Court to the annex sidewalk',[...firstLeg].reverse());
const gardenWalk=[[-253.5,.11],[-255.8,-1.28],[-261.4,-4.93],[-265,-7.03],[-269.3,-9.52]];
walk('Annex garden inward',gardenWalk);walk('Annex garden outward',[...gardenWalk].reverse());
for(const [name,a,b] of [['Annex iron',[-250.6,-5.2],[-257,-8.2]],['Annex granite',[-246.8,-14],[-252,-16.5]]]){
  const eye=new T.Vector3(a[0],1.82,a[1]);
  collision.move(eye,new T.Vector3(b[0]-a[0],0,b[1]-a[1]));
  assert(Math.hypot(eye.x-b[0],eye.z-b[1])>2,name+' boundary must block a straight crossing');
}
for(const [id,reach] of [['kirkland',64],['kirkland-jfk',35],['kirkland-annex',17]]){
  const place=[...places,...landmarkPlaces].find(p=>p.id===id);
  const [x,z]=localPoint(place),rad=place.heading*Math.PI/180;
  assert(nav.open(x,z),id+' named starting point');
  walk(id+' first-person forward',[[x,z],[x+reach*Math.sin(rad),z-reach*Math.cos(rad)]]);
}
console.log('Verified two-way foot and run routes at five House passages, ten solid walls, five overheads, the annex garden and three named starts.');
