import {smithCourtBays,smithCourtPortal,smithCourtInset} from './smith-court.js'
import {passages,dunsterSteps} from './passages.js'
import {lampPatterns,lampPhotoBays,lampWall,lampLowerBay} from './lampoon-bays.js'
import {addKirklandBoundaries,bryanDeanFront,smithGardenFront} from './kirkland-boundaries.js'
import {lampoonEntry,lampoonSideEntry} from './lampoon-door.js'
import {lampoonTowerFace} from './lampoon-oculi.js'
// The Lampoon elevations follow Wheelwright's wedge plan and the 2025 Cambridge
// Historical Commission submission (case 5370, sheets EX0.0 and A3.1). Kirkland
// uses the municipal wall planes, including both sides of the courtyard.
// Reference photograph and texture credits are under assets/references/.
const TAU=Math.PI*2
const cream=0xe0d9c6, sandstone=0xcbbfa8, iron=0x343c38
const fWidth=(f,p)=>(p[0]-f.x)*f.tx+(p[2]-f.z)*f.tz
const fDepth=(f,p)=>(p[0]-f.x)*f.nx+(p[2]-f.z)*f.nz
const kirklandIds=new Set(['437-1','437-3','437-9'])
export const isKirkland=id=>kirklandIds.has(id)

function makeFrame(x,z,tx,tz,nx,nz) {
  return {x,z,tx,tz,nx,nz,p:(u,y,v=0)=>[x+u*tx+v*nx,y,z+u*tz+v*nz]}
}
function shifted(f,u,v){
  const p=f.p(u,0,v)
  return makeFrame(p[0],p[2],f.tx,f.tz,f.nx,f.nz)
}
function silhouette(B,f,mat,color,outline,mid,v){
  const [u,y]=mid
  const uv=p=>[p[0]/6,p[1]/6]
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length]
    B.tri(mat,color,f.p(u,y,v),f.p(a[0],a[1],v),f.p(b[0],b[1],v),uv(mid),uv(a),uv(b))
  }
}
function bar(B,f,p,q,thick,color,depth=.12) {
  const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy),x=-dy*thick/(2*len),y=dx*thick/(2*len)
  B.quad('solid',color,f.p(p[0]+x,p[1]+y,depth),f.p(q[0]+x,q[1]+y,depth),f.p(q[0]-x,q[1]-y,depth),f.p(p[0]-x,p[1]-y,depth))
}
function archBand(B,f,u,y,r,outer,v,color) {
  for(let i=0;i<20;i++){
    const a=Math.PI*i/20,b=Math.PI*(i+1)/20
    B.quad('solid',color,f.p(u+r*Math.cos(a),y+r*Math.sin(a),v),f.p(u+r*Math.cos(b),y+r*Math.sin(b),v),f.p(u+outer*Math.cos(b),y+outer*Math.sin(b),v),f.p(u+outer*Math.cos(a),y+outer*Math.sin(a),v))
  }
}

