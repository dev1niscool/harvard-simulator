// Smith Halls. The walk axis, vault and wall are distinct in the survey.
// These are the distances along the passage axes from the navigation endpoints
// to the vertical brick faces in 437-1, measured in structures.bin.
export const smithCourtInset={'437-1':1.91,'437-jfk':1.05}

const paint=0xf2efe3, trim=0xdcd6c7, shade=0xbab5a8, stone=0xcabea7
const sides=[-1,1], pi=Math.PI

// Extruded moulding following a circular arc, with returns on both edges.
function moulding(B,f,x,y,r,width,back,front,color,start=0,end=pi,count=20){
  const point=(a,d,v)=>f.p(x+d*Math.cos(a),y+d*Math.sin(a),v)
  for(let j=0;j<count;j++){
    const a=start+(end-start)*j/count,b=start+(end-start)*(j+1)/count
    B.quad('solid',color,point(a,r,front),point(b,r,front),point(b,r+width,front),point(a,r+width,front))
    for(const d of [r,r+width])
      B.quad('solid',color,point(a,d,back),point(b,d,back),point(b,d,front),point(a,d,front))
  }
}

function urn(H,B,f,u,y,v,size){
  const rings=[[.00,.10],[.08,.09],[.13,.16],[.28,.12],[.31,.15],[.35,.08],[.45,.012]]
  for(let j=1;j<rings.length;j++){
    const [base,lo]=rings[j-1],[top,hi]=rings[j]
    H.round(B,f,u,y+base*size,v,lo*size,hi*size,(top-base)*size,j===4?shade:paint,8)
  }
}

function dividedSash(B,H,f,center,y,w,h,depth,cols,rows){
  const edge=w/2, lo=center-edge,hi=center+edge
  // Crop away the original casing. The central glazing retains the live
  // window material, with projecting rails and muntins in front of it.
  B.quad('kirk-window',0xc3cbd1,f.p(lo,y,depth),f.p(hi,y,depth),
    f.p(hi,y+h,depth),f.p(lo,y+h,depth),[.19,.095],[.84,.095],[.84,.87],[.19,.87])
  for(let k=0;k<=cols;k++)H.box(B,f,lo+k*w/cols,y,depth+.02,k===0||k===cols?.078:.032,h,.062,paint)
  for(let k=0;k<=rows;k++)H.box(B,f,center,y+k*h/rows-.022,depth+.032,w,k===rows/2?.085:.039,.059,trim)
}

