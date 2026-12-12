import {westYardPassageClear,addWestYardRoofWalk,westernYardEntrances} from './yard-west-refinements.js';
import {collectYardFaces} from './yard-survey-walls.js';
// First-year residence details drawn from Harvard Planning's exterior photo records.
// Local space follows Cambridge GIS, with X east and Z south in metres.
const profiles = {
  '389-13': ['apley', 19.7, 3.15, 'stone', [[294, .5]]],
  '318-1': ['canaday', 14.5, 3.2, 'modern', [[193,.32],[283,.64]]],
  '318-10': ['canaday', 13.5, 3.2, 'modern', [[193,.67],[104,.52]]],
  '318-9': ['canaday', 15.6, 3.2, 'modern', [[193,.23],[193,.74]]],
  '318-26': ['grays', 15.7, 3.1, 'segment'],
  '349-18': ['greenough', 15.2, 3.55, 'greenough', [[282,.22],[282,.74]]],
  '318-12': ['hollis', 12.1, 2.78, 'pilaster'],
  '318-6': ['holworthy', 13.7, 2.86, 'pilaster'],
  '349-1': ['hurlbut', 16.2, 3.25, 'hurlbut', [[21,.54],[201,.50]]],
  '318-11': ['lionel', 7.25, 2.93, 'pilaster'],
  '318-18': ['massachusetts', 9.9, 2.66, 'pilaster'],
  '318-21': ['matthews', 16.2, 3.18, 'gothic'],
  '318-5': ['mower', 8.8, 3.12, 'pediment'],
  '349-2': ['pennypacker', 14.3, 2.62, 'pennypacker', [[200,.5]]],
  '318-7': ['stoughton', 12.6, 2.72, 'pilaster'],
  '318-20': ['straus', 10.2, 3.05, 'pediment'],
  '318-2': ['thayer', 20.2, 3.12, 'thayer'],
  '318-22': ['weld', 15.9, 3.12, 'arcade'],
  '318-36': ['wigglesworth', 7.15, 2.88, 'pediment'],
  '318-32': ['wigglesworth', 7.8, 2.84, 'pediment'],
};

export const isDorm = id => Object.hasOwn(profiles,id);

// Bind the image to the geographical facade, not to a bounding box. A pair
// of triangles on one plane must share a bay grid, including on projecting bays.
export function dormWallProfile(building) {
  const p=profiles[building.id];
  if (!p) return null;
  const spans=new Map();
  const elevations=[];
  if(building.id==='318-21')for(const [heading,material] of [[283,'matthews-courtyard'],[103,'matthews-east']])elevations.push(surveyElevation(building.ring,heading,material,p[1]));
  if(building.id==='318-12')elevations.push(surveyElevation(building.ring,103,'hollis-east',p[1]));
  if(building.id==='318-26')elevations.push(surveyElevation(building.ring,13,'grays-north',p[1]));
  return {material:'../dorms/'+p[0], height:p[1], elevations, uv(point, tx, tz) {
    const key=Math.round(Math.atan2(tz,tx)*90);
    let range=spans.get(key);
    if (!range) {
      const extents=building.ring.map(([x,z])=>x*tx+z*tz);
      const low=Math.min(...extents), width=Math.max(...extents)-low;
      range={low,width,tx,tz,bays:Math.max(1,Math.round(width/p[2]))};
      spans.set(key,range);
    }
    const y=point[1]/p[1];
    return [((point[0]*range.tx+point[2]*range.tz-range.low)/range.width)*range.bays/4, Math.max(.004,Math.min(.996,y))];
  }};
}

// Survey triangles at ground level identify the exterior wall a visitor
// actually reaches, including recessed entrances in stepped footprints.
function groundWalls(values) {
  const walls=[];
  for(let i=0;i<values.length;i+=9) {
    const a=[values[i],values[i+1],values[i+2]], b=[values[i+3],values[i+4],values[i+5]], c=[values[i+6],values[i+7],values[i+8]];
    if(Math.min(a[1],b[1],c[1])>1.8 || Math.max(a[1],b[1],c[1])<3.25)continue;
    const u=b.map((value,i)=>value-a[i]),v=c.map((value,i)=>value-a[i]);
    const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0], len=Math.hypot(nx,nz);
    if(len<.03 || Math.abs(ny)/len>.1)continue;
    walls.push({nx:nx/len,nz:nz/len,corners:[a,b,c]});
  }
  return walls;
}

