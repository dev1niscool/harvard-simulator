// SEC Main Atrium. Harvard SEAS tour stops 4, 5, 6 and 9 and Behnisch's
// section photographs guide the colour, ramps, hanging plants and galleries.
// Level names follow the simulator's condensed section. LL1 contains the
// red seating group seen one level deeper in Harvard's reference photos.
const white=0xf5f4ef, zinc=0xb6babc, steel=0x8c9497, shadow=0x575e60,
  grey=0xd6d6cf, oak=0xe4b477, beech=0xdba461, yellow=0xffb80f, lime=0xbccd27,
  scarlet=0xcf2722,orange=0xeb6725, water=0x9dbac5, light=0xfffce9
const tau=2*Math.PI, base=-4.8
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x))
const up=([x,y,z],d)=>[x,y+d,z]

// Perforated white guards. The thin diagonal strips use triangles rather
// than transparent textures, keeping the stainless handrail legible at dusk.
function rail(B,a,b,{mesh=false,block=true,oakTop=false}={}){
  const l=Math.hypot(a[0]-b[0],a[2]-b[2]),n=Math.ceil(l/1.47)
  if(l<.04)return
  const at=(u,h)=>up(mix(a,b,u/l),h)
  if(block)B.barrier(at(0,-.08),at(l,-.08),at(l,1.19),at(0,1.19))
  B.beam(at(0,.06),at(l,.06),.054,.061,white,'metal')
  B.rod(at(0,1.08),at(l,1.08),.034,oakTop?oak:white,oakTop?'wood':'metal')
  B.beam(at(0,.982),at(l,.982),.028,.041,zinc,'metal')
  for(let i=0;i<=n;i++){
    const u=i*l/n
    B.beam(at(u,0),at(u,1.086),.045,.044,white,'metal')
    if(i<n&&!mesh){
      const v=(i+1)*l/n
      B.quad(at(u,.11),at(v,.11),at(v,.966),at(u,.966),water,'glass')
      B.beam(at(u,.52),at(v,.52),.012,.015,white)
    }
  }
  if(!mesh)return
  // Clip the steel diamonds to the top, bottom and terminal posts.
  for(const sign of [-1,1]){
    for(let u=-.76;u<l;u+=.166){
      const x0=Math.max(0,u),x1=Math.min(l,u+.76)
      if(x1-x0<.03)continue
      const y0=.544+sign*(x0-u-.38)*1.145,y1=.544+sign*(x1-u-.38)*1.145
      B.quad(at(x0,y0-.005),at(x1,y1-.005),at(x1,y1+.005),at(x0,y0+.005),zinc,'metal')
    }
  }
}

function ledge(B,x0,x1,z0,z1,y,walk=true,wood=false){
  const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
  B.box(x,y-.37,z,w,.62,d,white)
  B.box(x,y-.043,z,w,.048,d,steel,'metal')
  B.box(x,y-.012,z,w,.024,d,wood?oak:0xe4e3dc,wood?'wood':'concrete')
  if(walk)B.solid(x,y-.33,z,w,.66,d)
}

function runRamp(B,x0,y0,x1,y1,z0,z1){
  const a=[x0,y0,z0],b=[x0,y0,z1],c=[x1,y1,z1],d=[x1,y1,z0]
  if(x0<x1)B.barrier(a,b,c,d)
  else B.barrier(d,c,b,a)
}

// A single walking plane over each stepped flight avoids catching on a riser.
// No solid blocks fill the underside, so the lower concourse stays usable.
function flight(B,x0,y0,x1,y1,z,width,count,guardLeft=true,guardRight=true){
  const low=z-width/2,high=z+width/2
  const dx=(x1-x0)/count,dy=(y1-y0)/count,dir=Math.sign(dx)
  const tint=[0xe6b575,0xe9ba82,0xe4b16f,0xe3b678,0xe8bb81]
  runRamp(B,x0,y0,x1,y1,low,high)
  for(let i=0;i<count;i++){
    const x=x0+(i+.5)*dx,y=y0+i*dy
    B.box(x,y-.117,z,Math.abs(dx)+.005,.234,width,tint[i%5],'wood')
    if(!dy)continue
    B.box(x-dir*(Math.abs(dx)*.5-.024),y+.003,z,.045,.007,width,0xab8057,'wood')
    B.box(x+dx*.5,y+dy-.013,z,.02,.021,width,0x976d4d)
  }
  B.quad([x0,y0-.365,low],[x0,y0-.365,high],[x1,y1-.365,high],[x1,y1-.365,low],white)
  for(const s of [-1,1]){
    const side=z+width*.5*s
    const a=[x0,y0,side],b=[x1,y1,side]
    B.quad(up(a,-.368),up(b,-.368),up(b,.125),up(a,.125),white)
    B.beam(up(a,-.147),up(b,-.147),.073,.087,grey)
    B.beam(up(a,.103),up(b,.103),.055,.092,white)
    if(s<0?!guardLeft:!guardRight)continue
    rail(B,a,b,{mesh:true,oakTop:true})
    const start=up(a,.83),end=up(b,.83)
    start[2]-=s*.115;end[2]-=s*.115
    B.rod(start,end,.023,oak,'wood')
    for(let i=0;i<=3;i++)B.rod(mix(start,end,i/3),up(mix(a,b,i/3),.841),.013,zinc,'metal')
  }
}

