// Exterior wall baselines and parapets from the Cambridge measured mesh.
// The footprint polygons are displaced by as much as a metre on these faces.
const towerSurveys = {
  '498-2': { top:31.33, corners:[[37.499,144.862],[66.740,155.409],[61.852,168.420],[32.769,158.021]] },
  '498-6': { top:31.71, corners:[[75.252,172.648],[88.365,177.328],[77.883,206.789],[64.791,202.022]] },
};

const courtStart = [31.626,24.418], courtEnd = [12.499,67.903];
const courtWidth = Math.hypot(courtEnd[0]-courtStart[0],courtEnd[1]-courtStart[1]);
const courtDirection = [(courtEnd[0]-courtStart[0])/courtWidth,(courtEnd[1]-courtStart[1])/courtWidth];
const courtNormal = [-courtDirection[1],courtDirection[0]];
const stackWidth = 5.88, stackDepth = 1.68, courtTop = 19.95;

export function replacesEastRiverWall(id, points) {
  if (id !== '438-1' && !towerSurveys[id]) return false;
  const heights = points.map(p=>p[1]);
  if (Math.min(...heights) > .04) return false;
  const top = Math.max(...heights);
  if (towerSurveys[id]) return Math.abs(top - towerSurveys[id].top) < .02;
  if (top < 6 || top > courtTop+.03) return false;
  return points.every(([x,,z])=>{
    const dx=x-courtStart[0], dz=z-courtStart[1];
    const u=dx*courtDirection[0]+dz*courtDirection[1];
    const d=dx*courtNormal[0]+dz*courtNormal[1];
    const mainWall=Math.abs(d)<.04 && u>=-.04 && u<=courtWidth+.04;
    const balcony=u>=-stackWidth-.04 && u<=.04 && d>=-.04 && d<=stackDepth+.04;
    return mainWall || balcony;
  });
}

// Map a rectangle from a photographed panel onto a piece of its 3D surface.
// Pixel coordinates run down the source photograph, world height runs up.
function photoPatch(B,f,material,box,top,depth,uPerPixel,yPerPixel,imageSize) {
  const [left,upper,right,lower]=box;
  const positions=[[left,lower],[right,lower],[right,upper],[left,upper]];
  const points=positions.map(([x,y])=>f.at(uPerPixel(x),yPerPixel(y)+top,depth));
  const uv=positions.map(([x,y])=>[x/imageSize[0],1-y/imageSize[1]]);
  for (const tri of [[0,1,2],[0,2,3]]) B.tri(material,0xffffff,tri.map(i=>points[i]),tri.map(i=>uv[i]));
}

function reveal(B,f,left,right,bottom,top,front,back,color) {
  const points=[[left,bottom],[right,bottom],[right,top],[left,top]];
  for (let i=0;i<4;i++) {
    const a=points[i], b=points[(i+1)%4];
    B.quad('solid',color,f.at(...a,front),f.at(...b,front),f.at(...b,back),f.at(...a,back));
  }
}

function towerLights(B,f,left,width,bottom,height,variation) {
  // This portion of the Leverett elevation photograph contains one complete
  // large dark pane and the two narrow white-framed casements beside it.
  const px=x=>left+width*(x-220)/268, py=y=>height*(225-y)/124;
  const imageSize=[660,250], front=.035;
  const patch=(box,depth)=>photoPatch(B,f,'leverett-grid',box,bottom,depth,px,py,imageSize);
  const lights=[[240,114,286,183],[300,105,424,209],[435,113,477,177]];
  let start=220;
  for (const [index,[l,t,r,b]] of lights.entries()) {
    patch([start,101,l,225],front);
    patch([l,101,r,t],front);
    patch([l,b,r,225],front);
    const back = r-l>80 ? -.19 : -.09;
    reveal(B,f,px(l),px(r),bottom+py(b),bottom+py(t),front,back,0x988f7f);
    const alternatives=[
      [[10,9,55,63],[168,7,210,63],[244,7,279,62]],
      [[73,0,152,88],[296,0,410,83],[548,0,604,81]],
      [[438,7,467,59],[495,3,526,58],[620,1,650,56]],
    ];
    if((variation+index)%4===0) patch([l,t,r,b],back);
    else {
      const sample=alternatives[index][(variation+index)%3];
      const [sl,st,sr,sb]=sample;
      const ux=x=>px(l)+(x-sl)/(sr-sl)*(px(r)-px(l));
      const hy=y=>py(b)+(sb-y)/(sb-st)*(py(t)-py(b));
      photoPatch(B,f,'leverett-grid',sample,bottom,back,ux,hy,imageSize);
    }
    start=r;
  }
  patch([start,101,488,225],front);
}

