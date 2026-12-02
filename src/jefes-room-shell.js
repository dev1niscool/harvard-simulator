import {
  jefesBase,jefesCeiling,jefesFloor,jefesFronts,jefesJfkLocal,jefesLocal,jefesOutline,
  jefesPoint,jefesPaving,jefesStairEdge,jefesTreadRun,jefesTreadStart,neckRise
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
  const lines=[p=>p[0]-jefesStairEdge];
  for(let i=0;i<=8;i++)lines.push(p=>p[1]-jefesTreadStart-i*jefesTreadRun);
  const transform=p=>jefesJfkLocal(...p);
  for(const t of [4,6.6])lines.push(p=>transform(p)[0]-t);
  for(const span of [0,3.55]){
    for(const start of [2.20,5.90])lines.push(p=>transform(p)[1]-start-span);
    lines.push(p=>{
      const [t,d]=transform(p);
      return d-(2.20+3.70*(t-4)/2.60)-span;
    });
  }
  // The two ramps meet obliquely near the front dining room. Carry the
  // plane intersection into the triangulation so physics and surveys agree.
  for(const start of [()=>2.20,t=>2.20+3.70*(t-4)/2.60,()=>5.90]){
    lines.push(p=>{
      const [t,d]=transform(p);
      return (d-start(t))/3.55-(p[1]-jefesTreadStart)/(8*jefesTreadRun);
    });
  }
  return lines;
}
function neckWidth(v){
  const hits=[];
  for(let i=0;i<jefesOutline.length;i++){
    const [u0,v0]=jefesOutline[i],[u1,v1]=jefesOutline[(i+1)%jefesOutline.length];
    if((v0<=v)===(v1<=v))continue;
    hits.push(u0+(u1-u0)*(v-v0)/(v1-v0));
  }
  return Math.max(...hits);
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
  if(!floorCells.length||x< -265||x> -224||z< -266||z> -222)return null;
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
  for(const [id,f] of Object.entries(jefesFronts)){
    const sections=jefesPaving[id];
    for(let i=1;i<sections.length;i++){
      const [a,n0,f0]=sections[i-1],[b,n1,f1]=sections[i];
      registerFloor([[a,n0],[b,n1],[b,f1],[a,f0]].map(([t,d])=>f.at(t,jefesPaving.height,-d)));
    }
  }
  let cells=triangles(T);
  for(const line of floorBreaks())cells=cells.flatMap(poly=>partition(poly,line).filter(p=>p.length>=3));
  for(const cell of cells){
    const uc=cell.reduce((n,p)=>n+p[0],0)/cell.length,vc=cell.reduce((n,p)=>n+p[1],0)/cell.length;
    const tread=uc>=jefesStairEdge?Math.floor(neckRise(vc)*5+.000001)/5:undefined;
    const floor=cell.map(([u,v])=>jefesPoint(u,jefesFloor(u,v,tread??neckRise(v)),v));
    registerFloor(floor);
    const ceiling=cell.map(([u,v])=>jefesPoint(u,jefesCeiling(v),v));
    for(let k=1;k+1<cell.length;k++){
      B.tri('jefes-room',0xa69b86,floor[0],floor[k],floor[k+1]);
      B.tri('jefes-room',0xe0d7c3,ceiling[0],ceiling[k+1],ceiling[k]);
    }
  }
  for(let i=1;i<=8;i++){
    const v=jefesTreadStart+i*jefesTreadRun,w=neckWidth(v),h=jefesBase+i*.20;
    if(w<=jefesStairEdge)continue;
    const pt=(u,y)=>jefesPoint(u,y,v);
    B.quad('jefes-room',0x8a7c6a,pt(jefesStairEdge,h-.2),pt(w,h-.2),pt(w,h),pt(jefesStairEdge,h));
    // Close the triangular side of each step along the adjoining sloping path.
    const last=v-jefesTreadRun;
    B.tri('jefes-room',0x958875,pt(jefesStairEdge,h),pt(jefesStairEdge,h-.2),jefesPoint(jefesStairEdge,h-.2,last));
  }
  for(let i=0;i<jefesOutline.length;i++){
    // These two sides are closed by the actual 3-D street-front jambs/glass.
    if(i===4||i===11)continue;
    const a=jefesOutline[i],b=jefesOutline[(i+1)%jefesOutline.length];
    const cuts=[0,1];
    for(const v of [jefesTreadStart,jefesTreadStart+8*jefesTreadRun]){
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
