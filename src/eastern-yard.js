// Sash axes read from Harvard Planning's elevations and aligned to each
// connected Cambridge survey wall. Coordinates are metres from the face centre.
import {box,gable,shaft,stairs} from './yard-upgrades.js'
import {roundPorch} from './yard-institutions.js'

const part=name=>'../eastern-yard/'+name
const stone=0xc2b9a6,light=0xd8d2c1,white=0xe1dccd,bronze=0x504a39
const clearPane='../yard-architecture/yard-pane'
const glass={depth:.24,glass:clearPane,trim:0xafa68f,cols:2,rows:2,bar:.047}
const spaced=(count,width)=>Array.from({length:count},(_,i)=>(i+.5-count/2)*width/count)
const along=(f,x,z)=>(x-f.x)*f.tx+(z-f.z)*f.tz
const near=(f,x,z,r=.65)=>Math.hypot(f.x-x,f.z-z)<r
const fill=(u,y,w,h,more={})=>({u,y,w,h,...glass,...more})
const leaf=(u,y,w,h,name,depth=.38)=>fill(u,y,w,h,{door:true,glass:part(name+'-door'),depth,sash:false,sill:false,reflect:false})
const names={'318-1':'canaday','318-10':'canaday','318-9':'canaday','318-23':'emerson','318-30':'houghton','318-35':'lamont','318-27':'loeb','318-15':'robinson','318-17':'sever'}
const brick={
  canaday:['loeb-brick',0xeac7ab,2.87,4.71],loeb:['loeb-brick',0xffffff,2.9,4.75],
  emerson:['loeb-brick',0xf1c9ac,2.92,4.74],robinson:['loeb-brick',0xf5dac4,2.88,4.71],
  houghton:['loeb-brick',0xeed5c2,2.94,4.76],sever:['sever-brick',0xf5ddd4,3.25,7.23],
  lamont:['lamont-brick',0xfff6e6,2.8,5.4]
}
function block(B,f,u,y,w,h,d,tint,v=d*.35){
  if(w>0&&h>0)box(B,f.at,u,y,v,w,h,d,tint)
}
function picture(B,f,mat,u,y,w,h,d,tint=0xffffff){
  const at=f.at
  B.quad(mat,tint,at(u-w/2,y,d),at(u+w/2,y,d),at(u+w/2,y+h,d),at(u-w/2,y+h,d))
}
function doorHardware(B,f,o,color=bronze){
  const d=-o.depth+.098
  block(B,f,o.u,o.y+.04,.067,o.h-.08,.068,color,d)
  block(B,f,o.u,o.y+o.h*.73,o.w-.08,.076,.068,color,d)
  for(const side of [-1,1]){
    const u=o.u+side*.09
    block(B,f,u,o.y+.94,.033,.34,.052,0xc0a976,d+.06)
    for(const y of [.95,1.26])block(B,f,u,o.y+y,.041,.031,.12,color,d+.035)
  }
}
function reflected(B,f,u,y,w,h,d){
  const mat=B.yardPane?.(f,{u,y,w,h},clearPane)||clearPane
  picture(B,f,mat,u,y,w,h,d)
}
function band(B,f,y,h,d,tint){block(B,f,0,y,f.len+.012,h,d,tint)}
function steppedHead(B,f,u,y,w){
  block(B,f,u,y,w,.14,.25,stone)
  block(B,f,u,y+.14,w+.24,.13,.44,light)
}
function surround(B,f,o,w=.19){
  if(o.door)doorHardware(B,f,o)
  for(const s of [-1,1])block(B,f,o.u+s*(o.w+w)/2,o.y,w,o.h,.24,light)
  steppedHead(B,f,o.u,o.y+o.h,o.w+w*2)
}
function disk(B,f,u,y,r,c,d){
  const count=r<.30?12:24
  for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count,b=(i+1)*2*Math.PI/count
    B.tri('solid',c,f.at(u,y,d),f.at(u+r*Math.cos(a),y+r*Math.sin(a),d),f.at(u+r*Math.cos(b),y+r*Math.sin(b),d))
  }
}


// Limestone medallions, small brackets and incised courses disappear first at
// distance. Keep the actual openings, piers and silhouettes in both meshes.
function closeDetail(B,draw){if(B.yardTrim)B.yardTrim('near',draw);else draw()}

function brickColumn(B,f,u,y,h,r,tint){
  // Wrapped running bond across the engaged cylindrical shafts, using the
  // same row origins as the brick wall behind each capital.
  const at=(a,t)=>f.at(u+Math.sin(a)*r*(1-.09*t),y+h*t,.03+Math.cos(a)*r*(1-.09*t))
  const uv=(a,t)=>[(u+r*a)/2.92,(y+h*t)/4.74]
  for(let i=-5;i<5;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10
    B.quad(part('loeb-brick'),tint,at(a,0),at(b,0),at(b,1),at(a,1),uv(a,0),uv(b,0),uv(b,1),uv(a,1))
  }
}

function entryLantern(B,f,u,y){
  block(B,f,u,y-.21,.105,.54,.18,bronze,.11)
  block(B,f,u,y,.21,.30,.23,0xe3c794,.235)
  for(const height of [y-.045,y+.30])block(B,f,u,height,.29,.063,.28,bronze,.235)
  for(const s of [-1,1])block(B,f,u+s*.104,y,.021,.30,.044,bronze,.347)
}

