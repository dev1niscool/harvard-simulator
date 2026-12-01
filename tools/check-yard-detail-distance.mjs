import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
const {makeYardBatch,createYardDetailDistance}=await import('../src/yard-detail-distance.js').catch(()=>({}))
assert.equal(typeof makeYardBatch,'function','Survey detail batches are indexed and select a distance range')
const batch=makeYardBatch('solid'),color=new T.Color(0xd4cab6),axes=[[0,0],[1,0],[1,1],[0,1]]
function square(x,layer){
  batch.add(layer,color,[[x,0,0],[x+1,0,0],[x+1,1,0],[x,1,0]],axes)
}
square(0,'near');square(2,'always');square(4,'far')
const {geometry,near,always,far}=batch.finish(T)
assert.deepEqual([near,always,far],[6,6,6])
assert.equal(geometry.attributes.position.count,12)
assert(geometry.attributes.color.normalized&&geometry.attributes.normal.normalized)
const scene=new T.Scene(),register=createYardDetailDistance(T,scene)
const mesh=new T.Mesh(geometry)
register(mesh,{near,always,far})
assert.deepEqual(geometry.drawRange,{start:0,count:12},'first collision registration sees the detailed range')
const camera=new T.PerspectiveCamera(65,1,.1,1000)
camera.position.set(2,.5,220);scene.userData.updateYardDetail(camera,800)
assert.deepEqual(geometry.drawRange,{start:6,count:12})
camera.position.z=5;scene.userData.updateYardDetail(camera,800)
assert.deepEqual(geometry.drawRange,{start:0,count:12})
camera.position.z=75;scene.userData.updateYardDetail(camera,2000)
assert.deepEqual(geometry.drawRange,{start:0,count:12},'higher rendering resolution retains fine detail at greater distance')
for(const [distance,expectedStart] of [[72,0],[80,6],[72,6],[63,0]]){
  camera.position.z=distance
  scene.userData.updateYardDetail(camera,800)
  assert.equal(geometry.drawRange.start,expectedStart,'hysteresis retains the current level between thresholds')
}

// Build a genuine two-triangle survey wall with a 20 cm inset sash and a
// through opening. Sightlines must survive switching either direction.
const {prepareYardWalls}=await import('../src/yard-survey-walls.js')
const wall=new Float32Array([-4,0,0,4,0,0,4,5,0, -4,0,0,4,5,0,-4,5,0])
const paint=prepareYardWalls({id:'survey-test'},wall,()=>({wall:'brick',openings:[
  {u:-.8,y:1.1,w:1.5,h:2,depth:.20,rows:4,cols:2},
  {u:2.5,y:0,w:1.45,h:2.7,open:true}
]}))
const batches=new Map()
let current='always'
function emit(mat,tint,p,uv){
  if(!batches.has(mat))batches.set(mat,makeYardBatch(mat))
  batches.get(mat).add(current,new T.Color(tint),p,uv)
}
const builder={
  yardFace(f,paint){paint()},
  yardTrim(tier,paint){const old=current;current=tier;try{paint()}finally{current=old}},
  tri(m,c,a,b,d,u=[0,0],v=[1,0],w=[0,1]){emit(m,c,[a,b,d],[u,v,w])},
  quad(m,c,a,b,d,e,u=[0,0],v=[1,0],w=[1,1],x=[0,1]){emit(m,c,[a,b,d,e],[u,v,w,x])}
}
for(let i=0;i<wall.length;i+=9)paint(builder,i)
const scene2=new T.Scene(),attach=createYardDetailDistance(T,scene2),materials=new Map()
for(const [key,b] of batches){
  const part=b.finish(T),material=new T.MeshBasicMaterial({side:T.DoubleSide})
  const mesh=new T.Mesh(part.geometry,material)
  materials.set(mesh,key);attach(mesh,part);scene2.add(mesh)
}
function hit(x,y){
  const ray=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1))
  return ray.intersectObjects(scene2.children)[0]
}
for(const z of [4,340,4]){
  camera.position.set(0,2,z);scene2.userData.updateYardDetail(camera,720)
  const sash=hit(-.6,1.44)
  assert.equal(materials.get(sash.object),'street-retail-glass')
  assert(Math.abs(sash.distance-2.20)<.001)
  assert.equal(hit(2.52,1.5),undefined,'through opening stays clear')
  assert.equal(materials.get(hit(-1.8,1.6).object),'brick')
  assert(hit(-1.54,1.62),'rim is closed between the brick plane and glass')
}
const trim=batches.get('solid').finish(T)
assert(trim.far*2<=trim.near,'far return materially reduces submitted triangles')

console.log('Verified indexed Yard batches, physical jambs and glass, through passages, collision ranges and stable pixel-scaled thresholds.')

const {readFile}=await import('node:fs/promises')
const {addBuildings}=await import('../src/buildings.js')
const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
const sample=new Set(['318-2','318-6','318-23'])
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}
  catch{return new Response(null,{status:404})}
}
const builtScene=new T.Scene()
const campus=await addBuildings(T,builtScene,{...world,buildings:world.buildings.filter(b=>sample.has(b.id))})
const survey=campus.children.filter(mesh=>mesh.name.startsWith('yard/'))
assert(survey.length>0&&survey.every(mesh=>mesh.castShadow&&mesh.receiveShadow),'all new detail participates in both shadow passes')
const indexCount=()=>survey.reduce((sum,mesh)=>sum+mesh.geometry.drawRange.count,0)
const detailedIndices=indexCount()
const bytes=survey.reduce((sum,{geometry})=>sum+[geometry.index,...Object.values(geometry.attributes)].reduce((n,a)=>n+a.array.byteLength,0),0)
camera.position.set(1000,200,1000);builtScene.userData.updateYardDetail(camera,800)
const distantIndices=indexCount()
assert(distantIndices<detailedIndices*.83,'survey walls retain the reduced distant draw ranges')
assert(bytes<detailedIndices*44*.74,'indexed packed survey geometry should fit below 74% of its unindexed float storage')
assert.equal(survey.filter(mesh=>mesh.name.startsWith('yard/trim/')).length,3,'one solid trim batch per measured building')
console.log('Three surveyed buildings use '+Math.round(bytes/1024)+' KiB of geometry and '+distantIndices/3+' distant versus '+detailedIndices/3+' near triangles.')
