import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {addStreetscape} from '../src/streetscape.js'
import {addCorridorLandmarks} from '../src/corridor-landmarks.js'
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js'
import {createGroundMotion} from '../src/ground-motion.js'
import {loadMasonryRelief,setMasonryRelief} from '../src/masonry-relief.js'
import {rebuiltStreetWall} from '../src/rebuilt-street-walls.js'
import {isFoggWestWall} from '../src/fogg-front.js'
import {landmarkPlaces} from '../src/landmark-places.js'
import {elevationFrame} from '../src/house-upgrades.js'
import {localPoint,makeNavigator} from '../src/navigation.js'

const root=new URL('../assets/',import.meta.url)
const world=JSON.parse(await readFile(new URL('world.json',root)))
const raw=await readFile(new URL('structures.bin',root))
const corners=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
const counts={'401-1':18,'401-2':4,'345-10':9,'357-9':4,'333-1':6}
const buildings=world.buildings.filter(b=>Object.hasOwn(counts,b.id))
assert.equal(buildings.length,5)
for(const b of buildings){
  let replaced=0
  for(const mesh of b.meshes){
    const {start,count}=world.meshes[mesh]
    for(let j=start;j<start+count;j+=3){
      const tri=[0,1,2].map(i=>Array.from(corners.subarray((j+i)*3,(j+i)*3+3)))
      const [a,p,q]=tri.map(v=>new T.Vector3(...v))
      const n=p.sub(a).cross(q.sub(a)).normalize()
      if(Math.abs(n.y)>.34||Math.max(...tri.map(v=>v[1]))<.16)continue
      if(rebuiltStreetWall(b.id,tri)||(b.id==='333-1'&&isFoggWestWall(tri)))replaced++
    }
  }
  assert.equal(replaced,counts[b.id],'Physical replacement must cover the intended survey wall '+b.id)
}

const scene=new T.Scene(),model={...world,buildings}
T.TextureLoader.prototype.load=url=>new T.Texture({currentSrc:String(url)})
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}catch{return new Response(null,{status:404})}
}
await addBuildings(T,scene,model)
await addStreetscape(T,scene,world)
await addCorridorLandmarks(T,scene,world)
scene.updateMatrixWorld(true)
for(const child of scene.children)child.userData.webAnchor=true
setMasonryRelief(scene,loadMasonryRelief(T))
const solids=[],panes=[],registeredBricks=new Set()
scene.traverseVisible(o=>{
  if(!o.isMesh||o.userData.noPlayerCollision)return
  solids.push(o)
  if(o.material.bumpMap){
    const name=o.material.map.image.currentSrc.split('/').at(-1)
    assert(o.material.bumpMap.image.currentSrc.endsWith(name.replace('.webp','-relief.webp')))
    assert(o.castShadow,'Street masonry must cast its openings in shadow')
    registeredBricks.add(name)
  }
  if(o.material.userData.streetPane)panes.push(o)
})
assert.deepEqual([...registeredBricks].sort(),['brickwork.webp','coop-brick.webp','crimson-bond.webp','fogg-flemish-brick.webp'])
assert.equal(solids.some(o=>o.name.endsWith('photograph facade')),false)
const ray=new T.Raycaster(),direction=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
const centers={crimson:[38,-128],book:[52,-170],coop:[-203,-297],garage:[-211,-178],fogg:[225,-348]}
const accessible=new Map()
// An actual line from the street must reach each building's glass. A solid
// backing plane a few centimetres ahead of the pane would intercept this ray.
for(const mesh of panes){
  const district=mesh.material.userData.streetPane,seen=accessible.get(district)||0
  const pos=mesh.geometry.attributes.position,indices=mesh.geometry.index
  const vertex=(target,index)=>target.fromBufferAttribute(pos,indices?indices.getX(index):index).applyMatrix4(mesh.matrixWorld)
  const triangles=(indices?.count||pos.count)/3,step=Math.max(1,Math.ceil(triangles/16))
  let visible=0
  for(let n=0;n<triangles;n+=step){
    vertex(a,n*3);vertex(b,n*3+1);vertex(c,n*3+2)
    direction.crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize()
    if(Math.abs(direction.y)>.2)continue
    const mid=a.clone().add(b).add(c).multiplyScalar(1/3)
    const [cx,cz]=centers[district]
    if((mid.x-cx)*direction.x+(mid.z-cz)*direction.z<0)direction.negate()
    ray.set(mid.clone().addScaledVector(direction,.93),direction.clone().negate());ray.far=.94
    const hit=ray.intersectObjects(solids,false)[0]
    if(hit?.object===mesh&&Math.abs(hit.distance-.93)<.004)visible++
  }
  accessible.set(district,seen+visible)
}
for(const key of Object.keys(centers))assert.ok(accessible.get(key)>=2,'Street-facing pane occluded at '+key)