function lampoon(B,H){
  const {box,panel,round,roofFace}=H
  const f=makeFrame(-28.70,-68.72,.924,.383,-.383,.924)
  const wall='lamp-masonry', clay='lamp-clay', copper=0x476d61, stone=0xd1bea0
  B.select([f.x,f.z])
  const white=0xffffff
  const full=25.53, roofY=6.36, ridgeY=10.50
  const W=(u,side)=>side*(side>0?2.73+u*.050:2.29+u*.066)
  // Each street has its own measured alignment. The footprint widens east.
  const sideFrame=(side,u)=>{
    const a=f.p(0,0,W(0,side)),b=f.p(full,0,W(full,side))
    const L=Math.hypot(b[0]-a[0],b[2]-a[2]),tx=(b[0]-a[0])/L,tz=(b[2]-a[2])/L
    const nx=-side*tz,nz=side*tx
    return makeFrame(a[0]+tx*u,a[2]+tz*u,tx,tz,nx,nz)
  }
  const roofUv=(u,v)=>[u/5.7,v/5]
  for(const s of [-1,1]){
    const face=sideFrame(s,0),end=full*1.003
    const gables=[[4.11,4.44,11.15,true],[9.1,2.55,9.83,false],[13.05,2.55,9.85,false],[17.04,2.55,9.89,false],[22.50,4.68,11.5,true]]
    const lower=s===1?
      [...Array.from({length:6},(_,i)=>[8.28+i*1.64,.64,.73,1.90]),[4.35,1.05,1.69,1.85]]:
      Array.from({length:8},(_,i)=>[5.72+i*2.42,.75,.56,1.83])
    const cuts=lower.map(([u,y,w,h])=>[u-w/2,u+w/2,y,y+h])
    if(s===-1)cuts.push([2.455,3.879,1.39,3.71])
    const roofCuts=[]
    for(const [u,,peak,large] of gables){
      const w=large?2.45:1.72,bottom=large?4.24:6.16
      cuts.push([u-w/2,u+w/2,bottom,peak])
      roofCuts.push([u-w/2-.04,u+w/2+.04])
    }
    lampWall(B,face,0,end,0,roofY,0,cuts)
    const slope=Math.hypot(ridgeY-roofY,W(full,s))
    const roofing=[0,...roofCuts.flat(),full]
    for(let i=1;i<roofing.length;i++){
      const a=roofing[i-1],b=roofing[i],inset=i%2===0?.72:0
      const eave=u=>f.p(u,roofY+(ridgeY-roofY)*inset/Math.abs(W(u,s)),W(u,s)+s*(.18-inset))
      B.quad(clay,white,eave(a),eave(b),f.p(b,ridgeY,0),f.p(a,ridgeY,0),roofUv(a,inset),roofUv(b,inset),roofUv(b,slope),roofUv(a,slope))
    }
    if(s===-1){
      for(const [l,r] of [[0,2.266],[4.067,end]])box(B,face,(l+r)/2,3.10,.015,r-l,.18,.22,stone)
      lampoonSideEntry(B,face,box)
    }else box(B,face,end/2,3.10,.015,end,.18,.22,stone)
    box(B,face,end/2,4.20,.02,end,.10,.16,stone)
    let corniceStart=0
    for(const [u,w] of [...gables,[end,0]]){
      const length=u-w/2-corniceStart
      if(length>0)box(B,face,corniceStart+length/2,roofY-.18,.05,length,.21,.25,0x634c3d)
      corniceStart=u+w/2
    }
    // South and north elevations each have two stepped traceried end gables
    // and three smaller dormers. The narrow intermediate bays are independent roofs.
    for(const [u,w,peak,large] of gables){
      const g=sideFrame(s,u),bottom=large?4.22:6.14,shoulder=peak-2.25
      const outline=[[-w/2,bottom],[w/2,bottom],[w/2,shoulder],[w*.40,shoulder],[w*.40,shoulder+.47],[w*.29,shoulder+.47],[w*.29,shoulder+.94],[w*.17,shoulder+.94],[w*.17,shoulder+1.43],[w*.08,shoulder+1.43],[w*.08,peak],[-w*.08,peak],[-w*.08,shoulder+1.43],[-w*.17,shoulder+1.43],[-w*.17,shoulder+.94],[-w*.29,shoulder+.94],[-w*.29,shoulder+.47],[-w*.40,shoulder+.47],[-w*.40,shoulder],[-w/2,shoulder]]
      const mw=large?2.45:1.72,mh=large?4.92:2.42
      const opening=[[-mw/2,mw/2,bottom+.02,bottom+.02+mh]]
      const steps=[[.5,bottom,shoulder],[.4,shoulder,shoulder+.47],[.29,shoulder+.47,shoulder+.94],[.17,shoulder+.94,shoulder+1.43],[.08,shoulder+1.43,peak]]
      for(const [width,y0,y1] of steps)lampWall(B,g,-w*width,w*width,y0,y1,.11,opening)
      for(let k=2;k<outline.length-1;k++){
        const a=outline[k],b=outline[k+1]
        B.quad(wall,0xe1ccb1,g.p(...a,.11),g.p(...b,.11),g.p(...b,-.34),g.p(...a,-.34),[0,0],[.16,0],[.16,.1],[0,.1])
      }
      for(const side of [-1,1])B.quad(clay,white,g.p(side*w*.45,shoulder-.12,-.18),g.p(side*w*.45,shoulder-.12,-2.2),g.p(0,peak-.25,-2.2),g.p(0,peak-.25,-.18),[0,0],[.4,0],[.4,.47],[0,.47])
      lampPhotoBays(B,g,0,bottom+.02,.145,mw,mh,large?lampPatterns.lancets:lampPatterns.dormer)
      box(B,g,0,bottom-.05,.14,mw+.18,.11,.21,stone)
    }
    for(const [u,y,w,h] of lower)lampLowerBay(B,H,face,u,y,w,h,w>1)
    if(s===1)panel(B,face,22.6,.15,.065,1.05,2.88,'door')
  }
  // A broad Plympton Street gable and projecting iron balcony terminate the wedge.
  const endPos=f.p(full,0,0),back=makeFrame(endPos[0],endPos[2],-f.nx,-f.nz,f.tx,f.tz)
  lampWall(B,back,-4.02,4.02,0,.06,.08,[])
  lampPhotoBays(B,back,0,.06,.08,8.04,roofY,lampPatterns.plympton)
  B.tri(wall,white,back.p(-4.02,roofY),back.p(4.02,roofY),back.p(0,ridgeY),[0,0],[1.4,0],[.7,.75])
  for(const side of [-1,1]){
    box(B,back,side*1.14,6.15,.12,.6,4.43,.65,white,wall)
    box(B,back,side*1.14,10.58,.12,.71,.22,.76,0x8e6851)
  }
  box(B,back,0,3.08,.56,8.1,.18,1.13,iron)
  box(B,back,0,4.11,1.05,8.15,.065,.075,iron)
  for(let j=0;j<43;j++)box(B,back,-3.99+j*.19,3.25,1.05,.041,.86,.05,iron)
  // Two distinct towers: the western rounded "face" carries the copper ibis;
  // the smaller rear lantern rises out of the tile roof near Plympton Street.
  const west=makeFrame(f.x,f.z,f.nx,f.nz,-f.tx,-f.tz)
  const rad=2.80
  const rpoint=(angle,y,r)=>west.p(Math.sin(angle)*r,y,Math.cos(angle)*r)
  const bareTower=(lo,hi,y0,y1,count)=>{
    for(let i=0;i<count;i++){
      const a=lo+(hi-lo)*i/count,b=lo+(hi-lo)*(i+1)/count
      B.quad(wall,white,rpoint(a,y0,rad),rpoint(b,y0,rad),rpoint(b,y1,rad),rpoint(a,y1,rad),[a*.43,y0/5.8],[b*.43,y0/5.8],[b*.43,y1/5.8],[a*.43,y1/5.8])
    }
  }
  // Only the exposed cap wraps east of the diameter. The curved photo
  // atlas and lower entry stand 85 mm proud of the plain brick return.
  const half=Math.PI/2
  for(const side of [-1,1]){
    const a=side*.98
    bareTower(a,side*half,0,8.95,10)
    B.quad(wall,white,rpoint(a,1.35,rad),rpoint(a,1.35,rad+.085),rpoint(a,8.90,rad+.085),rpoint(a,8.90,rad),
      [0,0],[.026,0],[.026,7.55/5.8],[0,7.55/5.8])
    const z=W(0,side)
    B.quad(wall,white,f.p(0,0,z),f.p(0,0,side*rad),f.p(0,8.95,side*rad),f.p(0,8.95,z))
  }
  bareTower(half,3*half,7.30,8.95,24)
  bareTower(-.98,.98,0,1.35,24)
  lampoonEntry(B,west,box)
  const frontPanel=new URL('../assets/street/lampoon.webp',import.meta.url).href
  lampoonTowerFace(B,west,frontPanel,rad)
  const profile=[[8.97,3.08],[9.19,3.10],[9.56,3.01],[10.04,2.80],[10.57,2.49],[11.07,1.99],[11.49,1.40],[11.70,.75]]
  for(let k=0;k<profile.length-1;k++)for(let j=0;j<48;j++){
    const a=j*TAU/48,b=(j+1)*TAU/48,[ya,ra]=profile[k],[yb,rb]=profile[k+1]
    B.quad(clay,white,rpoint(a,ya,ra),rpoint(b,ya,ra),rpoint(b,yb,rb),rpoint(a,yb,rb),[j/8,k*.12],[(j+1)/8,k*.12],[(j+1)/8,(k+1)*.12],[j/8,(k+1)*.12])
  }
  round(B,west,0,11.7,0,.66,.54,.36,copper,24)
  for(let i=0;i<16;i++){
    const a=i*TAU/16,tx=Math.cos(a),tz=Math.sin(a)
    for(const [y,r,yy,rr] of [[12.03,.52,12.52,.80],[12.52,.80,13.05,.49],[13.05,.49,13.60,.18]]){
      const lo=west.p(tx*r,y,tz*r),hi=west.p(tx*rr,yy,tz*rr)
      B.quad('solid',copper,[lo[0]-.035,lo[1],lo[2]], [lo[0]+.035,lo[1],lo[2]], [hi[0]+.035,hi[1],hi[2]],[hi[0]-.035,hi[1],hi[2]])
    }
  }
  round(B,west,0,12.45,0,.80,.82,.07,copper,30)
  round(B,west,0,13.58,0,.16,.11,.53,copper,12)
  // Profile of the standing ibis above the open cage: bent legs, body, neck, long bill.
  const bird=[[.04,14.07],[.12,14.44],[-.15,14.72],[-.42,14.80],[-.22,15.14],[.06,15.21],[.24,15.36],[.26,15.60],[.43,15.69],[.54,15.63],[.62,15.47],[.83,15.29],[.57,15.35],[.39,15.45],[.36,15.22],[.24,14.90],[.15,14.68],[.25,14.46],[.22,14.08]]
  silhouette(B,west,'solid',0x344f44,bird,[.10,14.82],0)
  const lantern=shifted(f,21.82,-.80)
  round(B,lantern,0,9.97,0,.86,.86,2.18,0x67503b,8)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,nx=Math.cos(a),nz=Math.sin(a),side=makeFrame(lantern.x+.80*nx,lantern.z+.80*nz,-nz,nx,nx,nz)
    box(B,side,0,10.61,.03,.42,1.50,.09,0x353a34)
    for(let j=0;j<7;j++)box(B,side,0,10.69+j*.19,.10,.45,.045,.06,copper)
  }
  round(B,lantern,0,12.15,0,.98,.12,.91,copper,8)
  round(B,lantern,0,13.03,0,.11,.03,.64,copper,10)
}

