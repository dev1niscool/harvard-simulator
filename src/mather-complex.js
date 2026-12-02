// Original working elevations (GSD, p. 39), Cambridge object IDs 433 and 461,
// Harvard Planning street photographs and the AIA river elevation. Coordinates
// are the municipal triangle vertices in metres. The cadastral footprint is
// offset by up to 1.07 m and cannot locate the face of the tower's north wall.
// Two anonymous accessory masses have their own inventory records. On the
// 2025 orthophoto the dining-side block has a low rectangular body and cap.
// Their wall material is an approximation; the survey supplies no windows.
export const matherAccessories=new Set(['999-373','999-398','999-3453','999-4240']);
export const matherStairFootprints=new Set(['999-3453','999-4240']);

export const matherTowerRing = [[158.42,344.19],[136.03,340.26],[138.38,326.98],[160.71,330.96]];

export function matherWallFrame(frame,a,b,normal) {
  const dx=b[0]-a[0],dz=b[1]-a[1],width=Math.hypot(dx,dz);
  const f=frame((a[0]+b[0])/2,(a[1]+b[1])/2,...(normal||[dz,-dx]));
  return {...f,width};
}

const concrete='solid-concrete', glass='solid-glass', aggregate='solid-aggregate';
const cream=0xc5bdab, edge=0xa69d8c, reveal=0x8b7867, iron=0x4f4a43;
const lights=[0x3c494d,0x546a72,0x414b4c,0x686b63,0x54646a,0x768487,0x48555b];

function board(B,f,u,y,d,w,h){
  if(w<=0||h<=0)return;
  B.panel(f,'../east-house-details/board-concrete',u,y,d,w,h,0xf5ecda,[w/4.15,h/3.08]);
}

function lite(B,f,u,y,d,w,h,seed,blinds=true){
  B.panel(f,glass,u,y,d,w,h,lights[seed%lights.length]);
  if(blinds && (seed%5===1||seed%11===2)){
    const drop=h*([.50,.79,.96][seed%3]);
    B.panel(f,'solid',u,y+h-drop,d+.009,w-.035,drop,seed%2?0xc6c0aa:0x9d9786);
    B.fine(()=>B.panel(f,'solid',u,y+h-drop,d+.014,w-.035,.03,0x6e6960));
  }else if(seed%8===4){
    B.panel(f,'night-pane',u,y+.015,d+.012,w-.03,h-.03);
  }
}

function dormBay(B,f,u,w,y,h,seed,col){
  // Daderot's river photograph and the working drawing both show sloping
  // returns, alternately paired thin sash and a narrower light beside a wide
  // light. Each bay has its own two individual panes behind the warm matrix.
  const l=u-w/2,r=u+w/2,y1=y+h,front=.46,back=.075;
  const left=l+.19,right=r-.19,head=y+h*.89,sill=y+h*.20;
  const innerL=left+.105,innerR=right-.095,innerY=sill+.13,innerT=head-.115;
  const tint=[0xab8c70,0xb19980,0xa78c74,0xad9077][(seed>>1)%4];
  const slab=(u,y,w,h)=>B.panel(f,aggregate,u,y,front,w,h,tint);
  slab((left+l)/2,y,left-l,h);slab((r+right)/2,y,r-right,h);
  slab(u,y,right-left,sill-y);slab(u,head,right-left,y1-head);
  const quad=(color,...points)=>B.quad(aggregate,color,...points.map(p=>f.at(...p)));
  quad(0x8c7560,[left,sill,front],[innerL,innerY,back],[innerL,innerT,back],[left,head,front]);
  quad(0x8f7863,[innerR,innerY,back],[right,sill,front],[right,head,front],[innerR,innerT,back]);
  quad(0xb4a38b,[left,sill,front],[right,sill,front],[innerR,innerY,back],[innerL,innerY,back]);
  quad(reveal,[innerL,innerT,back],[innerR,innerT,back],[right,head,front],[left,head,front]);
  const thick=col%2===1,mid=innerL+(innerR-innerL)*(thick?.49:col%4===0?.28:.72);
  const post=thick?(innerR-innerL)*.405:.065,edgeY=innerY+.055,wh=innerT-innerY-.11;
  for(const [j,[a,b]] of [[innerL,mid-post/2],[mid+post/2,innerR]].entries()){
    B.panel(f,'solid',(a+b)/2,innerY,back+.003,b-a,innerT-innerY,iron);
    lite(B,f,(a+b)/2,edgeY,back+.015,b-a-.085,wh,seed+j);
  }
  if(!thick){
    B.block(f,mid,innerY,.12,post,innerT-innerY,.105,iron);
    return;
  }
  // In the 2024 courtyard close-up the broad bullnose occupies about 40%
  // of the opening. Flat chamfers catch light on either side of its face.
  const leftFoot=mid-post/2,rightFoot=mid+post/2,bevel=post*.21;
  const section=[[leftFoot,back],[leftFoot+bevel,front+.007],
                 [rightFoot-bevel,front+.007],[rightFoot,back]];
  for(let j=0;j<section.length-1;j++){
    const [a,da]=section[j],[b,db]=section[j+1];
    B.quad(aggregate,tint,f.at(a,innerY,da),f.at(b,innerY,db),f.at(b,innerT,db),f.at(a,innerT,da));
  }
  for(const cap of [innerY,innerT])B.quad(aggregate,tint,...section.map(([x,d])=>f.at(x,cap,d)));
}

