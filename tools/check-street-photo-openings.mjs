import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {streetOpenings} from '../src/street-opening-data.js'
import {profiles} from '../src/street-profiles.js'
import {drawStreetPhotoWall,streetFace,streetStyle} from '../src/street-architecture.js'

const assets=new URL('../assets/',import.meta.url)
const world=JSON.parse(await readFile(new URL('world.json',assets)))
const bytes=await readFile(new URL('structures.bin',assets))
const vertices=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
const materials=new Set(['street-opening-parts','street-retail-glass','door'])
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function depthAt(triangle,p){
  const [a,b,c]=triangle,area=cross(a,b,c)
  if(Math.abs(area)<1e-7)return -Infinity
  const u=cross(b,c,p)/area,v=cross(c,a,p)/area,w=1-u-v
  return Math.min(u,v,w)<-.00001?-Infinity:a[2]*u+b[2]*v+c[2]*w
}
let windows=0,doors=0,visible=0,photographicTriangles=0
const concealed=[]
for(const [id,detail] of Object.entries(streetOpenings)){
  const model=world.buildings.find(b=>b.id===id),profile=profiles[id]
  const frame=detail.frame||[...profile.frame.slice(0,6),profile.start,profile.width,profile.eave]
  const [x,z,tx,tz,nx,nz,start,width,height]=frame,unit=Math.hypot(tx,tz)
  const local=p=>[((p[0]-x)*tx+(p[2]-z)*tz)/unit-start,p[1],((p[0]-x)*nx+(p[2]-z)*nz)/unit]
  const openings=detail.rows.flatMap(([kind,t,b,...row])=>{
    const list=[]
    for(let i=0;i<row.length;i+=3){
      const door=kind==='d'||kind==='e'
      list.push({kind,door,l:row[i]*width/100,r:row[i+1]*width/100,b:door&&b>=94?.055:(1-b/100)*height,t:(1-t/100)*height,panes:[]})
    }
    return list
  })
  let survey=null,photoCalls=0
  const faces=[]
  const builder={tri(material,color,...corners){
    if(material==='street-opening-parts')photographicTriangles++
    if(material==='street-fronts'){photoCalls++;return}
    const tri=corners.slice(0,3).map(local)
    assert(tri.flat().every(Number.isFinite),'Invalid geometry on '+id)
    const area=Math.abs(cross(...tri))*.5
    if(area<1e-7)return
    faces.push(tri)
    if(!survey||!materials.has(material))return
    const centre=tri[0].map((v,i)=>(v+tri[1][i]+tri[2][i])/3)
    // A painted rectangle on the front of the survey or a projecting sign cannot pass.
    if(depthAt(survey,centre)-centre[2]<.145)return
    const o=openings.find(o=>centre[0]>o.l&&centre[0]<o.r&&centre[1]>o.b&&centre[1]<o.t)
    if(o)o.panes.push(tri)
  },quad(mat,col,a,b,c,d){this.tri(mat,col,a,b,d);this.tri(mat,col,b,c,d)}}
  const style=streetStyle(model,{wall:'street-base-stone',plainColor:0xa9a08d})
  for(const i of model.meshes){
    const {start,count}=world.meshes[i]
    for(let j=start;j<start+count;j+=3){
      const tri=[0,1,2].map(k=>Array.from(vertices.subarray((j+k)*3,(j+k)*3+3)))
      const [a,b,c]=tri,ab=b.map((v,k)=>v-a[k]),ac=c.map((v,k)=>v-a[k])
      const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
      survey=tri.map(local)
      if(Math.abs(normal[1])>.34*Math.hypot(...normal)||!drawStreetPhotoWall(builder,id,tri,style))faces.push(survey)
    }
  }
  survey=null;streetFace(builder,model)
  assert.equal(photoCalls>0,id==='319-24','Only the historic illuminated sign uses an alpha card')
  for(const o of openings){
    assert(o.panes.length,`${id} has no recessed ${o.kind} at ${o.l.toFixed(2)}m`)
    if(o.door)doors++;else windows++
    // A second, uncut survey plane in front of a filled opening also fails.
    const clear=o.panes.some(tri=>[.16,.4,.66].some(a=>{
      const b=(1-a)*.45,c=1-a-b,p=tri[0].map((v,i)=>a*v+b*tri[1][i]+c*tri[2][i])
      return !faces.some(face=>depthAt(face,p)>p[2]+.015)
    }))
    if(clear)visible++;else concealed.push(`${id} ${o.kind} ${Math.round(o.l*100/width)}%`)
  }
}
assert.deepEqual(concealed,[],'Openings hidden by other survey or frontage geometry')
assert.equal(Object.keys(streetOpenings).length,46)
assert.equal(windows,669);assert.equal(doors,52)
// Exercise the normal building renderer as well as the geometry probes. If the
// wall hook is bypassed or a style draws its original shell over the apertures,
// its material batches no longer agree with the triangles tested above.
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>{
  try{return new Response(await readFile(url))}catch{return new Response(null,{status:404})}
}
const selected=world.buildings.filter(b=>Object.hasOwn(streetOpenings,b.id))
const architecture=await addBuildings(T,new T.Scene(),{...world,buildings:selected})
let emitted=0
architecture.traverse(object=>{
  if(object.isMesh&&object.name.endsWith('/street-opening-parts'))emitted+=object.geometry.attributes.position.count/3
})
assert.equal(emitted,photographicTriangles,'Full renderer must emit all the photographed opening parts')
console.log(`${windows} windows and ${doors} doors on 46 street facades have inset surfaces; street-facing rays reach ${visible} of them.`)