const portals=[
  {p:passages['437-1'].street,n:[.838,.546],kind:'dunster',w:7.4},
  {p:passages['437-1'].court,n:[-.838,-.546],kind:'court',pass:'437-1',w:4.25},
  {p:passages['437-jfk'].court,n:[.841,.541],kind:'court',pass:'437-jfk',w:4.25},
  {p:passages['437-jfk'].street,n:[-.841,-.541],kind:'jfk',w:4.2}
]
function frontOf(port){
  const [nx,nz]=port.n
  return makeFrame(...port.p,-nz,nx,nx,nz)
}
function mainPortal(B,H,port){
  const {box,panel,round,roofFace}=H,f=frontOf(port),w=port.w
  B.select(port.p)
  if(port.kind==='court'){
    const wall=shifted(f,0,-smithCourtInset[port.pass])
    wall.passage=passages[port.pass]
    smithCourtPortal(B,H,wall,port.pass==='437-jfk',bar)
    return
  }
  const street=port.kind==='dunster',stone=street?0xc6b8a0:0xdad2bd
  if(street){
    // Rusticated stone voussoirs leave a genuinely open arched passage.
    for(const side of [-1,1]) {
      for(let row=0;row<9;row++){
        const y=row*.44,width=w/2-1.62
        box(B,f,side*(1.62+width/2),y,.55,width,.42,1.15,row%2?stone:0xd2c6b2)
      }
      const lantern=side*2.62
      box(B,f,lantern,1.96,1.19,.20,.30,.20,iron)
      box(B,f,lantern,2.25,1.22,.42,.74,.30,iron)
      box(B,f,lantern,2.32,1.40,.31,.57,.03,0xbeb489)
      roofFace(B,f,lantern,3.00,1.24,.53,.32,.45,iron)
    }
    archBand(B,f,0,2.25,1.62,2.00,1.17,stone)
    for(let i=0;i<15;i++){
      const a=(i+.5)*Math.PI/15
      bar(B,f,[1.66*Math.cos(a),2.25+1.66*Math.sin(a)],[2.03*Math.cos(a),2.25+2.03*Math.sin(a)],.021,0x8f826e,1.19)
    }
    for(let j=0;j<3;j++){
      const half=w/2, y=3.90+j*.25
      box(B,f,0,y,.5,w,.24,1.12,j===2?cream:stone)
    }
    const top=13.63
    // A solid brick tympanum rises behind the white pilasters above the arcade.
    box(B,f,0,4.47,-.03,w-.12,top-4.47,.61,0xffffff,'kirk-masonry')
    const {count,run,rise,base,topCenter,depth}=dunsterSteps
    for(let j=0;j<count;j++){
      box(B,f,0,base,topCenter+(count-1-j)*run,w+.85-j*.12,rise*(j+1),depth,0xb6b1a3)
    }
    for(const x of [-3.18,-2.43,2.43,3.18]){
      box(B,f,x,4.61,.69,.54,top-5.05,.49,cream)
      for(let j=0;j<4;j++)box(B,f,x-.18+j*.12,4.86,.969,.033,top-5.45,.04,0xc3bca9)
      box(B,f,x,4.46,.69,.74,.36,.62,0xe4dccc)
      box(B,f,x,top-.42,.69,.79,.38,.65,0xe4dccc)
    }
    panel(B,f,0,5.18,1.02,2.04,2.85,'kirk-window')
    panel(B,f,0,9.43,1.02,1.74,2.36,'kirk-window')
    box(B,f,0,4.43,1.13,3.12,.26,1.12,stone)
    box(B,f,0,5.52,1.68,3.19,.075,.08,iron)
    for(let j=0;j<21;j++)box(B,f,-1.52+j*.152,4.66,1.68,.037,.88,.05,iron)
    for(const side of [-1,1])box(B,f,side*1.53,5.52,1.15,.07,.075,1.06,iron)
    const pedW=w+1.0
    box(B,f,0,top,.58,pedW,.42,1.22,cream)
    panel(B,f,0,top+.025,1.20,4.33,.32,'kirk-frieze')
    roofFace(B,f,0,top+.42,.62,pedW,1.85,1.18,0xd3cbb7)
    silhouette(B,f,'solid',0xc1bba8,[[-3.35,top+.64],[3.35,top+.64],[0,top+1.97]],[0,top+.91],1.24)
    panel(B,f,0,top+.74,1.26,2.00,.63,'kirk-carving')
    // Wall-mounted crimson House flag angled above the east portal.
    B.quad('solid',0x8d784e,f.p(.75,8.52,1.78),f.p(.83,8.52,1.78),f.p(2.42,10.63,3.06),f.p(2.33,10.66,3.06))
    const flag=[[1.21,9.05,2.13],[2.29,10.55,2.99],[2.27,8.65,3.08],[1.21,7.33,2.16]].map(q=>f.p(...q))
    B.quad('solid',0x9b3446,...flag)
    B.tri('solid',0xebe0cd,f.p(1.52,8.62,2.46),f.p(2.07,9.39,2.91),f.p(1.86,8.15,2.75))
  } else {
    const h=13.75
    for(const side of [-1,1]){
      box(B,f,side*1.81,.07,.22,.31,2.52,.52,stone)
      box(B,f,side*1.81,2.38,.28,.43,.19,.54,cream)
    }
    archBand(B,f,0,2.25,1.62,1.91,.59,stone)
    box(B,f,0,3.88,.55,w,.28,1.48,cream)
    for(const side of [-1,1]) {
      box(B,f,side*(w/2-.22),3.68,.46,.30,.31,1.0,stone)
      box(B,f,side*(w/2-.31),4.14,.65,.18,.67,.58,cream)
    }
    box(B,f,0,4.82,1.203,w-.14,.14,.17,cream)
    for(let j=0;j<14;j++)box(B,f,-w/2+.16+j*(w-.32)/13,4.15,1.19,.09,.67,.13,cream)
    panel(B,f,0,4.19,.58,w-.89,h-4.58,'kirk-oriel')
  }
}
function sash(B,H,f,u,y,v,w,h,shutter=false,dark=false){
  const {box,panel}=H
  const flat=()=>{
    box(B,f,u,y-.035,v-.005,w+.085,h+.075,.078,0xb5a795)
    panel(B,f,u,y,v+.047,w,h,'kirk-window')
  }
  if(f.windowOwner)B.opening(f.windowOwner,f,u,y,w,h,dark?'wood':'sash',flat)
  else flat()
  box(B,f,u,y-.072,v+.03,w+.12,.072,.16,0xc9bda2)
  if(shutter)for(const side of [-1,1]){
    const sw=w*(dark?.31:.45),sx=u+side*(w*.5+sw*.5+.047)
    box(B,f,sx,y+.015,v+.035,sw,h-.03,.075,dark?0x3e554e:0xe4e1d4)
    if(dark){
      for(let i=0;i<10;i++)box(B,f,sx,y+.1+i*(h-.22)/10,v+.082,sw*.83,.024,.02,0x65756b)
    }else{
      // The River-facing white shutters are paneled boards with a pierced diamond.
      for(const [base,height] of [[.09,.35],[.52,.36]]){
        box(B,f,sx,y+h*base,v+.080,sw*.79,h*height,.020,0xc6c7bc)
        box(B,f,sx,y+h*base+.029,v+.092,sw*.73,h*height-.059,.018,0xdadbd0)
      }
      const dy=.075,dx=.038,cy=y+h*.70,d=v+.111
      B.quad('solid',0x4a4541,f.p(sx-dx,cy,d),f.p(sx,cy+dy,d),f.p(sx+dx,cy,d),f.p(sx,cy-dy,d))
    }
  }
}
function bench(B,H,f,u,v) {
  const {box}=H
  for(let j=0;j<5;j++)box(B,f,u,.45,v-.25+j*.105,1.81,.045,.08,0x52493a)
  for(let j=0;j<3;j++)box(B,f,u,.63+j*.11,v-.27,1.81,.082,.055,0x52493a)
  for(const side of [-1,1]){
    box(B,f,u+side*.68,.03,v,.09,.42,.47,iron)
    box(B,f,u+side*.68,.43,v-.26,.065,.49,.065,iron)
  }
}
function chapelWindow(B,H,f,u,y,h) {
  const {box}=H,w=1.65,r=w*.5,top=y+h-r
  box(B,f,u,y,.18,w,h-r,.12,0x49524d)
  for(let j=0;j<12;j++){
    const a=j*Math.PI/12,b=(j+1)*Math.PI/12
    B.tri('solid',0x65716b,f.p(u,top,.24),f.p(u+r*Math.cos(a),top+r*Math.sin(a),.24),f.p(u+r*Math.cos(b),top+r*Math.sin(b),.24))
  }
  archBand(B,f,u,top,r,r+.14,.27,cream)
  for(const x of [-r,r])box(B,f,u+x,y,.25,.12,h-r,.17,cream)
  for(let j=1;j<4;j++)box(B,f,u-r+j*w/4,y,.27,.036,h-r,.035,cream)
  for(let j=1;j<6;j++)box(B,f,u,y+j*(h-r)/6,.27,w,.045,.035,cream)
  for(let j=1;j<6;j++){
    const a=j*Math.PI/6
    bar(B,f,[u,top],[u+r*Math.cos(a),top+r*Math.sin(a)],.033,cream,.28)
  }
  box(B,f,u,y-.10,.24,w+.34,.13,.27,cream)
}
function shrubRow(B,f,start,end) {
  if(end-start<.55)return
  const sections=Math.max(1,Math.ceil((end-start)/1.9))
  const silhouette=[[-.48,.09],[-.54,.57],[-.40,.91],[-.21,1.04],[.23,1.04],[.43,.90],[.54,.57],[.49,.08]]
  for(let i=0;i<sections;i++){
    const left=start+(end-start)*i/sections,right=start+(end-start)*(i+1)/sections
    const height=x=>.93+.05*Math.sin(x*.82+f.x*.07)
    for(let k=1;k<silhouette.length;k++){
      const [p,y]=silhouette[k-1],[q,z]=silhouette[k]
      B.quad('kirk-hedge',0xdfebb6,f.p(left,y*height(left),1.18+p),f.p(right,y*height(right),1.18+p),
        f.p(right,z*height(right),1.18+q),f.p(left,z*height(left),1.18+q),[left/.88,k*.24],[right/.88,k*.24],[right/.88,(k+1)*.24],[left/.88,(k+1)*.24])
    }
  }
}