function upperSlot(B,f,u,y,w,h,seed){
  B.panel(f,'solid',u,y,.085,w,h,iron);
  lite(B,f,u,y+.08,.098,w-.14,h-.16,seed,false);
  for(const side of [-1,1])B.block(f,u+side*(w/2+.035),y,.24,.075,h,.29,edge,concrete);
  B.block(f,u,y-.08,.25,w+.12,.10,.36,cream,concrete);
  B.block(f,u,y+h-.015,.24,w+.14,.09,.31,edge,concrete);
}

export function addMatherTower(B,frame) {
  // Turn the outer planes at their real corner instead of leaving an exposed
  // half-metre strip of the plain city shell between the two projected frames.
  for(let i=0;i<4;i++){
    const corner=matherTowerRing[i],previous=(i+3)%4,next=(i+1)%4;
    const a=matherWallFrame(frame,matherTowerRing[previous],corner);
    const b=matherWallFrame(frame,corner,matherTowerRing[next]);
    const da=previous%2?.56:.53,db=i%2?.56:.53;
    const det=a.nx*b.nz-a.nz*b.nx;
    const outer=[corner[0]+(b.nz*da-a.nz*db)/det,corner[1]+(a.nx*db-b.nx*da)/det];
    for(const [side,standOff] of [[a,da],[b,db]]){
      const run=matherWallFrame(frame,[corner[0]+side.nx*standOff,corner[1]+side.nz*standOff],outer,[side.nx,side.nz]);
      board(B,run,0,0,0,run.width,56.85);
    }
  }
  for(const side of [0,2]){
    const f=matherWallFrame(frame,matherTowerRing[side],matherTowerRing[(side+1)%4]);
    const w=f.width,span=w*.832,bay=span/7,margin=(w-span)/2;
    // Pale board-formed perimeter frame; high slender piers are visible in
    // the first architect's photograph around the base of the occupied stack.
    const base=side===0?4.62:6.35;
    for(const sign of [-1,1])board(B,f,sign*(span/2+margin/2),0,.53,margin,56.85);
    for(let k=0;k<7;k++){
      const u=(k-3)*bay;
      B.panel(f,glass,u,.03,.035,bay-.24,base-.10,0x394449);
      B.block(f,u-bay/2+.11,.015,.29,.22,base,.51,cream,concrete);
      B.fine(()=>B.panel(f,'solid',u,.05,.082,.066,base-.14,iron));
    }
    B.block(f,span/2-.11,.015,.29,.22,base,.51,cream,concrete);
    const apartments=side===0?[[4.98,10.35,2],[13.12,28.67,6],[31.33,41.70,4],[44.32,52.18,3]]
      :[[7.39,49.61,16]];
    let previous=base;
    function belt(bottom,top,apertures,slotH){
      if(top<=bottom)return;
      const y=(bottom+top-slotH)/2;
      board(B,f,0,bottom,.50,span,y-bottom);
      board(B,f,0,y+slotH,.50,span,top-y-slotH);
      for(let k=0;k<7;k++){
        const u=(k-3)*bay,ww=bay*.77;
        if(!apertures.includes(k)){board(B,f,u,y,.50,bay,slotH);continue;}
        for(const sign of [-1,1])board(B,f,u+sign*(ww+bay)/4,y,.50,(bay-ww)/2,slotH);
        upperSlot(B,f,u,y,ww,slotH,k+19);
      }
    }
    for(const [start,end,n] of apartments){
      if(start-previous<1.25)board(B,f,0,previous,.50,span,start-previous);
      else belt(previous,start,[0,1,2,4,5,6],Math.min(1.16,(start-previous)*.57));
      const storey=(end-start)/n;
      for(let row=0;row<n;row++)for(let k=0;k<7;k++)
        dormBay(B,f,(k-3)*bay,bay,start+row*storey,storey,k*37+row*23+Math.round(start)*11+side*53,k);
      previous=end;
    }
    if(side===0)belt(previous,55.05,[0,1,2,3,4,5,6],.91);
    else{
      // The north elevation has a double-height top strip and no three
      // intermediate concrete belts. The upper transoms align on all 7 bays.
      belt(previous,55.05,[0,1,2,3,4,5,6],3.16);
      for(let k=0;k<7;k++)B.block(f,(k-3)*bay,53.48,.205,bay*.77,.12,.25,edge,concrete);
    }
    board(B,f,0,55.05,.50,span,1.80);
    B.block(f,0,56.76,.29,w+.1,.10,.53,0xaaa18f,concrete);
    for(const sign of [-1,1])B.block(f,sign*(w/2-.035),.03,.25,.08,56.70,.51,cream,concrete);
    B.fine(()=>{
      for(let j=1;j<13;j++)B.panel(f,'solid',(j/13-.5)*w,55.07,.51,.019,1.66,0x9b9280);
    });
  }
}