const canadayPortals={
  // Route endpoints on the two elbow wings; on the straight range two
  // pairs of paved approaches meet the same entry landing from either end.
  '318-1':[[126.53,-460.39],[98.70,-472.64],[123.26,-452.19]],
  '318-10':[[62.47,-462.64],[59.97,-481.85]],
  '318-9':[[93.13,-487.17],[72.74,-491.97]]
}
function canaday(b,f){
  const openings=[],doors=[]
  for(const [x,z] of canadayPortals[b.id]){
    const v=(x-f.x)*f.nx+(z-f.z)*f.nz,u=along(f,x,z)
    if(Math.abs(v)<.65&&Math.abs(u)+1.2<=f.len/2){
      doors.push(u)
      openings.push(fill(u,.10,1.95,2.79,{door:true,depth:1.05,sash:false,sill:false,glass:part('canaday-door'),reflect:false}))
    }
  }
  const stories=f.top>18?5:4,level=(f.top-.72)/stories
  if(f.len>5){
    const groups=Math.max(1,Math.round(f.len/5.25))
    for(const axis of spaced(groups,f.len))for(const s of [-1,1]){
      const u=axis+s*Math.min(1.02,(f.len/groups)*.19)
      for(let i=0;i<stories;i++){
        if(i===0&&doors.some(d=>Math.abs(d-u)<1.90))continue
        const y=.84+i*level,w=f.len<10?.75:.85,h=Math.min(2.08,level*.60)
        const occasionalBlind=(Math.floor(Math.abs(f.x+u)*9)+i*7)%6===0
        openings.push(fill(u,y,w,h,{depth:.38,trim:0x897d66,sash:false,sill:false,...(occasionalBlind?{glass:part('canaday-blind'),reflect:false}:{})}))
        // Short ventilator shares its head with the full-height fixed light.
        openings.push(fill(u+s*(w/2+.20),y+.44,.33,h-.44,{depth:.32,trim:0x827767,sash:false,sill:false}))
      }
    }
  }
  return {openings,decorate(B){
    band(B,f,f.top-.19,.17,.22,0xa7a8a1)
    // The broad fixed light and shorter ventilator sit in one brick reveal.
    // Recess the narrow metal casing and pick out the sill beneath the pair.
    for(const o of openings){
      if(o.door||o.w<.6)continue
      block(B,f,o.u,o.y-.064,o.w+.13,.064,.18,0xbcb29f)
      closeDetail(B,()=>{
        // The brick return supplies the actual depth. These narrow aluminium
        // strips line it just in front of the glazing, with no hidden sides.
        for(const s of [-1,1])picture(B,f,'solid',o.u+s*(o.w/2-.067),o.y,.046,o.h,-.261,0xe3dcc9)
        picture(B,f,'solid',o.u,o.y+o.h-.070,o.w-.04,.053,-.257,0xded4bb)
      })
    }
    for(const x of [-f.len*.5+.18,f.len*.5-.18])if(f.len>8)block(B,f,x,.12,.068,f.top-.41,.09,0x70665b)
    for(const u of doors){
      doorHardware(B,f,openings.find(o=>o.door&&o.u===u),0x574d3e)
      block(B,f,u,2.91,2.22,.24,.32,0x958c79)
      block(B,f,u,.015,2.23,.095,1.24,stone,-.28)
      for(const s of [-1,1]){
        for(const d of [.47,1.44])block(B,f,u+s*1.03,.09,.038,.78,.038,0x8e9691,d)
        block(B,f,u+s*1.03,.87,.049,.047,1.35,0x8e9691,.87)
      }
    }
  }}
}

function emersonBeds(B,f){
  // The leaf-off north photographs show two low beds, with taller broadleaf
  // shrubs below the west wing and just east of the steps.
  const leaf=part('loeb-hedge')
  for(const [lo,hi] of [[-21.5,-4.65],[4.65,21.5]]){
    block(B,f,(lo+hi)/2,.04,hi-lo,.075,1.40,0x6d5b46,1.15)
    for(let i=0;i<29;i++){
      const u=lo+.44+(hi-lo-.88)*i/28,d=1.11+.13*Math.sin(2.36*i)
      const h=.38+.86*Math.exp(-((u+15.1)**2)/6)+.58*Math.exp(-((u-7.0)**2)/3)+.12*Math.sin(i*1.12)**2
      const width=.61+.14*Math.sin(i*.68)**2,rad=.61+.13*Math.cos(i*1.04)**2
      const p=(j,k)=>{
        const a=2*Math.PI*k/11,b=Math.PI*.5*j/4,c=Math.cos(b),r=1+.095*Math.cos((k%11)*4.2+i)
        return f.at(u+Math.cos(a)*width*c*r,.10+h*Math.sin(b),d+Math.sin(a)*rad*c*r)
      }
      for(let j=0;j<4;j++)for(let k=0;k<11;k++){
        const color=[0xa6b47e,0xb5bd90,0xc0c994][(k+j*2+i)%3]
        B.quad(leaf,color,p(j,k),p(j,k+1),p(j+1,k+1),p(j+1,k),
          [k/5,j/3],[(k+1)/5,j/3],[(k+1)/5,(j+1)/3],[k/5,(j+1)/3])
      }
    }
  }
}

function emerson(b,f){
  const openings=[],long=f.len>35
  if(long){
    for(const u of [-19.6,-15.8,-12.2,-6.55,0,6.55,12.2,15.8,19.6]){
      openings.push(u===0?leaf(0,.78,2.18,4.0,'emerson'):fill(u,2.04,Math.abs(u)===6.55?1.47:1.04,2.82))
    }
    for(const u of [-19.6,-15.8,-12.2,-6.55,0,6.55,12.2,15.8,19.6]){
      const triple=([0,6.55,15.8].includes(Math.abs(u)))
      for(const dx of triple?[-1.23,0,1.23]:[0])openings.push(fill(u+dx,7.16,triple?.96:1.02,2.43,{rows:2,cols:1}))
    }
    for(const u of [-15.8,-6.55,0,6.55,15.8])for(const dx of [-1.40,0,1.40])openings.push(fill(u+dx,12.65,.84,1.40,{rows:2,cols:1}))
  }else{
    openings.push(leaf(0,.77,1.91,3.10,'emerson'),fill(0,4.35,3.94,6.55,{arch:1.63,trim:bronze,rows:5,cols:4,depth:.37}))
    for(const u of [-7.45,7.45]){
      openings.push(fill(u,1.94,1.51,2.78),fill(u,7.34,1.63,2.55))
    }
    for(const u of [-7.4,0,7.4])openings.push(fill(u,12.86,1.76,1.24))
  }
  return {openings,decorate(B){
    band(B,f,.04,.70,.17,stone);band(B,f,.72,.14,.28,light)
    for(const [y,h,d] of [[10.53,.21,.39],[10.76,.62,.26],[11.40,.23,.55],[11.69,.13,.67],[15.49,.13,.32],[15.64,.22,.52]])band(B,f,y,h,d,light)
    if(long&&f.nz<0){
      picture(B,f,part('emerson-frieze'),0,10.77,19.53,.60,.238,light)
      for(const u of [-15.8,-6.55,0,6.55,15.8]){
        block(B,f,u,6.53,3.64,.48,.18,light)
        block(B,f,u,6.47,3.69,.09,.25,stone)
        block(B,f,u,7.01,3.76,.15,.31,white)
      }
      emersonBeds(B,f)
    }
    const axes=long?[-20.8,-11.25,-9.18,-3.15,-2.21,2.21,3.15,9.18,11.25,20.8]:[-3.18,3.18]
    for(const u of axes){
      brickColumn(B,f,u,.92,9.43,long?.40:.60,0xf0bc9c)
      block(B,f,u,.80,long?.93:1.37,.23,.57,stone)
      block(B,f,u,10.30,long?.98:1.36,.27,.61,light)
      const r=long?.40:.60
      picture(B,f,part('emerson-capital'),u,10.20,long?.99:1.36,.44,r+.14)
      block(B,f,u,10.26,r*2.27,.33,r+.18,light,r*.50)
      block(B,f,u,10.58,r*2.45,.095,r+.59,white)
      block(B,f,u,1.03,r*2.24,.12,r+.36,light)
      closeDetail(B,()=>{
        for(const s of [-1,1]){
          disk(B,f,u+s*r*.79,10.30,r*.33,stone,r+.17)
          disk(B,f,u+s*r*.79,10.30,r*.185,white,r+.184)
        }
      })
    }
    const entrance=openings.find(o=>o.door)
    surround(B,f,entrance,.25);stairs(B,f.at,long?3.52:3.82,5,.154,.18)
    for(const s of [-1,1])entryLantern(B,f,s*1.57,3.17)
    if(long){
      block(B,f,0,5.10,2.71,.74,.34,light)
      steppedHead(B,f,0,5.84,2.96)
      for(let i=-4;i<=4;i++)block(B,f,i*.251,5.19,.132,.52,.11,stone,.276)
      for(const o of openings.filter(o=>o.y===12.65))block(B,f,o.u,12.53,1.04,.14,.23,light)
    }
    closeDetail(B,()=>{
      for(const u of spaced(Math.floor(f.len/.48),f.len))block(B,f,u,11.28,.18,.17,.35,stone)
    })
    if(long)for(const o of openings.filter(o=>o.y===2.04&&(Math.abs(o.u)===6.55||Math.abs(o.u)===15.8))){
      surround(B,f,o,.13)
      if(Math.abs(o.u)>10)gable(B,f.at,o.u,o.y+o.h+.26,.15,o.w+.69,.52,.33,light)
    }
  }}
}

