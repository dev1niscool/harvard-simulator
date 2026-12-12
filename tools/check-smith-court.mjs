import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../vendor/three.module.min.js'
import {addBuildings} from '../src/buildings.js'
import {passages} from '../src/passages.js'
import {smithCourtInset} from '../src/smith-court.js'

const world=JSON.parse(await readFile(new URL('../assets/world.json',import.meta.url)))
T.TextureLoader.prototype.load=()=>new T.Texture()
globalThis.fetch=async url=>new Response(await readFile(url))
const scene=new T.Scene()
await addBuildings(T,scene,{...world,buildings:world.buildings.filter(b=>b.id==='437-1')})
for(const [id,inset] of Object.entries(smithCourtInset)){
  const {court:[x,z],nx,nz}=passages[id], west=id==='437-jfk'
  const windows=new Set(), wing=new Set(), lining=[], dormers=[]
  scene.traverse(m=>{
    if(!m.isMesh)return
    const pos=m.geometry.attributes.position, mat=m.name.split('/').at(-1)
    for(let j=0;j<pos.count;j++){
      const dx=pos.getX(j)-x,dz=pos.getZ(j)-z
      const u=nz*dx-nx*dz,y=pos.getY(j),v=inset-(nx*dx+nz*dz)
      if(Math.abs(u)>10||v<-.88||v>2.25)continue
      assert.notEqual(mat,'kirk-oriel','Do not stretch a single oriel photo over the court')
      if(mat==='brick')lining.push(v)
      if(mat!=='kirk-window')continue
      if(!west&&y>12)dormers.push([u,v])
      else if(Math.abs(u)<.9&&v>.18)windows.add(y.toFixed(2))
      else if(Math.abs(u)>2&&Math.abs(u)<6)wing.add(y.toFixed(2))
    }
  })
  assert(lining.length>0&&Math.max(...lining)<.14,'Vault must stop at the brick arch')
  assert.equal(wing.size,west?8:6,'Each storey has a distinct head and sill level')
  assert.equal(windows.size,west?4:2,'Two stacked JFK sashes and one Dunster sash')
  if(!west)assert(dormers.length>=18,'Glaze the front faces of the central dormers')
}
console.log('Verified the two different Smith court elevations, the dormer fronts and both vault linings.')
