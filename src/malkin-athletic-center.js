// 39 Holyoke Street. The College tour (294469) supplies the entry, the 2017
// Crimson photograph (405-20) the north arcade, grille divisions and trim,
// and the Cambridge assessor view the corner returns. Carry the side rhythm
// around the less documented service elevations. All dimensions in metres.
import {createElevationBatch,elevationFrame} from './house-upgrades.js'
import {configureGlazing,windowOptics} from './window-glazing.js'
import {groundWalls,entranceFrame} from './yard-upgrades.js'

const masonry='kirk-masonry',granite='../monuments/widener-stone-cheek'
const stone=0xcabb9f,pale=0xebe3d0,shade=0x978670,iron=0x312f2b,sash=0xedece5
const sides=[-1,1],spring=7.4,landing=1.945,glass='solid-glass',lit='solid-glass-lit'
const pi=Math.PI,n=16

// Preserve the brick courses wherever the wall is split along an arch.
function bond(B,f,points,d=0,c=0xffe3db){
  const uv=points.map(([x,y])=>[x/5.28,y/4.85])
  const at=points.map(([x,y])=>f.at(x,y,d))
  for(let i=1;i<points.length-1;i++){
    const tri=[0,i,i+1]
    B.tri(masonry,c,tri.map(j=>at[j]),tri.map(j=>uv[j]))
  }
}
function field(B,f,l,r,b,t,d,c){
  if(r<=l||t<=b)return
  bond(B,f,[[l,b],[r,b],[r,t],[l,t]],d,c)
}
function strip(B,f,a,b,width,d,color,thickness=0){
  const x=b[0]-a[0],y=b[1]-a[1],k=width/(2*Math.hypot(x,y))
  const pt=(p,s,v)=>f.at(p[0]-s*y*k,p[1]+s*x*k,v)
  B.quad('solid',color,pt(a,-1,d),pt(b,-1,d),pt(b,1,d),pt(a,1,d))
  if(thickness)for(const s of sides)B.quad('solid',color,pt(a,s,d),pt(b,s,d),pt(b,s,d-thickness),pt(a,s,d-thickness))
}

// Recess the glass and surround it with the dark brick return, white casing,
// moving sash and fine applied bars. Meeting rails remain at all distances.
function windowBay(B,f,x,base,w,h,columns,rows,light,arched=false){
  const l=x-w/2,r=x+w/2,top=base+h
  B.panel(f,light,x,base,-.225,w,h,light===glass?0x435159:0x77756e)
  for(const side of sides){
    const u=x+side*w/2
    B.quad('solid',0x68483b,f.at(u,base),f.at(u,top),f.at(u,top,-.225),f.at(u,base,-.225))
    B.panel(f,'solid',u-side*.052,base,-.106,.105,h,sash)
  }
  for(const y of [base,top]){
    if(!arched||y===base)B.quad('solid',shade,f.at(l,y),f.at(r,y),f.at(r,y,-.225),f.at(l,y,-.225))
    B.panel(f,'solid',x,y===base?y:y-.084,-.111,w,.084,sash)
  }
  if(!arched)B.block(f,x,base-.064,-.034,w+.11,.082,.25,pale)
  const h0=base+.043,h1=top-.042
  const meet=arched?6:rows/2
  if(meet<rows)B.block(f,x,h0+(h1-h0)*meet/rows-.038,-.14,w-.19,.074,.104,sash)
  B.fine(()=>{
    for(let i=1;i<columns;i++)B.panel(f,'solid',l+.05+i*(w-.1)/columns,base,-.167,.037,h,sash)
    for(let i=1;i<rows;i++)if(i!==meet)B.panel(f,'solid',x,h0+i*(h1-h0)/rows-.019,-.159,w,.038,sash)
    for(const side of sides)B.panel(f,'solid',x+side*(w/2-.026),base,-.056,.052,h,0xc1b9ab)
  })
}

