import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addSquareArts} from '../src/square-arts.js'

const {buildings}=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
T.TextureLoader.prototype.load=()=>new T.Texture()
const scene=new T.Scene()
const camera=new T.PerspectiveCamera()
addSquareArts(T,scene,{buildings})
scene.updateMatrixWorld(true)
assert.equal(scene.children.length,4)
const counts=new Map(),ids=new Set(['389-9','405-22','401-1','405-9'])
for(const lod of scene.children){
  const [street,far]=lod.levels.map(level=>level.object)
  const id=street.children[0].name.split('/')[0].slice(5)
  assert(ids.delete(id),id)
  assert(street.children.length<=3)
  for(const mesh of street.children){
    const pts=mesh.geometry.attributes.position
    assert(pts.array.every(Number.isFinite))
    assert(mesh.userData.noPlayerCollision)
    assert.equal(mesh.material.map,null,'Street elevations must be geometry')
    assert(mesh.geometry.boundingSphere.center.distanceTo(lod.position)<14)
    assert(mesh.matrixWorld.equals(new T.Matrix4()),'Preserve absolute coordinates')
    counts.set(id,(counts.get(id)||0)+pts.count/3)
  }
  for(const distance of [5,310,30]){
    camera.position.copy(lod.position).add(new T.Vector3(distance,0,0))
    camera.updateMatrixWorld()
    lod.update(camera)
    assert.equal(street.visible,distance<100,lod.name)
    assert.equal(far.visible,!street.visible)
    assert.equal(far.children.length,0)
  }
}
assert.equal(ids.size,0)
const total=[...counts.values()].reduce((x,y)=>x+y)
assert(total<22000)
// Five rectangular sashes on the gable, eight on the side facing the lot.
assert.equal(scene.getObjectByName("arts-405-22/solid-beren-room").geometry.attributes.position.count/6,13)
console.log('Verified four arts and publications landmarks, '+total+' triangles total, distance culling and collision exclusions.')