function stairs(B){
  // The west run ends in front of the study tables. The broad adjoining
  // tiers can be approached from the bottom as well as the main lobby.
  const spans=[[65,0,70.1,-2.4,15],[70.1,-2.4,71.9,-2.4,5],[71.9,-2.4,77,base,15]]
  for(const [a,y,b,h,n] of spans)flight(B,a,y,b,h,30.5,3.2,n,true,false)
  for(const [a,y,b,h,n] of spans){
    const steps=n===5?1:5
    for(let i=0;i<steps;i++){
      const x0=a+(b-a)*i/steps,x1=a+(b-a)*(i+1)/steps
      const top=y+(h-y)*i/steps
      const width=x1-x0,center=(x0+x1)*.5
      B.box(center,(top+base)*.5,34.95,width,top-base,5.7,i%2?beech:oak,'wood')
      B.box(center,top-.025,34.95,width+.024,.05,5.7,0xf0c78d,'wood')
      B.box(x1+.01,top-.054,34.95,.024,.052,5.7,0xa67246,'wood')
      for(let j=1;j<5;j++)B.box(x0+width*j/5,top+.003,34.95,.009,.006,5.64,0xb88958)
      // A wide, nearly flush edge strip ties the visible step to the ramp.
      runRamp(B,x0,top,x1,top+(h-y)/steps,32.1,37.8)
    }
    rail(B,[a,y,37.8],[b,h,37.8],{mesh:true})
    B.barrier([a,base,37.8],[b,base,37.8],[b,h,37.8],[a,y,37.8])
  }
  // The upper flight starts from a generous tongue of the ground floor.
  // Keep a clear run alongside the adjacent café at x=96.
  ledge(B,93,96,34.7,40.56,0,true,true)
  flight(B,93,0,87.45,2.7,37.5,2.8,16)
  flight(B,87.45,2.7,85.55,2.7,37.5,2.8,5)
  flight(B,85.55,2.7,80,5.4,37.5,2.8,16)
  ledge(B,75.85,80,34.8,39.7,5.4,true,true)
  // Perimeter, with deliberate rail breaks at the foot of the landings.
  for(const [x,z,u,v] of [
    [65,26,96,26],[65,26,65,28.9],[65,37.8,65,42],[65,42,96,42],
    [96,26,96,34.7],[96,40.56,96,42],[96,34.7,93,34.7],[96,40.56,93,40.56],
    [93,34.7,93,36.1],[93,38.9,93,40.56]
  ])rail(B,[x,0,z],[u,0,v],{mesh:x===u,oakTop:true})
}

