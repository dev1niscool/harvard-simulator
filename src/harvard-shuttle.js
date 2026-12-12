// Harvard Transportation reference photographs from the shuttle and charter pages.
// Crimson side, roof and wheel trim
// https://www.transportation.harvard.edu/sites/g/files/omnuum12016/files/2024-08/Shuttle-Annenberg.jpg
// Entry glazing, curb side, windshield rake, rack and lamp clusters
// https://www.transportation.harvard.edu/sites/g/files/omnuum12016/files/2024-06/Transit_ElectricShuttle.jpg
// https://www.transportation.harvard.edu/sites/g/files/omnuum12016/files/2025-07/CHARTER%20EV%20PIC%20%283%29_1.jpg
// Dimensions approximate a 40-foot low-floor bus. Ground is Y=0, forward is -Z.
const tau=Math.PI*2,halfWidth=1.295,entry=-4.785,leaf=.64
const white=0xf3f5f8,rubber=0x16181c,black=0x23272c,alloy=0xb4bec7,chrome=0xe0e5e6
const amber=0xffaf22,handrail=0xe3a72b,pane=0x283b48

// Batch each rigid part so that seats, tires, mirrors and trim have no
// individual draw calls. Tube endpoints can be oriented on arbitrary axes.
function parts(T){
  const pts=[],rgb=[],uv=[],colors=new Map()
  function tri(a,b,c,color,coords){
    if(!colors.has(color))colors.set(color,new T.Color(color).toArray())
    const col=colors.get(color)
    pts.push(...a,...b,...c)
    rgb.push(...col,...col,...col)
    if(coords)uv.push(...coords)
  }
  function quad(a,b,c,d,color,u=0,v=0,w=1,h=1){
    tri(a,b,d,color,[u,v,u+w,v,u,v+h])
    tri(b,c,d,color,[u+w,v,u+w,v+h,u,v+h])
  }
  function box(x,y,z,w,h,d,color){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,k=z-d/2,m=z+d/2
    for(const i of [a,b])quad([i,l,k],[i,l,m],[i,t,m],[i,t,k],color)
    for(const j of [l,t])quad([a,j,k],[b,j,k],[b,j,m],[a,j,m],color)
    for(const s of [k,m])quad([a,l,s],[b,l,s],[b,t,s],[a,t,s],color)
  }
  function tube(a,b,r,c,n=8,r2=r,cap=true){
    const ax=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
    const u=new T.Vector3(0,1,0)
    if(Math.abs(ax.y)>.95)u.set(1,0,0)
    u.cross(ax).normalize()
    const v=new T.Vector3().crossVectors(ax,u)
    const ring=(p,i,R)=>new T.Vector3().fromArray(p).addScaledVector(u,R*Math.cos(tau*i/n)).addScaledVector(v,R*Math.sin(tau*i/n)).toArray()
    for(let j=0;j<n;j++){
      const f=ring(a,j,r),g=ring(a,j+1,r),h=ring(b,j+1,r2),k=ring(b,j,r2)
      quad(f,g,h,k,c)
      if(cap){tri(a,f,g,c);tri(b,h,k,c)}
    }
  }
  function mount(group,material,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    if(uv.length===pts.length/3*2)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    mesh.receiveShadow=!material.transparent&&!material.isMeshBasicMaterial
    group.add(mesh)
    return mesh
  }
  return {tri,quad,box,tube,mount}
}

