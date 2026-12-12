import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {smithCampusCenter,smithWallCut} from '../src/smith-campus-center.js'
import {createCampusCollision} from '../src/collision.js'

const survey=JSON.parse(await readFile(new URL('../assets/square-landmarks/measured.json',import.meta.url)))
const scene=new T.Scene(),load=T.TextureLoader.prototype.load
let center
try{
  T.TextureLoader.prototype.load=()=>new T.Texture()
  center=smithCampusCenter(T,scene,survey)
}finally{T.TextureLoader.prototype.load=load}
center.userData.webAnchor=true
scene.add(center)
const S=Math.sin(Math.PI/8),C=Math.cos(Math.PI/8)
const at=(u,y,v)=>new T.Vector3(-130.52-C*u+S*v,y,-223.15-S*u-C*v)
const cut=smithWallCut('357-2')
assert(cut(...[at(-4,0,0),at(-8,0,0),at(-8,33.28,0)].map(p=>p.toArray())))
assert(!cut(...[at(-4,33.28,0),at(-8,33.28,-5),at(-8,33.28,0)].map(p=>p.toArray())))
const front=[]
let tris=0
for(const mesh of center.children){
  const g=mesh.geometry
  tris+=(mesh.count??1)*(g.index?.count??g.attributes.position.count)/3
  if(!mesh.isInstancedMesh)continue
  const m=new T.Matrix4(),p=new T.Vector3()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m)
    assert(m.elements.every(Number.isFinite))
    assert(m.determinant()>0,'no collapsed or reversed frames')
    p.setFromMatrixPosition(m)
    const v=S*(p.x+130.52)-C*(p.z+223.15)
    if(v>.07&&v<.14&&p.y>8&&p.y<33&&Math.abs(m.elements[5]-2.43)<.001)front.push(p.y.toFixed(2))
  }
}
assert.equal(center.children.length,8,'glass, trim, furnishings and lettering must be batched')
assert(tris<45000,'avoid per-room geometry overhead')
assert.equal(front.length,48*7)
for(const y of new Set(front))assert.equal(front.filter(v=>v===y).length,48)
const collision=createCampusCollision(T,scene,{meta:{bounds:[-700,-1400,820,580]}})
for(const [u,v,height] of [[-6.59,1.46,1.76],[-6.59,1.46,6],[2,.117,1.76],[2,.852,6],[-6.59,0,15]]){
  const start=at(u,height,v+6)
  const hit=collision.move(start,at(u,height,v-5).sub(start))
  assert(hit.wall&&start.distanceTo(at(u,height,v))<.72,'vestibule and curtain wall admit no flight through glass')
}
const top=at(10,20,-34)
assert(collision.move(top,new T.Vector3(0,-30,0)).grounded&&top.y>=13.68,'Dunster commons replaces the low shops')
console.log('Smith Campus Center · 336 north panels, raised Dunster commons, continuous glazed lobby, '+tris+' triangles')