function upperFloors(B,f,width,pitch,index){
  for(const [b,t,y,w,h,rows] of [[11.25,14.53,11.96,1.9,1.91,4],[14.53,f.eave,16.28,2.38,4.11,10]]){
    for(let i=-5;i<=5;i++){
      const x=i*pitch,l=x-w/2,r=x+w/2
      field(B,f,i===-5?-width/2:x-pitch/2,l,b,t)
      field(B,f,r,i===5?width/2:x+pitch/2,b,t)
      field(B,f,l,r,b,y)
      field(B,f,l,r,y+h,t)
      const dark=rows===4?[-4,-3,0,4,5]:[-5,-1,3]
      windowBay(B,f,x,y,w,h,6,rows,dark.includes(i*(index%2?-1:1))?glass:lit)
      // Two ventilating sash on the Holyoke mezzanine.
      if(index===0&&rows===4&&(i===-2||i===1)){
        B.panel(f,'solid',x,y+1.45,-.19,1.76,.42,0x343a39)
        for(let k=0;k<4;k++)B.panel(f,'solid',x,y+1.45+.11*k,-.177,1.76,.045,sash)
      }
    }
  }
  for(let i=-6;i<=5;i++){
    const x=(i+.5)*pitch
    field(B,f,x-.37,x+.37,14.9,21.33,.122)
    for(const s of sides){
      const u=x+s*.37
      B.quad('solid',0x714939,f.at(u,14.9),f.at(u,21.33),f.at(u,21.33,.122),f.at(u,14.9,.122))
    }
    B.fine(()=>{
      for(const [y,w,h] of [[14.94,1,.19],[15.13,.87,.094],[20.82,.85,.12],[20.94,1.02,.18]])B.block(f,x,y,.095,w,h,.29,stone)
    })
  }
}

// The lower windows have three concentric rings, eight radiating divisions,
// a soldier-brick archivolt and an individual projecting limestone key.
function fan(B,f,x,r,material){
  const at=(i,R,d=0)=>f.at(x+R*Math.cos(i*pi/n),spring+R*Math.sin(i*pi/n),d)
  const rim=(i,lo,hi,d,c)=>B.quad('solid',c,at(i,lo,d),at(i,hi,d),at(i+1,hi,d),at(i+1,lo,d))
  for(let i=0;i<n;i++){
    const a=i*pi/n,b=(i+1)*pi/n,l=x+r*Math.cos(b),u=x+r*Math.cos(a)
    bond(B,f,[[l,spring+r*Math.sin(b)],[u,spring+r*Math.sin(a)],[u,11.25],[l,11.25]])
    B.tri(material,material===lit?0x77756e:0x435159,[f.at(x,spring,-.225),at(i,r,-.225),at(i+1,r,-.225)])
    B.quad('solid',0x654538,at(i,r,.035),at(i+1,r,.035),at(i+1,r,-.225),at(i,r,-.225))
    rim(i,r-.105,r,-.10,sash)
    rim(i,r,r+.41,.022,i%2?0x854d3f:0x8e5442)
    B.fine(()=>{
      rim(i,r+.41,r+.445,.05,0x643d32)
      for(const R of [.137,.402,.665])rim(i,R*r-.02,R*r+.02,-.148,sash)
      for(let j=0;j<4;j++){
        const t=i+j/4
        B.quad('solid',0xb28b77,at(t,r,.032),at(t,r+.41,.032),at(t+.04,r+.41,.032),at(t+.04,r,.032))
      }
    })
  }
  for(let i=1;i<8;i++){
    const at=R=>[x+R*Math.cos(i*pi/8),spring+R*Math.sin(i*pi/8)]
    strip(B,f,at(.13*r),at(r-.08),.045,-.136,sash)
  }
  const base=spring+r-.01,top=base+.83
  const pt=(s,t,d)=>f.at(x+s*(t?.274:.175),t?top:base,d)
  B.quad('solid',pale,pt(-1,0,.19),pt(1,0,.19),pt(1,1,.19),pt(-1,1,.19))
  for(const s of sides)B.quad('solid',shade,pt(s,0,.19),pt(s,1,.19),pt(s,1,0),pt(s,0,0))
  for(const t of [0,1])B.quad('solid',stone,pt(-1,t,.19),pt(1,t,.19),pt(1,t,0),pt(-1,t,0))
}

