// Wall origins and lengths are from the Cambridge LOD2+ facades, in scene metres.
// Reference elevations and texture attributions are in assets/references/yard-classics.
const cream=0xe4dcca, granite=0xbcb7a9, iron=0x31352f, bronze=0x615d4b
const white=0xeeeadd, brick=0x9c6654, clay=0xa1644e
const ids=new Set(['318-14','318-16','318-17','318-29'])
export const isYardClassic=id=>ids.has(id)

export function classicSurface(id) {
  if(id==='318-16')return {facade:'stone',wall:'stone',wallColor:0xfff5e5}
  if(id==='318-29')return {facade:'stone',wall:'stone',wallColor:0xe6e7dd}
  if(id==='318-17')return {facade:'brick',wall:'brick',wallColor:0xf6c4aa}
  return {facade:'brick',wall:'brick',wallColor:0xe3c1b0}
}

function frame(x,z,nx,nz) {
  const tx=-nz,tz=nx
  return {x,z,nx,nz,tx,tz,p:(u,y,v=0)=>[x+tx*u+nx*v,y,z+tz*u+nz*v]}
}
function reframe(f,u,v,nx=f.nx,nz=f.nz) {
  const p=f.p(u,0,v)
  return frame(p[0],p[2],nx,nz)
}

// A solid ribbon on a facade plane suits wrought straps and stone mouldings.
function ribbon(B,f,points,width,v,color){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[xx,yy]=points[i],l=Math.hypot(xx-x,yy-y)
    if(l<.0001)continue
    const du=(yy-y)/l*width/2,dy=(x-xx)/l*width/2
    B.quad('solid',color,f.p(x+du,y+dy,v),f.p(xx+du,yy+dy,v),f.p(xx-du,yy-dy,v),f.p(x-du,y-dy,v))
  }
}
function arcPoints(x,y,rx,ry,a=0,b=Math.PI,count=18){
  return Array.from({length:count+1},(_,i)=>{const t=a+(b-a)*i/count;return [x+rx*Math.cos(t),y+ry*Math.sin(t)]})
}

function arched(B,f,u,y,v,w,h,mat,color=white,trim=.12) {
  const rad=w/2,spring=h-rad
  const uv=([x,yy])=>[x/w+.5,yy/h], pos=([x,yy])=>f.p(u+x,y+yy,v)
  const base=[[-rad,0],[rad,0],[rad,spring],[-rad,spring]]
  const rectangle=()=>B.quad(mat,0xffffff,...base.map(pos),...base.map(uv))
  if(f.windowOwner&&mat.endsWith('sash'))B.opening(f.windowOwner,f,u,y,w,spring,'stone',rectangle)
  else rectangle()
  const cap=arcPoints(0,spring,rad,rad),center=[0,spring]
  for(let k=1;k<cap.length;k++)B.tri(mat,0xffffff,pos(center),pos(cap[k-1]),pos(cap[k]),uv(center),uv(cap[k-1]),uv(cap[k]))
  ribbon(B,f,[[-rad,0],[-rad,spring],...arcPoints(0,spring,rad,rad,Math.PI,0),[rad,0],[-rad,0]].map(([x,yy])=>[u+x,y+yy]),trim,v+.015,color)
}

function balustrade(B,f,h,span,v,{box,round},height=.72) {
  box(B,f,0,h,v,span,.12,.31,cream)
  box(B,f,0,h+height,v,span+.13,.11,.31,white)
  const count=Math.max(2,Math.round(span/.38))
  for(let i=0;i<=count;i++){
    const x=span*(i/count-.5)
    if(i===0||i===count||i%8===0)box(B,f,x,h+.1,v,.20,height-.09,.21,white)
    else{
      round(B,f,x,h+.13,v,.074,.045,height*.51,cream,6)
      round(B,f,x,h+.13+height*.51,v,.045,.079,height*.31,white,6)
    }
  }
}

