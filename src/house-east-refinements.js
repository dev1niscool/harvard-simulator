import {room,glassDoor} from './quincy-details.js';
import {matherTowerRing,matherWallFrame} from './mather-complex.js';
// Exterior shapes measured against the Cambridge survey. Source photographs and
// camera positions for each House are indexed in research/east-house-details.md.
import {createElevationBatch, elevationFrame as frame} from './house-upgrades.js';
import {roofPhotograph} from './architectural-roofs.js';

const materials = new URL('../assets/textures/', import.meta.url);
const groupName = 'East House architectural details';
const cream = 0xe7e1cf, stone = 0xc6bda5, darkIron = 0x353933;
const pi = Math.PI;

function wallFrame(b, i) {
  const a=b.ring[i], c=b.ring[(i+1)%b.ring.length];
  return frame((a[0]+c[0])/2,(a[1]+c[1])/2,c[1]-a[1],a[0]-c[0]);
}

function column(B,f,u,d,profile,color,sides=12) {
  for (let j=1;j<profile.length;j++) {
    const [low,r0]=profile[j-1], [high,r1]=profile[j];
    for(let k=0;k<sides;k++) {
      const point=(i,r,y)=>f.at(u+r*Math.cos(2*pi*i/sides),y,d+r*Math.sin(2*pi*i/sides));
      B.quad('solid',color,point(k+1,r0,low),point(k,r0,low),point(k,r1,high),point(k+1,r1,high));
    }
  }
}

// Extrude a polygonal moulding in the wall plane. Its flank and soffit are
// important in the bell openings, which can be seen against the opposite sky.
function extrusion(B,f,outline,back,front,color) {
  const base=outline[0];
  for(let i=1;i<outline.length-1;i++){
    B.tri('solid',color,[base,outline[i],outline[i+1]].map(p=>f.at(...p,front)));
    B.tri('solid',color,[base,outline[i+1],outline[i]].map(p=>f.at(...p,back)));
  }
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    B.quad('solid',color,f.at(...a,front),f.at(...b,front),f.at(...b,back),f.at(...a,back));
  }
}

function stroke(B,f,a,b,width,d,thick,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],k=width*.5/Math.hypot(dx,dy),px=-dy*k,py=dx*k;
  extrusion(B,f,[[a[0]+px,a[1]+py],[b[0]+px,b[1]+py],[b[0]-px,b[1]-py],[a[0]-px,a[1]-py]],d-thick/2,d+thick/2,color);
}

function pediment(B,f,u,y,d,w,rise,depth,color){
  extrusion(B,f,[[u-w/2,y],[u+w/2,y],[u,y+rise]],d-depth,d,color);
  B.block(f,u,y-.12,d-.14,w+.27,.17,depth+.27,stone);
  for(const side of [-1,1])stroke(B,f,[u+side*(w/2+.08),y+.04],[u,y+rise+.04],.16,d+.035,.22,cream);
}

function pane(B,f,u,y,d,w,h) {
  const l=u-w/2,r=u+w/2,back=d+.025,front=d+.145;
  // Use the uninterrupted glass area of a local sash photograph for all
  // lights. The surrounding frame, muntins and meeting rail have their own
  // thickness, so the sash casts narrow shadows in a raking view.
  const xyz=[f.at(l,y,back),f.at(r,y,back),f.at(r,y+h,back),f.at(l,y+h,back)];
  const uv=[[.015,.184],[.778,.184],[.778,.834],[.015,.834]];
  for(const tri of [[0,1,2],[0,2,3]])B.tri('university-sash',0xebede6,tri.map(j=>xyz[j]),tri.map(j=>uv[j]));
  for(const x of [l,r])B.block(f,x,y-.03,front,.084,h+.07,.19,cream);
  B.block(f,u,y+h-.035,front,w+.15,.085,.20,cream);
  B.block(f,u,y-.085,front,w+.22,.12,.24,stone);
  B.fine(()=>{
    for(const x of [l+w/3,l+2*w/3])B.block(f,x,y,back+.027,.029,h,.042,cream);
    for(const fraction of [.25,.50,.75])B.block(f,u,y+h*fraction,back+.037,w,fraction===.5?.063:.03,.053,cream);
  });
}

