import {
  jefesBase,jefesCeiling,jefesFloor,jefesFronts,jefesJfkLocal,jefesLocal,jefesOutline,
  jefesPoint,jefesPavingFaces,jefesRise,jefesStairEdge,jefesStepHeight,jefesSteps,
  jefesTreadEnd,jefesTreadRun,jefesTreadStart
} from './jefes-layout.js';

const epsilon=.000001;
let planTriangles;
function triangles(T){
  if(!planTriangles){
    const ring=jefesOutline.map(([u,v])=>new T.Vector2(u,v));
    planTriangles=T.ShapeUtils.triangulateShape(ring,[]).map(inds=>inds.map(i=>jefesOutline[i]));
  }
  return planTriangles;
}

// A polygon keeps its winding and any remaining vertex components when split.
function partition(poly,distance){
  const distances=poly.map(distance);
  if(Math.min(...distances)>=-epsilon)return [poly,[]];
  if(Math.max(...distances)<=epsilon)return [[],poly];
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){
    const j=(i+1)%poly.length,p=poly[i],q=poly[j],a=distances[i],b=distances[j];
    if(a>=-epsilon)inside.push(p);
    if(a<=epsilon)outside.push(p);
    if(a*b<0&&Math.abs(a)>epsilon&&Math.abs(b)>epsilon){
      const f=a/(a-b),hit=p.map((n,k)=>n+f*(q[k]-n));
      inside.push(hit);outside.push(hit);
    }
  }
  return [inside,outside];
}