function gallery(B,y,walk){
  const front=walk?24.2:25.2,back=walk?39.7:38.3,
    west=walk?63.2:65.5,east=walk?92.1:90.7
  ledge(B,58,96,20,front,y,walk)
  ledge(B,58,96,back,42,y,walk)
  ledge(B,58,west,front,back,y,walk)
  ledge(B,east,96,front,back,y,walk)
  const guard=(x,z,u,v,mesh=false)=>rail(B,[x,y,z],[u,y,v],{mesh,block:walk})
  // The white catwalk angles across the light well on offset bearings.
  const start=walk?66.88:85.78,end=walk?70.73:81.1,width=walk?2.53:3
  const a=[start,y,front],b=[start+width,y,front],c=[end+width,y,back],d=[end,y,back]
  B.quad(a,b,c,d,0xecece6,'concrete')
  B.quad(...[a,b,c,d].map(p=>up(p,-.519)),white)
  if(walk)B.barrier(a,d,c,b)
  for(const [p,q] of [[a,d],[b,c]]){
    B.quad(p,q,up(q,-.52),up(p,-.52),white)
    B.beam(up(p,-.107),up(q,-.107),.024,.028,zinc,'metal')
    B.beam(up(p,-.46),up(q,-.46),.047,.048,grey,'metal')
    rail(B,p,q,{block:walk,mesh:true})
  }
  guard(west,front,start,front)
  guard(start+width,front,east,front)
  guard(east,front,east,back,true)
  guard(west,front,west,back,true)
  guard(west,back,end,back)
  if(walk){
    guard(end+width,back,75.85,back)
    guard(75.85,back,75.85,34.8)
    guard(75.85,34.8,80,34.8)
    guard(80,34.8,80,36.1)
    guard(80,38.9,80,back)
    guard(80,back,east,back)
  }else guard(end+width,back,east,back)
  // Shadow reveals and linear fixtures beneath the stacked galleries.
  for(const z of [front+.014,back-.014]){
    B.box(77,y-.161,z,38,.041,.022,grey)
    B.box(77,y-.568,z,38,.033,.048,0xdbddd9)
    for(let i=0;i<9;i++)B.box(60.14+i*4.22,y-.684,z+(z===front+.014?-1.31:1.31),2.58,.022,.087,light,'emit')
  }
  for(const [x,w] of [[(58+west)/2,west-58],[(96+east)/2,96-east]]){
    for(let i=0;i<Math.round(w/.21);i++)B.box(x-w/2+.12+i*.21,y-.732,32,.059,.092,15.95,0xc7c9c6,'metal')
    for(let i=0;i<4;i++)B.box(x,y-.788,25.77+i*4,.08,.028,2.11,light,'emit')
  }
}

function columns(B){
  for(const [x,z,r,from,to,tint,limit] of [
    [66.01,27.1,.44,base,15.91,0xc4cf2a,3.15],
    [78.14,33.55,.38,base,15.91,yellow,3.08],
    [90.72,28.18,.521,base,15.91,lime,2.98],
    [91.42,40.12,.49,base,15.91,grey,base],
    [63.57,39.17,.46,0,15.91,grey,0],
    [62.54,25.21,.4,0,15.91,yellow,2.85],
    [87.7,23.2,.437,0,15.91,lime,2.9],
    [72.9,40.64,.455,base,15.91,grey,base]
  ]){
    const shaft=(a,b,radius,col,material='concrete')=>B.rod([x,a,z],[x,b,z],radius,col,material,radius,20)
    // Eliminate the step at each coat of paint instead of sleeving a
    // second full-height cylinder through the core.
    if(limit>from)shaft(from,limit,r,tint,'plain')
    shaft(limit,to,r,0xcdccc6)
    shaft(from,from+.083,r+.026,zinc,'metal')
    for(let y=limit+.71;y<to-.22;y+=2.12)shaft(y,y+.014,r+.003,0xb1b3ac)
    B.solid(x,(from+to)/2,z,1.76*r,to-from,1.76*r)
  }
}

// A static interpretation of the Harvard Time Capsule installation. Each
// flip disc is one tilted face. Varying their angles gives a glint when
// passing this wall, without a live camera or a video texture.
function timeCapsule(B){
  let seed=150
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const tones=[
    [0x386373,0x3c8399,0x71a2a9,0x279cb1,0x7db0a7],
    [0x467862,0x629065,0x97c268,0xb1d65f,0x568460],
    [0x9b9f46,0xcad952,0xffcf32,0xf7d364,0xe7e44f]
  ]
  for(let i=0;i<3;i++){
    const x=80.6+2.11*i,y=base+1.86,z=26.16
    B.box(x,y,z,1.76,1.76,.175,white,'metal')
    B.box(x,y,z+.094,1.69,1.69,.036,0x293332)
    const count=34,w=1.627/count
    for(let v=0;v<count;v++)for(let u=0;u<count;u++){
      const q=u/count-.5,t=v/count-.5
      const a=x+1.63*q+w*.5,b=y+1.63*t+w*.5
      const alpha=(q-.13*t-.19)**2+(t-.267)**2<.012 ||
        Math.abs(q-.14*t-.184)<.115&&t<.179&&t>-.181 ||
        t<-.178&&Math.abs(Math.abs(q-.157)+.41*(t+.178))<.06 ||
        t<.19&&t>-.104&&Math.abs(Math.abs(q-.217)+.21*t-.135)<.036
      const tilt=.017*random()-.0085,c=z+.126
      const col=(i===1&&alpha||random()<.145)?0x20282c:tones[i][Math.floor(random()*5)]
      const h=w*.43
      B.quad([a-h,b-h,c-tilt],[a+h,b-h,c-tilt],[a+h,b+h,c+tilt],[a-h,b+h,c+tilt],col,'metal')
    }
    B.box(x,y-.923,z+.037,.136,.109,.036,zinc)
  }
  B.text(82.7,base+.697,26.142,2.16,.143,0,'HARVARD TIME CAPSULE',shadow)
}