function harvardHall(B,H){
  const {box,round,panel}=H
  const south=[
    [frame(-111.20,-422.04,-.236,.972),11.04,7.23,false],
    [frame(-100.60,-419.72,-.236,.972),10.65,11.96,true],
    [frame(-90.09,-416.84,-.236,.972),11.12,7.23,false]
  ]
  const long=frame(-96.58,-436.50,.236,-.972)
  const endW=frame(-114.25,-433.9,-.972,-.235),endE=frame(-82.1,-426.3,.972,.235)
  for(const [f,len,h,central] of [...south,[long,33.3,11.96,false],[endW,12.8,11.96,false],[endE,12.8,11.96,false]]){
    f.windowOwner='318-14'
    const longBack=f===long, end=f===endW||f===endE
    const count=longBack?9:central||end?3:4
    box(B,f,0,0,.07,len,1.32,.15,0xb4ab96,'stone')
    for(let i=0;i<count;i++){
      const u=(i+.5-count/2)*len/count
      if(central&&i===1){
        arched(B,f,u,1.26,.12,2.02,3.83,'university-door',granite,.22)
        for(let s=0;s<6;s++)box(B,f,u,0,.27+(5-s)*.30,3.4,(s+1)*.21,.35,granite)
      }else{
        arched(B,f,u,2.12,.12,1.32,3.60,'harvard-sash',cream,.09)
        panel(B,f,u,.23,.16,1.18,.77,'university-sash')
      }
      if(h>9 && !end)arched(B,f,u,7.40,.12,1.45,2.88,'harvard-sash',cream,.09)
    }
    for(const [y,d,t] of [[1.43,.32,.18],[h-.30,.38,.14],[h-.12,.56,.22]])box(B,f,0,y,.09,len+.15,t,d,cream)
    if(!central&&!longBack&&!end)balustrade(B,f,h+.08,len,.04,H)
    if(end) {
      // The short ends carry a chimney against an uninterrupted brick gable.
      box(B,f,0,12.9,-1.0,1.18,3.16,.85,0xb78471,'brick')
    }
  }
  const g=frame(-98.02,-430.28,.236,-.972)
  // A white octagonal drum sits in the middle of the intersection of four roofs.
  for(const [y,lo,hi,h,c] of [[14.27,2.18,1.98,.48,cream],[14.72,1.99,1.94,2.27,white],[16.98,2.0,2.16,.19,granite],[17.16,2.16,1.83,.29,white],[17.42,1.73,1.69,3.54,white],[20.91,1.91,1.97,.32,cream],[21.21,1.97,1.63,.48,0x9b9e95],[21.68,1.64,1.03,.62,0xa8aaa1],[22.29,1.04,.45,.40,0xadb1a9],[22.67,.44,.08,.19,0x92968c],[22.86,.055,.04,.55,0x665f4f]])round(B,g,0,y,0,lo,hi,h,c,8)
  for(let i=0;i<8;i++){
    const theta=i*Math.PI/4+.22,nx=Math.cos(theta),nz=Math.sin(theta)
    const f=frame(g.x+nx*1.587,g.z+nz*1.587,nx,nz)
    arched(B,f,0,17.86,.12,.97,2.40,'university-sash',white,.13)
    const o=frame(g.x+nx*1.79,g.z+nz*1.79,nx,nz)
    for(let j=1;j<=14;j++){const corners=arcPoints(0,15.84,.24,.24,(j-1)*Math.PI/7,j*Math.PI/7,1);B.tri('solid',iron,o.p(0,15.84,.067),...corners.map(p=>o.p(...p,.069)))}
  }
}