// Cast from the pavement through the masonry's face. These samples are in
// independent sidewalk coordinates so a whole facade flattened to one plane fails.
function checkFace(frame,u,y,wall,depth,meshSuffix){
  ray.set(new T.Vector3(...frame.at(u,y,wall+2)),new T.Vector3(-frame.nx,0,-frame.nz))
  ray.far=4
  const hit=ray.intersectObjects(solids,false)[0]
  assert.ok(hit?.object.name.endsWith(meshSuffix),'Unexpected first surface at '+meshSuffix)
  assert.ok(Math.abs(hit.distance-2-depth)<.025,'Incorrect setback at '+meshSuffix)
}
const crimson=elevationFrame(34.895,-129.06,-14.70,-5.01)
checkFace(crimson,4.7,5.12,.018,0,'/crimson-bond')
checkFace(crimson,3.62,5.12,.018,.195,'/crimson-glass')
checkFace(crimson,3.62,5.67,.018,.157,'/crimson-glass')
checkFace(crimson,.13,1.58,.365,.471,'/crimson-glass')
const fogg=elevationFrame(210.1,-354.1,-.981,-.192)
for(const [u,y,depth,part] of [[2.8,6,0,'fogg-flemish-brick'],[4.3,5.3,.34,'fogg-glass-sash'],[-1.0564,3.78,.755,'fogg-glass-entry']]){
  checkFace(fogg,u,y,.582-u*.00749,depth,'/'+part)
}
const nav=makeNavigator(world)
for(const id of ['harvard-crimson','harvard-book-store','harvard-coop','the-garage']){
  const place=landmarkPlaces.find(p=>p.id===id),point=localPoint(place)
  assert.ok(nav.open(...point),id+' starts on public paving')
  assert.deepEqual(nav.spawn(place),point)
}
console.log('Verified 41 replacement survey faces, four sidewalk arrivals and unobstructed sightlines to street glass',Object.fromEntries(accessible))

// The north sidewalk meets the side of Malkin's lower Holyoke Street flight.
// These two points are in the open lane outside the iron handrails.
const northSidewalk=new T.Vector3(-181.17147,EYE_HEIGHT,-7.52103)
const stoneTread=new T.Vector3(-178.99501,EYE_HEIGHT+.507,-12.463)
const stride=stoneTread.clone().sub(northSidewalk)
stride.y=0
const collision=createCampusCollision(T,scene,world)
const land=makeNavigator({...world,buildings:[]})
for(const [speed,fps] of [[3.1,60],[8.4,15]]){
  const player=northSidewalk.clone(),motion=createGroundMotion(T,collision,land)
  const steps=Math.ceil(stride.length()*fps/speed)
  for(let i=0;i<steps;i++)motion.update(player,stride.x/steps,stride.z/steps,1/fps)
  assert(player.distanceTo(stoneTread)<.03,'Malkin stair approach stopped at '+player.toArray())
}
console.log('Verified walking and running from Holyoke Street onto the Malkin stair.')