function table(B,x,y,z,r){
  const post=(lo,hi,w,c)=>B.rod([x,y+lo,z],[x,y+hi,z],w,c,'metal',w,18)
  post(.011,.043,.3,grey);post(.043,.699,.038,zinc)
  post(.699,.743,r,white)
}
function chair(B,x,y,z,angle,color,lounge=false,timber=false){
  const s=Math.sin(angle),c=Math.cos(angle)
  const p=(u,h,v)=>[x+u*c+v*s,y+h,z-u*s+v*c]
  if(!lounge){
    // The lime chairs are one continuous molded shell, flaring at the
    // seat and narrowing where the back curls around the sitter.
    const profile=[[.21,.423,.195],[.176,.456,.228],[-.129,.436,.235],[-.193,.46,.214],
      [-.225,.534,.198],[-.268,.762,.231],[-.273,.823,.203]]
    const edge=([v,h,w],u)=>p(w*u,h+(h>.5?-.024:.015)*u*u,v+(h>.5?.058:-.013)*u*u)
    for(let i=1;i<profile.length;i++)for(let u=-1;u<1;u+=.5){
      const a=profile[i-1],b=profile[i]
      B.quad(edge(a,u),edge(a,u+.5),edge(b,u+.5),edge(b,u),color)
    }
    B.near(30)
    for(const side of [-1,1]){
      B.beam(p(side*.219,.024,-.191),p(side*.219,.024,.19),.019,.021,steel,'metal')
      for(const end of [-1,1])
        B.beam(p(side*.219,.023,end*.19),p(side*.193,.445,end*.17),.021,.021,steel,'metal')
    }
    B.near(0)
    return
  }
  if(timber){
    for(const u of [-1,1])for(const v of [-1,1])
      B.rod(p(u*.245,0,v*.247),p(u*.172,.395,v*.172),.022,0xdfb27e,'wood',.04,6)
  }else{
    B.rod(p(0,.045,0),p(0,.378,0),.058,steel,'metal')
    for(const sign of [-1,1])B.rod(p(sign*.32,.05,-.32),p(-sign*.32,.05,.32),.023,steel,'metal')
  }
  B.ball(x,y+.394,z,.449,.124,.435,color,'rug')
  // Rolled upholstered rim and curved arms. Each transverse section
  // closes back against the seat so the profile reads from either side.
  const profile=[[.364,.297],[.439,.421],[.511,.984],[.491,1],[.456,.98],[.339,.488],[.364,.297]]
  const point=(i,[r,h])=>{
    const a=(i/12-.5)*3.5
    const top=.379+.318*Math.cos(a)+.258*Math.pow(Math.cos(a),2)
    return p(r*Math.sin(a),h>.8?top+h-1+.195:h,-r*Math.cos(a))
  }
  for(let j=0;j<12;j++)for(let k=1;k<profile.length;k++){
    const a=profile[k-1],b=profile[k]
    B.quad(point(j,a),point(j+1,a),point(j+1,b),point(j,b),color,'rug')
    if(k<profile.length-1 && k>1 && (j===0 || j===11)){
      const e=j===0?0:12
      B.tri(point(e,a),point(e,b),point(e,profile[0]),color,'rug')
    }
  }
}

