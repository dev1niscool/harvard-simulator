import {passages} from './passages.js';

// Axes and opening proportions read from Harvard Planning's exterior records,
// the Hollis HABS elevation and the two Matthews courtyard photographs.
// The Cambridge survey supplies the wall, setbacks, gable edges and roofline.
const oldYard = {
  '318-26': ['grays',14,'pressed-brick',0xffefe7],
  '318-12': ['hollis',103,'hollis-bond',0xfff9f4],
  '318-6': ['holworthy',193,'hollis-bond',0xffe5de],
  '318-11': ['lionel',104,'georgian-bond',0xfff5ec],
  '318-18': ['massachusetts',13,'georgian-bond',0xffeee5],
  '318-21': ['matthews',103,'pressed-brick',0xfcd3c6],
  '318-5': ['mower',104,'georgian-bond',0xfce8df],
  '318-7': ['stoughton',103,'hollis-bond',0xfbe7df],
  '318-20': ['straus',101,'georgian-bond',0xffefe7],
  '318-2': ['thayer',283,'pressed-brick',0xfff0d7],
  '318-22': ['weld',103,'pressed-brick',0xfacbc1],
  '318-36': ['wigglesworth',20,'georgian-bond',0xffede5],
  '318-32': ['wigglesworth',20,'georgian-bond',0xffede5],
};
// Fractions are measured in the projection used by the modeled entrance stairs.
const entrances={
  '318-26':[[13,.16,.50,.84]],'318-12':[[103,.259,.50,.746]],'318-6':[[193,.198,.510,.822]],
  '318-11':[[104,.217,.713]],'318-18':[[13,.215,.754],[193,.248,.787]],
  '318-21':[[103,.30,.70],[283,.258,.742]],'318-5':[[104,.220,.716]],
  '318-7':[[103,.22,.51,.80]],'318-20':[[101,.150,.372,.482,.593,.815]],
  '318-2':[[283,.51],[103,.49]],'318-22':[[103,.52],[283,.50]],
  '318-36':[[20,.13,.43,.74]],'318-32':[[20,.12,.38,.68,.90]],
};
for(const [id,groups] of Object.entries(entrances)){
  entrances[id]=groups.flatMap(([heading,...fractions])=>fractions.map(fraction=>[heading,fraction]));
}
export const westernYardEntrances=id=>entrances[id];

const material = name=>'../yard-west/'+name;
const tileSize={'georgian-bond':[.91,2.74],'hollis-bond':[1.13,3.38],'pressed-brick':[2.08,4.75]};
const cream=0xd9d4c1, pale=0xe6e1d3, granite=0xa39c8e, sandstone=0xc9b299;
const charcoal=0x4e4940;
const linear=n=>Array.from({length:n},(_,i)=>(i+1)/(n+1));
const axisDot=(f,d)=>f.nx*Math.sin(d*Math.PI/180)-f.nz*Math.cos(d*Math.PI/180);
// Convert an axis on an entire named elevation to a point on a setback face.
// Existing photo-registered porches and windows use this same orientation.
function ringAxis(b,f,heading,fraction){
  const a=heading*Math.PI/180, tx=-Math.cos(a), tz=-Math.sin(a);
  const projections=b.ring.map(([x,z])=>x*tx+z*tz);
  const min=Math.min(...projections),max=Math.max(...projections);
  return (min+(max-min)*fraction-f.x*tx-f.z*tz)/(f.tx*tx+f.tz*tz);
}
export function westYardPassageClear(id,x,z,radius=2.23){
  if(id!=='318-32'&&id!=='318-36')return true;
  const {court:[ax,az],nx,nz}=passages[id];
  return Math.abs((x-ax)*nz-(z-az)*nx)>radius;
}

