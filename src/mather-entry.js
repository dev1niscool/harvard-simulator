// The registered north face of Cambridge survey 513-3. U runs along
// Cowperthwaite Street and D runs under the residential wing into the court.
// Harvard's first-floor drawing supplies the open plan and pier positions.
import {carve} from './facade-clipping.js';

const x0=124.79,z0=248.76, length=Math.hypot(35.16,12.59);
const tx=35.16/length,tz=12.59/length;
export const entryHeight=5.34;
const pavementHeight=.033;
const west=14.23, east=25.55, rear=12.50;
const point=(u,y,d)=>[x0+tx*u-tz*d,y,z0+tz*u+tx*d];
const along=(x,z)=>(x-x0)*tx+(z-z0)*tz;
const depth=(x,z)=>-(x-x0)*tz+(z-z0)*tx;
const piers=[
  [19.87,.48],[25.55,.48],
  [17.08,4.45],[22.70,4.45],[17.08,7.12],[22.70,7.12],
  [19.87,11.13],[25.55,11.13]
];
const gateLeft=20.72, gateRight=23.34;
const eastWall=[[east,0],[east,1.20],[28.28,3.69],[28.28,8.03],[31.07,10.12],[31.07,rear]];

function wallLimit(d){
  for(let i=1;i<eastWall.length;i++){
    const [u0,d0]=eastWall[i-1],[u1,d1]=eastWall[i];
    if(d<=d1)return u0+(u1-u0)*Math.max(0,(d-d0)/(d1-d0));
  }
  return eastWall.at(-1)[0];
}

export function matherPavementHeight(x,z){
  const u=along(x,z),d=depth(x,z);
  return d>=0 && d<=rear && u>=west && u<=wallLimit(d) ? pavementHeight : null;
}

export function matherEntryOpen(x,z){
  const u=along(x,z),d=depth(x,z);
  if(d< -1.4 || d>rear+1.7 || u<west+.08 || u>wallLimit(d)-.08)return false;
  if(d<.62 && d>-.42 && (u<gateLeft || u>gateRight))return false;
  return !piers.some(([pu,pd])=>Math.abs(u-pu)<.18 && Math.abs(d-pd)<.65);
}

// Carve the two wall planes before they reach a render or collision batch.
// Vertices carry original world positions and UVs through each intersection.
export function cutMatherFacade(points,uv){
  if(points.every(p=>p[1]>=entryHeight))return null;
  const ds=points.map(p=>depth(p[0],p[2]));
  const street=ds.every(d=>d> -2&&d<1.65), court=ds.every(d=>d>rear-1.65&&d<rear+1.9);
  if(!street&&!court)return null;
  const end=street?east:eastWall.at(-1)[0];
  const us=points.map(p=>along(p[0],p[2]));
  if(us.every(u=>u<=west)||us.every(u=>u>=end))return null;
  const vertices=points.map((p,i)=>[us[i],p[1],...p,...uv[i]]);
  const outline=[[west,-1],[end,-1],[end,entryHeight],[west,entryHeight]];
  const pieces=[];
  carve(vertices,outline,pieces);
  const triangles=[];
  for(const poly of pieces){
    for(let j=2;j<poly.length;j++){
      const tri=[poly[0],poly[j-1],poly[j]];
      triangles.push([tri.map(v=>v.slice(2,5)),tri.map(v=>v.slice(5,7))]);
    }
  }
  return triangles;
}