function lounge(B){
  const y=base+.12
  // Timber floor island with a low illuminated reveal. Keep the entire
  // path off the bottom stair clear along z=28.9 to 32.1.
  B.box(83.46,base+.0465,36.068,12.64,.093,7.1,0xcd8f4d,'wood')
  B.box(83.46,base+.088,36.068,12.72,.021,7.18,0xffd698,'emit')
  B.box(83.46,base+.109,36.068,12.82,.022,7.28,oak,'wood')
  B.solid(83.46,base+.06,36.068,12.82,.12,7.28)
  for(let i=0;i<34;i++)B.box(83.46,y+.002,32.64+i*.208,12.74,.004,.007,0xb58763)
  for(const [x,z] of [[80.72,36.16],[86.36,36.46]]){
    table(B,x,y,z,.46)
    B.solid(x,y+.35,z,.67,.7,.67)
    for(let i=0;i<4;i++){
      const a=i*tau/4+.4
      const x0=x+Math.sin(a)*1.38,z0=z+Math.cos(a)*1.38
      chair(B,x0,y,z0,a+Math.PI,scarlet,true)
      B.solid(x0,y+.292,z0,.546,.584,.546)
    }
  }
  for(const x of [88.57,92.62]){
    table(B,x,base,29.72,.629)
    B.solid(x,base+.36,29.72,.83,.72,.83)
    for(let j=0;j<4;j++){
      const a=j*tau/4
      chair(B,x+Math.sin(a)*.973,base,29.72+Math.cos(a)*.973,a+Math.PI,lime)
    }
  }
  // Under-stair gardens keep the low-headroom zones out of the way.
  B.box(68.86,base+.245,30.47,7.72,.49,2.82,grey,'concrete')
  B.solid(68.86,base+.279,30.47,7.72,.558,2.82)
  B.box(68.86,base+.506,30.47,7.53,.036,2.64,0x4a4537)
  for(let i=0;i<92;i++){
    const x=65.16+(i*.643%7.4),z=29.32+(i*1.265%2.31)
    const h=.29+(i*.3194%.45)
    const a=i*2.4
    for(const s of [-1,1]){
      B.tri([x,base+.49,z],[x+.254*s*Math.sin(a),base+h+.536,z+.192*s*Math.cos(a)],[x+.114*Math.cos(a),base+.524,z+.114*Math.sin(a)],i%2?0x5a7d35:0x52672b)
    }
  }
  B.solid(71,base+.58,33.02,12,1.16,2.01)
}

function plantLedge(B,x,z,y,length){
  B.box(x,y-.328,z,length,.656,.664,white)
  B.box(x,y-.018,z,length-.063,.093,.571,0x3d482e)
  B.box(x,y-.52,z-.336,length,.035,.008,grey)
  let seed=3891
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const shades=[0x447032,0x355629,0x658741,0x4a7934,0x79914b,0x799e48]
  for(let i=0;i<Math.ceil(length*6.0);i++){
    const px=x-length/2+.14+(.54+rnd()*.46)*.092+i*.164
    const steps=Math.floor(5+21*rnd()),freq=rnd()*.28+.14
    const v=j=>[px+.082*Math.sin(j*freq+i),y+.211-.128*j,z-.369-.061*Math.cos(j*.125+i)]
    for(let j=0;j<steps;j++){
      const [u,h,w]=v(j),d=v(j+1)
      B.quad([u-.007,h,w],[u+.007,h,w],d,[d[0]-.011,d[1],d[2]],0x435828)
      const w0=.067+rnd()*.082
      for(const sign of [-1,1]){
        const color=shades[Math.floor(rnd()*shades.length)]
        B.quad([u,h,w],[u+.45*sign*w0,h+.017,w-.054],[u+sign*w0,h-.052,w-.11],[u+.31*sign*w0,h-.088,w-.07],color)
      }
    }
    for(let j=0;j<7;j++){
      const p=z-.31+j*.081
      B.tri([px-.128,y,p],[px+.154,y+.13+rnd()*.19,p-.119],[px+.137,y,p],shades[Math.floor(rnd()*shades.length)])
    }
  }
}