// Locally drawn vehicle lettering. The small type and three books share a
// single cutout atlas whose transparent patches leave the real glazing clear.
function lettering(T,bus){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const ctx=canvas.getContext('2d')
  const decals=parts(T)
  const red='#a10d32',dark='#1e202b'
  const text=(s,x,y,size,style,c,w)=>{
    ctx.font=style.replace('@',size+'px')
    ctx.textAlign='center'
    ctx.fillStyle=c
    ctx.fillText(s,x,y,w)
  }
  ctx.save()
  ctx.translate(477,490)
  ctx.rotate(.255)
  ctx.fillStyle=red
  ctx.beginPath()
  ctx.moveTo(-387,-383);ctx.lineTo(387,-383)
  ctx.bezierCurveTo(376,87,228,309,0,506)
  ctx.bezierCurveTo(-228,309,-376,87,-387,-383)
  ctx.fill()
  function book(x,y,label){
    ctx.save();ctx.translate(x,y)
    ctx.strokeStyle=dark;ctx.lineWidth=9;ctx.lineJoin='round'
    for(const s of [-1,1]){
      ctx.save();ctx.scale(s,1)
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.moveTo(0,83-10*j)
        ctx.lineTo(128-9*j,78-10*j);ctx.lineTo(128-9*j,-72-11*j)
        ctx.quadraticCurveTo(39,-87-13*j,0,-69-10*j);ctx.closePath()
        ctx.fillStyle='#fffdfa';ctx.fill();ctx.stroke()
      }
      for(const k of [-1,1]){
        ctx.beginPath();ctx.moveTo(85,k*29-13);ctx.lineTo(157,k*29-13);ctx.stroke()
      }
      ctx.restore()
    }
    text(label,0,27,96,'bold @ Georgia,serif',dark,211)
    ctx.restore()
  }
  book(-173,-198,'VE');book(173,-198,'RI');book(0,117,'TAS')
  ctx.restore()
  text('HARVARD',1521,176,188,'@ Georgia,serif',red,962)
  text('SHUTTLE',1612,334,174,'italic @ Arial,sans-serif',dark,773)
  for(let j=0;j<3;j++){
    const x=1040+j*61
    ctx.fillStyle='#838e95'
    ctx.beginPath()
    for(const [a,b] of [[0,0],[22,0],[70,52],[22,104],[0,104],[48,52]])ctx.lineTo(x+a,219+b)
    ctx.fill()
  }
  text('shuttle.harvard.edu',1527,488,116,'italic @ Arial,sans-serif',dark,945)
  text('connecting HARVARD',1530,648,98,'@ Georgia,serif',dark,932)
  text('H A R V A R D',1513,869,160,'@ Georgia,serif',red,947)
  text('HT  11′–2″',1522,995,102,'bold @ Arial,sans-serif',red,750)
  for(const s of [-1,1]){
    function side(z,y,w,h,top,bottom,left=1024,right=2048){
      const p=(u,v)=>[s*1.312,v,z-s*u]
      decals.quad(p(-w/2,y),p(w/2,y),p(w/2,y+h),p(-w/2,y+h),0xffffff,left/2048,1-bottom/1024,(right-left)/2048,(bottom-top)/1024)
    }
    side(1.558,.331,2.986,2.793,0,1024,0,1024)
    side(-1.235,.726,2.197,.715,0,378)
    side(-2.968,2.835,2.269,.289,380,519)
    side(4.004,2.832,2.029,.277,539,692)
    side(-4.687,2.851,.672,.188,891,1024)
  }
  const face=(u,y)=>[u,y,-6.008]
  decals.quad(face(.73,.952),face(-.73,.952),face(-.73,1.173),face(.73,1.173),
    0xffffff,.5,1-890/1024,.5,188/1024)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  decals.mount(bus,new T.MeshLambertMaterial({map,alphaTest:.39,side:T.DoubleSide}),'Crimson shield · shuttle markings')
}

// The side and front dot-matrix signs can change together at a terminus.
function destination(T,bus){
  const canvas=typeof document==='undefined'?null:document.createElement('canvas')
  let current='',map,ctx
  if(canvas){
    canvas.width=768;canvas.height=112
    ctx=canvas.getContext('2d')
    map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const B=parts(T)
    B.quad([.973,2.479,-5.897],[-.973,2.479,-5.897],[-.973,2.799,-5.808],[.973,2.799,-5.808],0xffffff)
    B.quad([1.303,2.409,-2.68],[1.303,2.409,-4.064],[1.303,2.685,-4.064],[1.303,2.685,-2.68],0xffffff)
    B.quad([-.724,2.522,5.891],[.724,2.522,5.891],[.724,2.766,5.891],[-.724,2.766,5.891],0xffffff)
    B.mount(bus,new T.MeshBasicMaterial({map,side:T.DoubleSide}),'Route signs')
  }
  return value=>{
    const label=String(value).toUpperCase()
    if(current===label)return
    bus.userData.destination=current=label
    if(!ctx)return
    ctx.fillStyle='#0c1119'
    ctx.fillRect(0,0,768,112)
    ctx.fillStyle='#ffcb64'
    ctx.font='bold 96px monospace';ctx.textAlign='center'
    ctx.fillText(label,384,91,744)
    ctx.fillStyle='rgba(8,10,12,.61)'
    for(let x=0;x<768;x+=6)ctx.fillRect(x,0,1,112)
    for(let y=0;y<112;y+=6)ctx.fillRect(0,y,768,1)
    map.needsUpdate=true
  }
}