function boylston(B,H){
  const {box,panel,roofFace}=H
  const faces=[[-34.24,-272.47,.230,-.973,10.8,2],[-22.56,-270.36,.230,-.973,12.9,3],[-11.16,-267.0,.230,-.973,10.8,2],[-27.48,-249.36,-.230,.973,34.5,7],[-41.89,-263.52,-.973,-.229,20.9,4],[-8.28,-255.56,.973,.229,20.9,4]]
  for(const [x,z,nx,nz,length,count] of faces){
    const f=frame(x,z,nx,nz);f.windowOwner='318-29'
    for(let s=0;s<count;s++){
      const u=(s+.5-count/2)*length/count,door=count===3&&s===1
      for(const [y,h] of [[1.35,4.64],[7.55,4.2]]){
        const mat=door&&y<2?'university-door':'harvard-sash'
        arched(B,f,u,y,.09,2.04,h,mat,0xa49e91,.23)
        box(B,f,u,y-.08,.13,2.39,.15,.34,granite)
      }
      panel(B,f,u,.19,.10,1.32,.55,'university-sash')
    }
    for(const [y,h,d] of [[1.1,.15,.26],[6.6,.25,.44],[12.89,.23,.39],[13.21,.26,.60],[13.50,.21,.89]])
      box(B,f,0,y,.04,length+.08,h,d,granite)
    // A steep slate apron and projecting dormers give the Second Empire upper storey its silhouette.
    const back=.060
    B.quad('slate',0xb6bfcc,f.p(-length/2,13.64,.48),f.p(length/2,13.64,.48),f.p(length/2,19.36,back),f.p(-length/2,19.36,back),[0,0],[length/5,0],[length/5,1],[0,1])
    const dormers=length>30?3:1+(length>17?1:0)
    for(let k=0;k<dormers;k++){
      const u=(k+.5-dormers/2)*length/dormers,w=count===3?6.1:5.10
      box(B,f,u,14.14,.17,w,4.23,.85,0x7c8181)
      for(let j=0;j<3;j++){
        const a=u+(j-1)*(w-.49)/3
        box(B,f,a,14.72,.65,(w-.9)/3,3.10,.12,granite)
        panel(B,f,a,14.87,.73,(w-1.33)/3,2.82,'university-sash')
      }
      box(B,f,u,18.36,.18,w+.3,.17,1.1,granite)
      if(count===3)roofFace(B,f,u,18.5,.18,w+.35,.80,1.12,granite)
    }
    if(count===3)for(let s=0;s<7;s++)box(B,f,0,0,.48+(6-s)*.33,6.42,(s+1)*.19,.38,granite)
  }
}

function ellipsoid(B,f,u,y,v,ru,ry,rv,color,lean=0){
  const rings=7,segments=12
  const P=(a,b)=>f.p(u+ru*Math.cos(a)*Math.sin(b),y+ry*Math.cos(b),v+rv*Math.sin(a)*Math.sin(b)+lean*Math.cos(b))
  for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,aa=(i+1)*2*Math.PI/segments,b=j*Math.PI/rings,bb=(j+1)*Math.PI/rings
    B.quad('solid',color,P(a,b),P(aa,b),P(aa,bb),P(a,bb))
  }
}
function johnHarvard(B,H){
  const f=frame(-16.27,-384.92,-.974,-.228),{box}=H
  for(const [y,w,d,h,c] of [[.0,2.35,2.52,.21,0xaaa394],[.19,1.95,2.13,.22,0xa79e8f],[.41,1.73,1.90,1.18,0xab9e8f],[1.58,1.94,2.09,.16,0xb1a394],[1.73,1.71,1.87,.10,bronze]])box(B,f,0,y,0,w,h,d,c)
  box(B,f,0,.76,.964,.83,.51,.039,0x665d49)
  for(const u of [-.43,.43]){
    box(B,f,u,1.84,-.31,.08,1.62,.13,bronze)
    box(B,f,u,1.84,.25,.08,.85,.09,bronze)
    box(B,f,u,2.62,-.02,.13,.09,.77,bronze)
  }
  box(B,f,0,2.39,-.08,.94,.16,.74,bronze)
  box(B,f,0,2.47,-.45,.89,.86,.12,bronze)
  // Seated figure in an academic gown, the book resting on his left knee.
  ellipsoid(B,f,0,2.82,-.03,.37,.58,.23,bronze,-.12)
  ellipsoid(B,f,0,2.38,.19,.44,.22,.42,bronze)
  ellipsoid(B,f,0,3.43,-.13,.169,.215,.16,0x6b6655,-.03)
  ellipsoid(B,f,.008,3.53,-.18,.177,.14,.154,0x565446)
  ellipsoid(B,f,0,3.42,.007,.047,.073,.042,0x736c58)
  for(const u of [-.28,.25]){
    ellipsoid(B,f,u*.93,2.12,.47,.14,.34,.13,bronze,-.04)
    ellipsoid(B,f,u,1.89,.58,.14,.109,.24,u>0?0x98825d:bronze)
    ellipsoid(B,f,u*1.29,2.87,-.02,.129,.32,.12,bronze,-.09)
    ellipsoid(B,f,u*1.34,2.65,.16,.102,.084,.21,bronze)
  }
  box(B,f,-.29,2.55,.22,.36,.066,.33,0x6e6551)
  for(let j=-3;j<4;j++)ribbon(B,f,[[j*.052,3.16],[j*.072,2.83],[j*.09,2.42]],.022,.207,0x575747)
}

