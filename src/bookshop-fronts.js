import {createElevationBatch, elevationFrame} from './house-upgrades.js';

const textureRoot = new URL('../assets/bookshop-fronts/', import.meta.url);
const limestone = 0xc1b9a7, granite = 0xb8b1a3, iron = 0x33383a;
const charcoal = 0x2d3337, sandstone = 0xd3cabe, brass = 0xa18754;

const artwork = {
  book: { size: [1536, 1326], samples: {
    fascia: [8, 8, 850, 56],
    stone: [874, 8, 120, 230],
    displayLeft: [1010, 8, 384, 356],
    displayRight: [8, 380, 384, 356],
    upperLeft: [408, 380, 144, 70],
    upperRight: [568, 380, 144, 76],
    scrolledLeft: [728, 380, 144, 82],
    sideLeft: [888, 380, 358, 290],
    sideCentre: [8, 752, 328, 290],
    sideRight: [352, 752, 358, 290],
    sideUpper: [726, 752, 160, 98],
    sideKick: [902, 752, 200, 77],
    door: [1118, 752, 145, 320],
    blade: [8, 1088, 320, 230],
  } },
  coop: { size: [1536, 942], samples: {
    inscription: [8, 222, 740, 65],
    arch: [764, 222, 368, 134],
    upperGlass: [1148, 222, 48, 70],
    lowerGlass: [1212, 222, 48, 70],
    flankGlass: [1390, 222, 90, 183],
    shopRight: [8, 478, 138, 207],
    shopLeft: [162, 478, 175, 155],
    shopDoor: [353, 478, 100, 166],
    blade: [469, 478, 190, 142],
    flag: [675, 478, 140, 230],
    pediment: [8, 724, 720, 210],
    signHarvard: [840, 480, 180, 42],
    porticoClerestory: [840, 556, 260, 215],
    rightDoor: [1120, 556, 128, 183],
  } },
};

function surveyedFace(a,b) {
  return elevationFrame((a[0]+b[0])/2,(a[1]+b[1])/2,a[1]-b[1],b[0]-a[0]);
}
function texturedQuad(B,material,points,uv) {
  for(const ids of [[0,1,3],[1,2,3]]) B.tri(material,0xffffff,ids.map(i=>points[i]),ids.map(i=>uv[i]));
}
function sampleUV(kind,name,u,v) {
  const {size,samples}=artwork[kind], [x,y,w,h]=samples[name];
  return [(x+.5+u*(w-1))/size[0],1-(y+.5+v*(h-1))/size[1]];
}
function sample(B,kind,name,points,top=0,bottom=1) {
  const uv=[[0,bottom],[1,bottom],[1,top],[0,top]].map(([u,v])=>sampleUV(kind,name,u,v));
  texturedQuad(B,kind+'-details',points,uv);
}
function rect(f,l,r,y,t,d) {
  return [f.at(l,y,d),f.at(r,y,d),f.at(r,t,d),f.at(l,t,d)];
}
function tile(B,f,kind,key,l,r,y,t,d) {
  sample(B,kind,key,rect(f,l,r,y,t,d));
}
function box(B,f,l,r,b,t,back,front,color) {
  B.block(f,(l+r)/2,b,(front+back)/2,r-l,t-b,front-back,color);
}
function rod(B,f,a,b,r,color,steps=7) {
  const p=f.at(...a),q=f.at(...b),v=q.map((c,i)=>c-p[i]);
  const len=Math.hypot(...v),n=v.map(c=>c/len);
  const norm=Math.hypot(n[0],n[2]);
  const s=norm>.001?[n[2]/norm,0,-n[0]/norm]:[1,0,0];
  const t=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]];
  const point=(v,i)=>v.map((c,k)=>c+r*(s[k]*Math.cos(i*2*Math.PI/steps)+t[k]*Math.sin(i*2*Math.PI/steps)));
  for(let i=0;i<steps;i++)B.quad('solid',color,point(p,i),point(q,i),point(q,i+1),point(p,i+1));
}