function wheel(T,body,s,rear){
  const B=parts(T),root=new T.Group()
  root.name=(rear?'Rear':'Front')+(s<0?' left':' right')
  root.position.set(s*1.101,.505,rear?3.352:-3.194)
  const rim=(x,r,X,R,c)=>B.tube([s*x,0,0],[s*X,0,0],r,c,24,R,false)
  rim(-.152,.464,-.102,.505,rubber)
  rim(-.102,.505,.099,.505,0x292726)
  rim(.099,.505,.141,.477,rubber)
  rim(.141,.477,.158,.344,rubber)
  rim(.158,.344,.145,.316,black)
  rim(.145,.316,.179,.297,alloy)
  const depth=rear?.057:.17
  rim(.179,.297,depth,.243,rear?0x747879:chrome)
  B.tube([s*(depth-.023),0,0],[s*depth,0,0],.255,alloy,22)
  B.tube([s*depth,0,0],[s*(depth+.032),0,0],.137,0x4a4a4c,16)
  B.tube([s*(depth+.026),0,0],[s*(depth+.044),0,0],.104,black,16)
  for(let j=0;j<10;j++){
    const a=tau*j/10,p=(x,r)=>[x*s,r*Math.cos(a),r*Math.sin(a)]
    B.tube(p(depth,.215),p(depth+.004,.215),.026,black,7)
    B.tube(p(depth,.149),p(depth+.021,.149),.015,chrome,6)
  }
  B.mount(root,body,'Tire and hub')
  return root
}

function makeDoor(T,bus,body,glass,s){
  const door=new T.Group(),partsA=parts(T),panes=parts(T)
  door.position.set(1.276,0,entry+s*leaf)
  bus.add(door)
  const z=-s*leaf/2
  panes.box(0,1.534,z,.013,2.207,.572,pane)
  for(const t of [-1,1])partsA.box(0,1.54,z+t*.286,.049,2.432,.061,black)
  for(const y of [.429,1.178,2.684])partsA.box(0,y,z,.055,.103,.608,rubber)
  partsA.box(-.052,1.193,z,.032,.038,.572,handrail)
  partsA.mount(door,body,'Passenger door · frame')
  panes.mount(door,glass,'Passenger door · glass')
  return door
}

function coach(B,G,L){
  // Underfloor, waist rail, roof beam and the real gap at the boarding step.
  B.box(0,.313,.003,2.027,.143,11.678,rubber)
  B.box(0,.404,.002,2.029,.077,11.59,0x52555a)
  for(const s of [-1,1]){
    for(const [a,b] of [[-5.732,-3.81],[-2.57,2.722],[3.989,5.765]]){
      B.box(s*1.134,.406,(a+b)/2,.258,.073,b-a,0x52555a)
    }
  }
  B.box(0,2.926,.161,2.584,.374,10.918,white)
  B.box(0,3.157,.217,2.387,.106,10.784,white)
  B.box(0,3.274,.604,1.924,.208,3.31,white)
  B.box(0,3.196,.604,1.989,.048,3.386,black)
  for(let i=0;i<10;i++)B.box(0,3.381,-.505+i*.222,1.58,.009,.068,alloy)
  for(const s of [-1,1]){
    const x=s*halfWidth
    const side=(z1,z2,y1,y2,c=white,d=.078)=>B.box(x-s*d/2,(y1+y2)/2,(z1+z2)/2,d,y2-y1,z2-z1,c)
    const first=s>0?entry+leaf:-5.496
    side(first,-3.825,.349,1.529)
    side(-2.563,2.721,.349,1.529)
    side(3.983,5.857,.349,1.529)
    side(-5.498,5.798,2.772,3.105)
    side(first,5.496,1.527,1.593,black)
    side(first,5.532,2.698,2.774,black)
    side(5.461,5.846,1.528,2.818)
    G.quad([s*1.262,1.589,first],[s*1.262,1.589,5.509],[s*1.262,2.708,5.509],[s*1.262,2.708,first],pane)
    for(const z of [first+.02,-4.128,-2.568,-1.148,.317,1.762,3.122,4.416,5.462])
      side(z-.039,z+.039,1.546,2.736,rubber,.101)
    // Cut out both wheel wells with a dark return and painted lip.
    for(const z of [-3.194,3.352]){
      const p=(i,r)=>[x,.505+r*Math.sin(tau*i/28),z+r*Math.cos(tau*i/28)]
      for(let i=0;i<14;i++){
        const a=p(i,.631),b=p(i+1,.631)
        B.quad(a,b,[x,1.529,b[2]],[x,1.529,a[2]],white)
        B.quad(a,b,p(i+1,.572),p(i,.572),black)
        B.quad(p(i,.572),p(i+1,.572),[s*.718,b[1],b[2]],[s*.718,a[1],a[2]],rubber)
      }
      B.box(s*.911,.769,z,.309,.833,1.29,black)
      B.box(s*1.017,1.155,z,.503,.051,1.278,rubber)
      side(z+.668,z+.684,.362,1.519,alloy)
      B.box(x+s*.004,1.27,z-.537,.021,.044,.121,amber)
    }
    for(let i=0;i<11;i++)B.box(x+s*.003,.494+i*.079,5.221,.013,.036,.836,0x5c6266)
    for(const y of [.48,2.89])for(const z of [-5.27,4.435,5.371]){
      if(z<0&&s>0&&y<1)continue
      L.box(s*1.306,y,z,.018,.045,.118,z>5?0xff492a:amber)
    }
    // Sloping corners alongside the windshield and above the engine.
    for(const [a,b,c,d,col] of [[-5.87,-5.413,-5.72,-5.413,white],[-5.72,-5.412,-5.477,-5.412,black]]){
      const y=col===white?1.071:2.73,t=col===white?.329:1.069
      B.quad([x,t,a],[x,t,b],[x,y,d],[x,y,c],col)
    }
    if(s<0)side(-5.525,-5.381,.422,1.558)
    else{
      B.box(1.12,.335,entry,.353,.038,1.30,alloy)
      B.box(1.23,.367,entry,.107,.039,1.288,handrail)
    }
  }
}

