import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three.module.min.js'
import {addNorthwest} from '../src/northwest.js'
import {createYardDetailDistance} from '../src/yard-detail-distance.js'
import {createCampusCollision} from '../src/collision.js'

const world=JSON.parse(readFileSync(new URL('../assets/world.json',import.meta.url)))
const survey=world.meshes.find(record=>record.id==='241-65')
assert.equal(survey.objectId,340)
const bytes=readFileSync(new URL('../assets/structures.bin',import.meta.url))
const values=new Float32Array(bytes.buffer,bytes.byteOffset+survey.start*12,survey.count*3)
const scene=new T.Scene()
class OfflineLoader {load(){return new T.Texture()}}
const group=addNorthwest({...T,TextureLoader:OfflineLoader},scene,values,createYardDetailDistance(T,scene))
assert(group.userData.webAnchor)
assert.equal(group.children.length,4,'Frame, brick, glass and lights remain batched')
const count=()=>group.children.reduce((n,m)=>n+m.geometry.drawRange.count/3,0)
const near=count()
assert(near<42000)
for(const m of group.children){
  assert(m.geometry.attributes.position.array.every(Number.isFinite))
  assert(m.geometry.attributes.normal.normalized)
}

function view(x,y,z,dx=0,dz=-1){
  return new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz)).intersectObject(group)
}
function checkGlass(){
  for(const pose of [[88.1,1.76,-916],[88.1,8.5,-916],[102,7.6,-914],[103,7.6,-990,1,0],
                     [167,11.5,-996,-1,0],[176,6,-1011]]){
    assert.equal(view(...pose)[0].object.name,'Northwest · glass','Exposed curtain wall at '+pose)
  }
  const [atrium,stair]=view(88.1,8.5,-916)
  assert(stair.distance-atrium.distance>1.9,'Atrium has interior volume')
  assert(view(88.1,1.76,-916)[0].distance<atrium.distance-.45,'Doors project from the tall glazing')
  const [screen,brick]=view(118,23,-911)
  assert.equal(screen.object.name,'Northwest · solid')
  assert.equal(brick.object.name,'Northwest · brick')
  assert(brick.distance-screen.distance>1.8,'Lawn screen stands out from the rooftop brickwork')
}
checkGlass()
const camera=new T.PerspectiveCamera(69,1,.12,2000)
camera.position.set(56,2,-345)
scene.userData.updateYardDetail(camera,810)
const far=count()
assert(far<near*.40,'Fine sunshades, furnishings and mullion caps drop out at distance')
checkGlass()
const collision=createCampusCollision(T,scene,{meta:world.meta,trees:[]})
const wall=collision.raycast(new T.Vector3(88.1,1.76,-916),new T.Vector3(0,0,-1),30)
assert(wall.webAnchor&&Math.abs(wall.distance-18.4)<.06,'Fine-detail switching preserves the surveyed wall')
camera.position.set(88.1,1.76,-916)
scene.userData.updateYardDetail(camera,810)
assert.equal(count(),near)
console.log('Verified Northwest Building glazing, court entry, plant screen, collisions and detail ranges',{near,far})