function universityHall(B,H){
  const {box,panel,round}=H
  const faces=[[-14.18,-386.20,-.974,-.228,44],[1.84,-382.42,.974,.228,44],[-1.16,-405.71,.230,-.973,16.45],[-11.18,-362.90,-.230,.973,16.46]]
  for(const [x,z,nx,nz,len] of faces){
    const f=frame(x,z,nx,nz),long=len>20
    f.windowOwner='318-16'
    const sash=(u,y,v,w,h)=>B.opening(f.windowOwner,f,u,y,w,h,'stone',()=>panel(B,f,u,y,v,w,h,'university-sash'))
    for(const [y,h,d] of [[1.19,.17,.26],[5.7,.14,.32],[11.86,.19,.36],[12.45,.28,.62],[12.88,.24,.87]])box(B,f,0,y,.055,len+.12,h,d,cream)
    const n=long?11:4
    for(let j=0;j<n;j++){
      const u=len*(j+.5-n/2)/n,door=long&&(nx>0?j===5:j===2||j===8),archedBay=long&&Math.abs(j-5)<3
      if(door){
        arched(B,f,u,1.39,.16,1.67,3.82,'university-door',granite,.22)
        for(const d of [-1,1]){
          round(B,f,u+d*1.59,1.37,.25,.24,.23,10.22,cream,12)
          box(B,f,u+d*1.59,1.38,.24,.69,.20,.67,granite)
          box(B,f,u+d*1.59,11.48,.24,.75,.32,.69,cream)
        }
        for(let k=0;k<8;k++)box(B,f,u,0,.47+(7-k)*.31,3.33,(k+1)*.174,.36,granite)
        for(const s of [-1,1]){
          const u2=u+s*1.50
          for(let t=0;t<6;t++)round(B,f,u2,.29+t*.21,2.58-t*.38,.039,.045,.76,iron,7)
          const rail=reframe(f,u2,0,f.tx,f.tz)
          ribbon(B,rail,[[.42,2.10],[2.59,.97]],.079,.0,iron)
        }
      } else{
        sash(u,1.45,.108,1.58,3.05)
        box(B,f,u,1.35,.11,1.80,.13,.28,granite)
        sash(u,.11,.106,1.05,.70)
      }
      if(archedBay)arched(B,f,u,6.58,.112,1.74,4.56,'university-sash',granite,.15)
      else{
        sash(u,6.60,.11,1.5,2.55)
        sash(u,10.18,.11,1.5,1.14)
      }
    }
    if(long)balustrade(B,f,13.04,len-.58,-.18,H,.70)
  }
  johnHarvard(B,H)
}