function shutteredSash(B,f,u,y,d,w,h) {
  pane(B,f,u,y,d,w,h);
  for(const side of [-1,1]){
    const sx=u+side*w*.76;
    B.block(f,sx,y,d+.015,w*.43,h,.095,0x2b3833);
    B.fine(()=>{
      for(let i=1;i<9;i++)B.block(f,sx,y+i*h/10,d+.068,w*.35,.044,.048,0x47534b);
    });
  }
}

function apthorp(B) {
  // Cambridge Historical Commission case 4079, sheets 8–11: a projecting
  // pavilion framed by engaged square pilasters. The stoop alone stands out
  // into the garden. The third-floor sash is shorter than the two lower rows.
  const f=frame(-4.14,-126.30,-.326,.945);
  for(const [row,y,h] of [[0,1.16,2.12],[1,4.83,2.03],[2,8.23,1.54]]){
    for(const u of [-5.92,-3.45,0,3.45,5.92]){
      if(row===0&&u===0)continue;
      shutteredSash(B,f,u,y,u===0&&row<2?.69:.20,1.26,h);
    }
  }
  for(const u of [-7.74,-2.23,2.23,7.74]){
    const d=Math.abs(u)<3?.75:.21;
    B.block(f,u,.10,d,.76,.66,.30,stone);
    B.block(f,u,.76,d,.64,.24,.29,cream);
    B.block(f,u,1.0,d,.46,6.65,.24,cream);
    for(const off of [-.15,-.05,.05,.15])B.block(f,u+off,1.19,d+.128,.026,6.29,.025,0xd1cbb6);
    B.block(f,u,7.65,d,.65,.18,.31,stone);
    B.block(f,u,7.82,d,.77,.20,.38,cream);
  }
  B.block(f,0,7.97,.36,16.35,.17,.50,cream);
  pediment(B,f,0,8.13,.99,5.68,1.42,.48,0xdfd8c3);
  B.block(f,0,.75,.97,2.38,.18,1.01,stone);
  for(let i=0;i<5;i++)B.block(f,0,0,1.46+(4-i)*.28,2.43,(i+1)*.16,.31,0xaa9c87);
  for(const side of [-1,1]){
    // The simple wrought handrails follow the flight on both sides.
    const root=f.at(side*1.12,0,0),rail=frame(root[0],root[2],-f.nz,f.nx);
    stroke(B,rail,[1.02,1.69],[1.53,1.69],.047,0,.047,darkIron);
    stroke(B,rail,[1.53,1.69],[2.65,.92],.047,0,.047,darkIron);
    for(const [d,y] of [[1.26,.83],[1.81,.60],[2.52,.18]])B.block(f,side*1.12,y,d,.044,.85,.044,darkIron);
  }
  B.block(f,0,.84,.75,1.72,2.60,.17,cream);
  B.block(f,0,.85,.86,1.39,2.2,.09,0x2e3733);
  B.block(f,0,3.04,.87,1.39,.26,.07,0x62695f);
  for(const u of [-.345,.345])for(const y of [1.06,1.94])B.block(f,u,y,.925,.51,.68,.035,0x384239);
  B.block(f,0,3.37,.84,1.96,.16,.48,cream);
  for(const u of [-1.06,1.06]){
    B.block(f,u,2.32,.82,.15,.24,.15,0xc6b7a2);
    B.block(f,u,2.57,.82,.22,.06,.19,darkIron);
    B.block(f,u,2.28,.82,.18,.05,.18,darkIron);
  }

  const north=frame(.40,-139.75,.326,-.945),east=frame(5.84,-130.40,.945,.326),west=frame(-9.60,-135.70,-.945,-.326);
  for(const [y,h] of [[1.14,1.97],[4.82,2.04],[8.24,1.50]]){
    for(const u of [-5.62,-3.01,0,3.01,5.62]) {
      if(y<2&&u===0)continue;
      pane(B,north,u,y,.15,1.20,h);
    }
    // The 1931 glazed room and the low side wings hide some first-floor
    // openings on the main block. Upstairs the sides have three axes.
    if(y<2)continue;
    for(const side of [east,west])for(const u of [-3.67,0,3.67]){
      if(side===east&&u===0&&y<6)continue;
      shutteredSash(B,side,u,y,.18,1.05,h);
    }
  }
  B.block(north,0,.85,.17,1.57,2.16,.14,cream);
  B.block(north,0,.88,.26,1.25,2.00,.09,0x454941);
  B.block(north,0,.44,.80,2.50,.39,1.54,stone);

  const conservatory=frame(5.80,-124.85,-.326,.945);
  B.panel(conservatory,'solid',0,1.21,.13,3.37,3.18,0x7b8b86);
  for(const x of [-1.63,-1.08,-.54,0,.54,1.08,1.63]){
    B.block(conservatory,x,1.22,.17,.085,3.1,.12,cream);
  }
  for(const y of [1.21,3.46,4.32])B.block(conservatory,0,y,.17,3.41,.105,.14,cream);
  const glassEnd=frame(8.0,-126.15,.945,.326);
  for(let j=0;j<6;j++){
    const a=-1.95+j*.65,b=a+.65,top=x=>4.36+(x+1.95)*1.48/3.90;
    B.quad('solid',0x7b8b86,glassEnd.at(a,1.2,.14),glassEnd.at(b,1.2,.14),glassEnd.at(b,top(b),.14),glassEnd.at(a,top(a),.14));
    B.block(glassEnd,a,1.2,.20,.064,top(a)-1.20,.13,cream);
  }
  for(const y of [1.20,3.46,4.35])B.block(glassEnd,0,y,.20,3.9,.085,.14,cream);
  B.quad('solid',0x8c9b97,conservatory.at(-1.72,4.40,.14),conservatory.at(1.72,4.40,.14),conservatory.at(1.72,5.92,-3.85),conservatory.at(-1.72,5.92,-3.85));
  for(const x of [-1.67,-1.10,-.55,0,.55,1.10,1.67]){
    B.quad('solid',cream,conservatory.at(x-.035,4.45,.15),conservatory.at(x+.035,4.45,.15),conservatory.at(x+.035,5.97,-3.85),conservatory.at(x-.035,5.97,-3.85));
  }
}

