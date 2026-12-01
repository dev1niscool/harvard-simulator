// Public approaches to Bryan Hall. The Dunster sidewalk, private walkway and
// buildings supply the coordinates. Photographs distinguish the entrance gate,
// street garden railing, and granite-and-wood fence at the opposite corner.
const iron=0x282a28,ironEdge=0x454846,granite=0xb1ac9e,cream=0xe1dfd1;
const materials=new URL('../assets/references/kirkland-boundaries/',import.meta.url);
const texture=name=>new URL(name+'.webp',materials).href;
const unit=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[0]-p[0])/d,(q[1]-p[1])/d,d]};
function frame(from,to){
  const [tx,tz,len]=unit(from,to);
  return {len,p:(u,y,v=0)=>[from[0]+tx*u-tz*v,y,from[1]+tz*u+tx*v]};
}
function stripe(B,f,a,b,width,depth,color,v=0){
  const dx=b[0]-a[0],dy=b[1]-a[1],r=width*.5/Math.hypot(dx,dy),sx=-dy*r,sy=dx*r;
  // Both edges are extruded: iron remains visible when looking along the fence.
  const shape=[[a[0]-sx,a[1]-sy],[b[0]-sx,b[1]-sy],[b[0]+sx,b[1]+sy],[a[0]+sx,a[1]+sy]];
  const side=d=>shape.map(([x,y])=>f.p(x,y,v+d));
  const A=side(depth*.5),C=side(-depth*.5);
  B.quad('solid',color,...A);B.quad('solid',color,...C);
  for(let k=0;k<4;k++)B.quad('solid',color,A[k],C[k],C[(k+1)%4],A[(k+1)%4]);
}
function spike(B,f,x,bottom,h,w){
  const corners=[[-w,0],[0,-w],[w,0],[0,w]].map(([a,b])=>f.p(x+a,bottom+h*.27,b));
  const top=f.p(x,bottom+h,0),base=f.p(x,bottom,0);
  for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];B.tri('solid',ironEdge,a,b,top);B.tri('solid',iron,a,b,base)}
}
function curl(B,f,x,y,r,sign){
  let last;
  for(let i=0;i<=10;i++){
    const t=i/10,a=-Math.PI/2+t*1.7*Math.PI,k=r*(1-t*.65);
    const p=[x+sign*k*Math.cos(a),y+k*Math.sin(a)];
    if(last)stripe(B,f,last,p,.019,.029,ironEdge,.04);
    last=p;
  }
}
function ironRun(B,H,a,b,options={}){
  const {base=0,top=1.62,spacing=.152,ornate=false,crowned=false,grade=0}=options;
  const f=frame(a,b),L=f.len,N=Math.max(2,Math.round(L/spacing)),end=Math.round(L/2.5)||1;
  const y=(x,t)=>t+base+grade*x/L;
  for(const level of [.14,top-.26,top-.10])stripe(B,f,[0,y(0,level)],[L,y(L,level)],level===.14?.04:.047,.052,iron);
  for(let i=0;i<=N;i++){
    const u=L*i/N,cap=crowned?.10*Math.sin(Math.PI*i/N):0;
    const z=y(u,0),h=top+cap;
    H.box(B,f,u,z+.08,0,.034,h-.13,.036,iron);
    spike(B,f,u,z+h-.055,.13,.031);
  }
  for(let i=0;i<=end;i++){
    const u=L*i/end,z=y(u,0);
    H.box(B,f,u,z,0,.072,top+.065,.072,iron);
    spike(B,f,u,z+top,.19,.050);
    if(ornate){
      for(const sign of [-1,1]){
        const inset=u+.085*sign;if(inset<.02||inset>L-.02)continue;
        curl(B,f,inset,z+top-.17,.078,sign);
        curl(B,f,inset,z+.25,.077,sign);
      }
    }
  }
  return f;
}
function wallRun(B,H,a,b,h0,h1,width=.37){
  const f=frame(a,b),n=Math.ceil(f.len/1.14);
  for(let i=0;i<n;i++){
    const left=f.len*i/n,right=f.len*(i+1)/n-.009,Y=x=>h0+(h1-h0)*x/f.len;
    const A=f.p(left,.015,width/2),B1=f.p(right,.015,width/2),C=f.p(right,Y(right),width/2),D=f.p(left,Y(left),width/2);
    const E=f.p(left,.015,-width/2),F=f.p(right,.015,-width/2),G=f.p(right,Y(right),-width/2),I=f.p(left,Y(left),-width/2);
    const tint=[granite,0xb6b1a4,0xb4afa2][i%3];
    B.quad('stone',tint,A,B1,C,D);B.quad('stone',tint,E,I,G,F);
    B.quad('stone',tint,D,C,G,I);B.quad('solid',tint,A,D,I,E);B.quad('solid',tint,F,G,C,B1);
  }
}
function oval(B,f,u,y,v,w,h,color){
  const p=f.p(u,y,v);
  for(let i=0;i<28;i++){
    const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
    B.tri('solid',color,p,f.p(u+Math.cos(a)*w,y+Math.sin(a)*h,v),f.p(u+Math.cos(b)*w,y+Math.sin(b)*h,v));
  }
}
function plantingBed(B,a,b,wide,height,seed,lift=0){
  const f=frame(a,b),count=Math.ceil(f.len/.65),face='kirk-hedge';
  for(let k=0;k<count;k++){
    const left=k*f.len/count,right=(k+1)*f.len/count;
    const contour=i=>{
      const noise=.83+.17*Math.sin(i*2.19+seed),rad=wide*(.92+.07*Math.cos(i*4.7));
      return [[-rad*.81,.025],[-rad,.29*height],[-rad*.65,noise*height*.80],[-rad*.16,noise*height],[rad*.45,noise*height*.94],[rad*.85,.67*height],[rad,.28*height],[rad*.83,.025]];
    };
    const A=contour(k),C=contour(k+1);
    for(const [cap,u,curve] of [[k===0,left,A],[k===count-1,right,C]]){
      if(!cap)continue;
      const center=f.p(u+(u===left?-.21:.21),lift+height*.34,0);
      for(let j=1;j<curve.length;j++)
        B.tri(face,0xbfc8a9,center,f.p(u,lift+curve[j-1][1],curve[j-1][0]),f.p(u,lift+curve[j][1],curve[j][0]),[.5,.4],[(curve[j-1][0]/wide+1)/2,curve[j-1][1]/height],[(curve[j][0]/wide+1)/2,curve[j][1]/height]);
    }
    if(lift&&k%3===1){
      const middle=(left+right)/2;
      for(const sign of [-1,1])stripe(B,f,[middle,.02],[middle+.16*sign,lift+.16],.065,.057,0x6c5c40,sign*.07);
    }
    for(let j=1;j<A.length;j++){
      B.quad(face,0xc8ceaf,f.p(left,lift+A[j-1][1],A[j-1][0]),f.p(right,lift+C[j-1][1],C[j-1][0]),f.p(right,lift+C[j][1],C[j][0]),f.p(left,lift+A[j][1],A[j][0]),[left/.95,j*.21],[right/.95,j*.21],[right/.95,(j+1)*.21],[left/.95,(j+1)*.21]);
    }
  }
}
function boundarySign(B,H,point,top){
  // Narrow municipal signpost on the pavement. The traffic regulation changes
  // temporarily, so reproduce its face and shape without inventing the notice.
  const f=frame(point,[point[0]-.90,point[1]-.44]);
  H.box(B,f,0,0,0,.039,top,.043,0x8e9387);
  H.box(B,f,0,top-.45,.025,.27,.43,.014,0xd9dcce);
  for(const y of [top-.39,top-.31,top-.18])H.box(B,f,0,y,.037,y===top-.18?.11:.20,.018,.008,0x8b554b);
}
export function addKirklandBoundaries(B,H){
  B.select([-254,-10]);
  // City sidewalk's inner vertices and the 1.50 m private walkway are on
  // opposite sides of this gatepost. The main path is visibly open in both views.
  const mouth=[-255.55,-2.37],jog=[-251.75,-9.39],stoneStart=[-250.97,-11.31],stairs=[-247.88,-18.77];
  const first=frame(mouth,jog),join=first.p(2.28,0);
  const plaque=ironRun(B,H,mouth,[join[0],join[2]],{top:1.55,ornate:true,crowned:true,spacing:.154});
  ironRun(B,H,[join[0],join[2]],jog,{top:1.52,ornate:true});
  ironRun(B,H,mouth,[-263.03,-6.67],{top:1.50,ornate:true});
  oval(B,plaque,.47,1.09,.074,.225,.136,0xa5a599);oval(B,plaque,.47,1.09,.079,.215,.129,0x52677b);
  oval(B,plaque,.47,1.156,.085,.022,.025,0xbcb491);
  for(const [i,w] of [.172,.241,.195,.117].entries())H.box(B,plaque,.47,1.103-i*.017,.087,w,.006,.004,0xbebda8);
  // OSM's 2024 cadastral crossing sits farther back than the street railing.
  ironRun(B,H,[-259.91,-12.28],[-263.0,-7.28],{top:1.5});
  ironRun(B,H,[-264.55,-5.30],[-265.10,-4.4],{top:1.5});
  wallRun(B,H,jog,stoneStart,.14,.58);
  ironRun(B,H,jog,stoneStart,{base:.14,grade:.44,top:1.10,ornate:true});
  wallRun(B,H,stoneStart,stairs,.58,.49);
  ironRun(B,H,stoneStart,stairs,{base:.58,grade:-.09,top:.84,ornate:true,spacing:.148});
  wallRun(B,H,[-246.92,-21.19],[-245.1,-25.59],.31,.25);
  const corner=[-315.58,-63.06],rear=[-299.90,-54.8],postLine=frame(corner,rear);
  const gateStart=11.5,gateEnd=13.0;
  for(const [lo,hi] of [[0,gateStart],[gateEnd,postLine.len]]){
    const spans=Math.ceil((hi-lo)/2.3);
    for(let i=0;i<=spans;i++){
      const u=lo+(hi-lo)*i/spans;
      H.box(B,postLine,u,0,0,.23,.76,.25,0xa9aa99,'stone');
      H.box(B,postLine,u,.756,0,.232,.033,.25,0xb7b6a8);
    }
    for(const y of [.24,.57])H.box(B,postLine,(lo+hi)/2,y,0,hi-lo,.082,.081,0x747a61);
  }
  const garden=[[mouth[0]-.27,mouth[1]-.03],[-251.85,-9.52],[-254.20,-10.28],[-259.77,-12.72],[-263.25,-7.13]];
  const gardenMat=new URL('../assets/environment/lawn.webp',import.meta.url).href;
  const ground=(p)=>[p[0],.048,p[1]];
  const uv=p=>[p[0]/3.6,p[1]/3.6];
  for(let i=1;i<garden.length-1;i++)
    B.tri(gardenMat,0x99a973,ground(garden[0]),ground(garden[i]),ground(garden[i+1]),uv(garden[0]),uv(garden[i]),uv(garden[i+1]));
  // Layered planting inside the ironwork softens the view towards the court.
  plantingBed(B,[-257.17,-6.48],[-259.51,-7.78],.67,.51,5);
  plantingBed(B,[-259.36,-10.40],[-257.58,-9.81],.62,.57,1);
  plantingBed(B,[-253.79,-8.43],[-254.23,-7.10],.71,.44,3);
  // Low shrubs down the edge of the walkway leave the entire concrete path open.
  plantingBed(B,[-256.94,-.08],[-264.33,-4.23],.56,.64,1);
  plantingBed(B,[-263.9,-8.59],[-269.50,-12.17],.58,.62,3);
  plantingBed(B,[-270.2,-39.61],[-286.65,-48.03],.61,.62,4,.37);
  plantingBed(B,[-286.92,-48.19],[-299.67,-54.87],.61,.60,6,.36);
  plantingBed(B,[-252.1,-12.4],[-249.36,-18.63],.42,.55,3);
  plantingBed(B,[-261.07,-11.25],[-257.08,-10.27],.42,.62,2);
  // The little bed behind the railing shows daylilies over dark strap-shaped foliage.
  const flowers=frame([-251.82,-12.35],[-249.6,-17.72]);
  for(let k=0;k<38;k++){
    const u=flowers.len*(k+.3)/38,v=.27*Math.sin(k*5.8),h=.46+.26*(.5+.5*Math.sin(k*6.7)),out=.17+.07*Math.cos(k*9.7);
    B.tri('solid',k%2?0x495e33:0x647543,flowers.p(u-.035,.07,v),flowers.p(u+.038,.07,v+.007),flowers.p(u+out,h*.8,v+.07));
    if(k%4===1){H.box(B,flowers,u,.15,v,.016,h,.016,0x556c42);
      for(let j=0;j<5;j++){const t=j*1.257;B.tri('solid',0xcb8641,flowers.p(u,h+.15,v),flowers.p(u+Math.cos(t)*.051,h+.20,v+Math.sin(t)*.051),flowers.p(u+Math.cos(t+.5)*.065,h+.16,v+Math.sin(t+.5)*.065));}}
  }
  boundarySign(B,H,[-252.55,-2.66],2.22);
  for(const [a,b] of [[[-266.12,-36.02],[-267.0,-36.48]],[[-257.62,-32.39],[-258.51,-32.85]]]){
    const f=frame(a,b);
    for(const y of [4.0,8.2])southBalcony(B,H,f,y);
  }
}

