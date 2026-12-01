// Four separately contoured cast pieces in the public court opposite Lamont.
// OSM node 688404522 fixes the centre; the 2025 orthophoto fixes the long axis.
import {loadAsset} from './load-asset.js'

export async function addLamontBronze(T,scene){
  const binary=await loadAsset(new URL('../assets/sculpture/lamont-bronze.bin',import.meta.url),'arrayBuffer')
  const data=new DataView(binary),levels=new T.LOD()
  let offset=0
  for(const distance of [0,40]){
    const header=[data.getUint32(offset,true),data.getUint32(offset+4,true)],count=header[0]
    const sculpture=new T.BufferGeometry()
    sculpture.setAttribute('position',new T.BufferAttribute(new Float32Array(binary,offset+8,count*3),3))
    sculpture.setIndex(new T.BufferAttribute(new Uint16Array(binary,offset+8+count*12,header[1]),1))
    sculpture.computeVertexNormals()
    const colors=new Float32Array(count*3),normal=sculpture.attributes.normal,coords=sculpture.attributes.position
    const shadow=new T.Color(0x514a3b),patina=new T.Color(0x97815f),ink=new T.Color()
    for(let i=0;i<count;i++){
      const variation=.04*Math.sin(coords.getY(i)*12+coords.getX(i)*7)
      ink.copy(shadow).lerp(patina,.25+.60*Math.max(0,normal.getY(i))+variation)
      ink.toArray(colors,i*3)
    }
    sculpture.setAttribute('color',new T.BufferAttribute(colors,3))
    const cast=new T.Mesh(sculpture,new T.MeshPhongMaterial({vertexColors:true,specular:0x997952,shininess:36}))
    offset+=8+count*12+header[1]*2
    cast.name='Four cast bronze pieces';cast.position.y=.27;cast.castShadow=cast.receiveShadow=true
    cast.userData.noPlayerCollision=distance>0
    if(distance)cast.visible=false
    levels.addLevel(cast,distance,.12)
  }
  const plinth=new T.Mesh(new T.BoxGeometry(4.28,.24,1.94),new T.MeshLambertMaterial({color:0x776d5e}))
  plinth.name='Lamont bronze plinth';plinth.position.y=.12;plinth.castShadow=plinth.receiveShadow=true
  const plate=new T.Mesh(new T.BoxGeometry(4.23,.034,1.91),new T.MeshPhongMaterial({color:0x625849,specular:0x786750,shininess:24}))
  plate.position.y=.255;plate.receiveShadow=true
  const group=new T.Group();group.name='Large Four Piece Reclining Figure · Lamont Library'
  group.rotation.y=-.49;group.position.set(151.023,0,-234.900);group.add(plinth,plate,levels);scene.add(group)
  return group
}
