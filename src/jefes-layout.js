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
  // JFK follows the measured 3.81 m curb line. Hold the full restaurant
  // width horizontal, then ease back to the general street datum along
  // either adjoining store. The side wing steps back near t=9.68.
  jfk:[-9,-8,-7,-6,-5,-4,-3,-2,-1,-.4,8.81,9.55,10.6,11.6,12.6,13.6,14.6,15.6,16.6,17.6]
    .map(t=>[t,t<9.55?-.10:-1.72,3.81])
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
export const jefesBase=jefesPaving.height,jefesRise=1.60;
export const jefesTreadStart=14.40,jefesTreadRun=.32,jefesSteps=10,jefesStairEdge=2.64;
export const jefesStepHeight=jefesRise/jefesSteps;
export const jefesTreadEnd=jefesTreadStart+(jefesSteps-1)*jefesTreadRun;
// The ceiling transitions over a longer span than the stair itself.
export function jefesCeiling(v){return 4.36+jefesRise*clamp((v-13.4)/5.2);}
export function jefesFloor(u,v){
  // The higher JFK dining room now continues out through the two doors.
  // Ten 160 mm risers span the 5 ft 3 in split on PCA's Level 1 drawing.
  if(v<jefesTreadStart-1e-7)return jefesBase;
  if(v>=jefesTreadEnd-1e-7)return jefesBase+jefesRise;
  if(u<jefesStairEdge)return jefesBase; // landing beside the stair
  return jefesBase+jefesStepHeight*(1+Math.floor((v-jefesTreadStart+1e-7)/jefesTreadRun));
}
function ease(q){
  const f=clamp(q);
  return f*f*(3-2*f);
}
// The rest of the simulator is flat. Ease the JFK approach over part of
// the adjacent lane, rather than deforming the dining room and furniture.
// Rendering and point placement use exactly the same planes, including
// the diagonal of each nonplanar paving quad.
export function jefesGrade(t){
  return jefesRise*ease(Math.min((t+9)/8.6,(17.6-t)/8.79));
}
export function jefesPavingFaces(id,emit){
  const f=jefesFronts[id],stations=jefesPaving[id],jfk=id==='jfk';
  const depths=[3.81,4.35,5.25,6.25,7.25,8.25,9.25,10.25,11.25,12.25,13.25,14.25,15.15,15.9];
  function face(kind,corners){
    const points=corners.map(([t,d])=>{
      const rise=jfk?jefesGrade(t):0;
      const y=kind==='road'?.036+rise*ease((15.9-d)/12.09):jefesBase+rise;
      return f.at(t,y,-d);
    });
    emit(kind,points,corners);
  }
  for(let i=1;i<stations.length;i++){
    const [a,n0,f0]=stations[i-1],[b,n1,f1]=stations[i];
    face('brick',[[a,n0],[b,n1],[b,f1],[a,f0]]);
    if(jfk)for(let k=1;k<depths.length;k++){
      const l=depths[k-1],r=depths[k];
      face('road',[[a,l],[b,l],[b,r],[a,r]]);
    }
  }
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
  if(!inside)for(const [id,side] of Object.entries(jefesFronts)){
    const [t,d]=side.local(x,z);
    if(t>=side.door[0]&&t<=side.door[1]&&Math.abs(d)<.13)return jefesBase+(id==='jfk'?jefesRise:0);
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
