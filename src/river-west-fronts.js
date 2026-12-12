import { createElevationBatch, elevationFrame } from './house-upgrades.js'
import {courtSash,eliotBay,eliotLantern,goreBays} from './river-court-trim.js'

const atlasRoot = new URL('../assets/river-west-fronts/', import.meta.url)
const brick = '../houses/eliot-brick'
const smithBrick = '../textures/kirk-masonry'
const cream = 0xe5ddca
const limestone = 0xc7bfb0
const iron = 0x32332e
const white = 0xffffff

// Each photograph atlas has four columns and two rows. Guard texels at the
// edges of each cell prevent a neighboring detail from bleeding into the sash.
function atlasUV(slot, x, y) {
  return [(slot % 4 + .012 + x * .976) / 4, 1 - (Math.floor(slot / 4) + .009 + (1-y) * .982) / 2]
}

function photograph(B,f,source,u,y,d,w,h,slot) {
  const p=(x,v)=>f.at(u+(x-.5)*w,y+h*v,d)
  for(const tri of [[[0,0],[1,0],[1,1]],[[0,0],[1,1],[0,1]]]) {
    B.tri(source,white,tri.map(([x,v])=>p(x,v)),tri.map(([x,v])=>atlasUV(slot,x,v)))
  }
}

function surface(B,f,material,color,d,pts) {
  const xyz=pts.map(([x,y])=>f.at(x,y,d))
  const uv=pts.map(([x,y])=>[x/1.85,y/1.39])
  for(let i=1;i<pts.length-1;i++)B.tri(material,color,[xyz[0],xyz[i],xyz[i+1]],[uv[0],uv[i],uv[i+1]])
}

function strip(B,f,mat,tint,d,x1,y1,x2,y2) {
  if(x2-x1>.001&&y2-y1>.001)surface(B,f,mat,tint,d,[[x1,y1],[x2,y1],[x2,y2],[x1,y2]])
}

function staircase(B,f,u,y,d,w,rise,run,count,color) {
  for(let i=0;i<count;i++){
    const step=d+(count-i-.5)*run
    B.block(f,u,y,step,w,rise*(i+1),run+.015,color)
    B.block(f,u,y+rise*(i+1)-.037,step+.025,w+.026,.048,run+.055,0xc2bbad)
  }
}

function turned(B,f,u,d,profile,color,sides=12) {
  for(let i=1;i<profile.length;i++){
    const [y,r]=profile[i-1],[next,r2]=profile[i]
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides,b=2*Math.PI*(j+1)/sides
      const pt=(t,y,r)=>f.at(u+Math.cos(t)*r,y,d+Math.sin(t)*r)
      B.quad('solid',color,pt(a,y,r),pt(b,y,r),pt(b,next,r2),pt(a,next,r2))
    }
  }
}

function rail(B,f,x1,x2,y,d,h,spacing,color) {
  const mid=(x1+x2)/2,w=x2-x1
  B.block(f,mid,y,d,w,.105,.30,color)
  B.block(f,mid,y+h-.11,d,w+.055,.125,.34,color)
  const n=Math.max(2,Math.round(w/spacing))
  B.fine(()=>{
    for(let i=0;i<n;i++){
      const u=x1+w*(i+.5)/n
      turned(B,f,u,d,[[y+.09,.071],[y+h*.26,.093],[y+h*.41,.055],[y+h*.62,.102],[y+h*.80,.066],[y+h-.08,.076]],color,8)
    }
  })
  // Keep solid balustrade uprights between the continuous rails in distant views.
  B.distant(()=>{
    for(let i=1;i<n;i+=3)B.block(f,x1+w*(i+.5)/n,y+.09,d,.13,h-.17,.13,color)
  })
  for(const u of [x1,x2]){
    B.block(f,u,y,d,.27,h,.33,color)
    B.block(f,u,y+h-.10,d,.33,.13,.39,color)
  }
}