// The two paired sashes on every upper floor and the lower cast-iron balconies
// repeat around the corner. Coordinates in this registration refer to the
// masonry photograph above the shop cornice, from the cornice downwards.
function hampdenUpper(B,f,width) {
  const xs=[0,11,84,122,158,172,298,316,337,380,418,433,555,578,597,625,689,700];
  const ys=[0,25,74,86,111,132,178,190,206,224,253,269,320,342,350,437,455,467,547,556,648,660,674,749,762,833,903,914,941,956,966,1059,1073,1080];
  const u=x=>(x/700-.5)*width, y=v=>22.843-v/1080*(22.843-5.05);
  const corners=(l,r,top,base,d)=>rect(f,u(l),u(r),y(base),y(top),d);
  const depth=(x,v)=>{
    if(v<86)return v<25?.31:v<74?.18:.24;
    if(v>=178&&v<269)return v<206?.35:v<224?.28:v<253?.19:.12;
    if(v>=903&&v<941)return .33;
    const window=(x>=172&&x<298)||(x>=433&&x<555);
    if(window&&[[111,178],[342,437],[547,648],[749,903],[956,1059]].some(([a,b])=>v>=a&&v<b))return -.15;
    if((x<84||x>=625)&&v<956)return .17;
    if(v>=269&&v<320)return .12;
    if(v>=437&&v<455||v>=648&&v<660||v>=1059&&v<1073)return .115;
    return .035;
  };
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    const l=xs[i],r=xs[i+1],top=ys[j],base=ys[j+1],x=(l+r)/2,v=(top+base)/2,d=depth(x,v);
    const pts=corners(l,r,top,base,d);
    texturedQuad(B,'hampden-upper',pts,[[l/700,1-base/1080],[r/700,1-base/1080],[r/700,1-top/1080],[l/700,1-top/1080]]);
    const left=i===0?-.20:depth((xs[i-1]+l)/2,v);
    if(left!==d)B.quad('solid',limestone,f.at(u(l),y(base),left),pts[0],pts[3],f.at(u(l),y(top),left));
    const above=j===0?-.24:depth(x,(ys[j-1]+top)/2);
    if(above!==d)B.quad('solid',limestone,pts[3],pts[2],f.at(u(r),y(top),above),f.at(u(l),y(top),above));
    if(i===xs.length-2)B.quad('solid',limestone,pts[1],f.at(u(r),y(base),-.20),f.at(u(r),y(top),-.20),pts[2]);
  }
  // The four lights in a sash reflect separately. Mullions, keystones and
  // balcony ironwork retain their photographed or modeled finishes.
  const glazingRows=[
    [[146,175]], [[366,400],[409,434]], [[573,607],[617,645]],
    [[781,810],[821,868]], [[974,1006],[1018,1052]]
  ];
  for(const offset of [0,261]) for(const [row,panes] of glazingRows.entries()){
    const first=row===0?186:182;
    for(const [a,b] of [[first,231],[253,294]]) for(const [top,base] of panes)
      shopGlass(B,f,u(a+offset),u(b+offset),y(base),y(top),-.137);
  }
  for(const [left,right] of [[94,319],[372,578]]){
    const l=u(left),r=u(right),base=y(911);
    box(B,f,l-.04,r+.04,base-.15,base+.035,.09,.68,granite);
    railing(B,f,l,r,base+.04,.68,.80);
    for(const x of [l+.22,r-.22]) {
      box(B,f,x-.12,x+.12,base-.34,base-.11,.05,.56,granite);
      box(B,f,x-.1,x+.1,base-.47,base-.31,.05,.35,granite);
    }
  }
}
function railing(B,f,l,r,y,d,height) {
  for(const level of [y+.075,y+height-.14,y+height]) {
    box(B,f,l,r,level,level+.035,d-.021,d+.021,iron);
    for(const x of [l,r])box(B,f,x-.021,x+.021,level,level+.035,.13,d,iron);
  }
  const count=Math.ceil((r-l)/.15);
  for(let i=0;i<=count;i++){
    const x=l+(r-l)*i/count;
    box(B,f,x-.013,x+.013,y,y+height,d-.014,d+.014,iron);
  }
  for(const x of [l,r])for(let q=.24;q<d-.04;q+=.12)box(B,f,x-.012,x+.012,y,y+height,q-.012,q+.012,iron);
}
function shopGlass(B,f,l,r,b,t,d,kind='book') {
  B.panel(f,kind+'-glass-clear',(l+r)/2,b,d,r-l,t-b);
}
function display(B,f,key,l,r,y,t,depth) {
  const split=y+(t-y)*.40;
  sample(B,'book',key,[f.at(l,y,depth-.30),f.at(r,y,depth-.30),f.at(r,split,depth-.61),f.at(l,split,depth-.61)],.60,1);
  sample(B,'book',key,[f.at(l,split,depth-.61),f.at(r,split,depth-.61),f.at(r,t,depth-.61),f.at(l,t,depth-.61)],0,.60);
  shopGlass(B,f,l,r,y,t,depth);
}
function ovalBlade(B,f,u,y) {
  const cy=y+.1,d0=.25,center=d0+.77,rx=.69,ry=.51;
  for(const offset of [-1,1]){
    const x=u+offset*.032;
    for(let i=0;i<48;i++){
      const p=i*2*Math.PI/48,q=(i+1)*2*Math.PI/48;
      const pt=a=>f.at(x,cy+ry*Math.sin(a),center+rx*Math.cos(a));
      const uv=a=>sampleUV('book','blade',.5-offset*.49*Math.cos(a),.5-.49*Math.sin(a));
      B.tri('book-details',0xffffff,[f.at(x,cy,center),pt(p),pt(q)],[sampleUV('book','blade',.5,.5),uv(p),uv(q)]);
      if(offset===1) B.quad('solid',brass,pt(p),pt(q),f.at(u-.032,cy+ry*Math.sin(q),center+rx*Math.cos(q)),f.at(u-.032,cy+ry*Math.sin(p),center+rx*Math.cos(p)));
    }
  }
  rod(B,f,[u,cy+.70,.04],[u,cy+.70,center+.53],.026,iron);
  for(const d of [center-.34,center+.34])rod(B,f,[u,cy+.70,d],[u,cy+.43,d],.013,iron);
}
function bookshop(B) {
  const corner=[48.5181,-177.2770],east=[58.9859,-173.7728],south=[44.7825,-166.5240];
  const front=surveyedFace(east,corner),side=surveyedFace(corner,south);
  B.setHouse('Harvard Book Store');
  for(const [f,width,turn] of [[front,11.039,false],[side,11.383,true]]) {
    hampdenUpper(B,f,width);
    const l=-width/2,r=width/2,openLeft=l+(turn?1.18:1.49),openRight=r-(turn?1.33:1.44);
    box(B,f,l,r,.02,5.07,-1.24,-1.18,charcoal);
    for(const [a,b] of [[l,openLeft],[openRight,r]]){
      box(B,f,a,b,.03,5.05,-.48,.06,granite);
      tile(B,f,'book','stone',a,b,.04,5.06,.07);
      for(let h=.42;h<5.01;h+=.54)box(B,f,a,b,h,h+.019,.07,.083,0x877f71);
    }
    const sill=turn?.85:.26,head=3.95,transom=turn?2.87:2.75;
    const slots=turn?[openLeft,openLeft+(openRight-openLeft)*.359,openLeft+(openRight-openLeft)*.638,openRight]:
      [openLeft,openLeft+(openRight-openLeft)*.371,openLeft+(openRight-openLeft)*.635,openRight];
    for(let i=0;i<3;i++) {
      const a=slots[i]+.07,b=slots[i+1]-.07;
      tile(B,f,'book',turn?'sideUpper':i===0?'upperLeft':'upperRight',a,b,transom+.05,head,-.15);
      shopGlass(B,f,a,b,transom+.05,head,-.065);
      if(turn||i!==1){
        box(B,f,a-.015,b+.015,.02,sill,-.63,.035,charcoal);
        if(turn&&i===1)tile(B,f,'book','sideKick',a,b,.13,sill-.09,.04);
        display(B,f,turn?['sideLeft','sideCentre','sideRight'][i]:i===0?'displayLeft':'displayRight',a,b,sill+.035,transom-.055,-.04);
        box(B,f,a-.06,b+.06,sill-.045,sill+.035,-.7,.09,charcoal);
      }else{
        tile(B,f,'book','door',a+.24,b-.17,.13,2.26,-.97);
        box(B,f,a+.18,b-.12,2.27,2.72,-1.18,-.93,charcoal);
        for(const [x0,x1] of [[a,a+.23],[b-.17,b]])box(B,f,x0,x1,.09,transom,-1.19,-.89,charcoal);
        for(const x of [a,b])box(B,f,x-.035,x+.035,.08,transom,-1.13,-.025,charcoal);
        B.quad('solid',0x7b7970,f.at(a,.085,.10),f.at(b,.085,.10),f.at(b,.113,-.99),f.at(a,.113,-.99));
        rod(B,f,[b-.36,1.01,-.91],[b-.36,1.35,-.91],.018,brass);
      }
      box(B,f,a-.045,b+.045,transom-.055,transom+.047,-.32,.115,charcoal);
    }
    for(const x of slots)box(B,f,x-.064,x+.064,.06,head+.04,-.66,.105,charcoal);
    for(let i=0;i<3;i++) {
      const m=(slots[i]+slots[i+1])/2;
      box(B,f,m-.025,m+.025,transom+.04,head,-.16,.004,charcoal);
    }
    for(const [bottom,top,depth] of [[3.91,4.13,.22],[4.13,4.30,.15],[4.30,4.87,.12],[4.87,5.04,.24]])
      box(B,f,openLeft-.2,openRight+.2,bottom,top,-.20,depth,charcoal);
    tile(B,f,'book','fascia',openLeft-.16,openRight+.16,4.33,4.83,.126);
    box(B,f,l,r,5.0,5.095,-.22,.32,granite);
    for(const [x,sign] of [[openLeft,1],[openRight,-1]]){
      const a=sign===1?x:x-.62,b=sign===1?x+.62:x;
      const points=rect(f,a,b,3.55,3.97,.135);
      if(sign===-1)sample(B,'book','scrolledLeft',[points[1],points[0],points[3],points[2]]);
      else sample(B,'book','scrolledLeft',points);
    }
  }
  // Each corner pier carries a blade facing pedestrians on the adjoining street.
  ovalBlade(B,side,-4.97,4.08);
  ovalBlade(B,front,4.90,4.07);
}

