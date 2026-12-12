import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {elevationFrame as frame} from '../src/house-upgrades.js'
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js'
import {makeNavigator} from '../src/navigation.js'
import {createGroundMotion} from '../src/ground-motion.js'

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
const sample={...world,buildings:world.buildings.filter(b=>b.id==='424-7')}
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>new Response(await readFile(url))
const scene=new T.Scene()
await addBuildings(T,scene,sample)
scene.updateMatrixWorld(true)
const group=scene.getObjectByName('Rosovsky Hall · Harvard Hillel')
assert(group?.userData.webAnchor)
let triangles=0
for(const m of group.children){
  const a=m.geometry.attributes.position
  assert(a.array.every(Number.isFinite))
  triangles+=a.count/3
}
assert(triangles<30000&&group.children.length<=6)
const ray=new T.Raycaster()
const front=frame(-36.779827,-48.172824,-.38666112,-.92222187)
const meshes=[]
scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m)})
function first(u,y){
  ray.set(new T.Vector3(...front.at(u,y,4)),new T.Vector3(-front.nx,0,-front.nz))
  return ray.intersectObjects(meshes,false)[0]
}
const pane=first(.23,5.42),pilaster=first(1.08,5.42)
assert(pane.object.name.endsWith('/solid-hillel-room')&&pane.distance-pilaster.distance>.2)
assert(first(.28,1.61).object.name.endsWith('/solid-hillel-room'),'Double entrance doors')
assert(first(.386,1.90).distance<first(.23,1.93).distance-.14,'Raised steel pulls')
for(const y of [8.23,8.48,8.79])assert((first(.23,y)?.distance??Infinity)>7.5,'Daylight through lantern')
const local=(u,d,y)=>new T.Vector3(-28.9+.9146*u+.4044*d,y,-27.38+.4044*u-.9146*d)
for(const [u,d,h] of [[-.5,12.985,10.86],[-.5,-11.335,10.86],[-12.12,.91,10.78],[-14.27,14.58,12.60],[-.73,.8,.077]]){
  ray.set(local(u,d,15),new T.Vector3(0,-1,0))
  const top=15-ray.intersectObjects(meshes,false)[0]?.distance
  assert(Math.abs(h-top)<.06,'Incorrect roof or covered central garden at '+[u,d,h,top])
}
const collision=createCampusCollision(T,scene,world),land=makeNavigator(world)
function walk(a,b,v,start){
  const p=a.clone();p.y=EYE_HEIGHT+start
  const motion=createGroundMotion(T,collision,land),steps=Math.ceil(a.distanceTo(b)*30/v)
  for(let i=0;i<steps;i++)motion.update(p,(b.x-a.x)/steps,(b.z-a.z)/steps,1/30)
  assert(Math.hypot(p.x-b.x,p.z-b.z)<.22,'Blocked at '+p.toArray()+' approaching '+b.toArray())
  return p.y-EYE_HEIGHT
}
for(const speed of [3.1,8.4]){
  const pavement=new T.Vector3(...front.at(.53,0,5)),landing=new T.Vector3(...front.at(.53,0,.89))
  assert(Math.abs(walk(pavement,landing,speed,0)-.82)<.05)
  assert(Math.abs(walk(landing,pavement,speed,.82))<.11)
  // Walk between the trellis columns into the circular open-air court.
  assert(walk(local(10,1.73,0),local(-.73,.8,0),speed,0)<.11)
}
console.log('Rosovsky Hall', {triangles,batches:group.children.length,clearRoutes:6})