// A moulding has a visible top, lip and end grains at oblique walking angles.
function strip(B,f,l,r,b,t,d,color){
  if(r-l<.025)return;
  const p=f.at;
  B.quad('solid',color,p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d));
  B.quad('solid',color,p(l,t,0),p(l,t,d),p(r,t,d),p(r,t,0));
  B.quad('solid',color,p(l,b,0),p(r,b,0),p(r,b,d),p(l,b,d));
  B.quad('solid',color,p(l,b,0),p(l,b,d),p(l,t,d),p(l,t,0));
  B.quad('solid',color,p(r,b,d),p(r,b,0),p(r,t,0),p(r,t,d));
}
function massachusettsClock(B,f){
  const p=f.at,w=3.43,bottom=9.34,top=bottom+w;
  strip(B,f,-2.00,2.00,bottom-.19,top+.13,.21,pale);
  strip(B,f,-2.10,2.10,bottom-.31,bottom-.15,.32,cream);
  B.quad(material('massachusetts-clock'),0xffffff,p(-w/2,bottom,.218),p(w/2,bottom,.218),
    p(w/2,top,.218),p(-w/2,top,.218),[0,0],[1,0],[1,1],[0,1]);
  for(const side of [-1,1]){
    const u=side*1.87;
    strip(B,f,u-.155,u+.155,bottom-.03,top+.08,.32,cream);
    for(const dx of [-.084,-.028,.028,.084])strip(B,f,u+dx-.010,u+dx+.010,bottom+.12,top-.13,.334,pale);
    strip(B,f,u-.21,u+.21,bottom-.065,bottom+.065,.37,pale);
    strip(B,f,u-.22,u+.22,top-.10,top+.10,.38,pale);
  }
  strip(B,f,-2.17,2.17,top+.13,top+.34,.41,cream);
  const y=top+.34,span=2.22,rise=.68;
  for(const d of [.04,.36])B.tri('solid',pale,p(-span,y,d),p(span,y,d),p(0,y+rise,d));
  for(const side of [-1,1]){
    B.quad('solid',cream,p(side*span,y,.03),p(0,y+rise,.03),p(0,y+rise,.47),p(side*span,y,.47));
    B.quad('solid',cream,p(side*span,y,.47),p(0,y+rise,.47),p(0,y+rise-.075,.47),p(side*span,y-.075,.47));
    for(let j=0;j<10;j++){
      const u=side*(j+.55)*span/10,h=y+rise*(1-Math.abs(u)/span)-.15;
      strip(B,f,u-.046,u+.046,h,h+.07,.438,cream);
    }
  }
}
function headStone(B,f,o,kind){
  const {u,y,h,w}=o,top=y+h,p=f.at,left=u-w/2,right=u+w/2;
  if(kind==='wood'){
    strip(B,f,left-.055,right+.055,top,top+.074,.068,cream);
    return;
  }
  if(kind==='stone'){
    const height=.20,edges=[0,.34,.66,1],colors=[sandstone,0xdeccab,0xc1aa8e];
    for(let i=0;i<3;i++){
      const a=edges[i],b=edges[i+1],x=left+w*a,x2=left+w*b;
      const xx=left-.095+(w+.19)*a,xx2=left-.095+(w+.19)*b;
      const t1=top+height+(i===1?.057:0);
      B.quad('solid',colors[i],p(x+.006,top,.073),p(x2-.006,top,.073),p(xx2-.006,t1,.073),p(xx+.006,t1,.073));
      B.quad('solid',colors[i],p(xx+.006,t1,.073),p(xx2-.006,t1,.073),p(xx2-.006,t1,0),p(xx+.006,t1,0));
    }
    return;
  }
  // Radial brick headers, individually visible on the Matthews and Grays close-ups.
  const rise=o.arch||.13,n=7,base=top-rise;
  const v=(i,d,riseAdd,out)=>{
    const a=i*Math.PI/n;
    return p(u+(w/2+out)*Math.cos(a),base+(rise+riseAdd)*Math.sin(a),d);
  };
  for(let i=0;i<n;i++){
    const lo=i+.019,hi=i+.981,color=i%3===0?0x894b36:0xa15c44;
    B.quad('solid',color,v(lo,.051,0,0),v(hi,.051,0,0),v(hi,.051,.141,.102),v(lo,.051,.141,.102));
    B.quad('solid',color,v(lo,.051,.141,.102),v(hi,.051,.141,.102),v(hi,0,.141,.102),v(lo,0,.141,.102));
  }
}
function rangesAt(f,y){
  const spans=[];
  for(const {tri} of f.parts){
    const xs=[];
    for(let i=0;i<3;i++){
      const a=tri[i],b=tri[(i+1)%3];
      if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
    }
    if(xs.length===2)spans.push([Math.min(...xs),Math.max(...xs)]);
  }
  spans.sort((a,b)=>a[0]-b[0]);const intervals=[];
  for(const [l,r] of spans){
    const last=intervals.at(-1);
    if(last&&last[1]+.018>=l)last[1]=Math.max(r,last[1]);
    else intervals.push([l,r]);
  }
  return intervals;
}