// Two different court elevations. With the dining room at right (Ywu01,
// smith-court-axis.webp), a single sash terminates in a broken scroll.
// The four-storey return (Daderot IMG_1778 and RickA05 Kirkland9) has an
// arched upper light and latticed sidelights below the large roof pediment.
export function smithCourtPortal(B,H,f,west,bar){
  const {box,round}=H
  const half=west?2.02:1.58, base=west?4.65:5.04, projection=west?1.48:.97
  const sashTop=west?8.04:8.50
  const {radius,spring}=f.passage
  // Keep the lining flush with the simulated arch and the entire opening clear.
  const brick=0x85574b
  moulding(B,f,0,spring,radius,.235,-.12,.12,brick,0,pi,10)
  moulding(B,f,0,spring,radius+.235,.048,-.12,.16,0x694035)
  for(let i=1;i<20;i++){
    const a=i*pi/20
    bar(B,f,[radius*Math.cos(a),spring+radius*Math.sin(a)],[(radius+.232)*Math.cos(a),spring+(radius+.232)*Math.sin(a)],.015,0xb89881,.128)
  }
  B.quad('solid',stone,f.p(-.125,3.85,.18),f.p(.125,3.85,.18),f.p(.195,4.22,.18),f.p(-.195,4.22,.18))
  for(const s of sides){
    box(B,f,s*(radius+.12),0,.014,.24,spring,.21,brick)
    box(B,f,s*(radius+.19),spring-.13,.045,.38,.13,.28,stone)
    // Stepped corbels have recessed necks and project under the balustrade.
    for(const [rise,reach,width] of [[.84,.31,.19],[.67,.50,.24],[.46,.69,.30],[.28,.85,.35]])
      box(B,f,s*(half-.19),base-rise,reach*projection/2,width,.22,reach*projection,trim)
  }
  const span=half*2
  for(const [dy,w,h,v,c] of [[-.11,.00,.14,-.08,shade],[.03,.19,.14,.045,paint],[.17,.05,.10,.02,trim]])
    box(B,f,0,base+dy,(projection+v)/2-.06,span+w,h,projection+v+.12,c)
  const railing=projection-.07
  box(B,f,0,base+.95,railing,span,.105,.17,paint)
  for(const s of sides){
    const x=s*(half-.135)
    box(B,f,x,base+.24,railing,.215,.86,.21,trim)
    box(B,f,x,base+1.1,railing,.30,.08,.30,paint)
    urn(H,B,f,x,base+1.18,railing,.88)
    box(B,f,x,base+.95,railing/2,.16,.105,railing,paint)
    for(let z=.40;z<railing-.09;z+=.17)box(B,f,x,base+.26,z,.069,.7,.068,trim)
  }
  const posts=west?20:15
  for(let j=1;j<posts;j++){
    const x=(j/posts-.5)*(span-.30)
    box(B,f,x,base+.27,railing,.072,.68,.07,paint)
    round(B,f,x,base+.32,railing,.045,.071,.12,trim,6)
    round(B,f,x,base+.44,railing,.071,.034,.18,paint,6)
  }
  const width=west?2.96:2.43, top=west?11.67:sashTop
  box(B,f,0,base+.21,.075,width,top-base-.21,.39,trim)
  dividedSash(B,H,f,0,base+.34,1.34,sashTop-base-.51,.286,5,6)
  for(const s of sides){
    const x=s*(width*.5-.235)
    box(B,f,x,base+.30,.316,.33,sashTop-base-.34,.24,paint)
    for(let i=-1;i<=1;i++)box(B,f,x+.081*i,base+.49,.442,.032,sashTop-base-.74,.012,shade)
    for(const h of [base+.27,sashTop-.23])box(B,f,x,h,.34,.48,.17,.34,paint)
  }
  box(B,f,0,sashTop-.09,.19,width+.16,.16,.58,shade)
  box(B,f,0,sashTop+.07,.22,width+.31,.13,.72,paint)

  if(!west){
    // Opposed carved scrolls framing an urn above the eastern oriel.
    for(const s of sides){
      const profile=[[1.31,.18],[1.12,.23],[.97,.37],[.75,.66],[.51,.79],[.32,.76],[.24,.63],[.32,.52],[.43,.56]]
      for(let i=1;i<profile.length;i++){
        const a=[s*profile[i-1][0],sashTop+profile[i-1][1]], b=[s*profile[i][0],sashTop+profile[i][1]]
        B.quad('solid',trim,f.p(...a,.38),f.p(...b,.38),f.p(b[0],sashTop+.16,.38),f.p(a[0],sashTop+.16,.38))
        B.quad('solid',trim,f.p(...a,-.08),f.p(...b,-.08),f.p(...b,.51),f.p(...a,.51))
        bar(B,f,a,b,.085,paint,.52)
      }
    }
    box(B,f,0,sashTop+.19,.24,.33,.35,.40,trim)
    urn(H,B,f,0,sashTop+.54,.24,1.32)
    return
  }

  // Upper Palladian fanlight, concentric glazing bars and fretwork.
  const fan=.73
  dividedSash(B,H,f,0,8.90,fan*2,top-8.90,.286,5,6)
  for(let i=0;i<20;i++){
    const point=a=>f.p(fan*Math.cos(a),top+fan*Math.sin(a),.285)
    B.tri('solid',0x44515b,f.p(0,top,.285),point(i*pi/20),point((i+1)*pi/20))
  }
  for(const s of sides){
    const x=s*1.13
    box(B,f,x,9.08,.29,.36,2.30,.06,shade)
    for(let j=0;j<5;j++)for(const dir of sides)
      bar(B,f,[x+dir*.18,9.08+.46*j],[x-dir*.18,9.54+.46*j],.04,paint,.35)
    box(B,f,x,top-.18,.32,.81,.18,.31,paint)
    box(B,f,x,8.93,.29,.48,.12,.17,paint)
  }
  for(let i=1;i<8;i++){
    const a=pi*i/8
    bar(B,f,[0,top],[fan*Math.cos(a),top+fan*Math.sin(a)],.036,paint,.34)
  }
  moulding(B,f,0,top,.37,.034,.29,.34,paint)
  moulding(B,f,0,top,fan,.11,.20,.41,paint)
  moulding(B,f,0,top,fan+.11,.65,-.12,.26,trim)
  moulding(B,f,0,top,1.49,.095,-.12,.33,shade)
  for(let i=0;i<19;i++){
    const a=(i+.5)*pi/19
    bar(B,f,[.85*Math.cos(a),top+.85*Math.sin(a)],[.97*Math.cos(a),top+.97*Math.sin(a)],.056,shade,.28)
  }

  // Match the gable sampled from the municipal mesh. The surveyed ridge
  // sits 16 cm to one side of the centre line of the cut-through.
  const accent=0xc4bba7
  H.roofFace(B,f,.16,14.69,.055,13.66,3.49,.57,trim)
  box(B,f,.16,14.51,.11,13.98,.23,.78,paint)
  for(const s of sides){
    const edge=[.16+s*6.83,14.69], apex=[.16,18.18]
    bar(B,f,edge,apex,.28,paint,.37)
    bar(B,f,[.16+s*5.90,14.85],[.16,17.84],.09,accent,.38)
    for(let j=0;j<16;j++)box(B,f,.16+s*(.2+.36*j),17.56-j*.184,.382,.14,.13,.11,paint)
  }
  for(const sign of sides)moulding(B,f,.16,16,.70,.12,.30,.42,accent,(sign-1)*pi/2,(sign+1)*pi/2)
}

