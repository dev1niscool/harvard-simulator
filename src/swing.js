import {createCampusCollision} from './collision.js';

export function createSwing(T,scene,world,vertices,announce,collision=createCampusCollision(T,scene,world)){
  const delta=new T.Vector3(),velocity=new T.Vector3(),origin=new T.Vector3(),aim=new T.Vector3(),dir=new T.Vector3();
  const tether=new T.Vector3(),offset=new T.Vector3();
  const segments=12, geometry=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array((segments+1)*3),3);
  geometry.setAttribute('position',points);
  const line=new T.Line(geometry,new T.LineBasicMaterial({color:0xfff8e8,transparent:true,opacity:.96}));
  line.frustumCulled=false;line.visible=false;scene.add(line);
  const knot=new T.Mesh(new T.SphereGeometry(.19,8,6),new T.MeshBasicMaterial({color:0xffedc0}));knot.visible=false;scene.add(knot);
  let length=0,attached=false,firedAt=0,onSurface=false;
  const range=148;
  function release(){
    if(attached)announce('Web released · Aim and hold to attach again');
    attached=false;line.visible=knot.visible=false;document.querySelector('#walk').classList.remove('tethered');
  }
  function fire(camera){
    if(attached)return false;
    camera.updateMatrixWorld();
    camera.getWorldDirection(aim);
    const yaw=Math.atan2(-aim.x,-aim.z),pitch=Math.asin(aim.y);
    // If the reticle meets a wall at street height, search up that same
    // elevation for a usable attachment. A clear sky ray never anchors in air.
    for(const [dy,dx] of [[0,0],[.19,0],[.35,0],[.5,0],[.29,.14],[.29,-.14],[.42,.29],[.42,-.29],[.25,.48],[.25,-.48]]){
      const p=Math.min(1.45,pitch+dy),y=yaw+dx;
      dir.set(-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p));
      const hit=collision.raycast(camera.position,dir,range);
      if(!hit?.webAnchor||hit.point.y<4.2||hit.distance<4)continue;
      if(hit.point.y<camera.position.y+2&&pitch<.07&&dy===0)continue;
      tether.copy(hit.point);length=Math.max(3,hit.distance*.86);attached=true;
      firedAt=performance.now();knot.position.copy(tether);line.visible=true;knot.visible=false;
      const launch=dir.copy(tether).sub(camera.position).normalize();
      velocity.addScaledVector(launch,7);velocity.y=Math.max(velocity.y,9.3);
      document.querySelector('#walk').classList.add('tethered');announce('Web attached · Release to coast');return true;
    }
    announce('Aim at a nearby building and try again');return false;
  }
  function update(pos,yaw,forward,side,dt,speed=1){
    const elapsed=Math.min(dt,.65)*speed,n=Math.max(1,Math.ceil(elapsed*75)),h=elapsed/n;
    for(let i=0;i<n;i++){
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
      delta.copy(velocity).multiplyScalar(h);
      onSurface=collision.move(pos,delta,velocity).grounded;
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
  return {fire,release,update,draw,reset(){release();velocity.set(0,0,0);onSurface=false}};
}

export function createFlight(T,collision){
  const velocity=new T.Vector3(),goal=new T.Vector3(),step=new T.Vector3();
  return {
    reset(){velocity.set(0,0,0)},
    update(pos,yaw,forward,side,vertical,boost,dt,speed=1){
      goal.set(-Math.sin(yaw)*forward+Math.cos(yaw)*side,vertical,-Math.cos(yaw)*forward-Math.sin(yaw)*side);
      if(goal.lengthSq()>1)goal.normalize();
      goal.multiplyScalar((boost?34:16)*speed);
      const steps=Math.max(1,Math.ceil(Math.min(dt,.65)*40)),h=Math.min(dt,.65)/steps;
      for(let i=0;i<steps;i++){
        velocity.lerp(goal,1-Math.exp(-6*h));
        if(velocity.lengthSq()<.0001&&goal.lengthSq()===0){velocity.set(0,0,0);break}
        collision.move(pos,step.copy(velocity).multiplyScalar(h),velocity);
      }
    }
  };
}
