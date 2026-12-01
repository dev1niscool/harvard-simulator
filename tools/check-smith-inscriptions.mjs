import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addSmithInscriptions} from '../src/smith-inscriptions.js'
import {addBuildings} from '../src/buildings.js'

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
const building=world.buildings.find(b=>b.id==='437-1')
T.TextureLoader.prototype.load=url=>new T.Texture({currentSrc:String(url)})
globalThis.fetch=async url=>new Response(await readFile(url))
const scene=new T.Scene(),subset={...world,buildings:[building]}
await addBuildings(T,scene,subset)
addSmithInscriptions(T,scene,subset)
scene.updateMatrixWorld(true)
const strokes=scene.getObjectByName('Smith Halls · Devin was here').children
assert.equal(strokes.length,2)
const masonry=[],ray=new T.Raycaster(),right=new T.Vector3(),normal=new T.Vector3()
scene.getObjectByName('Campus architecture').traverse(o=>{if(o.isMesh)masonry.push(o)})
for(const [i,stroke] of strokes.entries()){
  // The west and east stretches respectively look across the path to the
  // Bryan residential range and its South/Dunster faculty-residence wing.
  const target=i?[-251,-27]:[-287,-44]
  right.set(1,0,0).applyQuaternion(stroke.quaternion)
  normal.set(0,0,1).applyQuaternion(stroke.quaternion)
  assert.ok(new T.Vector3(target[0]-stroke.position.x,0,target[1]-stroke.position.z).normalize().dot(normal)>.85)
  assert.equal(stroke.userData.noPlayerCollision,true)
  assert.ok(stroke.material.transparent&&stroke.material.depthWrite===false)
  for(const u of [-.39,-.2,0,.2,.39]){
    const origin=stroke.position.clone().addScaledVector(right,u*stroke.geometry.parameters.width).addScaledVector(normal,.70)
    ray.set(origin,normal.clone().negate());ray.far=.74
    const hit=ray.intersectObjects(masonry,false)[0]
    assert.ok(hit?.object.name.endsWith('/kirk-masonry'),'The tag must land on exposed Smith brickwork')
    assert.ok(hit.distance-.70>0&&hit.distance-.70<.008,'Paint must lie within 8 mm of the wall')
  }
}
const otherScene=new T.Scene()
addSmithInscriptions(T,otherScene,{buildings:[]})
assert.equal(otherScene.children.length,0)
console.log('Both player inscriptions sit on exposed Smith Halls brick opposite Bryan Hall.')
