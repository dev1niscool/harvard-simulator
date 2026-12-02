// Tenant 125 from the landlord's plan, registered to Cambridge object 17234.
// Each frame's positive depth points from the photographed facade into the shop.
function front(origin,end,width,eave,door){
  const dist=Math.hypot(end[0]-origin[0],end[1]-origin[1]);
  const tangent=[(end[0]-origin[0])/dist,(end[1]-origin[1])/dist];
  const inward=[tangent[1],-tangent[0]];
  function at(t,y,d=0){
    return [origin[0]+t*tangent[0]+d*inward[0],y,origin[1]+t*tangent[1]+d*inward[1]];
  }
  function local(x,z){
    const dx=x-origin[0],dz=z-origin[1];
    return [dx*tangent[0]+dz*tangent[1],dx*inward[0]+dz*inward[1]];
  }
  return {origin,tangent,inward,width:width??dist,eave,door,at,local};
}
// The original survey has both the street wall and a second wall set back
// 3.815 m above the ground. Use the street plane for the public entrance.
const jfkSetback=front([-239.38,-231.35],[-234.96,-238.51],null,18.27,[1.15,3.04]);
const outerJfk=t=>{const [x,,z]=jfkSetback.at(t,0,-3.815);return [x,z];};
export const jefesFronts={
  brattle:front([-240.52,-257.66],[-257.85,-254.02],9.70,15.61,[.52,1.68]),
  jfk:front(outerJfk(0),outerJfk(jfkSetback.width),null,15.61,[1.15,3.04])
};
// Outward-distance sections along the photographed public sidewalks.
export const jefesPaving={
  height:.104,
  brattle:[[-7,-.10,.12],[-3.4,-.10,2.52],[0,-.10,2.86],[9.70,-.10,2.98],[15.4,-.10,2.98],[21.8,-.10,.18]],
  jfk:[[-2.4,1.22,3.81],[-1.3,-.10,3.81],[9.2,-.10,3.81],[10.6,1.72,3.81]]
};
export const jefesPoint=jefesFronts.brattle.at;
export const jefesLocal=jefesFronts.brattle.local;
export function jefesJfkLocal(u,v){
  const [x,,z]=jefesPoint(u,0,v);
  return jefesFronts.jfk.local(x,z);
}
export const jefesOutline=[
  [2.11,16.02],[.66,14.44],[-.19,13.52],[-1.91,15.18],[0,0],[9.70,0],
  [8.69,13.57],[5.74,13.89],[5.21,19.88],[2.68,22.66],[4.76,24.88],
  jefesLocal(...outerJfk(0)),jefesLocal(...outerJfk(jfkSetback.width))
];
const clamp=x=>Math.min(1,Math.max(0,x));
export const jefesBase=jefesPaving.height,jefesRise=1.60,jefesTreadStart=13.4,jefesTreadRun=.65,jefesStairEdge=4.63;
export function neckRise(v){return jefesRise*clamp((v-jefesTreadStart)/(8*jefesTreadRun));}
export function jefesCeiling(v){return 4.36+neckRise(v);}
// The simulator's JFK street is flat. The photographed front tables sit level
// with it; put the adaptation behind the seating, with a deeper apron by glass.
export function jefesApronDepth(t){return 2.20+3.70*clamp((t-4)/2.60);}
export function jefesFloor(u,v,tread){
  const [t,d]=jefesJfkLocal(u,v);
  // Map sidewalks share one datum. Give the JFK door an indoor ramp up to
  // the higher dining floor while retaining the architect's 5'3" level change.
  const entryRise=jefesRise*clamp((d-jefesApronDepth(t))/3.55);
  const rise=tread??(u>=jefesStairEdge?Math.floor(neckRise(v)*5+.000001)/5:neckRise(v));
  return jefesBase+Math.min(rise,entryRise);
}
export function jefesSurfaceHeight(x,z){
  if(x< -252||x> -230||z< -258||z> -228)return null;
  const [u,v]=jefesLocal(x,z);
  let inside=false;
  for(let i=0,j=jefesOutline.length-1;i<jefesOutline.length;j=i++){
    const [a,b]=jefesOutline[i],[c,d]=jefesOutline[j];
    if((b>v)!==(d>v)&&u<(c-a)*(v-b)/(d-b)+a)inside=!inside;
  }
  // Keep the two doorway thresholds continuous across the footprint test at
  // an exactly collinear survey edge. Everything else retains its exterior wall.
  if(!inside)for(const side of Object.values(jefesFronts)){
    const [t,d]=side.local(x,z);
    if(t>=side.door[0]&&t<=side.door[1]&&Math.abs(d)<.13)return jefesBase;
  }
  return inside?jefesFloor(u,v):null;
}

// The footprint used by the minimap extends 1.2 m past the measured JFK
// masonry into its brick sidewalk. That strip also admits sidewalk drops.
export function jefesMappedOpen(x,z){
  if(jefesSurfaceHeight(x,z)!==null)return true;
  const {jfk}=jefesFronts,[t,d]=jfk.local(x,z);
  return t>=0&&t<=jfk.width&&d>=-1.32&&d<=0;
}
