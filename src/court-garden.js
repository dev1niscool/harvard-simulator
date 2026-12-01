// The eight lawn outlines are holes in Cambridge’s surveyed Smith court paving.
// The benches and low rope edges follow the street-level courtyard photographs.
export function smithCourt(world){
  const smith=world.buildings.find(b=>b.id==='437-1');
  if(!smith?.holes?.length)return null;
  const court=smith.holes[0],xs=court.map(p=>p[0]),zs=court.map(p=>p[1]);
  return world.surfaces.find(s=>s.type==='PAVED'&&s.holes?.length===8&&
    s.holes.every(r=>r.every(([x,z])=>x>Math.min(...xs)&&x<Math.max(...xs)&&z>Math.min(...zs)&&z<Math.max(...zs))));
}

export function addSmithGarden(T,scene,paving){
  if(!paving)return;
  const wood=[],posts=[],cord=[];
  const pose=new T.Object3D();
  function piece(batch,x,y,z,sx,sy,sz,yaw=0){
    pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);pose.scale.set(sx,sy,sz);
    pose.updateMatrix();batch.push(pose.matrix.clone());
  }
  // Teak garden seats looking across and along the main court path. Curved,
  // vertically slatted backs are visible in the long-axis Smith Halls photo.
  function bench(x,z,yaw,width){
    function slat(u,y,v,w,h,d){
      const dx=Math.cos(yaw)*u+Math.sin(yaw)*v,dz=-Math.sin(yaw)*u+Math.cos(yaw)*v;
      piece(wood,x+dx,y,z+dz,w,h,d,yaw);
    }
    for(const v of [-.19,-.08,.03,.14,.25])slat(0,.56,v,width,.047,.088);
    const count=Math.round(width/.092);
    for(let i=0;i<=count;i++){
      const u=width*(i/count-.5),height=.38+.17*Math.sin(Math.PI*i/count);
      slat(u,.55+height/2,-.23,.052,height,.043);
    }
    for(const sign of [-1,1]){
      const u=sign*(width/2-.042);
      for(const v of [-.22,.22])slat(u,.34,v,.057,.49,.057);
      slat(u,.664,.13,.042,.23,.045);slat(u,.775,.015,.069,.045,.56);
    }
    slat(0,.41,-.2,width,.105,.11);slat(0,.43,.21,width,.09,.07);
  }
  const ux=.842,uz=.54;
  function onAxis(fwd,left,yaw,w){
    bench(-327.8+ux*fwd+uz*left,-5.3+uz*fwd-ux*left,yaw,w);
  }
  onAxis(7.3,2.0,2.53,1.38);
  onAxis(10.1,4.5,-1.72,1.60);
  onAxis(9.7,6.6,-.60,.97);
  onAxis(6.0,1.15,2.53,1.20);
  for(const ring of paving.holes){
    const perimeter=[0];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];perimeter.push(perimeter[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));
    }
    const length=perimeter.at(-1),n=Math.max(4,Math.round(length/3.8)),points=[];
    for(let i=0,edge=0;i<n;i++){
      const dist=i*length/n;
      while(edge<ring.length-1&&perimeter[edge+1]<dist)edge++;
      const a=ring[edge],b=ring[(edge+1)%ring.length],t=(dist-perimeter[edge])/(perimeter[edge+1]-perimeter[edge]||1);
      const x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
      points.push([x,z]);piece(posts,x,.398,z,.023,.58,.023);
    }
    for(let i=0;i<n;i++){
      const a=points[i],b=points[(i+1)%n],mid=[(a[0]+b[0])/2,.42,(a[1]+b[1])/2];
      cord.push(a[0],.59,a[1],...mid,...mid,b[0],.59,b[1]);
    }
  }
  const cube=new T.BoxGeometry();
  for(const [batch,tint,name] of [[wood,0x8d7555,'Kirkland teak garden seats'],[posts,0xc9c3a7,'Kirkland lawn stakes']]){
    const mesh=new T.InstancedMesh(cube,new T.MeshLambertMaterial({color:tint}),batch.length);
    batch.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.name=name;scene.add(mesh);
  }
  const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(cord,3));
  scene.add(new T.LineSegments(shape,new T.LineBasicMaterial({color:0xe0cdb3,transparent:true,opacity:.58,depthWrite:false})));
}