function subtract(poly,planes){
  // Quickly reject independent subvolumes above or outside the tenant.
  if(planes.some(signed=>poly.every(p=>signed(p)<-epsilon)))return [poly];
  let core=poly;
  const rest=[];
  for(const signed of planes){
    const [inside,outside]=partition(core,signed);
    if(!inside.length)return [poly];
    if(outside.length>=3)rest.push(outside);
    core=inside;
  }
  return rest;
}
function floorPrisms(T){
  return triangles(T).map(corners=>{
    const orientation=Math.sign(corners.reduce((sum,p,i)=>{
      const q=corners[(i+1)%3];return sum+p[0]*q[1]-q[0]*p[1];
    },0));
    const edges=corners.map(([u,v],i)=>{
      const [u2,v2]=corners[(i+1)%3],du=u2-u,dv=v2-v;
      return p=>orientation*(du*(p[1]-v)-dv*(p[0]-u));
    });
    return [p=>6.03-p[2],...edges];
  });
}
function frontPrisms(footprints=false){
  return Object.entries(jefesFronts).map(([id,f])=>{
    const coords=id==='brattle'?p=>p:p=>jefesJfkLocal(p[0],p[1]);
    // The projecting JFK wall is very slightly skewed relative to its upper
    // setback (a few centimetres across the tenant); accept both surveyed ends.
    const outward=footprints&&id==='jfk'?1.32:.11;
    return [p=>f.eave+.025-p[2],p=>coords(p)[0]+.012,p=>f.width+.012-coords(p)[0],
      p=>outward+coords(p)[1],p=>.11-coords(p)[1]];
  });
}
const cachedVolumes=new Map();
export function carveJefesShell(T,worldPoints,footprints=false){
  if(!cachedVolumes.has(footprints))cachedVolumes.set(footprints,[...frontPrisms(footprints),...floorPrisms(T)]);
  const volumes=cachedVolumes.get(footprints);
  const local=worldPoints.map(([x,y,z])=>[...jefesLocal(x,z),y]);
  let pieces=[local];
  for(const prism of volumes)pieces=pieces.flatMap(poly=>subtract(poly,prism));
  return pieces.map(poly=>poly.map(([u,v,y])=>jefesPoint(u,y,v)));
}
export function jefesMeasuredMesh(T,values){
  const result=[];
  for(let i=0;i<values.length;i+=9){
    const tri=[0,3,6].map(k=>[values[i+k],values[i+k+1],values[i+k+2]]);
    // The city's street-wall mesh stops at its old 1.22 m slab. Continue the
    // neighboring wall faces to the simulated sidewalk on the same plane;
    // otherwise bare tenant demising walls are visible beneath the brick.
    const yf=tri.map(p=>p[1]);
    if(Math.abs(Math.min(...yf)-1.22)<.016&&Math.max(...yf)>15.50){
      const front=tri.map(([x,,z])=>jefesFronts.jfk.local(x,z));
      if(front.every(([t,d])=>t>=-19.1&&t<=13&&d>=-.06&&d<=1.84)){
        for(const p of tri)if(p[1]<1.25)p[1]=.005;
      }
    }
    for(const p of carveJefesShell(T,tri)){
      for(let k=1;k+1<p.length;k++)result.push(...p[0],...p[k],...p[k+1]);
    }
  }
  return result;
}
function floorBreaks(){
  const lines=[p=>p[0]-jefesStairEdge,p=>p[1]-13.4,p=>p[1]-18.6];
  for(let i=0;i<jefesSteps;i++)lines.push(p=>p[1]-jefesTreadStart-i*jefesTreadRun);
  return lines;
}
function neckBounds(v){
  const hits=[];
  for(let i=0;i<jefesOutline.length;i++){
    const [u0,v0]=jefesOutline[i],[u1,v1]=jefesOutline[(i+1)%jefesOutline.length];
    if((v0<=v)===(v1<=v))continue;
    hits.push(u0+(u1-u0)*(v-v0)/(v1-v0));
  }
  return [Math.min(...hits),Math.max(...hits)];
}
// At the bend in the JFK approach, the highest point under a player can
// occur halfway along a capsule edge. Clip the actual model floor to the
// footprint so a shared view lands on the same surface the player walks.
const floorCells=[];
function registerFloor(points){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[2]);
  floorCells.push({points,west:Math.min(...xs),east:Math.max(...xs),north:Math.min(...zs),south:Math.max(...zs)});
}
export function jefesSupportHeight(x,z,radius){
  if(!floorCells.length||x< -265||x> -210||z< -266||z> -209)return null;
  const planes=[p=>p[0]-x+radius,p=>x+radius-p[0],p=>p[2]-z+radius,p=>z+radius-p[2]];
  let high=-Infinity;
  for(const cell of floorCells){
    if(x+radius<cell.west||x-radius>cell.east||z+radius<cell.north||z-radius>cell.south)continue;
    let poly=cell.points;
    for(const plane of planes){
      poly=partition(poly,plane)[0];
      if(!poly.length)break;
    }
    for(const p of poly)high=Math.max(high,p[1]);
  }
  return Number.isFinite(high)?high:null;
}
export function addJefesRoom(T,B){
  floorCells.length=0;
  for(const id of ['brattle','jfk'])jefesPavingFaces(id,(kind,[a,b,c,d])=>{
    registerFloor([a,b,c]);registerFloor([a,c,d]);
  });
  let cells=triangles(T);
  for(const line of floorBreaks())cells=cells.flatMap(poly=>partition(poly,line).filter(p=>p.length>=3));
  for(const cell of cells){
    const uc=cell.reduce((n,p)=>n+p[0],0)/cell.length,vc=cell.reduce((n,p)=>n+p[1],0)/cell.length;
    const h=jefesFloor(uc,vc),stair=h>jefesBase&&h<jefesBase+jefesRise;
    const floor=cell.map(([u,v])=>jefesPoint(u,h,v));
    registerFloor(floor);
    const ceiling=cell.map(([u,v])=>jefesPoint(u,jefesCeiling(v),v));
    for(let k=1;k+1<cell.length;k++){
      B.tri('jefes-room',stair?0x796c61:0xa69b86,floor[0],floor[k],floor[k+1]);
      B.tri('jefes-room',0xe0d7c3,ceiling[0],ceiling[k+1],ceiling[k]);
    }
  }
  addJefesFlight(B);
  for(let i=0;i<jefesOutline.length;i++){
    // These two sides are closed by the actual 3-D street-front jambs/glass.
    if(i===4||i===11)continue;
    const a=jefesOutline[i],b=jefesOutline[(i+1)%jefesOutline.length];
    const cuts=[0,1];
    for(const v of [13.4,18.6]){
      const f=(v-a[1])/(b[1]-a[1]);if(f>0&&f<1)cuts.push(f);
    }
    cuts.sort((x,y)=>x-y);
    for(let k=1;k<cuts.length;k++){
      const pts=[cuts[k-1],cuts[k]].map(f=>a.map((n,i)=>n+f*(b[i]-n)));
      const wall=pts.map(([u,v])=>[jefesPoint(u,jefesBase-.04,v),jefesPoint(u,jefesCeiling(v)+.03,v)]);
      B.quad('jefes-room',0xeee3cd,wall[0][0],wall[1][0],wall[1][1],wall[0][1]);
    }
  }
}

