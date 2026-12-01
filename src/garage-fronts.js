import {createElevationBatch, elevationFrame} from './house-upgrades.js'

// Cambridge 3D survey, object 16586. The 1860s stable is at the shared corner.
// The opening schedules follow the existing elevations on Bruner/Cott sheets 40
// and 43. Coordinates on the sheets run left to right from each public sidewalk.
const assetRoot = new URL('../assets/garage-fronts/', import.meta.url)
const west = [-246.58661,-177.35907]
const corner = [-194.61882,-150.05725]
const north = [-178.84428,-187.76984]
const roof = 16.6233, iron = 0x333532, sandstone = 0xab9981
const art = {
  banner:[4,4,112,468], le:[126,4,160,140], wine:[298,4,140,140],
  comics:[450,4,146,130], subway:[608,4,144,144], vineyard:[764,4,250,185],
  prints:[125,160,150,208], covers:[286,160,128,208], curtain:[426,160,150,208],
  tasty:[588,213,312,54], newbury:[588,349,312,54],
  mayfly:[915,207,48,103], hearts:[967,207,48,103], blinds:[916,321,99,147],
  anime:[581,420,182,40], hemp:[773,420,134,40]
}

function artwork(B, key, points, square=[[0,0],[1,0],[1,1],[0,1]]) {
  const [x,y,w,h] = art[key]
  const uv = square.map(([u,v]) => [(x+.5+u*(w-1))/1024,1-(y+.5+(1-v)*(h-1))/512])
  for(let i=1;i<points.length-1;i++)
    B.tri('signs-and-displays',0xffffff,[points[0],points[i],points[i+1]],[uv[0],uv[i],uv[i+1]])
}

function print(B,f,key,x,b,d,w,h) {
  artwork(B,key,[f.at(x-w/2,b,d),f.at(x+w/2,b,d),f.at(x+w/2,b+h,d),f.at(x-w/2,b+h,d)])
}

function wallFrame(a,b) {
  return elevationFrame(...a,a[1]-b[1],b[0]-a[0])
}

// All wall strips use the same brick origin, including the strips above
// segmental heads. No wall triangle spans the mouth of a window or doorway.
function brickFace(B,f,l,r,lb,rb,lt,rt,d=0,color=0xffffff) {
  if(r-l<.0001 || Math.max(lt-lb,rt-rb)<.0001) return
  const p=[[l,lb],[r,rb],[r,rt],[l,lt]]
  const points=p.map(([x,y])=>f.at(x,y,d)), uv=p.map(([x,y])=>[x/5.1,y/1.77])
  for(const [i,j,k] of [[0,1,3],[1,2,3]]) {
    if(Math.abs((p[j][0]-p[i][0])*(p[k][1]-p[i][1])-(p[k][0]-p[i][0])*(p[j][1]-p[i][1]))<.00001) continue
    B.tri('brickwork',color,[points[i],points[j],points[k]],[uv[i],uv[j],uv[k]])
  }
}