// Meridians from the municipal 513-3 wall triangles. The street and court
// walls meet here with their actual different lengths, angles and roof levels.
export const matherCourtEdges = {
  56:[[155.86,273.06],[132.41,264.76]],
  57:[[132.41,264.76],[119.85,300.46]],
  58:[[119.85,300.46],[143.22,308.80]],
  52:[[164.80,312.08],[165.16,274.40]],
};

function brickPanel(B,f,u,y,d,w,h){
  if(w>.01&&h>.01)B.panel(f,'mather-brick',u,y,d,w,h,0xc9a594,[w/.91,h/.79]);
}

function streetWing(B,frame,a,b,n,height,bays,base,overhang=false){
  const f=matherWallFrame(frame,a,b,n),w=f.width,bay=w/bays;
  // Flagg/Cowperthwaite photographs show an exposed concrete base, three
  // brick residential storeys and a mixture of paired punched and ribbon lights.
  const floor=(height-base-.19)/3;
  for(let k=0;k<bays;k++){
    const u=(k+.5-bays/2)*bay;
    if(!overhang){
      B.panel(f,'solid',u,.04,.047,bay-.07,base-.09,0x474b47);
      for(let j=0;j<3;j++)lite(B,f,u+(j-1)*(bay-.32)/3,.33,.068,(bay-.32)/3-.07,base*.38,k*4+j,false);
      board(B,f,u,base*.47,.37,bay-.34,base*.52);
      B.block(f,u+bay/2-.11,.02,.27,.22,base-.02,.48,cream,concrete);
    }
    for(let row=0;row<3;row++){
      const y=base+row*floor,punched=row!==1,ww=bay*(punched?.51:.85);
      const wh=floor*(punched?.52:.41),wy=y+floor*.29;
      brickPanel(B,f,u,y,.355,bay,wy-y);
      brickPanel(B,f,u,wy+wh,.355,bay,y+floor-wy-wh);
      for(const sign of [-1,1])brickPanel(B,f,u+sign*(ww+bay)/4,wy,.355,(bay-ww)/2,wh);
      B.panel(f,'solid',u,wy,.047,ww,wh,iron);
      const panes=punched?2:4,pw=ww/panes;
      for(let j=0;j<panes;j++)lite(B,f,u+(j+.5-panes/2)*pw,wy+.07,.082,pw-.10,wh-.14,k*3+j+row*17);
      for(const sign of [-1,1])B.block(f,u+sign*(ww/2-.03),wy,.19,.065,wh,.275,0x897e71);
      B.block(f,u,wy-.035,.21,ww+.025,.089,.355,0x918578);
      B.fine(()=>B.block(f,u,wy+wh-.04,.19,ww,.065,.27,0x7c7066));
    }
  }
  B.block(f,0,base-.09,.23,w,.18,.40,edge,concrete);
  B.block(f,0,height-.19,.22,w+.08,.19,.40,edge,concrete);
}