function severHall(B,H){
  const {box,panel,roofFace}=H, west=frame(111.74,-377.04,-.973,-.230)
  for(let j=0;j<4;j++)box(B,west,0,0,.49+(3-j)*.29,5.81,(j+1)*.12,.35,granite)
  arched(B,west,0,.47,.21,5.18,4.38,'sever-portal',0xa15f48,.13)
  for(const [r,c] of [[2.67,0x9a5c47],[2.80,0x86513e]]){
    ribbon(B,west,[[-r,.46],[-r,2.20],...arcPoints(0,2.20,r,r,Math.PI,0),[r,.46]],.105,.23,c)
  }
  // The west pavilion has two sets of five sashes and a carved terracotta apron.
  for(const [y,h] of [[6.1,3.20],[11.05,2.63]])panel(B,west,0,y,.32,7.40,h,'sever-center')
  panel(B,west,0,4.83,.36,9.04,1.05,'sever-spandrel')
  panel(B,west,0,10.03,.30,7.58,.71,'sever-spandrel')
  roofFace(B,west,0,15.06,.10,10.26,2.57,1.05,0x9c6151)
  panel(B,west,0,15.1,.66,9.30,.56,'sever-head')
  for(const s of [-1,1])ribbon(B,west,[[s*5.25,15.14],[0,17.86]],.23,.69,clay)
  const faces=[[113.89,-384.42,-.973,-.230,6.1],[110.35,-369.48,-.973,-.230,6.1],[107.13,-355.87,-.973,-.230,11.0],[117.17,-398.29,-.973,-.230,11.3],[117.26,-347.83,-.232,.973,23.4],[129.92,-350.45,.973,.230,11.0],[134.94,-371.67,.973,.230,21.6],[139.98,-392.96,.973,.230,11.1],[129.87,-401.09,.232,-.973,23.4]]
  for(const [x,z,nx,nz,len] of faces){
    const f=frame(x,z,nx,nz),n=len>17?3:len>10?2:1
    for(let i=0;i<n;i++){
      const u=len*(i+.5-n/2)/n
      for(const [y,h] of [[1.93,3.38],[6.51,3.02],[11.27,2.80]])panel(B,f,u,y,.078,len/n*.79,h,'sever-group')
      panel(B,f,u,.27,.081,len/n*.67,.65,'university-sash',0xdbba9e)
    }
    for(const [y,h,mat] of [[1.20,.19,brick],[5.71,.12,clay],[10.30,.14,clay],[14.65,.27,brick],[15.28,.20,clay]])box(B,f,0,y,.09,len+.05,h,.32,mat)
  }
  // The floor-to-floor window clusters follow the curved bays, including their flanks.
  for(const [x,z,nx,nz,w] of [[114.5,-392.56,-.427,-.904,1.03],[113.66,-391.95,-.734,-.680,.90],[113.16,-391.18,-.927,-.375,.82],[112.92,-390.26,-.993,-.121,.98],[113.02,-389.23,-.954,.299,1.0],[113.5,-388.38,-.736,.677,.88],[114.2,-387.72,-.643,.766,.90],[108.66,-366.54,-.199,-.980,.63],[107.82,-366.13,-.559,-.829,1.12],[107.06,-365.2,-.926,-.378,1.15],[106.75,-364.14,-.986,-.168,.87],[106.86,-363.15,-.945,.328,1.0],[107.33,-362.20,-.825,.565,.93],[108.0,-361.49,-.597,.802,.89]]){
    const f=frame(x,z,nx,nz)
    for(const [y,h] of [[2.1,3.30],[6.71,2.96],[11.48,2.72]])panel(B,f,0,y,.055,w*.74,h,'university-sash',0xd7b194)
    for(const y of [1.56,5.72,10.30,14.82])box(B,f,0,y,.074,w+.10,.15,.22,clay)
  }
}