function room(B,f,o) {
  const {l,r,b,t,kind}=o, w=r-l, x=(l+r)/2, h=t-b
  const retail = kind==='display'||kind==='door', entry=kind==='door'
  const stairs=o.steps||0, landing=b+stairs*.117
  const glass=entry?-(.80+Math.max(0,stairs-3)*.28):retail?-.29:-.19
  // Wall, ceiling and return walls surround an actual volume behind the pane.
  const back=stairs===5?-3.75:entry?-2.10:o.diner?-2.75:retail?-1.65:-1.36
  const high=t+(o.rise||0), shade=retail?(o.diner?0x797466:0x59564b):[0xa0998c,0x7e817a,0xa89f89,0x88877b][(o.index||0)%4]
  B.panel(f,'solid',x,b,back,w,high-b,shade)
  for(const u of [l,r]) B.quad('solid',shade,f.at(u,b,glass),f.at(u,b,back),f.at(u,high,back),f.at(u,high,glass))
  for(const y of [b,high]) B.quad('solid',y===b?0x5b5044:0xc6c0ac,
    f.at(l,y,glass),f.at(l,y,back),f.at(r,y,back),f.at(r,y,glass))
  if(entry) {
    const doorW=Math.min(1.8,w-.2), top=Math.min(landing+2.40,t-.10)
    if(stairs===5) {
      // A view down the Garage's public mezzanine is visible beyond the two
      // glass leaves. The walls, floor, jambs, steps and rails are independent.
      B.panel(f,'mall-passage',x,landing+.02,back+.05,w-.06,2.68,0xcfbca9)
      B.quad('solid',0x9e7859,f.at(l,landing,glass),f.at(r,landing,glass),f.at(r,landing,back),f.at(l,landing,back))
      for(let i=0;i<3;i++) B.block(f,x,top+.43,back+.38+i*.77,.48,.045,.18,0xd7be87)
    } else {
      B.panel(f,'solid',x,top+.05,back+.012,w*.92,.15,0xb4a57f)
      B.panel(f,'solid',x,landing+.76,back+.025,w*.66,.44,0x8b7860)
    }
    for(const u of [x-doorW/2,x,x+doorW/2]) B.block(f,u,landing,glass+.035,.052,top-landing,.09,stairs?0xa69d88:iron)
    B.block(f,x,top,glass+.03,w,.077,.11,iron)
    for(const s of [-1,1]) B.block(f,x+s*.13,landing+.94,glass+.095,.035,.34,.075,0xc5beaa)
    // The two arcaded mall entries have their tiled stairs inside the jambs.
    if(stairs) {
      const run=(-glass-.09)/stairs
      for(let i=0;i<stairs;i++) {
        const step=b+(i+1)*.117
        B.block(f,x,b,-.055-(i+.5)*run,w-.035,step-b,run+.005,0x956e54)
        B.block(f,x,step-.025,-.052-i*run,w-.035,.028,.043,0xb18c70)
      }
      for(const side of [-1,1]) {
        const u=x+side*(w/2-.13), rise=stairs*.117
        B.block(f,u,b+.13,-.15,.035,.66,.035,iron)
        B.block(f,u,landing+.11,glass+.13,.035,.68,.035,iron)
        for(const k of [-1,1]) B.quad('solid',iron,
          f.at(u+k*.022,b+.78,-.12),f.at(u+k*.022,b+rise+.78,glass+.07),
          f.at(u+k*.022,b+rise+.825,glass+.07),f.at(u+k*.022,b+.825,-.12))
      }
    }
  } else if(o.diner) {
    // The broad windows on the JFK end look onto restaurant seating.
    const tableW=Math.min(1.45,w*.7)
    B.block(f,x,b+.55,glass-.78,tableW,.085,.86,0xad8869)
    B.block(f,x,b,glass-.78,.075,.56,.075,iron)
    for(const side of [-1,1]) {
      const u=x+side*tableW*.58
      B.block(f,u,b+.13,glass-.81,.38,.17,.77,0x835246)
      B.block(f,u+side*.17,b+.24,glass-.81,.07,.45,.78,0x80574c)
    }
    B.block(f,x,b+h-.48,back+.82,.037,.48,.037,iron)
    B.block(f,x,b+h-.53,back+.82,.44,.065,.31,0xd1c4a6)
    B.block(f,x,b+1.22,back+.019,w*.70,.61,.03,0x453e34)
    for(let i=0;i<4;i++) B.block(f,x,b+1.34+i*.09,back+.047,w*(.34+.06*(i%3)),.025,.015,0xae9c76)
  } else if(retail) {
    B.block(f,x,b+.19,back+.35,w*.91,.13,.65,0x5e4e3e)
    B.block(f,x,b+h*.48,back+.26,w*.88,.055,.42,0x9b8870)
    if(o.art) {
      const artW=Math.min(w*.80,1.45), artH=o.art==='vineyard'?1.43:1.65
      B.block(f,x,b+.21,glass-.255,artW+.045,artH+.045,.045,0x393731)
      print(B,f,o.art,x,b+.235,glass-.229,artW,artH)
    } else {
      // Objects in the shop window sit on the shelf at two separate depths.
      for(let i=0;i<4;i++) {
        const u=l+w*(.17+i*.19)
        B.block(f,u,b+.32,back+.40,.17+.10*(i%2),.23+.11*(i%3),.15,[0xbba47a,0x5e6c60,0xa77669,0x827660][i])
      }
    }
  } else {
    const index=o.index||0
    // Curtains hang inside the masonry. The uncovered part of each window
    // looks onto a separate rear plane, visible as the player moves past.
    const curtainW=w*(.19+.16*(index%4))
    if(o.art) {
      print(B,f,o.art,x,b+h*.11,glass-.10,w*.88,h*.81)
    } else if(index%3===1) {
      const drop=h*(index%2?.75:.55)
      print(B,f,'blinds',x,t-drop,glass-.20,w-.04,drop)
    } else {
      print(B,f,'curtain',index%2?l+curtainW/2:r-curtainW/2,b+.03,glass-.22,curtainW,h-.04)
    }
    B.block(f,x,b+.04,back+.27,w*.75,.48,.45,[0x7c7265,0x8a8174,0x7c827a][index%3])
    B.block(f,x,b+h-.10,glass-.29,w,.055,.15,0xc8c4b6)
  }
  B.panel(f,'garage-glass',x,b,glass,w,h)
  const rim=.047
  for(const u of [l+rim/2,r-rim/2]) B.block(f,u,b,glass+.012,rim,h,.085,iron)
  B.block(f,x,b,glass+.012,w,rim,.08,iron)
  if(!o.rise) B.block(f,x,t-rim,glass+.014,w,rim,.083,iron)
  const divisions=o.panes||1
  for(let i=1;i<divisions;i++) B.block(f,l+w*i/divisions,b,glass+.017,.045,h,.095,iron)
  if(retail&&!entry&&h>2.4) B.block(f,x,t-.49,glass+.015,w,.055,.09,iron)
  if(!entry) B.block(f,x,b-.063,glass/2+.015,w+.10,.083,-glass+.16,o.kind==='office'?sandstone:0x8c7260)
  return glass
}