function lowerFloor(B){
  B.box(80.5,base-.13,34,31,.26,16,0xe3e0da,'concrete')
  B.solid(80.5,base-.13,34,31,.26,16)
  for(let i=1;i<9;i++)B.box(65+3.5*i,base+.002,34,.014,.004,16,0xc2c1bb)
  for(let i=1;i<5;i++)B.box(80.5,base+.002,26+3.2*i,31,.004,.016,0xc2c1bb)
  for(const sign of [-1,1]){
    for(const [x,z,w,d] of [[80.5,34+sign*7.955,31,.091],[80.5+sign*15.455,34,.091,16]]){
      B.box(x,-2.4,z,w,4.8,d,white)
      B.solid(x,-2.4,z,w,4.8,d)
      B.box(x,-.327,z,w+.196,.654,d+.196,white)
      B.box(x,-.594,z,w+.198,.045,d+.198,grey)
      B.box(x,-4.731,z,w+.033,.138,d+.033,steel,'metal')
    }
  }
  timeCapsule(B)
  lounge(B)
  // Lime drapery behind glazed classroom panels. The folds are shallow
  // sawtooth planes so they retain their shadows when viewed from above.
  for(const x of [72.35,86.54]){
    B.box(x,-2.46,41.863,11.63,3.59,.112,0x6e7875)
    for(let j=0;j<72;j++){
      const u=x-5.59+j*.155
      B.quad([u,-4.67,41.8],[u+.075,-4.67,41.711],[u+.075,-.83,41.711],[u,-.83,41.8],j%2?0x95a434:0x9da73d,'rug')
      B.quad([u+.075,-4.67,41.711],[u+.155,-4.67,41.8],[u+.155,-.83,41.8],[u+.075,-.83,41.711],0xbacd4f,'rug')
    }
    B.box(x,-2.59,41.674,11.51,3.96,.022,water,'glass')
    for(let j=0;j<9;j++)B.box(x-5.751+j*1.438,-2.63,41.605,.053,4.01,.133,zinc,'metal')
    for(const h of [-4.64,-1.59,-.649])B.box(x,h,41.61,11.54,.075,.12,zinc,'metal')
  }
  // Glazed returns and the bright lift-lobby jambs at the east end.
  for(let j=0;j<9;j++){
    B.box(95.868,-2.7,27.04+1.693*j,.053,3.93,1.628,0xc8d8d6,'window')
    B.box(95.794,-2.7,26.207+1.693*j,.116,3.93,.082,white,'metal')
  }
  for(const y of [-4.62,-1.71,-.789])B.box(95.78,y,34,.102,.092,15.72,zinc)
  B.box(90.82,-2.518,26.158,9.996,4.18,.137,yellow)
  for(const x of [88.83,92.67])lift(B,x,base,26.235)
  B.text(86.59,-2.986,26.243,.97,.548,0,'LL1',shadow)
}

function lift(B,x,y,z){
  B.box(x,y+1.273,z+.045,1.77,2.554,.089,shadow,'metal')
  for(const sign of [-1,1]){
    B.box(x+sign*.399,y+1.24,z+.093,.78,2.48,.023,0x9a9d99,'metal')
    B.box(x+sign*.422,y+1.31,z+.107,.031,2.29,.009,0xcbd0ca,'metal')
  }
  B.box(x,y+2.814,z+.051,.349,.176,.046,0x2c383c)
  B.tri([x-.06,y+2.77,z+.086],[x+.06,y+2.77,z+.086],[x,y+2.871,z+.086],0x6adeff,'emit')
  B.box(x+1.061,y+1.13,z+.068,.113,.33,.072,steel,'metal')
  // Crimson placard, jambs and sill.
  B.box(x-1.365,y+1.714,z+.038,.602,.419,.053,0xa42337)
  for(let i=0;i<4;i++)B.box(x-1.571,y+1.79-i*.052,z+.067,.043,.02,.009,white)
  for(let i=0;i<4;i++)B.box(x-1.35,y+1.79-i*.052,z+.067,i===3?.21:.315,.011,.009,white)
  for(const side of [-1,1])B.box(x+side*.838,y+1.254,z+.106,.067,2.514,.062,steel,'metal')
  B.box(x,y+.017,z+.123,1.774,.034,.086,steel,'metal')
  B.rod([x+1.061,y+1.187,z+.102],[x+1.061,y+1.187,z+.124],.024,white,'emit')
}

