// WebGL's one-screen-pixel lines have no physical width. The two landscape
// rope systems need real cross-sections in Blender and Roblox. Keep each
// photographed rope's surveyed endpoints and sag, with a 12 mm cord diameter.
export function bakeCampusLines(T,scene) {
  const lines=[];
  scene.traverseVisible(obj=>{if(obj.isLine)lines.push(obj);});
  const V=new T.Vector3(), W=new T.Vector3(), tangent=new T.Vector3();
  const cross=new T.Vector3(), normal=new T.Vector3(), shift=new T.Vector3();
  let segmentCount=0;
  for(const line of lines){
    const geometry=line.geometry;
    const attr=geometry.getAttribute('position'),idx=geometry.index;
    if(!attr || !line.parent || Array.isArray(line.material))continue;
    const first=geometry.drawRange.start,last=Math.min(idx?.count??attr.count,first+geometry.drawRange.count);
    const stride=line.isLineSegments?2:1,sides=6,positions=[],normals=[],indices=[];
    function addSegment(i,j){
      V.fromBufferAttribute(attr,idx?idx.getX(i):i);
      W.fromBufferAttribute(attr,idx?idx.getX(j):j);
      tangent.subVectors(W,V);
      if(tangent.lengthSq()<1e-12)return;
      segmentCount++;tangent.normalize();
      cross.set(0,1,0);
      if(Math.abs(tangent.y)>.9)cross.set(1,0,0);
      cross.cross(tangent).normalize();normal.crossVectors(tangent,cross).normalize();
      const base=positions.length/3;
      for(const end of [V,W]){
        for(let k=0;k<sides;k++){
          const a=k/sides*Math.PI*2;
          shift.copy(cross).multiplyScalar(Math.cos(a)).addScaledVector(normal,Math.sin(a));
          normals.push(shift.x,shift.y,shift.z);
          positions.push(end.x+shift.x*.006,end.y+shift.y*.006,end.z+shift.z*.006);
        }
      }
      for(let k=0;k<sides;k++){
        const a=base+k,b=base+(k+1)%sides;
        indices.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
    for(let i=first;i<last-1;i+=stride)addSegment(i,i+1);
    if(line.isLineLoop&&last>first+2)addSegment(last-1,first);
    if(!positions.length)continue;
    const meshGeometry=new T.BufferGeometry();
    meshGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    meshGeometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    meshGeometry.setIndex(indices);
    const mat=new T.MeshBasicMaterial({color:line.material.color,transparent:line.material.transparent,
      opacity:line.material.opacity,side:T.DoubleSide});
    const mesh=new T.Mesh(meshGeometry,mat);
    mesh.name=line.name || 'Kirkland garden • lawn cords';
    if(line.matrixAutoUpdate)line.updateMatrix();
    mesh.matrixAutoUpdate=false;mesh.matrix.copy(line.matrix);
    line.parent.add(mesh);line.removeFromParent();
  }
  return segmentCount;
}