function arcCasing(B,f,u,spring,radius,band,depth,color){
  for(let k=0;k<14;k++){
    const a=k*pi/14,b=(k+1)*pi/14;
    const point=(t,r)=>[u+r*Math.cos(t),spring+r*Math.sin(t)];
    extrusion(B,f,[point(a,radius),point(a,radius+band),point(b,radius+band),point(b,radius)],depth-.18,depth,color);
  }
}

function arcadeStage(B,centre,sides,apothem,bottom,top,count,radius,sill,spring) {
  const faceWidth=2*apothem*Math.tan(pi/sides),pitch=faceWidth/count;
  for(let i=0;i<sides;i++){
    const a=Math.atan2(centre.nz,centre.nx)+2*pi*i/sides;
    const f=frame(centre.x,centre.z,Math.cos(a),Math.sin(a));
    B.block(f,0,bottom,apothem-.12,faceWidth+.04,sill-bottom,.44,cream);
    for(let j=0;j<count;j++){
      const u=(j+.5-count/2)*pitch,sideWidth=pitch*.5-radius;
      for(const sign of [-1,1]){
        B.block(f,u+sign*(radius+sideWidth/2),sill,apothem-.13,sideWidth,top-sill,.45,cream);
        B.block(f,u+sign*(radius+.045),sill,apothem+.04,.09,spring-sill,.16,stone);
      }
      B.fine(()=>{
        for(let k=0;k<14;k++){
          const a=pi*k/14,b=pi*(k+1)/14,x0=u+Math.cos(a)*radius,x1=u+Math.cos(b)*radius;
          extrusion(B,f,[[x0,spring+Math.sin(a)*radius],[x1,spring+Math.sin(b)*radius],[x1,top],[x0,top]],apothem-.35,apothem+.06,cream);
        }
        arcCasing(B,f,u,spring,radius,.09,apothem+.11,stone);
      });
      // The arch remains open through the opposite face in the distant
      // skyline. At this scale six segments carry its curved soffit.
      B.distant(()=>{
        for(let k=0;k<6;k++){
          const rim=i=>[u+radius*Math.cos(pi*i/6),spring+radius*Math.sin(pi*i/6)];
          const left=rim(k),right=rim(k+1);
          const back=apothem-.35,front=apothem+.06;
          for(const d of [back,front])B.quad('solid',cream,f.at(...left,d),f.at(...right,d),f.at(right[0],top,d),f.at(left[0],top,d));
          B.quad('solid',cream,f.at(...left,back),f.at(...right,back),f.at(...right,front),f.at(...left,front));
        }
      });
    }
    // Raised pilaster strips are centered on the masonry webs, including the
    // corner returns. Each has a separate base and abacus.
    B.fine(()=>{
      for(let j=0;j<=count;j++){
        const u=(j-count/2)*pitch,shaft=(pitch-2*radius)*.52;
        B.block(f,u,sill+.13,apothem+.10,shaft,spring+radius-sill+.17,.23,cream);
        B.block(f,u,sill,apothem+.10,shaft+.17,.17,.34,stone);
        B.block(f,u,spring+radius+.28,apothem+.10,shaft+.19,.20,.32,cream);
      }
    });
    B.block(f,0,top-.20,apothem+.03,faceWidth+.11,.20,.32,cream);
  }
}