function lantern(B,f,u,y,d,scale=1) {
  const r=.125*scale,center=d+.285*scale
  B.block(f,u,y+.1*scale,d,.16*scale,.52*scale,.085,iron)
  B.block(f,u,y+.53*scale,d+.14*scale,.041,.044,.30*scale,iron)
  turned(B,f,u,center,[[y,.027],[y+.13*scale,r*.64],[y+.46*scale,r],[y+.53*scale,r*.78]],0xc9b786,6)
  for(const [level,rad] of [[.1,r*.72],[.47,r*1.12]])turned(B,f,u,center,[[y+level*scale,rad],[y+(level+.048)*scale,rad]],iron,6)
  turned(B,f,u,center,[[y+.50*scale,r*1.15],[y+.60*scale,r*.55],[y+.65*scale,.027]],iron,6)
  for(let j=0;j<6;j++) {
    const t=j*Math.PI/3
    B.block(f,u+Math.cos(t)*r*.83,y+.13*scale,center+Math.sin(t)*r*.83,.021,.34*scale,.021,iron)
  }
}

function pediment(B,f,u,y,d,w,rise,color) {
  const l=u-w/2,r=u+w/2
  B.tri('solid',color,[f.at(l,y,d),f.at(r,y,d),f.at(u,y+rise,d)])
  for(const side of [-1,1]){
    const edge=u+side*w/2
    B.quad('solid',cream,f.at(edge,y+.045,d+.06),f.at(u,y+rise+.045,d+.06),f.at(u,y+rise+.045,d-.25),f.at(edge,y+.045,d-.25))
    B.quad('solid',cream,f.at(edge,y-.048,d+.06),f.at(u,y+rise-.048,d+.06),f.at(u,y+rise+.045,d+.06),f.at(edge,y+.045,d+.06))
  }
  B.block(f,u,y-.11,d-.065,w+.09,.12,.43,cream)
}

function courtGable(B,f,source,u,y,d,w,rise,slot) {
  pediment(B,f,u,y,d,w,rise,limestone)
  B.tri(source,white,[f.at(u-w*.477,y+.10,d+.072),f.at(u+w*.477,y+.10,d+.072),f.at(u,y+rise-.12,d+.072)],
    [atlasUV(slot,.022,.03),atlasUV(slot,.978,.03),atlasUV(slot,.5,.968)])
  for(let x=-w*.46;x<w*.46;x+=.29)B.block(f,u+x,y-.16,d+.007,.14,.14,.25,cream)
}

function carvedOval(B,f,u) {
  const y=13.80,w=1.34,h=1.33,rx=.56,ry=.93
  const uv=(x,v)=>atlasUV(3,.50+x/(2*w),.50+v/(2*h))
  const draw=(verts)=>B.tri('gore',white,verts.map(([x,v,d])=>f.at(u+x,y+v,d)),verts.map(([x,v])=>uv(x,v)))
  const ring=(t)=>{
    const x=Math.cos(t),v=Math.sin(t),edge=Math.min(w/Math.abs(x||.0001),h/Math.abs(v||.0001))
    return {edge:[x*edge,v*edge,.81],lip:[x*rx,v*ry,.81],pane:[x*rx,v*ry,.574]}
  }
  // Include the rectangular corners in the fan. The garland surrounds the
  // opening on the projecting face; the same photograph continues onto the
  // recessed sash without repeating the ornament on the glass.
  const corner=Math.atan2(h,w)
  const angles=[...Array.from({length:48},(_,i)=>2*Math.PI*i/48),corner,Math.PI-corner,Math.PI+corner,2*Math.PI-corner,2*Math.PI].sort((a,b)=>a-b)
  for(let i=1;i<angles.length;i++){
    const a=ring(angles[i-1]),b=ring(angles[i])
    draw([a.lip,a.edge,b.edge]);draw([a.lip,b.edge,b.lip]);draw([[0,0,.574],a.pane,b.pane])
    B.quad('solid',0x8d8474,f.at(u+a.lip[0],y+a.lip[1],.81),f.at(u+b.lip[0],y+b.lip[1],.81),f.at(u+b.pane[0],y+b.pane[1],.574),f.at(u+a.pane[0],y+a.pane[1],.574))
  }
}

