import {addMemorialChurch} from './memorial-church.js';
import {addYardFacadeDepth} from './yard-facade-depth.js';
import {configureGlazing} from './window-glazing.js';
import {addPorticoBell} from './portico-bell.js';
import {addYardCloseup,addHoldenSculpture} from './yard-closeup.js';
// Principal elevations of Widener Library and Memorial Church, in the simulator's
// unchanged Cambridge meter grid. Photo sources and adaptations are recorded
// in assets/references/yard-monuments/sources.json.
const southEast = [-.22845,.97355];

function frame(center,normal) {
  const length=Math.hypot(...normal),nx=normal[0]/length,nz=normal[1]/length;
  return {nx,nz,yaw:Math.atan2(nx,nz),p:(u,y,v)=>[center[0]+nz*u+nx*v,y,center[1]-nx*u+nz*v]};
}

function builder(T,scene) {
  const root=new T.Group(),batches=new Map(),maps=new Map(),loader=new T.TextureLoader();
  const box=new T.BoxGeometry(),flat=new T.PlaneGeometry(),round=new T.CylinderGeometry(1,1,1,14);
  const spike=new T.ConeGeometry(1,1,4),ornament=new T.SphereGeometry(1,8,6);
  const obj=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0);
  function batch(geometry,texture,wrap=false) {
    const key=geometry.uuid+(texture||'');
    if(!batches.has(key)) {
      let map=null;
      if(texture) {
        if(!maps.has(texture)) {
          const path=texture.includes('/') ? '../assets/'+texture+'.webp' : '../assets/monuments/'+texture+'.webp';
          const loaded=loader.load(new URL(path,import.meta.url).href);
          loaded.colorSpace=T.SRGBColorSpace;loaded.anisotropy=4;
          if(wrap){loaded.wrapS=loaded.wrapT=T.RepeatWrapping;loaded.repeat.set(3,1);}
          maps.set(texture,loaded);
        }
        map=maps.get(texture);
      }
      const material=new T.MeshLambertMaterial({map,side:T.DoubleSide});
      if(texture)configureGlazing(T,scene,texture,material);
      batches.set(key,{geometry,material,matrices:[],colors:[]});
    }
    return batches.get(key);
  }
  function emit(geometry,texture,tint,wrap) {
    obj.updateMatrix();const b=batch(geometry,texture,wrap);b.matrices.push(obj.matrix.clone());b.colors.push(color.setHex(tint).clone());
  }
  function item(f,u,y,v,w,h,d,tint,geo=box,texture,wrap) {
    obj.position.fromArray(f.p(u,y,v));obj.rotation.set(0,f.yaw,0);
    obj.scale.set(w,h,d);emit(geo,texture,tint,wrap);
  }
  function line(f,u1,y1,v1,u2,y2,v2,w,d,tint) {
    const a=new T.Vector3(...f.p(u1,y1,v1)), b=new T.Vector3(...f.p(u2,y2,v2));
    obj.position.addVectors(a,b).multiplyScalar(.5);
    const direction=b.sub(a),length=direction.length();if(length<.001)return;
    obj.quaternion.setFromUnitVectors(up,direction.divideScalar(length));obj.scale.set(w,length,d);emit(box,null,tint);
  }
  function picture(f,u,y,v,w,h,texture,tint=0xffffff) {item(f,u,y,v,w,h,1,tint,flat,texture);}
  function finish() {
    for(const {geometry,material,matrices,colors} of batches.values()) {
      const m=new T.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((mat,i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,colors[i]);});
      m.computeBoundingSphere();m.castShadow=true;m.receiveShadow=true;root.add(m);
    }
    return root;
  }
  return {item,line,picture,round,spike,ornament,flat,box,root,finish};
}

export function addYardMonuments(THREE,scene,world) {
  const B=builder(THREE,scene);B.T=THREE;
  const ids=new Set((world.buildings||[]).map(building=>building.id));
  const churchPorch=ids.has('318-13')&&frame([73,-412.25],southEast);
  if(churchPorch)addMemorialChurch(B,frame,churchPorch);
  addYardCloseup(B,frame,ids);
  addYardFacadeDepth(B,frame,world);
  const group=B.finish();
  if(churchPorch)addPorticoBell(THREE,group,churchPorch);
  addHoldenSculpture(THREE,group,ids);group.name='Yard landmark architectural details';scene.add(group);return group;
}