function dunster(B) {
  const f=frame(86.9103,254.6805,-.914,.406);
  arcadeStage(B,f,8,3.07,28.43,37.19,1,.56,30.13,34.95);
  // The clock stage has a segmental hood above each dial. The four broken
  // cornices can be read from oblique views below the lantern.
  for(let i=0;i<4;i++){
    const a=Math.atan2(f.nz,f.nx)+i*pi/2,side=frame(f.x,f.z,Math.cos(a),Math.sin(a));
    const curve=x=>27.59+.57*(1-(x/2.5)**2);
    for(let j=0;j<16;j++){
      const l=-2.5+5*j/16,r=-2.5+5*(j+1)/16;
      stroke(B,side,[l,curve(l)],[r,curve(r)],.15,4.25,.35,cream);
    }
  }
}

function lowell(B){
  const f=frame(-100.588,-14.311,-.382,.924);
  arcadeStage(B,f,4,4.25,26.84,34.92,3,.80,27.29,32.26);
  arcadeStage(B,f,8,2.66,36.84,42.54,1,.60,37.14,40.67);
  arcadeStage(B,f,8,.96,45.14,46.80,1,.22,45.25,46.18);
  // A low support beam and flared bronze bell are visible behind the lower
  // openings in the north-facing photograph. Keep the side lights clear.
  B.block(f,0,32.35,-.26,.29,.30,5.42,0x534d42);
  column(B,f,0,-.26,[[29.04,1.02],[29.12,1.04],[29.22,.99],[29.42,.74],[29.95,.52],[30.58,.39],[30.72,.33],[30.81,.05]],0x625f50,20);
  B.block(f,0,30.76,-.26,.14,1.61,.13,darkIron);
}

function archedWindow(B,f,u,y,d,w,h) {
  const radius=w/2,spring=y+h-radius;
  B.panel(f,'solid',u,y,d,w,h-radius,0x455053);
  for(let j=0;j<14;j++){
    const p=k=>f.at(u+radius*Math.cos(pi*k/14),spring+radius*Math.sin(pi*k/14),d);
    B.tri('solid',0x4d5b60,[f.at(u,spring,d),p(j),p(j+1)]);
  }
  B.fine(()=>arcCasing(B,f,u,spring,radius,.10,d+.11,cream));
  for(const side of [-1,1])B.block(f,u+side*(radius+.05),y,d+.04,.105,spring-y,.16,cream);
  B.fine(()=>{
    for(const k of [-1,0,1])B.block(f,u+radius*k/2,y,d+.045,.035,spring-y,.05,cream);
    for(let j=1;j<=4;j++)B.block(f,u,y+(spring-y)*j/4,d+.046,w,.035,.05,cream);
    for(let i=1;i<6;i++){
      const a=i*pi/6;
      stroke(B,f,[u,spring],[u+radius*Math.cos(a),spring+radius*Math.sin(a)],.035,d+.05,.038,cream);
    }
  });
}