function cab(B,G,L){
  // The front glazing rolls around the corners and leans back into the
  // destination panel. Two narrow return pillars continue the painted shell.
  const profile=[
    [.325,-5.988,-5.87],[1.059,-5.985,-5.72],[1.205,-5.977,-5.701],
    [1.291,-5.961,-5.685],[2.472,-5.875,-5.512],[2.821,-5.778,-5.473],
    [2.923,-5.741,-5.469],[3.107,-5.563,-5.449],[3.204,-5.216,-5.17]
  ]
  for(const s of [-1,1]){
    function point(j,i){
      const [y,z,b]=profile[j]
      const w=j===profile.length-1?1.188:halfWidth
      const f=[0,.48,.835,.906,.941,.981,1][i]
      return [w*f*s,y,z+(b-z)*[0,.018,.094,.142,.27,.508,1][i]]
    }
    for(let j=0;j<profile.length-1;j++)for(let i=0;i<6;i++){
      const windshield=i<4&&j===3
      const gasket=(i===4&&j>=2&&j<=4)||(i<4&&(j===2||j===4))
      const batch=windshield?G:B
      batch.quad(point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i),windshield?pane:gasket?black:white)
    }
    B.quad([s*1.295,3.095,-5.45],[s*1.295,3.095,5.575],[s*1.188,3.209,5.575],[s*1.188,3.209,-5.17],white)
    // Near-black lamp pocket with circular reflectors and amber indicators.
    B.box(s*.911,.778,-5.991,.663,.226,.037,rubber)
    for(let i=0;i<3;i++){
      const x=s*(.718+i*.194)
      B.tube([x,.783,-6.011],[x,.783,-6.045],.086,0x525252,12,.076)
      const lens=i===0?B:L
      lens.tube([x,.783,-6.042],[x,.783,-6.053],.065,[0x242d34,0xfff9df,amber][i],12)
    }
    for(const x of [.267,.987])L.box(s*x,3.041,-5.667,.089,.043,.115,amber)
    // Long mirror arms, black rubber shells and inset mirror glass.
    B.tube([s*1.291,2.771,-5.032],[s*1.466,2.76,-5.833],.032,rubber)
    B.tube([s*1.466,2.76,-5.833],[s*1.497,2.517,-5.905],.029,rubber)
    B.box(s*1.495,2.371,-5.907,.194,.342,.158,black)
    B.box(s*1.495,2.371,-5.825,.159,.292,.023,alloy)
    // Wiper linkages parked just above the lower seal.
    B.tube([s*.875,1.226,-5.963],[s*.521,1.462,-6.021],.018,rubber)
    B.tube([s*.521,1.462,-6.021],[s*.043,1.393,-6.017],.017,black)
    // Folded two-place bike cradle.
    for(const y of [.725,1.17]){
      B.tube([s*.834,y,-6.073],[0,y,-6.073],.018,alloy)
      B.tube([s*.829,y,-6.072],[s*.829,y+.096,-6.072],.017,alloy)
      B.tube([s*.834,y+.092,-6.073],[0,y+.092,-6.073],.018,alloy)
    }
    B.box(s*.366,.883,-6.067,.05,.83,.04,alloy)
    // Rear corners, vent slots, marker and stop lamps.
    B.box(s*1.213,1.632,5.765,.151,2.539,.214,white)
    B.box(s*1.127,1.105,5.897,.176,.716,.047,black)
    for(let j=0;j<3;j++){
      const y=.88+.211*j
      L.tube([s*1.127,y,5.924],[s*1.127,y,5.956],.068,[0xfef2d1,amber,0xe32e20][j],12)
    }
    L.box(s*.946,2.909,5.889,.394,.057,.039,0xff2420)
  }
  B.box(0,.471,-5.985,2.542,.266,.219,rubber)
  B.box(0,.514,-6.082,2.528,.042,.032,black)
  B.box(0,.471,5.952,2.545,.278,.285,rubber)
  B.box(0,1.642,5.73,2.497,2.584,.269,white)
  B.box(0,2.992,5.623,2.45,.281,.363,white)
  B.box(0,1.319,5.88,1.912,.996,.047,0x45515b)
  for(let j=0;j<15;j++)B.box(0,.844+j*.067,5.911,1.91,.025,.04,alloy)
  B.box(0,2.112,5.873,1.173,.116,.023,0xa10d32)
}

