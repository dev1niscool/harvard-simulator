// node tools/check-square-river.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three.module.min.js'
import {addSquareRiver} from '../src/square-river.js'

const world=JSON.parse(readFileSync(new URL('../assets/world.json',import.meta.url)))
const weld=world.buildings.find(b=>b.id==='437-11')
const survey=world.meshes[weld.meshes[0]]
assert.equal(survey.objectId,380)
const scene=new T.Scene()
const load=T.TextureLoader.prototype.load
T.TextureLoader.prototype.load=()=>new T.Texture()
let model
try{
  assert.equal(addSquareRiver(T,scene,{buildings:[]}),undefined)
  model=addSquareRiver(T,scene,world)
}finally{T.TextureLoader.prototype.load=load}

assert.equal(model.userData.webAnchor,true)
assert.equal(model.children.length,4)
let triangles=0
for(const mesh of model.children){
  const {attributes}=mesh.geometry
  for(const {array} of Object.values(attributes))assert(array.every(Number.isFinite))
  triangles+=attributes.position.count/3
}
const bounds=new T.Box3().setFromObject(model)
assert(Math.abs(bounds.max.y-survey.height)<.02)
assert(bounds.max.z>208&&bounds.max.z<210,'river landing')
const ray=new T.Raycaster()
const sin=.15258,cos=Math.sqrt(1-sin*sin)
function top(u,d){
  ray.set(new T.Vector3(-420.63+u*cos+d*sin,25,175.13-u*sin+d*cos),new T.Vector3(0,-1,0))
  return ray.intersectObject(model,true)[0]?.point.y
}
for(const sign of [-1,1]){
  assert(Math.abs(top(9*sign,2)-16.46)<.14,'twin ridges')
  assert(Math.abs(top(18.17*sign,0)-15.23)<.15,'cross gable')
  assert(Math.abs(top(6.34*sign,5.42)-18.41)<.02,'stacks')
  assert(top(9*sign,16)>top(9*sign,24),'sloping apron')
}
assert.equal(top(0,25),undefined,'water between aprons')
assert(Math.abs(top(0,29.43)-.4)<.02,'floating dock')
assert(triangles<32000)
scene.userData.updateHouseDetail(0,50,0,true)
const distant=model.children.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)
assert(distant<triangles*.81)
console.log('Weld Boat House · 380 ·',triangles,'near triangles and',distant,'distant triangles in four draws')
