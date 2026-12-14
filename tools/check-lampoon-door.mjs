// The front steps and level Bow Street approach must remain walkable right up to the doors.
// Crossing the threshold requires the explicit Castle interaction.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {addLampoonDoor} from '../src/lampoon-door.js'
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js'
import {createGroundMotion} from '../src/ground-motion.js'
import {makeNavigator} from '../src/navigation.js'
import {nearestDoor} from '../src/lampoon-room.js'
import {castlePoint,castleLocal} from '../src/lampoon-layout.js'

const campus=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
const world={...campus,buildings:campus.buildings.filter(b=>b.id==='424-2')}
const scene=new T.Scene()
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>new Response(await readFile(url))
await addBuildings(T,scene,world)
addLampoonDoor(T,scene)
scene.updateMatrixWorld(true)
const collision=createCampusCollision(T,scene,world)
const land=makeNavigator({...world,buildings:[]})
const at=([x,z,h=1.4])=>new T.Vector3(...castlePoint(x,h+EYE_HEIGHT,z))

function visit(door,points,beyond,speed,fps){
  const pos=at(points[0])
  const motion=createGroundMotion(T,collision,land)
  function go(point,blocked=false){
    const end=at(point),dx=end.x-pos.x,dz=end.z-pos.z
    const count=Math.ceil(Math.hypot(dx,dz)*fps/speed)
    for(let i=0;i<count;i++)motion.update(pos,dx/count,dz/count,1/fps)
    if(!blocked)assert(pos.distanceTo(end)<.05,door+' approach blocked at '+castleLocal(pos.x,pos.z)+' headed to '+point)
  }
  for(const p of points.slice(1))go(p)
  assert.equal(nearestDoor(pos,false),door)
  go(beyond,true)
  const [x,z]=castleLocal(pos.x,pos.z)
  if(door==='front')assert(x< -3.12&&x> -3.42,'Front leaves must be solid at '+[x,z])
  else assert(z< -2.82&&z> -3.11,'Bow Street door must be solid at '+[x,z])
  assert.equal(nearestDoor(pos,false),door)
  for(const p of points.slice().reverse())go(p)
}
for(const speed of [3.1,8.4])for(const fps of [15,60]){
  for(const z of [-.30,0,.30])visit('front',[[-8,z,0],[-3.99,z]],[-1.6,z],speed,fps)
  // Approach directly and from both directions along the brick sidewalk.
  for(const u of [.352,3.16,8.17])visit('bow',[[u,-4.32,0],[u,-3.82,0],[3.16,-3.69,0],[3.16,-3.115,.115]],[3.16,-1.90,0],speed,fps)
}
for(const p of [[-8,0,0],[-4,0,5],[-3,2.1],[3.16,-1.4],[-1.7,0]])assert.equal(nearestDoor(at(p),false),null)
console.log('Lampoon front steps and three Bow Street approaches, solid doors and return walks passed at two speeds and frame rates.')
