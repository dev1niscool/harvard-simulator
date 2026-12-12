// Dimensions in metres, read against the Harvard Planning elevations and the
// survey wall planes. Sources and inferred sides are listed in research/yard-icons.md.
import {memorialWestPorch} from './memorial-west-porch.js'
import {prepareYardWalls} from './yard-survey-walls.js'
import {box,shaft,archBand,moulding,stairs} from './yard-upgrades.js'

const stone=0xc3bba8, pale=0xe5ddc8, timber=0xe9e6db, bronze=0x494637, brick=0x9d6958
const asset=name=>'../yard-architecture/'+name
const glass=asset('yard-pane'), granite=asset('university-ashlar'), siding=asset('wadsworth-clapboards')
const leaf=asset('wadsworth-leaf')
const layout=(wall,tint,uv)=>({wall,tint,uv,openings:[]})
const bays=(n,span)=>Array.from({length:n},(_,i)=>(i+.5-n/2)*span/n)
const opening=(p,u,y,w,h,extra={})=>p.openings.push({
  u,y,w,h,depth:.235,glass,glassTint:0xadafae,trim:timber,cols:3,rows:4,jamb:.069,...extra
})
const door=(p,u,y,w,h,extra={})=>opening(p,u,y,w,h,{door:true,glass:'solid',glassTint:extra.glass?0xffffff:0x35463e,depth:.27,...extra})
const block=(B,f,u,y,v,w,h,d,c)=>box(B,f.at,u,y,v,w,h,d,c)
function panelledLeaves(B,f,u,y,w,h,count,paint){
  for(const axis of bays(count,w)){
    const dw=w/count
    for(const height of [.21,.53,.80]){
      block(B,f,u+axis,y+h*(height-.09),-.23,dw*.75,h*.18,.032,0x202c27)
      block(B,f,u+axis,y+h*(height-.071),-.202,dw*.66,h*.145,.028,paint)
    }
    block(B,f,u+axis+(axis>0?-.32:.32)*dw,y+h*.43,-.176,.040,.105,.047,0xa38f63)
  }
}
const band=(B,f,y,w=f.len,c=pale,d=.34,h=.16)=>block(B,f,0,y,d*.25,w,h,d,c)
function dentils(B,f,span,height,spacing,width=.15){
  for(const u of bays(Math.round(span/spacing),span))block(B,f,u,height,.17,width,.16,.28,stone)
}
function pilaster(B,f,u,y,h,w,tint=pale){
  block(B,f,u,y,.09,w+.18,.20,.32,stone)
  block(B,f,u,y+.2,.09,w,h-.44,.24,tint)
  block(B,f,u,y+h-.24,.13,w+.16,.17,.35,tint)
  block(B,f,u,y+h-.07,.14,w+.26,.12,.46,pale)
}
function porticoHead(B,f,u,y,w){
  block(B,f,u,y,.17,w,.16,.45,stone)
  block(B,f,u,y+.15,.22,w+.28,.20,.57,pale)
}
function gableLines(B,f,w,y,rise,color=pale,depth=.19,u=0){
  for(const sign of [-1,1])moulding(B,f.at,u+sign*w/2,y,u,y+rise,depth,.15,color)
  block(B,f,u,y-.10,depth,w+.10,.14,.39,color)
}
function brickPilasters(B,f,axes,y,h,width=.35){
  for(const u of axes)block(B,f,u,y,.06,width,h,.17,brick)
}
function fan(B,f,u,y,rx,ry,v,tone,ticks=7){
  for(let i=1;i<ticks;i++){
    const a=Math.PI*i/ticks
    moulding(B,f.at,u+.16*rx*Math.cos(a),y+.16*ry*Math.sin(a),u+rx*Math.cos(a),y+ry*Math.sin(a),v,.035,tone)
  }
}
function sideRail(B,f,u,v0,v1,y0,y1){
  const a=f.at(u,0,v0),b=f.at(u,0,v1),l=Math.hypot(a[0]-b[0],a[2]-b[2])
  const F=(x,y,d)=>f.at(u+d,y,v0+(v1-v0)*x/l)
  moulding(B,F,0,y0,l,y1,0,.066,0x373936)
  for(let i=0;i<5;i++){const t=i/4;box(B,F,t*l,y0*(1-t)+y1*t-.81,0,.053,.81,.053,0x373936)}
}

