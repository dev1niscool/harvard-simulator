import {cutMatherFacade,drawMatherEntry,drawEntryBooth} from './mather-entry.js';
import {addMatherTower,addMatherWings,matherCourtEdges} from './mather-complex.js';
import { addEastHouseDetails } from './house-east-refinements.js';
import { leverettLanding, leverettSteps } from './passages.js';
import { createElevationBatch, elevationFrame } from './house-upgrades.js';

const materialRoot = new URL('../assets/river-east-fronts/', import.meta.url);
const groupName = 'Five river House elevations';

export function addRiverEastFronts(THREE, scene, world) {
  const batch = createElevationBatch(THREE, scene, materialRoot, groupName);
  const footprints = new Set(world.buildings.filter(b=>b.ring?.length).map(b=>b.id));
  for (const [house, id, draw] of [
    ['mather','513-4',B=>addMatherTower(B,elevationFrame)],
    ['adams','389-15',claverly], ['leverett','498-3',library], ['mather','513-3',matherCourt],
    ['quincy','438-6',stoneHall], ['lowell','424-3',lowellCourt]
  ]) {
    if(!footprints.has(id))continue;
    batch.setHouse(house);
    if(id==='513-3'){
      batch.withCut(cutMatherFacade,()=>draw(batch,world));
      drawMatherEntry(batch,elevationFrame);
      const booth=world.buildings.find(b=>b.id==='999-398');
      if(booth)drawEntryBooth(batch,elevationFrame,booth.ring);
    }else draw(batch,world);
  }
  batch.finish();
  addEastHouseDetails(THREE, scene, world);
  const group=scene.getObjectByName(groupName);
  group.userData.webAnchor=true;
  const evening=group.children.filter(m=>m.name.endsWith('/night-pane'));
  for(const mesh of evening){
    mesh.userData.noPlayerCollision=true;
    mesh.material.emissive.set(0xd5a174);
    mesh.material.emissiveMap=mesh.material.map;
    mesh.material.emissiveIntensity=.67;
    mesh.visible=!!scene.userData.dusk;
  }
  const previous=scene.userData.setWindowDusk;
  scene.userData.setWindowDusk=value=>{
    previous?.(value);
    for(const mesh of evening)mesh.visible=value;
  };
}

const limestone = 0xd0c0a4, ivory = 0xe2d5b8, iron = 0x303331;
const stone = 0xb5afa2, redBrick = 0x945747;

function strip(B, f, a, b, width, front, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = width/(2*Math.hypot(dx,dy));
  const px = -dy*k, py = dx*k;
  B.quad('solid',color,f.at(a[0]-px,a[1]-py,front),f.at(b[0]-px,b[1]-py,front),
    f.at(b[0]+px,b[1]+py,front),f.at(a[0]+px,a[1]+py,front));
}

function arch(B, f, u, spring, radius, width, depth, projection, color, n=24) {
  for (let i=0;i<n;i++) {
    const a=Math.PI*i/n,b=Math.PI*(i+1)/n;
    const p=(angle,r,d)=>f.at(u+Math.cos(angle)*r,spring+Math.sin(angle)*r,d);
    B.quad('solid',color,p(a,radius,depth+projection),p(a,radius+width,depth+projection),
      p(b,radius+width,depth+projection),p(b,radius,depth+projection));
    B.quad('solid',color,p(a,radius,depth),p(a,radius,depth+projection),p(b,radius,depth+projection),p(b,radius,depth));
    B.quad('solid',color,p(a,radius+width,depth+projection),p(a,radius+width,depth),
      p(b,radius+width,depth),p(b,radius+width,depth+projection));
  }
}

