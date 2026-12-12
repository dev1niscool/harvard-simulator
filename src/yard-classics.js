import {addJohnHarvardStatue} from './john-harvard-statue.js'
// Wall origins and lengths are from the Cambridge LOD2+ facades, in scene metres.
// Reference elevations and texture attributions are in assets/references/yard-classics.
const cream=0xe4dcca, granite=0xbcb7a9, iron=0x31352f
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

// Harvard Hall, south front. The fan above the entry is a segment of a
// circle, distinct from the full round window high in the brick tympanum.
function southEntry(B,f,H){
  const {box,round}=H
  const crown=x=>7.35+.58*(1-(x/2.06)**2)
  for(let i=0;i<28;i++){
    const l=(i/14-1)*2.06,r=((i+1)/14-1)*2.06
    B.quad('solid',0x988a74,f.p(l,7.24,.36),f.p(r,7.24,.36),f.p(r,crown(r),.36),f.p(l,crown(l),.36))
    B.quad('solid',granite,f.p(l,crown(l),.03),f.p(l,crown(l),.63),f.p(r,crown(r),.63),f.p(r,crown(r),.03))
    ribbon(B,f,[[l,crown(l)],[r,crown(r)]],.145,.635,white)
  }
  for(const side of [-1,1]){
    // End blocks and stepped shoulders of the granite cheek walls.
    for(let i=0;i<6;i++)box(B,f,side*1.86,.10,.27+(5-i)*.30,.34,.18+(i+1)*.21,.34,granite)
    for(const v of [.47,1.70]){
      const h=v<1?1.16:.34
      box(B,f,side*1.64,h,v,.055,.92,.055,iron)
      round(B,f,side*1.64,h+.88,v,.072,.04,.12,iron,8)
    }
    const rail=[[.43,2.08],[1.75,1.25],[1.96,1.25]]
    const edge=reframe(f,side*1.64,0,-f.tx,-f.tz)
    ribbon(B,edge,rail,.065,.028,iron)
    ribbon(B,edge,rail,.065,-.028,iron)
    for(let i=1;i<rail.length;i++){
      const [v,h]=rail[i-1],[vv,hh]=rail[i]
      B.quad('solid',iron,edge.p(v,h+.03,-.028),edge.p(v,h+.03,.028),edge.p(vv,hh+.03,.028),edge.p(vv,hh+.03,-.028))
    }
    box(B,f,side*1.85,.11,1.83,.44,.68,.44,granite)
    box(B,f,side*1.85,.79,1.83,.51,.087,.51,cream)
  }
  box(B,f,0,6.29,.44,.067,.067,.88,iron)
  round(B,f,0,5.95,.81,.028,.028,.40,iron,6)
  wallLamp(B,f,0,5.48,.81,H)
  // Radial muntins in the circular gable light.
  const y=12.91
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16
    const pt=(a,r,v)=>f.p(r*Math.cos(a),y+r*Math.sin(a),v)
    B.tri('solid',0x313b3b,f.p(0,y,.10),pt(a,.53,.10),pt(b,.53,.10))
    B.quad('solid',cream,pt(a,.53,.15),pt(b,.53,.15),pt(b,.635,.15),pt(a,.635,.15))
    B.quad('solid',granite,pt(a,.635,.15),pt(b,.635,.15),pt(b,.635,0),pt(a,.635,0))
    if(i%4===0)ribbon(B,f,[[0,y],[.54*Math.cos(a),y+.54*Math.sin(a)]],.047,.145,white)
  }
}

function wallLamp(B,f,u,y,v,{box,round}){
  round(B,f,u,y,v,.11,.17,.40,0xc2bda7,4)
  for(const sign of [-1,1])box(B,f,u+sign*.108,y,v+.064,.031,.415,.031,iron)
  round(B,f,u,y-.057,v,.065,.15,.072,iron,4)
  round(B,f,u,y+.40,v,.24,.046,.154,iron,4)
  round(B,f,u,y+.55,v,.055,.028,.065,iron,6)
}