function portal(B,f,x){
  // Stepped limestone archivolts frame two painted and panelled door leaves.
  B.block(f,x,landing-.078,-.12,3.08,.08,.58,stone)
  B.panel(f,'solid',x,landing,-.373,2.04,3.18,0x161818)
  for(const s of sides){
    const u=x+s*.461
    B.block(f,u,landing,-.345,.90,3.065,.055,0x202726)
    for(const [y,h] of [[2.13,.91],[3.25,.38],[3.82,.83],[4.78,.14]]){
      B.panel(f,'solid',u,y,-.31,.728,h,0x101719)
      B.panel(f,'solid',u,y+.035,-.299,.685,h-.06,0x333938)
      B.panel(f,'solid',u,y+.058,-.292,.625,h-.105,0x1c2424)
    }
    if(x===8.86){
      // The north pair is in use in the tour panorama. Brushed pulls run
      // almost the full height, with a small notice on the left leaf.
      B.block(f,x+s*.094,2.16,-.179,.044,2.46,.051,0xbbbfbe)
      for(const y of [2.29,3.23,4.50])B.block(f,x+s*.094,y,-.247,.051,.067,.156,0x959a99)
      B.block(f,u,3.01,-.215,.76,.057,.09,0xa8a59a)
      B.block(f,u,2.008,-.293,.84,.186,.061,0x706e65)
      for(let i=0;i<12;i++){
        const point=t=>f.at(u+.089*Math.cos(t*pi/6),3.279+.089*Math.sin(t*pi/6),-.271)
        B.tri('solid',0xdcd5ba,[point(i),point(i+1),f.at(u,3.279,-.271)])
      }
    }else{
      B.block(f,x+s*.095,2.97,-.238,.04,.44,.045,0xb5a083)
      for(const y of [2.97,3.37])B.block(f,x+s*.095,y,-.28,.045,.042,.105,0x947e5d)
    }
    B.block(f,x+s*1.22,landing,-.16,.61,3.66,.45,stone)
    for(const [offset,w,d,h,c] of [[.97,.096,.094,3.22,pale],[1.093,.135,.145,3.33,0xb9ad9a],
         [1.202,.113,.211,3.45,pale],[1.34,.158,.246,3.58,0xe1d8c4],[1.465,.087,.305,3.65,pale]]){
      B.block(f,x+s*offset,landing,d/2,w,h,d,c)
    }
  }
  for(const [y,w,h,d,c] of [[5,2.03,.132,.086,pale],[5.13,2.33,.11,.143,stone],
    [5.24,2.53,.10,.21,pale],[5.34,2.84,.22,.266,0xd5c6af],[5.56,3.07,.09,.35,stone],
    [5.65,3.25,.09,.45,pale],[5.74,3.05,.135,.32,shade],[5.875,3.27,.111,.50,pale]]){
    B.block(f,x,y,(d-.36)/2,w,h,d+.36,c)
  }
  const tip=6.8
  B.tri('solid',stone,[f.at(x-1.55,5.96,.17),f.at(x+1.55,5.96,.17),f.at(x,tip,.17)])
  for(const s of sides){
    strip(B,f,[x+1.65*s,5.91],[x,tip],.15,.50,pale,.37)
    strip(B,f,[x+1.36*s,5.94],[x,tip-.16],.063,.296,pale,.13)
    B.fine(()=>{
      for(let i=0;i<7;i++){
        B.block(f,x+s*(.13+i*.207),5.735,.367,.096,.144,.13,pale)
        B.block(f,x+s*(.099+i*.185),6.51-i*.097,.317,.097,.105,.135,pale)
      }
    })
  }
  windowBay(B,f,x,5.955,3.04,spring-5.955,10,4,glass,true)
}

function arcade(B,f,width,pitch,index){
  const front=index===0
  const centers=front?[-18.83,-14.93,-8.86,-4.43,0,4.43,8.86,14.93,18.83]
    :Array.from({length:11},(_,i)=>(i-5)*pitch)
  let prev=-width/2
  const pier=(l,r)=>{
    field(B,f,l,r,0,11.25)
    for(const [y,h] of [[3.145,.21],[spring-.14,.28]])B.block(f,(l+r)/2,y,.034,r-l,h,.09,pale)
  }
  centers.forEach((x,i)=>{
    const entry=front&&Math.abs(x)<9,r=entry?1.52:1.265
    const material=entry||[2,3,8].includes((i+index)%11)?glass:lit
    pier(prev,x-r)
    field(B,f,x-r,x+r,0,entry?landing:3.355)
    if(entry)portal(B,f,x)
    else{
      B.block(f,x,3.145,-.078,r*2,.21,.369,pale)
      windowBay(B,f,x,3.355,r*2,spring-3.355,8,10,material,true)
    }
    fan(B,f,x,r,material)
    prev=x+r
  })
  pier(prev,width/2)
}