function interior(B){
  for(const s of [-1,1]){
    B.tube([s*.532,2.347,-3.871],[s*.532,2.347,4.88],.024,handrail)
    for(let j=0;j<9;j++){
      const z=-2.058+.832*j,y=z>2?.981:.841,c=j%2?0x4d3746:0x663442
      B.box(s*.794,y,z,.751,.144,.532,c)
      B.box(s*.794,y+.338,z+.242,.765,.694,.122,c)
      B.box(s*.802,y+.686,z+.242,.657,.047,.131,black)
      B.box(s*.84,(y+.34)/2,z,.063,y-.344,.206,black)
      if(j%3===0)B.tube([s*.488,y,z+.289],[s*.488,2.706,z+.289],.021,handrail)
    }
    B.box(s*.899,2.716,.91,.588,.089,8.938,0xe7e0ce)
  }
  // Driver on the left, with a tilted steering wheel and fare console.
  B.box(-.729,.644,-4.493,.182,.441,.318,black)
  B.box(-.729,.921,-4.493,.534,.145,.518,black)
  B.box(-.729,1.344,-4.218,.551,.838,.192,black)
  B.box(-.727,.967,-5.465,.824,.482,.518,black)
  B.tube([-.727,.955,-5.338],[-.727,1.35,-5.059],.045,black)
  const wheel=j=>[-.727+.211*Math.cos(tau*j/16),1.329+.142*Math.sin(tau*j/16),-5.066-.152*Math.sin(tau*j/16)]
  for(let j=0;j<16;j++)B.tube(wheel(j),wheel(j+1),.018,rubber,6)
  for(let j=0;j<3;j++)B.tube(wheel(j*16/3),[-.727,1.329,-5.066],.021,black)
  B.box(.119,.896,-5.112,.331,.957,.322,black)
  B.box(.119,1.377,-5.102,.255,.022,.267,0x6b95ab)
  for(const z of [entry-leaf,entry+leaf])B.tube([1.041,.422,z],[1.041,2.694,z],.025,handrail)
}

export function createShuttle(T){
  const bus=new T.Group(),B=parts(T),G=parts(T),L=parts(T)
  bus.name='Harvard Shuttle'
  const body=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const glass=new T.MeshPhongMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
    opacity:.663,shininess:72,specular:0x8198a9
  })
  glass.forceSinglePass=true
  const lamps=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  coach(B,G,L)
  cab(B,G,L)
  interior(B)
  B.mount(bus,body,'Body, running gear and cabin')
  G.mount(bus,glass,'Glazing')
  const headlamps=L.mount(bus,lamps,'Road lights')
  const wheels=[]
  for(const s of [-1,1])for(const rear of [false,true]){
    const w=wheel(T,body,s,rear)
    bus.add(w);wheels.push(w)
  }
  const doors=[-1,1].map(s=>makeDoor(T,bus,body,glass,s))
  lettering(T,bus)
  const setDestination=destination(T,bus)
  setDestination('Allston')
  function setDoors(fraction){
    const angle=Math.min(1,Math.max(0,fraction))*Math.PI/2
    doors[0].rotation.y=-angle
    doors[1].rotation.y=angle
  }
  Object.assign(bus.userData,{wheels,doors,headlamps,setDoors,setDestination,wheelRadius:.505,doorPosition:[halfWidth,.344,entry]})
  return bus
}