// Lay the masonry as connected strips around the openings. A fanlight uses
// its own curved soffit. The glass, reveal, casing and sill occupy separate planes.
function storey(B,f,source,wall,options,windows) {
  const {left,right,bottom,top,depth,material,color}=wall
  let previous=left
  for(const win of windows){
    const {u,base,w,h,arch=0,slot}=win
    const l=u-w/2,r=u+w/2,spring=base+h-arch
    const glaze=depth-(win.recess??.20),front=depth+.047
    strip(B,f,material,color,depth,previous,bottom,l,top)
    strip(B,f,material,color,depth,l,bottom,r,base)
    strip(B,f,material,color,depth,l,base+h,r,top)
    const paneUV=([x,y])=>atlasUV(slot,(x-l)/w,(y-base)/h)
    const triangle=(a,b,c)=>B.tri(source,white,[a,b,c].map(([x,y])=>f.at(x,y,glaze)),[a,b,c].map(paneUV))
    triangle([l,base],[r,base],[r,spring]);triangle([l,base],[r,spring],[l,spring])
    const inset=options.trim??cream,returnColor=options.reveal??0x958d7f,trim=win.trim??.083
    const rim=(x1,y1,x2,y2)=>B.quad('solid',returnColor,f.at(x1,y1,front),f.at(x2,y2,front),f.at(x2,y2,glaze),f.at(x1,y1,glaze))
    rim(l,base,l,spring);rim(r,spring,r,base);rim(r,base,l,base)
    for(const x of [l-trim/2,r+trim/2])B.block(f,x,base,depth+.035,trim,spring-base,.13,inset)
    if(arch){
      for(let j=0;j<18;j++){
        const point=(k,widen=0)=>{const a=k*Math.PI/18;return [u+(w/2+widen)*Math.cos(a),spring+(arch+widen)*Math.sin(a)]}
        const a=point(j),b=point(j+1)
        triangle([u,spring],a,b);rim(...a,...b)
        surface(B,f,material,color,depth,[a,[a[0],base+h],[b[0],base+h],b])
        surface(B,f,'solid',inset,front,[a,point(j,trim),point(j+1,trim),b])
      }
    }else{
      rim(l,base+h,r,base+h)
      B.block(f,u,base+h,depth+.037,w+trim*2,trim,.15,inset)
    }
    B.block(f,u,base-.11,depth+.045,w+trim*2+.12,.115,.33,options.sill??limestone)
    previous=r
  }
  strip(B,f,material,color,depth,previous,bottom,right,top)
}

// Dunster's court photograph shows three linked balconies between two
// isolated ones. The heads have red voussoirs with pale imposts and keys.
function dunsterArch(B,f,u) {
  const spring=8.23
  const arc=(angle,r,d)=>f.at(u+Math.cos(angle)*r,spring+Math.sin(angle)*r,d)
  for(const side of [-1,1]){
    B.block(f,u+side*1.24,spring-.14,7.54,.36,.31,.18,limestone)
    B.block(f,u+side*1.24,spring+.14,7.57,.40,.052,.20,cream)
  }
  B.fine(()=>{
    for(let i=0;i<23;i++){
      const key=i===11, d=key?7.70:7.485, r=key?1.64:1.37
      const a=i*Math.PI/23+(key?-.056:.004),b=(i+1)*Math.PI/23+(key?.056:-.004)
      B.quad('solid',key?cream:[0x925141,0x884a3e,0x995746][i%3],
        arc(a,1.08,d),arc(b,1.08,d),arc(b,r,d),arc(a,r,d))
      if(key)for(const angle of [a,b])B.quad('solid',limestone,
        arc(angle,1.08,7.46),arc(angle,r,7.46),arc(angle,r,d),arc(angle,1.08,d))
      if(key)for(const radius of [1.08,r])B.quad('solid',limestone,
        arc(a,radius,7.46),arc(b,radius,7.46),arc(b,radius,d),arc(a,radius,d))
    }
    // The photograph still supplies the reflected panes. Set the painted
    // sash forward of the pane, behind the existing curved stone return.
    for(const offset of [-.655,-.287,.293,.655]){
      B.block(f,u+offset,4.54,7.302,.035,3.69,.067,cream)
    }
    for(const y of [5.08,5.69,6.31,6.88,7.46,8.18]){
      B.block(f,u,y,7.31,1.98,.044,.065,cream)
    }
    for(const radius of [.18,.56,.92])for(let i=0;i<16;i++){
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16
      B.quad('solid',cream,arc(a,radius-.018,7.34),arc(a,radius+.018,7.34),
             arc(b,radius+.018,7.34),arc(b,radius-.018,7.34))
    }
    for(const spoke of [1,2,4,5]){
      const angle=spoke*Math.PI/6,c=Math.cos(angle),s=Math.sin(angle)
      const pt=(r,t)=>f.at(u+r*c-t*s,spring+r*s+t*c,7.33)
      B.quad('solid',cream,pt(.18,.018),pt(.18,-.018),pt(.92,-.018),pt(.92,.018))
    }
  })
  B.distant(()=>B.block(f,u,9.27,7.52,.28,.54,.23,limestone))
}

