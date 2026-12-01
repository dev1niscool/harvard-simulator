import {addStandishFront} from './standish-front.js';

// The two Winthrop entrances are the ends of one public through-walk. The gate
// axes and wing runs are registered to the city survey and OpenStreetMap.
const materialRoot = new URL('../assets/references/river-streets/', import.meta.url);
const iron = 0x323835, limestone = 0xc4bba6, lightStone = 0xd0c6b1;
const tau = Math.PI * 2;

function plane(x, z, ux, uz) {
  const length = Math.hypot(ux, uz);
  ux /= length;
  uz /= length;
  return {at: (u, y, d = 0) => [x + ux*u - uz*d, y, z + uz*u + ux*d]};
}

function span(a, b) {
  const dx = b[0]-a[0], dz = b[1]-a[1];
  return [plane((a[0]+b[0])/2, (a[1]+b[1])/2, dx, dz), Math.hypot(dx, dz)];
}

export function addRiverStreets(T, scene, createBatch) {
  const B = createBatch(T, scene, materialRoot, 'Mill Street and Memorial Drive gates');
  const silhouettes = [];
  function slab(f, u, bottom, d, w, h, thick, color, mat='solid') {
    if (mat === 'solid') { B.block(f, u, bottom, d, w, h, thick, color); return; }
    const l=u-w/2,r=u+w/2,back=d-thick/2,face=d+thick/2,y=bottom,top=y+h;
    const q=(a,b,c,e,run)=>B.quad(mat,color,f.at(...a),f.at(...b),f.at(...c),f.at(...e),[run/.88,h/.69]);
    q([l,y,face],[r,y,face],[r,top,face],[l,top,face],w);
    q([r,y,back],[l,y,back],[l,top,back],[r,top,back],w);
    q([r,y,face],[r,y,back],[r,top,back],[r,top,face],thick);
    q([l,y,back],[l,y,face],[l,top,face],[l,top,back],thick);
    B.quad('solid',0xa38570,f.at(l,top,face),f.at(r,top,face),f.at(r,top,back),f.at(l,top,back));
  }
  function collider(f, u, y, d, w, h, depth) {
    const l=u-w/2, r=u+w/2, a=d-depth/2, b=d+depth/2;
    const v=[[l,y,a],[r,y,a],[r,y+h,a],[l,y+h,a],[l,y,b],[r,y,b],[r,y+h,b],[l,y+h,b]].map(p=>f.at(...p));
    for (const [i,j,k] of [[0,1,2],[0,2,3],[5,4,7],[5,7,6],[4,0,3],[4,3,7],[1,5,6],[1,6,2],[3,2,6],[3,6,7],[4,5,1],[4,1,0]]) silhouettes.push(...v[i],...v[j],...v[k]);
  }
  // Rectangular forged straps. They have real thickness on both sides of the gate.
  function strap(f, points, w, depth, d=0, color=iron) {
    const corners=points.map(([x,y],i)=>{
      const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1, dx=(a[1]-b[1])/len*w/2,dy=(b[0]-a[0])/len*w/2;
      return [f.at(x+dx,y+dy,d+depth/2),f.at(x-dx,y-dy,d+depth/2),f.at(x-dx,y-dy,d-depth/2),f.at(x+dx,y+dy,d-depth/2)];
    });
    for (let i=1;i<corners.length;i++) for(let side=0;side<4;side++) {
      const j=(side+1)%4;
      B.quad('solid',color,corners[i-1][side],corners[i-1][j],corners[i][j],corners[i][side]);
    }
  }
  function spindle(f,u,d,profile,color,n=12) {
    function lathe(points,sides){
      for(let j=1;j<points.length;j++)for(let i=0;i<sides;i++){
        const a=i*tau/sides,b=(i+1)*tau/sides,[lo,r0]=points[j-1],[hi,r1]=points[j];
        const pos=(theta,r,y)=>f.at(u+Math.cos(theta)*r,y,d+Math.sin(theta)*r);
        B.quad('solid',color,pos(a,r0,lo),pos(b,r0,lo),pos(b,r1,hi),pos(a,r1,hi));
      }
    }
    if(n<12){lathe(profile,n);return}
    B.fine(()=>lathe(profile,n));
    B.distant(()=>lathe(profile.filter((p,i)=>i%2===0||i===profile.length-1),6));
  }
  function pickets(f,length,bottom,top,spear,d=0) {
    const count=Math.max(2,Math.round(length/.145));
    for(let i=0;i<count;i++) {
      const u=length*((i+.5)/count-.5);
      const bar=()=>slab(f,u,bottom,d,.026,top-bottom,.032,iron);
      if(i%4===0||i===count-1)bar();
      else B.fine(bar);
      if(spear)B.fine(()=>spindle(f,u,d,[[top-.035,.016],[top+.022,.038],[top+.118,0]],iron,4));
    }
    for(const y of [bottom+.09,top-.10]) slab(f,0,y,d,length,.042,.046,iron);
  }
  function fence(a,b,base,top,stoneBase=false) {
    const [f,w]=span(a,b);
    slab(f,0,.022,0,w,.13,.32,limestone);
    if(base>.18) {
      slab(f,0,.14,0,w,base-.14,.31,stoneBase?limestone:0xffffff,stoneBase?'solid':'pier-brick');
      slab(f,0,base-.025,0,w,.08,.36,stoneBase?lightStone:0x956954);
    }
    pickets(f,w,base+.025,top,true);
    collider(f,0,.03,0,w,top+.06,.14);
  }
  function pier(f,u,w,h,finial) {
    slab(f,u,.02,0,w+.10,.20,w+.12,limestone);
    slab(f,u,.22,0,w,h-.22,w+.03,0xffffff,'pier-brick');
    for(const [y,ext,dh] of [[h,-.01,.065],[h+.065,.08,.09],[h+.155,.16,.075],[h+.23,.11,.08]])slab(f,u,y,0,w+ext,dh,w+ext+.05,lightStone);
    collider(f,u,.02,0,w+.06,h+.28,w+.06);
    if(!finial)return;
    const profile=finial==='urn'?
      [[0,.28],[.06,.30],[.10,.22],[.19,.13],[.24,.12],[.31,.19],[.40,.24],[.53,.23],[.61,.29],[.66,.28],[.69,.19],[.72,.15],[.76,.08],[.80,.11],[.91,.07],[.98,0]]:
      [[0,.23],[.08,.21],[.15,.095],[.21,.12],[.26,.19],[.39,.22],[.52,.18],[.63,.11],[.71,.035],[.75,0]];
    spindle(f,u,0,profile.map(([y,r])=>[y+h+.31,r]),lightStone,20);
    if(finial==='acorn'){
      for(let i=0;i<10;i++){
        const a=i*tau/10,b=a+.24,base=h+.31;
        const P=(r,t,y)=>f.at(u+r*Math.cos(t),base+y,r*Math.sin(t));
        B.tri('solid',0xb4aa95,[P(.197,a-.09,.27),P(.224,b,.40),P(.188,b+.12,.50)]);
        B.tri('solid',lightStone,[P(.224,b,.40),P(.192,b+.10,.52),P(.096,b+.17,.62)]);
      }
    }
  }
  // Wrought S-scrolls wrap towards their tips. A second tier is mounted on the
  // reverse of each gate, visible when returning from the river.
  function scroll(f,x,y,r,flip,phase,stretch=1,color=iron) {
    const p=[];
    for(let i=0;i<=20;i++) {
      const t=i/20,k=r*(1-.85*t),angle=phase+t*1.34*tau;
      p.push([x+flip*k*Math.cos(angle),y+stretch*k*Math.sin(angle)]);
    }
    B.fine(()=>strap(f,p,.046,.057,.038,color));
    // The broad curls carry the crest's outline above its two horizontal
    // rails. A few chords keep that outline visible across the Yard.
    if(r>=.19)B.distant(()=>strap(f,p.filter((v,i)=>i%4===0),.046,.057,.038,color));
  }
  function gateCrest(f,half,base,kind) {
    const fly=kind==='fly',rise=fly?.50:.42;
    const crownX=x=>base+rise*Math.cos(Math.min(1,Math.abs(x)/(half*.64))*Math.PI/2);
    for(const [dy,thick] of [[0,.075],[.27,.092]]) {
      const p=[];for(let i=0;i<=32;i++){const x=-half+2*half*i/32;p.push([x,crownX(x)+dy]);}
      strap(f,p,thick,.087,.0);
    }
    for(let i=-3;i<=3;i++) {
      const x=half*i/4;
      scroll(f,x,crownX(x)+.15,.113,i<0?-1:1,Math.PI*.52,.82);
    }
    const lift=base+rise+.27;
    for(const sign of [-1,1]) {
      const motif=(u,v,r,phase,sy=1)=>scroll(f,sign*u*half,lift+v,r,sign,phase,sy);
      motif(.76,-.04,.35,.72*Math.PI,.97);motif(.49,.24,.36,1.24*Math.PI,1.03);
      motif(.29,.49,.24,.42*Math.PI,1.08);motif(.20,.75,.24,1.67*Math.PI,.94);
      motif(.12,1.00,.16,1.15*Math.PI,1.12);
      // Tapered acanthus leaves sit in front of the swirls. The Mill Street
      // example has coloured leaves; the river gate's foliage is iron.
      for(const [u,y,scale] of [[.72,-.03,.86],[.52,.14,.82],[.35,.51,.67],[.17,.84,.50]]){
        const pos=(x,h,d)=>f.at(sign*(half*u+x*scale),lift+y+h*scale,d);
        for(let j=0;j<4;j++){
          const t=j/4,leafColor=fly?0x363d38:0x547358;
          const a=pos(.12*t,.34*t,.069),b=pos(.12*(t+.25),.34*(t+.25),.075);
          B.tri('solid',leafColor,[a,b,pos(.12*t+.10-.012*j,.34*t+.03,.093)]);
          B.tri('solid',leafColor,[a,pos(.12*t-.064+.007*j,.34*t+.104,.089),b]);
        }
      }
      strap(f,[[.98*half*sign,base+.33],[.90*half*sign,base+.68],[.80*half*sign,base+.83],[.72*half*sign,base+.88]],.052,.061,.04);
      spindle(f,sign*.78*half,.03,[[lift+.18,.02],[lift+.26,.055],[lift+.37,0]],iron,4);
    }
    strap(f,[[0,lift+.85],[0,lift+1.24]],.055,.063,.02);
    spindle(f,0,.03,[[lift+1.16,.035],[lift+1.24,.07],[lift+1.35,0]],iron,5);
    const badge=fly?'fly-emblem':'winthrop-arms',bw=fly?.38:.46,bh=fly?.40:.54;
    for(const d of [.10,-.10]) B.panel(f,badge,0,lift+.16,d,bw,bh);
    if(fly) {
      for(const x of [-.245,.245])slab(f,x,lift+.10,.04,.04,.61,.065,iron);
      for(const y of [lift+.10,lift+.68])slab(f,0,y,.04,.53,.045,.065,iron);
      B.panel(f,'fly-date',0,base+rise+.06,.06,.27,.15);
    }
  }
  function foldedLeaves(f,half,base) {
    for(const sign of [-1,1]) {
      const root=f.at(sign*half,0,0),other=f.at(sign*(half-.09),0,-half*.73);
      const [leaf,w]=span([root[0],root[2]],[other[0],other[2]]);
      pickets(leaf,w,.08,base-.09,false);
      for(const y of [.12,.73,base-.35])slab(leaf,0,y,0,w,.05,.065,iron);
      collider(leaf,0,.03,0,w,base-.02,.07);
      const fixed=.23;slab(f,sign*(half-fixed/2),.04,.02,fixed,.046,.07,iron);
      for(const k of [0,1])slab(f,sign*(half-k*fixed),.045,0,.045,base,.065,iron);
    }
  }
  function courtGate(f,kind,half,pierWidth,height,crestBase) {
    for(const side of [-1,1]) pier(f,side*(half+pierWidth/2),pierWidth,height,kind==='fly'?'urn':'acorn');
    if(kind==='mill') B.panel(f,'winthrop-plaque',-half-pierWidth/2,2.31,pierWidth/2+.023,.47,.31);
    gateCrest(f,half,crestBase,kind);foldedLeaves(f,half,crestBase);
    collider(f,0,crestBase+.30,0,half*2,.30,.11);
  }
  function runs(points,base,height) {
    for(let i=1;i<points.length;i++)fence(points[i-1],points[i],base,height);
  }
  function intermediatePier(a,b,step,h,w) {
    const [f,len]=span(a,b),n=Math.ceil(len/step);
    for(let i=1;i<n;i++)pier(f,-len/2+len*i/n,w,h);
  }

  B.setHouse('Winthrop gate at Mill Street');
  const mill=plane(-188.65,50.86,-.971,-.238);
  courtGate(mill,'mill',1.23,.85,3.22,2.86);
  const millWest=[[-190.63,50.51],[-191.29,49.52],[-192.56,48.65],[-194.24,48.18],[-203.98,48.27],[-213.79,48.63],[-213.16,51.82]];
  const millEast=[[-186.65,51.32],[-185.75,51.00],[-185.06,50.40],[-184.53,49.97],[-172.91,52.55],[-166.79,54.36]];
  for(const p of [millWest,millEast]){
    runs(p,.73,2.25);
    pier(plane(...p[3],1,0),0,.55,2.28);
    intermediatePier(p[3],p[4],6.1,2.24,.53);
  }
  B.setHouse('Fly Club Gate at Memorial Drive');
  const fly=plane(-192.77,95.49,1,-.011);
  courtGate(fly,'fly',1.53,.88,3.82,3.18);
  const flyWest=[[-195.00,95.50],[-195.65,95.74],[-196.13,96.22],[-196.58,96.75],[-199.17,96.64],[-201.75,96.86],[-204.73,97.55]];
  const flyEast=[[-190.51,95.62],[-189.87,95.97],[-189.38,96.45],[-188.97,97.18],[-185.84,97.81],[-182.28,98.84]];
  for(const p of [flyWest,flyEast]){
    runs(p,.15,2.62);
    for(const i of [3,p.length-1])pier(plane(...p[i],1,0),0,.53,2.61);
  }

  // The courtyard panorama shows inverted-U bicycle stands immediately inside
  // the river gate. Their open centres and individual frames can be seen on foot.
  function rack(u) {
    const a=fly.at(u,0,-1.50), f=plane(a[0],a[2],.10,1);
    const path=[[-.38,.04],[-.38,.66]];
    for(let i=0;i<=12;i++){
      const t=Math.PI*(1-i/12);path.push([.36*Math.cos(t),.66+.20*Math.sin(t)]);
    }
    path.push([.38,.66],[.38,.04]);strap(f,path,.044,.046,0,iron);
    for(const x of [-.38,.38])slab(f,x,.035,0,.11,.035,.11,0x626762);
    collider(f,0,.05,0,.77,.79,.06);
  }
  function cityBike(u,d,color) {
    const p=fly.at(u,0,d),f=plane(p[0],p[2],-.14,1);
    for(const x of [-.54,.54]) {
      const rim=[];
      for(let i=0;i<=28;i++){const a=i*tau/28;rim.push([x+.32*Math.cos(a),.35+.32*Math.sin(a)]);}
      strap(f,rim,.037,.038,.03,0x303430);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/6,vx=.299*Math.cos(a),vy=.299*Math.sin(a);
        strap(f,[[x-vx,.35-vy],[x+vx,.35+vy]],.011,.014,.03,0x929890);
      }
    }
    for(const points of [[[-.54,.35],[-.15,.79],[.12,.35],[-.54,.35]], [[-.15,.79],[.36,.77],[.12,.35]],[[.54,.35],[.34,.82],[.38,.95]], [[-.15,.79],[-.19,.86]]])
      strap(f,points,.044,.044,.02,color);
    slab(f,-.19,.84,.02,.24,.055,.10,0x594a3b);
    slab(f,.38,.95,.015,.09,.033,.32,0x434744);
    spindle(f,.12,.045,[[.32,.06],[.39,.06]],0xaaa9a1,8);
  }
  for(const u of [-7.50,-6.60,-5.70,-4.80,4.50,5.40,6.30,7.20])rack(u);
  cityBike(-6.45,-1.55,0x65797f);cityBike(5.55,-1.48,0x465a52);

  // The outer river courtyards have their own paired pedestrian leaves. The
  // brick Standish piers carry globes; Gore's limestone piers carry brick
  // diamonds. Both differ from the urns of the public Kaneb through-walk.
  function riverCourt(a,b,c,kind) {
    const gore=kind==='gore',dir=[b[0]-a[0],b[1]-a[1]],f=plane(c[0],c[1],...dir);
    const half=gore?1.68:1.40,width=gore?.87:.79, height=gore?3.35:3.15;
    const end=(sign,x)=>{const p=f.at(sign*x,0,0);return [p[0],p[2]]};
    for(const sign of [-1,1]){
      const u=sign*(half+width/2);
      if(gore) {
        slab(f,u,.035,0,width+.18,.20,width+.24,limestone);
        slab(f,u,.235,0,width,2.86,width+.06,lightStone);
        // Inset brick lozenges, in horizontal courses, are visible on the outside of the pale piers.
        for(const y of [.88,1.57,2.27]){
          for(let j=-2;j<=2;j++){
            const count=3-Math.abs(j);
            for(let k=0;k<count;k++)slab(f,u+(k-(count-1)/2)*.093,y+j*.078,width/2+.038,.085,.06,.021,0x995c48);
          }
        }
        slab(f,u,3.095,0,width+.09,.15,width+.15,limestone);
      }else{
        slab(f,u,.035,0,width+.14,.17,width+.18,limestone);
        slab(f,u,.205,0,width,2.86,width+.09,0xffffff,'pier-brick');
      }
      slab(f,u,height-.07,0,width+.17,.11,width+.18,lightStone);
      slab(f,u,height+.04,0,width+.23,.09,width+.25,limestone);
      spindle(f,u,0,gore?[[height+.13,.24],[height+.23,.25],[height+.34,.11],[height+.48,.17],[height+.66,.16],[height+.78,.07],[height+.81,0]]:
        [[height+.13,.22],[height+.22,.21],[height+.29,.115],[height+.34,.095],[height+.38,.15],[height+.46,.19],[height+.56,.17],[height+.65,.09],[height+.68,0]],lightStone,18);
      const y=height-.59,d=width/2+.075;
      const shield=[[-.19,.19],[-.17,-.03],[-.10,-.16],[0,-.21],[.12,-.12],[.18,.01],[.19,.19],[0,.23],[-.19,.19]].map(([x,h])=>[u+x,y+h]);
      for(let i=1;i<shield.length;i++)B.tri('solid',0xb9ad95,[f.at(u,y,d),f.at(...shield[i-1],d),f.at(...shield[i],d)]);
      strap(f,shield,.044,.065,d+.01,lightStone);
      collider(f,u,.035,0,width+.09,height+.13,width+.12);
      const outer=sign<0?a:b,near=end(sign,half+width),service=end(sign,half+width+1.44);
      const [sf,sl]=span(near,service);pickets(sf,sl,.07,2.28,false);collider(sf,0,.07,0,sl,2.21,.08);
      const [rail,len]=span(service,outer);
      fence(service,outer,gore?.42:.62,2.36,gore);
      for(let i=0,n=Math.ceil(len/4.70);i<n;i++)pier(rail,-len/2+i*len/n,.47,2.19);
    }
    // The centre leaves are shown open to preserve the courtyard walking route.
    foldedLeaves(f,half,2.64);
    for(const sign of [-1,1]){
      const hinge=f.at(sign*half,0,0),inner=f.at(sign*(half-.09),0,-half*.73);
      const [leaf,w]=span([hinge[0],hinge[2]],[inner[0],inner[2]]);
      for(const y of [2.55,2.63])slab(leaf,0,y,0,w,.052,.067,iron);
      for(const t of [-.32,.02,.32])scroll(leaf,w*t,2.78+t*.41,.115+t*.050,sign,.91*Math.PI,1.12);
      strap(leaf,[[-w/2,2.61],[-w*.15,2.73],[w*.15,2.88],[w/2,3.20]],.045,.057,0);
      slab(leaf,w*.45,2.62,0,.038,.60,.064,iron);
    }
  }
  B.setHouse('Gore and Standish river courtyard gates');
  riverCourt([-170.29,102.56],[-125.48,117.54],[-147.03,110.34],'gore');
  riverCourt([-248.42,105.04],[-216.01,100.26],[-231.42,102.53],'standish');

  addStandishFront(B,plane(-237.50,69.45,.9864,-.1643),collider);

  // Eliot's river portal is dressed limestone with a segmental pediment, a
  // keystone and recessed niches. The 1931 elevation locates the wing screens.
  B.setHouse('Eliot House river portal');
  const e=plane(-353.70,125.47,.997,-.077);
  function arch(f,cx,spring,r,outer,front,thick,count,stone) {
    for(let i=0;i<count;i++){
      const lo=Math.PI*i/count,hi=Math.PI*(i+1)/count;
      const ring=(angle,rad,d)=>f.at(cx+Math.cos(angle)*rad,spring+Math.sin(angle)*rad,d);
      const colors=[stone,0xc9bfa9,0xbeb49f,0xc8bfac,0xd1c6ad];
      const c=colors[i%colors.length];
      const a=ring(lo,r,front),b=ring(lo,outer,front),c1=ring(hi,outer,front),d=ring(hi,r,front);
      const A=ring(lo,r,front-thick),B1=ring(lo,outer,front-thick),C=ring(hi,outer,front-thick),D=ring(hi,r,front-thick);
      B.quad('eliot-ashlar',0xf4ecd8,a,b,c1,d);B.quad('eliot-ashlar',0xf3ecda,A,D,C,B1);
      B.quad('solid',c,d,a,A,D);B.quad('solid',c,b,B1,C,c1);
      if(r>1&&i>0)strap(f,[[cx+Math.cos(lo)*r,spring+Math.sin(lo)*r],[cx+Math.cos(lo)*outer,spring+Math.sin(lo)*outer]],.013,.012,front+.006,0x978c77);
    }
  }
  const radius=1.55,spring=2.80,face=.48,outer=1.98;
  // Spandrels fill to the entablature, while the middle remains truly open.
  for(let i=0;i<26;i++){
    const u0=-outer+2*outer*i/26,u1=-outer+2*outer*(i+1)/26;
    const v0=spring+Math.sqrt(Math.max(0,outer**2-u0**2)),v1=spring+Math.sqrt(Math.max(0,outer**2-u1**2));
    for(const z of [-face,face])B.quad('solid',limestone,e.at(u0,v0,z),e.at(u1,v1,z),e.at(u1,4.84,z),e.at(u0,4.84,z));
  }
  arch(e,0,spring,radius,outer,face+.035,.99,19,limestone);
  for(const sign of [-1,1]) {
    // Rusticated jambs, recessed pilaster panels and projecting bases/capitals.
    const u=sign*2.18;
    slab(e,sign*(radius+outer)/2,.05,0,outer-radius,2.76,.98,limestone);
    slab(e,sign*2.18,.03,0,.63,4.85,1.04,0xf1eadc,'eliot-ashlar');
    for(let j=0;j<8;j++)slab(e,sign*(radius+outer)/2,.13+j*.345,0,outer-radius+.02,.327,1.035,j%3?lightStone:limestone);
    for(const [base,w,high,dep] of [[.02,.96,.55,1.33],[.57,.88,.18,1.25],[.75,.78,.13,1.17],[.88,.57,3.54,1.13],[4.42,.66,.13,1.19],[4.55,.82,.15,1.29],[4.70,.98,.11,1.32]])slab(e,u,base,0,w,high,dep,lightStone);
    collider(e,sign*2.13,.03,0,1.15,4.88,1.15);
    const wing=sign*3.35;
    // The shell niche is hollow. Its fan ribs flare forward from the foot of
    // the half-dome; the recessed back and side reveals remain visible obliquely.
    slab(e,wing,.05,0,1.69,2.62,.16,0xa59a84);
    for(const side of [-1,1])slab(e,wing+side*.65,.60,0,.45,2.06,.79,0xf4ded3,'pier-brick');
    for(const side of [-1,1]){
      const d=side*.39;
      for(let i=0;i<18;i++){
        const a=-.62+1.24*i/18,b=-.62+1.24*(i+1)/18;
        const y=v=>1.87+Math.sqrt(Math.max(0,.62**2-v**2));
        B.quad('solid',0xb68b70,e.at(wing+a,y(a),d),e.at(wing+b,y(b),d),e.at(wing+b,2.67,d),e.at(wing+a,2.67,d));
      }
      for(let i=0;i<13;i++){
        const t=(i+.5)*Math.PI/13,x=.397*Math.cos(t),y=.397*Math.sin(t);
        const origin=e.at(wing,1.88,side*.09),tip=e.at(wing+x,1.87+y,side*.36);
        B.tri('solid',i%2?0xb3a48a:0xc4b69e,[origin,e.at(wing+x-.019,1.87+y,side*.36),tip]);
      }
      scroll(e,sign*2.59,3.21,.27,sign,.82*Math.PI,1.14,limestone);
    }
    arch(e,wing,1.87,.42,.63,.40,.79,13,0xc7a689);
    slab(e,wing,2.67,0,1.84,.15,.83,lightStone);slab(e,wing,.04,0,1.78,.55,.82,limestone);
    collider(e,wing,.02,0,1.76,2.81,.74);
  }
  // The head of the gate is a circular segment with a stepped cornice, not a triangular gable.
  slab(e,0,4.78,0,5.29,.16,1.27,lightStone);
  slab(e,0,4.94,0,5.16,.50,1.12,0xf4ecde,'eliot-ashlar');
  slab(e,0,5.44,0,5.39,.15,1.34,lightStone);
  for(const side of [-1,1]) {
    const d=side*.582;
    // The frieze has five recessed tablets. Thin raised rectangles cast the
    // dark outlines visible from Memorial Drive.
    for(let i=-2;i<=2;i++) {
      const u=i*.91;
      slab(e,u,5.015,d,.78,.047,.105,lightStone);slab(e,u,5.29,d,.78,.049,.10,lightStone);
      for(const j of [-1,1])slab(e,u+j*.376,5.062,d,.046,.23,.105,lightStone);
    }
    for(const sign of [-1,1]) {
      const u=sign*2.18;
      for(const off of [-.207,.207])slab(e,u+off,.95,side*.58,.038,3.36,.067,lightStone);
      for(const h of [1.53,2.24,2.94,3.64])slab(e,u,h,side*.578,.39,.012,.024,0x968d7d);
    }
    for(const [u,y] of [[-.29,4.63],[.29,4.63]])strap(e,[[u*.73,4.30],[u,y],[u*1.10,4.78]],.057,.045,side*.536,lightStone);
  }
  const segmentRadius=(2.62**2+1.15**2)/(2*1.15);
  const curve=u=>5.57+Math.sqrt(segmentRadius**2-u*u)-(segmentRadius-1.15);
  for(let i=0;i<32;i++){
    const a=-2.62+5.24*i/32,b=-2.62+5.24*(i+1)/32,ya=curve(a),yb=curve(b);
    for(const d of [-.52,.52])B.quad('eliot-ashlar',0xebe3d3,e.at(a,5.57,d),e.at(b,5.57,d),e.at(b,yb,d),e.at(a,ya,d));
    B.quad('solid',lightStone,e.at(a,ya,.64),e.at(b,yb,.64),e.at(b,yb,-.64),e.at(a,ya,-.64));
    for(const d of [-.62,.62])B.quad('solid',lightStone,e.at(a,ya-.12,d),e.at(b,yb-.12,d),e.at(b,yb+.035,d),e.at(a,ya+.035,d));
  }
  for(const side of [-1,1]) {
    const d=side*.69;
    for(let j=0;j<8;j++){
      const angle=(j+.5)*Math.PI/8;
      strap(e,[[0,6.23],[.30*Math.cos(angle),6.27+.32*Math.sin(angle)]],.047,.06,d,lightStone);
    }
    // The hanging cartouche breaks the arc of the pediment. Its rim is
    // proud of the face, while the centre sits in shadow.
    const shield=[[-.21,6.77],[-.29,6.60],[-.25,6.39],[-.10,6.18],[0,6.10],[.12,6.21],[.25,6.41],[.28,6.64],[.15,6.77],[-.21,6.77]];
    for(let k=1;k<shield.length;k++)B.tri('solid',0xa79f8b,[e.at(0,6.46,d),e.at(...shield[k-1],d),e.at(...shield[k],d)]);
    strap(e,shield,.060,.105,d+side*.055,lightStone);
    for(const sign of [-1,1])scroll(e,sign*.26,6.60,.108,sign,.5*Math.PI,1.50,limestone);
    spindle(e,0,d,[[6.70,.08],[6.78,.14],[6.89,.085],[6.97,0]],lightStone,12);
  }
  collider(e,0,4.30,0,3.16,2.42,1.10);
  // An open pair of leaves preserves the through-view and the courtyard route.
  foldedLeaves(e,1.49,2.85);
  const leafTop=[];
  for(let i=0;i<=28;i++){const a=i*Math.PI/28;leafTop.push([radius*Math.cos(a),spring+radius*Math.sin(a)]);}
  strap(e,leafTop,.061,.08,0);
  strap(e,[[-1.51,2.81],[1.51,2.81]],.066,.08,0);
  for(let i=1;i<12;i++){
    const t=Math.PI*i/12;strap(e,[[Math.cos(t)*.35,spring+Math.sin(t)*.36],[Math.cos(t)*1.49,spring+Math.sin(t)*1.49]],.024,.043,0);
  }
  for(const [x1,z1,x2,z2] of [[-357.65,125.78,-365.75,126.15],[-349.75,125.14,-341.85,124.24]]){
    const [f,w]=span([x1,z1],[x2,z2]);fence([x1,z1],[x2,z2],.65,2.51,true);
    for(let j=1;j<=2;j++) {
      const u=(j/3-.5)*w;slab(f,u,.06,0,.43,2.48,.46,limestone);slab(f,u,2.54,0,.54,.11,.54,lightStone);
    }
  }
  B.finish();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(silhouettes, 3));
  const hulls = new T.Mesh(geo, new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
  hulls.name='River gate masonry and open ironwork collision';
  hulls.userData.playerSolid=true;
  scene.add(hulls);
}