// The measured gable rises over the northern three bays. Its first bay holds
// the red door; the smaller two-storey wing has the stair window and festoon.
// Source crops come from the openly licensed Commons photograph of the lodging.
export function bryanDeanFront(B,H,f,sash){
  const {box,round,panel}=H,door=-1.54,stone=0xccc4b1;
  const details=(u,y,v,w,h,name)=>B.quad(texture(name),0xffffff,
    f.p(u+w/2,y,v),f.p(u-w/2,y,v),f.p(u-w/2,y+h,v),f.p(u+w/2,y+h,v));
  for(const u of [-7.52,-4.53,door]){
    if(u!==door)sash(B,H,f,u,1.0,.16,1.06,1.77,true);
    sash(B,H,f,u,4.72,.16,1.08,1.76);
    sash(B,H,f,u,8.33,.16,1.07,1.74);
  }
  for(const u of [-5.97,-3.13])sash(B,H,f,u,11.17,.16,.94,1.45);
  for(const u of [3.67,7.09]){
    sash(B,H,f,u,1.0,.16,1.08,1.74,true);
    sash(B,H,f,u,4.72,.16,1.12,1.75);
  }
  for(const y of [4.08,7.71])box(B,f,-.25,y,.095,18.03,.103,.23,stone);
  box(B,f,-4.30,11.03,.13,9.57,.16,.36,cream);
  box(B,f,4.46,7.90,.12,8.25,.18,.38,cream);
  box(B,f,4.46,8.078,.10,8.30,.095,.49,cream);
  // Three white dormers punctuate the low slate wing, clearly visible from
  // across Dunster as well as in Harvard Planning's elevation photograph.
  for(const u of [1.87,4.48,7.25]){
    const face=.54;
    box(B,f,u,8.23,-face-.47,1.16,1.31,1.05,cream);
    panel(B,f,u,8.36,-face+.077,.77,1.06,'kirk-window');
    box(B,f,u,9.53,-face-.44,1.39,.088,1.21,cream);
    H.roofFace(B,f,u,9.60,-face-.47,1.4,.46,1.22,0xc9c7b8);
    B.tri('solid',0xf1ead8,f.p(u-.62,9.61,-face+.15),f.p(u+.62,9.61,-face+.15),f.p(u,10.03,-face+.15));
  }
  for(const [u,end] of [[-9.14,11.50],[.57,8.1],[.64,11.07],[8.36,7.84]]){
    for(let y=.5,k=0;y+.38<end;y+=.46,k++)box(B,f,u,y,.133,k%2?.42:.57,.425,.18,stone);
  }
  box(B,f,1.41,2.57,.123,1.18,1.85,.13,cream);
  details(1.41,2.53,.202,1.27,2.08,'bryan-stair-window');
  details(1.41,5.64,.144,1.31,.67,'bryan-festoon');
  details(-4.50,13.06,.149,1.33,1.82,'bryan-cartouche');
  // Freestanding side casings and a projecting broken-scroll pediment.
  box(B,f,door,.49,.18,1.89,3.27,.28,cream);
  box(B,f,door,.52,.359,1.31,2.50,.085,0x652f35);
  for(const x of [-.37,.37])for(const [y,h] of [[.72,.50],[1.39,.50],[2.09,.62]])
    box(B,f,door+x,y,.413,.49,h,.037,0x54272d);
  box(B,f,door,2.44,.440,.35,.11,.018,0xa99565);
  details(door,2.82,.407,1.35,.56,'bryan-fanlight');
  for(const u of [door-.87,door+.87]){
    box(B,f,u,.43,.26,.22,2.98,.32,cream);
    box(B,f,u,.43,.26,.34,.21,.38,cream);
    box(B,f,u,3.29,.26,.35,.16,.43,cream);
  }
  box(B,f,door,3.47,.21,2.17,.23,.51,cream);
  details(door,3.63,.47,2.34,1.38,'bryan-pediment');
  // Model the pediment's rising shoulders and urn so its silhouette reads obliquely.
  for(const s of [-1,1]){
    const curve=[[door+s*1.15,3.80],[door+s*.85,3.90],[door+s*.64,4.10],[door+s*.48,4.35],[door+s*.27,4.49]];
    for(let i=1;i<curve.length;i++)stripe(B,f,curve[i-1],curve[i],.106,.42,cream,.22);
  }
  round(B,f,door,4.36,.26,.11,.17,.18,cream,10);
  round(B,f,door,4.54,.26,.15,.065,.22,cream,10);
  for(let i=0;i<4;i++){
    const distance=.64+(3-i)*.32,width=2.18+.10*(3-i),h=.115*(i+1);
    box(B,f,door,0,distance,width,h,.36,0xb9b6a9,'stone');
    box(B,f,door,h+.004,distance+.017,1.61,.012,.27,0x393b37);
  }
  for(const s of [-1,1]){
    const u=door+s*1.14;box(B,f,u,.10,1.51,.04,.80,.04,iron);
    const A=f.p(u,.91,1.51),C=f.p(u,1.40,.33);const rail=frame([A[0],A[2]],[C[0],C[2]]);
    stripe(B,rail,[0,A[1]],[rail.len,C[1]],.044,.047,iron);
    box(B,f,u,.4,.33,.045,1,.047,iron);
  }
  // Shadows under the wings follow the actual measured eave, independent of the railings.
  for(const u of [3.1,5.16,7.3])box(B,f,u,7.66,.22,.12,.17,.23,0xcfc8b7);
}

