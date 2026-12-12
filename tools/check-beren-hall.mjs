import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js'
import {berenWall} from '../src/beren-hall.js'

const campus=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
const world={...campus,buildings:campus.buildings.filter(b=>b.id==='437-10')}
const record=world.meshes[world.buildings[0].meshes[0]]
const data=await readFile(new URL('../assets/structures.bin',import.meta.url))
const shell=new Float32Array(data.buffer,data.byteOffset+record.start*12,record.count*3)
let removed=0
for(let j=0;j<shell.length;j+=9){
  const [a,b,c]=[0,3,6].map(i=>new T.Vector3().fromArray(shell,j+i))
  if(!berenWall(...[a,b,c].map(v=>v.toArray())))continue
  assert(Math.abs(T.Triangle.getNormal(a,b,c,new T.Vector3()).y)<.003,'Beren must retain registered roof triangles')
  removed++
}
assert.equal(removed,19,'Six wall runs, three dormers and the gable')

const scene=new T.Scene()
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>new Response(await readFile(url))
await addBuildings(T,scene,world)
scene.updateMatrixWorld(true)
const group=scene.getObjectByName('Beren Hall · Winthrop House')
assert(group&&group.children.length<=8)
const glass=scene.getObjectByName('beren/solid-clear')
assert(glass.material.transparent&&!glass.material.depthWrite)
assert.equal(glass.geometry.attributes.position.count/6,14,'Grille, oriel, gable and return glass')
const collision=createCampusCollision(T,scene,world)
const ray=new T.Raycaster()
for(const [street,x,z,heading] of [['Plympton',-71.26,93.19,293],['Mill',-76.26,83.43,198]]){
  const a=heading*Math.PI/180,eye=new T.Vector3(x,EYE_HEIGHT,z),direction=new T.Vector3(Math.sin(a),0,-Math.cos(a))
  assert(collision.clear(eye,true),street+' sidewalk must stay clear')
  ray.set(eye,direction)
  const [first,second]=ray.intersectObjects(scene.children)
  assert.equal(first.object,glass,'A wall obscures the Grille on '+street)
  assert.equal(second.object.name,'beren/solid-grille')
  assert(second.distance-first.distance>7,'Expected the full room behind the pane')
  const {wall}=collision.moveOnFoot(eye,direction.clone().multiplyScalar(4))
  const stop=eye.distanceTo(first.point)
  assert(wall&&stop>.25&&stop<.93,'The projecting sill must stop pedestrians within sight of the glass on '+street)
  const flying=new T.Vector3(x,2.688,z)
  collision.move(flying,direction.clone().multiplyScalar(4))
  assert(Math.hypot(flying.x-first.point.x,flying.z-first.point.z)<.61,'Flying camera should stop against the window on '+street)
}
console.log('Beren Hall retains the surveyed roof. Both Grille sightlines and physical windows verified.')
