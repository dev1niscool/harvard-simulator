import {kioskRoofHeight} from './square-landmarks.js';
import {carpenterRampBuilding,carpenterRampHeight} from './carpenter-ramp.js';
// A tether attaches to rendered architecture. Gravity, rope tension and release
// velocity act in the same metre-based coordinate system as the campus survey.
import {inside} from './navigation.js';

function roofSampler(world,vertices){
  const grid=new Map(),size=32;
  for(const b of world.buildings){
    if(carpenterRampBuilding(b.id))continue;
    const xs=b.ring.map(p=>p[0]),zs=b.ring.map(p=>p[1]);
    for(let i=Math.floor(Math.min(...xs)/size);i<=Math.floor(Math.max(...xs)/size);i++){
      for(let j=Math.floor(Math.min(...zs)/size);j<=Math.floor(Math.max(...zs)/size);j++){
        const key=i+','+j;
        if(!grid.has(key))grid.set(key,[]);
        grid.get(key).push(b);
      }
    }
  }
  return (x,z)=>{
    let top=carpenterRampHeight(x,z)??0;
    for(const b of grid.get(Math.floor(x/size)+','+Math.floor(z/size))||[]){
      if(!inside(x,z,b.ring)||b.holes?.some(h=>inside(x,z,h)))continue;
      if(b.id==='357-1'){top=Math.max(top,kioskRoofHeight(x,z));continue}
      if(!vertices||!b.meshes?.length){top=Math.max(top,b.eave||b.height);continue}
      let measured=0;
      for(const idx of b.meshes){
        const m=world.meshes[idx];
        for(let i=m.start*3,end=(m.start+m.count)*3;i<end;i+=9){
          const ax=vertices[i],az=vertices[i+2],bx=vertices[i+3],bz=vertices[i+5],cx=vertices[i+6],cz=vertices[i+8];
          if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)||z<Math.min(az,bz,cz)||z>Math.max(az,bz,cz))continue;
          const area=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
          if(Math.abs(area)<.0001)continue;
          const a=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/area,beta=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/area;
          if(a>=0&&beta>=0&&a+beta<=1)measured=Math.max(measured,a*vertices[i+1]+beta*vertices[i+4]+(1-a-beta)*vertices[i+7]);
        }
      }
      top=Math.max(top,measured||b.eave||b.height);
    }
    return top;
  };
}
export function createSwing(T,scene,world,vertices,announce){
  const roof=roofSampler(world,vertices),velocity=new T.Vector3(),origin=new T.Vector3(),aim=new T.Vector3(),dir=new T.Vector3();
  const tether=new T.Vector3(),offset=new T.Vector3(),ray=new T.Raycaster();
  const segments=12, geometry=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array((segments+1)*3),3);
  geometry.setAttribute('position',points);
  const line=new T.Line(geometry,new T.LineBasicMaterial({color:0xfff8e8,transparent:true,opacity:.96}));
  line.frustumCulled=false;line.visible=false;scene.add(line);
  const knot=new T.Mesh(new T.SphereGeometry(.19,8,6),new T.MeshBasicMaterial({color:0xffedc0}));knot.visible=false;scene.add(knot);
  const structures=['Campus architecture','Harvard Square landmark architecture'].map(name=>scene.getObjectByName(name)).filter(Boolean);
  let length=0,attached=false,firedAt=0;
  const eye=1.76,range=148;
  function release(){
    if(attached)announce('Web released · Aim and hold to attach again');
    attached=false;line.visible=knot.visible=false;document.querySelector('#walk').classList.remove('tethered');
  }
  function fire(camera){
    if(attached||!structures.length)return false;
    camera.updateMatrixWorld();structures.forEach(group=>group.updateMatrixWorld(true));
    camera.getWorldDirection(aim);
    const yaw=Math.atan2(-aim.x,-aim.z),pitch=Math.asin(aim.y);
    ray.near=.6;ray.far=range;
    // If the reticle meets a wall at street height, search up that same
    // elevation for a usable attachment. A clear sky ray never anchors in air.
    for(const [dy,dx] of [[0,0],[.19,0],[.35,0],[.5,0],[.29,.14],[.29,-.14],[.42,.29],[.42,-.29],[.25,.48],[.25,-.48]]){
      const p=Math.min(1.45,pitch+dy),y=yaw+dx;
      dir.set(-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p));
      ray.set(camera.position,dir);
      const hit=ray.intersectObjects(structures,true)[0];
      if(!hit||hit.point.y<4.2||hit.distance<4)continue;
      if(hit.point.y<camera.position.y+2&&pitch<.07&&dy===0)continue;
      tether.copy(hit.point);length=Math.max(3,hit.distance*.86);attached=true;
      firedAt=performance.now();knot.position.copy(tether);line.visible=true;knot.visible=false;
      const launch=dir.copy(tether).sub(camera.position).normalize();
      velocity.addScaledVector(launch,7);velocity.y=Math.max(velocity.y,9.3);
      document.querySelector('#walk').classList.add('tethered');announce('Web attached · Release to coast');return true;
    }
    announce('Aim at a nearby building and try again');return false;
  }
  function update(pos,yaw,forward,side,dt){
    const n=Math.max(1,Math.ceil(Math.min(dt,.5)*90)),h=Math.min(dt,.5)/n;
    const [west,north,east,south]=world.meta.bounds;
    for(let i=0;i<n;i++){
      const onSurface=pos.y<=roof(pos.x,pos.z)+eye+.08;
      const steer=onSurface&&!attached?22:attached?16:8.5;
      velocity.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*steer*h;
      velocity.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*steer*h;
      if(attached){
        const distance=dir.copy(tether).sub(pos).length();dir.divideScalar(distance||1);
        length=Math.max(4,length-7*h);
        const stretch=Math.max(0,distance-length);
        velocity.addScaledVector(dir,Math.min(160,6+stretch*22+Math.max(0,-velocity.dot(dir))*7)*h);
      }
      velocity.y-=16*h;
      const damping=Math.exp(-(onSurface&&!attached?5.4:.11)*h);
      velocity.x*=damping;velocity.z*=damping;velocity.clampLength(0,47);
      const nextX=T.MathUtils.clamp(pos.x+velocity.x*h,west+1,east-1),nextZ=T.MathUtils.clamp(pos.z+velocity.z*h,north+1,south-1);
      const level=pos.y-eye+.38;
      if(roof(nextX,pos.z)<=level)pos.x=nextX;else velocity.x=0;
      if(roof(pos.x,nextZ)<=level)pos.z=nextZ;else velocity.z=0;
      pos.y+=velocity.y*h;
      const floor=roof(pos.x,pos.z)+eye;
      if(pos.y<floor){pos.y=floor;velocity.y=Math.max(0,velocity.y)}
    }
  }
  function draw(camera){
    if(!attached)return;
    origin.copy(camera.position);
    offset.set(.38,-.26,-.62).applyQuaternion(camera.quaternion);
    origin.add(offset);
    const elapsed=(performance.now()-firedAt)/1000;
    const reach=Math.min(1,elapsed*310/Math.max(1,origin.distanceTo(tether)));
    knot.visible=reach===1;
    const slack=Math.min(1.2,Math.max(0,length-origin.distanceTo(tether))*.12);
    for(let i=0;i<=segments;i++){
      const t=reach*i/segments;
      points.setXYZ(i,origin.x+(tether.x-origin.x)*t,origin.y+(tether.y-origin.y)*t-slack*Math.sin(Math.PI*t),origin.z+(tether.z-origin.z)*t);
    }
    points.needsUpdate=true;
  }
  return {fire,release,update,draw,reset(){release();velocity.set(0,0,0)}};
}