function holden(f){
  const p=layout('kirk-masonry',0xf0d8cd,[4.4,3.9])
  if(f.bottom>1||f.len<5)return p
  if(Math.abs(f.nx)>.9){
    door(p,0,.21,1.28,2.37,{trim:pale})
    opening(p,0,2.60,1.28,.63,{arch:.59,rows:1,cols:1,glassTint:0xd7d5c1})
    p.decorate=(B,f)=>{
      // The carving in yard-closeup sits just outside this blue tympanum.
      B.tri('solid',0x386781,f.at(-5.19,7.05,.032),f.at(5.19,7.05,.032),f.at(0,10.51,.032))
      gableLines(B,f,11.28,7.00,3.66,timber,.052)
      for(const [y,h,d] of [[6.49,.30,.30],[6.78,.17,.47],[6.94,.11,.60]])band(B,f,y,f.len+.08,timber,d,h)
      for(const u of [-5.02,-3.59,3.59,5.02])pilaster(B,f,u,.14,6.30,.43,brick)
      for(const u of [-.94,.94])pilaster(B,f,u,.21,3.44,.29,pale)
      block(B,f,0,3.17,.085,2.24,.47,.18,pale)
      porticoHead(B,f,0,3.66,2.61)
      panelledLeaves(B,f,0,.21,1.25,2.35,1,0x2b322e)
      for(const u of bays(7,2.4))block(B,f,u,3.57,.24,.10,.16,.23,pale)
      if(f.nx>0){
        // The winter front shows a blind, pale tympanum and small dark plaque.
        block(B,f,0,2.59,-.035,1.28,.63,.053,0xd2cbaf)
        block(B,f,1.44,1.42,.052,.24,.39,.093,bronze)
        for(const u of [-.94,.94])for(const offset of [-.08,0,.08])block(B,f,u+offset,.47,.226,.026,2.66,.035,stone)
      }else fan(B,f,0,2.63,.60,.54,-.11,stone,6)
      archBand(B,f.at,0,2.61,.090,.65,.62,.105,.16,pale)
      stairs(B,f.at,2.42,2,.108,.10)
    }
  }else{
    for(const u of bays(3,f.len*.91))opening(p,u,1.31,1.37,4.50,{arch:.68,cols:3,rows:7})
    p.decorate=(B,f)=>{
      for(const u of bays(3,f.len*.91)){
        archBand(B,f.at,u,5.125,.10,.70,.71,.13,.14,0xb78b76)
        fan(B,f,u,5.13,.63,.60,-.135,pale,5)
        block(B,f,u,1.19,.07,1.62,.12,.24,stone)
      }
      for(const u of [-.475,-.151,.151,.475])pilaster(B,f,u*f.len,.12,6.35,.36,brick)
      band(B,f,6.52,f.len,timber,.43,.23)
    }
  }
  return p
}

function lehman(f){
  const p=layout('kirk-masonry',0xf0d4ca,[4.6,4.15])
  if(f.bottom>1||f.len<3)return p
  const front=f.nx>.78&&f.nz<-.43&&f.len>30
  const central=front||f.len>20
  const xs=front?[-17.15,-14.60,-12.05,-8.85,-5.53,-3.00,0,3.00,5.53,8.85,12.05,14.60,17.15]:bays(central?7:Math.max(2,Math.round(f.len/4)),f.len*.91)
  for(const u of xs){
    const centralOpening=central&&Math.abs(u)<.01
    const arch=central&&Math.abs(u)<10
    if(centralOpening)door(p,u,1.94,1.82,2.76)
    else if(arch)opening(p,u,4.13,1.53,4.12,{arch:.76,cols:3,rows:6})
    else{
      opening(p,u,3.12,1.36,2.46)
      opening(p,u,6.94,1.36,2.07)
    }
    opening(p,u,10.72,1.37,1.50,{rows:3})
    if(!centralOpening)opening(p,u,.48,1.15,.90,{cols:3,rows:2,glassTint:0x696f70})
  }
  if(central){
    opening(p,0,4.75,1.86,.83,{cols:4,rows:2})
    if(f.top>16)opening(p,0,14.44,3.63,1.19,{arch:1.15,cols:7,rows:2,trim:stone})
  }
  p.decorate=(B,f)=>{
    // The continuous plinth is coursed limestone with individual basement lights.
    for(const y of [.27,1.27,1.67,1.90])band(B,f,y,f.len,stone,.20,.083)
    band(B,f,12.82,f.len,pale,.43,.20);band(B,f,13.11,f.len,pale,.61,.18)
    if(!central)return
    for(const u of (front?[-10.76,-7.23,7.23,10.76]:[-f.len*.41,-f.len*.29,f.len*.29,f.len*.41]))pilaster(B,f,u,2.02,10.66,.60)
    if(f.top>16){
      if(front){
        // The survey only spans 16.5 m at the base of the gable. The photographed
        // pediment reaches the outermost pair of stone pilasters.
        for(const sign of [-1,1])B.tri('kirk-masonry',p.tint,f.at(sign*11.40,13.25,.03),f.at(sign*7.92,13.25,.03),f.at(.06,17.06,.03),[sign*11.40/4.6,13.25/4.15],[sign*7.92/4.6,13.25/4.15],[0,17.06/4.15])
      }
      gableLines(B,f,front?22.80:22.4,13.25,f.top-13.25);fan(B,f,0,14.47,1.72,1.06,-.15,pale,11)}
    for(const u of [-1.24,1.24])pilaster(B,f,u,1.89,4.02,.28)
    porticoHead(B,f,0,5.92,3.06)
    panelledLeaves(B,f,0,1.94,1.82,2.76,2,0x3d4a42)
    // The broken scroll pediment curls inwards around a central stone finial.
    for(const sign of [-1,1]){
      const path=[[1.66,6.27],[1.36,6.38],[1.03,6.66],[.85,6.91],[.59,7.02],[.38,6.92],[.40,6.72],[.55,6.69]]
      for(let i=1;i<path.length;i++)moulding(B,f.at,sign*path[i-1][0],path[i-1][1],sign*path[i][0],path[i][1],.25,.17,pale)
    }
    shaft(B,f.at,0,.25,6.24,.65,.19,pale)
    stairs(B,f.at,3.70,11,.174,.16)
    for(const u of [-1.71,1.71])sideRail(B,f,u,.2,3.31,2.81,.98)
  }
  return p
}