// Harvard Planning's two Robinson elevations differ. The court entrance
// opposite Emerson has paired sculptural reliefs and patinated lamp standards.
// Its opposite entrance has a quieter centre, without the stone panels.
function robinson(b,f){
  const openings=[],long=f.len>30,court=long&&f.nz>0
  const axes=long?[-19,-16,-13,-9.7,-6.2,-3.14,0,3.14,6.2,9.7,13,16,19]:spaced(4,19.70)
  for(const u of axes){
    const single=long&&Math.abs(u)===9.7
    if(long&&!u)openings.push(leaf(0,.56,2.13,4.31,'robinson'))
    else if(!long||Math.abs(u)>7){
      openings.push(fill(u,2.18,single?1.08:1.55,3.53,{trim:0x847a66,rows:2,depth:.25}))
      openings.push(fill(u,.28,1.39,.49,{sash:false,sill:false,depth:.17,glassTint:0x55554c}))
    }
    openings.push(fill(u,8.76,single?1.10:1.76,single?2.85:3.88,{trim:0xb0a68f,rows:2,depth:.28}))
  }
  return {openings,decorate(B){
    // A solid full-height plinth used to cross the basement lights and door.
    for(const [y,h,d] of [[.03,.21,.18],[.81,.59,.18],[1.4,.15,.33]]){
      for(const s of [-1,1])block(B,f,s*(f.len/4+.56),y,f.len/2-1.12,h,d,stone)
      if(!long)block(B,f,0,y,2.24,h,d,stone)
    }
    for(const [y,h,d] of [[7.05,.22,.34],[7.30,.18,.24],[13.11,.27,.33],[13.45,.25,.47],[14.18,.32,.62],[15.28,.17,.44]])band(B,f,y,h,d,light)
    for(const u of axes){
      const w=long&&Math.abs(u)===9.7?1.3:2.09
      block(B,f,u,7.62,w,.69,.15,stone)
      block(B,f,u,7.72,w-.18,.47,.19,light,.132)
      block(B,f,u,8.62,w+.28,.18,.35,light)
      if(w<1.4)block(B,f,u,11.64,1.35,.89,.26,0x91604c)
    }
    const columns=long?[-17.5,-14.5,-11.5,-7.75,-4.67,-1.53,1.53,4.67,7.75,11.5,14.5,17.5]:[-8.8,-5.55,-3.75,-1.12,1.12,3.75,5.55,8.8]
    for(const u of columns){
      brickColumn(B,f,u,7.58,5.34,.32,0xf4d4b9)
      block(B,f,u,7.48,.72,.22,.46,light)
      block(B,f,u,12.82,.77,.31,.62,light)
      closeDetail(B,()=>{
        for(const s of [-1,1])disk(B,f,u+s*.19,12.83,.123,stone,.49)
      })
    }
    closeDetail(B,()=>{
      for(const u of spaced(Math.floor(f.len/.65),f.len))block(B,f,u,13.95,.24,.23,.42,stone)
    })
    if(!long)return
    const door=openings.find(o=>o.door)
    surround(B,f,door,.32);stairs(B,f.at,3.65,4,.14,.18)
    block(B,f,0,5.16,3.25,.41,.56,light)
    steppedHead(B,f,0,5.57,3.43)
    if(!court)return
    block(B,f,0,7.46,2.55,1.02,.41,light)
    gable(B,f.at,0,8.46,.30,2.64,.38,.32,light)
    for(const side of [-1,1]){
      const x=side*4.73
      block(B,f,x,2.09,2.95,.67,.19,light)
      block(B,f,x,3.10,3.05,1.09,.21,stone)
      for(const s of [-1,1]){
        block(B,f,x+s*.92,4.74,1.34,.59,.22,light)
        for(const yy of [2.48,3.89])disk(B,f,x+s*1.98,yy,.28,light,.18)
      }
      disk(B,f,x,5.03,.266,light,.18)
      // Low sculpted central band and raised framing. The exact figures
      // cannot be resolved from the street photograph.
      closeDetail(B,()=>{
        for(const y of [3.08,4.14])block(B,f,x,y,3.22,.10,.29,light)
        for(let j=-4;j<=4;j++){
          const u=x+j*.313
          disk(B,f,u,3.65+.12*Math.cos(j*1.4),.184,white,.244)
          block(B,f,u,3.34,.134,.31,.09,light,.212)
        }
        for(const s of [-1,1])for(const y of [2.48,3.89])disk(B,f,x+s*1.98,y,.14,stone,.198)
      })
      const u=side*7.71
      block(B,f,u,0,.96,.82,.95,stone,1.07)
      block(B,f,u,.82,.99,.14,1.01,light,1.07)
      for(const [y,h,r] of [[.96,.23,.39],[1.19,.24,.23],[1.43,1.90,.117],[3.33,.16,.24],[3.49,.52,.18],[4.01,.11,.24]])
        shaft(B,f.at,u,1.07,y,h,r,y===3.49?0xd4d1bc:0x547e70)
    }
  }}
}