function hicksDetails(B,H,f,i,w){
  const {box,panel,roofFace,round}=H
  const painted=0xf1eee2,doorGreen=0x354038
  const service=i===16,street=i===13,gable=i===14,link=[1,3,4,5].includes(i)
  const door=(u)=>{
    box(B,f,u,.12,.11,1.13,2.21,.16,painted)
    box(B,f,u,.18,.23,.90,1.99,.10,doorGreen)
    for(const side of [-1,1]){
      for(const [y,h] of [[.36,.73],[1.27,.52],[1.90,.15]]){
        box(B,f,u+side*.209,y,.288,.31,h,.039,0x526056)
        box(B,f,u+side*.209,y+.045,.315,.24,h-.084,.021,0x3a443e)
      }
    }
    box(B,f,u+.32,1.16,.315,.045,.13,.069,0xa79c7e)
    box(B,f,u,.015,.40,1.32,.11,.59,0xbcb8a9)
  }
  const fence=(a,b,d)=>{
    for(const y of [.28,.75])box(B,f,(a+b)/2,y,d,b-a,.09,.077,painted)
    const n=Math.max(1,Math.round((b-a)/.166))
    for(let j=0;j<=n;j++){
      const x=a+(b-a)*j/n
      box(B,f,x,.045,d+.032,.098,.82,.077,painted)
      roofFace(B,f,x,.864,d+.032,.099,.12,.080,painted)
    }
  }
  if(link){
    // The narrow enclosed connector between the eighteenth-century house and Smith Halls.
    if(i===3||i===5){
      for(let q=0;q<5;q++)sash(B,H,f,w*((q+.5)/5-.5),1.0,.135,1.19,2.09)
      box(B,f,0,4.17,.10,w,.15,.30,painted)
    }
    return
  }
  if(service){
    // Facing the camera on South Street the hatch is left of the dark six-panel service door.
    for(const y of [.93,3.86])for(const u of [-.22,2.07])sash(B,H,f,u,y,.136,.83,1.47,true,true)
    door(-2.67)
    const u=-.56,width=1.87,lo=.34,out=2.07
    for(const side of [-1,1])B.tri('solid',painted,f.p(u+side*width/2,.08,lo),f.p(u+side*width/2,.08,out),f.p(u+side*width/2,.96,lo))
    for(const s of [-1,1]){
      const a=u+s*.015,b=u+s*width/2
      B.quad('solid',0x545b53,f.p(a,.96,lo),f.p(b,.96,lo),f.p(b,.16,out),f.p(a,.16,out))
      B.quad('solid',0x879082,f.p(b,.97,lo),f.p(b-s*.046,.97,lo),f.p(b-s*.046,.17,out),f.p(b,.17,out))
    }
    box(B,f,u,.03,1.29,2.05,.12,1.92,0xb4aea0)
    const pathWidth=1.09
    B.quad('stone',0xb8b3a9,f.p(-2.67-pathWidth/2,.037,.67),f.p(-2.67+pathWidth/2,.037,.67),f.p(-2.67+pathWidth/2,.037,4.28),f.p(-2.67-pathWidth/2,.037,4.28))
  } else {
    const bays=street?5:gable?2:3,upper=.16
    for(let j=0;j<bays;j++){
      const u=w*((j+.5)/bays-.5)
      if(street&&j===2)door(u)
      else sash(B,H,f,u,.96,upper,.92,1.49,true,true)
      sash(B,H,f,u,3.88,upper,.92,1.48,true,true)
    }
    if(gable){
      sash(B,H,f,0,6.57,.16,.79,1.25)
      const near=shifted(f,0,.66)
      shrubRow(B,near,-w*.48,-.82)
      shrubRow(B,near,.19,w*.44)
    }
    if(street){
      for(const side of [-1,1]){
        fence(side<0?-7.28:.62,side<0?-.62:7.23,3.91)
        shrubRow(B,f,side<0?-5.8:1.14,side<0?-1.16:5.66)
        box(B,f,side*.64,.025,3.91,.16,.90,.16,painted)
        roofFace(B,f,side*.64,.925,3.91,.175,.090,.18,painted)
      }
      const marker=4.86
      box(B,f,marker,.016,4.03,.71,.76,.22,0xaaa691,'stone')
      box(B,f,marker,.75,4.03,.66,.12,.22,0xc6c1a9,'stone')
      panel(B,f,marker,.40,4.151,.59,.38,'hicks-marker')
    }
  }
  // Broad cornerboards and horizontal clapboards are continuous across both storeys.
  if(!gable)box(B,f,0,6.03,.08,w,.20,.33,painted)
  for(const side of [-1,1])box(B,f,side*(w/2-.065),.1,.08,.13,5.98,.15,painted)
}

