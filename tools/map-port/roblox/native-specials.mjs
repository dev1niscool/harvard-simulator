// Retain the playable interiors and authored passages when Roblox's
// optional editable-mesh API is unavailable. Sample real site geometry.
import * as T from '../../../vendor/three.module.min.js';
import {writeFileSync} from 'node:fs';
import {appendAnnenbergRoom} from '../annenberg.js';
import {addElJefesExterior} from '../../../src/el-jefes-exterior.js';
import {addJefesInterior} from '../../../src/el-jefes-interior.js';
import {addJefesRoom} from '../../../src/jefes-room-shell.js';
T.TextureLoader.prototype.load=function(url){const tex=new T.Texture();tex.name=String(url);return tex;};
const scene=new T.Scene(), restaurant=new T.Group();
restaurant.name='El Jefe’s';scene.add(restaurant);
addElJefesExterior(T,restaurant);
addJefesInterior(T,restaurant);
// The only canvas here is an under-chair contact-shadow texture.
globalThis.document={createElement(){return {width:0,height:0,getContext(){return {
  createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}};
const destinations=appendAnnenbergRoom(T,scene).cameras;
delete globalThis.document;
scene.updateMatrixWorld(true);
const solids=[],faces=[];
function tri(label,col,a,b,c,collide=true,alpha=0){faces.push([label,col,collide,alpha,a,b,c]);}
addJefesRoom(T,{
  tri(_mat,col,a,b,c){ tri('El Jefe’s · walls and levels',col,a,b,c); },
  quad(_mat,col,a,b,c,d){ tri('El Jefe’s · walls and levels',col,a,b,d);tri('El Jefe’s · walls and levels',col,b,c,d); }
});
const tmp=new T.Matrix4(), v=new T.Vector3(), shapeBuilder=new T.Matrix4();
function readVertex(attr,index){return v.fromBufferAttribute(attr,index).toArray();}
scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const g=mesh.geometry,m=mesh.material,physical=!mesh.userData.noPlayerCollision;
  const inRestaurant=mesh.parent!==scene&&(()=>{for(let p=mesh.parent;p;p=p.parent)if(p===restaurant)return true;return false})();
  const name=inRestaurant?'El Jefe’s':'Annenberg Hall';
  // Hinged doors are simultaneously open in the native fallback. Preserve
  // tracked frames/glass on both streets. Hinges themselves stay passable.
  let inDoor=false;for(let p=mesh.parent;p;p=p.parent)if(/door leaf/i.test(p.name)){p.rotation.y=/leaf 2/i.test(p.name)?-1.53:1.53;p.updateWorldMatrix(true,true);inDoor=true;break;}
  const materialColor=m.color?.getHex()??0x9b815f;
  const texture=m.map?.name||'';
  const hex=texture.includes('glass')?0x66939b:texture.includes('panelling')?0x946642:texture.includes('ceiling-field')?0xb89977:texture.includes('beam-grain')?0x9d7148:materialColor;
  for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
    if(mesh.isInstancedMesh){mesh.getMatrixAt(j,tmp);shapeBuilder.multiplyMatrices(mesh.matrixWorld,tmp);}
    else shapeBuilder.copy(mesh.matrixWorld);
    const kind=g.type=== 'BoxGeometry'?0:g.type=== 'SphereGeometry'?1:g.type==='CylinderGeometry'?2:null;
    if(kind!==null){
      g.computeBoundingBox();
      const center=g.boundingBox.getCenter(new T.Vector3()).applyMatrix4(shapeBuilder), size=g.boundingBox.getSize(new T.Vector3());
      const pos=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();shapeBuilder.decompose(pos,q,scale);size.multiply(scale);
      const rot=new T.Matrix4().makeRotationFromQuaternion(q);const e=rot.elements;
      const axes=[e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]];
      if(Math.max(...size.toArray())<.14)continue;
      solids.push([kind,name,hex,center.toArray(),size.toArray(),axes,physical&&Math.min(...size.toArray())>.018]);continue;
    }
    // Large wall and furniture skins retain the original triangles. Hairline
    // trim, torus rings, and bevel samples live in the detailed mesh layer.
    const p=g.attributes.position,colors=g.attributes.color,idx=g.index;
    for(let i=0;i<(idx?.count??p.count);i+=3){
      const at=k=>idx?idx.getX(k):k, verts=[0,1,2].map(k=>new T.Vector3(...readVertex(p,at(i+k))).applyMatrix4(shapeBuilder));
      const cross=new T.Vector3().subVectors(verts[1],verts[0]).cross(new T.Vector3().subVectors(verts[2],verts[0]));
      if(cross.length()<(inRestaurant?.14:.48))continue;
      const glazing=/window|glass/.test(mesh.name+' '+texture);
      const col=colors?new T.Color(...readVertex(colors,at(i))).multiply(m.color??new T.Color()).getHex():hex;
      const color=glazing?0x6d9091:(col===0xffffff&&texture?0x90877c:col);
      tri(name,color,...verts.map(v=>v.toArray()),physical&&!inDoor,glazing?122:0);
    }
  }
});
writeFileSync(process.argv[2],JSON.stringify({solids,faces,destinations}));
