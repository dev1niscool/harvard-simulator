// Two original player-requested inscriptions. Both outward normals are on
// Smith Halls. Bryan's residential range and the deans' corner face them
// across the same garden. Coordinates come from Cambridge mesh 437-1.
const inkAspect=375/900
const faces=[
  {name:'Bryan Hall walkway',x:-297.848,z:-24.289,width:1.59,y:.36},
  {name:'Faculty deans’ garden',x:-268.039,z:-6.882,width:1.69,y:3.02}
]
export function addSmithInscriptions(T,scene,world){
  if(!world.buildings.some(b=>b.id==='437-1'))return
  const map=new T.TextureLoader().load(new URL('../assets/houses/smith-inscription.webp',import.meta.url).href)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const paint=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,side:T.FrontSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const group=new T.Group()
  group.name='Smith Halls · Devin was here'
  const nx=.52649,nz=-.85018
  for(const {name,x,z,width,y} of faces){
    const height=width*inkAspect
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),paint)
    mesh.name='Devin was here · '+name
    mesh.position.set(x+nx*.004,y+height/2,z+nz*.004)
    mesh.rotation.y=Math.atan2(nx,nz)
    mesh.userData.noPlayerCollision=true;mesh.receiveShadow=true;mesh.renderOrder=1
    group.add(mesh)
  }
  scene.add(group)
}