// The photos are registered to the flat portion of each measured elevation.
// Only the masonry remains at the front plane. The glazing is physically set
// back and the tunnel is subtracted all the way to the survey shell's opening.
function photographicWall(B,f,texture,w,h,d,windows,opening) {
  const uv=(x,y)=>[x/w+.5,y/h];
  const face=(l,r,lb,rb,top,depth)=>{
    if(top<=Math.max(lb,rb)+.0001)return;
    B.tri(texture,0xffffff,[f.at(l,lb,depth),f.at(r,rb,depth),f.at(l,top,depth)],[uv(l,lb),uv(r,rb),uv(l,top)]);
    B.tri(texture,0xffffff,[f.at(r,rb,depth),f.at(r,top,depth),f.at(l,top,depth)],[uv(r,rb),uv(r,top),uv(l,top)]);
  };
  const cuts=new Set([-w/2,w/2]);
  for(const p of windows){cuts.add(p.x-p.w/2);cuts.add(p.x+p.w/2)}
  if(opening)for(let i=0;i<=32;i++)cuts.add(opening.r*Math.cos(Math.PI*i/32));
  const xs=[...cuts].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++){
    const l=xs[i-1],r=xs[i],center=(r+l)/2;
    if(r-l<.0001)continue;
    let lb=0,rb=0;
    if(opening&&Math.abs(center)<opening.r) {
      const y=x=>opening.spring+Math.sqrt(Math.max(0,opening.r**2-x**2));
      lb=y(l);rb=y(r);
    }
    for(const p of windows.filter(p=>Math.abs(center-p.x)<p.w/2).sort((a,b)=>a.y-b.y)){
      face(l,r,lb,rb,p.y,d);lb=rb=p.y+p.h;
    }
    face(l,r,lb,rb,h,d);
  }
  for(const p of windows){
    const l=p.x-p.w/2,r=p.x+p.w/2,b=p.y,t=b+p.h,back=d-p.inset;
    face(l,r,b,b,t,back);
    const dark=p.reveal||0x817b6f;
    B.quad('solid',dark,f.at(l,b,back),f.at(l,b,d),f.at(l,t,d),f.at(l,t,back));
    B.quad('solid',dark,f.at(r,b,d),f.at(r,b,back),f.at(r,t,back),f.at(r,t,d));
    B.quad('solid',dark,f.at(l,t,d),f.at(r,t,d),f.at(r,t,back),f.at(l,t,back));
    B.block(f,p.x,b-.041,(d+back)/2,p.w+.09,.065,d-back+.14,p.sill||stone);
  }
}

function rect(x,y,w,h,inset,faceW,faceH) {
  const left=Math.max(.001,x-w/2),right=Math.min(.999,x+w/2);
  return {x:((left+right)/2-.5)*faceW,y:(1-y-h/2)*faceH,w:(right-left)*faceW,h:h*faceH,inset};
}
function cornice(B,f,w,y,d,palette) {
  const [base,light]=palette;
  B.block(f,0,y,d,w,.16,.32,base);
  B.block(f,0,y+.24,d+.04,w+.10,.14,.41,light);
  const count=Math.max(5,Math.round(w/.46));
  B.fine(()=>{
    for(let i=0;i<count;i++)B.block(f,(i+.5-count/2)*w/count,y+.15,d+.17,.15,.13,.17,base);
  });
}