function dunster(B) {
  const f=elevationFrame(86.91,254.68,-.914,.406)
  const centers=[-8.34,-3.42,0,3.42,8.34]
  const store=(bottom,top,material,color,windows)=>storey(B,f,'dunster',{left:-11.34,right:11.43,bottom,top,depth:7.46,material,color},{},windows)
  store(.04,4.07,'solid',0xc6c2b6,centers.map(u=>({u,base:.81,w:1.65,h:2.17,slot:1})))
  store(4.07,10.36,brick,0xcfb4a8,centers.map(u=>({u,base:4.54,w:1.98,h:4.68,arch:.99,slot:0})))
  for(const [bottom,top,base,h,slot] of [[10.36,14.03,10.96,2.30,2],[14.03,16.76,14.52,1.63,5]]){
    store(bottom,top,brick,0xcfb4a8,centers.map(u=>({u,base,w:1.64,h,slot})))
    for(const u of centers)courtSash(B,f,u,base,7.26,1.64,h,4,slot===2?6:4)
  }
  for(const u of centers){
    courtSash(B,f,u,.81,7.26,1.65,2.17,4,6)
    for(const dx of [-1.14,1.14]){
      B.block(f,u+dx,.23,7.52,.25,2.98,.44,0xb2ab9b)
      B.block(f,u+dx,2.95,7.57,.43,.31,.49,limestone)
      B.block(f,u+dx,3.18,7.60,.49,.15,.65,cream)
      B.fine(()=>{
        for(let i=0;i<5;i++)B.block(f,u+dx,2.65+i*.084,7.795+i*.03,.21+.037*i,.076,.16+.052*i,0xb6ad9c)
      })
    }
    B.block(f,u,3.35,7.68,2.82,.20,.70,limestone)
    B.block(f,u,3.53,7.72,2.92,.09,.76,cream)
    rail(B,f,u-1.29,u+1.29,3.62,7.95,.73,.251,limestone)
    dunsterArch(B,f,u)
  }
  for(const u of [-1.71,1.71]){
    B.block(f,u,3.35,7.68,.65,.20,.70,limestone)
    B.block(f,u,3.55,7.72,.61,.07,.76,cream)
    B.block(f,u,3.62,7.95,.63,.73,.29,limestone)
    B.block(f,u,4.24,7.95,.54,.125,.34,cream)
  }
  B.fine(()=>{
    // Projecting modillions and the two dark rain leaders in the court view.
    for(let k=-24;k<=24;k++)B.block(f,k*.457,16.50,7.63,.14,.15,.32,cream)
    for(const y of [10.59,13.66])for(const [x,w] of [[-8.34,4.12],[0,10.62],[8.34,4.12]]){
      B.block(f,x,y,7.483,w,.103,.094,0x8d4d3c)
    }
    for(const u of [-10.45,10.45]){
      B.block(f,u,.12,7.57,.105,16.47,.13,0x4c534c)
      for(const y of [1.4,4.05,7.5,10.4,13.9,16.4])B.block(f,u,y,7.58,.15,.072,.16,iron)
    }
  })
  B.block(f,0,16.64,7.58,22.81,.135,.60,cream)
  for(const side of [-1,1])lantern(B,f,side*5.99,2.42,7.51,1.32)
  B.block(f,0,.026,8.83,21.94,.045,2.82,0xa77b66)
  // Separate, forward-standing end pavilions form the inner court. Each
  // measured gable has its own depth and its circular stair sash.
  for(const [u,depth,width,apex] of [[-15.94,18.22,9.79,17.80],[17.11,17.65,10.02,17.70]]){
    courtGable(B,f,'dunster',u,14.01,depth,width,apex-14.01,6)
    B.block(f,u,13.82,depth+.005,width+.21,.17,.45,cream)
    const count=3
    for(const [bottom,top,base,h,slot] of [[.06,3.78,.70,2.13,1],[3.78,7.52,4.36,2.13,2],[7.52,11.07,8.02,1.97,2],[11.07,13.81,11.45,1.74,5]]){
      const material=bottom<1?'solid':brick,color=bottom<1?0xc4bcae:0xcfb4a8
      storey(B,f,'dunster',{left:u-width/2,right:u+width/2,bottom,top,depth,material,color},{},
        Array.from({length:count},(_,i)=>({u:u+(i-1)*2.98,base,w:1.37,h,slot})))
    }
  }
}

