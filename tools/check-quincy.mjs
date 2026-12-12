// Verify that the survey, detail and House batches combine into real openings.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {addHouseUpgrades,elevationFrame as frame} from '../src/house-upgrades.js'
import {addRiverEastFronts} from '../src/river-east-fronts.js'
import {measuredSide} from '../src/quincy-details.js'

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
const ids=['438-6','438-1','438-8','999-559']
const sample={...world,buildings:world.buildings.filter(b=>ids.includes(b.id))}
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>new Response(await readFile(url))
const scene=new T.Scene()
await addBuildings(T,scene,sample)
await addHouseUpgrades(T,scene,sample)
addRiverEastFronts(T,scene,sample)
scene.updateMatrixWorld(true)
const surfaces=[]
let panes=0
scene.traverse(obj=>{
  if(!obj.isMesh||!obj.visible)return
  surfaces.push(obj)
  if(!obj.name.startsWith('quincy/'))return
  const vertices=obj.geometry.attributes.position
  assert(vertices.array.every(Number.isFinite))
  if(obj.name.endsWith('/solid-quincy-room'))panes+=vertices.count/6
  assert(!/stone-court|quincy-windows|new-quincy-gallery/.test(obj.name),obj.name)
})
const ray=new T.Raycaster()
function first(f,x,y,from=1){
  ray.set(new T.Vector3(...f.at(x,y,from)),new T.Vector3(-f.nx,0,-f.nz))
  return ray.intersectObjects(surfaces,false)[0]
}
function check(f,x,wall,y,expected,from){
  const glass=first(f,x,y,from),masonry=first(f,wall,y,from)
  assert(glass?.object.name.endsWith('/solid-quincy-room'),[x,y,glass?.object.name])
  assert(masonry?.object.name.endsWith('/kirk-masonry'),[wall,y,masonry?.object.name])
  assert(Math.abs(glass.distance-masonry.distance-expected)<.003,[x,y,glass.distance-masonry.distance])
}
const stone=frame(-26.45,52.65,.9145,.4046),street=frame(-37.20,47.80,-.9145,-.4046)
const wing=measuredSide(frame,stone,13.63,-.86,24.86,-.87)
const start=frame(31.626,24.418,-43.485,-19.127)
const dewolfe=measuredSide(frame,start,70.561,-12.370,-34.427,-12.367)
const court=measuredSide(frame,start,0,0,Math.hypot(43.485,19.127),0)
const dining=measuredSide(frame,start,-18.15,53.18,-18.09,11.34)
const qube=frame(2.01,65.16,-.407,.914)
check(stone,-6.18,-5.31,9.11,.19)
check(street,6.18,5.31,9.11,.19)
check(wing,1.51,2.31,1.35,.19)
check(dewolfe,2.67,5.25,7.25,.254)
check(court,2.67,5.25,7.25,.240)
check(dining,-8.65,-17.86,6.8,.305)
check(qube,-3.28,1.27,4.45,.245,7)
for(const u of [0,1.23,-1.23]){
  assert((first(stone,u,1.76,3)?.distance??Infinity)>16,'Through Stone Hall')
  assert((first(qube,u,1.76,7)?.distance??Infinity)>13,'Through the undercroft')
}
assert(panes>=580)
console.log('Quincy House', {panes, elevations:7, clearRoutes:6})