function claverly(B,world) {
  const b=world.buildings.find(m=>m.id==='389-15');
  const face=elevationFrame(-65.80,-98.40,-.33035,.94386),w=16.93,h=19.02;
  const wins=[];
  for(const [row,y] of [.12,.305,.485,.675,.862].entries()){
    for(const [col,x] of [.080,.200,.324,.465,.570,.715,.831,.951].entries()){
      if(row>=3&&(col===3||col===4))continue;
      wins.push(rect(x,y,row===4?.046:.053,row===4?.064:.091,.175,w,h));
    }
  }
  photographicWall(B,face,'claverly',w,h,.37,wins);
  // The creamy central archivolt breaks through the rusticated ground story.
  const u=.31,r=1.43,spring=5.48;
  arch(B,face,u,spring,r,.21,.36,.17,ivory);
  arch(B,face,u,spring,r+.24,.15,.39,.11,limestone);
  for(const sign of [-1,1]) {
    B.block(face,u+sign*(r+.105),.13,.42,.21,spring-.13,.22,ivory);
    B.block(face,u+sign*(r+.315),.13,.39,.15,spring-.13,.17,limestone);
  }
  B.block(face,u,spring+r+.23,.52,.43,.43,.22,limestone);
  for(const x of [-5.15,5.52]) balcony(B,face,x,5.02,5.70,.45);
  balcony(B,face,u,15.75,3.70,.43);
  cornice(B,face,w,18.55,.43,[limestone,ivory]);
  // Two cylindrical corners turn continuously from Mount Auburn onto Linden
  // and the neighbouring side wall. Facets follow the survey, not an ideal arc.
  for(const [first,last] of [[10,19],[20,29]])for(let i=first;i<last;i++){
    const a=b.ring[i],c=b.ring[i+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
    const f=elevationFrame((a[0]+c[0])/2,(a[1]+c[1])/2,dz/len,-dx/len);
    if(len<.20)continue;
    const windowBay=[12,17,22,26].includes(i),half=len/2+.085;
    const glassW=Math.min(1.08,len*.76),l=-glassW/2,r=glassW/2;
    // Keep the sill heights on the two bows aligned to the photographed flat
    // front. The lower limestone has a basement light beneath its ground sash.
    const levels=[[.25,.70,null],[2.02,1.22,.862],[5.32,1.71,.675],
      [8.94,1.71,.485],[12.35,1.71,.305],[15.88,1.69,.12]];
    const masonry=(u0,u1,y0,y1,d,base)=>{
      if(u1<=u0||y1<=y0)return;
      const p=[[u0,y0],[u1,y0],[u1,y1],[u0,y1]];
      for(const idx of [[0,1,2],[0,2,3]])B.tri(base?'solid':'claverly-brick',base?limestone:0xffffff,
        idx.map(k=>f.at(...p[k],d)),idx.map(k=>[p[k][0]/.50,p[k][1]*2]));
      if(base)B.fine(()=>{
        for(let seam=.34;seam<y1-.009;seam+=.54){
          if(seam>=y0)B.panel(f,'solid',(u0+u1)/2,seam,d+.003,u1-u0,.014,0xbfae94);
        }
      });
    };
    for(const [base,low,high,d] of [[true,.02,4.77,.36],[false,4.77,18.75,.29]]){
      let bottom=low;
      if(windowBay)for(const [y,height,cy] of levels){
        if(y<low||y>=high)continue;
        const top=y+height,back=d-.14;
        masonry(-half,half,bottom,y,d,base);
        masonry(-half,l,y,top,d,base);masonry(r,half,y,top,d,base);
        for(const u of [l,r])B.quad('solid',0x897d6e,f.at(u,y,d),f.at(u,y,back),f.at(u,top,back),f.at(u,top,d));
        B.quad('solid',0x807768,f.at(l,top,d),f.at(r,top,d),f.at(r,top,back),f.at(l,top,back));
        if(cy===null){
          B.panel(f,'solid',0,y,back,glassW,height,0x343b3d);
          B.fine(()=>{for(const u of [-.24,0,.24])B.block(f,u*glassW,y,back+.034,.025,height,.036,iron);});
        }else{
          // Re-use the matching floor's actual double-hung sash from Claverly.
          const cx=.080,cu=cy===.862?.020:.023,cv=cy===.862?.027:.039;
          const uv=[[cx-cu,1-cy-cv],[cx+cu,1-cy-cv],[cx+cu,1-cy+cv],[cx-cu,1-cy+cv]];
          const pp=[f.at(l,y,back),f.at(r,y,back),f.at(r,top,back),f.at(l,top,back)];
          for(const idx of [[0,1,2],[0,2,3]])B.tri('claverly',0xffffff,idx.map(k=>pp[k]),idx.map(k=>uv[k]));
          B.block(f,0,y+height*.48,back+.032,glassW,.046,.04,0xd5ccbb);
        }
        B.block(f,0,y-.075,d-.025,glassW+.16,.092,.29,limestone);
        if(cy===.12){
          B.block(f,0,top,d+.025,glassW+.17,.115,.12,ivory);
          for(const u of [l,r])B.block(f,u,y,d+.014,.071,height,.095,ivory);
        }else if(!base){
          for(const [left,right,topLeft,topRight,tint] of [[l,-.077,l-.13,-.123,0xb07f67],[-.077,.077,-.123,.123,limestone],[.077,r,.123,r+.13,0xb07f67]]){
            B.quad('solid',tint,f.at(left,top,d+.008),f.at(right,top,d+.008),f.at(topRight,top+.24,d+.047),f.at(topLeft,top+.24,d+.047));
          }
        }
        bottom=top;
      }
      masonry(-half,half,bottom,high,d,base);
    }
    for(const [y,height,dep,tint] of [[4.69,.24,.36,limestone],[8.70,.12,.29,0x996b59],
      [15.58,.18,.34,0xa08370],[18.46,.15,.36,limestone],[18.59,.34,.31,limestone],[18.92,.17,.53,ivory]])
      B.block(f,0,y,dep,len+.17,height,.28,tint);
    B.fine(()=>{
      const n=Math.max(1,Math.round(len/.65));
      for(let j=0;j<n;j++){
        const u=((j+.5)/n-.5)*len;
        B.block(f,u,18.59,.48,.14,.19,.27,limestone);
        B.block(f,u,18.78,.52,.22,.13,.36,ivory);
      }
    });
  }
  // Linden is the long, plainer elevation, with regularly spaced sash windows
  // and a pale basement continuing around from the corner.
  const side=elevationFrame(-45.55,-116.85,.94551,.32562);
  B.block(side,0,.08,.18,38.30,4.43,.19,limestone);
  for(const [y,depth] of [[4.45,.24],[9.10,.18],[14.3,.24],[18.5,.32]])B.block(side,0,y,depth,38.34,.14,.23,limestone);
  for(let i=0;i<14;i++){
    const x=(i-6.5)*2.70;
    B.block(side,x,1.22,.29,.90,1.52,.12,0x505859);
    B.block(side,x,1.87,.38,.89,.055,.07,0xd4ccbb);
  }
}

function balcony(B,f,u,y,w,d){
  B.block(f,u,y,d+.20,w,.13,.55,iron);
  for(const h of [.14,.79])B.block(f,u,y+h,d+.44,w,.06,.07,iron);
  const n=Math.round(w/.20);
  for(let i=0;i<=n;i++)B.block(f,u+(i/n-.5)*w,y+.12,d+.44,.035,.67,.043,iron);
  for(const side of [-1,1])B.block(f,u+side*w/2,y+.79,d+.20,.06,.057,.52,iron);
}

function library(B,world){
  const b=world.buildings.find(m=>m.id==='498-3');
  for(let i=0;i<4;i++){
    const a=b.ring[i],c=b.ring[(i+1)%4],dx=c[0]-a[0],dz=c[1]-a[1],w=Math.hypot(dx,dz);
    // The city's triangle shell is shifted about a metre relative to the
    // footprint in plan. Put the west and north screens outside that wall,
    // retaining the fourth-bay axis used by the game's ground surface.
    const surveyOffset=[0,.61,.89,0][i],nx=dz/w,nz=-dx/w;
    const f=elevationFrame((a[0]+c[0])/2+nx*surveyOffset,(a[1]+c[1])/2+nz*surveyOffset,nx,nz);
    const count=i%2?5:3,bay=w/count;
    B.panel(f,'solid',0,3.04,.14,w-.04,4.71,0x42413d);
    for(let k=0;k<count;k++){
      const center=(k+.5-count/2)*bay;
      // The ground storey is recessed behind the structural posts. Thin upper
      // recessed lights alternate with panels of staggered projecting masonry.
      const openBay=(i===3&&k===3)||(i===1&&k===1);
      if(openBay){
        for(const sign of [-1,1])B.block(f,center+sign*(bay/2-.27),.03,.28,.45,3.0,.51,0xc0baad);
      }else{
        B.panel(f,'solid',center,.04,.16,bay-.12,2.99,0x504f48);
        B.panel(f,'solid',center,1.94,.21,bay-.50,.90,0x535b57);
        for(const a of [-.25,0,.25])B.block(f,center+a*bay,1.94,.26,.060,.90,.075,iron);
        B.block(f,center,.24,.32,bay-.57,1.68,.29,0xacaa9e);
      }
      const pw=bay-1.17;
      B.panel(f,'leverett-stone',center,3.47,.43,pw,3.88,0xf2e8d7,[1.05,1.13]);
      // Each projecting block has one folded edge, with the pattern staggered
      // vertically by half a course in alternating columns.
      const n=8,rows=9,tw=pw/n,th=3.82/rows;
      B.fine(()=>{
        for(let col=0;col<n;col++)for(let j=0;j<rows;j++){
          const l=center-pw/2+col*tw,y=3.49+j*th;
          const tip=f.at(l+tw*.36,y+th*.53,.49+((col+j)%2)*.025);
          B.tri('solid',0xc9c1af,[f.at(l+.025,y+.02,.434),tip,f.at(l+.025,y+th-.016,.434)]);
          B.tri('solid',0xe7dfcf,[tip,f.at(l+tw-.022,y+th*.53,.435),f.at(l+.025,y+th-.016,.434)]);
        }
      });
      B.block(f,center,3.32,.40,pw+.04,.14,.31,stone);
    }
    for(let k=0;k<=count;k++){
      const x=(k/count-.5)*w;
      B.block(f,x,.03,.41,.35,7.90,.52,0xc2baab);
      B.block(f,x,7.92,.39,.35,.11,.63,0xd4cbbb);
    }
    B.block(f,0,3.03,.38,w+.13,.42,.49,0xc9c2b5);
    B.block(f,0,7.42,.40,w+.18,.38,.57,0xd1c7b7);
  }
  const front=elevationFrame(21.25,181.15,.94165,.33661),door=4.694;
  const {count,run,rise,landingEnd}=leverettSteps;
  B.block(front,door,0,(landingEnd-.05)/2,4.50,leverettLanding,landingEnd+.05,0xc5beb0);
  for(let step=0;step<count;step++){
    const depth=landingEnd+(step+.5)*run,top=(count-step)*rise;
    B.block(front,door,0,depth,4.52,top,run+.004,0xc9c2b5);
    B.block(front,door,top-.023,depth+run/2,4.53,.023,.035,0xd7d0c4);
  }
  for(const [a,b] of [[-11.42,door-2.34],[door+2.34,11.41]]){
    const c=(a+b)/2,w=b-a;
    B.block(front,c,.01,2.09,w,.62,.23,stone);
    B.block(front,c,.62,2.08,w+.04,.09,.28,0xc9c3b6);
    for(const end of [a,b])B.block(front,end,.01,1.31,.23,.61,1.55,stone);
    B.block(front,c,.41,1.34,w-.16,.16,1.24,0x584937);
  }
  // The glass monitor is set back 2.2 m from the main wall in the Cambridge
  // survey. Slender triangular beam ends project above the flat eave.
  const monitor=[[15.76,188.47],[7.04,185.00],[13.41,167.26],[22.29,170.44]];
  for(let i=0;i<4;i++){
    const a=monitor[i],b=monitor[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
    const cler=elevationFrame((a[0]+b[0])/2,(a[1]+b[1])/2,dz/w,-dx/w);
    B.panel(cler,'solid',0,7.82,.082,w+.06,2.32,0x606463);
    B.block(cler,0,10.03,.16,w+.27,.21,.51,ivory);
    const ribs=i%2?[-6.05,0,6.05]:[-2.11,2.11];
    for(const u of ribs){
      B.block(cler,u,7.83,.20,.16,2.27,.45,stone);
      B.tri('solid',ivory,[cler.at(u-.28,10.18,.29),cler.at(u+.28,10.18,.29),cler.at(u,10.54,.29)]);
    }
  }
}

function matherCourt(B){
  addMatherWings(B,elevationFrame);
  // Northeast, northwest and southwest walls of the central lawn. The
  // perpendicular eastern wing has a different (lower) surveyed parapet.
  for(const [edge,count,height] of [[56,4,15.80],[57,6,15.80],[58,4,15.80],[52,6,13.32]]){
    const [a,b]=matherCourtEdges[edge],dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
    const f=elevationFrame((a[0]+b[0])/2,(a[1]+b[1])/2,dz/w,-dx/w),bay=w/count;
    const base=edge===52?4.48:5.65;
    B.panel(f,'solid',0,.04,.22,w-.12,height-.06,0x575751);
    for (let k=0;k<count;k++) {
      const u=(k+.5-count/2)*bay;
      B.block(f,u,.17,.29,bay-.28,1.68,.13,0x4a5352);
      for(const side of [-1,1])B.block(f,u+side*bay*.28,.17,.40,.072,1.68,.108,iron);
      if(edge===57&&k===4){
        B.panel(f,'mather-lobby',u,.16,.36,bay-.51,1.94);
        B.panel(f,'mather-lobby',u,2.53,.38,bay-.67,1.72,0xd5caba);
        B.block(f,u,2.13,.53,bay-.52,.40,.34,0xada99c);
        for(const x of [-.24,0,.24])B.block(f,u+x*bay,.15,.48,.10,4.20,.20,0xa4a194);
      }else{
        B.panel(f,'mather-concrete',u,1.89,.59,bay-.63,base-2.74,0xf2f0e8,[1.1,1.2]);
        B.block(f,u,base-.86,.44,bay-.64,.14,.48,0xa8a498);
        B.block(f,u,base-.63,.35,bay-.62,.45,.10,k%5===2?0x817252:0x565c59);
      }
      B.block(f,u+bay*.5-.14,.06,.45,.28,base-.06,.57,0xb8b8af);
      // Paired vertical sash contrast with the long continuous glazed ribbon
      // at mid-height and the projecting brick spandrels above the commons.
      const high=height-base,storey=high/3;
      for(let row=0;row<3;row++){
        const y=base+row*storey;
        const ribbon=row===1&&edge!==52,ww=ribbon?bay*.84:bay*.405,wh=storey*(ribbon?.39:.51);
        const winY=y+storey*.30,left=(bay-ww)/2;
        const brickTone=(k+row)%4===0?0xb9aaa2:0xc2b0a7;
        for(const [cu,width] of [[u-bay/2+left/2,left],[u+bay/2-left/2,left]]){
          B.panel(f,'mather-brick',cu,y,.56,width-.025,storey,brickTone,[width/.84,storey/.81]);
        }
        B.panel(f,'mather-brick',u,y,.56,ww,winY-y,brickTone,[ww/.84,(winY-y)/.81]);
        B.panel(f,'mather-brick',u,winY+wh,.56,ww,y+storey-winY-wh,brickTone,[ww/.84,(y+storey-winY-wh)/.81]);
        for(const s of [-1,1])B.block(f,u+s*(ww/2-.04),winY,.433,.084,wh,.255,0x7b746d);
        B.block(f,u,winY-.04,.44,ww+.02,.10,.33,0x93897c);
        B.block(f,u,winY+wh-.04,.44,ww,.09,.25,0x817970);
        B.panel(f,'mather-ribbon',u,winY+.005,.29,ww-.14,wh-.05,ribbon?0xe5e8e3:0xbabfba);
        if((k+2*row+edge)%7===0)B.panel(f,'night-pane',u,winY+.03,.295,ww-.16,wh-.10);
        B.fine(()=>{
          const n=ribbon?4:2;
          for(let j=1;j<n;j++)B.block(f,u-ww/2+j*ww/n,winY,.365,.092,wh,.105,iron);
        });
      }
    }
    B.block(f,0,base-.08,.47,w,.17,.32,0x998e81);
    B.block(f,0,height-.11,.45,w+.05,.14,.34,0x938378);
  }
}

function stoneHall(B){
  const court=elevationFrame(-26.45,52.65,.9145,.4046),w=25.78,h=13.64;
  const windows=[];
  const xByRow=[[.069,.160,.261,.371,.484,.605,.715,.831,.923],
    [.052,.144,.251,.363,.482,.605,.720,.831,.929],[.038,.131,.239,.353,.480,.605,.727,.839,.936],
    [.012,.111,.230,.348,.499,.605,.724,.845,.944]];
  for(const [row,xs] of xByRow.entries()){
    for(const [col,x] of xs.entries()){
      if(row===3&&(col===1||col===4||col===7))continue;
      const double=[2,4,6].includes(col), pw=double?.077:.041;
      windows.push(rect(x,[.14,.35,.56,.815][row],pw,[.084,.114,.13,.143][row],.19,w,h));
    }
  }
  photographicWall(B,court,'stone-court',w,h,.47,windows,{r:1.63,spring:2.25});
  const brick=0x794b3d;
  arch(B,court,0,2.25,1.63,.19,.47,.09,brick);
  for(const s of [-1,1])B.block(court,s*1.725,.03,.48,.18,2.22,.17,brick);
  cornice(B,court,w,10.83,.54,[limestone,ivory]);
  cornice(B,court,w,13.36,.54,[ivory,limestone]);
  // Red flanking stair doors with radiating glazed fanlights. Neither blocks
  // the public centre passage between the courtyard and Plympton Street.
  for(const u of [-10.00,8.93]){
    B.block(court,u,.15,.57,1.19,2.25,.15,ivory);
    B.block(court,u,.16,.64,1.02,1.73,.088,0x682925);
    B.block(court,u,1.94,.655,1.02,.39,.055,0x34443f);
    for(let i=-2;i<=2;i++)strip(B,court,[u,1.95],[u+i*.225,2.318],.033,.702,ivory);
    for(const x of [-.25,.25])for(const y of [.34,.97])B.block(court,u+x,y,.704,.31,.44,.028,0x7b3230);
    B.block(court,u+.40,.98,.735,.045,.18,.06,0xc2a472);
  }
  const street=elevationFrame(-37.20,47.80,-.9145,-.4046);
  arch(B,street,0,2.25,1.63,.38,.24,.17,limestone);
  for(const s of [-1,1])for(let j=0;j<7;j++)B.block(street,s*1.82,j*.32+.02,.32,.38,.308,.24,limestone);
  B.block(street,0,3.97,.41,.43,.30,.19,ivory);
  for(const p of windows){
    B.block(court,p.x,p.y+p.h*.5,.34,p.w,.040,.05,ivory);
    if(p.w>1.6)B.block(court,p.x,p.y,.343,.078,p.h,.06,ivory);
  }
}

function lowellCourt(B) {
  const f=elevationFrame(-102.80,-7.81,-.407,.914);
  const width=12.55,y=14.72,rise=3.75,front=.66;
  const windows=[];
  for(const [row,cy] of [.122,.344,.588,.836].entries()){
    for(const [col,cx] of [.199,.508,.808].entries()){
      if(row===3&&col===1)continue;
      windows.push(rect(cx,cy,.088,[.083,.107,.129,.131][row],.17,width,y));
    }
  }
  photographicWall(B,f,'lowell-court',width,y,.49,windows,{r:1.64,spring:2.25});
  const uv=[[0,0],[1,0],[.5,1]];
  B.tri('lowell-arms',0xfff9f0,[f.at(-width/2,y,front),f.at(width/2,y,front),f.at(0,y+rise,front)],uv);
  // The blue-and-gold escutcheon and the surrounding pale ornament are from
  // the Harvard College courtyard sphere. Raised raking cornices and individually
  // spaced dentils retain their shadows as the player turns through the court.
  for(const side of [-1,1]){
    for(const [offset,thick,d] of [[.02,.26,.49],[.27,.13,.58],[.48,.21,.66]]){
      strip(B,f,[side*width*.5,y+offset],[0,y+rise+offset],thick,d+.17,ivory);
    }
    for(let k=0;k<17;k++){
      const t=(k+.55)/17;
      B.block(f,side*width*.5*(1-t),y+rise*t-.12,.76,.14,.19,.16,limestone);
    }
  }
  cornice(B,f,width+.35,y-.26,.66,[ivory,limestone]);
  for(const u of [-5.76,-1.96,2.15,5.86]){
    B.block(f,u,4.46,.53,.40,9.95,.20,redBrick);
    for(const [base,w,height,depth] of [[4.26,.91,.16,.39],[4.42,.74,.15,.35],[14.05,.72,.20,.39],[14.25,.96,.16,.45]])
      B.block(f,u,base,depth+.19,w,height,.31,ivory);
  }
  // The lanterns stay outboard of the existing through-arch.
  for(const u of [-2.44,2.44]){
    B.block(f,u,2.45,.42,.19,.37,.18,iron);
    B.block(f,u,2.69,.57,.11,.10,.37,iron);
    B.block(f,u,2.73,.72,.26,.43,.23,0xdfcfac);
    B.block(f,u,2.68,.72,.32,.07,.28,iron);
    B.block(f,u,3.15,.72,.33,.09,.29,iron);
    for(const x of [-.116,.116])B.block(f,u+x,2.75,.838,.026,.40,.024,iron);
  }
}
