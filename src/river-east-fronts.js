import {cutMatherFacade,drawMatherEntry,drawEntryBooth} from './mather-entry.js';
import {addMatherTower,addMatherWings,matherCourtEdges} from './mather-complex.js';
import { addEastHouseDetails } from './house-east-refinements.js';
import { leverettLanding, leverettSteps } from './passages.js';
import { createElevationBatch, elevationFrame } from './house-upgrades.js';
import {courtSash,lowellCrest,lowellTowerTrim} from './river-court-trim.js';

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
function photographicWall(B,f,texture,w,h,d,windows,opening,masonry=null) {
  const uv=(x,y)=>[x/w+.5,y/h];
  const face=(l,r,lb,rb,top,depth)=>{
    if(top<=Math.max(lb,rb)+.0001)return;
    if(masonry&&depth===d){
      const tile=(u,y)=>[u/1.85,y/1.39];
      B.tri(masonry,0xf5d9c7,[f.at(l,lb,d),f.at(r,rb,d),f.at(l,top,d)],[tile(l,lb),tile(r,rb),tile(l,top)]);
      B.tri(masonry,0xf5d9c7,[f.at(r,rb,d),f.at(r,top,d),f.at(l,top,d)],[tile(r,rb),tile(r,top),tile(l,top)]);
      return;
    }
    // On Stone Hall, only the inset sash retains the exposure from the
    // photograph. Continuous brickwork lets the actual court trees cast shade.
    const field=masonry&&depth===d, material=field?masonry:texture;
    const map=field?(x,y)=>[x/5.6,y/4.9]:uv;
    B.tri(material,0xffffff,[f.at(l,lb,depth),f.at(r,rb,depth),f.at(l,top,depth)],[map(l,lb),map(r,rb),map(l,top)]);
    B.tri(material,0xffffff,[f.at(r,rb,depth),f.at(r,top,depth),f.at(l,top,depth)],[map(r,rb),map(r,top),map(l,top)]);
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

// The stepped arch and deep paired columns visible in the Adams renewal
// photograph at 389-15. The recessed lintel keeps the actual Claverly lettering.
function claverlyEntrance(B,f,u,spring,r){
  const at=(x,y,d)=>f.at(u+x,y,d), recess=0x342d28;
  B.block(f,u,.48,.443,2.83,spring-.48,.107,recess);
  for(const side of [-1,1]){
    const x=u+side*.49;
    B.block(f,x,.49,.534,.97,3.53,.083,0x4c392c);
    B.panel(f,'solid',x,.77,.582,.76,.95,0x302923);
    B.panel(f,'solid',x,1.88,.582,.76,1.93,0x273336);
    B.block(f,x,2.85,.61,.76,.063,.047,0x5b483b);
    B.block(f,u+side*.13,1.63,.655,.036,.52,.13,0xc6a76c);
    B.block(f,u+side*1.319,.50,.824,.267,4.30,.88,0xb7ac95);
    B.block(f,u+side*1.51,.10,.687,.257,5.42,.71,limestone);
    B.block(f,u+side*1.75,.07,.602,.222,5.45,.50,ivory);
    for(const [y,w,h,d] of [[.48,.47,.26,.45],[.74,.42,.097,.42],[3.92,.42,.11,.44],[4.03,.48,.11,.48]])
      B.block(f,u+side*1.101,y,.989,w,h,d,ivory);
    for(let k=0;k<12;k++){
      const p=(i,y,radius)=>at(side*1.101+radius*Math.cos(i*Math.PI/6),y,.99+radius*Math.sin(i*Math.PI/6));
      B.quad('solid',ivory,p(k,.83,.166),p(k+1,.83,.166),p(k+1,3.94,.142),p(k,3.94,.142));
    }
  }
  B.block(f,u,4.14,.85,2.73,.61,.68,ivory);
  const text=[at(-1.12,4.20,1.21),at(1.12,4.20,1.21),at(1.12,4.69,1.21),at(-1.12,4.69,1.21)];
  const uv=[[.482,.220],[.607,.220],[.607,.246],[.482,.246]];
  for(const indices of [[0,1,2],[0,2,3]])B.tri('claverly',0xffffff,indices.map(i=>text[i]),indices.map(i=>uv[i]));
  B.block(f,u,4.745,.854,2.84,.109,.77,limestone);
  arch(B,f,u,spring,r,.175,.47,.59,ivory);
  arch(B,f,u,spring,r+.19,.067,.54,.35,limestone);
  for(let k=0;k<22;k++){
    const point=i=>at(r*Math.cos(i*Math.PI/22),spring+r*Math.sin(i*Math.PI/22),.46);
    B.tri('solid',0x202626,[at(0,spring,.46),point(k),point(k+1)]);
  }
  B.fine(()=>{
    for(const rad of [.34,.74,1.16])arch(B,f,u,spring,rad,.027,.51,.044,0x625948,16);
    for(let i=1;i<=12;i++){
      const a=i*Math.PI/13;
      strip(B,f,[u,spring],[u+r*Math.cos(a),spring+r*Math.sin(a)],.031,.563,0x696359);
    }
    for(const sign of [-1,1])for(let i=1;i<=5;i++){
      const y=spring+.309*i;
      const extent=Math.sqrt((r+.16)**2-(i*.31)**2);
      B.block(f,u+sign*(extent+.11),y-.149,.63,.24,.31,.41,limestone);
    }
  });
  // Four shallow granite treads. Keep the sidewalk clear beyond the rails.
  for(let i=0;i<4;i++)B.block(f,u,.008,1.92-.317*i,3.35,.122*(i+1),.347,0x9b978f);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)B.block(f,u+side*1.42,.095+i*.185,1.98-i*.475,.044,.896,.055,iron);
    const rail=(y,z)=>at(side*1.42,y,z);
    B.quad('solid',iron,rail(.94,2.04),rail(1.015,2.04),rail(1.40,.985),rail(1.33,.985));
  }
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
  claverlyEntrance(B,face,u,spring,r);
  arch(B,face,u,spring,r+.24,.15,.39,.11,limestone);
  for(const sign of [-1,1]) {
    B.block(face,u+sign*(r+.105),.13,.42,.21,spring-.13,.22,ivory);
    B.block(face,u+sign*(r+.315),.13,.39,.15,spring-.13,.17,limestone);
  }
  B.block(face,u,spring+r+.23,.52,.43,.43,.22,limestone);
  B.fine(()=>{
    for(const p of wins){
      B.block(face,p.x,p.y+p.h*.49,.228,p.w,.049,.042,0xd3ccbc);
      for(const side of [-1,1])B.block(face,p.x+side*(p.w/2-.031),p.y,.24,.063,p.h,.068,0xccc6b6);
      if(p.y<5||p.y>15)continue;
      const t=p.y+p.h;
      B.quad('solid',limestone,face.at(p.x-.067,t,.386),face.at(p.x+.067,t,.386),
        face.at(p.x+.121,t+.238,.418),face.at(p.x-.121,t+.238,.418));
    }
  });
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

// The Gazette court view shows staggered blocks with a folded lip and
// a dark reveal at either side. The half blocks terminate at the sill.
function leverettScreen(B,f,u,w){
  const cols=7, rows=7, tw=w/cols, th=3.82/rows;
  for(let col=0;col<cols;col++){
    const l=u-w/2+col*tw+.008,r=l+tw-.016;
    for(let row=0;row<rows+(col%2);row++){
      const course=row-(col%2)*.5;
      const y=3.49+Math.max(0,course)*th+.009;
      const top=3.49+Math.min(rows,course+1)*th-.009;
      const a=f.at(l,y,.58),b=f.at(r,y,.532),c=f.at(r,top,.449),d=f.at(l,top,.50);
      B.quad('solid',[0xd2c6b0,0xe0d4bc,0xdaceb9][(row+col)%3],a,b,c,d);
      B.quad('solid',0x93836b,a,b,f.at(r,y,.433),f.at(l,y,.433));
      B.quad('solid',0xb5a58d,a,d,f.at(l,top,.433),f.at(l,y,.433));
    }
  }
}

function leverettStairRail(B,f,u){
  // Keep the railing on the left cheek, clear of the through-library path.
  const {count,run,landingEnd}=leverettSteps,foot=landingEnd+count*run;
  const post=(d,y)=>B.block(f,u,y,d,.041,.91,.042,0x827b6b);
  post(landingEnd-.12,leverettLanding);
  post(foot-.09,.13);
  post(landingEnd+run*2.4,leverettLanding-2*leverettSteps.rise);
  const points=[[landingEnd-.42,leverettLanding+.91],[landingEnd,leverettLanding+.91],
                [foot,.99],[foot+.14,.99],[foot+.20,.93],[foot+.20,.80]];
  for(let i=1;i<points.length;i++){
    const [d,y]=points[i-1],[end,top]=points[i];
    const angle=Math.atan2(top-y,end-d);
    const p=(depth,h,j)=>f.at(u+.027*Math.cos(j),h+.027*Math.sin(j)*Math.cos(angle),depth-.027*Math.sin(j)*Math.sin(angle));
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,b=(k+1)*Math.PI/3;
      B.quad('solid',0xa49e8f,p(d,y,a),p(end,top,a),p(end,top,b),p(d,y,b));
    }
  }
}