function harvardHall(B,H){
  const {box,round}=H
  const south=[
    [frame(-111.20,-422.04,-.236,.972),11.04,7.23,false],
    [frame(-100.60,-419.72,-.236,.972),10.65,11.96,true],
    [frame(-90.09,-416.84,-.236,.972),11.12,7.23,false]
  ]
  const long=frame(-96.58,-436.50,.236,-.972)
  const endW=frame(-114.25,-433.9,-.972,-.235),endE=frame(-82.1,-426.3,.972,.235)
  for(const [f,len,h,central] of [...south,[long,33.3,11.96,false],[endW,12.8,11.96,false],[endE,12.8,11.96,false]]){
    const longBack=f===long, end=f===endW||f===endE
    // The basement lights and masonry between them belong to the cut survey wall.
    if(central)for(let s=0;s<6;s++)box(B,f,0,0,.27+(5-s)*.30,3.4,(s+1)*.21,.35,granite)
    for(const [y,d,t] of [[1.43,.32,.18],[h-.30,.38,.14],[h-.12,.56,.22]])box(B,f,0,y,.09,len+.15,t,d,cream)
    if(central)southEntry(B,f,H)
    if(!central&&!longBack&&!end){
      balustrade(B,f,h+.08,len,.04,H)
      const side=f.x< -100?1:-1
      box(B,f,side*(len/2-.26),1.97,.23,.18,.10,.52,iron)
      wallLamp(B,f,side*(len/2-.26),2.05,.44,H)
    }
    if(!longBack){
      const y=central?7.23:h
      for(const [a,t,d] of [[-.69,.09,.29],[-.58,.21,.22],[-.36,.095,.445],[-.046,.10,.68]])box(B,f,0,y+a,.11,len,t,d,cream)
      const count=Math.round(len/.57)
      for(let i=0;i<count;i++)box(B,f,(i+.5-count/2)*len/count,y-.53,.272,.138,.22,.305,0xccc4b3)
      for(const sign of [-1,1]){
        const u=sign*(len/2-.094)
        round(B,f,u,.19,.26,.065,.065,y-.41,0x756f65,8)
        round(B,f,u,y-.39,.26,.074,.158,.25,iron,8)
      }
    }
    if(end) {
      // The short ends carry a chimney against an uninterrupted brick gable.
      box(B,f,0,12.9,-1.0,1.18,3.16,.85,0xb78471,'brick')
    }
  }
  const g=frame(-98.02,-430.28,.236,-.972)
  // A white octagonal drum sits in the middle of the intersection of four roofs.
  for(const [y,lo,hi,h,c] of [[14.27,2.18,1.98,.48,cream],[14.72,1.99,1.94,2.27,white],[16.98,2.0,2.16,.19,granite],[17.16,2.16,1.83,.29,white],[20.91,1.91,1.97,.32,cream],[21.21,1.97,1.63,.48,0x9b9e95],[21.68,1.64,1.03,.62,0xa8aaa1],[22.29,1.04,.45,.40,0xadb1a9],[22.67,.44,.08,.19,0x92968c],[22.86,.055,.04,.55,0x665f4f]])round(B,g,0,y,0,lo,hi,h,c,8)
  // The gilded vane projects above the leaded octagon.
  round(B,g,0,23.27,0,.085,.065,.23,0xb89748,8)
  box(B,g,0,23.53,0,1.02,.043,.054,0xc5a154)
  B.tri('solid',0xb69850,g.p(-.62,23.55),g.p(-.34,23.68),g.p(-.34,23.43))
  for(let i=0;i<8;i++){
    const theta=i*Math.PI/4+.22,nx=Math.cos(theta),nz=Math.sin(theta)
    const f=frame(g.x+nx*1.587,g.z+nz*1.587,nx,nz)
    // A visitor can see sky through opposite arches of the open timber lantern.
    const half=.665,r=.455,spring=20.15,ceiling=20.94
    for(const side of [-1,1])box(B,f,side*(half+r)/2,17.43,-.04,half-r,3.50,.29,white)
    for(let j=1;j<=12;j++){
      const points=arcPoints(0,spring,r,.51,(j-1)*Math.PI/12,j*Math.PI/12,1)
      const [[a,y],[b,yy]]=points
      for(const v of [.10,-.19])B.quad('solid',white,f.p(a,y,v),f.p(b,yy,v),f.p(b,ceiling,v),f.p(a,ceiling,v))
      B.quad('solid',cream,f.p(a,y,.10),f.p(b,yy,.10),f.p(b,yy,-.19),f.p(a,y,-.19))
    }
    box(B,f,0,17.43,-.02,half*2,.18,.33,cream)
    const o=frame(g.x+nx*1.79,g.z+nz*1.79,nx,nz)
    for(let j=1;j<=14;j++){const corners=arcPoints(0,15.84,.24,.24,(j-1)*Math.PI/7,j*Math.PI/7,1);B.tri('solid',iron,o.p(0,15.84,.067),...corners.map(p=>o.p(...p,.069)))}
  }
}