function opening(B,f,o,lo,hi) {
  const {l,r,b,t,kind}=o, w=r-l, center=(l+r)/2, rise=o.rise||0
  brickFace(B,f,l,r,lo,lo,b,b)
  const glass=kind==='blind'?-.16:kind==='brickdoor'?-.32:room(B,f,o)
  if(kind==='blind'||kind==='brickdoor'){
    brickFace(B,f,l,r,b,b,t,t,glass,0xefdfce)
    if(kind==='brickdoor') {
      const dw=Math.min(w-.26,1.11)
      B.block(f,center,.12,glass+.03,dw,Math.min(2.7,t-b),.09,0x684439)
      B.block(f,center+dw*.34,1.10,glass+.086,.035,.15,.05,0x978874)
    }
  }
  // Both sides and the head of the reveal meet the actual backing surface.
  for(const x of [l,r]) {
    const jj=[f.at(x,b,0),f.at(x,b,glass),f.at(x,t,glass),f.at(x,t,0)]
    const uu=x/5.1,ud=(x-glass)/5.1
    const uv=[[uu,b/1.77],[ud,b/1.77],[ud,t/1.77],[uu,t/1.77]]
    for(const [i,j,k] of [[0,1,2],[0,2,3]]) B.tri('brickwork',0xc9b7a2,[jj[i],jj[j],jj[k]],[uv[i],uv[j],uv[k]])
  }
  B.quad('solid',0x997966,f.at(l,b,0),f.at(r,b,0),f.at(r,b,glass),f.at(l,b,glass))
  if(!rise) {
    brickFace(B,f,l,r,t,t,hi,hi)
    B.quad('solid',0x7a6455,f.at(l,t,0),f.at(l,t,glass),f.at(r,t,glass),f.at(r,t,0))
    if(o.lintel) B.block(f,center,t+.012,.02,w+.14,.17,.12,sandstone)
    return
  }
  const radius=w/2, n=Math.max(16,Math.round(Math.PI*(radius+rise)/.25)), ring=o.ring||.16
  for(let i=0;i<n;i++){
    const a=Math.PI*(1-i/n), z=Math.PI*(1-(i+1)/n)
    const px=th=>center+radius*Math.cos(th), py=th=>t+rise*Math.sin(th)
    const lx=px(a),rx=px(z),ly=py(a),ry=py(z)
    brickFace(B,f,lx,rx,ly,ry,hi,hi)
    B.quad('solid',0x775849,f.at(lx,ly,0),f.at(rx,ry,0),f.at(rx,ry,glass),f.at(lx,ly,glass))
    if(kind==='blind'||kind==='brickdoor') brickFace(B,f,lx,rx,t,t,ly,ry,glass,0xefdfce)
    else B.tri('garage-glass',0xffffff,[f.at(center,t,glass),f.at(lx,ly,glass),f.at(rx,ry,glass)])
    // Cut voussoirs rotate around the arch instead of continuing the horizontal bond.
    const rim=(th,outer,d)=>f.at(center+(radius+outer)*Math.cos(th),t+(rise+outer)*Math.sin(th),d)
    B.quad('solid',0xa98b72,rim(a,0,.012),rim(z,0,.012),rim(z,ring,.012),rim(a,ring,.012))
    const gap=(a-z)*.046
    const brick=[0x835841,0x895c48,0x7f543f,0x875b43][i%4]
    B.quad('solid',brick,rim(a-gap,0,.023),rim(z+gap,0,.023),rim(z+gap,ring,.023),rim(a-gap,ring,.023))
  }
}