function brickPier(B,f,u,w,h,d=0){
  B.block(f,u,.08,d,w-.02,h-.11,w-.02,0x926451);
  for(const [back,color] of [[false,0xe0c4af],[true,0xd3bba6]]){
    const front=d+(back?-1:1)*w*.5;
    B.panel(f,'../references/river-streets/pier-brick',u,.15,front,w,h-.15,color,[w/.89,(h-.15)/.66]);
  }
  B.block(f,u,.02,d,w+.10,.14,w+.10,stone);
  B.block(f,u,h-.06,d,w+.16,.13,w+.16,stone);
  B.block(f,u,h+.06,d,w+.08,.085,w+.08,cream);
}

function fence(B,f,l,r,base,top,d=0){
  const span=r-l,n=Math.round(span/.18);
  for(let i=0;i<=n;i++){
    const picket=()=>B.block(f,l+i*span/n,base,d,.035,top-base+((i%2)*.05),.04,darkIron);
    if(i===n||i%5===0)picket();
    else B.fine(picket);
  }
  for(const y of [base+.15,top-.22]) B.block(f,(l+r)/2,y,d,span,.055,.06,darkIron);
}

function mckinlock(B){
  const f=frame(-37.25,110.25,-.320,.948);
  // The measured court wall is about one metre behind the footprint.
  const d=-.72;
  B.block(f,0,.06,d+.034,6.83,3.65,.17,0xcec6b2);
  for(const u of [-9.1,-6.49,6.49,9.10]) archedWindow(B,f,u,.73,d,1.45,2.72);
  for(const u of [-2.88,-2.05,2.05,2.88]){
    B.block(f,u,3.80,d+.49,.52,.24,.54,stone);
    column(B,f,u,d+.49,[[4.02,.245],[4.15,.28],[4.24,.22],[9.83,.196],[9.90,.26],[10.05,.29]],cream);
  }
  B.block(f,0,3.64,d+.10,7.53,.30,1.37,stone);
  B.block(f,0,4.07,d+.46,4.07,.15,.28,cream);
  B.block(f,0,4.79,d+.46,4.13,.13,.29,cream);
  B.fine(()=>{
    const profile=[[4.18,.071],[4.25,.091],[4.38,.063],[4.49,.090],[4.67,.043],[4.78,.082]];
    for(let i=0;i<12;i++)column(B,f,(i-5.5)*.34,d+.46,profile,cream,8);
  });
  pane(B,f,0,4.23,d+.10,1.62,3.53);
  pediment(B,f,0,10.32,d+1.0,7.58,1.90,1.11,0xd8d0bd);
  for(let i=0;i<24;i++) {
    const point=(j,r)=>[r*Math.cos(pi*j/12),11.13+r*Math.sin(pi*j/12)];
    const a=point(i,.40),b=point(i+1,.40);
    B.tri('solid',0x596360,[f.at(0,11.13,d+1.02),f.at(...a,d+1.02),f.at(...b,d+1.02)]);
    extrusion(B,f,[a,point(i,.50),point(i+1,.50),b],d+1.01,d+1.10,cream);
  }
  archedWindow(B,f,0,.30,d+.22,2.16,2.95);
  B.block(f,0,.36,d+.246,1.53,1.63,.065,0x344b43);
  B.block(f,0,.45,d+.303,1.22,1.28,.046,0x40584b);
  // OSM's gate node 12036733630 and the fence endpoints follow the outside
  // of the south lawn. The open leaves preserve the game's route into court.
  const gate=frame(-48.60,142.70,-.313,.95);
  // In Austin512's photograph the crest rises from a horizontal grille.
  // Keep the shoulder passage open beneath this ironwork.
  for(const y of [2.60,2.80])B.block(gate,0,y,0,3.54,.055,.064,darkIron);
  function scroll(u,y,r,sign,phase){
    const points=[];
    for(let k=0;k<=14;k++){
      const t=k/14,a=phase+t*2.2*pi,rad=r*(1-.86*t);
      points.push([u+sign*rad*Math.cos(a),y+rad*Math.sin(a)]);
    }
    for(let i=1;i<points.length;i++)stroke(B,gate,points[i-1],points[i],.033,.015,.045,darkIron);
  }
  B.block(gate,0,2.65,0,.065,1.28,.07,darkIron);
  for(const side of [-1,1]){
    const ridge=[[1.50,2.81],[1.11,2.93],[.78,3.20],[.60,3.48],[.30,3.56],[.09,3.79]];
    for(let i=1;i<ridge.length;i++)stroke(B,gate,[side*ridge[i-1][0],ridge[i-1][1]], [side*ridge[i][0],ridge[i][1]],.049,.02,.056,darkIron);
    for(const [u,y,r,phase] of [[1.28,2.73,.12,0],[.97,2.92,.14,1.4],[.62,3.05,.21,-1.7],[.29,3.23,.22,1.6],[.32,3.56,.13,pi],[.085,3.86,.075,2]])B.fine(()=>scroll(u*side,y,r,side,phase));
  }
  for(const side of [-1,1]){
    brickPier(B,gate,side*2.14,.86,3.22);
    column(B,gate,side*2.14,0,[[3.35,.26],[3.42,.23],[3.50,.11],[3.58,.15],[3.65,.20],[3.77,.23],[3.89,.20],[3.98,.12],[4.01,.04]],stone);
    B.block(gate,side*2.14,2.39,.45,.48,.55,.12,stone);
    column(B,gate,side*2.14,.53,[[2.47,.08],[2.59,.17],[2.73,.17],[2.78,.09]],cream,8);
    brickPier(B,gate,side*4.45,.51,2.54);
    const l=side>0?2.59:-4.16,r=side>0?4.16:-2.59;
    fence(B,gate,l,r,.09,2.41);
    const edge=side*17.62,inner=side*4.73;
    const a=Math.min(edge,inner),b=Math.max(edge,inner);
    B.block(gate,(a+b)/2,.04,0,b-a,.62,.34,0x956958);
    B.panel(gate,'../references/river-streets/pier-brick',(a+b)/2,.05,.183,b-a,.60,0xebcbbc,[(b-a)/.89,.60/.66]);
    fence(B,gate,a,b,.67,2.08);
    const hinge=gate.at(side*1.66,0,-.04);
    const leaf=frame(hinge[0],hinge[2],gate.nz*side,-gate.nx*side);
    fence(B,leaf,side>0?0:-1.65,side>0?1.65:0,.09,2.50);
  }
}