function boylston(B,H){
  const {box,panel,roofFace}=H
  const faces=[[-34.24,-272.47,.230,-.973,10.8,2],[-22.56,-270.36,.230,-.973,12.9,3],[-11.16,-267.0,.230,-.973,10.8,2],[-27.48,-249.36,-.230,.973,34.5,7],[-41.89,-263.52,-.973,-.229,20.9,4],[-8.28,-255.56,.973,.229,20.9,4]]
  for(const [x,z,nx,nz,length,count] of faces){
    const f=frame(x,z,nx,nz)
    // A steep slate apron and projecting dormers give the Second Empire upper storey its silhouette.
    const back=.060
    B.quad('slate',0xb6bfcc,f.p(-length/2,13.64,.48),f.p(length/2,13.64,.48),f.p(length/2,19.36,back),f.p(-length/2,19.36,back),[0,0],[length/5,0],[length/5,1],[0,1])
    const dormers=length>30?3:1+(length>17?1:0)
    for(let k=0;k<dormers;k++){
      const u=(k+.5-dormers/2)*length/dormers,w=count===3?6.1:5.10
      box(B,f,u,14.14,.17,w,4.23,.85,0x7c8181)
      for(let j=0;j<3;j++){
        const a=u+(j-1)*(w-.49)/3
        const paneWidth=(w-1.33)/3,glass='../yard-architecture/yard-pane'
        // The tall modern dormer casements share Boylston's bronze meeting rails.
        // The pane sits behind the projecting jambs and their stone sill.
        const material=B.yardPane?.({x:f.x,z:f.z,at:f.p},{u:a,y:14.86},glass)||glass
        panel(B,f,a,14.86,.605,paneWidth,2.88,material,0xbdc1c2)
        for(const sign of [-1,1])box(B,f,a+sign*(paneWidth*.5+.057),14.70,.70,.113,3.18,.29,granite)
        box(B,f,a,14.72,.72,paneWidth+.25,.14,.35,granite)
        box(B,f,a,17.76,.72,paneWidth+.25,.16,.32,granite)
        box(B,f,a,14.86,.635,.042,2.88,.046,0x514e43)
        box(B,f,a,17.04,.636,paneWidth,.061,.052,0x514e43)
      }
      box(B,f,u,18.36,.18,w+.3,.17,1.1,granite)
      if(count===3)roofFace(B,f,u,18.5,.18,w+.35,.80,1.12,granite)
    }
  }
}

function universityHall(B,H){
  const {box,round}=H
  const faces=[[-14.18,-386.20,-.974,-.228,44],[1.84,-382.42,.974,.228,44],[-1.16,-405.71,.230,-.973,16.45],[-11.18,-362.90,-.230,.973,16.46]]
  for(const [x,z,nx,nz,len] of faces){
    const f=frame(x,z,nx,nz),long=len>20
    for(const [y,h,d] of [[1.19,.17,.26],[5.7,.14,.32],[11.86,.19,.36],[12.45,.28,.62],[12.88,.24,.87]])box(B,f,0,y,.055,len+.12,h,d,cream)
    for(const u of !long?[]:nx>0?[0]:[-12,12]){
      for(const d of [-1,1]){
        const axis=u+d*1.59
        box(B,f,axis,1.38,.24,.69,.20,.67,granite)
        for(const [base,r0,r1,h] of [[1.58,.34,.34,.07],[1.65,.34,.29,.07],[1.72,.29,.32,.06],[1.78,.32,.275,.09],
          [11.26,.24,.29,.08],[11.34,.29,.29,.055],[11.395,.29,.355,.115]])round(B,f,axis,base,.24,r0,r1,h,cream,20)
        const point=(i,y,r)=>f.p(axis+r*Math.cos(i*Math.PI/30),y,.24+r*Math.sin(i*Math.PI/30))
        const flute=i=>i%3?.019:0
        for(let i=0;i<60;i++)B.quad('solid',i%3===1?0xd5cdbd:cream,
          point(i,1.87,.275-flute(i)),point(i+1,1.87,.275-flute(i+1)),
          point(i+1,11.26,.24-flute(i+1)),point(i,11.26,.24-flute(i)))
        box(B,f,axis,11.51,.24,.75,.22,.69,cream)
        box(B,f,axis,11.73,.24,.86,.085,.78,white)
      }
      for(let k=0;k<8;k++)box(B,f,u,0,.47+(7-k)*.31,3.33,(k+1)*.174,.36,granite)
    }
    const count=Math.round(len/.57)
    for(let j=0;j<count;j++)box(B,f,(j+.5-count*.5)*len/count,12.265,.21,.165,.181,.27,0xc6bfaf)
    box(B,f,0,12.17,.103,len+.10,.087,.37,cream)
    if(long)balustrade(B,f,13.04,len-.58,-.18,H,.70)
  }
  addJohnHarvardStatue(B,frame(-16.27,-384.92,-.974,-.228),H.box,H.statue)
}