function redDoor(B,H,f,x,arched,bar){
  const {box,round}=H,base=arched?.43:.20
  const wood=0x78202a
  for(let i=0;i<(arched?3:1);i++)box(B,f,x,0,.52+i*.36,2.04,base-i*.135,.61,0xb7b1a3,'stone')
  box(B,f,x,base,.059,1.46,2.74,.24,0x453438)
  box(B,f,x,base,.185,1.27,2.64,.074,wood)
  for(const s of sides){
    for(let k=0;k<3;k++){
      const u=x+s*.29, y=base+.19+k*.79
      box(B,f,u,y,.23,.48,.67,.048,0x5e1922)
      box(B,f,u,y+.035,.255,.406,.60,.035,wood)
    }
    const u=x+s*.81
    box(B,f,u,base,.123,.234,2.78,.41,paint)
    if(arched){
      round(B,f,u,base,.43,.145,.117,2.72,trim,10)
      for(const dy of [0,2.60])box(B,f,u,base+dy,.41,.37,.17,.40,paint)
    }
  }
  box(B,f,x+.52,base+.98,.25,.067,.24,.105,0xc19a50)
  box(B,f,x,base,.239,1.24,.136,.034,0xad8848)
  box(B,f,x,base+2.72,.185,2.0,.14,.52,paint)
  if(!arched)return
  const y=base+2.86
  H.panel(B,f,x,y,.18,1.55,.41,'kirk-window',0x8a8b83)
  for(let j=-2;j<=2;j++)bar(B,f,[x,y],[x+.35*j,y+.43],.035,trim,.21)
  box(B,f,x,y+.41,.28,2.28,.16,.80,paint)
  const cy=y-.44, start=Math.acos(1.10/1.48)
  moulding(B,f,x,cy,1.48,.155,-.08,.73,paint,start,pi-start,12)
  for(let j=0;j<12;j++){
    const point=a=>f.p(x+1.48*Math.cos(a),cy+1.48*Math.sin(a),.39)
    const step=(pi-2*start)/12
    B.tri('solid',shade,f.p(x,y+.54,.39),point(start+j*step),point(start+(j+1)*step))
  }
}

