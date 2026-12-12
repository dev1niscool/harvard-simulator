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

// The surrounding roofs share a single georeferenced image, including small
// outbuildings for which the city supplies just an eave and a footprint.
export function contextRoof(B,bounds,a,b,c) {
  const [west,north,east,south]=bounds;
  const uv=p=>[(p[0]-west)/(east-west),(south-p[2])/(south-north)];
  B.tri('aerial',0xffffff,a,b,c,uv(a),uv(b),uv(c));
}

// Register the fine slate courses to the plane of each pitched roof. Height
// divided by sin(pitch) gives metres up the rake, even on steep dormers.
// Only their luminance modulates the original north-up photographic colour.
export function dressRoofs(material,slate) {
  const previous=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-roof-courses';
  material.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer);
    shader.uniforms.roofSlate={value:slate};
    shader.vertexShader='varying vec3 roofCourse;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float pitch=length(normal.xz);
      vec2 across=vec2(normal.z,-normal.x)*sign(normal.y);
      roofCourse=vec3(vec2(dot(position.xz,across),position.y)/max(.15,pitch)/5.6,
                      smoothstep(.22,.43,pitch));`);
    shader.fragmentShader='varying vec3 roofCourse; uniform sampler2D roofSlate;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float course=texture2D(roofSlate,roofCourse.xy).g;
      diffuseColor.rgb*=1.+roofCourse.z*clamp((course-.078)*5.2,-.29,.14);`);
  };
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