function loebHedges(B,f){
  // The recorded 2 m path bends to u=-0.9 beyond the forecourt. The inside
  // faces follow that line, with a clear gap around the porch steps.
  const mat=part('loeb-hedge'),walk=part('loeb-walk')
  const mid=d=>-Math.min(.90,Math.max(0,d-2.22)*.13)
  for(const [start,end] of [[1.48,2.22],[2.22,9.14],[9.14,26.87]]){
    const h=.115,w=1.18
    B.quad(walk,0xffffff,f.at(mid(start)-w,h,start),f.at(mid(end)-w,h,end),
      f.at(mid(end)+w,h,end),f.at(mid(start)+w,h,start),
      [0,start/1.05],[0,end/1.05],[1.85,end/1.05],[1.85,start/1.05])
  }
  let seed=31827
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const side of [-1,1]){
    const n=35,points=[]
    for(let i=0;i<=n;i++){
      const d=2.22+i*.32,axis=side*2.27+mid(d)
      const scallop=Math.cos(i*.93+side)*.057+Math.sin(i*2.07)*.034
      const taper=Math.min(1,(i+.8)/2.5,(n-i+.8)/2.5),h=(.63+.14*Math.min(1,i/6)+scallop)*(.68+.32*taper),rad=(.49+scallop)*(.55+.45*taper)
      points.push([[-rad*.85,.02],[-rad,.30],[-rad*.82,h-.115],[-rad*.47,h],[rad*.45,h+.037],[rad*.85,h-.12],[rad,.31],[rad*.86,.02]].map(([u,y])=>f.at(axis+u,y,d)))
      for(let j=0;j<52;j++){
        const side=random()<.5?-1:1,t=random(),dv=(random()-.5)*.34
        const top=t>.49,y=top?h-.10+.12*random():.17+(h-.18)*random()
        const u=axis+(top?(random()-.5)*1.75:side*(.92+.12*random()))*rad
        const len=.036+random()*.055,angle=random()*Math.PI*2
        const a=len*Math.cos(angle),b=len*Math.sin(angle),w=.018+random()*.023
        const c=[0x5d6e40,0x546a36,0x71824a,0x415b35,0x657c49][Math.floor(random()*5)]
        B.tri('solid',c,f.at(u-w,y,d+dv),f.at(u+w*.55,y+.018,d+dv-.008),f.at(u+a,y+.036+b*.28,d+dv+b))
      }
    }
    for(let i=0;i<n;i++)for(let j=0;j<7;j++){
      const shade=j===3?0xf2f3df:j<2||j>5?0xb9c3a8:0xd3dfbd
      B.quad(mat,shade,points[i][j],points[i+1][j],points[i+1][j+1],points[i][j+1],
        [i*.55,j*.34],[(i+1)*.55,j*.34],[(i+1)*.55,(j+1)*.34],[i*.55,(j+1)*.34])
    }
    for(const e of [0,n]){
      const pts=points[e],uv=p=>[(p[0]-pts[0][0])*f.tx+(p[2]-pts[0][2])*f.tz,p[1]]
      for(let j=1;j<7;j++)B.tri(mat,0xc4d0b2,pts[0],pts[j],pts[j+1],uv(pts[0]),uv(pts[j]),uv(pts[j+1]))
    }
  }
}

function loeb(b,f){
  const front=near(f,145.186,-268.547),openings=[],full=f.top>12
  if(front){
    const axes=[-7.20,-3.18,0,3.18,7.20]
    for(const u of axes){
      if(!u){
        openings.push(leaf(0,.30,1.63,3.43,'loeb'))
        openings.push(fill(0,6.22,.99,3.11,{arch:.48,rows:5,cols:2,trim:white}))
        for(const side of [-1,1])openings.push(fill(side*.88,6.22,.39,2.15,{rows:4,cols:1,trim:white}))
      }else{
        openings.push(fill(u,Math.abs(u)<4?1.70:1.42,Math.abs(u)<4?.48:1.13,Math.abs(u)<4?1.25:2.77,{trim:white,rows:4}))
        openings.push(fill(u,6.20,1.16,2.29,{trim:white,rows:4,cols:3}))
      }
      openings.push(fill(u,10.23,1.02,1.50,{trim:white,rows:3,cols:3}))
    }
  }else if(near(f,152.12,-285.48)){
    openings.push(leaf(-5.02,.15,1.38,2.64,'loeb'))
    for(const u of [.10,5.08])openings.push(fill(u,1.29,1.81,4.55,{arch:.88,rows:6,cols:3,trim:white}))
  }else if(f.len>4){
    const axes=spaced(Math.max(1,Math.round(f.len/3.78)),f.len-.55)
    for(const u of axes)for(const [y,h] of full?[[1.42,2.67],[6.20,2.25],[10.23,1.51]]:[[1.22,2.31],[5.45,2.07]])openings.push(fill(u,y,1.10,h,{trim:white,rows:4,cols:3}))
  }
  return {openings,decorate(B){
    const y=f.top-.55;band(B,f,y-.29,.15,.30,light);band(B,f,y-.09,.18,.46,white);band(B,f,y+.10,.13,.56,white)
    for(const o of openings){
      if(o.arch)continue
      if(o.door||o.w<1||(front&&Math.abs(o.u)<.01&&o.y<9))continue
      for(const s of [-1,1]){
        const u=o.u+s*(o.w*.5+.245)
        block(B,f,u,o.y,.44,o.h,.10,0x35453a)
        picture(B,f,part('loeb-shutter'),u,o.y+.025,.39,o.h-.05,.098)
      }
      block(B,f,o.u,o.y+o.h,o.w+.20,.16,.24,light)
    }
    if(full&&!front)band(B,f,9.98,.15,.23,light)
    if(full)closeDetail(B,()=>{
      for(const x of spaced(Math.round(f.len/.34),f.len))block(B,f,x,y-.17,.094,.13,.30,light)
    })
    if(near(f,152.12,-285.48)){
      const o=openings[0];surround(B,f,o,.16);gable(B,f.at,o.u,o.y+o.h+.26,.15,o.w+.63,.43,.33,white)
      block(B,f,o.u,5.54,1.57,1.11,.15,white)
    }
    if(front){
      band(B,f,6.05,.10,.18,0xc2b8a4)
      band(B,f,9.98,.15,.23,light)
      loebHedges(B,f)
      for(const s of [-1,1])entryLantern(B,f,s*1.51,2.36)
      for(let i=0;i<18;i++){
        const a=i*Math.PI/18,b=(i+1)*Math.PI/18
        const p=(r,t)=>f.at(Math.cos(t)*r,8.83+Math.sin(t)*r,.165)
        B.quad('solid',white,p(.50,a),p(.50,b),p(.625,b),p(.625,a))
      }
      for(const s of [-1,1])block(B,f,s*.55,8.43,.13,.45,.21,white)
      for(const u of [-.62,.62])block(B,f,u,6.13,.16,2.51,.26,white)
      block(B,f,0,6.04,2.73,.14,.32,white)
      for(const u of [-.91,.91])block(B,f,u,8.53,.67,.16,.26,light)
      roundPorch(B,f.at)
      picture(B,f,part('loeb-porch-lettering'),0,3.50,1.77,.25,1.614)
      for(const k of [-2,-1,0,1,2]){
        const u=k*3.79
        block(B,f,u,y+.25,.39,.64,.31,white)
      }
      for(const u of spaced(82,18.80))block(B,f,u,y+.27,.054,.55,.11,light)
      block(B,f,0,y+.80,19.30,.13,.29,white)
    }
  }}
}

