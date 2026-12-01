// The optional output is the repaired mesh in the same unindexed X/Y/Z
// float32 format and model-relative heights as the city's structures.bin.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {widenerRoofRemainder} from '../src/widener-roof.js';

const root=new URL('../assets/',import.meta.url);
const world=JSON.parse(await readFile(new URL('world.json',root)));
const mesh=world.meshes.find(item=>item.id==='318-24');
const bytes=await readFile(new URL('structures.bin',root));
const array=new Float32Array(bytes.buffer,bytes.byteOffset+mesh.start*12,mesh.count*3);
const original=[],corrected=[];
let changed=0;
for(let j=0;j<array.length;j+=9){
  const tri=[Array.from(array.slice(j,j+3)),Array.from(array.slice(j+3,j+6)),Array.from(array.slice(j+6,j+9))];
  original.push(tri);
  const rest=widenerRoofRemainder(...tri);
  if(rest===null)corrected.push(tri);
  else {changed++;corrected.push(...rest)}
}
function top(tris,x,z){
  let height=-Infinity;
  for(const [a,b,c] of tris){
    const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
    if(Math.abs(det)<.000001)continue;
    const dx=x-a[0],dz=z-a[2],u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
    if(u>=0&&v>=0&&u+v<=1)height=Math.max(height,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
  }
  return height;
}
// Three registered probes target the rotunda, its deck and a square lantern.
// Both exterior readings sit well away from the correction on the slate roof.
for(const [x,z,measured] of [[40,-263,19.3],[39,-260,16.85],[39.8,-267.2,21.15],[45,-280,21.55]]){
  assert(Math.abs(top(corrected,x,z)-measured)<.25,'Missing measured surface at '+[x,z]);
  assert(top(original,x,z)>top(corrected,x,z)+.5,'The duplicate surface should previously obscure this spot');
}
for(const [x,z] of [[27,-300],[63,-273],[20,-246],[45,-239]]){
  assert.equal(top(corrected,x,z),top(original,x,z),'Street-facing roofs must keep their survey elevation');
}
assert(changed>=40&&changed<100);
if(process.argv[2]){
  const out=Float32Array.from(corrected.flat(2));
  await writeFile(process.argv[2],Buffer.from(out.buffer));
}
console.log('Verified the exposed Widener rotunda, lower deck and lantern against measured roof probes.');
