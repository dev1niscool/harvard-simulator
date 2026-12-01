// The CHC's 1976 plan places this two-story lightwell opposite Houghton's
// bow. The eight top edges are the inside lip of Cambridge structure 16697.
const rim=[[114.00,-244.25],[123.92,-241.86],[124.99,-240.12],[122.65,-230.33],
  [120.98,-229.22],[111.14,-231.59],[110.05,-233.31],[112.40,-243.15]]
const floor=-7.48,centre=[117.52,-236.78]
const edges=rim.map(([x,z],i)=>{
  const [xx,zz]=rim[(i+1)%rim.length],len=Math.hypot(xx-x,zz-z)
  const tx=(xx-x)/len,tz=(zz-z)/len,nx=-tz,nz=tx
  return {x,z,len,tx,tz,nx,nz,plane:x*nx+z*nz}
})
export function inPuseyCourt(x,z){
  if(x<109||x>126||z< -245||z> -228)return false
  return edges.every(e=>x*e.nx+z*e.nz>=e.plane-.045)
}
export const courtFloor=floor
export function inventoryTreeBase(record){return record.id==='H1548689'?-7.12:0}
export const courtGroundClip='if (abs(vPuseyXZ.x-117.52)<8.30 && abs(vPuseyXZ.y+236.78)<8.3 && '+
  edges.map(e=>'dot(vPuseyXZ,vec2('+e.nx.toFixed(8)+','+e.nz.toFixed(8)+'))>='+e.plane.toFixed(6)).join(' && ')+') discard;'

export function addPuseyCourt(T,scene){
  const group=new T.Group();group.name='Pusey Library · planted lightwell'
  const m=(color,map)=>new T.MeshLambertMaterial({color,map:map||null,side:T.DoubleSide})
  let graniteMap,glassMap,pavingMap,bedMap
  if(typeof document!=='undefined'){
    const loader=new T.TextureLoader()
    function texture(file,repeatX=1,repeatY=1){
      const map=loader.load(new URL('../assets/'+file+'.webp',import.meta.url).href)
      map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4;map.repeat.set(repeatX,repeatY);return map
    }
    graniteMap=texture('eastern-yard/pusey-granite')
    glassMap=texture('eastern-yard/pusey-court-glass')
    pavingMap=texture('environment/pavers',.75,.75)
    bedMap=texture('eastern-yard/loeb-hedge',1.18,1.18)
  }
  const granite=m(0xf1e7dc,graniteMap),rail=m(0x38453c),joint=m(0x827e74)
  const glass=m(0xc1cdcb,glassMap),metal=m(0x343d39),paving=m(0xb4a79a,pavingMap),bed=m(0xa0ad78,bedMap)
  const cube=new T.BoxGeometry(),dummy=new T.Object3D(),batches=new Map()
  function block(mat,e,u,y,d,w,h,depth){
    dummy.position.set(e.x+u*e.tx+d*e.nx,y+h/2,e.z+u*e.tz+d*e.nz)
    dummy.rotation.set(0,-Math.atan2(e.tz,e.tx),0);dummy.scale.set(w,h,depth)
    dummy.updateMatrix()
    if(!batches.has(mat))batches.set(mat,[])
    batches.get(mat).push(dummy.matrix.clone())
  }
  for(const e of edges){
    const middle=e.len/2,count=Math.max(1,Math.round(e.len/1.38)),bay=e.len/count
    for(const [y,top] of [[floor,-6.40],[-4.66,-3.42],[-1.64,.04]]){
      for(let j=0;j<count;j++){
        const u=(j+.5)*bay
        block(granite,e,u,y,-.10,bay-.009,top-y,.23)
        block(joint,e,u+bay/2,y,-.13,.014,top-y,.20)
      }
    }
    for(const [y,top] of [[-6.40,-4.66],[-3.42,-1.64]]){
      for(let j=0;j<count;j++){
        block(glass,e,(j+.5)*bay,y,-.21,bay-.046,top-y,.045)
        block(metal,e,j*bay,y,-.105,.052,top-y,.23)
      }
      for(const edge of [y,top-.054])block(metal,e,middle,edge,-.11,e.len,.054,.26)
    }
    block(granite,e,middle,.04,-.09,e.len+.09,.096,.36)
    block(rail,e,middle,1.125,-.11,e.len+.038,.046,.056)
    block(rail,e,middle,.25,-.11,e.len+.02,.030,.034)
    const bars=Math.max(2,Math.round(e.len/.137))
    for(let j=0;j<bars;j++){
      const heavy=j%11===0
      block(rail,e,j*e.len/bars,.13,-.11,heavy?.048:.018,1.0,heavy?.048:.021)
    }
  }
  function floorSurface(scale,y,mat){
    const pos=[],uv=[]
    const scaled=rim.map(([x,z])=>[centre[0]+scale*(x-centre[0]),centre[1]+scale*(z-centre[1])])
    for(let j=1;j+1<scaled.length;j++)for(const [x,z] of [scaled[0],scaled[j],scaled[j+1]]){
      pos.push(x,y,z);uv.push((x-centre[0])/1.63,(z-centre[1])/1.63)
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
    const face=new T.Mesh(geo,mat);face.receiveShadow=true;group.add(face)
  }
  floorSurface(1,floor,paving);floorSurface(.73,floor+.37,bed)
  for(const e of edges){
    const planter={...e,x:centre[0]+(e.x-centre[0])*.73,z:centre[1]+(e.z-centre[1])*.73}
    block(paving,planter,e.len*.365,floor,0,e.len*.73+.03,.37,.12)
  }
  for(const [material,matrices] of batches){
    const mesh=new T.InstancedMesh(cube,material,matrices.length)
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh)
  }
  scene.add(group)
  return group
}