// The low courtyard ranges have individual survey dormer cheeks and fronts.
// Recess the sash within each measured head. Side cheeks remain clad in slate.
const dormerSills={'318-5':9.4,'318-11':7.8,'318-18':10.1,'318-20':10.4,'318-32':8.65,'318-36':7.55};
// Harvard Planning's Grays Hall 1–2 and Weld Hall 1–3 elevations show the
// projecting mansard bays and Weld's two glazed rooftop pavilions. The planes
// already exist in the city mesh. Cut their lights instead of adding roof boxes.
function southernDormer(f,weld){
  const {bottom,top,len}=f,height=top-bottom;
  const tower=weld&&top>23&&top<23.4&&len>5.4&&len<8.6;
  if(!tower){
    if(height<1.85||height>3.36)return null;
    if(weld){
      if(top<15||top>15.4||Math.abs(f.nx)<.94||len<1.55||len>3.2)return null;
    }else{
      if(bottom<12||bottom>15.86||top>18.3)return null;
      if(Math.abs(f.nz)<.94)return {wall:'slate',tint:0xb0a9a4,uv:[3.4,2.95],openings:[]};
      if(len<2||len>3.27)return null;
    }
  }
  const count=tower?Math.round(len/1.38):len>2.55?2:1;
  const pitch=(len-(tower?.30:.42))/count;
  const y=tower?top-2.59:bottom+.30,h=top-y-.345;
  const trim=tower?0x593f31:0x594c42,sash=tower?0xb4aaa0:0x928678;
  const openings=Array.from({length:count},(_,i)=>({
    u:(i+.5-count/2)*pitch,y,w:pitch-.12,h,depth:.185,cols:2,rows:tower?4:3,
    jamb:.074,bar:.035,trim,sashTint:sash,glass:material('sash-glass-0'),glassTint:0xc7d1d0
  }));
  return {wall:tower?material('pressed-brick'):'solid',tint:tower?0xffceb9:0x726559,
    uv:tileSize['pressed-brick'],openings,decorate(B,f){
      const ledge=(extra,b,t,d,c)=>strip(B,f,-len/2-extra,len/2+extra,b,t,d,c);
      ledge(.03,y-.136,y,.113,trim);
      ledge(.075,top-.34,top-.16,.173,trim);
      ledge(.16,top-.163,top-.06,.284,0x8b7665);
      ledge(.19,top-.059,top+.012,.31,0x4f4942);
      if(tower){
        ledge(.08,y-.21,y-.14,.172,sandstone);
        for(let i=0;i<=count;i++){
          const u=(i-count/2)*pitch;
          strip(B,f,u-.065,u+.065,y,y+h,.105,trim);
        }
      }
    }};
}
// The exposed roof overhangs in Harvard Planning's dormitory photographs
// have different depths and colours. Follow each wall return separately.
// Each profile gives the height of the frieze, the projection and the
// colours of the fascia, shadow line and downpipe.
const eaves={
  holworthy:[.67,.64,0x797365,0x4f473a,0x58483c],
  hollis:[.28,.45,pale,0xb4aa92,0x524438],
  stoughton:[.31,.47,pale,0xa99e85,0x514535],
  thayer:[.93,.89,0x816a4f,0x483a2d,0x523f2d],
  lionel:[.235,.316,cream,0xb6ab94,0x55483e],
  mower:[.245,.322,cream,0xb6ab94,0x55483e],
  massachusetts:[.26,.351,pale,0xb3ab96,0x413b34],
  matthews:[.52,.39,0xb0a28d,0x786353,0x504437],
  straus:[.42,.54,pale,0xb7aa94,0x504437]
};

function rake(B,f,u,y,x,h,d,w,c) {
  const p=f.at;
  B.quad('solid',c,p(u,y,d),p(x,h,d),p(x,h+w,d),p(u,y+w,d));
  B.quad('solid',c,p(u,y+w,d),p(x,h+w,d),p(x,h+w,0),p(u,y+w,0));
  B.quad('solid',c,p(u,y,0),p(x,h,0),p(x,h,d),p(u,y,d));
}
function finishEave(B,f,name,long,eave,openings,keepouts){
  const spec=eaves[name];
  if(!spec||f.len<2.8)return;
  // Massachusetts and the two small mansard dormitories have raking
  // returns, with no deep horizontal overhang across their end windows.
  if(!long&&['mower','lionel','massachusetts','matthews'].includes(name)){
    if(name==='massachusetts'){
      for(const s of [-1,1]){
        rake(B,f,s*6.59,9.05,s*3.34,12.67,.104,.121,cream);
        rake(B,f,s*3.34,12.67,0,13.93,.10,.114,cream);
      }
    }
    return;
  }
  const [height,depth,paint,shadow,pipe]=spec;
  const e=name==='matthews'?15.5:name==='holworthy'?13.96:
    name==='hollis'?12.36:name==='stoughton'?12.49:eave;
  if(e>f.top+.05)return;
  const l=-f.len*.5,r=-l;
  const enriched=['hollis','stoughton','holworthy','thayer','straus'].includes(name);
  strip(B,f,l,r,e-height,e-height*.89,depth*.51,shadow);
  strip(B,f,l,r,e-height*.89,e-height*.38,depth*.30,paint);
  strip(B,f,l-.06,r+.06,e-height*.38,e-height*.27,depth*.76,shadow);
  strip(B,f,l-.10,r+.10,e-height*.27,e+.03,depth,paint);
  strip(B,f,l-.12,r+.12,e+.03,e+.087,depth+.036,name==='thayer'?0x57483b:shadow);
  if(enriched){
    const n=Math.round(f.len/(name==='thayer'?.76:.53));
    for(let i=0;i<n;i++){
      const u=l+(i+.5)*f.len/n,dx=name==='thayer'?.11:.068;
      const low=e-height*.86,high=e-height*.34,a=depth*.43,b=depth*.85;
      const p=f.at;
      B.quad('solid',paint,p(u-dx,low,a),p(u+dx,low,a),p(u+dx,high,b),p(u-dx,high,b));
      for(const edge of [u-dx,u+dx])B.quad('solid',shadow,p(edge,low,a),p(edge,high,b),p(edge,high,.06),p(edge,low,.06));
    }
  }
  // Avoid placing mechanical details over the surveyed sash or entry heads.
  const centralGable=(name==='hollis'||name==='stoughton')&&f.top>14;
  if(long&&!centralGable&&f.len>(name==='thayer'?10:7.1))for(const s of [-1,1]){
    const u=s*(r-.235);
    if(keepouts.some(([a,b])=>u>=a-.28&&u<=b+.28))continue;
    if(openings.some(o=>Math.abs(u-o.u)<o.w*.5+.103))continue;
    strip(B,f,u-.056,u+.056,.31,e-height,.148,pipe);
    strip(B,f,u-.033,u+.006,.32,e-height,.155,0x786958);
    strip(B,f,u-.103,u+.103,e-height-.24,e-height,.204,pipe);
    for(let y=.57;y<e-height-.35;y+=3.06)strip(B,f,u-.085,u+.085,y,y+.058,.181,pipe);
  }
  if(name==='straus'&&long){
    for(const [a,b] of rangesAt(f,f.top-.34)){
      const center=(a+b)*.5;
      for(const s of [-1,1]){
        rake(B,f,center+s*5.52,9.936,center,13.75,.20,.16,cream);
        rake(B,f,center+s*5.52,10.10,center,13.91,.302,.095,pale);
      }
    }
  }
  if(name==='matthews'&&f.top>21){
    for(const side of [-1,1]){
      rake(B,f,side*r,15.49,0,f.top-.13,.20,.148,sandstone);
      rake(B,f,side*r,15.63,0,f.top+.01,.315,.10,0x867d6e);
    }
  }
}
function dormerTrim(B,f,id){
  const half=f.len*.5;
  strip(B,f,-half-.06,half+.06,f.top-.065,f.top+.02,.143,pale);
  if(!['318-5','318-11','318-18','318-20'].includes(id))return;
  strip(B,f,-half-.049,half+.049,f.bottom-.037,f.bottom+.057,.132,cream);
  for(const side of [-1,1]){
    const u=side*(half-.056);
    strip(B,f,u-.052,u+.052,f.bottom+.057,f.top-.061,.086,pale);
  }
  if(id==='318-5'||id==='318-20'){
    const h=f.top+.024,peak=h+.265;
    B.tri('solid',0xb8b09b,f.at(-half,h,.11),f.at(half,h,.11),f.at(0,peak,.11));
    for(const s of [-1,1])rake(B,f,s*(half+.058),h,0,peak,.177,.072,pale);
  }else strip(B,f,-half-.081,half+.081,f.top+.021,f.top+.087,.174,0x9e9a87);
}