// Banded masonry at the corners wraps around both adjacent walls. Keep the
// stone belts unbroken between the pilasters and the dark modillion cornice.
function trim(B,f,w){
  for(const [y,h,p,c] of [[0,.29,.067,shade],[11.03,.12,.118,shade],[11.15,.09,.19,stone],
      [11.24,.19,.265,pale],[11.43,.062,.326,stone],[14.34,.091,.125,shade],[14.43,.14,.19,stone],
      [14.57,.065,.23,shade],[14.635,.255,.35,stone],[14.89,.082,.415,pale],
      [21.116,.08,.25,stone],[21.196,.315,.20,pale],[21.511,.095,.31,iron],
      [21.606,.167,.38,0x594f46],[21.773,.133,.51,iron],[22.27,.124,.88,0x695c4f],
      [22.394,.106,.959,iron],[22.5,.18,1.02,0x766657],[22.68,.102,1.10,0x473d38]]){
    B.block(f,0,y,p/2,w+2*p,h,p,c)
    B.quad('solid',shade,f.at(-w/2-p,y,p),f.at(w/2+p,y,p),f.at(w/2+p,y),f.at(-w/2-p,y))
  }
  B.fine(()=>{
    for(const s of sides)for(const [lo,hi,count] of [[.29,3.145,6],[3.355,7.26,8],[7.54,11.03,7],[11.5,14.34,6],[14.972,21.116,13]]){
      const left=s*w/2,edge=left-s*1.41,step=(hi-lo)/count
      for(let j=0;j<count;j++){
        const y=lo+step*j+.024,top=y+step-.044
        const l=Math.min(edge,left+s*.13),r=Math.max(edge,left+s*.13)
        field(B,f,l,r,y,top,.13,0xfbe6de)
        B.quad('solid',0x6a443a,f.at(l,y,.13),f.at(r,y,.13),f.at(r,y),f.at(l,y))
        B.quad('solid',0x9b6652,f.at(l,top,.13),f.at(r,top,.13),f.at(r,top),f.at(l,top))
        B.quad('solid',0x855443,f.at(edge,y),f.at(edge,top),f.at(edge,top,.13),f.at(edge,y,.13))
      }
    }
    const count=Math.round(w/.573)
    for(let i=0;i<=count;i++){
      const x=w*(i/count-.5)
      B.block(f,x,21.905,.57,.25,.37,.42,0x635445)
      B.quad('solid',iron,f.at(x-.125,21.905,.36),f.at(x+.125,21.905,.36),f.at(x+.125,21.905,.78),f.at(x-.125,21.905,.78))
    }
  })
}

// The survey has 7, 6, 7 and 6 eyebrow vents. Collect the outward-facing
// facets of each cheek independently, retaining measured shifts in both
// setback and sill height rather than forcing all the vents onto one plane.
function vents(B,f,raw){
  const faces=[]
  for(let j=0;j<raw.length;j+=9){
    if(raw[j+1]<23||raw[j+1]>27)continue
    const local=i=>{
      const x=raw[j+i]-f.x,z=raw[j+i+2]-f.z
      return [x*f.nz-z*f.nx,raw[j+i+1],x*f.nx+z*f.nz]
    }
    const v=[local(0),local(3),local(6)]
    if(v.some(p=>p[2]<-3.25||p[2]>-1.4))continue
    const dx=v.map(p=>p[0]),depth=v.map(p=>p[2])
    if(Math.max(...depth)-Math.min(...depth)>.11)continue
    faces.push({v,l:Math.min(...dx),r:Math.max(...dx)})
  }
  const groups=[]
  for(const face of faces.sort((a,b)=>a.l-b.l)){
    let group=groups.at(-1)
    if(!group||face.l>group.r+.08)groups.push(group={r:face.r,points:[]})
    group.points.push(...face.v)
    group.r=Math.max(group.r,face.r)
  }
  for(const {points} of groups){
    const min=i=>Math.min(...points.map(p=>p[i])),max=i=>Math.max(...points.map(p=>p[i]))
    const x=(min(0)+max(0))/2,y=min(1),h=max(1)-y,r=(max(0)-min(0))/2,d=max(2)+.046
    const start=max(1)-.86
    B.panel(f,'solid',x,y-.084,d,r*2,h-.776,0x783a38)
    B.panel(f,'solid',x,y,d+.02,2*r-.40,h-.86,pale)
    B.panel(f,'solid',x,y,d+.042,2*r-.62,h-.86,iron)
    const arc=(i,inset,z)=>f.at(x+(r-inset)*Math.cos(i*pi/12),start+(.86-inset)*Math.sin(i*pi/12),d+z)
    for(let i=0;i<12;i++){
      B.tri('solid',iron,[f.at(x,start,d+.042),arc(i,.31,.042),arc(i+1,.31,.042)])
      for(const [a,b,c] of [[0,.2,0x7b3938],[.2,.31,pale]]){
        B.quad('solid',c,arc(i,a,.10),arc(i+1,a,.10),arc(i+1,b,.10),arc(i,b,.10))
      }
      B.fine(()=>{
        B.quad('solid',0x6b3835,arc(i,0,.10),arc(i+1,0,.10),arc(i+1,0,-.18),arc(i,0,-.18))
        B.quad('solid',stone,arc(i,.31,.10),arc(i+1,.31,.10),arc(i+1,.31,.04),arc(i,.31,.04))
      })
    }
    B.fine(()=>{
      for(let k=y+.13;k<start+.51;k+=.192){
        const w=(r-.31)*Math.sqrt(1-(Math.max(0,k-start)/.56)**2)
        B.quad('solid',sash,f.at(x-w,k,d+.14),f.at(x+w,k,d+.14),f.at(x+w,k+.075,d+.04),f.at(x-w,k+.075,d+.04))
      }
    })
  }
}