function localFrame(x,z,nx,nz){
  return {x,z,nx,nz,tx:nz,tz:-nx,at:(u,y,d=0)=>[x+nz*u+nx*d,y,z-nx*u+nz*d]}
}
const bow=[
  {f:localFrame(98.679,-241.598,.97822,.20755),w:2.07,door:true,host:[98.586,-241.160]},
  {f:localFrame(96.354,-236.743,.80563,.59242),w:1.61,host:[96.384,-236.783]},
  {f:localFrame(98.463,-246.496,.91170,-.41085),w:1.61,host:[98.217,-247.040]}
]
// A profile in the vertical plane captures the deep scroll under each end
// of the window hood on Houghton's rounded east front.
function houghtonHood(B,f,w,t){
  for(const side of [-1,1]){
    const u=side*(w/2+.18)
    const profile=[[t-.86,.18],[t-.82,.31],[t-.68,.36],[t-.54,.34],
      [t-.37,.38],[t-.24,.50],[t-.12,.53],[t+.01,.48]]
    const width=.26
    for(let j=1;j<profile.length;j++){
      const [y0,d0]=profile[j-1],[y1,d1]=profile[j]
      for(const s of [-1,1]){
        const x=u+s*width/2
        B.quad('solid',stone,f.at(x,y0,.13),f.at(x,y0,d0),f.at(x,y1,d1),f.at(x,y1,.13))
      }
      for(const [a,b,c] of [[-.5,-.27,light],[-.27,.27,stone],[.27,.5,light]]){
        const setback=c===stone?.025:0
        B.quad('solid',c,f.at(u+a*width,y0,d0-setback),f.at(u+b*width,y0,d0-setback),
          f.at(u+b*width,y1,d1-setback),f.at(u+a*width,y1,d1-setback))
      }
    }
  }
  block(B,f,0,t,w+.67,.16,.65,stone,.24)
  block(B,f,0,t+.16,w+.81,.12,.76,light,.27)
  // Houghton detail photograph: deeply stepped inner fascia, a projecting
  // cornice cap and fluted brackets set outside the glazing.
  block(B,f,0,t+.279,w+.86,.069,.81,white,.30)
  block(B,f,0,t-.081,w+.34,.077,.422,light,.19)
  for(let i=-6;i<=6;i++)block(B,f,i*w/14,t-.068,.076,.074,.12,stone,.383)
  for(const s of [-1,1]){
    block(B,f,s*(w/2+.051),1.10,.071,t-1.17,.072,white,.239)
    block(B,f,s*(w/2+.199),1.10,.039,t-1.90,.067,stone,.231)
    block(B,f,s*(w/2+.18),t-.86,.343,.078,.291,light,.202)
  }
}
function bowedOpening(B,{f,w,door}){
  const y=door?.28:1.19,t=7.28,d=door?.48:.36,at=f.at
  // The individual clipped facets end on this opening's tangent plane.
  for(const s of [-1,1]){
    B.quad('solid',stone,at(s*w/2,y,.085),at(s*w/2,y,-d),at(s*w/2,t,-d),at(s*w/2,t,.085))
    block(B,f,s*(w/2+.13),y,.26,t-y,.29,light)
  }
  B.quad('solid',stone,at(-w/2,t,.09),at(w/2,t,.09),at(w/2,t,-d),at(-w/2,t,-d))
  B.quad('solid',stone,at(-w/2,y,-d),at(w/2,y,-d),at(w/2,y,.09),at(-w/2,y,.09))
  if(door){
    picture(B,f,part('houghton-door'),0,y,w,3.54,-d)
    doorHardware(B,f,fill(0,y,w,3.54,{depth:d}),0x575341)
    block(B,f,0,3.82,w,t-3.82,.13,light,-d+.05)
    block(B,f,0,5.87,w-.26,.84,.13,stone,-.31)
    picture(B,f,part('houghton-inscription'),0,5.90,w-.30,.78,-.236)
    block(B,f,0,5.20,w,.14,.39,white)
    for(const s of [-1,1]){
      block(B,f,s*(w/2-.078),5.43,.083,1.62,.082,stone,-.213)
      block(B,f,s*(w/2-.111),5.95,.045,.715,.046,white,-.206)
    }
    for(const bottom of [5.42,5.789,6.79,7.02])block(B,f,0,bottom,w-.10,.072,.098,white,-.209)
    // The doorway is under a deep stone soffit. Close the space above the
    // door with the shadowed reveal and recessed square ceiling light.
    block(B,f,0,5.087,w,.113,.69,stone,-.075)
    block(B,f,0,5.035,.335,.061,.335,bronze,-.077)
    block(B,f,0,5.022,.227,.018,.227,0xffdf9e,-.077)
    stairs(B,f.at,2.50,2,.14,.18)
  }else{
    reflected(B,f,0,y,w,t-y,-d)
    for(const s of [-.25,0,.25])block(B,f,w*s,y,.035,t-y,.055,white,-d+.10)
    for(let j=1;j<9;j++)block(B,f,0,y+(t-y)*j/9,w,.044,.05,white,-d+.11)
    block(B,f,0,y-.13,w+.40,.16,.39,light)
  }
  houghtonHood(B,f,w,t)
  block(B,f,0,8.36,w*.87,.92,.13,light)
  block(B,f,0,8.426,w*.87-.125,.792,.049,white,.137)
}