// Between the two towers, the survey represents the attic as a single
// uninterrupted roof slope. Seat Weld's paired dormers on this slope,
// returning the side cheeks to the measured break at 18.2 m.
function weldAttic(B,f){
  const dark=0x544339,y=f.top+.48,head=18.02,at=f.at;
  const back=f.nx>0?-2.26:-2.79;
  for(const u of [-4.18,-1.39,1.39,4.18]){
    const l=u-1.1,r=u+1.1;
    for(const x of [l,r]){
      B.quad('slate',0xb2a89a,at(x,f.top,.01),at(x,head,.01),at(x,head,back),at(x,f.top,back));
    }
    B.quad('slate',0x958a7c,at(l,head,back),at(r,head,back),at(r,head,.20),at(l,head,.20));
    B.quad('solid',dark,at(l,f.top,.015),at(r,f.top,.015),at(r,head,.015),at(l,head,.015));
    for(const x of [u-.469,u+.469]){
      const mat=material('sash-glass-0');
      B.quad(B.yardPane?.(f,{u:x,y},mat)||mat,0xbcc5c3,at(x-.42,y,.032),at(x+.42,y,.032),
        at(x+.42,head-.17,.032),at(x-.42,head-.17,.032));
      strip(B,f,x-.018,x+.018,y,head-.17,.054,0x907862);
      strip(B,f,x-.43,x+.43,y+.71,y+.77,.062,0x95775d);
    }
    strip(B,f,l-.06,r+.06,y-.11,y,.16,0x83644f);
    strip(B,f,l-.11,r+.11,head-.14,head,.226,0x655749);
  }
}
function dormerFace(b,f,frontHeading){
  if(b.id==='318-22'||b.id==='318-26')return southernDormer(f,b.id==='318-22');
  const sill=dormerSills[b.id],height=f.top-f.bottom;
  if(sill===undefined||Math.abs(f.bottom-sill)>.59||height<.85||height>2.06||f.len<.63||f.len>1.94)return null;
  const a=frontHeading*Math.PI/180,nx=Math.sin(a),nz=-Math.cos(a);
  const v=f.x*nx+f.z*nz,ds=b.ring.map(([x,z])=>x*nx+z*nz);
  if(Math.min(Math.abs(v-Math.min(...ds)),Math.abs(v-Math.max(...ds)))>3.1)return null;
  if(Math.abs(axisDot(f,frontHeading))<.97)return {wall:'slate',tint:0xb4b2ae,uv:[4.1,3.5],openings:[]};
  const w=f.len*.77,h=height-.22;
  return {wall:'solid',tint:cream,openings:[{u:0,y:f.bottom+.09,w,h,depth:.11,jamb:.046,cols:2,rows:3,
    bar:.025,trim:pale,glass:material('sash-glass-0'),glassTint:0xbfc8c4}],
    decorate(B,face){dormerTrim(B,face,b.id);}};
}

