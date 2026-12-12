import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {collectYardFaces} from '../src/yard-survey-walls.js';

const {westernYardFace} = await import('../src/yard-west-refinements.js').catch(()=>({}));
assert.equal(typeof westernYardFace, 'function', 'Old Yard survey walls supply physical openings');
const assets = new URL('../assets/', import.meta.url);
const world = JSON.parse(readFileSync(new URL('world.json', assets)));
const mesh = readFileSync(new URL('structures.bin', assets));
const values = new Float32Array(mesh.buffer, mesh.byteOffset, mesh.byteLength / 4);
const ids = [2,5,6,7,11,12,18,20,21,22,26,32,36].map(n=>'318-'+n);
const faces = new Map();
for (const id of ids) {
  const b = world.buildings.find(b=>b.id===id);
  const elevations = b.meshes.flatMap(i=>{
    const {start,count}=world.meshes[i];
    return collectYardFaces(b,values.subarray(start*3,(start+count)*3));
  }).map(face=>({face,scheme:westernYardFace(b,face)})).filter(r=>r.scheme);
  const windows = elevations.flatMap(r=>r.scheme.openings).filter(o=>o.sash!==false&&!o.open&&!o.door);
  assert(windows.length>23,b.name+' has fewer than two elevations');
  for (const {face,scheme} of elevations) {
    for(const o of scheme.openings){
      assert(o.w>0&&o.h>0&&Math.abs(o.u)+o.w/2<=face.len/2+.001,b.name+' window outside survey plane');
    }
  }
  faces.set(id,elevations);
}
const along = (r,heading)=> r.face.nx*Math.sin(heading*Math.PI/180)-r.face.nz*Math.cos(heading*Math.PI/180)>.99;
const clockGable=faces.get('318-18').find(r=>along(r,283)&&r.face.len>10);
assert.equal(clockGable.scheme.openings.filter(o=>o.y>9).length,2,'attic sashes flank the restored Massachusetts Hall clock');
let dialPlane=null;
clockGable.scheme.decorate({tri(){},quad(material,tint,...values){
  if(material.endsWith('/massachusetts-clock'))dialPlane=values.slice(0,4).map(clockGable.face.local);
}},clockGable.face);
assert(dialPlane&&dialPlane.every(([u,y,d])=>Math.abs(u)<1.75&&y>9&&d>.2),
  'the dial is mounted above the third floor on the west gable');
const count = (id,heading,min,max,accept=()=>true)=>faces.get(id).filter(r=>along(r,heading)&&accept(r.face)).flatMap(r=>r.scheme.openings)
  .filter(o=>o.y>min&&o.y<max&&!o.open&&!o.door&&o.sash!==false).length;
assert.equal(count('318-6',103,.7,2),1,'Holworthy has one sash on each storey of the east end');
assert.equal(count('318-7',193,3,5),4,'Stoughton has four sash across the end');
assert.equal(count('318-18',103,9,11),4,'Four attic lights continue into the Massachusetts gable');
assert.equal(count('318-12',103,.45,.8),8,'Three Hollis entry doors interrupt the eleven ground bays');
const groundWall=f=>f.bottom<1.5;
assert.equal(count('318-26',14,12,14,groundWall),5,'Only the Grays pavilion contains a fourth wall storey');
assert.equal(count('318-12',103,.48,11.5),44,'Hollis retains the complete east elevation');
assert.equal(count('318-26',14,.8,13.5,groundWall),47,'Grays retains the complete north elevation');
const graysDormers=faces.get('318-26').filter(r=>r.face.bottom>=12&&r.scheme.openings.length);
assert.equal(graysDormers.length,18,'Nine projecting dormers on each side of Grays');
assert.equal(graysDormers.flatMap(r=>r.scheme.openings).length,30,'Grays alternates paired and single dormer sashes');
const towers=faces.get('318-22').filter(r=>r.face.top>23);
assert.equal(towers.length,8,'All four faces of both Weld rooftop pavilions');
assert.equal(towers.flatMap(r=>r.scheme.openings).length,40,'Six lights per long side, four per short side');
assert.equal(faces.get('318-20').flatMap(r=>r.scheme.openings).filter(o=>o.oval).length,8,'Two round lights flank the middle of each Straus pediment');

const total=[...faces.values()].flat().flatMap(r=>r.scheme.openings).length;

// Use the live carver, including both triangles of the measured east wall.
// A ray through a light must travel into Holworthy. A ray 80 cm outside
// that jamb must meet the original brick plane.
const {prepareYardWalls} = await import('../src/yard-survey-walls.js');
const {Vector3,Ray} = await import('../vendor/three.module.min.js');
const holworthy=world.buildings.find(b=>b.id==='318-6');
const rec=world.meshes[holworthy.meshes[0]];
const shell=values.subarray(rec.start*3,(rec.start+rec.count)*3);
const end=faces.get('318-6').find(r=>along(r,103)&&r.face.len>10);
const paint=prepareYardWalls(holworthy,shell,(b,f)=>along({face:f},103)&&f.len>10?westernYardFace(b,f):null);
const triangles=[];
const recorder={tri(mat,color,a,b,c){triangles.push([mat,...[a,b,c].map(p=>new Vector3(...p))]);},
  quad(mat,c,a,b,d,e){this.tri(mat,c,a,b,d);this.tri(mat,c,a,d,e);}};
for(let j=0;j<shell.length;j+=9)paint(recorder,j);
function firstSurface(u,y){
  const ray=new Ray(new Vector3(...end.face.at(u,y,1)),new Vector3(-end.face.nx,0,-end.face.nz));
  return triangles.map(([mat,a,b,c])=>{
    const hit=ray.intersectTriangle(a,b,c,false,new Vector3());
    return hit&&{mat,depth:ray.origin.distanceTo(hit)-1};
  }).filter(Boolean).sort((a,b)=>a.depth-b.depth)[0];
}
const sash=firstSurface(.06,2.22),brick=firstSurface(1.36,2.22);
assert(sash.mat.includes('sash-glass')&&sash.depth>.16,'Holworthy glass sits inside the wall');
assert(brick.mat.endsWith('hollis-bond')&&Math.abs(brick.depth)<.025,'adjacent brick follows its survey plane');
console.log('Verified '+total+' openings across '+faces.size+' Old Yard survey IDs. Holworthy sash is '+sash.depth.toFixed(3)+' m behind the survey plane.');
