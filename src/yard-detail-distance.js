// Survey surfaces use many adjoining coplanar triangles. Keep their distinct
// face normals and material seams while sharing the vertices of each quad.
export function makeYardBatch(material){
  const position=[],normal=[],color=[],uv=[]
  const indices={near:[],always:[],far:[]}
  const mapped=material!=='solid'
  let lastPoints=[],lastTex=[],lastIndices=[],lastNormal=[],lastColor=null
  function faceNormal(a,b,c){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)
    return len?[nx/len,ny/len,nz/len]:[0,0,0]
  }
  function add(layer,rgb,points,coords){
    const [a,b,c,d]=points,n=faceNormal(a,b,d||c)
    if(d){
      const m=faceNormal(b,c,d)
      // Arched or folded quads retain the original two face normals.
      if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<.99997){
        add(layer,rgb,[a,b,d],[coords[0],coords[1],coords[3]])
        add(layer,rgb,[b,c,d],[coords[1],coords[2],coords[3]])
        return
      }
    }
    if(!d&&n[0]===0&&n[1]===0&&n[2]===0)return
    const packed=n.map(v=>Math.round(v*32767))
    const r=Math.round(rgb.r*255),g=Math.round(rgb.g*255),bl=Math.round(rgb.b*255)
    // Fans and ribbons emit adjoining surfaces sequentially. The preceding
    // primitive covers their shared edge without a city-wide vertex hash.
    const sameFace=rgb===lastColor&&packed[0]===lastNormal[0]&&packed[1]===lastNormal[1]&&packed[2]===lastNormal[2]
    const result=[]
    for(let i=0;i<points.length;i++){
      const p=points[i],tex=coords[i]
      let index
      if(sameFace)for(let j=0;j<lastPoints.length;j++){
        const q=lastPoints[j],t=lastTex[j]
        if(p[0]===q[0]&&p[1]===q[1]&&p[2]===q[2]&&(!mapped||(tex[0]===t[0]&&tex[1]===t[1]))){index=lastIndices[j];break}
      }
      if(index===undefined){
        index=position.length/3
        position.push(...p);normal.push(...packed);color.push(r,g,bl)
        if(mapped)uv.push(...tex)
      }
      result.push(index)
    }
    lastPoints=points;lastTex=coords;lastIndices=result;lastNormal=packed;lastColor=rgb
    const out=indices[layer]
    if(d)out.push(result[0],result[1],result[3],result[1],result[2],result[3])
    else out.push(...result)
  }
  return {add,finish(T){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
    geometry.setAttribute('normal',new T.Int16BufferAttribute(normal,3,true))
    geometry.setAttribute('color',new T.Uint8BufferAttribute(color,3,true))
    if(mapped)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const index=position.length/3>65535?Uint32Array:Uint16Array
    const near=indices.near.length,always=indices.always.length,far=indices.far.length
    const order=new index(near+always+far)
    order.set(indices.near);order.set(indices.always,near);order.set(indices.far,near+always)
    geometry.setIndex(new T.BufferAttribute(order,1))
    geometry.setDrawRange(0,near+always)
    geometry.computeBoundingSphere();geometry.computeBoundingBox()
    return {geometry,near,always,far}
  }}
}

export function createYardDetailDistance(T,scene){
  const batches=[],eye=new T.Vector3()
  scene.userData.updateYardDetail=(camera,frameHeight)=>{
    camera.getWorldPosition(eye)
    // A projecting 8.5 cm sill occupies less than one pixel at the
    // switch. Use the actual render buffer, including the traveling DPR.
    const focus=camera.projectionMatrix.elements[5]*frameHeight*.5
    const threshold=Math.max(38,focus*.112)
    for(const b of batches){
      // Distance to the nearest point leaves the close end of long walls detailed.
      const distance=b.geometry.boundingBox.distanceToPoint(eye)
      const detailed=distance<threshold*(b.detailed?1.095:.945)
      if(detailed===b.detailed)continue
      b.detailed=detailed
      b.geometry.setDrawRange(detailed?0:b.near,b.always+(detailed?b.near:b.far))
    }
  }
  return (mesh,{near,always,far})=>{
    if(near||far)batches.push({geometry:mesh.geometry,near,always,far,detailed:true})
  }
}
