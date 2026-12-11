import {jefesSupportHeight} from './jefes-room-shell.js';
import {memorialWestPorchHeight} from './memorial-west-porch.js';
import {passageFloorHeight} from './passages.js';
import {carpenterRampHeight} from './carpenter-ramp.js';
import {puseyGround,puseyOpen} from './pusey.js';
import {EYE_HEIGHT,PLAYER_RADIUS} from './collision.js';

function walkGround(x,z){return carpenterRampHeight(x,z)??puseyGround(x,z);}
export function standingHeight(x,z){
  const room=jefesSupportHeight(x,z,PLAYER_RADIUS);
  if(room!==null)return room+EYE_HEIGHT+.003;
  const surface=carpenterRampHeight(x,z)!==null?carpenterRampHeight:
    memorialWestPorchHeight(x,z)!==null?memorialWestPorchHeight:passageFloorHeight;
  const center=surface(x,z);
  if(center===null)return puseyGround(x,z)+EYE_HEIGHT;
  let height=center;
  // The toes of the player volume meet the uphill edge of a sloping deck.
  for(const dx of [-PLAYER_RADIUS,PLAYER_RADIUS])for(const dz of [-PLAYER_RADIUS,PLAYER_RADIUS])height=Math.max(height,surface(x+dx,z+dz)??center);
  return height+EYE_HEIGHT+.003;
}
function sameWalkingSurface(x,z,xx,zz){
  const before=carpenterRampHeight(x,z),after=carpenterRampHeight(xx,zz);
  return before===null&&after===null||Math.abs((after??0)-(before??0))<.55;
}

const maxStep=.50,landingMargin=.015;
export function createGroundMotion(T,collision,land,boundary=null){
  const moveDelta=new T.Vector3(),start=new T.Vector3(),stepped=new T.Vector3();
  let fallSpeed=0,supported=true;
  function update(pos,dx,dz,dt){
    if(!dx&&!dz&&supported)return;
    const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(dx,dz)/.24,dt*30))),h=dt/steps;
    for(let i=0;i<steps;i++){
      let sx=dx/steps,sz=dz/steps;
      if(boundary)[sx,sz]=boundary.constrain(pos.x,pos.z,sx,sz);
      const base=walkGround(pos.x,pos.z);
      const nearGround=pos.y<=base+EYE_HEIGHT+.46;
      const allowed=(x,z)=>(!boundary||boundary.contains(x,z))&&(!nearGround||(land.open(x,z)&&puseyOpen(x,z)&&sameWalkingSurface(pos.x,pos.z,x,z)));
      let mx=sx,mz=sz;
      if(!allowed(pos.x+mx,pos.z+mz)){
        if(allowed(pos.x+mx,pos.z))mz=0;else if(allowed(pos.x,pos.z+mz))mx=0;else mx=mz=0;
      }
      start.copy(pos);
      const rise=nearGround?Math.max(0,walkGround(pos.x+mx,pos.z+mz)-base):0;
      const blocked=collision.moveOnFoot(pos,moveDelta.set(mx,rise,mz),supported).wall;
      if(boundary&&!boundary.contains(pos.x,pos.z))pos.copy(start);
      if(blocked&&supported&&(mx||mz)){
        // A lintel may allow just enough lift for the actual riser. Sweep
        // the whole body at that available height, then find the tread.
        stepped.copy(start);collision.sweepFootHeight(stepped,maxStep);
        const lift=stepped.y-start.y;
        if(lift>landingMargin){
          collision.moveOnFoot(stepped,moveDelta.set(mx,0,mz));
          const landed=collision.sweepFootHeight(stepped,-lift-landingMargin).grounded;
          if(landed&&(!boundary||boundary.contains(stepped.x,stepped.z))&&(stepped.x-pos.x)*mx+(stepped.z-pos.z)*mz>1e-6){
            pos.copy(stepped);continue;
          }
        }
      }
      if(supported){
        // Follow the next tread downhill. Only commit a snap if it finds
        // support; walking off a higher ledge begins an ordinary fall.
        stepped.copy(pos);
        if(collision.sweepFootHeight(stepped,-maxStep-landingMargin).grounded&&(!boundary||boundary.contains(stepped.x,stepped.z))){
          pos.copy(stepped);continue;
        }
      }
      fallSpeed=Math.max(-46,fallSpeed-19*h);
      supported=collision.moveOnFoot(pos,moveDelta.set(0,fallSpeed*h,0)).grounded;
      if(boundary&&!boundary.contains(pos.x,pos.z))pos.copy(start);
      if(supported)fallSpeed=0;
    }
  }
  return {update,reset(onGround=false){fallSpeed=0;supported=onGround}};
}