function topLight(B){
  // Circular light wells set into a slatted acoustic raft. Each blade
  // stops at the circular return so the skylights are open to the roof.
  const z0=31.04,r=2.085,y=15.23
  const wells=[67.61,77.24,86.87]
  B.box(76.965,16.04,31.365,31.43,.056,12.65,0x383734)
  function blade(a,b,z){
    if(b-a>.078)B.box((a+b)/2,y,z,b-a,.235,.081,0xa7a499)
  }
  for(let z=25.18;z<37.55;z+=.194){
    const chord=Math.sqrt(Math.max(0,r*r-(z-z0)**2))
    if(!chord)blade(61.25,92.68,z)
    else{
      let edge=61.25
      for(const x of wells){
        blade(edge,x-chord,z)
        edge=x+chord
      }
      blade(edge,92.68,z)
    }
  }
  for(const x of wells){
    const pt=(i,r,h)=>[x+Math.cos(i*tau/40)*r,h,z0+Math.sin(i*tau/40)*r]
    for(let i=0;i<40;i++){
      B.quad(pt(i,r,15.09),pt(i+1,r,15.09),pt(i+1,1.46,15.981),pt(i,1.46,15.981),white)
      B.quad(pt(i,r,15.09),pt(i+1,r,15.09),pt(i+1,r+.119,15.09),pt(i,r+.119,15.09),0x393935)
      B.quad(pt(i,r+.119,15.09),pt(i+1,r+.119,15.09),pt(i+1,r+.119,15.39),pt(i,r+.119,15.39),shadow)
      B.tri(pt(i,1.48,15.98),pt(i+1,1.48,15.98),[x,15.98,z0],0xe1eeff,'emit')
    }
  }
  for(const z of [25.75,27.84,34.24,36.46]){
    B.rod([61.56,15.69,z],[92.41,15.69,z],.136,steel,'metal')
    for(let i=0;i<7;i++){
      const x=63.847+i*4.396+.712*Math.sin(z*3.82+i*2.1)
      B.box(x,15.126,z,1.61,.073,.115,shadow)
      B.box(x,15.082,z,1.57,.022,.061,light,'emit')
    }
  }
  // Broad, tapered air circulator between two of the luminous wells.
  const x=81.85,z=32.87,h=14.19
  B.rod([x,h,z],[x,15.43,z],.046,shadow,'metal')
  B.rod([x,h-.134,z],[x,h+.078,z],.193,steel,'metal',.223,16)
  for(let j=0;j<7;j++){
    const a=tau*j/7,s=Math.sin(a),c=Math.cos(a)
    const tip=(r,w)=>[x+r*c-w*s,h+.235*w,z+r*s+w*c]
    B.quad(tip(.171,-.053),tip(.171,.073),tip(1.871,.177),tip(1.888,.064),0x837f77,'metal')
  }
  for(const x of [61.49,65.25,71.25,74.74,81.03,83.94,90.47]){
    B.box(x,15.54,31.38,.096,.169,16.09,zinc,'metal')
    for(const z of [25.61,36.44])B.rod([x,15.34,z],[x,16.16,z],.03,steel,'metal')
  }
}

// Behnisch's 2023 film, 04:20 and 04:54–05:05. The street-level
// bank is white. Its two stacked counterparts are ochre. The seating
// at each level is grouped along the edge, clear of the lift doors.
function liftLobbies(B){
  for(const [y,col] of [[0,0xf3f1eb],[5.4,0xf2b836],[10.8,0xf1b333]]){
    const z=20.32
    // Return the core to the glazed corridor behind, so the end
    // of the shaft is substantial from both gallery approaches.
    B.box(80.05,y+2.36,18.754,13.91,4.72,3.428,col)
    B.box(80.05,y+.069,18.739,13.948,.138,3.44,steel,'metal')
    for(const side of [-1,1]){
      const u=80.05+side*6.956
      for(let i=0;i<4;i++)B.box(u,y+2.43,17.464+i*.854,.019,4.571,.842,0xaeaea8,'metal')
    }
    B.box(80.05,y+.065,z+.174,13.93,.13,.072,steel,'metal')
    B.box(80.05,y+4.589,z+.176,13.94,.094,.041,y?0xdd9918:grey)
    if(y<10)B.solid(80.05,y+2.36,18.8,13.91,4.72,3.52)
    for(let i=0;i<3;i++){
      const x=75.36+i*4.72
      lift(B,x,y,z+.17)
      B.rod([x,y+4.588,21.59],[x,y+4.713,21.59],.399,white,'emit',.399,18)
    }
    B.text(73.59,y+2.38,z+.161,.668,.77,0,String(1+y/5.4),0x5c4f39)
    if(!y)continue
    const row=y===5.4?23.25:24.15
    for(const sign of [-1,1]){
      const x=80.05+sign*1.15
      chair(B,x,y,row,-sign*1.27,orange,true,true)
      if(y===5.4)B.solid(x,y+.315,row,.63,.63,.61)
    }
    table(B,80.05,y,row+.046,.372)
    if(y===5.4)B.solid(80.05,y+.35,row,.48,.7,.48)
  }
  // Stainless sorting station at the end of the ground bank.
  for(const [x,c] of [[85.96,0x385984],[86.46,0x49784b],[86.96,0x43464b]]){
    B.box(x,.515,20.965,.491,1.03,.68,0x989b99,'metal')
    B.box(x,1.041,20.965,.494,.058,.69,c)
    B.box(x,1.072,20.965,.298,.009,.31,0x282b2c)
    B.box(x,.814,21.313,.282,.156,.018,c)
  }
  B.solid(86.46,.524,20.965,1.47,1.048,.672)
}