function row(B,f,left,right,lo,hi,openings) {
  let x=left
  for(const o of openings) {
    brickFace(B,f,x,o.l,lo,lo,hi,hi)
    opening(B,f,o,lo,hi)
    x=o.r
  }
  brickFace(B,f,x,right,lo,lo,hi,hi)
}

function cornice(B,f,l,r,y) {
  const x=(l+r)/2,w=r-l
  for(const [dy,h,d,color] of [[0,.083,.13,0x795440],[.09,.12,.20,0x97684d],[.23,.095,.16,0x674c3e],[.34,.085,.26,0xa47e61]])
    B.block(f,x,y+dy,d/2,w,h,d,color)
  const count=Math.round(w/.26)
  for(let i=0;i<count;i++) B.block(f,l+(i+.5)*w/count,y+.15,.13,.103,.115,.15,0x845b45)
}

function blade(B,f,key,u,b,w,h,shape='rect',near=.24) {
  const far=near+w
  B.block(f,u,b+h-.09,near/2+.025,.063,.067,near+.09,iron)
  const outline=shape==='round'?Array.from({length:24},(_,i)=>[.5+.5*Math.cos(i*2*Math.PI/24),.5+.5*Math.sin(i*2*Math.PI/24)])
    :shape==='diamond'?[[.5,0],[1,.5],[.5,1],[0,.5]]:[[0,0],[1,0],[1,1],[0,1]]
  const pts=(s,uv)=>uv.map(([p,v])=>f.at(u+s*.035,b+v*h,s>0?far-p*w:near+p*w))
  for(const s of [-1,1]) artwork(B,key,pts(s,outline),outline)
  const rim = outline.map(([p,v])=>[near+p*w,b+v*h])
  for(let i=0;i<rim.length;i++){
    const [a,y]=rim[i],[c,z]=rim[(i+1)%rim.length]
    B.quad('solid',iron,f.at(u-.033,y,a),f.at(u+.033,y,a),f.at(u+.033,z,c),f.at(u-.033,z,c))
  }
}

function banner(B,f,u) {
  const top=12.26,base=5.78,w=1.36,near=.38
  B.block(f,u,top-.045,(near+w)/2,.065,.072,near+w+.10,iron)
  for(const s of [-1,1]){
    const at=(v,y)=>f.at(u+s*.028+v*.07,y,near+(s<0?v:1-v)*w)
    artwork(B,'banner',[at(0,base),at(1,base),at(1,top),at(0,top)])
  }
  // An asymmetric curved tail below the lettering stiffens the free edge.
  for(let i=0;i<12;i++){
    const v=i/12,q=(i+1)/12,hem=p=>base-.90*Math.sqrt(Math.max(0,1-p*p))
    const pt=(p,y)=>f.at(u+p*.07,y,near+p*w)
    B.quad('solid',0x942d39,pt(v,hem(v)),pt(q,hem(q)),pt(q,base+.01),pt(v,base+.01))
  }
}

