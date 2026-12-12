import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {addBarkerMalkin} from '../src/barker-malkin.js'
import {elevationFrame} from '../src/house-upgrades.js'
import {rebuiltStreetWall} from '../src/rebuilt-street-walls.js'

const assets=new URL('../assets/',import.meta.url)
const world=JSON.parse(await readFile(new URL('world.json',assets)))
world.buildings=world.buildings.filter(b=>b.id==='405-20')
const b=world.buildings[0],mesh=world.meshes[b.meshes[0]]
const buf=await readFile(new URL('structures.bin',assets))
const points=new Float32Array(buf.buffer,buf.byteOffset+mesh.start*12,mesh.count*3)
const removed=[]
for(let j=0;j<points.length;j+=9){
  const tri=[0,3,6].map(i=>Array.from(points.subarray(j+i,j+i+3)))
  if(rebuiltStreetWall(b.id,tri))removed.push(tri)
}
assert.equal(removed.length,8,'Replace the four closed municipal walls only, preserving all roof features')
T.TextureLoader.prototype.load=url=>new T.Texture({currentSrc:String(url)})
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}catch{return new Response(null,{status:404})}
}
const scene=new T.Scene()
await addBuildings(T,scene,world)
await addBarkerMalkin(T,scene,world)
scene.updateMatrixWorld(true)
const root=scene.getObjectByName('Malkin Athletic Center')
assert(root)
const front=elevationFrame(-176.8881,-30.5209,42.32635,18.64066)
const north=elevationFrame(-189.22035,-61.2908,19.2134,-43.3051)
const ray=new T.Raycaster()
function hit(f,u,y,offset=1.5){
  ray.set(new T.Vector3(...f.at(u,y,offset)),new T.Vector3(-f.nx,0,-f.nz))
  const h=ray.intersectObjects(scene.children,true)[0]
  assert(h && h.distance<2.2,'Missing MAC surface at '+[u,y])
  return {key:h.object.name.slice(h.object.name.lastIndexOf('/')+1),depth:h.distance-offset}
}
function check(){
  for(const f of [front,north]){
    const pitch=f===front?3.76:3.86
    for(let i=-5;i<=5;i++){
      for(const y of [12.25,16.46]){
        const p=hit(f,i*pitch+.16,y)
        assert.match(p.key,/^solid-glass/,'Upper sash '+[i,y])
        assert(p.depth>.16&&p.depth<.3,'Sash sits inside the brick reveal')
      }
    }
  }
  // All seven curved dormer vents on the entrance side are dressed on the
  // municipal slope, where the roof alone would be over 4 metres back.
  for(const x of [-11,-7.44,-3.72,0,3.59,7.28,10.95]){
    const vent=hit(front,x,25.27,-1.7)
    assert(vent.key==='solid'&&vent.depth>1.9&&vent.depth<2.7,'Missing louver at '+x)
  }
  for(let i=-2;i<=2;i++){
    const door=hit(front,i*4.43+.29,4.15)
    assert.equal(door.key,'solid')
    assert(door.depth>.21&&door.depth<.44,'Deep paired doorway '+i)
    assert.match(hit(front,i*4.43+.14,7.08).key,/^solid-glass/,'Fanlight '+i)
  }
  for(let i=-5;i<=5;i++)assert.match(hit(north,i*3.86+.13,5.97).key,/^solid-glass/,'North arcade '+i)
  assert.equal(hit(front,11.78,6.04).key,'kirk-masonry')
  assert(hit(front,8.86,6.78).depth<-.25,'Entry pediment projects into the light')
}
const triangles=()=>root.children.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0)
const near=triangles()
check()
scene.userData.updateHouseDetail(900,50,900,false)
check()
const far=triangles()
assert(far<near*.5,'Distant MAC should omit fine muntins, quoins and dentils')
console.log('MAC street and flight views retain the five portals, north arcade and deeply set lights.',{near,far})