function mather(B){
  // The narrow stair tower is poured concrete flanking one deeply shadowed
  // vertical slot. Sloping concrete returns interrupt the slot at plant levels.
  for(const i of [1,3]){
    const f=matherWallFrame(frame,matherTowerRing[i],matherTowerRing[(i+1)%4]);
    const width=f.width,face=.56,back=.07;
    const mid=i===1?1.38:-1.38,l=mid-1.41,r=mid+1.41;
    for(const [left,right] of [[-width/2,l],[r,width/2]]){
      B.panel(f,'../east-house-details/board-concrete',(left+right)/2,.03,face,right-left,56.82,0xffffff,[(right-left)/4.2,56.82/3.1]);
      const n=Math.round((right-left)/1.23);
      for(let j=1;j<n;j++)B.panel(f,'solid',left+j*(right-left)/n,.04,face+.008,.035,56.20,0xa7a393);
    }
    function concrete(y,h){
      B.block(f,mid,y,face-.14,r-l,h,.28,0xbab6a5);
    }
    const bands=[[.08,10.35,1],[11.98,28.67,6],[30.38,41.70,4],[43.52,52.18,3]];
    let previous=.035;
    for(const [bottom,top,rows] of bands){
      concrete(previous,bottom-previous);
      B.panel(f,'solid',mid,bottom,back,r-l,top-bottom,0x7f827a);
      for(const side of [l,r]){
        B.quad('solid',0x96988b,f.at(side,bottom,back),f.at(side,bottom,face),f.at(side,top,face),f.at(side,top,back));
      }
      const floor=(top-bottom)/rows;
      for(let j=0;j<rows;j++){
        const y=rows===1?top-2.36:bottom+(j+.36)*floor,winH=rows===1?1.38:floor*.46;
        B.block(f,mid,y,back+.036,2.20,winH,.075,0x393a36);
        const xy=[[-1.02,.06],[1.02,.06],[1.02,winH-.06],[-1.02,winH-.06]];
        // Two glazed lights photographed inside the west-end shadow reveal.
        const uv=[[.547,.828],[.711,.815],[.711,.866],[.547,.877]];
        for(const tri of [[0,1,2],[0,2,3]]) B.tri('../houses/concrete-end',0xffffff,tri.map(k=>f.at(mid+xy[k][0],y+xy[k][1],back+.086)),tri.map(k=>uv[k]));
        B.fine(()=>B.block(f,mid+.08,y+.06,back+.10,.071,winH-.12,.065,0x464942));
      }
      const foot=i===1?l:r,other=i===1?r:l;
      extrusion(B,f,[[foot,bottom],[other,bottom],[foot,bottom+1.49]],back,face,0xb3b1a2);
      previous=top;
    }
    concrete(previous,56.85-previous);
    for(let y=.65;y<55;y+=2.95)for(const [left,right] of [[-width/2,l],[r,width/2]]){
      B.panel(f,'solid',(left+right)/2,y,face+.012,right-left,.026,0x9d9b8c);
    }
  }
}