function eliot(B) {
  const f=elevationFrame(-331.074,70.655,-.85,.527)
  const centers=Array.from({length:8},(_,i)=>(i-3.5)*3.84)
  const w={left:-15.53,right:15.50,depth:7.58,material:brick,color:0xd7bfae}
  storey(B,f,'eliot',{...w,bottom:.38,top:6.56},{},centers.map((u,i)=>({u,base:.69,w:2.22,h:4.81,arch:1.11,slot:i===1||i===6?1:i%3===1?0:2})))
  for(const [i,u] of centers.entries())eliotBay(B,f,u,i===1||i===6)
  for(const [bottom,top,base,h,slot] of [[6.56,11.15,7.28,2.23,3],[11.15,15.50,12.26,1.61,4]]){
    storey(B,f,'eliot',{...w,bottom,top},{},centers.map(u=>({u,base,w:1.79,h,slot})))
    for(const u of centers)courtSash(B,f,u,base,7.38,1.79,h,6,slot===3?6:4)
  }
  B.block(f,0,.07,7.59,31.1,.31,.33,0xb9b2a1)
  for(const [y,h,d] of [[6.47,.10,.29],[11.22,.10,.26],[15.40,.15,.57],[15.60,.14,.75]])B.block(f,0,y,7.60,31.25,h,d,y<12?0x995744:cream)
  for(const sign of [-1,1]){
    const x=sign*7.68
    turned(B,f,x,7.74,[[.18,.063],[15.29,.063],[15.44,.152]],0x685e50,7)
    for(const y of [.48,3.40,6.75,10.8,14.66])B.block(f,x,y,7.73,.176,.052,.20,iron)
  }
  B.fine(()=>{
    for(let i=-38;i<=38;i++)B.block(f,i*.402,15.20,7.73,.162,.21,.25,cream)
  })
  eliotLantern(B,elevationFrame,turned)
  for(const u of [-3.84,0,3.84])lantern(B,f,u,2.88,7.70,2.34)
  for(const sign of [-1,1]){
    const u=sign*8.45
    rail(B,f,u-5.83,u+5.83,.09,12.83,.83,.48,limestone)
    for(const x of [u-2.91,u+2.91])B.block(f,x,.08,12.83,.32,.88,.43,limestone)
  }
  for(let i=-3;i<=3;i++)rail(B,f,i*2.19-1.08,i*2.19+1.08,15.78,6.75,.83,.22,cream)
  for(const u of [-21.66,21.75]){
    courtGable(B,f,'eliot',u,15.52,7.63,11.84,3.79,5)
    // The smaller end entrances have a separate fanlight, stone jambs and
    // a broken-scroll head. They are not additional dining-room windows.
    const portal={left:u-1.90,right:u+1.90,bottom:.12,top:5.34,depth:7.72,material:'solid',color:limestone}
    storey(B,f,'eliot',portal,{trim:cream},[{u,base:.25,w:2.07,h:3.41,arch:.93,slot:1}])
    for(const sign of [-1,1]){
      B.block(f,u+sign*1.43,.13,7.81,.38,3.83,.44,cream)
      B.block(f,u+sign*1.43,3.80,7.85,.56,.29,.60,cream)
    }
    B.block(f,u,4.08,7.82,4.08,.22,.74,cream)
    photograph(B,f,'eliot',u,4.28,8.05,3.82,1.01,6)
  }
  for(const x of [-1.92,1.92]) {
    B.block(f,x,.09,11.98,.63,.61,.63,limestone)
    turned(B,f,x,11.98,[[.68,.24],[.77,.29],[.88,.16],[1.02,.29],[1.24,.37],[1.31,.41]],0xc0b7a4,12)
  }
}