export function addLeverettTower(B,building,frame) {
  const {corners,top}=towerSurveys[building.id];
  const occupied=2.65, rows=11, storey=(top-occupied-.19)/rows;
  for (let i=0;i<corners.length;i++) {
    const a=corners[i], b=corners[(i+1)%corners.length];
    const dx=b[0]-a[0], dz=b[1]-a[1], width=Math.hypot(dx,dz);
    const f=frame((a[0]+b[0])/2,(a[1]+b[1])/2,dz,-dx);
    const bays=width>25?6:3, bay=width/bays;
    // The occupied floors are held above a much smaller recessed ground-floor
    // envelope. The outer grid ends at the soffit, separate from the lobby.
    B.block(f,0,occupied-.23,-.85,width,.23,1.70,0xc3baaa);
    B.block(f,0,top-.20,0,width,.20,.22,0xb9af98);
    B.panel(f,'solid',0,.015,-1.70,width-.03,occupied-.24,0x887f70);
    for (let j=0;j<=bays;j++) {
      const u=-width/2+j*bay;
      B.block(f,u,.02,-.43,.40,occupied-.24,.53,0xb9b09c);
      if (j===bays) continue;
      const center=u+bay/2;
      if (j===Math.floor(bays/2) || (bays===6&&j===2)) {
        B.panel(f,'solid',center,.07,-1.65,bay-.27,2.10,0x404343);
        for (const side of [-1,0,1]) B.block(f,center+side*(bay/2-.20),.07,-1.62,.09,2.13,.10,0xb6b2a4);
        B.block(f,center,1.87,-1.63,bay-.28,.09,.10,0xb6b2a4);
      }
    }
    for (let row=0;row<rows;row++) {
      const y=occupied+row*storey;
      B.fine(()=>{
        for (let col=0;col<bays;col++) towerLights(B,f,-width/2+col*bay,bay,y,storey,row*5+col*7+i);
      });
    }
    B.distant(()=>{
      // One photo repeat has three broad lights. The two surveyed elevations
      // therefore display six and three complete bays at both detail levels.
      B.panel(f,'leverett-grid',0,occupied,.03,width,rows*storey,0xffffff,[bays/3,rows/2]);
    });
  }
}

// The Crimson's 2021 courtyard view shows the broad horizontal lights
// behind black guards, narrow casements and alternating vented infill panels.
function quincyGlass(B,f,u,y,width,height,large,variant) {
  const l=u-width/2,r=u+width/2,edge=.37,back=.13;
  const src=large?[6,78,73,153]:[30,171,46,249], [x0,t,x1,b]=src;
  const px=x=>l+(x-x0)/(x1-x0)*width, py=p=>(b-p)/(b-t)*height;
  const bronze=0x3b3733,guard=0x2b3033;
  reveal(B,f,l,r,y,y+height,edge,back,0x745e52);
  if(variant%5===1||variant%5===4){
    B.panel(f,'solid-glass',u,y,back,width,height,large?0x293035:0x373e42);
  }else photoPatch(B,f,'quincy-windows',src,y,back,px,py,[280,280]);
  B.block(f,u,y-.035,edge-.018,width+.10,.075,.15,0xb1a38e);
  for(const side of [-1,1]){
    B.block(f,u+side*(width/2-.035),y,back+.032,.071,height,.08,bronze);
    if(large)B.block(f,u+side*width*.255,y,back+.051,.046,height,.083,bronze);
  }
  const base=large?.61:.70;
  B.block(f,u,y+base,.302,width,.061,.067,guard);
  B.fine(()=>{
    B.block(f,u,y+height-.07,back+.045,width,.07,.11,bronze);
    const n=large?18:5, direction=variant%2?-1:1;
    for(let j=0;j<n;j++){
      const x=(j+.5)/n;
      if(large&&x<.4)continue;
      B.panel(f,'solid',u+direction*(x-.5)*width,y+.05,.312,.027,base-.05,guard);
    }
    if(large||variant%3===0){
      const ventWidth=large?width*.41:width-.06;
      const center=u-direction*(width-ventWidth)*.5;
      B.block(f,center,y+.04,.245,ventWidth,base-.05,.119,0x665e53);
      for(let j=0;j<5;j++)B.block(f,center,y+.10+j*.1,.310,ventWidth,.028,.04,0x9a9385);
    }
  });
}