function phillips(f){
  const p=layout('kirk-masonry',0xf3ddd2,[4.6,4.1])
  if(f.bottom>1||f.len<3)return p
  const front=f.nz>.9,n=f.len>20?9:4
  const xs=front?[-9.62,-7.07,-4.52,0,4.52,7.07,9.62]:bays(n,f.len*.94)
  for(const u of xs){
    if(front&&u===0){
      door(p,0,.55,1.46,2.78)
      opening(p,0,5.03,1.39,2.96,{arch:.695,rows:5})
      for(const sign of [-1,1])opening(p,sign*1.00,5.03,.39,1.90,{cols:1,rows:3})
    }else{
      opening(p,u,.99,1.33,2.89,{arch:.665,cols:3,rows:5})
      opening(p,u,5.84,1.32,2.09)
    }
  }
  const attic=front?[...xs.filter(x=>x!==0),-1.94,0,1.94]:xs
  for(const u of attic)opening(p,u,10.14,1.37,2.17)
  p.decorate=(B,f)=>{
    band(B,f,.31,f.len,stone,.20);band(B,f,4.67,f.len,pale,.19,.19)
    band(B,f,12.99,f.len,pale,.48,.19);dentils(B,f,f.len,13.18,.54,.23);band(B,f,13.36,f.len+.20,timber,.72,.24)
    if(!front)return
    for(const u of [-9.62,-7.07,-4.52,4.52,7.07,9.62]){
      archBand(B,f.at,u,3.21,.079,.73,.74,.18,.14,brick)
      fan(B,f,u,3.22,.59,.57,-.14,timber,5)
      block(B,f,u,7.96,.10,1.66,.14,.25,pale)
    }
    for(const u of [-1.01,1.01]){
      shaft(B,f.at,u,.40,.61,2.65,.15,pale)
      block(B,f,u,.49,.41,.43,.21,.43,stone)
      block(B,f,u,3.19,.39,.43,.22,.43,pale)
    }
    porticoHead(B,f,0,3.42,2.79)
    block(B,f,0,3.73,.34,3.26,.43,.85,stone)
    block(B,f,0,4.16,.39,3.45,.13,.99,pale)
    for(const s of [-1,1]){
      block(B,f,s*.866,.62,-.043,.185,2.68,.11,0x56605d)
      for(let i=0;i<7;i++)block(B,f,s*.866,.65+i*.37,.03,.188,.047,.045,timber)
    }
    panelledLeaves(B,f,0,.55,1.46,2.78,1,0x42554a)
    block(B,f,0,2.08,-.158,.15,.15,.044,0xae9857)
    stairs(B,f.at,3.13,4,.134,.22)
    for(const sign of [-1,1])pilaster(B,f,sign*1.31,4.89,2.15,.17)
    archBand(B,f.at,0,7.27,.11,.73,.72,.13,.17,pale)
    archBand(B,f.at,0,6.74,.073,2.15,2.04,.11,.12,brick)
    block(B,f,0,8.79,.12,.36,.33,.26,pale)
    gableLines(B,f,7.66,13.55,2.23)
    // The survey records a flat centre cornice. Infill the masonry of the projecting gable.
    B.tri('kirk-masonry',0xf3ddd2,f.at(-3.72,13.56,.026),f.at(3.72,13.56,.026),f.at(0,15.70,.026),[0,0],[1.6,0],[.8,.52])
    dentils(B,f,7.4,13.35,.48,.20)
    oculus(B,f,0,14.31,.53,.35)
    for(const side of [-1,1]){
      for(let i=0;i<8;i++)block(B,f,side*(i+.55)*.44,15.43-(i+.55)*.257,.10,.184,.133,.21,pale)
      block(B,f,side*3.31,.44,.067,.122,12.49,.17,0x4d4d44)
      block(B,f,side*3.31,12.54,.072,.275,.41,.22,bronze)
    }
  }
  return p
}

