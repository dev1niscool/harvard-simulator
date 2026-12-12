import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {roofPhotograph,contextRoof,dressRoofs} from '../src/architectural-roofs.js';
import {MeshLambertMaterial,ShaderLib} from '../vendor/three.module.min.js';
import {roofRegistration} from '../src/roof-registration.js';

const json=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url)));
const world=await json('assets/world.json'),ledger=await json('assets/references/roof-survey/sources.json');
const views=await json('research/architecture-views.json'),ridges=await json('assets/roofs/ridges.json');
const projected=Object.keys(roofRegistration);
assert.deepEqual(projected.sort(),ledger.map(r=>r.building).sort());
assert.equal(new Set(views.filter(row=>row.group==='River Houses').map(row=>row.place)).size,9);
for(const view of views){
  assert(view.pose.length===5 && view.pose.every(Number.isFinite));
  assert(ledger.some(r=>r.locations.includes(view.place)),view.place);
  await readFile(new URL('../'+view.photo,import.meta.url));
}
for(const id of projected){
  const b=world.buildings.find(b=>b.id===id);
  assert(b,id+' must have a footprint');
  const [page,x,z,left,top]=roofRegistration[id];
  const a=[x,12,z],b1=[x+1,12,z],c=[x,12,z+1];
  const p=roofPhotograph({id},a,b1,c);
  assert.equal(p.material,'roof-photo-'+page);
  assert.deepEqual(p.uv[0],[left/4096,1-top/4096]);
  assert(p.uv[1][0]>p.uv[0][0] && p.uv[2][1]<p.uv[0][1],id+' north-up imagery');
  assert.equal(roofPhotograph({id},[x,.5,z],b1,c),null);
}
assert(ridges.length>0 && ridges.every(r=>r.length===7 && r.every(Number.isFinite) && r[1]>=4 && r[4]>=4));
const [west,north,east,south]=world.meta.bounds;
let face;
contextRoof({tri:(...args)=>{face=args}},world.meta.bounds,[west,2,north],[east,5,north],[west,3,south]);
assert.equal(face[0],'aerial');
assert.deepEqual(face.slice(-3),[[0,1],[1,1],[0,0]],'context atlas shares the ground survey registration');
const material=new MeshLambertMaterial(),slate={};
const shader={...ShaderLib.lambert,uniforms:{}};
material.onBeforeCompile=s=>s.uniforms.coverage={value:true};
dressRoofs(material,slate);
material.onBeforeCompile(shader);
assert(shader.uniforms.coverage.value && shader.uniforms.roofSlate.value===slate);
assert(shader.vertexShader.includes('roofCourse=') && shader.fragmentShader.includes('texture2D(roofSlate'));
for(const name of ['environment/campus-skylight.webp','environment/masonry-relief.webp','roofs/campus-0.webp','compact/roofs/campus-0.webp','roofs/context.webp','compact/roofs/context.webp']){
  const b=await readFile(new URL('../assets/'+name,import.meta.url));
  assert.equal(b.subarray(8,12).toString(),'WEBP');
}
console.log('Verified north-up photographic registration on '+projected.length+' roof records, '+ridges.length+' surveyed seams and '+views.length+' exterior viewpoints.');