function houghton(b,f){
  const openings=[],hosts=[]
  const isBow=f.len<2.2&&f.x>93&&f.top>10
  if(isBow){
    for(const feature of bow){
      const g=feature.f,k=g.tx*f.tx+g.tz*f.tz,a=(f.x-g.x)*g.tx+(f.z-g.z)*g.tz
      if(k<.70||Math.abs((f.x-g.x)*g.nx+(f.z-g.z)*g.nz)>.43)continue
      const lo=Math.max(-f.len/2,(-feature.w/2-a)/k),hi=Math.min(f.len/2,(feature.w/2-a)/k)
      if(hi-lo>.012)openings.push(fill((hi+lo)/2,feature.door?.28:1.19,hi-lo,7.28-(feature.door?.28:1.19),{open:true,depth:feature.door?.48:.36}))
      if(near(f,...feature.host,.2))hosts.push(feature)
    }
  }else if(f.len>8){
    const axes=f.nx>.90?[0]:spaced(Math.max(2,Math.round(f.len/5.6)),f.len-.62)
    for(const u of axes)openings.push(fill(u,1.11,1.69,5.68,{depth:.29,rows:8,cols:3,trim:white}))
  }
  return {openings,decorate(B){
    const doorSlice=openings.find(o=>o.open&&o.y<.5)
    if(doorSlice){
      const left=doorSlice.u-doorSlice.w/2,right=doorSlice.u+doorSlice.w/2
      for(const [l,r] of [[-f.len/2,left],[right,f.len/2]])if(r-l>.001)block(B,f,(r+l)/2,.72,r-l,.19,.23,light)
    }else band(B,f,.72,.19,.23,light)
    for(const [y,h,d] of [[10.14,.16,.32],[10.34,.19,.51],[10.60,.14,.55],[12.77,.19,.29]])block(B,f,0,y,f.len+(isBow?.15:.012),h,d,light)
    for(const u of spaced(Math.max(1,Math.round(f.len/.46)),f.len))block(B,f,u,10.07,.15,.13,.26,stone)
    for(const feat of hosts)bowedOpening(B,feat)
    if(!isBow)for(const o of openings){
      for(const s of [-1,1])block(B,f,o.u+s*(o.w/2+.064),o.y,.137,o.h,.189,light)
      block(B,f,o.u,o.y-.157,o.w+.45,.17,.32,white)
      block(B,f,o.u,o.y+o.h,o.w+.30,.19,.26,light)
      block(B,f,o.u,o.y+o.h+.18,o.w+.44,.078,.36,white)
      disk(B,f,o.u,8.99,.628,stone,.095)
      disk(B,f,o.u,8.99,.551,light,.113)
    }
    // The intermittent pale balustrade is visible above the cornice on the
    // straight wings. Several short panels follow the curve above the entry.
    const rack=(u,w)=>{
      block(B,f,u,11.76,w,.13,.20,light);block(B,f,u,12.56,w,.13,.20,light)
      for(const v of spaced(Math.max(2,Math.round(w/.25)),w-.1)){
        block(B,f,u+v,11.87,.077,.69,.11,white)
        block(B,f,u+v,11.94,.141,.173,.166,light)
        block(B,f,u+v,12.42,.123,.118,.136,light)
      }
    }
    if(!isBow&&f.len>8)for(const u of spaced(Math.max(1,Math.round(f.len/8)),f.len))rack(u,2.46)
    else if(hosts.length)rack(0,f.len*.96)
  }}
}