function shutters(B,f,u,y,w,h,closed=false){
  // A shutter leaf is half the sash width. The blind slats overlap and have a
  // sloped outward face, so the black shutters read in direct sunlight.
  for(const side of [-1,1]){
    const width=w*.48,x=u+side*(closed?w*.245:w*.75+.052),v=.075
    block(B,f,x,y,v,width,h,.083,0x353c39)
    for(const sign of [-1,1])block(B,f,x+sign*(width/2-.035),y,.133,.057,h,.052,0x444841)
    for(let yy=y+.12;yy<y+h-.04;yy+=.112){
      const left=x-width/2+.055,right=x+width/2-.055
      B.quad('solid',0x414641,f.at(left,yy,.141),f.at(right,yy,.141),f.at(right,yy+.062,.113),f.at(left,yy+.062,.113))
    }
  }
}
function wadsworth(f){
  // City mesh 318-28 also contains Wigglesworth J–K. The eight dormers and
  // third chimney east of the five-bay wooden house belong to that brick range.
  const dormRange=f.x>-81.6 && f.z>-262
  const masonryChimney=f.bottom>9.95
  const p=dormRange||masonryChimney?layout('kirk-masonry',0xf1d9d1,[4.75,4.1]):layout(siding,0xfff7e0,[1.38,1.08])
  if(masonryChimney)return p
  if(f.bottom>5.9){
    if(f.len<1.65&&Math.abs(f.nz)>.82&&f.top-f.bottom>1.19){
      opening(p,0,f.bottom+.10,f.len*.77,Math.min(1.36,f.top-f.bottom-.20),{depth:.13,cols:2,rows:3})
      p.decorate=(B,f)=>band(B,f,f.top-.05,f.len+.09,timber,.20,.10)
    }
    return p
  }
  const frontRoof=f.x< -91&&f.x>-95&&f.z>-254.6&&f.z<-251.9&&f.len<3&&f.top<4.3
  if(frontRoof){
    // Remove the survey cap in the porch opening. Its triangular gable remains.
    p.openings.push({u:0,y:-.02,w:f.len+.08,h:3.485,open:true})
    if(f.len>2.5)p.decorate=(B,f)=>{
      for(const u of [-1.06,1.06]){
        shaft(B,f.at,u,.00,.22,2.75,.155,pale)
        block(B,f,u,.14,0,.44,.18,.43,stone);block(B,f,u,2.94,0,.43,.18,.43,pale)
      }
      porticoHead(B,f,0,3.11,2.76)
      gableLines(B,f,2.88,3.47,.74,timber,.08)
      stairs(B,f.at,2.58,2,.105,.08)
      // Front porch has no back wall in the fused City mesh.
      const F=f.at
      B.quad(siding,0xfff7e0,F(-1.43,.02,-.69),F(1.43,.02,-.69),F(1.43,3.5,-.69),F(-1.43,3.5,-.69),[0,0],[2.1,0],[2.1,3.2],[0,3.2])
      B.tri(siding,0xfff7e0,F(-1.43,3.5,-.69),F(1.43,3.5,-.69),F(0,4.20,-.69),[0,3.2],[2.1,3.2],[1.05,3.8])
      B.quad(leaf,0xffffff,F(-.62,.22,-.668),F(.62,.22,-.668),F(.62,2.85,-.668),F(-.62,2.85,-.668))
      for(const u of [-.72,.72])block(B,f,u,.20,-.57,.17,2.83,.22,pale)
      block(B,f,0,2.83,-.55,1.65,.19,.29,pale)
    }
    return p
  }
  if(f.len<2.2)return p
  const principal=!dormRange&&f.nz>.9&&f.len>13&&f.len<16
  const longBrick=dormRange&&f.len>19
  const count=principal?5:longBrick?8:Math.max(1,Math.round(f.len/(dormRange?3.1:3.6)))
  const axes=bays(count,principal?f.len*.97:f.len*.94)
  const hardware=[]
  for(const [i,u] of axes.entries()){
    const w=principal?1.15:dormRange?1.07:1.03
    for(const [y,h] of [[.67,1.87],[principal?3.86:3.76,1.82]]){
      if(y+h>f.top-.12||!f.contains(u,y+.55))continue
      if(principal&&i===2&&y<2)continue
      if(longBrick&&(i===1||i===6)&&y<2)door(p,u,.13,1.19,2.38)
      else{
        opening(p,u,y,w,h,{depth:.17,cols:3,rows:4})
        if(!dormRange)hardware.push({u,y,w,h,closed:principal&&y<2&&(i===0||i===4)})
      }
    }
  }
  p.decorate=(B,f)=>{
    for(const o of hardware){
      // A pair of closed leaves conceals the outer lower windows in the NPS view.
      if(o.closed)shutters(B,f,o.u,o.y,o.w,o.h,true)
      else shutters(B,f,o.u,o.y,o.w,o.h)
      block(B,f,o.u,o.y+o.h,.09,o.w+.19,.10,.21,timber)
    }
    if(f.len<3)return
    const eave=principal?6.19:dormRange?7.29:Math.min(f.top-.05,6.19)
    band(B,f,eave-.22,f.len+.04,timber,.27,.12);band(B,f,eave-.08,f.len+.17,timber,.43,.15)
    if(principal)for(const u of [-f.len/2+.11,f.len/2-.11])block(B,f,u,.16,.061,.18,5.93,.17,timber)
    if(longBrick)for(const u of [axes[1],axes[6]]){
      for(const sign of [-1,1])pilaster(B,f,u+sign*.73,.13,2.47,.16)
      porticoHead(B,f,u,2.62,1.98);gableLines(B,f,2.14,2.91,.46,timber,.26,u)
    }
  }
  return p
}