export function drawMatherEntry(B,frame){
  const f=frame(x0,z0,-tz,tx);
  const cement='solid-concrete',board='../east-house-details/board-concrete',metal=0x373b3a;
  // Cap the sides of the cut with the actual stepped return. Pavers and
  // soffit close only the open polygon, following its widening courtyard end.
  for(let i=1;i<eastWall.length;i++){
    const [a,d]=eastWall[i-1],[b,e]=eastWall[i];
    B.quad(board,0xe3ddcc,point(a,0,d),point(b,0,e),point(b,entryHeight,e),point(a,entryHeight,d),[Math.hypot(a-b,d-e)/3,1.5]);
    B.quad(board,0xdbd5c6,point(west,0,e),point(west,0,d),point(west,entryHeight,d),point(west,entryHeight,e),[(e-d)/3,1.5]);
    B.quad(board,0xddd6c6,point(west,entryHeight,d),point(a,entryHeight,d),point(b,entryHeight,e),point(west,entryHeight,e),[(a-west)/3,(e-d)/3]);
    B.quad('../textures/stone',0xcec7ba,point(west,pavementHeight,e),point(b,pavementHeight,e),point(a,pavementHeight,d),point(west,pavementHeight,d),[(a-west)/5,(e-d)/5]);
  }
  // The front and rear reveals meet the facades' near-detail skin, which is
  // slightly proud of the survey plane. A short skirt closes that visible joint.
  for(const [d,lip,end] of [[0,-.58,east],[rear,rear+.65,eastWall.at(-1)[0]]]){
    B.quad(board,0xe0d9c7,point(west,entryHeight,d),point(end,entryHeight,d),point(end,entryHeight,lip),point(west,entryHeight,lip));
    for(const u of [west,end])B.quad(board,0xe0d9c7,point(u,0,d),point(u,0,lip),point(u,entryHeight,lip),point(u,entryHeight,d));
  }
  for(const [u,d] of piers){
    B.block(f,u,.015,d,.33,entryHeight-.015,1.20,0xbfb9ab,cement);
    for(const y of [1.71,3.55])B.block(f,u,y,d,.337,.028,1.206,0x908b7e,cement);
  }
  // The photo looking inward shows two open bays, pickets at the street lip
  // and a central opening through which the courtyard tree is visible.
  for(const [a,b] of [[west,gateLeft],[gateRight,east]]){
    const n=Math.ceil((b-a)/.175);
    for(let k=0;k<=n;k++)B.block(f,a+(b-a)*k/n,.07,.02,.035,1.62,.048,metal);
    for(const y of [.19,1.46])B.block(f,(a+b)/2,y,.018,b-a,.042,.055,metal);
  }
  // Diagonal bracing on the long gate leaf beside the open pedestrian span.
  const p0=point(gateRight,.27,.06), p1=point(east-.12,1.41,.06);
  B.quad('solid',metal,p0,p1,[p1[0],p1[1]+.045,p1[2]],[p0[0],p0[1]+.045,p0[2]]);
  for(const u of [gateLeft,gateRight])B.block(f,u,.04,.03,.074,1.68,.085,metal);
  for(const d of [.42,3.0,5.57,8.14,10.73]){
    B.block(f,(west+wallLimit(d))/2,entryHeight-.024,d,wallLimit(d)-west,.025,.052,0x928d82,cement);
  }
  for(const u of [16.9,19.85,22.7,25.5]){
    B.block(f,u,entryHeight-.025,6.2,.048,.026,12.2,0x928d82,cement);
  }
  for(const u of [18.37,23.80]){
    B.block(f,u,entryHeight-.16,2.0,.46,.15,.54,0x555750);
    const y=entryHeight-.162;
    B.quad('solid',0xdad5bf,point(u-.18,y,1.80),point(u+.18,y,1.80),point(u+.18,y,2.20),point(u-.18,y,2.20));
  }
}

// The small inventory footprint straddles the west side of the street opening.
// The front-on photograph shows a projecting metal roof over the glazed booth.
export function drawEntryBooth(B,frame,ring){
  const metal=0x767a73;
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[xx,zz]=ring[(i+1)%ring.length],dx=xx-x,dz=zz-z;
    const width=Math.hypot(dx,dz), f=frame((x+xx)/2,(z+zz)/2,dz,-dx);
    const bays=Math.max(1,Math.round(width/1.25));
    for(let k=0;k<bays;k++){
      const span=width/bays,u=(k+.5-bays/2)*span;
      B.panel(f,'solid-glass',u,.35,.063,span-.055,1.71,0x77918a);
      B.block(f,u-span/2,.28,.085,.055,1.84,.09,metal);
    }
    B.block(f,0,.26,.085,width,.09,.12,metal);
    B.block(f,0,1.76,.085,width,.052,.09,metal);
    B.block(f,0,2.05,.14,width+.33,.18,.34,0x666c6b);
  }
}