function kirkland(B,H,rows) {
  const {box,panel,roofFace}=H
  for(const row of rows){
    const [id,hole,i,x,z,tx,tz,nx,nz,w,h,tops]=row,f=makeFrame(x,z,tx,tz,nx,nz)
    f.windowOwner=id
    B.select([x,z])
    if(id==='437-9'){hicksDetails(B,H,f,i,w);continue}
    if(id==='437-3'&&i===10){bryanDeanFront(B,H,f,sash);continue}
    if(id==='437-1'&&!hole&&i===9){smithGardenFront(B,H,f,sash);continue}
    if(w<3.05)continue
    const supported=(u,y,span)=>[-span/2,0,span/2].every(du=>{
      const k=Math.round(((u+du)/w+.5)*(tops.length-1))
      return (tops[Math.max(0,Math.min(tops.length-1,k))]||0) > y-.12
    })
    const band=(u,y,width,depth,height,material,color)=>{
      let start=null,end=null
      for(let k=0;k<tops.length;k++){
        const coord=(k/(tops.length-1)-.5)*w
        if(coord>=u-width/2 && coord<=u+width/2 && tops[k]>=y-.15){
          if(start===null)start=coord
          end=coord
        } else if(start!==null){
          if(end-start>.29)box(B,f,(start+end)/2,y,.12,end-start,height,depth,color,material)
          start=null
        }
      }
      if(start!==null && end-start>.29)box(B,f,(start+end)/2,y,.12,end-start,height,depth,color,material)
    }
    const smith=id==='437-1',bryan=id==='437-3'
    const protectedPort=smith?portals.find(port=>{
      const q=[port.p[0],0,port.p[1]]
      return Math.abs(fDepth(f,q))<2.0 && Math.abs(fWidth(f,q))<w/2+1.1 && f.nx*port.n[0]+f.nz*port.n[1]>.90
    }):null
    const holeU=protectedPort?fWidth(f,[protectedPort.p[0],0,protectedPort.p[1]]):0
    const reserved=u=>protectedPort && Math.abs(u-holeU)<protectedPort.w*.52+1.02
    const endGable=smith&&hole===0&&[0,8,18,25].includes(i)
    const bryanEnd=bryan&&[0,10].includes(i)
    const dining=smith&&hole===1&&i===10
    const court=smith&&hole===1&&!dining
    const jfkCenter=court&&[2,3,5].includes(i)
    const courtOffset=court&&i===5?fWidth(f,[portals[2].p[0],0,portals[2].p[1]]):holeU
    const wallH=endGable?11.8:bryanEnd?11.7:jfkCenter?14.705:court&&i<=7?11.73:h
    const floors=dining?2:jfkCenter?4:Math.max(2,Math.min(4,Math.round(wallH/4.2)))
    const spacing=wallH/floors
    const bays=w<4.9?1:Math.max(2,Math.round(w/3.3))
    let steps=[]
    if(court){
      steps=smithCourtBays(B,H,f,i,w,courtOffset,sash,bar)
    }else if(dining){
      for(let j=0;j<11;j++){
        const u=w*((j+.5)/11-.5),door=j===8
        if(door){
          panel(B,f,u,.14,.20,2.0,3.54,'kirk-red-door')
          roofFace(B,f,u,3.70,.22,2.65,.54,.46,cream)
        }else chapelWindow(B,H,f,u,1.10,4.17)
        sash(B,H,f,u,6.29,.17,1.03,1.60)
      }
    } else {
      for(let j=0;j<bays;j++){
        const u=w*((j+.5)/bays-.5)
        if(reserved(u))continue
        for(let k=0;k<floors;k++){
          const winH=Math.min(1.84,spacing*.54),winW=1.14
          const y=spacing*k+Math.max(.50,(spacing-winH)*.50)
          if((endGable||bryanEnd)&&!supported(u,y+winH,winW))continue
          if(bryanEnd && i===10 && j===1 && k===0) {
            panel(B,f,u,.14,.205,2.04,3.56,'kirk-red-door')
          } else sash(B,H,f,u,y,.16,winW,winH,k===0&&(smith||bryan))
        }
      }
    }
    // Courses stop at the open arches; quoins articulate the building corners.
    for(let k=1;k<floors;k++){
      const y=k*spacing,course=court?0x754638:cream
      if(protectedPort){
        const left=holeU-protectedPort.w*.52,right=holeU+protectedPort.w*.52
        if(left>-w/2)box(B,f,(left-w/2)/2,y,.115,left+w/2,.11,.17,course)
        if(right<w/2)box(B,f,(right+w/2)/2,y,.115,w/2-right,.11,.17,course)
      } else band(0,y,w,.16,.105,'solid',dining?0xb2a08b:course)
    }
    if(!endGable&&!bryanEnd && h<16){
      band(0,wallH-.17,w,.36,.16,'solid',cream)
      band(0,wallH-.02,w,.47,.12,'solid',cream)
    }
    if((endGable||bryanEnd)&&w>8){
      for(const side of [-1,1])for(let k=0;k<Math.floor(wallH/.47);k++){
        const width=k%2?.43:.67
        if(supported(side*(w-width)/2,k*.47+.41,width*.5))box(B,f,side*(w-width)/2,k*.47,.10,width,.43,.17,0xc9bea6)
      }
      for(const side of [-1,1])if(supported(side*w*.17,wallH+2.2,.90))sash(B,H,f,side*w*.17,wallH+.6,.19,1.03,1.68)
    }
    if(smith&&hole===1&&w>8){
      const half=w*.5
      const nearWall=[[-half+.2,half-.2]]
      const gaps=protectedPort?[[holeU-2.7,holeU+2.7]]:[]
      gaps.push(...steps)
      if(dining)gaps.push([w*3/11-1.84,w*3/11+1.84])
      gaps.sort((a,b)=>a[0]-b[0])
      for(const [start,end] of nearWall){
        let cursor=start
        for(const [a,b] of gaps){
          if(a>cursor+.6)shrubRow(B,f,cursor,a)
          cursor=Math.max(cursor,b)
        }
        if(end>cursor+.6)shrubRow(B,f,cursor,end)
      }
      if(w>22)for(const side of [-1,1]){
        if(dining && side>0){
          // The seat photographed beside the red doors leaves the stair open.
          bench(B,H,f,w*3/11-3.24,1.73)
        }else bench(B,H,f,side*(w*.27),3.25)
      }
    }
    if(smith && !hole && [26,28,32,34].includes(i) && w>8){
      const fence=2.72
      let start=-w/2,end=w/2
      if(i===28||i===32){
        // These two runs meet the walk leading to the JFK arch. The roof
        // polygon's short bay between them is offset from that walk.
        const gate=frontOf(portals.find(port=>port.kind==='jfk'))
        const center=fWidth(gate,f.p(0,0,fence)),across=f.tx*gate.tx+f.tz*gate.tz
        if(i===28)end=(-1.86-center)/across
        else start=(1.86-center)/across
      }
      const span=end-start,mid=(start+end)/2,count=Math.max(2,Math.round(span/4.8))
      box(B,f,mid,.06,fence,span,.14,.30,sandstone)
      for(const y of [.48,1.39])box(B,f,mid,y,fence,span,.04,.055,iron)
      for(let k=0;k<count;k++)box(B,f,start+k*span/count,.06,fence,.37,1.55,.37,sandstone)
      if(i===28)box(B,f,end,.06,fence,.37,1.55,.37,sandstone)
      const rails=Math.floor(span/.16)
      for(let k=0;k<rails;k++)box(B,f,start+k*span/rails,.18,fence,.025,1.31,.03,iron)
    }
  }
  for(const port of portals)mainPortal(B,H,port)
}

export async function addKirklandLampoon(B,helpers) {
  const url=new URL('../assets/textures/kirkland-walls.json',import.meta.url)
  const response=await fetch(url)
  if(!response.ok)throw Error('Kirkland wall survey could not load')
  kirkland(B,helpers,await response.json())
  addKirklandBoundaries(B,helpers)
  lampoon(B,helpers)
}