function coopSash(B,f,x,b,w,h,rows) {
  const l=x-w/2,r=x+w/2,top=b+h,middle=b+h/2;
  box(B,f,l-.10,r+.10,b-.08,b+.065,-.16,.13,sandstone);
  for(const [a,z] of [[l-.083,l+.038],[r-.038,r+.083]])
    box(B,f,a,z,b,top,-.17,.066,sandstone);
  box(B,f,l-.09,r+.09,top-.028,top+.082,-.17,.10,sandstone);
  tile(B,f,'coop',rows===2?'upperGlass':'lowerGlass',l+.02,r-.02,b+.02,top-.02,-.139);
  shopGlass(B,f,l+.02,r-.02,b+.02,top-.02,-.124,'coop');
  for(const y of [b+.035,middle,top-.035])box(B,f,l+.025,r-.025,y-.024,y+.024,-.13,-.036,limestone);
  for(let i=1;i<4;i++){
    const u=l+i*w/4;
    box(B,f,u-.012,u+.012,b+.038,top-.035,-.13,-.083,sandstone);
  }
  for(let i=1;i<rows*2;i++){
    if(i===rows)continue;
    const y=b+i*h/(rows*2);
    box(B,f,l+.035,r-.035,y-.011,y+.011,-.13,-.083,sandstone);
  }
}
function flutedColumn(B,f,u,h) {
  // Twenty concave flutes run continuously to the neck below the capital.
  const levels=[[.05,.32],[.13,.32],[.17,.30],[.23,.31],[.29,.27],[.37,.252],[h-.34,.227],[h-.27,.246],[h-.23,.244],[h-.18,.278],[h-.13,.302],[h-.075,.31]];
  const steps=100,center=.005;
  const point=(row,i)=>{
    const [y,r]=levels[row],a=i*Math.PI*2/steps;
    const cut=(row===5||row===6)?.012*(1-Math.cos(20*a)):0;
    return f.at(u+(r-cut)*Math.cos(a),y,center+(r-cut)*Math.sin(a));
  };
  for(let j=1;j<levels.length;j++)for(let i=0;i<steps;i++)
    B.quad('solid',sandstone,point(j-1,i),point(j-1,i+1),point(j,i+1),point(j,i));
  box(B,f,u-.34,u+.34,h-.075,h+.02,-.326,.338,sandstone);
}
function flag(B,f,u,direction) {
  // The two brackets tilt out toward the square. Their cloth hangs below the
  // outer half of each pole, leaving the masonry and windows visible behind.
  const foot=[u,7.64,.16],tip=[u+.42*direction,10.64,1.56];
  rod(B,f,foot,tip,.030,0x746f64);
  const point=(t,h)=>f.at(tip[0]-.31*direction*t+.13*direction*h,tip[1]-.69*t-(1.49+.72*t)*h,tip[2]-.34*t+.094*Math.sin(2*Math.PI*(t-.22*h))+.05*h);
  for(let i=0;i<9;i++){
    const a=i/9,b=(i+1)/9,uv=[[a,1],[b,1],[b,0],[a,0]].map(([x,y])=>sampleUV('coop','flag',x,y));
    texturedQuad(B,'coop-details',[point(a,1),point(b,1),point(b,0),point(a,0)],uv);
  }
}
function coop(B) {
  const f=surveyedFace([-196.44086,-287.48871],[-191.12631,-299.33038]);
  B.setHouse('Harvard Cooperative Society');
  const width=12.979,l=-width/2,r=width/2,eave=14.39;
  const X=i=>(i/900-.5)*width, Y=i=>(1-i/970)*eave;
  const brick=(l,r,b,t,d=.015)=>{
    if(r<=l||t<=b)return;
    texturedQuad(B,'coop-brick',rect(f,l,r,b,t,d),[[l,b],[r,b],[r,t],[l,t]].map(([x,y])=>[x/1.28,y/1.45]));
  };
  const sashXs=[85,273,451,632,808].map(X),w=1.00;
  const leftPortal=X(211), rightPortal=X(699),baseTop=Y(650);
  const upperRows=[[Y(194),Y(88),2],[Y(450),Y(299),3]];
  brick(l,r,Y(88),eave);
  brick(l,r,Y(299),Y(194));
  brick(l,r,Y(575),Y(450));
  for(const [b,t,count] of upperRows){
    let last=l;
    for(const [i,x] of sashXs.entries()){
      const ww=i===2&&count===3?.91:w;
      brick(last,x-ww/2,b,t);
      coopSash(B,f,x,b,ww,t-b,count);
      last=x+ww/2;
    }
    brick(last,r,b,t);
  }
  for(const [i,x] of sashXs.entries()){
    if(i!==2){
      box(B,f,x-.56,x+.56,Y(537),Y(496),.024,.06,sandstone);
      box(B,f,x-.055,x+.055,Y(548),Y(536),.06,.21,iron);
    }
  }
  // Raised returns beneath the clock pediment frame the five-bay facade.
  const center=sashXs[2], low=Y(447), high=Y(284);
  for(const x of [center-.83,center+.83]) {
    box(B,f,x-.20,x+.20,low,high,-.03,.17,sandstone);
    for(const [y,w] of [[low,.48],[high-.12,.5],[high+.01,.54]])box(B,f,x-w/2,x+w/2,y,y+.076,.05,.23,sandstone);
  }
  box(B,f,center-1.04,center+1.04,high,high+.19,.015,.22,sandstone);
  const archOuter=.72,archWidth=1.32,archY=high+.07;
  // Curved photographed hood, clipped to the segmental crown silhouette.
  const archPoint=(i,h)=>{
    const x=i*2-1;return f.at(center+x*archWidth,archY+h,.255);
  };
  for(let i=0;i<32;i++){
    const a=i/32,b=(i+1)/32;
    const height=t=>archOuter*(1-(2*t-1)**2)+.09;
    const ha=height(a),hb=height(b);
    texturedQuad(B,'coop-details',[archPoint(a,0),archPoint(b,0),archPoint(b,hb),archPoint(a,ha)],[[a,1],[b,1],[b,1-hb/(archOuter+.09)],[a,1-ha/(archOuter+.09)]].map(([x,y])=>sampleUV('coop','arch',x,y)));
  }
  const balcony=Y(510);
  box(B,f,center-1.28,center+1.28,balcony-.08,balcony+.045,.00,.71,iron);
  railing(B,f,center-1.25,center+1.25,balcony+.035,.70,.91);
  for(const x of [center-.97,center,center+.97])rod(B,f,[x,balcony-.55,.06],[x,balcony-.10,.64],.033,iron);
  for(const [i,dir] of [[1,1],[3,1]])flag(B,f,sashXs[i]-.48,dir);

  // The lowest level is an open three-bay portico, with doors and book
  // displays on a recessed wall behind two free-standing fluted columns.
  const sideXs=[X(84),X(813)],sideW=1.04,sideTop=Y(804);
  for(const [a,b,door] of [[l,leftPortal,sideXs[0]],[rightPortal,r,sideXs[1]]]){
    brick(a,door-sideW/2,.025,sideTop);
    brick(door+sideW/2,b,.025,sideTop);
    brick(a,b,sideTop,Y(575));
    tile(B,f,'coop',door===sideXs[0]?'flankGlass':'rightDoor',door-sideW/2,door+sideW/2,.09,sideTop,-.16);
    for(const x of [door-sideW/2,door+sideW/2])box(B,f,x-.025,x+.025,.07,sideTop,-.2,.06,iron);
    box(B,f,door-sideW/2,door+sideW/2,.055,.135,-.20,.09,granite);
    for(let y=.22;y<Y(575);y+=.52){
      for(const [left,right] of [[a,door-sideW/2],[door+sideW/2,b]])box(B,f,left,right,y,y+.036,-.02,.035,0x8c6450);
      if(y>sideTop)box(B,f,door-sideW/2,door+sideW/2,y,y+.036,-.02,.035,0x8c6450);
    }
  }
  for(const [bottom,top,dep] of [[Y(650),Y(632),.18],[Y(603),Y(593),.26],[Y(593),Y(581),.29],[Y(581),Y(574),.33]]){
    box(B,f,l,r,bottom,top,-.12,dep,limestone);
  }
  brick(l,leftPortal,Y(632),Y(603));brick(rightPortal,r,Y(632),Y(603));
  box(B,f,leftPortal,rightPortal,baseTop,Y(596),-.37,.24,sandstone);
  tile(B,f,'coop','inscription',leftPortal,rightPortal,Y(640),Y(603),.247);
  const jamb=.54;
  for(const x of [leftPortal+jamb/2,rightPortal-jamb/2]){
    box(B,f,x-jamb/2,x+jamb/2,.03,baseTop,-1.88,.18,sandstone);
    for(const [y,w,h] of [[.06,.68,.11],[.17,.62,.08],[baseTop-.26,.61,.12],[baseTop-.13,.72,.13]])
      box(B,f,x-w/2,x+w/2,y,y+h,-.40,.26,sandstone);
  }
  for(const x of [X(365),X(524)])flutedColumn(B,f,x,baseTop);
  const il=leftPortal+jamb,ir=rightPortal-jamb,post=X(363);
  box(B,f,il,ir,baseTop-.045,baseTop,-2.06,.13,0x96917f);
  box(B,f,il,ir,.035,.080,-2.14,.19,0x89847c);
  box(B,f,il,ir,.075,baseTop,-2.17,-2.1,0x343030);
  const doorHead=2.59;
  for(const [a,b,key] of [[il+.06,post-.06,'shopDoor'],[post+.06,X(518),'shopLeft'],[X(518)+.06,ir-.06,'shopRight']]){
    tile(B,f,'coop',key,a,b,.17,doorHead,-2.06);
    if(key==='shopDoor')tile(B,f,'coop','porticoClerestory',a,b,doorHead+.08,baseTop-.09,-2.03);
    else {
      box(B,f,a,b,doorHead+.08,baseTop-.09,-2.12,-2.03,0x273039);
      shopGlass(B,f,a,b,doorHead+.08,baseTop-.09,-1.99,'coop');
    }
    shopGlass(B,f,a,b,.17,doorHead,-1.98,'coop');
    box(B,f,a-.06,b+.06,doorHead,doorHead+.08,-2.1,-1.92,iron);
    box(B,f,a-.055,a+.024,.08,doorHead+.06,-2.12,-1.92,iron);
  }
  // The gilded blade has two printed faces. Each reads correctly from its
  // approaching sidewalk, with a dark bronze edge exposed from the front.
  const signY=3.64,half=.52;
  const sign=([a,y,face])=>f.at(.23+a*.81+face*.586,y,.95-a*.586+face*.81);
  for(const side of [-1,1]){
    const k=side*.044, left=-side*half, right=side*half;
    sample(B,'coop','blade',[sign([left,signY,k]),sign([right,signY,k]),sign([right,signY+.87,k]),sign([left,signY+.87,k])]);
    sample(B,'coop','signHarvard',[sign([left,signY-.24,k]),sign([right,signY-.24,k]),sign([right,signY-.07,k]),sign([left,signY-.07,k])]);
    B.quad('solid',brass,sign([left,signY,-k]),sign([left,signY,k]),sign([left,signY+.87,k]),sign([left,signY+.87,-k]));
  }
  for(const level of [signY,signY+.87])
    B.quad('solid',brass,sign([-half,level,.044]),sign([half,level,.044]),sign([half,level,-.044]),sign([-half,level,-.044]));
  const bar=(a,y,b,t)=>rod(B,f,[.23+a*.81,y,.95-a*.586],[.23+b*.81,t,.95-b*.586],.024,brass);
  for(const h of [signY-.27,signY-.03,signY+.92,signY+1.08])bar(-.84,h,.57,h);
  for(const a of [-.84,-.54,.57])bar(a,signY-.30,a,signY+1.10);
  for(const a of [-.52,.52]){
    const u=.23+a*.81, d=.95-a*.586;
    rod(B,f,[u,signY+.87,d],[u,baseTop+.02,d],.017,brass);
    rod(B,f,[u,baseTop+.02,.10],[u,baseTop+.02,d+.05],.026,brass);
  }
  for(const [y,h,d] of [[eave-.52,.095,.14],[eave-.42,.16,.25],[eave-.26,.12,.20],[eave-.14,.15,.29]]){
    box(B,f,l,r,y,y+h,-.19,d,limestone);
  }
  // Surveyed tympanum endpoints and summit. The face texture is clipped to
  // the roof profile, then topped with molded raking cornices and clock bezel.
  const left=-3.10,right=3.70,apex=.10,spring=14.91,peak=16.59,stage=eave-.015;
  const uv=(x,y)=>sampleUV('coop','pediment',x,y);
  const base=[f.at(left,stage,.065),f.at(right,stage,.065),f.at(right,spring,.065),f.at(left,spring,.065)];
  texturedQuad(B,'coop-details',base,[uv(0,1),uv(1,1),uv(1,.89),uv(0,.89)]);
  B.tri('coop-details',0xffffff,[base[3],base[2],f.at(apex,peak,.065)],[uv(0,.89),uv(1,.89),uv(.509,.004)]);
  for(const [x0,h0,x1,h1] of [[left,spring,apex,peak],[apex,peak,right,spring]]){
    for(const [yoff,d,height] of [[-.10,.14,.08],[.005,.18,.09]]){
      B.quad('solid',limestone,f.at(x0,h0+yoff,d),f.at(x1,h1+yoff,d),f.at(x1,h1+yoff+height,d),f.at(x0,h0+yoff+height,d));
      B.quad('solid',sandstone,f.at(x0,h0+yoff+height,d),f.at(x1,h1+yoff+height,d),f.at(x1,h1+yoff+height,-.18),f.at(x0,h0+yoff+height,-.18));
    }
  }
}

export function addBookshopFronts(THREE,group,world) {
  const B=createElevationBatch(THREE,group,textureRoot,'Bookshops on Massachusetts Avenue',['hampden-upper','coop-brick']);
  bookshop(B);
  coop(B);
  B.finish();
}
