import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {collectYardFaces} from '../src/yard-survey-walls.js'
import {easternYardFace} from '../src/eastern-yard.js'
import {westernYardFace} from '../src/yard-west-refinements.js'
import {iconYardFace} from '../src/yard-icon-refinements.js'
import {yardPlaces} from '../src/yard-guide.js'
import {perimeterSections} from '../src/yard-perimeter-data.js'

const asset=file=>readFile(new URL('../assets/'+file,import.meta.url))
const world=JSON.parse(await asset('world.json')),raw=await asset('structures.bin')
const values=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
// Collection must distinguish coplanar wings across a gap as well as the
// back of a thin screen. Left and right here are along the viewer's facade.
const panel=(x,z,back)=> {
  const a=[x,0,z],b=[x+3,0,z],c=[x+3,4,z],d=[x,4,z]
  return (back?[a,c,b,a,d,c]:[a,b,c,a,c,d]).flat()
}
const samples=[...panel(0,0),...panel(3,0),...panel(9,0),...panel(0,-.05,true)]
const faces=collectYardFaces({},samples)
assert.equal(faces.length,3);assert.equal(faces.filter(f=>f.len===6).length,1)
const wide=faces.find(f=>f.len===6)
assert(wide.contains(-2.99,.01)&&wide.contains(2.99,3.99)&&!wide.contains(3.02,2)&&wide.nx===0&&wide.nz>0)
const handled=new Set()
for(const building of world.buildings.filter(b=>b.id.startsWith('318-')&&b.name)){
  let surfaces=0
  for(const i of building.meshes){
    const {start,count}=world.meshes[i]
    for(const f of collectYardFaces(building,values.subarray(start*3,(start+count)*3))){
      if(f.bottom>1.90||f.top<3||f.len<2.5)continue
      const area=f.parts.reduce((a,{tri:[p,q,r]})=>a+.5*Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])),0)
      if(area<12)continue
      const scheme=easternYardFace(building,f)||westernYardFace(building,f)||iconYardFace(building,f)
      assert.ok(scheme,building.name+' has an undeclared street-level wall at '+[f.x,f.z])
      assert(!/-(front|bay)$|\.\.\/dorms\/[^/]+$/.test(scheme.wall),building.name+' still puts a broad photo on masonry')
      surfaces++
    }
  }
  assert(surfaces,building.name+' requires a modeled elevation')
  const name=building.name.replace(/, Dudley House| C$/g,'')
  handled.add(name)
}
// Pusey's two sunken courtyard levels have their own renderer and accessible ramp.
assert.equal(handled.size,28)
assert.deepEqual(new Set(yardPlaces.map(p=>p.name)),new Set([...handled,'Pusey Library']))
const gateNames=perimeterSections.flatMap(part=>part.gates||[]).map(g=>g[0])
assert(gateNames.includes('Dexter')&&gateNames.includes('Class of 1889'))
console.log('Every substantial ground-level survey wall in the 29-location Yard inventory has an authored elevation or the dedicated Pusey court.')

// Both mobile and near versions of the Lamont bronze retain its four separate
// cast pieces. A closed, single-piece approximation would fail this test.
const bronze=await asset('sculpture/lamont-bronze.bin')
let offset=0
for(let level=0;level<2;level++){
  const vertices=bronze.readUInt32LE(offset),indexCount=bronze.readUInt32LE(offset+4)
  assert(indexCount>300&&indexCount<(level?3000:16000))
  const parents=Array.from({length:vertices},(_,i)=>i)
  function root(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i}
  const start=offset+8+vertices*12
  for(let i=0;i<indexCount;i+=3){
    const a=bronze.readUInt16LE(start+2*i),b=bronze.readUInt16LE(start+2*i+2),c=bronze.readUInt16LE(start+2*i+4)
    assert(Math.max(a,b,c)<vertices)
    parents[root(b)]=root(a);parents[root(c)]=root(a)
  }
  assert.equal(new Set(parents.map((_,i)=>root(i))).size,4)
  offset=start+2*indexCount
}
assert.equal(offset,bronze.length)
