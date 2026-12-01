import {addYardArrival} from './yard-arrival.js';
// OSM separates the grass panels at Tercentenary Theatre. The College's spherical
// photograph shows these panels edged in dark stakes with a pale, slightly slack cord.
export function addYardRopes(T,group,lawns,world,texture){
  addYardArrival(T,group,world,lawns,texture);
  const posts=[],rope=[],transform=new T.Matrix4();
  for(const lawn of lawns){
    const ring=lawn.ring;if(lawn.way<1228009002||lawn.way>1228009027)continue;
    const center=ring.reduce(([x,z],v)=>[x+v[0]/ring.length,z+v[1]/ring.length],[0,0]);
    const corners=[];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let j=0,n=Math.max(1,Math.ceil(distance/3.95));j<n;j++){
        const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
        if(corners.length&&Math.hypot(x-corners.at(-1)[0],z-corners.at(-1)[1])<1.4)continue;
        const dx=center[0]-x,dz=center[1]-z,length=Math.hypot(dx,dz)||1;corners.push([x+.15*dx/length,z+.15*dz/length]);
      }
    }
    if(corners.length<3)continue;
    for(let i=0;i<corners.length;i++){
      const [x,z]=corners[i],[xx,zz]=corners[(i+1)%corners.length];posts.push([x,z]);
      const midpoint=[(x+xx)/2,.67,(z+zz)/2];rope.push(x,.74,z,...midpoint,...midpoint,xx,.74,zz);
    }
  }
  const poles=new T.InstancedMesh(new T.CylinderGeometry(.019,.024,.78,6),new T.MeshLambertMaterial({color:0x303e38}),posts.length);
  posts.forEach(([x,z],i)=>poles.setMatrixAt(i,transform.makeTranslation(x,.42,z)));poles.name='Tercentenary Theatre lawn stakes';poles.receiveShadow=true;group.add(poles);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(rope,3));
  const cords=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc5c2ab,transparent:true,opacity:.72,depthWrite:false}));cords.name='Tercentenary Theatre lawn cords';group.add(cords);
}
