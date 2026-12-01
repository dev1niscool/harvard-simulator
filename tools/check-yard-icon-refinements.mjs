import assert from 'node:assert/strict'
import fs from 'node:fs'
import {memorialWestPorchOpen,memorialWestPorchHeight} from '../src/memorial-west-porch.js'
import * as T from '../vendor/three.module.min.js'
import {prepareYardWalls,collectYardFaces} from '../src/yard-survey-walls.js'

const moduleURL=new URL('../src/yard-icon-refinements.js',import.meta.url)
assert(fs.existsSync(moduleURL),'Yard icon elevations must have independent physical openings')
const {iconYardFace}=await import(moduleURL)
const world=JSON.parse(fs.readFileSync(new URL('../assets/world.json',import.meta.url)))
const buffer=fs.readFileSync(new URL('../assets/structures.bin',import.meta.url))
const data=new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4)
const walls=id=>{
  const b=world.buildings.find(b=>b.id==='318-'+id),m=world.meshes[b.meshes[0]]
  return collectYardFaces(b,data.subarray(3*m.start,3*(m.start+m.count))).map(f=>({f,p:iconYardFace(b,f)}))
}
const faceAt=(id,x,z)=>walls(id).filter(r=>r.f.bottom<1).sort((a,b)=>Math.hypot(a.f.x-x,a.f.z-z)-Math.hypot(b.f.x-x,b.f.z-z))[0]
const count=(record,query)=>record.p.openings.filter(query).length

const chapel=faceAt(3,-91.4,-480.4)
assert.equal(count(chapel,o=>o.arch>0&&!o.door),3,'Three round-headed side windows at Holden')
assert.equal(count(faceAt(3,-84.9,-473.2),o=>o.door),1,'Holden end doorway')
const lehman=faceAt(25,-115.2,-294.2)
assert.equal(count(lehman,o=>o.arch>0&&o.y<5&&!o.door),6,'Lehman alternating giant pilasters and arched sash')
const phillips=faceAt(4,-77.4,-510.6)
assert.equal(count(phillips,o=>o.arch>0&&o.y<3),6,'Phillips ground-floor arches')
assert.equal(count(phillips,o=>o.arch>0&&o.y>4&&o.y<8),1,'Phillips Palladian centre')
assert.equal(count(faceAt(29,-22.6,-270.4),o=>o.y>6&&o.arch>0),3,'Boylston central register')
assert.equal(count(faceAt(16,-14.2,-386.2),o=>o.door),2,'University west landings')
assert.equal(count(faceAt(14,-90.1,-416.8),o=>o.arch>0),4,'Harvard Hall south wing')
assert.equal(count(faceAt(24,26.1,-316.4),o=>o.y>16),3,'Widener pavilion attic lights')
assert(count(faceAt(13,80.4,-446.7),o=>o.arch>0)>=6,'Memorial Church north wall')
const house=faceAt(28,-93,-253.3),wing=faceAt(28,-72.2,-248.5)
assert.equal(count(house,o=>o.y>3.5),5,'Wadsworth five-bay front beneath its five dormers')
assert.notEqual(house.p.wall,wing.p.wall,'Wadsworth clapboards and adjoining Wigglesworth J–K brick share one survey parcel')
const churchWest=faceAt(13,48.34,-442.05).f
for(const [u,v,height] of [[1,-4,1.35],[-3,.43,1.215],[2,2.48,.165]]){
  const [x,,z]=churchWest.at(u,0,v)
  assert(memorialWestPorchOpen(x,z))
  assert(Math.abs(memorialWestPorchHeight(x,z)-height)<.001)
}
const insideSanctuary=churchWest.at(0,0,-7)
assert(!memorialWestPorchOpen(insideSanctuary[0],insideSanctuary[2]))
// Intersect the actual generated geometry at a ground-level arch. A second
// flat facade across the mouth would put both hits on the same plane.
function surveyMesh(id){
  const building=world.buildings.find(b=>b.id==='318-'+id),m=world.meshes[building.meshes[0]]
  const values=data.subarray(3*m.start,3*(m.start+m.count)),positions=[]
  const builder={
    tri(mat,tint,a,b,c){positions.push(...a,...b,...c)},
    quad(mat,tint,a,b,c,d){this.tri(mat,tint,a,b,c);this.tri(mat,tint,a,c,d)}
  }
  const draw=prepareYardWalls(building,values,iconYardFace)
  for(let j=0;j<values.length;j+=9)draw(builder,j)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  return new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
}
function hitDistance(mesh,f,u,y){
  const ray=new T.Raycaster(new T.Vector3(...f.at(u,y,.60)),new T.Vector3(-f.nx,0,-f.nz))
  return ray.intersectObject(mesh)[0]?.distance
}
const holdenMesh=surveyMesh(3),chapelWall=hitDistance(holdenMesh,chapel.f,1.40,3.35),chapelGlass=hitDistance(holdenMesh,chapel.f,.11,3.35)
assert(Math.abs(chapelGlass-chapelWall-.235)<.002,'Holden chapel glazing set back in brick')
const porch=surveyMesh(13)
assert(hitDistance(porch,churchWest,1.16,3.08)>6,'Open volume from western colonnade to blue door wall')
console.log('Verified nine Yard landmarks, including Wadsworth and the attached Wigglesworth range.')
