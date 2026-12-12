// The two paper objects are local to the Castle. Loading the campus or
// looking through the guide never fetches the individual photo strips.
import {castleLocal} from './lampoon-layout.js'

const prints=[
  {file:'bow-street',x:4.62,z:-1.25,y:1.401,angle:-.45,ratio:1046/3200,place:'Bow Street'},
  {file:'landing',x:6.12,z:.17,y:4.60,angle:1.17,ratio:1008/3137,place:'Great Hall'}
]
export function nearbyPrint({x,y,z}){
  const [u,v]=castleLocal(x,z)
  return prints.find(item=>Math.abs(y-item.y-1.54)<.34&&
    Math.hypot(u-item.x,v-item.z)<1.19&&(item.y<4?v<-.15:Math.abs(v)<.74))
}

export function addBoothPrints(T,root){
  const objects=new Map()
  if(typeof document==='undefined')return objects
  const loader=new T.TextureLoader()
  for(const print of prints){
    const texture=loader.load(new URL('../assets/lampoon/'+print.file+'.webp',import.meta.url).href)
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=4
    const length=.372,width=length*print.ratio
    const paper=new T.PlaneGeometry(width,length,3,16)
    // Gently curled ends keep the light edge distinct from the floor.
    const attr=paper.attributes.position
    for(let i=0;i<attr.count;i++){
      const w=attr.getY(i)*2/length
      attr.setZ(i,.003+.009*w**6+.002*w)
    }
    const mesh=new T.Mesh(paper,new T.MeshBasicMaterial({map:texture,color:0xffefdb,side:T.DoubleSide}))
    const shade=new T.Mesh(new T.PlaneGeometry(width+.009,length+.007),
      new T.MeshBasicMaterial({color:0x391b14,transparent:true,opacity:.58,depthWrite:false}))
    for(const piece of [shade,mesh]){
      piece.position.set(print.x,print.y+.007,print.z)
      piece.rotation.set(-Math.PI/2,print.angle,0,'YXZ')
      piece.name='Lampy Halloween · '+print.place
      piece.userData.noPlayerCollision=true
      root.add(piece)
    }
    shade.position.y-=.003
    shade.position.z+=.002
    mesh.userData.castlePrint=print
    objects.set(print,[mesh,shade])
  }
  return objects
}