// Two arched timber backs on the raised terrace to the left of the steps.
function leverettTerraceBench(B,f,u){
  for(const sign of [-1,1]){
    B.block(f,u+.69*sign,.56,1.39,.075,.48,.45,0x5e4531);
    B.block(f,u+.69*sign,1.01,1.39,.068,.24,.06,0x755537);
    B.block(f,u+.69*sign,1.23,1.33,.078,.065,.52,0x986e48);
  }
  for(let j=0;j<4;j++)B.block(f,u,1.01,1.16+j*.113,1.49,.052,.10,0x986f4b);
  for(let i=-8;i<=8;i++){
    const h=.18+.29*Math.sqrt(1-(i/8.4)**2);
    B.block(f,u+i*.086,1.04,1.10,.06,h,.054,i%3?0x865d3d:0x765239);
    B.block(f,u+i*.086,1.04+h,1.10,.089,.048,.086,0x976d4a);
  }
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
        B.panel(f,'solid-glass',center,1.94,.21,bay-.50,.90,0x525a59);
        for(const a of [-.25,0,.25])B.block(f,center+a*bay,1.94,.26,.060,.90,.075,iron);
        B.block(f,center,.24,.32,bay-.57,1.68,.29,0xacaa9e);
      }
      const pw=bay-1.17;
      B.panel(f,'leverett-stone',center,3.47,.43,pw,3.88,0xf2e8d7,[1.05,1.13]);
      const slit=(bay-pw)/2-.175;
      for(const sign of [-1,1]){
        const u=center+sign*(pw+slit)/2;
        B.panel(f,'solid-glass',u,3.47,.19,slit,3.88,0x3e4a4b);
        B.block(f,u,4.79,.29,slit,.053,.16,0xa69c87);
        B.block(f,u,6.33,.28,slit,.043,.13,0x73695c);
        B.block(f,u-sign*(slit/2-.015),3.47,.36,.048,3.89,.34,0x91826a);
      }
      B.fine(()=>{
        leverettScreen(B,f,center,pw);
        for(const y of [3.45,7.35])B.block(f,center,y,.435,pw+.04,.062,.35,0xcfc2ac);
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
  B.fine(()=>{
    leverettStairRail(B,front,door-2.17);
    for(const u of [-4.85,-3.14])leverettTerraceBench(B,front,u);
  });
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
    B.fine(()=>{
      const panels=Math.round(w/1.52);
      for(let i=1;i<panels;i++)B.panel(front,'solid',a+w*i/panels,.02,2.21,.019,.59,0x7c7669);
    });
  }
  // The glass monitor is set back 2.2 m from the main wall in the Cambridge
  // survey. Slender triangular beam ends project above the flat eave.
  const monitor=[[15.76,188.47],[7.04,185.00],[13.41,167.26],[22.29,170.44]];
  for(let i=0;i<4;i++){
    const a=monitor[i],b=monitor[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
    const cler=elevationFrame((a[0]+b[0])/2,(a[1]+b[1])/2,dz/w,-dx/w);
    B.panel(cler,'solid-glass',0,7.82,.082,w+.06,2.32,0x606463);
    B.block(cler,0,10.03,.16,w+.27,.21,.51,ivory);
    const ribs=i%2?[-6.05,0,6.05]:[-2.11,2.11];
    for(const u of ribs){
      B.block(cler,u,7.83,.20,.16,2.27,.45,stone);
      B.tri('solid',ivory,[cler.at(u-.28,10.18,.29),cler.at(u+.28,10.18,.29),cler.at(u,10.54,.29)]);
    }
  }
}

// The Crimson court photograph shows a timber seat wrapped around the trunk.
// Locate it at the central surveyed zelkova, clear of the path from the gate.
function matherTreeSeat(B,world){
  const index=world.treeData?.findIndex(t=>t?.id==='H1544279');
  const tree=world.trees?.[index];
  if(!tree)return;
  const [x,z]=tree,sides=8,angle=Math.PI*2/sides;
  const point=(a,y,r)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];
  for(let i=0;i<sides;i++){
    const a=i*angle,b=a+angle;
    const band=(r,y,r2,y2,tint)=>B.quad('solid',tint,point(a,y,r),point(b,y,r),point(b,y2,r2),point(a,y2,r2));
    const f=elevationFrame(x,z,Math.cos(a),Math.sin(a));
    band(.60,.113,1.84,.113,0x9b9485);
    B.block(f,0,.06,1.15,.097,.49,.10,0x523e2e);
    B.block(f,0,.46,1.11,.085,.09,.57,0x64432f);
    for(let j=0;j<4;j++){
      const r=.87+j*.145;
      band(r,.56,r+.13,.56,[0x976743,0xa3744d,0x986b46,0xa9744e][j]);
      band(r+.13,.56,r+.13,.51,0x624631);
    }
    band(.87,.55,.74,.934,0x68462f);
    band(.74,.934,.81,.934,0xad835d);
    B.fine(()=>{
      for(let j=0;j<10;j++){
        const start=a+j*angle/10,end=start+angle*.086;
        B.quad('solid',j%3?0x936647:0x9e7250,point(start,.56,.905),point(end,.56,.905),
          point(end,.932,.81),point(start,.932,.81));
      }
    });
  }
}