const lanternXs=[-12.57,12.14]
function lantern(B,f,x){
  // Scroll arm, flaring iron corners, luminous panels and a peaked bonnet.
  B.block(f,x,5.97,.082,.185,.79,.166,iron)
  B.block(f,x,6.39,.443,.098,.091,.735,iron)
  for(const [v,y] of [[.327,6.11],[.55,6.184],[.68,6.344]])B.block(f,x,y,v,.085,.079,.245,iron)
  const a=(i,w,y)=>f.at(x+w*Math.sin(pi*i/3),y,.792+w*Math.cos(pi*i/3))
  for(const [base,top,r,R,c] of [[6.432,6.635,.09,.09,iron],[6.635,6.755,.18,.273,iron],
    [6.755,7.597,.229,.342,0xf2d9a0],[7.597,7.69,.39,.403,iron],[7.69,7.91,.347,.068,iron],[7.91,8.05,.073,.028,iron]]){
    for(let i=0;i<6;i++){
      B.quad(base===6.755?lit:'solid',c,a(i,r,base),a(i+1,r,base),a(i+1,R,top),a(i,R,top))
      if(base===6.755){
        B.quad('solid',iron,a(i-.084,r+.021,base),a(i+.084,r+.021,base),a(i+.084,R+.021,top),a(i-.084,R+.021,top))
      }
    }
  }
}

// A single cutout page for the three-line iron name, the Crimson-coloured
// notices between doors and the little display case. Original fine print is
// not legible in the photographs, so represent it as ruled lines.
const signs='solid-mac-notices'
function signAtlas(T){
  if(typeof document==='undefined')return null
  const page=document.createElement('canvas')
  page.width=page.height=512
  const ctx=page.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#1d1512'
  ctx.font='bold 81px Georgia,serif'
  ctx.textAlign='center'
  for(const [i,line] of ['MALKIN','ATHLETIC','CENTER'].entries())ctx.fillText(line,256,76+76*i,464)
  ctx.fillStyle='#a30e2a';ctx.fillRect(0,256,256,256)
  ctx.strokeStyle='#e5caaf';ctx.lineWidth=4;ctx.strokeRect(9,265,238,237)
  ctx.font='bold 23px Georgia,serif';ctx.fillStyle='#fff4dc'
  ctx.fillText('HARVARD',128,310);ctx.fillText('ATHLETICS',128,336)
  for(let i=0;i<5;i++)ctx.fillRect(44+i*6,364+i*14,168-12*i,5)
  ctx.fillRect(118,460,20,20)
  ctx.fillStyle='#231e1a';ctx.fillRect(256,256,256,256)
  for(let i=0;i<2;i++){
    ctx.fillStyle='#f7efd6';ctx.fillRect(270+i*121,274,106,218)
    ctx.fillStyle='#625c56'
    for(let j=0;j<12;j++)ctx.fillRect(278+i*121,290+j*16,j%4?86:60,j%4?4:7)
  }
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function notices(B,f){
  const label=(x,y,d,w,h,l,r,b,t)=>{
    const p=[[x-w/2,y],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h]].map(pt=>f.at(...pt,d))
    const tex=[[l,b],[r,b],[r,t],[l,t]]
    for(const tri of [[0,1,2],[0,2,3]])B.tri(signs,0xffffff,tri.map(i=>p[i]),tri.map(i=>tex[i]))
  }
  for(const x of [-6.645,2.215,6.645]){
    B.block(f,x,3.76,.029,.989,.685,.066,iron)
    label(x,3.764,.073,.976,.677,.004,.495,.004,.496)
  }
  label(8.40,3.73,-.268,.407,.558,.004,.495,.004,.496)
  label(12.24,4.37,.067,2.06,1.155,.004,.996,.507,.996)
  B.block(f,10.877,3.48,.074,.975,.686,.137,iron)
  label(10.877,3.492,.16,.962,.67,.506,.995,.004,.495)
  B.block(f,10.877,2.74,.039,.797,.353,.081,0x766347)
  B.block(f,11.006,4.74,.078,.178,.212,.161,0x9f2024)
  for(const x of lanternXs)lantern(B,f,x)
}