function smith(B) {
  const f=elevationFrame(-321.438,23.465,.526,-.851),d=.56,w=42.793
  const centers=Array.from({length:11},(_,i)=>(i-5)*w/11),door=centers[2]
  const wall={left:-w/2,right:w/2,depth:d,material:smithBrick,color:0xf1ddd0}
  storey(B,f,'kirkland',{...wall,bottom:.06,top:5.97},{},centers.map((u,i)=>i===2?
    {u,base:.46,w:1.60,h:3.21,slot:2,recess:.23}:{u,base:1.04,w:1.76,h:3.63,arch:.83,slot:i%4===1?0:1}))
  const upper=centers.flatMap((u,i)=>i===2?[-.84,0,.84].map(shift=>({u:u+shift,base:6.32,w:.69,h:1.63,slot:3})):
    [{u,base:6.32,w:1.05,h:1.63,slot:3}])
  storey(B,f,'kirkland',{...wall,bottom:5.97,top:9.18},{},upper)
  for(const sign of [-1,1]){
    const u=door+sign*1.12
    B.block(f,u,.48,.72,.37,3.28,.55,cream)
    B.block(f,u,.47,.73,.51,.24,.61,limestone)
    B.block(f,u,3.68,.76,.53,.20,.63,cream)
    lantern(B,f,door+sign*1.71,2.95,.60,1.43)
    B.block(f,door+sign*1.09,.18,1.80,.038,.67,.051,iron)
    B.block(f,door+sign*1.09,.53,1.00,.038,.79,.051,iron)
    B.quad('solid',iron,f.at(door+sign*1.09,.86,1.80),f.at(door+sign*1.09,1.33,1.00),f.at(door+sign*1.09,1.38,1.00),f.at(door+sign*1.09,.91,1.80))
    const pot=door+sign*1.68
    turned(B,f,pot,1.62,[[.03,.22],[.10,.27],[.41,.34],[.45,.37],[.50,.37]],0x575347)
    for(let j=0;j<24;j++){
      const t=j*2.40,x=pot+Math.cos(t)*.27,z=1.62+Math.sin(t)*.25,tip=.61+.096*Math.cos(j*5)
      B.tri('solid',j%3===0?0x83905d:0x657444,[f.at(pot,.42,1.62),f.at(x,tip,z),f.at(x+.075,.52,z-.04)])
    }
  }
  B.block(f,door,3.87,.69,2.88,.36,.64,cream)
  pediment(B,f,door,4.24,1.01,3.14,.69,0xbcb7a3)
  for(let i=-8;i<=8;i++)B.block(f,door+i*.151,4.14,1.015,.081,.09,.107,cream)
  staircase(B,f,door,0,.79,2.65,.15,.347,3,limestone)
}