// Trim on the measured survey wall. A splayed lintel keeps the end joints
// radiating out from the reveal, unlike a projecting horizontal sill.
function flatArch(B,f,o,height,colour){
  const top=o.y+o.h
  const x=(s,y,d)=>f.at(o.u+s*(o.w*.5+.11*y),top+y*height,d)
  B.quad('solid',colour,x(-1,0,.042),x(1,0,.042),x(1,1,.042),x(-1,1,.042))
  for(const s of [-1,1])B.quad('solid',0xb1aa9b,x(s,0,.042),x(s,1,.042),x(s,1,0),x(s,0,0))
  B.quad('solid',pale,x(-1,1,.042),x(1,1,.042),x(1,1,0),x(-1,1,0))
}
function oculus(B,f,u,y,rx,ry){
  const pos=(i,d,v)=>f.at(u+(rx+d)*Math.cos(i*Math.PI/12),y+(ry+d)*Math.sin(i*Math.PI/12),v)
  for(let i=0;i<24;i++){
    B.tri('solid',0x42504e,f.at(u,y,.072),pos(i,0,.072),pos(i+1,0,.072))
    B.quad('solid',pale,pos(i,0,.138),pos(i+1,0,.138),pos(i+1,.115,.138),pos(i,.115,.138))
    B.quad('solid',stone,pos(i,.115,.138),pos(i+1,.115,.138),pos(i+1,.115,0),pos(i,.115,0))
    if(i%4===0)moulding(B,f.at,u,y,u+rx*Math.cos(i*Math.PI/12),y+ry*Math.sin(i*Math.PI/12),.109,.04,pale)
  }
}
function harvard(f){
  if(f.bottom>12)return null
  const p=layout('kirk-masonry',0xf4d4c8,[4.60,4.1])
  if(f.len<1.8)return p
  const end=Math.abs(f.nx)>.9, south=f.nz>.9
  const centre=south&&Math.abs(f.x+100.6)<.65&&f.bottom<1
  const lowWing=south&&f.top<8,upperWing=south&&!centre&&f.top>10&&f.len<13
  const n=centre?3:end&&f.len<6?1:end?3:south?4:9
  for(const [i,u] of bays(n,f.len*.97).entries()){
    if(!upperWing&&f.bottom<1&&f.contains(u,3.0)){
      if(centre&&i===1)door(p,u,1.26,1.70,3.72,{arch:.83,glass:'university-door'})
      else{
        opening(p,u,2.12,1.35,3.55,{arch:.675,rows:6})
        opening(p,u,.23,1.16,.71,{cols:3,rows:2,glassTint:0x88908c})
      }
    }
    if(!end&&!lowWing&&f.contains(u,9.2)){
      opening(p,u,7.84,1.43,2.52,{cols:3,rows:4})
    }
  }
  p.decorate=(B,f)=>{
    if(f.bottom>1)return
    if(!upperWing){
      band(B,f,1.39,f.len,pale,.25,.16)
      for(const o of p.openings.filter(o=>o.arch&&!o.door)){
        fan(B,f,o.u,o.y+o.h-o.arch,o.w*.46,o.arch*.88,-.13,timber,5)
        block(B,f,o.u,o.y-.085,.085,o.w+.19,.125,.25,pale)
      }
    }
    for(const o of p.openings.filter(o=>o.y>7)){
      flatArch(B,f,o,.21,0xc5bba8)
      block(B,f,o.u,o.y+o.h,.095,o.w+.36,.114,.31,pale)
      block(B,f,o.u,o.y-.13,.09,o.w+.21,.12,.31,stone)
      if(centre){
        block(B,f,o.u,o.y+o.h+.20,.123,.30,.265,.23,pale)
        for(const sign of [-1,1])moulding(B,f.at,o.u+sign*.18,o.y+o.h+.29,
          o.u+sign*.85,o.y+o.h+.22,.146,.076,stone)
      }
    }
    if(centre){
      gableLines(B,f,f.len,11.99,2.58,0xb6a294,.09)
      for(const sign of [-1,1])for(let i=0;i<14;i++){
        const u=sign*(i+.5)*f.len/28
        block(B,f,u,14.23-Math.abs(u)*.482,.113,.11,.14,.18,stone)
      }
    }
    if(upperWing)band(B,f,11.83,f.len,pale,.29,.15)
    if(lowWing||centre){
      const h=lowWing?7.12:7.07
      brickPilasters(B,f,Array.from({length:n+1},(_,i)=>(i/n-.5)*(f.len-.38)),1.65,h-1.77,.34)
    }
  }
  return p
}
function boylston(f){
  // Long glazed roof monitor visible above the pediment in the evening
  // photograph. The city has its own 12.5 m wall above the sloping apron.
  if(f.bottom>20&&f.nz<-.9&&f.len>12&&f.len<13){
    const p=layout('solid',0x625c50,[1,1])
    for(const u of bays(15,f.len-.18))opening(p,u,f.bottom+.14,.728,f.top-f.bottom-.32,
      {depth:.127,cols:1,rows:1,jamb:.034,trim:bronze,glassTint:0xd4d6ce})
    p.decorate=(B,f)=>band(B,f,f.top-.145,f.len+.34,bronze,.43,.16)
    return p
  }
  if(f.bottom>2)return null
  const p=layout(granite,0xbcb7b1,[3.25,2.45]),central=f.nz<-.9&&f.len>12
  const count=central?3:f.nz<-.9?2:f.nz>.9?7:4
  for(const [i,u] of bays(count,f.len).entries()){
    for(const [y,h] of [[1.34,4.66],[7.55,4.21]]){
      const options={arch:1.02,cols:2,rows:2,depth:.32,trim:bronze,jamb:.084,bar:.075,glassTint:0xa8abac}
      if(central&&i===1&&y<5)opening(p,u,y,2.04,h,{...options,door:true})
      else opening(p,u,y,2.04,h,options)
    }
    if(!central||i!==1)opening(p,u,.12,1.48,.66,{cols:2,rows:1,trim:bronze})
  }
  p.decorate=(B,f)=>{
    for(const o of p.openings.filter(o=>o.arch)){
      archBand(B,f.at,o.u,o.y+o.h-o.arch,.098,1.025,1.02,.205,.13,0xbeb9ad)
      block(B,f,o.u,o.y-.09,.09,2.35,.14,.33,stone)
      // The dark meeting rail in the north photograph runs beneath the
      // semicircular fanlight on the ground and second floors.
      block(B,f,o.u,o.y+o.h-o.arch-.07,-.226,o.w-.13,.118,.115,bronze)
      block(B,f,o.u,o.y+o.h-o.arch,-.235,.058,.94,.068,bronze)
      if(o.door){
        for(const sign of [-1,1])block(B,f,o.u+sign*.062,o.y+.07,-.263,.073,2.39,.07,bronze)
        block(B,f,o.u,o.y+2.40,-.253,o.w-.12,.113,.066,bronze)
        for(const sign of [-1,1])block(B,f,o.u+sign*.16,o.y+.96,-.179,.038,.40,.091,0xa78e61)
      }
    }
    for(const [y,h,d] of [[1.1,.15,.26],[6.6,.25,.44],[12.89,.23,.39],[13.21,.26,.60],[13.50,.21,.89]])band(B,f,y,f.len+.08,stone,d,h)
    for(const u of bays(Math.round(f.len/.70), f.len))block(B,f,u,12.93,.19,.21,.31,.44,0x89867d)
    if(central){
      // yard/boylston-hall.webp shows the entire projecting seven-step
      // approach and the raised, alternating blocks of the central pavilion.
      stairs(B,f.at,11.55,7,.19,.26)
      for(const side of [-1,1]){
        const edge=side*5.79
        for(let j=0;j<7;j++)block(B,f,edge,.01,.406+j*.29,.38,1.56-j*.19,.31,0xa9a497)
        sideRail(B,f,side*5.47,.27,2.23,2.22,1.05)
        for(let row=0;row<23;row++){
          const w=row%2?.79:1.09,y=1.35+row*.494
          block(B,f,side*(f.len-w)*.5,y,.034,w,.47,.118,row%2?0xb3afa7:0xbcb9b1)
        }
      }
    }
  }
  return p
}
function university(f){
  if(f.bottom>2)return null
  const p=layout(granite,0xfffcf4,[3.0,2.30]),long=f.len>25
  const axes=bays(long?11:4,f.len)
  for(const [i,u] of axes.entries()){
    if(long&&(f.nx>0?i===5:i===2||i===8))door(p,u,1.39,1.67,3.82,{arch:.82,glass:'university-door',trim:stone})
    else{
      opening(p,u,1.45,1.58,3.05)
      opening(p,u,.13,1.05,.68,{cols:2,rows:2})
    }
    if(long&&Math.abs(i-5)<3)opening(p,u,6.58,1.74,4.56,{arch:.87,cols:4,rows:6})
    else{
      opening(p,u,6.60,1.5,2.55)
      opening(p,u,10.18,1.5,1.14,{rows:2})
    }
  }
  p.decorate=(B,f)=>{
    for(const o of p.openings)if(!o.door&&!o.arch)flatArch(B,f,o,o.y<1?.25:.31,0xd6d2c8)
    for(const o of p.openings.filter(o=>o.door)){
      // The dressed blocks below the voussoirs return into each reveal.
      for(const side of [-1,1]){
        for(let i=0;i<7;i++)block(B,f,o.u+side*1.04,1.40+i*.419,.069,.376,.405,.156,
          i%2?0xc6c1b6:0xcdc9bd)
      }
      panelledLeaves(B,f,o.u,1.41,o.w-.14,2.86,2,0x3d403b)
      fan(B,f,o.u,4.34,.744,.69,-.135,stone,7)
      block(B,f,o.u,4.25,-.189,1.54,.10,.096,stone)
    }
    for(const o of p.openings.filter(o=>!o.door&&o.y>1)){
      block(B,f,o.u,o.y-.085,.085,o.w+.24,.13,.25,stone)
      if(o.arch){
        archBand(B,f.at,o.u,o.y+o.h-o.arch,.076,o.w*.50,o.arch,.12,.12,stone)
        fan(B,f,o.u,o.y+o.h-o.arch,o.w*.46,o.arch*.88,-.14,timber,7)
      }
    }
  }
  return p
}