function stair(B,f){
  // The surveyed street flight has an intermediate landing and a narrower
  // upper run. Keep the same walkable treads and give them granite returns.
  const upper=29.9,lower=40.6,step=.34,rise=.16,landingDepth=.85,middle=1+step*8
  function tread(d,w,y,length,row){
    const a=d-length,b=d,l=-w/2,r=w/2
    const v=(row%3)*.192
    const pts=[[l,y,a],[r,y,a],[r,y,b],[l,y,b]]
    for(const [corners,tint,uv] of [[pts,0xf0e7da,[[0,v],[w/3.16,v],[w/3.16,v+length*.491],[0,v+length*.491]]],
      [[[l,.025,b],[r,.025,b],[r,y,b],[l,y,b]],0xcfc3ae,[[0,0],[w/3.16,0],[w/3.16,y/2],[0,y/2]]]]){
      for(const tri of [[0,1,2],[0,2,3]])B.tri(granite,tint,tri.map(i=>f.at(...corners[i])),tri.map(i=>uv[i]))
    }
    B.fine(()=>{
      for(let x=l+1.66+(row%2)*.908;x<r;x+=1.952){
        B.quad('solid',shade,f.at(x,y+.003,a),f.at(x+.012,y+.003,a),f.at(x+.012,y+.003,b),f.at(x,y+.003,b))
      }
    })
    for(const s of sides){
      const x=s*r
      B.quad('solid',stone,f.at(x,.025,a),f.at(x,.025,b),f.at(x,y,b),f.at(x,y,a))
    }
  }
  tread(1,upper,landing,1.04,0)
  for(let i=0;i<8;i++)tread(1+(i+1)*step,upper,.025+(12-i)*rise,step,i+1)
  tread(middle+landingDepth,lower,.025+4*rise,landingDepth,9)
  for(let i=0;i<4;i++)tread(middle+landingDepth+(i+1)*step,lower,.025+(4-i)*rise,step,i+10)
  for(const sign of sides){
    const flank=sign*(upper+lower)*.25,w=(lower-upper)/2
    B.block(f,flank,.025,middle/2,w,4*rise,middle,stone)
    // The terminating brick plinths step away from the stair. The sidewalk
    // beside the narrow lower flight remains clear.
    for(const [y,d,w0] of [[.665,1.48,5.31],[1.31,1.1,4.92],[1.955,.76,4.61]]){
      B.block(f,flank,y,d/2,w0,.532,d,0x875545)
      field(B,f,flank-w0/2,flank+w0/2,y,y+.531,d+.012)
      B.block(f,flank,y+.529,d/2,w0+.081,.126,d+.121,pale)
    }
    // The College panorama puts the upper pair between doors 1/2 and
    // 4/5. The lower flight has its own offset pair, clear of the landing.
    for(const [u,from,to,top,base] of [[sign*6.645,.8,middle-.12,2.90,1.76],[sign*9.26,middle+.45,middle+landingDepth+4*step-.09,1.68,1.094]]){
      B.fine(()=>{
        for(const [v,y,ground] of [[from,top,top>2?landing:.665],[to,base,top>2?.825:.185]]){
          B.block(f,u,ground+.003,v,.168,.03,.163,iron)
          B.block(f,u,ground+.033,v,.099,.076,.098,0x4e4438)
          B.block(f,u,y-.008,v,.069,.081,.082,0x4b4236)
        }
      })
      for(const sd of [-.032,.032])B.quad('solid',iron,f.at(u+sd,top,from),f.at(u+sd,base,to),f.at(u+sd,base+.065,to),f.at(u+sd,top+.065,from))
      for(const [v,y] of [[from,top],[to,base]])B.block(f,u,y-1.06,v,.062,1.09,.065,iron)
      for(const h of [0,.065])B.quad('solid',iron,f.at(u-.032,top+h,from),f.at(u-.032,base+h,to),f.at(u+.032,base+h,to),f.at(u+.032,top+h,from))
    }
  }
}