function mountingArms(B,f,positions) {
  for(const u of positions){
    const low=f.at(u,roof-.88,.05), high=f.at(u,roof-.58,1.42)
    B.quad('solid',iron,f.at(u-.022,low[1],.05),f.at(u+.022,low[1],.05),
      f.at(u+.022,high[1],1.42),f.at(u-.022,high[1],1.42))
  }
}

function mountAuburn(B) {
  const f=wallFrame(west,corner), width=Math.hypot(corner[0]-west[0],corner[1]-west[1])
  const x=mark=>(mark-103)*width/1030
  const modern=x(731)
  // Seven wide windows above the later wing, four above the old stable.
  const newerMid=[[131,171,2],[182,201,1],[211,251,2],[261,280,1],[291,331,2],
    [342,361,1],[372,412,2],[422,441,1],[452,492,2],[502,521,1],[533,552,1],
    [562,602,2],[613,653,2],[659,678,1],[688,707,1]]
  function windows(left,right,pairs,lo,hi,b,t,lintel=false){
    const o=pairs.map(([l,r,panes],i)=>({l:x(l),r:x(r),b,t,kind:'office',panes,index:i,lintel,
      art:lo===7.22&&left===731?(l===1004?'hearts':l===1101?'mayfly':null):null}))
    row(B,f,x(left),x(right),lo,hi,o)
  }
  windows(103,731,Array.from({length:7},(_,i)=>[131+i*80.4,200+i*80.4,3]),11.55,roof,12.84,14.90)
  windows(731,1133,[[789,857,3],[865,930,3],[939,996,3],[1004,1076,3]],11.55,roof,12.48,14.9)
  windows(103,731,newerMid,7.22,11.55,8.19,10.29,true)
  windows(731,1133,[[745,763,1],[789,828,2],[840,857,1],[887,926,2],[941,981,2],[1004,1022,1],[1037,1077,2],[1101,1120,1]],
    7.22,11.55,7.85,9.88)
  windows(103,731,[[134,168,2],[184,199,1],[214,248,2],[264,279,1],[294,329,2],[344,360,1],
    [374,409,2],[424,440,1],[454,489,2],[504,520,1],[534,551,1],[565,600,2],[615,649,2],[688,704,1],[709,724,1]],
    4.35,7.22,4.88,6.67,true)
  const stores=[[116,202,'display',2],[212,281,'display',2],[293,362,'display',2],[373,440,'door',2],
    [453,521,'door',2],[533,599,'display',3],[612,678,'display',3],[688,725,'display',2]]
  row(B,f,0,modern,0,4.35,stores.map(([l,r,kind,panes])=>({l:x(l),r:x(r),b:kind==='door'?.12:.37,t:3.55,kind,panes,diner:kind==='display'})))
  B.block(f,modern/2,3.80,.095,modern,.20,.25,0x99816d)
  B.block(f,modern/2,4.08,.1,modern,.12,.27,0xb8a18a)
  print(B,f,'tasty',x(165),3.58,.031,x(220)-x(111),.33)
  const stable=[
    [737,771,.12,2.33,0,'door'], [781,837,.075,4.35,1.70,'door'],
    [851,875,5.43,5.44,.76,'blind'],[887,978,4.12,4.13,2.90,'blind'],
    [990,1015,5.4,5.41,.77,'blind'],[1028,1080,1.94,4.32,1.64,'office'],
    [1093,1127,.43,3.02,.56,'display','prints']
  ]
  row(B,f,modern,width,0,7.22,stable.map(([l,r,b,t,rise,kind,art])=>({l:x(l),r:x(r),b,t,rise,kind,art,ring:rise>1?.23:.14,steps:l===781?5:0})))
  // Three low vents and the line of small tenant signs beneath the large blind arch.
  for(const m of [849,887,917,946]) {
    const w=m===849?.7:1.05
    B.block(f,x(m),.35,.014,w,.59,.045,0x594d3a)
    for(let i=0;i<5;i++) B.block(f,x(m),.40+.097*i,.044,w-.075,.042,.045,0x765e4c)
  }
  print(B,f,'anime',x(921),3.60,.032,2.85,.46)
  print(B,f,'hemp',x(974),3.60,.032,2.43,.46)
  for(const [l,r] of [[731,780],[838,1027],[1080,1133]]) cornice(B,f,x(l),x(r),3.93)
  B.block(f,(modern+width)/2,7.22,.07,width-modern,.11,.17,sandstone)
  B.block(f,width/2,roof-.17,.055,width,.12,.13,0x946e56)
  banner(B,f,x(809))
  blade(B,f,'le',x(997),3.62,.63,.70)
  blade(B,f,'wine',x(1063),3.38,.84,.91,'round')
  print(B,f,'newbury',x(761),3.54,.031,2.43,.47)
  mountingArms(B,f,[x(752),x(937),x(1082)])
}