function matherCourt(B,world){
  addMatherWings(B,elevationFrame);
  matherTreeSeat(B,world);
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
        // Deep concrete panels stand between a low strip of glass and a
        // second, much narrower clerestory below the brick overhang.
        const panel=bay-.63,concreteH=base-2.74;
        B.panel(f,'solid-glass',u,.25,.36,panel,1.48,0x4c5050);
        B.panel(f,'mather-concrete',u,1.89,.59,panel,concreteH,0xf2f0e8,[1.1,1.2]);
        B.block(f,u,base-.86,.44,bay-.64,.14,.48,0xa8a498);
        B.block(f,u,1.81,.47,panel,.08,.29,0x918c80);
        const lit=edge===58||edge===56;
        B.block(f,u,base-.72,.35,panel,.55,.10,lit?0xb49a65:0x545956);
        if(lit)B.panel(f,'night-pane',u,base-.70,.406,panel-.10,.45);
        for(const sign of [-1,1])B.block(f,u+sign*(panel/2-.03),1.89,.42,.057,concreteH,.33,0x948e82);
        B.fine(()=>{
          if(lit){
            B.panel(f,'solid',u,base-.46,.411,panel-.28,.038,0xffdfa3);
            B.panel(f,'solid',u,base-.65,.41,panel-.04,.073,0x837255);
          }
          B.block(f,u,.16,.47,panel,.095,.32,0xbfb7ab);
          B.block(f,u,1.70,.39,panel,.065,.12,iron);
          B.block(f,u,base-.22,.44,panel,.095,.35,0x676358);
          for(const offset of [-.24,0,.24]){
            B.block(f,u+offset*panel,base-.72,.46,.045,.57,.12,iron);
            if(!offset)B.block(f,u,.24,.424,.06,1.48,.10,iron);
          }
          // Vertical casting joint and recessed form-tie marks.
          B.panel(f,'solid',u,1.89,.598,.019,concreteH,0x8d877c);
          for(const offset of [-.44,-.065,.065,.44])for(const v of [.14,.85]){
            const at=t=>f.at(u+panel*offset+.026*Math.cos(t),1.89+concreteH*v+.026*Math.sin(t),.598);
            B.quad('solid',0x756f63,at(0),at(Math.PI/2),at(Math.PI),at(Math.PI*1.5));
          }
        });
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
  photographicWall(B,court,'stone-court',w,h,.47,windows,{r:1.63,spring:2.25},'../textures/kirk-masonry');
  const brick=0x794b3d;
  arch(B,court,0,2.25,1.63,.19,.10,.46,brick);
  for(const side of [-1,1]){
    B.block(court,side*1.699,.02,.28,.136,2.23,.42,brick);
    B.block(court,side*12.44,.03,.61,.092,13.27,.105,0x443932);
    B.block(court,side*7.45,.01,.47,10.76,.24,.15,brick);
    for(const high of [3.82,7.08])B.block(court,side*7.47,high,.5,10.81,.10,.16,0x66382b);
  }
  B.block(court,-2.09,1.85,.505,.57,.86,.089,ivory);
  B.fine(()=>{
    for(let i=1;i<29;i++){
      const a=i*Math.PI/29;
      strip(B,court,[1.63*Math.cos(a),2.25+1.63*Math.sin(a)],[1.82*Math.cos(a),2.25+1.82*Math.sin(a)],.012,.566,0xab8675);
    }
    for(let i=0;i<6;i++)B.panel(court,'solid',-2.09,2.1+i*.071,.553,.40-.016*i,.012,0x877965);
  });
  for(const s of [-1,1])B.block(court,s*1.725,.03,.48,.18,2.22,.17,brick);
  cornice(B,court,w,10.54,.54,[limestone,ivory]);
  cornice(B,court,w,13.36,.54,[ivory,limestone]);
  // The seven measured dormer peaks of object 438-6 step behind the
  // open roof balustrade. Retain their Cambridge pitch and individual setback.
  for(const [x,d] of [[-7.70,-1.91],[-4.95,-1.84],[-2.33,-1.85],[.63,-1.89],[3.68,-1.75],[6.48,-1.80],[9.12,-1.88]]){
    B.block(court,x,14.29,d+.07,1.60,1.89,.20,ivory);
    B.panel(court,'../textures/university-sash',x,14.42,d+.19,1.34,1.61);
    B.tri('solid',ivory,[court.at(x-.87,16.16,d+.19),court.at(x+.87,16.16,d+.19),court.at(x,16.68,d+.19)]);
    for(const side of [-1,1])strip(B,court,[x+side*.93,16.11],[x,16.68],.105,d+.225,limestone);
    B.block(court,x,16.10,d+.13,1.81,.104,.29,limestone);
  }
  B.block(court,0,14.29,.417,w,.104,.17,ivory);
  for(let j=0;j<=10;j++){
    const x=w*(j/10-.5);
    B.block(court,x,13.72,.403,.33,.63,.225,ivory);
    if(j===10)break;
    B.fine(()=>{
      for(let k=1;k<=8;k++){
        const center=x+.15+k*(w/10-.3)/9;
        B.block(court,center,13.72,.415,.083,.58,.105,ivory);
        B.block(court,center,13.84,.416,.13,.155,.145,limestone);
      }
    });
  }
  // Red flanking stair doors with radiating glazed fanlights. Neither blocks
  // the public centre passage between the courtyard and Plympton Street.
  for(const u of [-10.00,8.93]){
    B.block(court,u,.05,.52,1.44,3.08,.21,ivory);
    B.block(court,u,.09,.64,1.13,2.20,.085,0x6a2924);
    B.block(court,u,2.35,.64,1.13,.62,.069,0x2f3230);
    for(let i=-2;i<=2;i++)strip(B,court,[u,2.35],[u+i*.256,2.95-Math.abs(i)*.064],.031,.702,ivory);
    arch(B,court,u,2.35,.54,.04,.669,.042,ivory);
    for(const x of [-.25,.25])for(const [y,rise] of [[.24,.46],[.81,.30],[1.23,.87]]){
      B.block(court,u+x,y,.697,.41,rise,.029,0x4a2321);
      B.block(court,u+x,y+.036,.717,.35,rise-.071,.030,0x78312a);
    }
    B.block(court,u+.47,.98,.739,.053,.23,.06,0xc2a472);
    B.block(court,u,.005,.72,1.56,.10,.61,stone);
    // Wall-hung tapered lantern bracket photographed above each fanlight.
    B.block(court,u,3.24,.714,.089,.13,.5,iron);
    B.block(court,u,3.32,.91,.27,.36,.26,0xd4cdae);
    for(const s of [-1,1]){
      strip(B,court,[u+s*.11,3.31],[u+s*.16,3.70],.034,1.06,iron);
      strip(B,court,[u+s*.18,3.70],[u,3.88],.062,1.05,iron);
    }
    B.block(court,u,3.68,.918,.39,.054,.34,iron);
    B.block(court,u,3.28,.918,.24,.06,.23,iron);
  }
  const street=elevationFrame(-37.20,47.80,-.9145,-.4046);
  arch(B,street,0,2.25,1.63,.38,.24,.17,limestone);
  for(const s of [-1,1])for(let j=0;j<7;j++)B.block(street,s*1.82,j*.32+.02,.32,.38,.308,.24,limestone);
  B.block(street,0,3.97,.41,.43,.30,.19,ivory);
  for(const p of windows){
    const top=p.y+p.h,large=p.w>1.6;
    B.block(court,p.x,p.y+p.h*.5,.34,p.w,.040,.05,ivory);
    B.block(court,p.x,top,.479,p.w+.14,.157,.07,0x8b4e3f);
    for(const s of [-1,1]){
      B.block(court,p.x+s*(p.w-.071)/2,p.y,.346,.071,p.h,.12,ivory);
      if(large)B.block(court,p.x+s*p.w*.288,p.y,.342,.065,p.h,.095,ivory);
    }
    B.fine(()=>{
      for(const dy of [0,p.h-.07])B.block(court,p.x,p.y+dy,.348,p.w,.07,.11,ivory);
      const count=large?6:4;
      for(let j=1;j<count;j++)B.panel(court,'solid',p.x+(j/count-.5)*p.w,p.y,.32,.021,p.h,0xe6dfcf);
      for(let k=1;k<6;k++)B.panel(court,'solid',p.x,p.y+p.h*k/6,.322,p.w,.021,0xe6dfcf);
    });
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
  // Retain the registered glass and original reveal depths. Continue the
  // brick courses around the opening, independent of the panorama resolution.
  photographicWall(B,f,'lowell-court',width,y,.49,windows,{r:1.64,spring:2.25},'../houses/eliot-brick');
  for(const p of windows){
    courtSash(B,f,p.x,p.y,.32,p.w,p.h,4,p.h>1.7?6:4);
    for(const s of [-1,1])B.block(f,p.x+s*(p.w/2+.026),p.y,.49,.055,p.h,.085,ivory);
    B.block(f,p.x,p.y+p.h,.49,p.w+.11,.071,.084,ivory);
    B.block(f,p.x,p.y+p.h+.08,.51,p.w+.40,.14,.16,redBrick);
  }
  // Splayed rowlocks span the tunnel without narrowing its mouth.
  arch(B,f,0,2.25,1.64,.33,.49,.043,0xb89074);
  B.fine(()=>{
    for(let i=0;i<35;i++){
      const p=(j,r)=>f.at(Math.cos(j*Math.PI/35)*r,2.25+Math.sin(j*Math.PI/35)*r,.565);
      B.quad('solid',[0x965543,0xa4624d,0x92523f][i%3],p(i,1.64),p(i,1.97),p(i+.92,1.97),p(i+.92,1.64));
    }
  });
  B.block(f,0,4.22,.53,width,.091,.25,0x914d3b);
  lowellCrest(B,f);
  lowellTowerTrim(B,elevationFrame);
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