function widener(f){
  if(f.bottom>1){
    if(f.bottom>17.9&&f.top>22&&f.bottom<19.1&&f.len>12&&f.len<15){
      const attic=layout('kirk-masonry',0xdcc9bd,[4.55,4.05])
      for(const u of bays(3,f.len*.70))if(f.contains(u,21.12))opening(attic,u,20.34,.96,1.38,{cols:2,rows:3,trim:stone})
      attic.decorate=(B,f)=>band(B,f,22.14,f.len+.13,stone,.59,.20)
      return attic
    }
    return null
  }
  const p=layout('kirk-masonry',0xdcc9bd,[4.55,4.05])
  if(f.len<4||f.len>30&&f.nz<-.8)return p
  const gallery=f.len>40
  if(gallery){
    const n=f.nz>.9?11:12,columns=bays(n,f.len*(n/(n-.28))*.93),gap=columns[1]-columns[0]
    for(const u of columns.slice(0,-1).map(u=>u+gap/2)){
      opening(p,u,.92,1.46,2.15,{trim:stone,cols:2,rows:3,glassTint:0x83847c})
      opening(p,u,4.53,1.74,12.09,{trim:bronze,cols:3,rows:12,bar:.040})
      opening(p,u,19.90,1.21,1.62,{trim:stone,cols:2,rows:3})
    }
    p.decorate=(B,f)=>{
      for(const u of columns){
        block(B,f,u,3.94,.17,1.20,.43,1.06,stone)
        block(B,f,u,4.32,.17,1.13,.23,.98,pale)
        shaft(B,f.at,u,.16,4.53,12.23,.46,stone)
        block(B,f,u,16.74,.16,1.10,.32,.92,pale)
        block(B,f,u,17.04,.19,1.29,.24,1.02,stone)
      }
      for(const [y,d,h] of [[.35,.4,.19],[3.53,.55,.26],[3.80,.76,.17],[17.38,.79,.44],[17.87,1.02,.30],[18.55,1.09,.34],[22.19,.82,.27]])band(B,f,y,f.len+.18,stone,d,h)
      dentils(B,f,f.len,18.22,.83,.25)
    }
  }else{
    // The end pavilions have isolated lower windows beneath three attic lights.
    // Widening the lower openings would erase the broad brick cheeks in the 1915 view.
    const lower=f.len<12?[0]:bays(2,f.len*.74)
    for(const u of lower){
      opening(p,u,.71,1.47,2.09,{trim:stone,cols:2,rows:3})
      opening(p,u,5.01,1.64,4.12,{trim:bronze,cols:3,rows:5})
      opening(p,u,12.27,1.86,4.37,{trim:stone,cols:3,rows:5})
    }
    for(const u of bays(3,f.len*.85))if(f.contains(u,20.75))opening(p,u,19.51,1.07,1.50,{trim:stone,cols:2,rows:3,depth:.25})
    p.decorate=(B,f)=>{
      for(const [y,d,h] of [[.31,.39,.21],[3.55,.50,.24],[3.81,.64,.18],[17.56,.62,.30],[18.00,.76,.24],[18.42,.91,.24],[22.13,.71,.26]])if(y+h<f.top&&f.contains(-f.len*.48,y)&&f.contains(f.len*.48,y))band(B,f,y,f.len+.05,stone,d,h)
      for(const s of [-1,1])pilaster(B,f,s*(f.len/2-.29),3.97,13.55,.52,stone)
      dentils(B,f,f.len-.23,18.22,.61,.17)
      for(const u of lower)block(B,f,u,16.66,.11,2.26,.22,.37,pale)
    }
  }
  return p
}

