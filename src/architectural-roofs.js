import {measuredSeamY} from './lidar-ridges.js';
import {roofRegistration} from './roof-registration.js';

// Both UVs on a triangle come from its Cambridge coordinates; neighbouring faces
// share the photographic ridge, gutter, and rooflight in the north-up orthophoto.
export function roofPhotograph(model,a,b,c) {
  const patch=roofRegistration[model.id];
  if(!patch || Math.min(a[1],b[1],c[1])<2.35)return null;
  const [page,x,z,left,top]=patch;
  const uv=p=>[(left+(p[0]-x)/.18)/4096,1-(top+(p[2]-z)/.18)/4096];
  return {material:'roof-photo-'+page,uv:[uv(a),uv(b),uv(c)]};
}

// Only joints that read as distinct seams in the orthophotograph receive caps.
// The extremely shallow edge dressing follows the measured 3D ridge vector.
export async function addRoofCaps(T,scene) {
  const response=await fetch(new URL('../assets/roofs/ridges.json',import.meta.url));
  if(!response.ok)throw Error('The surveyed roof ridges could not load');
  const sections=await response.json(),vertices=[],colors=[];
  for(const [ax,ay,az,bx,by,bz,tint] of sections){
    const a=new T.Vector3(ax,measuredSeamY(ax,ay,az),az),b=new T.Vector3(bx,measuredSeamY(bx,by,bz),bz);
    const along=b.clone().sub(a).normalize();
    const side=new T.Vector3(along.z,0,-along.x).normalize();
    const up=new T.Vector3().crossVectors(along,side).normalize();
    const color=new T.Color(tint);
    const line=(across,height)=>[a,b].map(p=>p.clone().addScaledVector(side,across).addScaledVector(up,height));
    const profile=[line(-.09,-.048),line(-.048,.012),line(0,.048),line(.048,.012),line(.09,-.048)];
    for(let i=1;i<profile.length;i++){
      const [l,r]=profile[i-1],[ll,rr]=profile[i];
      for(const p of [l,r,ll,r,rr,ll]){vertices.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b)}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const caps=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.09,side:T.DoubleSide}));
  caps.name='Photographed hip and ridge seams';caps.receiveShadow=true;
  caps.userData.noPlayerCollision=true;
  scene.add(caps);
}