function qube(B){
  const f=frame(2.01,65.16,-.407,.914);
  const w=10.96,len=13.04,base=2.72;
  // The 438-8 survey supplies the volume and roof. The municipal block's
  // floor-level walls have been replaced by freestanding concrete supports.
  for(const u of [-3.91,3.91])for(const d of [-4.93,4.93]){
    column(B,f,u,d,[[.03,.36],[base,.36]],0xb9b4a3,20);
  }
  B.block(f,0,base,0,w,.39,len,0xb9b3a1);
  B.quad('solid',0xaaa492,f.at(-w/2,base,-len/2),f.at(w/2,base,-len/2),f.at(w/2,base,len/2),f.at(-w/2,base,len/2));
  for(let i=0;i<4;i++){
    const a=Math.atan2(f.nz,f.nx)+pi*i/2,side=frame(f.x,f.z,Math.cos(a),Math.sin(a)),span=i%2?len:w,dep=(i%2?w:len)/2;
    const wall=(u,bottom,ww,h)=>B.panel(side,'kirk-masonry',u,bottom,dep,ww,h,0xffe2c2,[ww/4.3,h/3.8]);
    if(i===0){
      // The photographer stands southwest of the Qube and looks across the
      // south balcony toward Stone Hall. The door occupies the west half.
      const l=-3.94,r=-1.21;
      wall((-span/2+l)/2,3.11,l+span/2,4.75);
      wall((span/2+r)/2,3.11,span/2-r,4.75);
      wall((l+r)/2,5.14,r-l,2.72);
      glassDoor(B,side,(l+r)/2,3.11,r-l,2.03,dep-.245);
      for(const u of [l,r])B.quad('solid',darkIron,side.at(u,3.11,dep),side.at(u,3.11,dep-.25),side.at(u,5.14,dep-.25),side.at(u,5.14,dep));
      for(const u of [l,r])B.block(side,u,3.11,dep-.064,.096,2.03,.19,0x5a5142);
      B.block(side,(l+r)/2,5.06,dep-.06,r-l,.085,.24,0x514d46);
    }else wall(0,3.11,span,4.75);
    room(B,side,0,7.86,span,.42,dep-.11,0x535d56);
    B.block(side,0,7.821,dep-.031,span,.06,.19,0x4f5048);
    B.block(side,0,8.294,dep-.02,span,.054,.21,0x4f5048);
    for(let j=1;j<8;j++)B.block(side,span*(j/8-.5),7.86,dep-.054,.068,.42,.11,0x424640);
    B.block(side,0,8.28,dep+.005,span+.16,.81,.34,0xbdb7a4);
  }
  const corners=[[-w/2,-len/2],[w/2,-len/2],[w/2,len/2],[-w/2,len/2]].map(([u,d])=>f.at(u,9.10,d));
  for(const triangle of [[0,1,2],[0,2,3]]){
    const xyz=triangle.map(i=>corners[i]),photo=roofPhotograph({id:'438-8'},...xyz);
    B.tri('../roofs/campus-0',0xffffff,xyz,photo.uv);
  }
  // Balcony and return stair on the south face, including the walking
  // surface, concrete stringer and the slender iron balusters above it.
  const terrace=(u,d,width,depth)=>{
    B.block(f,u,2.78,d,width,.33,depth,stone);
    const left=u-width/2,right=u+width/2,near=d-depth/2,far=d+depth/2;
    B.quad('solid',stone,f.at(left,2.78,near),f.at(right,2.78,near),f.at(right,2.78,far),f.at(left,2.78,far));
  };
  // The city records the freestanding platform as low polygon 999-559.
  // It measures 8.96 × 3.85 m and is linked to the gallery by a short neck.
  const neckEnd=9.47,terraceEnd=13.30;
  terrace(-2.07,(len/2+neckEnd)/2,6.58,neckEnd-len/2+.01);
  terrace(-3.18,(terraceEnd+neckEnd)/2,8.95,terraceEnd-neckEnd+.01);
  for(const u of [-6.76,.42])column(B,f,u,12.42,[[.03,.27],[2.78,.27]],stone);
  fence(B,f,-7.63,1.26,3.11,4.17,terraceEnd-.025);
  const returnRail=(u,d0,d1)=>{
    const [x,,z]=f.at(u,0,(d0+d1)/2);
    const side=frame(x,z,-f.nz,f.nx);
    fence(B,side,(d0-d1)/2,(d1-d0)/2,3.11,4.17);
  };
  returnRail(-7.63,neckEnd,terraceEnd);
  returnRail(1.26,len/2+.06,terraceEnd);
  // The stair returns toward Stone Hall under the outer deck. Its upper
  // landing occupies the western projection beyond the gallery footprint.
  const start=neckEnd,count=18,run=.285,h=3.11/count,u=-6.55;
  for(let j=0;j<count;j++){
    const d=start-(j+.5)*run,top=(count-j)*h;
    B.block(f,u,Math.max(0,top-.28),d,1.74,Math.min(.28,top),run+.012,stone);
    if(j%2===0)for(const side of [-.83,.83])B.block(f,u+side,top,d,.045,1.0,.045,darkIron);
  }
  const end=start-count*run;
  for(const side of [-.83,.83]){
    const [x,,z]=f.at(u+side,0,0),stair=frame(x,z,-f.nz,f.nx);
    stroke(B,stair,[start,3.01],[end,.01],.24,0,.14,stone);
    stroke(B,stair,[start,4.11],[end,1.07],.058,0,.057,darkIron);
  }
}

const models=[
  ['adams','395-5',apthorp],['dunster','513-1',dunster],['leverett','438-2',mckinlock],
  ['lowell','424-3',lowell],['mather','513-4',mather],['quincy','438-8',qube]
];

export function addEastHouseDetails(T,scene,world){
  const B=createElevationBatch(T,scene,materials,groupName,['kirk-masonry','../references/river-streets/pier-brick']);
  const footprints=new Map(world.buildings.map(b=>[b.id,b]));
  for(const [house,id,draw] of models){
    const b=footprints.get(id);
    if(!b?.ring?.length)continue;
    B.setHouse(house);
    draw(B,b);
  }
  B.finish();
  scene.getObjectByName(groupName).userData.webAnchor=true;
}