// Wall rows are the numbered inside faces of 437-1 in kirkland-walls.json.
// Return planting exclusions so every newly modelled doorstep is visible.
export function smithCourtBays(B,H,f,i,w,holeU,sash,bar){
  const steps=[],west=i<=7,center=[2,3,5,15].includes(i)
  const floors=west&&center?4:3, spacing=(floors===4?14.705:11.58)/floors
  const bay=(x,narrow=false,door=false,shutters=true)=>{
    if(door){
      redDoor(B,H,f,x,i===20,bar)
      steps.push([x-1.37,x+1.37])
    }
    for(let j=door?1:0;j<floors;j++){
      sash(B,H,f,x,1.03+j*spacing,.16,narrow?.65:1.12,1.85,!narrow&&shutters&&!j)
    }
  }
  if(center){
    const locations=west?{2:[-11.66,-9.53,-7.43,-5.33,-3.04],3:[3.04,5.33,7.43],5:[9.53,11.66]}[i]:
      [-11.64,-9.4,-7.33,-5.31,-2.75,2.75,5.31,7.33,9.4,11.64]
    for(const pos of locations)bay(pos+holeU,Math.abs(pos)>7&&Math.abs(pos)<8,false,!west&&Math.abs(pos)>4)
  }else if(i===20){
    for(let j=-6;j<=6;j++)bay(j*3.02,false,Math.abs(j)===4)
  }else{
    const outer=i===0||i===13?-1:1
    for(const offset of [-1,0,1])bay(outer*offset*w*.31,false,offset===1)
  }
  return steps
}

// Cambridge splits each dormer front into narrow triangular strips. A single
// correctly sized triangle generally belongs to a side cheek, not a window.
// Pair the two rake ends, then keep the survey's actual crown (pitched or round).
export function kirklandDormers(B,H,vertices){
  const cheeks=[],upper=[],out=new Map()
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
  for(let j=0;j<vertices.length;j+=9){
    const points=[0,3,6].map(k=>[vertices[j+k],vertices[j+k+1],vertices[j+k+2]])
    const [a,b,c]=points.sort((p,q)=>p[1]-q[1])
    if(a[1]<8||c[1]-a[1]>2.55)continue
    upper.push({j,points})
    const len=distance(b,c)
    if(c[1]-a[1]<1.24||c[1]-a[1]>2.22||c[1]-b[1]>.02||len<1.10||len>2.40||Math.min(distance(a,b),distance(a,c))>.06)continue
    const rear=distance(a,b)>.06?b:c
    cheeks.push({j,a,top:c[1],nx:(a[0]-rear[0])/len,nz:(a[2]-rear[2])/len})
  }
  for(const left of cheeks){
    if(out.has(left.j))continue
    const right=cheeks.find(r=>{
      if(out.has(r.j)||Math.abs(left.top-r.top)>.08||left.nx*r.nx+left.nz*r.nz<.97)return false
      const span=distance(left.a,r.a)
      return span>1.15&&span<2.15&&Math.abs((r.a[0]-left.a[0])*left.nx+(r.a[2]-left.a[2])*left.nz)<.16
    })
    if(!right)continue
    const [a,b]=[left.a,right.a],w=distance(a,b),x=(a[0]+b[0])/2,z=(a[2]+b[2])/2
    const tx=(b[0]-a[0])/w,tz=(b[2]-a[2])/w,sign=tx*left.nz-tz*left.nx>0?1:-1
    const nx=-tz*sign,nz=tx*sign,top=left.top,base=Math.max(a[1],b[1])
    const f={p:(u,y,v)=>[x+tx*u+nx*v,y,z+tz*u+nz*v]}
    out.set(left.j,shade);out.set(right.j,shade)
    for(const {j,points} of upper){
      if(points.every(([X,Y,Z])=>Y>base-.17&&Y<top+1.0&&Math.abs((X-x)*nx+(Z-z)*nz)<.073&&Math.abs((X-x)*tx+(Z-z)*tz)<w/2+.04))
        out.set(j,trim)
    }
    H.panel(B,f,0,base+.05,.083,w-.14,top-base-.08,'kirk-window')
    for(const s of sides)H.box(B,f,s*(w/2-.057),base,.046,.12,top-base,.19,paint)
    H.box(B,f,0,base,.06,w+.07,.09,.25,trim)
    H.box(B,f,0,top-.05,.06,w+.17,.12,.25,paint)
  }
  return out
}