export function addNewQuincyCourt(B,frame) {
  const f=frame((courtStart[0]+courtEnd[0])/2,(courtStart[1]+courtEnd[1])/2,...courtNormal);
  const left=-courtWidth/2, ground=2.64, floors=6, storey=(courtTop-ground)/floors;
  const bays=8, bay=courtWidth/bays, brick='new-quincy-brick';
  const brickPanel=(l,r,y,h)=>{
    if(r-l>.005)B.panel(f,brick,(l+r)/2,y,.37,r-l,h,0xfff0e5,[(r-l)/5.0,h/5.0]);
  };
  // Large grouped lights occupy the second and fifth rows. The other rows
  // alternate between one narrow casement and a pair flanking brick infill.
  for(let row=0;row<floors;row++) {
    const y=ground+row*storey, span=storey-.17;
    B.block(f,0,y,.19,courtWidth,.17,.42,0xc7bfb1);
    for(let j=0;j<bays;j++) {
      const u=left+(j+.5)*bay, min=u-bay/2+.11, max=u+bay/2-.11;
      const broad=row===1||row===4;
      const lights=broad?[[u,bay*.715]]:(row===2||row===3?[[u,.79],[max-.43,.78]]:[[min+.43,.78],[max-.43,.78]]);
      let prev=min;
      for(const [center,w] of lights) {
        const l=center-w/2, r=center+w/2;
        brickPanel(prev,l,y+.17,span);
        const sill=broad?.29:.19, head=.12;
        brickPanel(l,r,y+.17,sill);
        brickPanel(l,r,y+storey-head,head);
        quincyGlass(B,f,center,y+.17+sill,w,span-head-sill,broad,j*13+row*7+(center<u?2:0));
        prev=r;
      }
      brickPanel(prev,max,y+.17,span);
    }
  }
  for(let j=0;j<=bays;j++)B.block(f,left+j*bay,ground,.39,.22,courtTop-ground,.19,0xcbc1ae);
  // The thin roof safety rail folds around the gallery. Preserve the
  // existing Cambridge mechanical penthouse behind this parapet.
  B.block(f,-stackWidth/2,courtTop-.04,.28,courtWidth+stackWidth,.18,.49,0xc9c2b7);
  B.fine(()=>{
    B.block(f,-stackWidth/2,courtTop+.85,.19,courtWidth+stackWidth,.052,.064,0x929187);
    for(let j=0;j<=27;j++)B.block(f,left-stackWidth+j*(courtWidth+stackWidth)/27,courtTop+.1,.19,.045,.77,.053,0x918e83);
    for(let i=0;i<6;i++)B.block(f,-courtWidth*.5+1.85+i*2.2,20.21,-2.72,2.18,2.35,.21,0xbdb6ac);
  });
  const stack=left-stackWidth/2;
  B.panel(f,'solid',0,.02,-1.04,courtWidth,ground-.02,0x453f38);
  for(let j=0;j<=bays;j++) {
    B.block(f,left+j*bay,.02,-.08,.43,ground-.02,.72,0xb3a993);
    if(j===bays) break;
    const center=left+(j+.5)*bay;
    if(j===2||j===5) {
      B.panel(f,'solid-glass',center,.12,-1.015,bay-.61,2.25,0x394145);
      B.block(f,center,2.05,-.955,bay-.61,.12,.10,0xa49b8a);
      for(const sign of [-1,1])B.block(f,center+sign*.14,.82,-.91,.045,.59,.064,0x928775);
      for(const side of [-1,0,1]) B.block(f,center+side*(bay-.68)/2,.12,-.99,.075,2.25,.07,0x9e998c);
    } else {
      B.fine(()=>{
        for(let k=1;k<17;k++) B.block(f,center-bay/2+.23+k*(bay-.46)/17,.18,-1.015,.029,2.08,.03,0x6c6558);
        B.block(f,center,2.04,-.90,bay-.46,.29,.22,0x312e2b);
        for(const sign of [-1,1])B.block(f,center+sign*(bay-.51)*.5,.17,-.63,.054,2.16,.83,0x534f46);
      });
    }
  }
  B.block(f,0,ground-.20,-.32,courtWidth,.20,1.39,0xb3a994);
  B.block(f,0,ground-.10,.21,courtWidth,.23,.50,0xc7bfb3);
  for(let j=0;j<bays;j++){
    const x=left+(j+.5)*bay;
    B.block(f,x,ground-.255,-.39,1.63,.063,.29,0xe6d9b9);
  }
  // The projecting part of the surveyed wall is a single stack of balconies,
  // with daylight at the sides and a continuous recessed back wall.
  B.panel(f,brick,stack,.025,.04,stackWidth,courtTop,0xf6e5d5,[1.17,4.0]);
  for(let j=0;j<floors;j++) {
    const y=ground+j*storey;
    B.block(f,stack,y-.17,stackDepth/2,stackWidth,.22,stackDepth,0xb8b09f);
    B.block(f,stack,y+storey-.15,stackDepth/2+.01,stackWidth,.15,stackDepth,0x877f72);
    for(const s of [-1,1])B.block(f,stack+s*1.83,y+.08,.17,.075,storey*.80,.11,0x473f38);
    B.panel(f,'new-quincy-gallery',stack,y+.08,.09,stackWidth*.65,storey*.80);
    B.block(f,stack,y+.06,stackDepth-.12,stackWidth,.64,.22,0xb3a995);
    B.block(f,stack,y+.96,stackDepth-.10,stackWidth,.056,.07,0x574e43);
    for(let k=0;k<9;k++)B.block(f,stack-stackWidth/2+.13+k*(stackWidth-.26)/8,y+.69,stackDepth-.10,.035,.28,.045,0x61594d);
    for(const side of [-1,1]){
      B.block(f,stack+side*(stackWidth/2-.09),y+.06,stackDepth/2,.18,.61,stackDepth,0xb3a995);
      B.block(f,stack+side*(stackWidth/2-.10),y+.96,stackDepth/2,.055,.055,stackDepth,0x574e43);
    }
  }
}