function scroll(B,f,x,y,rx,ry,mirror,v,width=.042) {
  const tail=[]
  for(let i=0;i<30;i++){
    const t=i/29,r=1-t*.88,angle=t*Math.PI*2.05-.75*Math.PI
    tail.push([x+mirror*rx*r*Math.cos(angle),y+ry*r*Math.sin(angle)])
  }
  ribbon(B,f,tail,width,v,iron)
}
function johnston(B,H){
  const {box,round,panel}=H
  const f=frame(-122.36,-408.85,-.972,-.234)
  B.select([f.x,f.z])
  for(const s of [-1,1]){
    const u=s*3.52
    // The gilded heraldic plaques on the two monumental brick piers face the street.
    box(B,f,u,0,0,1.50,.35,1.74,granite)
    box(B,f,u,.34,0,1.47,5.82,1.46,0xffe3ca,'brick')
    for(const [y,w,h] of [[.34,1.59,.16],[4.06,1.53,.13],[6.07,1.61,.14],[6.22,1.78,.15],[6.39,1.91,.12]])box(B,f,u,y,0,w,h,w,granite)
    round(B,f,u,6.51,0,.17,.15,.24,granite,10)
    ellipsoid(B,f,u,6.80,0,.16,.19,.16,granite)
    for(const side of [-1,1]){
      const g=reframe(f,u,.736*side,side*f.nx,side*f.nz)
      box(B,g,0,4.22,.045,1.07,1.57,.11,granite)
      panel(B,g,0,4.24,.112,.99,1.49,'johnston-shield')
    }
    const wallU=s*6.60
    box(B,f,wallU,0,0,4.82,.32,1.0,granite)
    box(B,f,wallU,.30,0,4.85,3.09,.75,0xffdcc3,'brick')
    box(B,f,wallU,3.39,0,4.95,.18,1.0,granite)
    const wing=reframe(f,s*8.95,0)
    box(B,wing,0,0,0,.86,3.62,.93,0xf6d6bb,'brick')
    box(B,wing,0,3.61,0,1.03,.19,1.11,granite)
    ellipsoid(B,wing,0,4.01,0,.23,.27,.23,granite)
    for(const side of [-1,1]){
      const g=reframe(f,wallU,.383*side,side*f.nx,side*f.nz)
      arched(B,g,0,.43,.03,1.00,1.96,'brick',granite,.11)
    }
    // Curving limestone shoulders step the shorter outer wall into the high pier.
    const pts=[[s*4.21,5.02],[s*4.40,4.53],[s*4.75,4.16],[s*5.08,3.95],[s*5.47,3.78],[s*5.91,3.65],[s*6.35,3.56]]
    for(let i=1;i<pts.length;i++){
      const [a,h]=pts[i-1],[b,hh]=pts[i]
      for(const d of [-.4,.4])B.quad('stone',0xdfd0b2,f.p(a,3.50,d),f.p(b,3.50,d),f.p(b,hh,d),f.p(a,h,d))
      B.quad('solid',cream,f.p(a,h,-.44),f.p(b,hh,-.44),f.p(b,hh,.44),f.p(a,h,.44))
    }
    // Leaves stand open into the Yard. The approach remains traversable.
    const hinge=f.p(s*2.76,0,-.08)
    const along=[f.tx*(-s)*.18-f.nx*.984,f.tz*(-s)*.18-f.nz*.984]
    const leaf=frame(hinge[0],hinge[2],along[1],-along[0])
    box(B,leaf,1.34,.22,0,2.73,.10,.09,iron)
    for(let i=0;i<=18;i++){
      const t=i/18,x=t*2.69,h=4.68-.45*t+.15*Math.sin(t*Math.PI)
      box(B,leaf,x,.26,0,i%6===0?.068:.034,h-.27,.043,iron)
      if(i%2===0)round(B,leaf,x,h,0,.072,.004,.14,iron,6)
    }
    for(const y of [.50,2.30,3.60])box(B,leaf,1.34,y,0,2.74,.071,.075,iron)
    for(let i=0;i<6;i++)scroll(B,leaf,i*.44+.18,3.88,.17,.22,i%2?1:-1,.045,.031)
  }
  const span=2.80, top=u=>5.16-.56*(u/span)**2
  const curve=Array.from({length:33},(_,i)=>{const u=span*(i/16-1);return [u,top(u)]})
  for(const lift of [0,.13])ribbon(B,f,curve.map(([u,y])=>[u,y+lift]),.084,.10,iron)
  for(const s of [-1,1]){
    ribbon(B,f,[[s*2.75,4.65],[s*2.69,5.30],[s*2.41,5.54],[s*2.12,5.49],[s*1.91,5.43],[s*1.66,5.78],[s*1.28,5.99],[s*.84,6.07],[s*.49,6.13],[0,6.51]],.067,.103,iron)
    for(let i=0;i<6;i++){
      const u=s*(.39+i*.404),y=top(u)
      scroll(B,f,u,y+.35,.22,.26,s,.13)
      scroll(B,f,u+s*.17,y+.50,.16,.19,-s,.13,.034)
    }
    ribbon(B,f,[[s*.29,6.10],[s*.06,6.29],[s*.29,6.41],[s*.42,6.24]],.040,.15,iron)
  }
  ribbon(B,f,arcPoints(0,5.84,.43,.45,0,Math.PI*2,36),.080,.138,iron)
  box(B,f,0,5.39,.15,.40,.69,.075,iron)
  for(const y of [5.63,5.9])box(B,f,0,y,.20,.25,.042,.03,0xab9975)
  ribbon(B,f,[[0,6.0],[0,6.71]],.057,.12,iron)
  for(const s of [-1,1])ribbon(B,f,[[0,6.42],[s*.13,6.58],[s*.15,6.65]],.041,.12,iron)
}

export function addYardClassic(B,building,helpers){
  const fn={'318-14':harvardHall,'318-16':universityHall,'318-17':severHall,'318-29':boylston}[building.id]
  if(fn)fn(B,helpers)
}
export function addJohnstonGate(B,helpers){johnston(B,helpers)}