function lamont(b,f){
  const openings=[]
  const entry=near(f,138.433,-213.751),main=near(f,127.648,-212.708),cheek=f.top>8&&f.top<8.5
  if(entry){
    openings.push(fill(0,.42,11.97,6.73,{open:true,depth:2.45,door:true}))
  }else if(main){
    for(const x of [224,282,343,402,461,520,578,636,692,744]){
      const u=(x-404)*f.len/752;openings.push(fill(u,9.17,2.58,2.11,{depth:.23,trim:0xaba69a,rows:1,cols:2}))
    }
    for(const u of spaced(8,20.64))openings.push(fill(13.94+u,1.21,2.48,4.03,{depth:.23,trim:0x827f72,rows:1,cols:2,sill:false}))
  }else if(!cheek&&f.len>4&&f.top>10){
    const count=Math.max(1,Math.round(f.len/4.25)),axes=spaced(count,f.len-1.83)
    for(const u of axes)for(const y of [1.34,5.27,9.21])openings.push(fill(u,y,Math.min(f.len/count*.64,2.47),2.13,{depth:.25,trim:0xc3baa9,rows:1,cols:2}))
  }
  return {openings,...(cheek?{wall:'stone',tint:0xb6b2a5,uv:[2.4,2.4]}:{}),decorate(B){
    band(B,f,f.top-.26,.23,.38,0xa9a99c)
    // Harvard Planning, lamont-library-1/2. Pale stone returns frame each
    // upper light, while one continuous lintel spans the reading-room strip.
    if(!entry&&!cheek){
      band(B,f,f.top-.071,.094,.506,light)
      for(const o of openings){
        if(main&&o.y<6)continue
        for(const s of [-1,1])block(B,f,o.u+s*(o.w/2+.054),o.y,.107,o.h,.183,light)
        block(B,f,o.u,o.y-.107,o.w+.23,.112,.249,light)
        block(B,f,o.u,o.y+o.h,o.w+.23,.133,.203,white)
      }
      if(main){
        for(const y of [1.015,5.244])block(B,f,13.94,y,21.11,.193,.299,light)
        for(let j=-4;j<=4;j++)block(B,f,13.94+j*2.58,1.21,.106,4.04,.203,light)
      }
    }
    if(!entry)return
    const w=11.97,low=.42,h=6.73,d=2.45,at=f.at
    for(const s of [-1,1])B.quad('stone',stone,at(s*w/2,low,0),at(s*w/2,low,-d),at(s*w/2,low+h,-d),at(s*w/2,low+h,0))
    B.quad('solid',stone,at(-w/2,low+h,0),at(w/2,low+h,0),at(w/2,low+h,-d),at(-w/2,low+h,-d))
    block(B,f,0,0,w,.42,d+.15,light,-d/2)
    const bay=w/8
    for(const u of spaced(8,w)){
      reflected(B,f,u,low,bay-.04,h,-d)
      block(B,f,u+bay/2,low,.066,h,.12,bronze,-d+.11)
      if(Math.abs(u)<3.1){
        block(B,f,u,low+.13,bay-.10,.12,.09,bronze,-d+.15)
        const pull=u-Math.sign(u)*.491
        for(const side of [-1,1])block(B,f,u+side*(bay/2-.081),low,.078,2.95,.084,bronze,-d+.175)
        block(B,f,u,low+2.51,bay-.074,.116,.088,bronze,-d+.178)
        block(B,f,u,low+.918,bay-.10,.071,.104,bronze,-d+.172)
        block(B,f,pull,low+.88,.043,.584,.055,0xc5bd9d,-d+.319)
        for(const y of [.915,1.443])block(B,f,pull,low+y,.046,.043,.178,bronze,-d+.244)
      }
    }
    for(const y of [3.37,5.39])block(B,f,0,y,w,.10,.12,bronze,-d+.11)
    for(const s of [-1,1]){
      shaft(B,f.at,s*3.85,-.38,low,h,.23,0xbdb9aa)
      block(B,f,s*(w+.38)/2,0,.39,7.52,.43,light)
    }
    block(B,f,0,7.15,w+.85,.38,.50,light)
    block(B,f,0,7.918,w+1.51,.168,.676,0x514d46,.192)
    block(B,f,0,8.081,w+1.67,.065,.733,0x716e61,.208)
    for(const s of [-1,1])for(const y of [1.98,3.72,5.46]){
      block(B,f,s*(w+.38)/2,y,.381,.026,.045,0x928e80,.226)
    }
    for(const u of spaced(4,10)){
      block(B,f,u,7.087,.498,.063,.498,bronze,-1.22)
      block(B,f,u,7.073,.404,.027,.404,0xffe7b7,-1.22)
    }
    stairs(B,f.at,11.95,3,.14,.14)
  }}
}

// Sever's west pavilion is the one with a triangular tympanum and two
// bands of carved terracotta. The long east elevation has no such pediment.
function severMasonry(B,f,center,eastEntry,openings){
  const clay=0xb56f55,red=0x925441,buff=0xc8886a
  if(center){
    const peak=17.81
    gable(B,f.at,0,15.50,.53,9.18,2.31,.49,0xa55b48)
    block(B,f,0,15.00,10.33,.17,.39,clay,.64)
    block(B,f,0,15.59,9.29,.15,.32,buff,.66)
    // Recess the row of carved tiles under a raised lip. The old photograph
    // includes a diagonal shadow from the eave that cannot follow the sun.
    for(let i=-5;i<=5;i++)picture(B,f,part('sever-relief'),i*.845,15.14,.846,.45,.791)
    B.tri(part('sever-brick'),0xf8d8ca,f.at(-4.13,15.71,.784),f.at(4.13,15.71,.784),f.at(0,17.79,.784),
      [-1.27,2.17],[1.27,2.17],[0,2.46])
    for(const s of [-1,1]){
      const at=(x,y,v)=>f.at(x*s,y,v)
      const edge=(x,y)=>peak-Math.abs(x)*.496+y
      for(const [dy,d,c] of [[-.05,.83,buff],[.08,.90,red]]){
        const l=at(0,edge(0,dy),d),r=at(5.26,edge(5.26,dy),d)
        B.quad('solid',c,l,r,at(5.26,edge(5.26,dy+.15),d),at(0,edge(0,dy+.15),d))
        B.quad('solid',clay,l,r,at(5.26,edge(5.26,dy),.41),at(0,edge(0,dy),.41))
      }
      for(const y of [5.53,10.03])block(B,f,s*3.81,y,.15,.74,.35,red,.22)
    }
    for(const y of [5.53,10.03])block(B,f,0,y+.68,7.81,.116,.51,clay,.212)
    for(const [y,h] of [[6.22,3.03],[11.22,2.40]]){
      block(B,f,0,y+h,7.07,.18,.30,clay)
      block(B,f,0,y+h+.18,7.39,.083,.43,red)
      for(let i=-2.5;i<=2.5;i++){
        block(B,f,i*1.388,y,.169,h,.23,clay)
        block(B,f,i*1.388,y+h-.17,.29,.17,.37,buff)
      }
    }
    closeDetail(B,()=>{
      for(let j=-13;j<=13;j++){
        const u=j*.351,y=peak-Math.abs(u)*.496
        block(B,f,u,y-.17,.14,.145,.18,buff,.80)
      }
      for(const s of [-1,1])for(let j=0;j<17;j++)block(B,f,s*3.56,6.25+j*.19,.125,.106,.23,buff,.126)
      for(let j=-4;j<=4;j++)disk(B,f,j*.61,16.04,.16,clay,.80)
    })
  }else if(f.len<2.3){
    for(const y of [5.58,10.16,14.60])band(B,f,y,.10,.31,red)
    for(const o of openings)block(B,f,0,o.y+o.h,o.w+.13,.11,.23,buff)
  }else{
    // Tooth course below the eaves and a projecting string of diamonds.
    closeDetail(B,()=>{
      for(const x of spaced(Math.ceil(f.len/.405),f.len)){
        block(B,f,x,14.94,.165,.22,.29,red,.136)
        if(eastEntry&&Math.abs(x)<4)continue
        B.quad('solid',buff,f.at(x-.137,10.37,.268),f.at(x,10.48,.268),f.at(x+.137,10.37,.268),f.at(x,10.26,.268))
      }
    })
  }
  closeDetail(B,()=>{
    for(const o of openings){
      if(o.door||o.h<1.2)continue
      picture(B,f,'solid',o.u,o.y+o.h*.705,o.w-.07,.063,-o.depth+.096,0x8a6346)
    }
  })
}