// Red expanded-metal screens and rounded rails follow the flight seen from
// both levels in studioTYAK's photos. The lift is modeled parked and gated.
// Keep the screen geometry in the room batch to avoid a transparent pass.
function addJefesFlight(B){
  const low=jefesBase,high=low+jefesRise,left=jefesStairEdge,start=jefesTreadStart,end=jefesTreadEnd;
  const P=jefesPoint,Q=(color,...points)=>B.quad('jefes-room',color,...points);
  const front=(color,a,b,z,y,h)=>Q(color,P(a,y,z),P(b,y,z),P(b,h,z),P(a,h,z));
  const deck=(color,a,b,v,w,y)=>Q(color,P(a,y,v),P(b,y,v),P(b,y,w),P(a,y,w));
  for(let i=0;i<jefesSteps;i++){
    const v=start+i*jefesTreadRun,h=low+(i+1)*jefesStepHeight,right=neckBounds(v)[1];
    front(0x625549,left,right,v,h-jefesStepHeight,h);
    front(0x928677,left,right,v-.002,h-.034,h);
    deck(0xb3a693,left,right-.01,v,v+.042,h+.002);
    deck(0x342e2a,left,right-.01,v+.042,v+.071,h+.002);
    if(i===jefesSteps-1)continue;
    const w=v+jefesTreadRun;
    Q(0x706055,P(left,low,v),P(left,h,v),P(left,h,w),P(left,low,w));
  }
  const [liftEdge]=neckBounds(end);
  front(0x625a54,liftEdge,left,end,low,high);
  front(0x958879,liftEdge,left,end-.004,high-.15,high);
  // Jointed steel landing with flush, contrasting edge strips.
  deck(0x67594c,liftEdge,left,end,end+1.12,high+.002);
  deck(0x695c4f,left,5.33,end+.072,end+1.12,high+.002);
  for(const u of [liftEdge+.03,left,3.98,5.31])deck(0x958675,u-.012,u+.012,end+.072,end+1.12,high+.004);
  deck(0x9b8d7e,liftEdge,5.33,end+1.105,end+1.14,high+.004);
  const red=0xaa2923,dark=0x86221e;
  function rail(u,v,y,w,h,r,capStart=false,capEnd=false){
    const ring=[];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      ring.push([u+r*Math.cos(a),r*Math.sin(a)]);
    }
    for(let i=0;i<8;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%8];
      Q(i<4?0xcb4034:red,P(a,y+b,v),P(c,y+d,v),P(c,h+d,w),P(a,h+b,w));
      if(capStart)B.tri('jefes-room',dark,P(u,y,v),P(a,y+b,v),P(c,y+d,v));
      if(capEnd)B.tri('jefes-room',red,P(u,h,w),P(c,h+d,w),P(a,h+b,w));
    }
  }
  function post(u,v,y,h){
    const r=.024;
    for(const a of [-r,r]){
      front(red,u-r,u+r,v+a,y,h);
      Q(dark,P(u+a,y,v-r),P(u+a,y,v+r),P(u+a,h,v+r),P(u+a,h,v-r));
    }
    deck(red,u-r,u+r,v-r,v+r,h);
  }
  // Clip two slopes of fine wires to each raked panel in panel coordinates.
  function screen(length,point){
    const stripe=(a,b,y,h,r,color)=>Q(color,point(a,y),point(b,h),point(b,h+r),point(a,y+r));
    for(const y of [.11,1.01])stripe(0,length,y,y,.034,dark);
    for(const direction of [-1,1])for(let i=-9;i<length/.075+1;i++){
      const a=Math.max(0,-i*.075),b=Math.min(.675,length-i*.075);
      if(a>=b)continue;
      const x=t=>direction>0?i*.075+t:length-i*.075-t;
      stripe(x(a),x(b),.138+a*1.3,.138+b*1.3,.009,red);
    }
  }
  for(const [u,offset] of [[left,.087],[5.39,-.042]]){
    const foot=low+jefesStepHeight;
    const at=(d,y)=>P(u,foot+y+d*jefesStepHeight/jefesTreadRun,start+d);
    screen(end-start,at);
    for(let i=0;i<jefesSteps;i+=3){
      const v=start+i*jefesTreadRun,y=foot+i*jefesStepHeight;
      post(u,v,y-jefesStepHeight,y+1.065);
      deck(red,Math.min(u,u+offset)-.015,Math.max(u,u+offset)+.015,v-.014,v+.014,y+.872);
    }
    rail(u,start,foot+1.056,end,high+1.056,.021);
    rail(u+offset,start,foot+.89,end,high+.89,.026);
    rail(u+offset,start-.27,foot+.89,start,foot+.89,.026,true);
    rail(u+offset,end,high+.89,end+.33,high+.89,.026,false,true);
  }
  screen(left-liftEdge,(d,y)=>P(liftEdge+d,high+y,end));
  post(liftEdge+.023,end,high,high+1.065);
  front(0xb63229,liftEdge,left,end,high+1.044,high+1.07);
  deck(red,liftEdge,left,end-.02,end+.02,high+1.07);
}