export function westernYardFace(building,face){
  const profile=oldYard[building.id];
  if(!profile||face.top<2.9)return null;
  if(face.bottom>1.5)return dormerFace(building,face,profile[1]);
  const [name,frontHeading,brick,tint]=profile;
  const dot=axisDot(face,frontHeading),long=Math.abs(dot)>.93;
  const heading=dot>0?frontHeading:(frontHeading+180)%360;
  const openings=[],hoods=[],bands=[],keepouts=[];
  let gableDoor=null;
  const faceU=t=>(t-.5)*face.len;
  const elevation=t=>ringAxis(building,face,heading,t);
  let trim=cream,cols=3,rows=6,width=1.12,depth=.195,head='wood',eave=0;
  let floorRows=[],axes=[],at=faceU;
  let pick=(a,i,j)=>({});  // Overrides for split, tripartite and attic lights.
  const portal=(u,half=1.03)=>keepouts.push([u-half,u+half]);
  // Handcrafted doorways, including their mapped stairs, are built by yard-upgrades.
  for(const [bearing,t] of westernYardEntrances(building.id)){
    if(axisDot(face,bearing)<.92)continue;
    portal(ringAxis(building,face,bearing,1-t),name==='weld'?2.53:name==='matthews'?1.85:1.07);
  }
  function add(u,y,w,h,opts={}){
    // One frame at the Hollis pavilion return straddles the change of plane
    // in the photograph. Seat both jambs on the wing, 24 cm off the image axis.
    if((name==='hollis'||name==='stoughton')&&long&&Math.abs(u)<face.len/2){
      u=Math.max(-face.len/2+w/2+.059,Math.min(face.len/2-w/2-.059,u));
    }
    const left=u-w/2,right=u+w/2;
    if(left< -face.len/2+.055||right>face.len/2-.055||y+h>face.top-.08)return;
    if(![left,right].every(edge=>face.contains(edge,y+.025)&&face.contains(edge,y+h-(opts.arch||0)-.025)))return;
    if(!face.contains(u,y+h-.025))return;
    if(y<3.6&&!opts.door){
      if(keepouts.some(([l,r])=>left<r&&right>l))return;
      const [x,,z]=face.at(u,y);
      if(!westYardPassageClear(building.id,x,z,2.04+w/2))return;
    }
    // Some CityGIS returns consist of two sides of the same projecting bay.
    if(openings.some(o=>Math.abs(o.u-u)<(o.w+w)*.5-.01&&o.y<y+h-.01&&y<o.y+o.h-.01))return;
    // Do not force the same blind and foliage into every room on a floor.
    const sample=Math.abs(Math.round((face.x+u*face.tx)*17+(face.z+u*face.tz)*7.7+y*13))%10;
    const o={u,y,w,h,depth,trim,cols,rows,glass:material('sash-glass-'+(sample<2?2:sample<6?0:1)),
      glassTint:sample<2?0xcdc6b8:0xc2c9c7,bar:.029,jamb:.061,...opts};
    openings.push(o);
    if(!o.door&&o.sash!==false&&o.head!==false)hoods.push([o,o.head||head]);
  }
  if(name==='hollis'||name==='stoughton'){
    floorRows=[[.65,2.28],[3.84,2.21],[6.98,2.21],[10.06,1.54]];
    width=1.20;eave=12.18;
    if(long){
      at=elevation;axes=[.092,.17,.259,.344,.417,.5,.583,.66,.746,.83,.915];
      pick=(a,i,j)=>i===5?{offsets:[-.335,.335],w:.43,cols:1,rows:j===3?4:6}:{rows:j===3?4:6};
    }else axes=[.156,.383,.618,.845];
    bands.push([0,.49,.045,granite],[3.26,.09,.072,0x975e4a],[6.48,.09,.072,0x975e4a],[9.62,.09,.072,0x975e4a]);
  } else if(name==='holworthy'){
    floorRows=[[.96,2.15],[4.25,2.14],[7.52,2.08],[10.92,1.58]];
    axes=long?linear(15):[.5];width=1.20;eave=13.60;
    bands.push([0,.64,.053,0xb2ada0]);
  } else if(name==='lionel'||name==='mower'){
    eave=name==='mower'?8.43:6.88;
    floorRows=name==='mower'?[[1.14,2.18],[4.92,2.19]]:[[.97,1.93],[4.11,1.86]];
    axes=long?linear(11):[.24,.76];width=1.13;
    bands.push([eave*.49,.14,.092,0x875842]);
  } else if(name==='massachusetts'){
    eave=9.02;floorRows=[[.83,1.88],[3.92,1.84],[6.83,1.63]];
    axes=long?linear(12):[.175,.39,.61,.825];width=long?.98:1.14;
    if(!long){
      floorRows.push([9.51,1.36]);
      if(axisDot(face,283)>.95)pick=(a,i,j)=>j===3?{offsets:i===0?[.79]:i===3?[-.79]:[],w:.95,rows:4}:{};
      if(axisDot(face,103)>.95){
        const u=faceU(.61);portal(u);
        add(u,.09,1.53,2.57,{door:true,glass:'solid',glassTint:0x253129,trim:pale,sash:false,depth:.27});
        gableDoor=u;
      }
    }
    bands.push([3.03,.075,.059,0x8e624f],[6.04,.075,.059,0x8e624f]);
  } else if(name==='straus'){
    eave=9.93;floorRows=[[.85,2.15],[4.01,2.10],[7.25,1.65]];
    axes=long?linear(17):[.24,.76];width=1.04;
    // The center run alternates single sash and three-light assemblies. The
    // end pavilions carry single lights under attic pediments, even at ground.
    if(long)pick=(a,i,j)=>i>=5&&i<=11&&i%2===1?
      {offsets:[-.85,0,.85],widths:[.43,1.08,.43],colCounts:[1,3,1],rows:j===2?4:6}:{};
    if(long){
      for(const [l,r] of rangesAt(face,face.top-.34)){
        const center=(l+r)/2;
        add(center,10.83,1.01,1.51,{cols:2,rows:4});
        for(const side of [-1,1])add(center+side*2.28,10.84,.60,.69,{oval:true,sash:true,cols:2,rows:2,head:false,depth:.15,jamb:.071});
      }
    }
    bands.push([3.29,.12,.074,0x8b563f],[6.51,.12,.074,0x8b563f]);
  }else if(name==='grays'){
    bands.push([.005,.61,.065,granite]);
    floorRows=[[1.0,2.60],[4.63,2.74],[8.61,2.59]];
    if(face.top>15.35&&long)floorRows.push([12.56,2.50]);
    depth=.235;trim=charcoal;head='brick';cols=2;rows=4;width=1.03;
    if(long){
      at=elevation;axes=[1/6,.5,5/6].flatMap(c=>[-.108,-.078,0,.078,.108].map(x=>c+x));
      pick=(a,i)=>({arch:.17,w:i%5===2?1.02:.91});
    }else if(face.len>6){axes=[.34,.68];pick=()=>({arch:.18});}
  }else if(name==='matthews'){
    depth=.245;trim=0x534537;head='brick';cols=2;rows=3;width=.87;
    floorRows=[[.98,2.0],[4.82,2.18],[8.80,2.11],[12.35,2.12]];
    if(long){
      at=elevation;
      const east=dot>0;
      const left=east?[99,115,166,181,218,244,265,280,295,320,338].map(x=>x/692):
        [.142,.168,.235,.258,.315,.356,.383,.400,.421,.453,.485];
      axes=[...left,...left.map(x=>1-x)];
      pick=(a,i,j)=>({w:.79,arch:j===1?.27:j===3?.21:.15});
    }else if(face.len>7){
      // The gable ends are sparse compared with the clustered main elevations.
      axes=[.29,.71];pick=()=>({offsets:[-.53,.53],w:.78,arch:.20});
    }
  } else if(name==='weld'){
    bands.push([.01,.8,.076,granite],[.86,.092,.16,0xbbab96]);
    depth=.235;trim=0x4e4236;head='stone';cols=2;rows=3;width=.93;
    floorRows=[[1.28,2.38],[5.05,2.40],[8.85,2.35]];
    if(face.top>14.9)floorRows.push([12.53,2.13]);
    if(long&&face.len>10){
      axes=[.13,.275,.50,.725,.87];pick=(a,i,j)=>({w:i===2?.96:.83,arch:j===0?.12:0});
    }else if(long&&face.len>7.8){
      axes=[.18,.40,.69,.85];pick=(a,i,j)=>({w:i<2?.83:.96,arch:j===0?.12:0});
    }else if(long){axes=[.31,.47,.77];pick=()=>({w:.85});}
    else if(face.len>7){axes=[.18,.5,.82];pick=()=>({offsets:[-.58,.58],w:.85});}
  } else if(name==='thayer'){
    depth=.225;trim=0x746a54;cols=2;rows=3;width=1.21;head='stone';
    floorRows=[[1.0,2.38],[4.79,2.34],[8.57,2.30],[12.35,2.23]];
    if(face.top>19)floorRows.push([16.26,2.20]);
    eave=face.top-.18;
    if(long&&face.len>18)axes=linear(7);
    else if(long&&face.len>11)axes=linear(5);
    else if(long&&face.len>5)axes=[.17,.43,.58,.84];
    else if(!long&&face.len>6)axes=[.27,.50,.73];
    bands.push([0,.70,.065,granite],...[4.05,7.89,11.72,15.56].map(y=>[y,.114,.092,sandstone]));
  } else {
    eave=building.id==='318-36'?7.02:8.20;
    const upper=eave*.59;
    floorRows=[[.92,eave*.278],[upper,eave*.270]];
    if(long&&face.len>4.7){
      const n=Math.round(face.len/2.85);
      axes=Array.from({length:n},(_,i)=>(i+.5)/n);
    }else if(face.len>8){axes=[.24,.76];}
    width=1.15;bands.push([eave*.50,.18,.090,0x875543]);
  }
  // A basement course belongs to the building, and terminates at each entrance.
  for(let j=0;j<floorRows.length;j++)for(let i=0;i<axes.length;i++){
    const [y,h]=floorRows[j],a=axes[i],u=at(a),spec=pick(a,i,j);
    for(const [k,offset] of (spec.offsets||[0]).entries()){
      add(u+offset,y,spec.widths?.[k]||spec.w||width,h,{arch:spec.arch||0,cols:spec.colCounts?.[k]||spec.cols||cols,rows:spec.rows||rows});
    }
  }
  if(name==='holworthy'||name==='thayer'||name==='weld'||name==='grays'){
    const lowest=openings.filter(o=>o.y<1.5&&!o.door);
    for(const o of lowest){
      if(name==='weld'&&o.w<.85)continue;
      add(o.u,.15,Math.min(o.w,.90),.34,{sash:false,glass:material('sash-glass-2'),glassTint:0x6e706b,
        head:false,trim:granite,depth:.145,sill:false});
    }
  }
  const ornamentedCornice=['holworthy','hollis','stoughton','straus','wigglesworth','thayer'].includes(name);
  return {wall:material(brick),tint,uv:tileSize[brick],openings,decorate(B,f){
    if(name==='massachusetts'&&axisDot(f,283)>.95&&f.len>10)massachusettsClock(B,f);
    if(gableDoor!==null){
      const u=gableDoor,p=f.at;
      // The late Georgian door is square-headed. A shallow four-light transom
      // fits below its pale lintel. The dark dedication tablet is one bay east.
      B.quad('solid',0x63716b,p(u-.67,2.27,-.19),p(u+.67,2.27,-.19),p(u+.67,2.56,-.19),p(u-.67,2.56,-.19));
      for(const x of [-.335,0,.335])B.quad('solid',pale,p(u+x-.021,2.27,-.164),p(u+x+.021,2.27,-.164),p(u+x+.021,2.56,-.164),p(u+x-.021,2.56,-.164));
      strip(B,f,u-.72,u+.72,2.21,2.28,.047,pale);
      strip(B,f,u-.90,u+.90,2.64,2.75,.115,pale);
      for(const side of [-1,1]){
        const axis=u+side*.349;
        for(const y of [.25,.95,1.65]){
          strip(B,f,axis-.267,axis+.267,y,y+.488,-.206,0x303a33);
          strip(B,f,axis-.226,axis+.226,y+.045,y+.447,-.181,0x233027);
        }
      }
      strip(B,f,u-.033,u+.033,.19,2.20,-.125,0x18241f);
      strip(B,f,u+.068,u+.112,1.03,1.164,-.073,0x997445);
      const plaque=faceU(.943);
      strip(B,f,plaque-.31,plaque+.31,1.52,2.72,.066,0x514e41);
      B.quad(material('massachusetts-tablet'),0xffffff,p(plaque-.28,1.55,.069),p(plaque+.28,1.55,.069),p(plaque+.28,2.68,.069),p(plaque-.28,2.68,.069),
        [0,0],[1,0],[1,1],[0,1]);
    }
    const interrupts=[...keepouts];
    if(name==='wigglesworth'){
      const [ax,az]=passages[building.id].court;
      const u=(ax-f.x)*f.tx+(az-f.z)*f.tz;
      interrupts.push([u-2.4,u+2.4]);
      // Dark downpipes between the white sashes in the north elevation.
      if(long&&f.len>17){
        const step=f.len/axes.length;
        for(let i=2;i<axes.length;i+=4){
          const x=-f.len/2+i*step;
          if(interrupts.some(([l,r])=>x>l-.24&&x<r+.24))continue;
          strip(B,f,x-.051,x+.051,.265,eave-.18,.147,0x383835);
          for(const h of [.32,2.33,eave*.5,eave-.59])strip(B,f,x-.093,x+.093,h,h+.062,.166,0x292a29);
          strip(B,f,x-.093,x+.093,eave-.42,eave-.16,.192,0x3b3a36);
        }
      }
    }
    if(name==='weld'&&long&&f.len>11&&f.len<12.5&&f.top>15&&f.top<16)weldAttic(B,f);
    for(const [y,h,d,color] of bands){
      // Explicit windows in the granite plinth remain open beneath the water table.
      const inside=openings.filter(o=>o.y<y+h&&o.y+o.h>y);
      const levels=[...new Set([y,...inside.flatMap(o=>[o.y,o.y+o.h]).filter(v=>v>y&&v<y+h),y+h])].sort((a,b)=>a-b);
      for(let j=1;j<levels.length;j++){
        const low=levels[j-1],high=levels[j],mid=(low+high)*.5;
        const blocked=[...(mid<3.4?interrupts:[]),...inside.filter(o=>o.y<mid&&o.y+o.h>mid).map(o=>[o.u-o.w/2-.006,o.u+o.w/2+.006])];
        for(const [l,r] of rangesAt(f,mid)){
          let pieces=[[l,r]];
          for(const [a,b] of blocked)pieces=pieces.flatMap(([v,w])=>b<=v||a>=w?[[v,w]]:[[v,Math.min(a,w)],[Math.max(b,v),w]].filter(([x,z])=>z>x));
          for(const [a,b] of pieces)strip(B,f,a,b,low,high,d,color);
        }
      }
    }
    if(eaves[name])finishEave(B,f,name,long,eave,openings,keepouts);
    else if(eave&&face.len>2){
      for(const [a,b] of rangesAt(f,eave-.14)){
        const c=name==='thayer'?0x745d46:cream;
        strip(B,f,a,b,eave-.15,eave-.066,.108,c);
        strip(B,f,a,b,eave-.066,eave+.012,.205,c);
        if(ornamentedCornice){
          const n=Math.floor((b-a)/(name==='thayer'?.61:.48));
          for(let i=0;i<n;i++){
            const u=a+(i+.5)*(b-a)/n;
            const p=f.at;
            // Extruded corbels cast their own shadows under the returned lip.
            const left=u-.059,right=u+.059,base=eave-.25,top=eave-.139;
            B.quad('solid',c,p(left,base,.064),p(right,base,.064),p(right,top,.161),p(left,top,.161));
            B.tri('solid',c,p(left,base,.064),p(left,top,.064),p(left,top,.161));
            B.tri('solid',c,p(right,base,.064),p(right,top,.161),p(right,top,.064));
          }
        }
      }
    }
    for(const [o,kind] of hoods){
      headStone(B,f,o,kind);
      if(name==='thayer'){
        // Distinctive oversized dressed blocks on each side of the attic
        // lights, visible in the Oxford Street and quadrangle photographs.
        if(o.y>15)for(const side of [-1,1]){
          const x=o.u+side*(o.w/2+.113);
          for(let j=0;j<6;j++){
            const y=o.y+o.h*j/6,w=j%2?.085:.115;
            strip(B,f,x-w,x+w,y,y+o.h/6-.021,.065,0xbca487);
          }
        }
        strip(B,f,o.u-o.w*.61,o.u+o.w*.61,o.y-.115,o.y,.133,sandstone);
      }
      if(name==='matthews'&&o.arch){
        strip(B,f,o.u-o.w*.62,o.u+o.w*.62,o.y-.102,o.y,.17,0xad9176);
        if(o.y>4&&o.y<6){
          for(const side of [-1,1])rake(B,f,o.u+side*.5,o.y+o.h-o.arch,o.u,o.y+o.h+.16,.113,.075,0x884934);
        }
      }
      if(o.rows%2===0){
        const y=o.y+o.h*.5,half=(o.w-2*o.jamb)*.5,d=-o.depth+.036;
        B.quad('solid',o.trim,f.at(o.u-half,y-.027,d),f.at(o.u+half,y-.027,d),f.at(o.u+half,y+.027,d),f.at(o.u-half,y+.027,d));
      }
    }
  }};
}

