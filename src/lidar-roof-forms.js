import {lidarRoofForms} from './lidar-roof-data.js';
import {roofPhotograph} from './architectural-roofs.js';

// Four surveyed corners define the fitted upper plane. Each side stops at the
// local roof intersection measured from the complete, already decorated scene.
export function addLidarRoofForms(T,scene,world) {
  const root=new T.Group();
  root.name='USGS measured roof surfaces';
  root.userData.webAnchor=true;
  const materials=new Map(),geometry=new Map();
  const neutralSides=new T.MeshLambertMaterial({color:0x8b8982,side:T.DoubleSide});
  const fallbackTops=new T.MeshLambertMaterial({color:0xa7a59b,side:T.DoubleSide});
  const existing=scene.getObjectByName('Campus architecture');
  for(const mesh of existing?.children||[]){
    const key=mesh.name.split('/').at(-1);
    if(key.startsWith('roof-photo-'))materials.set(key,mesh.material);
  }
  function face(material,a,b,c,uv){
    if(!geometry.has(material))geometry.set(material,{position:[],uv:[]});
    const batch=geometry.get(material);
    batch.position.push(...a,...b,...c);
    if(uv)batch.uv.push(...uv[0],...uv[1],...uv[2]);
  }
  for(const model of world.buildings){
    for(const record of lidarRoofForms[model.id]||[]){
      const top=record.ring.map(([x,z,,y])=>[x,y,z]);
      const bottom=record.ring.map(([x,z,y])=>[x,y,z]);
      for(const indices of [[0,1,2],[0,2,3]]){
        const [a,b,c]=indices.map(i=>top[i]);
        const image=roofPhotograph(model,a,b,c);
        const photoMaterial=materials.get(image?.material);
        face(photoMaterial||fallbackTops,a,b,c,photoMaterial?image.uv:null);
      }
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face(neutralSides,bottom[i],bottom[j],top[j]);
        face(neutralSides,bottom[i],top[j],top[i]);
      }
    }
  }
  for(const [material,batch] of geometry){
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(batch.position,3));
    if(batch.uv.length){
      shape.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
      const white=new Float32Array(batch.position.length).fill(1);
      shape.setAttribute('color',new T.BufferAttribute(white,3));
    }
    shape.computeVertexNormals();
    shape.computeBoundingSphere();
    const mesh=new T.Mesh(shape,material);
    mesh.name=material===neutralSides?'Measured roof returns':'Measured roof caps';
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }
  if(root.children.length)scene.add(root);
  return root;
}