function dunster(B) {
  const f=wallFrame(corner,north),width=Math.hypot(north[0]-corner[0],north[1]-corner[1])
  const x=mark=>(mark-251)*width/717
  function windows(pairs,lo,hi,b,t) {
    row(B,f,0,width,lo,hi,pairs.map(([l,r,panes],index)=>({l:x(l),r:x(r),b,t,kind:'office',panes,index})))
  }
  windows([[272,343,3],[352,437,4],[445,551,4],[559,627,3],[636,719,3],[727,842,5],[851,953,5]],
    11.55,roof,12.48,15.03)
  windows([[272,291,1],[318,337,1],[373,412,2],[445,484,2],[502,541,2],[589,629,2],
    [640,680,2],[699,717,1],[740,780,2],[788,828,2],[875,915,2],[935,954,1]],7.26,11.55,7.91,10.06)
  const panels=[[267,290],[313,336],[353,391],[410,428],[446,484],[500,522],[540,576],[594,616],
    [632,671],[689,711],[728,766],[783,805],[825,863],[881,905],[922,961]]
  row(B,f,0,width,4.48,7.26,panels.map(([l,r])=>({l:x(l),r:x(r),b:4.77,t:5.62,kind:'blind'})))
  const arcade=[
    [262,295,'display','prints'],[308,341,'display','covers'],[354,388,'display','vineyard'],
    [401,435,'blind'],[447,481,'brickdoor'],[495,529,'display','vineyard'],[542,576,'blind'],
    [588,621,'door'],[630,670,'door'],[683,716,'display'],[730,763,'display'],
    [780,813,'display'],[829,863,'blind'],[875,909,'door'],[922,962,'display']
  ]
  row(B,f,0,width,0,4.48,arcade.map(([l,r,kind,art])=>({l:x(l),r:x(r),
    b:kind==='door'?.34:kind==='brickdoor'?.18:.64,t:3.18,rise:.50,kind,art,steps:kind==='door'?3:0})))
  cornice(B,f,0,width,3.99)
  cornice(B,f,0,width,5.98)
  B.block(f,width/2,7.19,.085,width,.12,.21,sandstone)
  B.block(f,width/2,roof-.17,.055,width,.12,.13,0x946e56)
  banner(B,f,x(625))
  blade(B,f,'comics',x(309),3.71,.58,.62)
  blade(B,f,'subway',x(413),3.54,.95,.89,'diamond')
  for(const mark of [491,889]) blade(B,f,'le',x(mark),3.51,.62,.64)
  mountingArms(B,f,[348,441,554,632,721,848].map(x))
}

export function addGarageFronts(T,group,world) {
  if(!world.buildings?.some(b=>b.id==='357-9'))return
  const B=createElevationBatch(T,group,assetRoot,'The Garage street elevations',['brickwork'])
  B.setHouse('The Garage')
  mountAuburn(B)
  dunster(B)
  B.finish()
  group.getObjectByName('The Garage street elevations').userData.webAnchor=true
}