// These two high wall sconces are outside the ground-level lamp atlas.
// Reuse the dusk value and shade the nearby masonry in the existing draw,
// without adding a point light or shadow pass for either lantern.
function facadeLighting(T,scene,root,f){
  const m=root.getObjectByName('MAC/'+lit).material
  configureGlazing(T,scene,glass,m)
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=(shader,renderer)=>{
    previous.call(m,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lanternGlass=step(.8,diffuseColor.r);
      float pool=.73+.19*sin(dot(campusGlassWorld,vec3(.73,.58,-.31)))+.11*cos(campusGlassWorld.y*2.33);
      outgoingLight+=mix(vec3(.49,.30,.147)*pool*(1.-.86*grazing),vec3(2.8,1.48,.53),lanternGlass)*campusDusk;
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>key+'-gym-light'
  const positions=lanternXs.map(x=>new T.Vector3(...f.at(x,7.18,.792)))
  for(const name of ['solid',masonry,signs]){
    const mesh=root.getObjectByName('MAC/'+name),mat=mesh.material
    const prev=mat.onBeforeCompile,base=mat.customProgramCacheKey()
    mat.onBeforeCompile=(shader,renderer)=>{
      prev.call(mat,shader,renderer)
      shader.uniforms.macDusk=windowOptics(T,scene).dusk
      shader.uniforms.macLamps={value:positions}
      shader.vertexShader='varying vec3 macPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmacPosition=position;')
      shader.fragmentShader='varying vec3 macPosition; uniform float macDusk; uniform vec3 macLamps[2];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(macDusk>0. && macPosition.y<13.){
          vec3 l=macLamps[0]-macPosition,r=macLamps[1]-macPosition;
          float distance2=min(dot(l,l),dot(r,r));
          float weight=max(0.,1.-distance2/36.);
          outgoingLight+=vec3(1.4,.75,.34)*weight*weight*diffuseColor.rgb*macDusk/(1.+distance2);
        }
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>base+'-mac-lanterns'
  }
}

export function addMalkin(T,scene,building,raw){
  const B=createElevationBatch(T,scene,new URL('../assets/textures/',import.meta.url),'Malkin Athletic Center',[masonry,granite])
  B.setHouse('MAC')
  const walls=groundWalls(raw)
  let entryFrame
  for(const [i,angle] of [114,24,294,204].entries()){
    const wall=walls.find(w=>w.nx*Math.sin(angle*pi/180)-w.nz*Math.cos(angle*pi/180)>.999)
    if(!wall)continue
    const {nx,nz,corners}=wall
    const p=corners[0],q=corners.find(pt=>Math.hypot(pt[0]-p[0],pt[2]-p[2])>10)
    const width=Math.hypot(q[0]-p[0],q[2]-p[2])
    const f=elevationFrame((p[0]+q[0])/2,(p[2]+q[2])/2,nx,nz)
    f.eave=Math.max(...corners.map(p=>p[1]))
    const pitch=i%2?3.86:3.76
    arcade(B,f,width,pitch,i)
    upperFloors(B,f,width,pitch,i)
    trim(B,f,width)
    vents(B,f,raw)
    if(i===0){entryFrame=f;notices(B,f)}
  }
  const front=entranceFrame(walls,building.ring,114,.5)
  if(front)stair(B,{at:(x,y,d)=>front(-x,y,d)})
  B.finish()
  const root=scene.getObjectByName('Malkin Athletic Center')
  const noticesMesh=root.getObjectByName('MAC/'+signs)
  const atlas=signAtlas(T)
  if(atlas){
    noticesMesh.material.map=atlas
    noticesMesh.material.alphaTest=.4
  }else noticesMesh.visible=false
  noticesMesh.userData.noPlayerCollision=true
  facadeLighting(T,scene,root,entryFrame)
}