function entranceFrame(walls,ring,angle,fraction,minimumAlignment=.90) {
  const heading=angle*Math.PI/180;
  const vx=Math.sin(heading),vz=-Math.cos(heading),ux=Math.cos(heading),uz=Math.sin(heading);
  const along=ring.map(([x,z])=>x*ux+z*uz);
  const u=Math.min(...along)+(Math.max(...along)-Math.min(...along))*fraction;
  let best;
  for(const wall of walls) {
    const dot=wall.nx*vx+wall.nz*vz;if(dot<minimumAlignment)continue;
    const us=wall.corners.map(p=>p[0]*ux+p[2]*uz);
    if(u<Math.min(...us)-.05||u>Math.max(...us)+.05)continue;
    const a=wall.corners[0];
    const v=((a[0]-u*ux)*wall.nx+(a[2]-u*uz)*wall.nz)/dot;
    if(best && best.v>=v)continue;
    best={v,x:u*ux+v*vx,z:u*uz+v*vz,nx:wall.nx,nz:wall.nz};
  }
  if(!best)return null;
  const {x,z,nx,nz}=best;
  return (u,y,v=0)=>[x-nz*u+nx*v,y,z+nx*u+nz*v];
}

function clipHeight(vertices,height,above) {
  const result=[];
  for(let i=0;i<vertices.length;i++) {
    const start=vertices[i],end=vertices[(i+1)%vertices.length];
    const a=above?start[1]>=height:start[1]<=height;
    const b=above?end[1]>=height:end[1]<=height;
    if(a)result.push(start);
    if(a!==b) {
      const ratio=(height-start[1])/(end[1]-start[1]);
      result.push([start[0]+(end[0]-start[0])*ratio,height,start[2]+(end[2]-start[2])*ratio]);
    }
  }
  return result;
}

function drawPolygon(builder,material,color,points,uv) {
  for(let i=1;i<points.length-1;i++){
    const [a,b,c]=[points[0],points[i],points[i+1]];
    builder.tri(material,color,a,b,c,uv(a),uv(b),uv(c));
  }
}

// A survey triangle can run from the slab to the ridge. Split at the eaves
// so the stories stay level and the brick gable above them remains separate.
function surveyElevation(ring,heading,name,height) {
  const a=heading*Math.PI/180, ux=Math.cos(a),uz=Math.sin(a), nx=Math.sin(a),nz=-Math.cos(a);
  const sizes=ring.map(([x,z])=>x*ux+z*uz),low=Math.min(...sizes),span=Math.max(...sizes)-low;
  return {material:'../dorms/'+name,uv:p=>[1-(p[0]*ux+p[2]*uz-low)/span,p[1]/height],faces([a,b,c]){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2];
    const x=dy*ez-dz*ey,z=dx*ey-dy*ex;
    return x*nx+z*nz>Math.hypot(x,z)*.94;
  }};
}
export function drawDormWall(builder,profile,points,tx,tz) {
  const wall=profile.elevations.find(elevation=>elevation.faces(points))||profile;
  const uv=p=>wall.uv(p,tx,tz);
  if(Math.max(...points.map(p=>p[1]))<=profile.height+.025){
    drawPolygon(builder,wall.material,0xffffff,points,uv);
    return;
  }
  drawPolygon(builder,wall.material,0xffffff,clipHeight(points,profile.height,false),uv);
  drawPolygon(builder,'brick',0xb48e7d,clipHeight(points,profile.height,true),p=>[(p[0]*tx+p[2]*tz)/9,p[1]/7]);
}