function gore(B) {
  const f=elevationFrame(-136.56,79.24,-.32,.948)
  const centers=[-9.33,-6.22,-3.11,0,3.11,6.22,9.33]
  const field={left:-11.25,right:11.25,depth:.56,material:'solid',color:0xbdb6a5}
  storey(B,f,'gore',{...field,bottom:.04,top:3.91},{},centers.map(u=>({u,base:u===0?.99:1.20,w:u===0?1.74:1.19,h:u===0?2.33:1.76,slot:u===0?2:5})))
  goreBays(B,f)
  for(const u of centers)if(u!==0)courtSash(B,f,u,1.20,.36,1.19,1.76,4,6,0xaca79a)
  for(const [low,high,base,h,slot] of [[3.91,8.11,4.51,2.62,1],[8.11,12.14,8.75,2.49,0]]){
    storey(B,f,'gore',{...field,bottom:low,top:high},{},centers.map(u=>({u,base,w:1.37,h,slot:u===0&&low<5?6:slot})))
    for(const u of centers){
      courtSash(B,f,u,base,.36,1.37,h,4,6,0xb1ac9d)
      B.block(f,u,base+h+.055,.648,1.81,.11,.365,cream)
      B.block(f,u,base+h+.165,.679,1.94,.062,.423,limestone)
    }
  }
  const attic=centers.filter(u=>Math.abs(u)>4)
  storey(B,f,'gore',{...field,bottom:12.14,top:15.40},{},attic.map(u=>({u,base:12.86,w:1.34,h:1.78,slot:0})))
  for(const u of [-3.11,0,3.11])carvedOval(B,f,u)
  for(const u of attic)courtSash(B,f,u,12.86,.36,1.34,1.78,4,6,0xb1ac9d)
  for(const u of [-4.66,-1.55,1.55,4.66]){
    turned(B,f,u,.91,[[3.78,.44],[4.0,.46],[4.14,.36],[4.27,.39],[4.40,.32],[11.55,.27],[11.66,.32],[11.80,.45],[12.03,.47]],cream)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      turned(B,f,u+.31*Math.cos(a),.91+.31*Math.sin(a),[[11.68,.048],[11.83,.11],[11.96,.078]],limestone,7)
    }
    B.block(f,u,12.04,.89,.91,.13,.94,cream)
  }
  for(const u of [-10.86,-7.77,7.77,10.86]) {
    B.block(f,u,3.85,.61,.25,8.25,.32,limestone)
    B.block(f,u,11.91,.67,.48,.22,.46,cream)
  }
  for(const [y,h,d] of [[3.73,.15,.66],[12.15,.24,.72],[12.39,.11,.84],[15.29,.19,.74],[15.52,.11,.89]]){
    B.block(f,0,y,.68,22.75,h,d,cream)
  }
  photograph(B,f,'gore',0,12.14,1.058,4.70,.29,4)
  // The court photograph shows pedimented dormers behind the stone attic
  // parapet. Their slate cheeks return into the pitched survey roof.
  for(const u of [-16.1,-9.58,-3.08,3.30,9.76,16.23]){
    const face=Math.abs(u)>11?-1.35:-.60
    B.block(f,u,15.63,face-1.05,2.13,1.88,2.10,0xbeb8a7)
    photograph(B,f,'gore',u,16.20,face+.01,1.16,1.27,7)
    pediment(B,f,u,17.50,face+.052,2.33,.94,0xc1b9a8)
    for(const sign of [-1,1]){
      B.quad('solid',0x77796f,f.at(u+sign*1.18,17.51,face),f.at(u,18.46,face),f.at(u,18.46,face-2.15),f.at(u+sign*1.18,17.51,face-2.15))
    }
  }
  for(let k=-3;k<=3;k++)rail(B,f,k*3.22-1.57,k*3.22+1.57,15.63,.44,.76,.25,cream)
  // On either side of the stone pavilion, the same attic continues in
  // brick, set back to the actual plane of the longer courtyard wall.
  for(const [left,right] of [[-24.13,-11.20],[11.20,23.29]]){
    const spacing=(right-left)/4
    const wings=Array.from({length:4},(_,i)=>({u:left+(i+.5)*spacing,base:12.86,w:1.33,h:1.80,slot:0}))
    storey(B,f,'gore',{left,right,bottom:12.15,top:15.42,depth:-.95,material:brick,color:0xc3a798},{},wings)
    const mid=(left+right)/2
    B.block(f,mid,12.12,-.91,right-left,.17,.43,limestone)
    B.block(f,mid,15.39,-.91,right-left,.24,.57,cream)
    for(let k=0;k<4;k++)rail(B,f,left+k*spacing+.08,left+(k+1)*spacing-.08,15.63,-.97,.76,.25,cream)
  }
  // The photographed Davis Court terrace has separate left and right stairs.
  B.block(f,0,.02,1.89,43.3,.93,3.83,0xbab2a4)
  B.block(f,0,.94,1.91,43.39,.10,3.86,limestone)
  for(const sign of [-1,1]){
    const x=sign*13.41
    rail(B,f,x-8.22,x+8.22,1.04,3.78,.83,.34,limestone)
    for(const u of [-4.03,0,4.03])B.block(f,x+u,1.04,3.78,.29,.84,.41,limestone)
    staircase(B,f,sign*3.34,.01,3.79,3.18,.146,.323,7,limestone)
  }
  B.block(f,0,.01,4.74,3.42,.48,1.90,0xbab2a4)
  for(const sign of [-1,1])lantern(B,f,sign*1.19,2.23,.63,1.35)
}

export function addRiverWestFronts(THREE,scene) {
  const B=createElevationBatch(THREE,scene,atlasRoot,'River House courtyard elevations')
  for(const [name,model] of Object.entries({dunster,eliot,kirkland:smith,winthrop:gore})){
    B.setHouse(name)
    model(B)
  }
  B.finish()
}