function dividedHall(B,frame,a,b,n,bottom,top,sections){
  const f=matherWallFrame(frame,a,b,n),w=f.width,bay=w/sections;
  for(let k=0;k<sections;k++){
    const u=(k+.5-sections/2)*bay;
    const pier=k%3===0?.38:.18;
    B.block(f,u-bay/2+pier/2,bottom,.25,pier,top-bottom,.49,cream,concrete);
    B.panel(f,'solid',u+pier/2,bottom+.06,.055,bay-pier,top-bottom-.12,iron);
    const lower=(top-bottom)*.26;
    for(let j=0;j<2;j++){
      const cell=(bay-pier)/2,xx=u+pier/2+(j-.5)*cell;
      lite(B,f,xx,bottom+.10,.069,cell-.10,lower-.15,k+j+2,false);
      lite(B,f,xx,bottom+lower+.17,.069,cell-.10,top-bottom-lower-.32,k+j+4,false);
    }
    B.block(f,u+pier/2,bottom+lower,.23,bay-pier,.17,.39,edge,concrete);
  }
  B.block(f,w/2-.14,bottom,.24,.28,top-bottom,.48,cream,concrete);
  B.block(f,0,bottom,.24,w,.19,.47,cream,concrete);
  B.block(f,0,top-.29,.24,w,.29,.47,cream,concrete);
}

export function addMatherWings(B,frame){
  const west=[-.943,-.334],north=[.336,-.942],south=[-.336,.942],banks=[1,.008];
  streetWing(B,frame,[124.79,248.76],[159.95,261.35],north,15.78,6,5.65);
  streetWing(B,frame,[116.42,272.55],[124.79,248.76],west,15.78,4,5.65);
  streetWing(B,frame,[103.89,308.16],[115.92,273.97],west,15.78,6,5.65);
  streetWing(B,frame,[111.30,310.78],[139.11,320.61],south,15.78,5,5.65);
  streetWing(B,frame,[177.32,324.73],[177.69,261.90],banks,13.31,10,4.28,true);
  streetWing(B,frame,[163.31,261.87],[177.69,261.90],[.005,-1],13.31,2,4.28);
  // Below the east wing's brick storeys, parts of the shell project 3.4 m.
  // The two end portions are not hidden behind the lower annexes.
  for(const [a,b,count] of [[[177.32,324.73],[177.40,310.38],3],[[177.47,298.83],[177.60,276.76],4],
                           [[177.63,270.97],[177.69,261.90],2]]){
    dividedHall(B,frame,a,b,banks,.04,4.15,count);
  }
  // The river-facing dining commons is identified on the original AIA aerial.
  // Three prominent roof monitors, their cheek walls and the sloped roof
  // between them already exist as separate 7.76–12.82m survey triangles.
  dividedHall(B,frame,[97.71,341.67],[123.03,350.73],south,.05,7.76,9);
  for(const [a,b] of [[[100.26,340.34],[106.07,342.42]],[[108.2,343.18],[114.02,345.26]],
                       [[116.02,345.98],[121.83,348.06]]]){
    dividedHall(B,frame,a,b,south,7.85,10.84,3);
  }
  // The former Master's House / current faculty deans' residence is the
  // low brick block at Banks and Flagg. Planning photos show broad blind
  // wall planes, a narrow vertical slot and a red service leaf, not dorm rows.
  const f=matherWallFrame(frame,[179.81,352.46],[179.92,341.93],banks);
  B.panel(f,'solid',f.width*.23,.05,.061,1.03,2.27,0x533b33);
  B.panel(f,'solid',f.width*.23,.095,.084,.89,2.12,0x803f32);
  B.block(f,f.width*.23-.32,.96,.115,.04,.19,.065,iron);
  dividedHall(B,frame,[169.46,350.12],[173.72,350.16],[0,1],.03,5.33,2);
}

// The primary measured mesh remains available for collision and roof images.
// No repeated residential-window photograph belongs on the tower end walls,
// the dining hall monitors, the blank brick end walls or the stair towers.
export function matherShell(id,a,b,c) {
  if(id!=='513-3'&&id!=='513-4')return null;
  const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
  const deans=id==='513-3'&&x>162&&z>332;
  // The archival Flagg Street photograph shows a solid brick end return to
  // the dining room, below the pale inclined cheeks of its first monitor.
  const diningEnd=id==='513-3'&&x<100&&z>328&&Math.max(a[1],b[1],c[1])<7.9;
  const rooms=id==='513-3'&&z<325&&Math.min(a[1],b[1],c[1])>4.3&&
    Math.max(a[1],b[1],c[1])<16.1&&Math.min(a[1],b[1],c[1])<12.2;
  return deans||diningEnd||rooms ? {material:'../river-east-fronts/mather-brick',tint:0xd1ada2,repeat:[1.02,.82]}
    : {material:'../east-house-details/board-concrete',tint:0xf4ede2,repeat:[4.15,3.08]};
}