const C={cream:0xdacfb6,shade:0xb3a48d,stone:0xa99e8c,red:0x9e624e,dark:0x382f27,iron:0x44453e,glass:0x384c51,door:0x394943,brass:0xada16c};
function box(B,F,u,y,v,w,h,d,c) {
  const pts=(a)=>[F(u-w/2,y,a),F(u+w/2,y,a),F(u+w/2,y+h,a),F(u-w/2,y+h,a)];
  const a=pts(v+d/2),b=pts(v-d/2);
  for(const q of [a,[b[1],b[0],b[3],b[2]],[a[1],b[1],b[2],a[2]],[b[0],a[0],a[3],b[3]],[a[3],a[2],b[2],b[3]]]) B.quad('solid',c,...q);
}
function gable(B,F,u,y,v,w,rise,d,c) {
  for(const off of [-d/2,d/2])B.tri('solid',c,F(u-w/2,y,v+off),F(u+w/2,y,v+off),F(u,y+rise,v+off));
  for(const sign of [-1,1])B.quad('solid',c,F(u+sign*w/2,y,v-d/2),F(u,y+rise,v-d/2),F(u,y+rise,v+d/2),F(u+sign*w/2,y,v+d/2));
}
function shaft(B,F,u,v,y,h,r,c) {
  const n=12;
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
    B.quad('solid',c,F(u+r*Math.cos(a),y,v+r*Math.sin(a)),F(u+r*Math.cos(b),y,v+r*Math.sin(b)),
      F(u+r*.88*Math.cos(b),y+h,v+r*.88*Math.sin(b)),F(u+r*.88*Math.cos(a),y+h,v+r*.88*Math.sin(a)));
  }
}
function archBand(B,F,u,y,v,r,rise,thickness,depth,color,pointed=false) {
  const outer=[],inner=[];
  for(let k=0;k<=20;k++){
    const t=k*Math.PI/20;
    const x=Math.cos(t), f=pointed?(1-Math.abs(x))*.42+Math.sin(t)*.58:Math.sin(t);
    outer.push([u+(r+thickness)*x,y+(rise+thickness)*f]);inner.push([u+r*x,y+rise*f]);
  }
  for(let i=1;i<outer.length;i++){
    const shell=(p,side)=>F(p[0],p[1],side);
    B.quad('solid',color,shell(outer[i-1],v),shell(outer[i],v),shell(inner[i],v),shell(inner[i-1],v));
    B.quad('solid',color,shell(inner[i-1],v-depth),shell(inner[i],v-depth),shell(inner[i],v),shell(inner[i-1],v));
    if(i%3===0)B.quad('solid',C.shade,shell(outer[i],v+.007),shell(inner[i],v+.007),F(inner[i][0]+.019,inner[i][1],v+.007),F(outer[i][0]+.019,outer[i][1],v+.007));
  }
}
function stairs(B,F,w,n,rise,front) {
  for(let i=0;i<n;i++)box(B,F,0,.015,front+(n-i-.5)*.29,w,rise*(i+1),.31,i%2?C.stone:C.shade);
}
function paneledDoor(B,F,u,y,v,w,h,tint=C.door) {
  box(B,F,u,y,v,w+.16,h+.12,.11,C.dark);
  box(B,F,u,y+.025,v+.074,w,h-.012,.075,tint);
  for(const side of [-1,1]){
    for(const row of [.23,.55]) {
      const x=u+side*w*.234;
      box(B,F,x,y+h*row-h*.10,v+.125,w*.34,h*.19,.034,C.dark);
      box(B,F,x,y+h*row-h*.084,v+.148,w*.29,h*.16,.024,tint);
    }
    const glassWidth=w*.41,glassHeight=h*.22;
    box(B,F,u+side*w*.232,y+h*.722,v+.117,glassWidth,glassHeight,.04,C.glass);
    box(B,F,u+side*w*.232,y+h*.722,v+.145,.025,glassHeight,.026,C.shade);
    box(B,F,u+side*w*.232,y+h*.821,v+.146,glassWidth,.025,.026,C.shade);
  }
  box(B,F,u+w*.335,y+h*.46,v+.165,.045,.17,.047,C.brass);
}
function classic(B,F,kind,projection=0) {
  stairs(B,F,2.35,2,.13,.17);const y=.275,h=2.38,w=1.56;
  if(projection){
    // The north entry at Hollis straddles the 23 cm return at the pavilion.
    // Keep its steps fixed, but seat both door leaves beyond the brick return.
    const wall=F;
    F=(u,height,v=0)=>wall(u,height,v+projection);
    box(B,F,0,y,-projection*.5,2.10,h+.07,projection,C.dark);
  }
  paneledDoor(B,F,0,y,.11,w,h);
  for(const side of [-1,1]){
    box(B,F,side*.97,y,.20,.24,h+.09,.29,C.cream);
    box(B,F,side*.97,y,.24,.35,.17,.37,C.shade);
    box(B,F,side*.97,y+h-.10,.24,.35,.18,.38,C.cream);
  }
  box(B,F,0,y+h+.02,.22,2.42,.14,.42,C.shade);
  box(B,F,0,y+h+.14,.25,2.52,.095,.51,C.cream);
  if(kind==='pediment') {gable(B,F,0,y+h+.22,.24,2.48,.42,.45,C.cream);gable(B,F,0,y+h+.24,.48,2.03,.28,.032,C.shade);}
}
// The close Yard photograph of Wigglesworth shows a black wall lantern,
// a deep white pediment and a row of small blocks across the entablature.
function wigglesworthPorch(B,F){
  const ivory=0xebe6d9,iron=0x30312f;
  for(const sign of [-1,1]){
    box(B,F,sign*.90,.46,.388,.065,2.06,.062,ivory);
    moulding(B,F,sign*1.21,2.93,0,3.37,.511,.090,ivory);
  }
  for(let i=-5;i<=5;i++)box(B,F,i*.206,2.705,.439,.079,.088,.095,ivory);
  box(B,F,0,2.82,.469,2.60,.083,.104,ivory);
  const x=1.44;
  box(B,F,x,1.93,.042,.14,.59,.105,iron);
  box(B,F,x,2.28,.293,.055,.059,.53,iron);
  const support=(u,y,d)=>F(x+d,y,u);
  moulding(B,support,.07,1.97,.52,2.32,0,.043,iron);
  box(B,F,x,2.346,.507,.288,.42,.288,0xdac191);
  for(const a of [-.15,.15])for(const d of [.357,.657])box(B,F,x+a,2.329,d,.028,.444,.028,iron);
  for(const y of [2.306,2.758])box(B,F,x,y,.507,.375,.053,.375,iron);
  gable(B,F,x,2.809,.507,.412,.208,.400,iron);
  box(B,F,x,3.008,.507,.062,.121,.063,iron);
}
function weldRails(B,F){
  // Two outer rails and a centre rail divide the double arched landing.
  for(const x of [-2.54,0,2.54]){
    const side=(v,y,d)=>F(x+d,y,v);
    for(let i=0;i<4;i++)box(B,F,x,.52-i*.13,.86+.29*i,.044,.87,.044,0x363630);
    moulding(B,side,.82,1.415,1.81,.974,0,.059,0x343632);
    moulding(B,side,.86,1.045,1.74,.65,0,.029,0x343632);
  }
  for(const x of [-1.075,1.075]){
    box(B,F,x,2.68,.668,.18,.242,.18,0xe2ca92);
    for(const y of [2.65,2.92])box(B,F,x,y,.668,.24,.042,.24,C.iron);
    box(B,F,x,2.96,.668,.026,.16,.026,C.iron);
  }
}
function arched(B,F,kind) {
  const double=kind==='arcade',gothic=kind==='gothic';
  const n=double?2:1, width=double?5.1:gothic?3.25:2.45,depth=gothic?1.55:double?1.05:.38;
  const y=.52,spring=gothic?2.88:double?2.72:2.50,r=double?.98:gothic?1.03:.90;
  stairs(B,F,width+.3,4,.13,depth*.7);
  for(let i=0;i<n;i++){
    const x=double?(i-.5)*2.15:0;
    box(B,F,x,y,.035,r*2+.1,spring-y+.41,.14,C.dark);
    paneledDoor(B,F,x,y,.15,1.43,2.08,gothic?C.dark:C.door);
    archBand(B,F,x,spring,depth,r,gothic?1.04:double?.41:.44,gothic?.25:.20,depth-.05,gothic?C.stone:double?C.red:C.shade,gothic);
    for(const s of [-1,1]){
      const col=double?C.red:gothic?C.stone:C.shade;
      box(B,F,x+s*(r+.1),y,depth*.54,.24,spring-y,depth,col);
      box(B,F,x+s*(r+.1),y,depth*.55,.36,.26,depth+.12,C.stone);
      box(B,F,x+s*(r+.1),spring-.13,depth*.55,.36,.16,depth+.12,col);
    }
  }
  if(gothic) {
    gable(B,F,0,spring+.99,depth*.55,2.98,.77,depth+.1,C.red);
    gable(B,F,0,spring+1.66,depth*.55,.24,.26,.29,C.shade);
  } else if(double) {
    box(B,F,0,spring+.65,depth*.49,width+.16,.21,depth+.2,C.cream);
  }
}
function portico(B,F,kind) {
  const broad=kind==='pennypacker', neo=kind==='stone', w=broad?5.7:neo?3.1:3.6, h=broad?3.35:3.05;
  stairs(B,F,w+.2,3,.14,1.15);box(B,F,0,.02,.61,w,.42,1.33,C.stone);
  paneledDoor(B,F,0,.45,.2,broad?1.89:1.65,2.28,neo?C.dark:C.door);
  for(const u of broad?[-2.35,-.85,.85,2.35]:[-w*.39,w*.39]){
    box(B,F,u,.44,1.08,.38,.20,.40,C.shade);
    shaft(B,F,u,1.08,.64,h-.46,.15,C.cream);
    box(B,F,u,h+.1,1.08,.43,.17,.45,C.cream);
  }
  box(B,F,0,h+.25,.62,w+.12,.22,1.55,C.shade);
  box(B,F,0,h+.46,.62,w+.35,.12,1.70,C.cream);
  if(broad){
    for(let i=0;i<17;i++)box(B,F,-w*.47+i*w*.94/16,h+.57,1.25,.07,.66,.08,C.cream);
    box(B,F,0,h+1.22,1.25,w+.2,.12,.14,C.cream);
    for(let j=1;j<=2;j++){
      box(B,F,0,h+.64+j*3.2,1.04,w-.1,.12,1.17,C.iron);
      for(let k=0;k<17;k++)box(B,F,-w*.43+k*w*.86/16,h+.8+j*3.2,1.47,.039,.68,.04,C.iron);
      box(B,F,0,h+1.43+j*3.2,1.47,w-.4,.055,.055,C.iron);
    }
  }
}
function modern(B,F) {
  box(B,F,0,.02,-.02,2.45,2.72,.18,C.dark);
  paneledDoor(B,F,0,.055,.13,1.62,2.46,0x545854);
  box(B,F,0,2.70,.18,2.85,.18,.62,0x955f4d);
  box(B,F,1.4,1.52,.12,.26,.31,.10,C.brass);
}
function moulding(B,F,x1,y1,x2,y2,depth,width,color) {
  const dx=x2-x1,dy=y2-y1,r=width*.5/Math.hypot(dx,dy),ox=-dy*r,oy=dx*r;
  B.quad('solid',color,F(x1-ox,y1-oy,depth),F(x2-ox,y2-oy,depth),F(x2+ox,y2+oy,depth),F(x1+ox,y1+oy,depth));
}
function fanlight(B,F,x,y,width,height,depth) {
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    const pt=(angle,rx,ry,d)=>F(x+rx*Math.cos(angle),y+ry*Math.sin(angle),d);
    B.tri('solid',C.glass,F(x,y,depth),pt(a,width,height,depth),pt(b,width,height,depth));
    B.quad('solid',C.cream,pt(a,width,height,depth+.015),pt(b,width,height,depth+.015),pt(b,width+.105,height+.105,depth+.015),pt(a,width+.105,height+.105,depth+.015));
  }
  moulding(B,F,x-width,y,x+width,y,depth+.027,.046,C.cream);
  moulding(B,F,x,y-height,x,y+height,depth+.027,.046,C.cream);
}
function gableDetails(B,F,kind,face) {
  if(kind==='georgian') {
    // The lot centre misses the centre of these pediments by up to 86 cm.
    const points=face.parts.flatMap(p=>p.tri);
    const [apex,peak]=points.reduce((a,b)=>a[1]>b[1]?a:b);
    const base=Math.max(...points.filter(p=>p[1]<peak-.3).map(p=>p[1]));
    const half=face.len*.5;
    moulding(B,F,-half,base,apex,peak,.13,.22,C.cream);
    moulding(B,F,apex,peak,half,base,.13,.22,C.cream);
    moulding(B,F,-half,base,half,base,.13,.17,C.cream);
    for(const side of [-1,1]){
      fanlight(B,F,side*3.26,base+.85,.40,.51,.15);
      for(let i=0;i<15;i++){
        const x=(i+.5)/15;
        box(B,F,apex+(side*half-apex)*x,peak-x*(peak-base)-.30,.153,.14,.15,.183,C.cream);
      }
    }
    for(const side of [-1,1]) {
      box(B,F,side*.30,base+.51,.12,.42,1.79,.09,C.cream);
      box(B,F,side*.30,base+.58,.18,.28,1.62,.03,C.glass);
      for(let j=1;j<=4;j++)box(B,F,side*.30,base+.58+.31*j,.207,.28,.031,.025,C.cream);
    }
  } else if(kind==='matthews') {
    for(const sign of [-1,1])moulding(B,F,sign*3.4,16.1,0,21.9,.15,.16,C.shade);
    for(const side of [-1,1]){
      box(B,F,side*.52,17.15,.12,.73,1.55,.10,C.dark);
      archBand(B,F,side*.52,18.67,.18,.35,.31,.12,.07,C.stone,true);
      box(B,F,side*.52,17.14,.2,.86,.12,.15,C.stone);
    }
  } else {
    // The curving parapet rises above the projected bays at Weld.
    const edge=[[3.18,16.7],[3.18,17.34],[2.76,17.34],[2.76,17.86],[2.34,17.94],[2.14,18.25],[1.99,18.81],[1.63,19.05],[1.24,19.24],[.74,19.65],[.38,20.07],[.26,20.48],[0,20.78]];
    for(const sign of [-1,1])for(let k=1;k<edge.length;k++){
      const [x1,y1]=edge[k-1],[x2,y2]=edge[k];
      if(x1!==x2)B.quad('../yard-west/pressed-brick',0xfacbc1,
        F(sign*x1,16.35,.13),F(sign*x2,16.35,.13),F(sign*x2,y2,.13),F(sign*x1,y1,.13),
        [sign*x1/2.08,16.35/4.75],[sign*x2/2.08,16.35/4.75],[sign*x2/2.08,y2/4.75],[sign*x1/2.08,y1/4.75]);
      B.quad('solid',C.shade,F(sign*x1,y1,.19),F(sign*x2,y2,.19),F(sign*x2,y2,-.14),F(sign*x1,y1,-.14));
      moulding(B,F,sign*x1,y1,sign*x2,y2,.17,.12,C.shade);
    }
    fanlight(B,F,0,18.31,.44,.49,.20);
    for(const [y,w,h] of [[20.59,.43,.136],[20.72,.29,.188],[20.9,.18,.158],[21.05,.096,.182]]){
      box(B,F,0,y,.09,w,h,.33,C.shade);
    }
    for(const x of [-2.8,2.8])box(B,F,x,16.89,.18,.20,.53,.21,C.shade);
  }
}
function masonryBands(B,mesh,heights,color) {
  for(let i=0;i<mesh.length;i+=9){
    const pts=[[mesh[i],mesh[i+1],mesh[i+2]],[mesh[i+3],mesh[i+4],mesh[i+5]],[mesh[i+6],mesh[i+7],mesh[i+8]]];
    const [a,b,c]=pts, u=b.map((v,i)=>v-a[i]),v=c.map((p,i)=>p-a[i]);
    const nx=u[1]*v[2]-u[2]*v[1],nz=u[0]*v[1]-u[1]*v[0],ny=u[2]*v[0]-u[0]*v[2],len=Math.hypot(nx,nz);
    if(len<.02 || Math.abs(ny)>len*.075)continue;
    const lo=Math.min(...pts.map(p=>p[1])),hi=Math.max(...pts.map(p=>p[1]));
    for(const y of heights){if(lo>y+.105||hi<y)continue;
      const sliced=clipHeight(clipHeight(pts,y,true),y+.105,false);
      const raised=sliced.map(p=>[p[0]+nx/len*.045,p[1],p[2]+nz/len*.045]);
      drawPolygon(B,'solid',color,raised,()=>[0,0]);
    }
  }
}
// The tour faces east across the lawn between Straus and Matthews, toward
// two Gothic porches flanking separate pierced-brick terrace walls.
function matthewsCourt(B,building,walls,heading) {
  const east=heading===103;
  const F=entranceFrame(walls,building.ring,heading,.5);if(!F)return;
  for(const sign of [-1,1]) {
    const door=entranceFrame(walls,building.ring,heading,.5+sign*(east?.20:.242));
    if(door){
      const y=.80,spring=3.50,depth=2.38;
      box(B,door,0,.02,1.2,3.9,y,2.40,C.stone);
      stairs(B,door,4.15,6,.134,depth);
      paneledDoor(B,door,0,y,.16,1.72,2.58,C.dark);
      for(const side of [-1,1]){
        for(const v of [.46,2.10]){
          box(B,door,side*1.50,y,v,.44,spring-y,.50,C.red);
          for(const yy of [.88,1.63,2.63,3.32])box(B,door,side*1.50,yy,v,.49,.15,.55,C.shade);
        }
        const sideFrame=(u,h,v)=>door(side*(1.5+v),h,1.29+u);
        archBand(B,sideFrame,0,spring,.23,.57,.78,.18,.38,C.stone,true);
        gable(B,sideFrame,0,spring+.76,.05,1.96,.69,.43,C.red);
      }
      archBand(B,door,0,spring,depth,1.31,1.49,.27,.26,C.stone,true);
      for(const s of [-1,1]){
        const roof=(x,v)=>door(s*x,6.08-1.15*x,v);
        const springEdge=(x,v)=>{
          const t=Math.min(1,x/1.58),arc=(1-t)*.42+Math.sqrt(1-t*t)*.58;
          return door(s*x,spring+1.76*arc,v);
        };
        for(let k=0;k<12;k++){
          const x=1.86*k/12,xx=1.86*(k+1)/12;
          B.quad('solid',C.red,roof(x,depth-.055),roof(xx,depth-.055),springEdge(xx,depth-.055),springEdge(x,depth-.055));
        }
        B.quad('solid',0x756e61,roof(0,depth+.03),roof(1.93,depth+.03),roof(1.93,.06),roof(0,.06));
        moulding(B,door,s*1.93,3.86,0,6.08,depth+.046,.17,C.shade);
        box(B,door,s*1.78,.25,3.75,.18,.28,.79,C.shade);
        box(B,door,s*1.77,.44,4.09,.05,.47,.05,C.iron);
        box(B,door,s*1.77,1.04,2.39,.05,.61,.05,C.iron);
        const p=door(s*1.77,.91,4.10),q=door(s*1.77,1.65,2.41);
        B.quad('solid',C.iron,p,q,[q[0],q[1]+.047,q[2]],[p[0],p[1]+.047,p[2]]);
      }
      box(B,door,0,6.05,depth-.2,.24,.30,.28,C.shade);
    }
    const center=sign*(east?5.83:6.89),width=east?7.65:9.10,depth=2.42;
    box(B,F,center,.03,1.31,width, .82,2.60,C.red);
    box(B,F,center,.62,depth,width,.15,.47,C.shade);
    box(B,F,center,.84,depth,width,.14,.42,C.stone);
    for(let j=0;j<=16;j++){
      const u=center-width*.5+.15+j*(width-.30)/16;
      box(B,F,u,.96,depth,.185,.43,.33,C.red);
      box(B,F,u,1.29,depth,.30,.13,.33,C.red);
    }
    box(B,F,center,1.43,depth,width+.10,.16,.47,C.shade);
    for(const tip of [-1,1])box(B,F,center+tip*width/2,.02,depth,.36,1.55,.47,C.red);
    const bay=entranceFrame(walls,building.ring,heading,.5+sign*(east?.103:.114));
    if(bay){
      gableDetails(B,bay,'matthews');
      for(const y of [8.32,12.04]){
        box(B,bay,0,y,.40,3.64,.26,.90,C.shade);
        for(let k=0;k<=10;k++)box(B,bay,-1.68+k*.336,y+.25,.81,.046,.55,.052,C.iron);
        box(B,bay,0,y+.79,.81,3.47,.045,.061,C.iron);
      }
    }
  }
  if(east)return;
  // Three pale, thin steel chairs sit on the lawn in the official tour view.
  for(const [u,v,angle] of [[1.21,7.56,-.46],[-.16,7.1,.02],[-1.52,7.56,.49]]){
    const frame=(x,y,z)=>F(u+x*Math.cos(angle)-z*Math.sin(angle),y,v+x*Math.sin(angle)+z*Math.cos(angle));
    const paint=0xc1c6a4;
    for(const x of [-.22,.22])for(const z of [-.19,.19])box(B,frame,x,.0,z,.024,z<0?.89:.44,.028,paint);
    box(B,frame,0,.43,0,.50,.048,.41,paint);
    for(const y of [.68,.80])box(B,frame,0,y,-.194,.48,.080,.036,paint);
  }
}
// Harvard Planning's two Grays elevations and the oblique Yard photograph
// locate the raised central pavilion, the interlocking granite quoins, and
// the paired inscribed tablets above the shield on the Old Yard front.
function graysFront(B,building,mesh,walls){
  const face=entranceFrame(walls,building.ring,13,.5);if(!face)return;
  masonryBands(B,mesh,[.61,4.14,8.15,12.06],0xb7b6a9);
  // Register both quoins to the forward plane. Sampling the ring at the
  // return could otherwise snap one set of stones onto the recessed wing.
  const pavilion=collectYardFaces(building,mesh).find(f=>f.nz<-.95&&f.bottom<1&&f.top>15.35);
  if(pavilion)for(const side of [-1,1]){
    const edge=(u,y,v)=>pavilion.at(side*pavilion.len/2+u,y,v);
    for(let j=0;j<35;j++){
      const y=.61+.437*j,w=j%2?.47:.72;
      box(B,edge,-side*w*.46,y,.067,w,.374,.20,j%3?0xaead9f:0xbdbbb0);
      box(B,edge,side*.055,y,-.12,.19,.374,j%2?.55:.37,0xa5a698);
    }
  }
  for(let j=0;j<21;j++){
    const u=(j-10)*.62;
    box(B,face,u,15.25,.11,.17,.34,.23,0x815a49);
    box(B,face,u,15.55,.11,.25,.10,.28,0x92735b);
  }
  function tablet(u,y,w,h,index){
    box(B,face,u,y-.025,.085,w+.048,h+.05,.15,0x908b7d);
    const a=face(u-w/2,y,.171),b=face(u+w/2,y,.171);
    const c=face(u+w/2,y+h,.171),d=face(u-w/2,y+h,.171);
    const left=(index+.013)/3,right=(index+.987)/3;
    B.tri('../dorms/grays-tablets',0xffffff,a,b,c,[left,0],[right,0],[right,1]);
    B.tri('../dorms/grays-tablets',0xffffff,a,c,d,[left,0],[right,1],[left,1]);
  }
  tablet(-2.01,13.53,1.38,.55,0);tablet(2.01,13.53,1.38,.55,1);
  tablet(0,7.07,.64,.85,2);
}
function details(B,building,mesh) {
  const profile=profiles[building.id];if(!profile||!mesh)return;
  const [name, , ,kind]=profile,walls=groundWalls(mesh);
  const doors=westernYardEntrances(building.id)||profile[4];
  addWestYardRoofWalk(B,building.id);
  if(name==='grays')graysFront(B,building,mesh,walls);
  if(name==='matthews'||name==='weld'){
    if(name==='matthews')for(const heading of [103,283])matthewsCourt(B,building,walls,heading);
    masonryBands(B,mesh,name==='matthews'?[.60,3.82,7.75,11.67,15.45]:[.80,3.82,7.72,11.57,15.22],0xba9d83);
    if(name==='weld')for(const face of collectYardFaces(building,mesh)){
      if(face.bottom>1||face.len<7.7)continue;
      if(Math.abs(face.nx)>.95&&face.top>19.5)gableDetails(B,face.at,name);
      if(Math.abs(face.nz)>.95&&face.top>16)gableDetails(B,(u,y,v)=>face.at(u*.83,y-3.38,v),name);
    }
  } else if(name==='hollis'||name==='stoughton'){
    // Hollis and Stoughton have different ridge heights in the Cambridge
    // survey. Keep the paired lights and rake aligned with the actual gable.
    for(const face of collectYardFaces(building,mesh)){
      if(face.nx>.95&&face.len>12&&face.top>15&&face.bottom<1)gableDetails(B,face.at,'georgian',face);
    }
  } else if(name==='apley'){
    masonryBands(B,mesh,[3.90,15.58,19.21],C.cream);
    for(const frac of [.022,.975]){
      const F=entranceFrame(walls,building.ring,294,frac);if(!F)continue;
      for(let y=4.14,i=0;y<19.22;y+=.48,i++)box(B,F,0,y,.10,i%2?.52:.78,.38,.23,C.cream);
    }
  }
  if(name==='matthews')return;
  for(const [angle,frac] of doors){
    // The surveyed west entrance at Thayer and Hollis's central east portal have their own full masonry models.
    if((name==='thayer'&&angle===283)||(name==='hollis'&&frac===.50))continue;
    const F=entranceFrame(walls,building.ring,angle,frac);if(!F)continue;
    const [x,,z]=F(0,0,0);if(!westYardPassageClear(building.id,x,z,3.1))continue;
    if(kind==='modern')modern(B,F);
    else if(['arcade','gothic','segment','thayer','greenough'].includes(kind))arched(B,F,kind);
    else if(['stone','hurlbut','pennypacker'].includes(kind))portico(B,F,kind);
    else classic(B,F,name==='straus'&&frac!==.482?'pilaster':kind,name==='hollis'&&frac===.259 ? .235 : 0);
    if(name==='wigglesworth')wigglesworthPorch(B,F);
    if(name==='weld')weldRails(B,F);
  }
}
export function addDormDetails(builder,building,mesh) {details(builder,building,mesh);}

// Shared survey frames and masonry primitives for the neighboring Yard elevations.
export {groundWalls,entranceFrame,drawPolygon,clipHeight,box,gable,shaft,archBand,moulding,stairs,fanlight,masonryBands};