// Terrace railings at the break in the gambrel of Massachusetts Hall and around
// the narrow flat ridge of Straus. Endpoints are vertices of the surveyed roofs.
const roofWalks={
  '318-18':{y:12.70,rails:[
    [[-119.00,-389.71],[-91.51,-383.20]],[[-120.61,-383.32],[-93.13,-376.82]]]},
  '318-20':{y:13.89,rails:[
    [[-136.60,-330.32],[-129.27,-368.85]],[[-134.00,-329.82],[-126.67,-368.35]]]},
};
export function addWestYardRoofWalk(B,id){
  const terrace=roofWalks[id];
  if(!terrace)return;
  const {y,rails:[a,b]}=terrace;
  for(const [[x,z],[xx,zz]] of [a,b,[a[0],b[0]],[a[1],b[1]]]){
    const len=Math.hypot(xx-x,zz-z),tx=(xx-x)/len,tz=(zz-z)/len;
    const f={at:(u,h,d=0)=>[x+u*tx-tz*d,h,z+u*tz+tx*d]};
    strip(B,f,0,len,y+.04,y+.135,.092,cream);
    strip(B,f,-.04,len+.04,y+.699,y+.786,.112,pale);
    const panels=Math.max(1,Math.round(len/2.28)),gap=len/panels/7;
    for(let i=0;i<=panels*7;i++){
      const center=i*gap,post=i%7===0,w=post?.090:.035,d=post?.10:.061;
      const base=y+.112,top=y+(post?.818:.705);
      B.quad('solid',cream,f.at(center-w/2,base,d),f.at(center+w/2,base,d),f.at(center+w/2,top,d),f.at(center-w/2,top,d));
      B.quad('solid',cream,f.at(center-w/2,base,0),f.at(center-w/2,base,d),f.at(center-w/2,top,d),f.at(center-w/2,top,0));
      if(post)strip(B,f,center-.064,center+.064,top-.016,top+.052,.113,pale);
    }
  }
}