function severHall(B,H){
  const {box,panel,roofFace}=H, west=frame(111.74,-377.04,-.973,-.230)
  // The west gate, granite stairs and deep archivolts are built in yard-facade-depth.js.
  // The west pavilion has two sets of five sashes and a carved terracotta apron.
  panel(B,west,0,5.53,.36,7.54,.70,'sever-spandrel')
  panel(B,west,0,10.03,.30,7.58,.71,'sever-spandrel')
  roofFace(B,west,0,15.06,.10,10.26,2.57,1.05,0x9c6151)
  panel(B,west,0,15.1,.66,9.30,.56,'sever-head')
  for(const s of [-1,1])ribbon(B,west,[[s*5.25,15.14],[0,17.86]],.23,.69,clay)
  const faces=[[113.89,-384.42,-.973,-.230,6.1],[110.35,-369.48,-.973,-.230,6.1],[107.13,-355.87,-.973,-.230,11.0],[117.17,-398.29,-.973,-.230,11.3],[117.26,-347.83,-.232,.973,23.4],[129.92,-350.45,.973,.230,11.0],[134.94,-371.67,.973,.230,21.6],[139.98,-392.96,.973,.230,11.1],[129.87,-401.09,.232,-.973,23.4]]
  for(const [x,z,nx,nz,len] of faces){
    const f=frame(x,z,nx,nz)
    for(const [y,h,mat] of [[1.20,.19,brick],[5.71,.12,clay],[10.30,.14,clay],[14.65,.27,brick],[15.28,.20,clay]])box(B,f,0,y,.09,len+.05,h,.32,mat)
  }
  // Rounded bays and their sashes follow the individual survey facets.
}

function scroll(B,f,x,y,rx,ry,mirror,v,width=.042) {
  const tail=[]
  for(let i=0;i<30;i++){
    const t=i/29,r=1-t*.88,angle=t*Math.PI*2.05-.75*Math.PI
    tail.push([x+mirror*rx*r*Math.cos(angle),y+ry*r*Math.sin(angle)])
  }
  ribbon(B,f,tail,width,v,iron)
}
function ellipsoid(B,f,u,y,v,ru,ry,rv,color,lean=0){
  const rings=7,segments=12
  const P=(a,b)=>f.p(u+ru*Math.cos(a)*Math.sin(b),y+ry*Math.cos(b),v+rv*Math.sin(a)*Math.sin(b)+lean*Math.cos(b))
  for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,aa=(i+1)*2*Math.PI/segments,b=j*Math.PI/rings,bb=(j+1)*Math.PI/rings
    B.quad('solid',color,P(a,b),P(aa,b),P(aa,bb),P(a,bb))
  }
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
    // The outer piers stop before the two independent pedestrian lanes.
    const wallU=s*5.43
    box(B,f,wallU,0,0,2.46,.32,1.0,granite)
    box(B,f,wallU,.30,0,2.49,3.09,.75,0xffdcc3,'brick')
    box(B,f,wallU,3.39,0,2.58,.18,1.0,granite)
    const wing=reframe(f,s*6.67,0)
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