// Stacked wrought-iron balconies, with an open-slat floor, curved supports
// and decorative scroll in the middle of each panel, on the South Street wall.
function southBalcony(B,H,f,y){
  const {box}=H,width=2.07,projection=.96;
  box(B,f,0,y,projection/2,width,.075,projection,iron);
  for(const y0 of [y+.08,y+.94])box(B,f,0,y0,projection,width,.038,.044,iron);
  for(let j=0;j<18;j++)box(B,f,(j/17-.5)*(width-.055),y+.08,projection,.025,.90,.032,iron);
  for(const sign of [-1,1]){
    const x=sign*(width/2-.021);
    for(const z0 of [.20,.46,.69])box(B,f,x,y+.07,z0,.03,.88,.03,iron);
    box(B,f,x,y+.94,projection/2,.047,.046,projection,iron);
    const start=f.p(x,0,.12),end=f.p(x,0,projection),side=frame([start[0],start[2]],[end[0],end[2]]);
    stripe(B,side,[0,y-.70],[side.len,y-.06],.046,.06,iron);
    curl(B,side,.12,y-.59,.105,1);curl(B,side,.65,y-.14,.12,1);
    curl(B,f,sign*.1,y+.57,.087,sign);
  }
}

// Facing Dunster on the other side of the walk, Smith has a seven-bay range.
// Small oculi fill the two narrow bays above the basement; the center bay has a
// projecting balcony over three lights. The neighboring gable turns into court.
export function smithGardenFront(B,H,f,sash){
  const {box}=H,width=19.76;
  box(B,f,0,.02,.04,width,.64,.19,0xbeb7a5,'stone');
  for(const x of [-8.36,-5.7,-3.08,0,3.08,5.7,8.36]){
    const narrow=Math.abs(x)===5.7,center=x===0;
    if(center){
      for(const offset of [-.81,0,.81])
        for(const bottom of [1.15,4.72,8.49])sash(B,H,f,offset,bottom,.13,.69,1.96);
      for(const k of [-1,1])box(B,f,k*1.38,1.13,.12,.29,2.03,.11,cream);
      box(B,f,0,3.28,.13,3.35,.20,.24,0xc7bd9f);
      box(B,f,0,4.28,.32,2.65,.14,.72,iron);
      box(B,f,0,4.89,.65,2.7,.045,.06,ironEdge);
      for(let j=0;j<22;j++)box(B,f,(j-10.5)*.122,4.42,.65,.027,.48,.03,iron);
      for(const u of [-1.30,1.30])box(B,f,u,4.89,.34,.05,.05,.63,iron);
    }else{
      sash(B,H,f,x,1.13,.13,narrow?.57:1.17,1.99,!narrow);
      for(const bottom of [4.73,8.49]){
        if(narrow)smithOculus(B,H,f,x,bottom+.91);
        else sash(B,H,f,x,bottom,.13,1.11,1.95);
      }
    }
  }
  for(const y of [3.94,7.77])box(B,f,0,y,.09,width,.12,.23,0xc9c1af);
  box(B,f,0,11.62,.16,width,.22,.43,cream);
  for(let u=-9.6;u<9.6;u+=.39)box(B,f,u,11.50,.19,.091,.14,.19,0xc7c1b0);
  for(const x of [-6.7,1.6,7.16]){
    box(B,f,x,.11,.16,.87,.28,.045,0x504c42);
    for(let i=0;i<6;i++)box(B,f,x+(i-2.5)*.118,.11,.188,.026,.29,.019,0x7e796d);
  }
}
function smithOculus(B,H,f,u,y){
  const inner=.32,outer=.49,glass=.043,n=28;
  const P=(a,r,d)=>f.p(u+r*.83*Math.cos(a),y+r*Math.sin(a),d);
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
    B.tri('solid',0x3d5050,f.p(u,y,glass),P(a,inner,glass),P(b,inner,glass));
    B.quad('solid',0xaaa99a,P(a,inner,glass),P(b,inner,glass),P(b,inner,.17),P(a,inner,.17));
    B.quad('solid',cream,P(a,inner,.17),P(b,inner,.17),P(b,outer,.17),P(a,outer,.17));
    B.quad('solid',0xb8b5a6,P(a,outer,.17),P(b,outer,.17),P(b,outer,.024),P(a,outer,.024));
  }
  H.box(B,f,u,y-inner,.065,.040,inner*2,.034,cream);
  H.box(B,f,u,y-.015,.066,inner*1.65,.033,.035,cream);
  for(const s of [-1,1])H.box(B,f,u,y+s*.46-.04,.12,.16,.13,.18,0xc8c1af);
}