function cafe(B){
  for(const [i,x] of [67.78,71.27,74.95,78.51,82.07,89.89,93.5].entries()){
    const z=i%2?24.16:24.34
    table(B,x,0,z,.569)
    B.solid(x,.365,z,.84,.73,.84)
    const count=i%3===2?3:4
    for(let j=0;j<count;j++){
      const a=j*tau/count+.456+i*.377
      const u=x+.862*Math.sin(a),v=z+.862*Math.cos(a)
      chair(B,u,0,v,a+Math.PI+.079,0xbacc44)
      B.solid(u,.307,v,.341,.614,.341)
    }
    if(i%2===0){
      // Tent cards, folded along the top.
      B.near(26)
      for(const side of [-1,1]){
        const p=(u,h)=>[x+u,.745+h,z+side*(.055-h*.28)]
        B.quad(p(-.098,0),p(.098,0),p(.098,.19),p(-.098,.19),0x941635)
        B.beam(p(-.066,.103),p(.066,.103),.014,.011,white)
      }
      B.near(0)
    }
  }
  // Two small upholstered benches between the table groups.
  for(const x of [84.72,86.51]){
    B.box(x,.386,25.331,1.53,.22,.699,0x7d9a37,'rug')
    B.box(x,.623,25.606,1.53,.472,.195,0x77922e,'rug')
    for(const s of [-1,1]){
      B.box(x+s*.651,.157,25.331,.044,.303,.584,steel,'metal')
      B.box(x+s*.651,.016,25.331,.167,.032,.623,zinc,'metal')
    }
    B.solid(x,.334,25.331,1.47,.668,.623)
  }
}

function skyLobby(B){
  // Timber deck and paired lounge settings at the open edge of level 2.
  const y=5.414
  B.box(60.6,y-.007,31.95,5.199,.014,15.495,0xc89664,'wood')
  for(const [z,tone] of [[28.42,0xcc3524],[34.62,0xbb2922]]){
    for(const sign of [-1,1]){
      chair(B,61.22,y,z+sign*1.21,sign>0?3.49:-.362,tone,true,true)
      B.solid(61.22,y+.31,z+sign*1.21,.622,.62,.619)
      const x=sign<0?60.61:62.03
      B.rod([x,y+.02,z],[x,y+.401,z],.259,sign<0?orange:scarlet,'rug',.349,16)
      B.ball(x,y+.412,z,.345,.061,.345,sign<0?orange:scarlet,'rug')
      B.solid(x,y+.226,z,.442,.452,.442)
      const v=z+sign*.913,u=sign<0?60.336:62.007
      for(const [h,r,t] of [[0,.192,.028],[.028,.021,.476],[.504,.344,.024]]){
        B.rod([u,y+h,v],[u,y+h+t,v],r,0x292827,'metal',r,16)
      }
      B.solid(u,y+.254,v,.36,.508,.36)
    }
  }
  // A small breakout alcove on the upper gallery, with an acoustic
  // curtain and a seam of daylight between wall and soffit.
  B.box(58.23,12.82,32.25,.12,4.09,10.66,white)
  for(let i=0;i<51;i++){
    B.box(58.41,12.648,27.53+i*.173,i%2?.24:.13,3.48,.164,i%2?0x97b53b:lime,'rug')
  }
  for(const z of [28.48,32.15,35.82]){
    table(B,61.36,10.8,z,.728)
    for(const sign of [-1,1])chair(B,61.33+sign*1.12,10.8,z,-sign*Math.PI/2,0xb8cb35)
    B.rod([61.36,13.49,z],[61.36,15.42,z],.014,zinc,'metal')
    B.rod([61.36,13.37,z],[61.36,13.5,z],.558,white,'emit',.558,18)
  }
}

export function addSecAtrium(B){
  lowerFloor(B)
  stairs(B)
  gallery(B,5.4,true)
  gallery(B,10.8,false)
  columns(B)
  plantLedge(B,71.09,39.824,5.4,11.16)
  plantLedge(B,86.27,39.824,5.4,8.36)
  plantLedge(B,73.68,38.49,10.8,8.24)
  liftLobbies(B)
  cafe(B)
  skyLobby(B)
  topLight(B)
}