// A recessed plane behind a historic portico gets the same cut jambs and
// divided lights as the surveyed walls. The measured plane here is the eave.
function recessedScreen(B,f,depth,width,lo,hi,openings,wall='kirk-masonry',tint=0xe7d1c4,uv=[4.7,4.1]){
  const a=f.at(-width/2,lo,depth),b=f.at(width/2,lo,depth),c=f.at(width/2,hi,depth),d=f.at(-width/2,hi,depth)
  const draw=prepareYardWalls({},[...a,...b,...c,...a,...c,...d],()=>({wall,tint,uv,openings}))
  draw(B,0);draw(B,9)
}
function westPorch(B,f){
  const {deck:level,back}=memorialWestPorch,w=f.len,ceiling=12.10
  const p=layout('kirk-masonry',0xffffff,[4.75,4])
  for(const u of [-3.96,0,3.96]){
    const central=u===0,width=central?2.13:1.54,spring=central?4.12:3.88,r=width*.5
    door(p,u,level,width,spring-level,{glass:'../monuments/church-blue-door',trim:pale,depth:.17})
    opening(p,u,spring,width,r,{arch:r*.97,rows:1,cols:1,trim:pale})
    opening(p,u,6.67,central?1.73:1.16,2.42,{arch:central?.86:.58,cols:3,rows:4,depth:.21})
    const g={...f,at:(x,y,v=0)=>f.at(x,y,v+back)}
    archBand(B,g.at,u,spring,.10,r,r,.17,.19,pale)
    fan(B,g,u,spring,r*.91,r*.90,-.11,timber,7)
    for(const side of [-1,1])pilaster(B,g,u+side*(r+.18),level,spring-level,.22,stone)
  }
  recessedScreen(B,f,back,w,level,ceiling,p.openings)
  block(B,f,0,0,back/2,w,level,-back+.10,stone)
  block(B,f,0,ceiling,back/2,w+.17,.24,-back+.37,stone)
  for(const u of [-6.62,-2.24,2.24,6.62]){
    shaft(B,f.at,u,-.48,level,10.37,.70,0xe3dfd2)
    block(B,f,u,level,-.48,1.48,.17,1.48,stone)
    block(B,f,u,11.69,-.48,1.61,.39,1.61,pale)
  }
  for(const v of [-2.11,-4.52])for(const u of [-4.48,0,4.48]){
    block(B,f,u,11.95,v,3.72,.15,1.96,pale)
    block(B,f,u,11.86,v,3.32,.09,1.57,stone)
  }
  // The western sanctuary porch carries the single Veritas banner in Wgreaves's 2015 photograph.
  const cloth=(u,y)=>f.at(u,y,-1.58+.11*Math.sin(u*5.4)+.035*Math.cos(y*2.3+u))
  for(let i=0;i<12;i++){
    const u=-1.36+2.72*i/12,v=u+2.72/12
    B.quad('../monuments/church-banner-1',0xffffff,cloth(u,5.81),cloth(v,5.81),cloth(v,10.94),cloth(u,10.94),[i/12,0],[(i+1)/12,0],[(i+1)/12,1],[i/12,1])
  }
  block(B,f,0,10.98,-1.58,3,.067,.083,bronze)
  band(B,f,12.23,w+.24,pale,.61,.33);band(B,f,12.85,w+.52,pale,.82,.23)
  for(const u of bays(15,w-.32))block(B,f,u,12.56,.29,.30,.36,.18,stone)
  B.tri('solid',0xe1ded0,f.at(-w/2,13.18,.031),f.at(w/2,13.18,.031),f.at(0,17.70,.031))
  gableLines(B,f,w+.24,13.12,4.65,pale,.14)
  stairs(B,f.at,w+.33,9,.15,.00)
  sideRail(B,f,0,.28,2.44,2.19,.95)
}
function church(f){
  if(f.bottom>13)return null
  const p=layout('kirk-masonry',0xecd4c8,[4.8,4.2])
  if(Math.abs(f.x-48.25)<.9&&f.nx<-.90&&f.len>14){
    p.openings.push({u:0,y:1.29,w:f.len+.06,h:10.83,open:true})
    p.decorate=westPorch
    return p
  }
  if(f.x<55&&Math.abs(f.nz)>.90&&f.len<8){
    p.openings.push({u:0,y:1.29,w:f.len+.07,h:10.83,open:true})
    return p
  }
  // The individually curved south nave sash and Appleton tablet stand on
  // the two wings of the south porch. Their own meshes provide the glazing.
  if(f.nz>.9&&f.len>14&&f.len<16){
    for(const u of [-4.94,0,4.94])p.openings.push({u,y:2.02,w:2.04,h:4.78,arch:1.02,open:true})
    return p
  }
  if(f.nz>.9&&f.x>99||f.nz>.9&&f.len>16||Math.abs(f.nx)>.9&&f.len>8&&f.len<11&&f.x>63&&f.x<84)return p
  // The north range is largely concealed in the Yard-facing views. Use the
  // structural rhythm of the south nave, separated by its central entry.
  if(f.len>27){
    const xs=bays(9,f.len*.95)
    for(const u of xs)if(Math.abs(u)<.01)door(p,u,.32,1.62,3.09,{arch:.7})
      else opening(p,u,2.04,2.05,4.77,{arch:1.025,cols:4,rows:7})
  }else if(f.len>6&&f.x>100){
    for(const u of bays(f.len>14?3:2,f.len*.75))opening(p,u,2.05,1.72,4.70,{arch:.86,cols:4,rows:6})
  }
  if(p.openings.length)p.decorate=(B,f)=>{
    band(B,f,11.84,f.len,pale,.41,.21);band(B,f,12.14,f.len+.18,pale,.69,.18)
    for(const o of p.openings.filter(o=>!o.door)){
      const spring=o.y+o.h-o.arch
      archBand(B,f.at,o.u,spring,.106,o.w/2,o.arch,.12,.14,pale)
      fan(B,f,o.u,spring,o.w*.46,o.arch*.9,-.145,timber,6)
    }
  }
  return p
}

const icons={
  '318-3':holden,'318-4':phillips,'318-13':church,'318-14':harvard,'318-16':university,
  '318-24':widener,'318-25':lehman,'318-28':wadsworth,'318-29':boylston
}
export function iconYardFace(building,face){
  const p=icons[building.id]?.(face)
  if(!p)return null
  const height={'318-14':1.36,'318-24':3.54,'318-25':1.89}[building.id]
  if(!height||face.bottom>0.10||face.len<4||!p.openings.some(o=>o.y<height))return p
  if(![-.49,0,.49].every(frac=>face.contains(frac*face.len,.20)))return p
  const basement=p.openings.filter(o=>o.y+o.h<=height+.015)
  const decorate=p.decorate
  p.openings=p.openings.filter(o=>!basement.includes(o))
  p.openings.push({u:0,y:-.02,w:face.len+.02,h:height+.02,open:true})
  p.decorate=(B,f)=>{
    recessedScreen(B,f,0,f.len,0,height,basement,granite,building.id==='318-14'?0xd1c9b7:0xfff3e3,[2.70,2.04])
    decorate?.(B,f)
  }
  return p
}