function sever(b,f){
  const openings=[],ornament=[],center=near(f,111.744,-377.046),east=f.nx>.92
  const eastEntry=near(f,134.94,-371.67)
  if(center){
    openings.push(fill(0,.91,2.46,2.82,{arch:1.23,open:true,door:true,depth:.48}))
    for(const [y,h] of [[6.22,3.03],[11.22,2.40]])for(const u of spaced(5,6.94))
      openings.push(fill(u,y,1.13,h,{depth:.36,trim:0x6a4b38,cols:1,rows:3}))
  }else if(eastEntry){
    openings.push(leaf(0,.79,2.37,2.95,'sever-east',.39))
    // The tall five-sash group immediately over the door is flanked by
    // three lights on either side. The four shortened upper sashes rest
    // on terracotta panels; only the middle upper sash reaches the sill.
    for(const side of [-1,1]){
      openings.push(fill(side*3.00,2.88,1.92,.58,{rows:1,cols:3,trim:bronze,depth:.31}))
      for(const dx of [-1.27,0,1.27]){
        for(const [y,h] of [[1.69,3.03],[6.58,2.69],[11.17,2.23]]){
          openings.push(fill(side*7.43+dx,y,1.13,h,{rows:2,cols:1,trim:0x795644,depth:.32}))
        }
      }
    }
    for(const u of spaced(5,6.83)){
      openings.push(fill(u,6.04,1.15,2.06,{rows:2,cols:1,trim:0x795644,depth:.35}))
      const y=Math.abs(u)<.1?10.05:10.90
      openings.push(fill(u,y,1.15,12.89-y,{rows:2,cols:1,trim:0x795644,depth:.35}))
      if(y>10.1)ornament.push([u,10.10,1.13])
    }
  }else if(f.len<2.3){
    if(f.len>.64)for(const [y,h] of [[2.1,3.30],[6.71,2.96],[11.48,2.51]])
      openings.push(fill(0,y,f.len*.71,h,{depth:.18,sill:false,trim:0x765342,cols:1,rows:2}))
  }else{
    const adjacent=f.nx<-.94&&f.len<6.5
    const groups=f.len>19?3:1
    for(const axis of spaced(groups,f.len))for(const [level,[y,h]] of [[1.87,3.19],[6.70,2.78],[11.25,2.33]].entries()){
      const count=adjacent?(level===2?4:3):east?3:f.len>10&&groups===1?4:3
      const span=adjacent?4.83:f.len/groups*.77
      for(const [i,dx] of spaced(count,span).entries()){
        // At the east piers the outer upper sash stops above a relief tile.
        const inset=east&&i!==1&&level===1?.68:0
        openings.push(fill(axis+dx,y+inset,span/count-.22,h-inset,{trim:0x6c503e,rows:2,cols:2,depth:.31}))
        if(inset)ornament.push([axis+dx,y-.03,span/count-.27])
      }
    }
    for(const axis of spaced(groups,f.len))for(const du of [-.79,.79])
      openings.push(fill(axis+du,.25,1.33,.57,{depth:.19,sill:false,trim:bronze,rows:1,cols:2}))
  }
  return {openings,decorate(B){
    severMasonry(B,f,center,eastEntry,openings)
    if(eastEntry){
      const brickRed=0xa26351,sand=0xba856c
      for(const side of [-1,1]){
        block(B,f,side*1.52,.12,.43,3.79,.40,sand)
        block(B,f,side*1.52,3.89,.51,.19,.48,brickRed)
        block(B,f,side*3.04,2.56,2.10,.16,.26,sand)
      }
      block(B,f,0,3.73,3.49,.40,.44,brickRed)
      block(B,f,0,4.13,3.75,.13,.54,sand)
      gable(B,f.at,0,4.26,.22,3.70,.84,.54,brickRed)
      gable(B,f.at,0,4.26,.51,3.08,.63,.07,0xc5866c)
      gable(B,f.at,0,4.26,.55,2.68,.50,.04,brickRed)
      stairs(B,f.at,3.29,5,.157,.18)
      block(B,f,0,.82,.055,2.88,.050,0x4b4037,-.32)
      for(const side of [-1,1])block(B,f,.10*side,2.05,.04,.20,.09,bronze,-.30)
      block(B,f,0,8.70,4.43,1.0,.21,sand)
      picture(B,f,part('sever-east-tablet'),0,8.74,4.32,.90,.19)
      block(B,f,0,5.84,7.27,.18,.39,sand)
    }
    for(const [u,y,w] of ornament){
      block(B,f,u,y,w,.63,.18,0xba8168)
      picture(B,f,part('sever-relief'),u,y+.04,w-.12,.53,.16)
    }
    if(f.len<2.3)for(const y of [1.57,5.72,10.30,14.80])band(B,f,y,.15,.24,0xba8b79)
    if(east&&f.len>4)for(const o of openings.filter(o=>o.y>1.0)){
      block(B,f,o.u,o.y+o.h,o.w+.19,.16,.30,0xc99577)
    }
  }}
}

const designs={canaday,emerson,houghton,lamont,loeb,robinson,sever}
export function easternYardFace(b,f){
  const name=names[b.id]
  if(!name)return null
  const [surface,tint,u,v]=brick[name],base={wall:part(surface),tint,uv:[u,v],openings:[]}
  if(f.bottom>2.0){
    // Small rooftop volumes are chimney stacks, clerestories and, at Canaday,
    // pale metal equipment enclosures. Keep story windows below the coping.
    if(name==='sever'&&f.bottom>17.8&&f.bottom<18.4&&f.len>4){
      const count=f.len>12?12:4,level=f.top-f.bottom,span=f.len-.40
      return {...base,openings:spaced(count,span).map(u=>fill(u,f.bottom+.11,span/count-.15,level-.27,{depth:.17,rows:2,cols:2,trim:0x9c7966})),decorate(B){
        band(B,f,f.top-.10,.11,.22,0xbb836d)
      }}
    }
    if(name==='canaday')return {...base,wall:'solid',tint:0x8e938e,decorate(B){
      if(f.len>2.5)for(let j=0;j<6;j++)block(B,f,0,f.bottom+.3+j*.18,f.len-.27,.052,.093,0x666d6a)
    }}
    return base
  }
  if(f.top<3.3||f.len<.20)return base
  const p=designs[name](b,f)
  // Surveyed roof setbacks and attached lower annexes can interrupt a plane.
  // Only emit complete panes on an exposed portion of their parent triangle.
  if(f.contains)p.openings=p.openings.filter(o=>o.open||[-.48,.48].every(k=>
    [o.y+.025,o.y+o.h-.025].every(y=>f.contains(o.u+k*o.w,y))))
  return {...base,...p}
}
