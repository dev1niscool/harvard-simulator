// The Freedom Square elevation and chair orientation follow west-front.webp,
// axial-west.webp and the close view in assets/street/lampoon.webp. The portal,
// arch and chairs are geometry. Only the upper tower retains its photo atlas.
const stone=0xdcc7a5, light=0xe8d8bd, bronze=0x5b493c, white=0xfffbee
const tread=.34, rim=1.40, landing=4.50, rear=2.55
const centerX=-28.70,centerZ=-68.72,cos=.924,sin=.383
const half=.80, height=2.30, hingeD=2.81
export const westTowerCut=8.90-(212.4+48)*7.55/448

// Circular courses must be hollow. The old filled disks sliced straight
// through both the entrance and the right-hand stair in the round tower.
export function towerBelt(B,west,y,h,ratio,c,cut=0){
  const r=2.80*ratio,ri=2.766,arc=Math.asin(cut/ri)
  const point=(a,y,r)=>west.p(Math.sin(a)*r,y,Math.cos(a)*r)
  for(let j=0;j<2;j++){
    const sign=j===0?-1:1
    for(let i=0;i<25;i++){
      const angle=k=>sign*(arc+(Math.PI*.5-arc)*k/25)
      const a=angle(i),b=angle(i+1)
      B.quad('solid',c,point(a,y,r),point(b,y,r),point(b,y+h,r),point(a,y+h,r))
      for(const v of [y,y+h])B.quad('solid',c,point(a,v,r),point(b,v,r),point(b,v,ri),point(a,v,ri))
      if(!i&&cut)B.quad('solid',c,point(a,y,r),point(a,y+h,r),point(a,y+h,ri),point(a,y,ri))
    }
  }
}

function towerBase(B,west){
  const wall='lamp-masonry',r=2.885,mouth=Math.asin(1.05/r)
  const point=(a,v)=>west.p(r*Math.sin(a),v,r*Math.cos(a))
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const angle=n=>side*(mouth+(.98-mouth)*n/14)
      const a=angle(i),b=angle(i+1)
      const uv=(angle,h)=>[angle*.50,h/5.8]
      B.quad(wall,0xfff3ea,point(a,1.35),point(b,1.35),point(b,westTowerCut),point(a,westTowerCut),
        uv(a,1.35),uv(b,1.35),uv(b,westTowerCut),uv(a,westTowerCut))
    }
  }
}

// The wood parts of each chair are oriented independently. The back fans
// outward at the top and leans against the two long seat runners.
function chair(B,west,sign){
  const yaw=-sign*.47,c=Math.cos(yaw),s=Math.sin(yaw)
  const p=(x,y,z)=>west.p(1.456*sign+c*x+s*z,rim+y,3.59-s*x+c*z)
  function part(x,y,z,w,h,d,rx=0,rz=0,color=white){
    const pitch=Math.cos(rx),rise=Math.sin(rx),fan=Math.cos(rz),tilt=Math.sin(rz)
    function pt(u,v,a){
      const b=v*pitch-a*rise
      return p(x+u*fan-b*tilt,y+u*tilt+b*fan,z+v*rise+a*pitch)
    }
    const square=v=>[pt(-w/2,v,-d/2),pt(w/2,v,-d/2),pt(w/2,v,d/2),pt(-w/2,v,d/2)]
    const lo=square(-h/2),hi=square(h/2)
    B.quad('solid',color,...hi);B.quad('solid',color,...lo)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      B.quad('solid',color,lo[i],lo[j],hi[j],hi[i])
    }
  }
  for(const q of [-1,1]){
    part(q*.302,.273,.297,.067,.546,.072)
    part(q*.297,.181,-.079,.063,.117,.837,-.32)
    part(q*.293,.389,-.21,.051,.597,.068,-.29)
    part(q*.32,.566,.082,.129,.052,.721,.052)
  }
  for(let i=0;i<7;i++)part(0,.317+i*.011,-.211+i*.095,.615,.042,.084,-.118)
  for(let i=-3;i<=3;i++)part(i*.082,.687-.006*i*i,-.308,.071,.812-.012*i*i,.04,-.31,-.048*i)
  part(0,.657,-.346,.669,.074,.041,-.31)
  part(0,.348,-.241,.621,.069,.061,-.31)
}

export function lampoonEntry(B,west,box){
  towerBase(B,west)
  // The top tread is the full landing up to the door.
  for(let i=0;i<8;i++){
    const top=i===7,depth=top?landing-rear:tread,y=(i+1)*rim/8
    const d=top?(landing+rear)/2:landing+(6.5-i)*tread
    box(B,west,0,0,d,3.94,y-.042,depth,0xaaa095)
    box(B,west,0,y-.042,d+.013,3.95,.042,depth+.026,0xc6bbac)
    for(const q of [-1,1]){
      box(B,west,q*2.104,0,d,.264,y+.271,depth,0xffffff,'lamp-masonry')
      box(B,west,q*2.104,y+.271,d,.312,.094,depth+.018,stone)
    }
  }
  // The stone soffit and oak rebates surround the painted double door.
  for(const q of [-1,1]){
    box(B,west,q*.996,1.36,2.777,.386,westTowerCut-1.36,.455,stone)
    box(B,west,q*1.033,1.396,2.99,.283,.314,.168,0xcdba9c)
    box(B,west,q*.914,1.4,2.999,.126,2.497,.091,light)
    box(B,west,q*.825,1.4,2.808,.05,height,.136,0x7b211b)
    // Two slender flank lights and the blue green stone bosses above.
    const u=q*1.854,theta=Math.asin(u/2.886),ca=Math.cos(theta),sa=Math.sin(theta)
    const f={p:(a,y,d)=>west.p(sa*(2.886+d)+ca*a,y,ca*(2.886+d)-sa*a)}
    box(B,f,0,2.152,.009,.287,.932,.038,0x3f514e)
    for(const side of [-1,1])box(B,f,side*.188,2.123,.035,.101,1.06,.137,stone)
    for(const v of [2.117,3.024])box(B,f,0,v,.039,.405,.085,.146,light)
    for(let i=1;i<5;i++)box(B,f,0,2.18+i*.168,.034,.26,.018,.02,bronze)
    box(B,f,0,2.186,.034,.018,.83,.02,bronze)
    for(let i=0;i<8;i++){
      const point=(j,r,d)=>f.p(Math.cos(j*Math.PI/4)*r,3.727+Math.sin(j*Math.PI/4)*r,d)
      B.tri('solid',0x88a08a,f.p(0,3.727,.08),point(i,.188,.05),point(i+1,.188,.05))
      B.quad('solid',stone,point(i,.188,.05),point(i+1,.188,.05),point(i+1,.231,0),point(i,.231,0))
    }
    chair(B,west,q)
  }
  box(B,west,0,3.7,2.799,1.641,westTowerCut-3.7,.493,stone)
  box(B,west,0,3.702,2.81,1.634,.066,.137,0x7b211b)
  box(B,west,0,westTowerCut-.114,2.94,2.355,.125,.394,light)
  for(let j=0;j<24;j++){
    const p=(i,s,d)=>west.p(Math.cos(i*Math.PI/24)*(.797+s),3.866+Math.sin(i*Math.PI/24)*(.311+s),d)
    for(const [a,b,d,e,c] of [[0,.05,3.047,3.085,0xbaa784],[.05,.142,3.085,3.087,light],[.142,.186,3.087,3.045,stone]]){
      B.quad('solid',c,p(j,a,d),p(j+1,a,d),p(j+1,b,e),p(j,b,e))
    }
  }
  for(const [y,h,factor,gap] of [[1.4,.12,1.04,1.04],[2.044,.141,1.057,1.05],[3.1,.176,1.053,1.05],[4.23,.13,1.045,1.05],[8.86,.17,1.11,0]]){
    towerBelt(B,west,y,h,factor,y>8?0x604c3c:stone,gap)
  }
}

// Two rigid leaves split the painted hourglass, rosettes and crimson boss
// on the centreline. Entry is explicit, so both entrances stay solid.
function makeLeaf(T,side,material){
  const positions=[],colors=[]
  const scarlet=0xae1524,violet=0x4a3589,gold=0xffd91e,iron=0x372628
  const p=(z,v,d)=>[-d,v,side*(z-half)]
  const tri=(color,a,b,c)=>{
    const tint=new T.Color(color)
    positions.push(...a,...b,...c)
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }
  const quad=(color,a,b,c,d)=>{tri(color,a,b,c);tri(color,c,d,a)}
  const w=half-.005,h=height-.012,mid=h*.5
  for(const sign of [-1,1]){
    const at=(z,v,d=.04)=>p(z,v,sign*d)
    const panel=(l,y,r,t,color,d)=>quad(color,at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d))
    panel(.002,0,w,h,scarlet,.039)
    panel(.002,.042,w-.048,h-.043,violet,.04)
    for(const y of [.043,h-.045])tri(gold,at(.002,y,.042),at(.748,y,.042),at(.002,mid,.042))
    for(let i=1;i<7;i++){
      const z=i*.109
      panel(z,.048,z+.006,h-.049,0x805733,.043)
    }
    for(const [z,y] of [[.035,.288],[.307,.288],[.623,.288],[.31,1.99],[.622,1.99],[.033,1.99],[.238,mid]]){
      for(const q of [-1,1])quad(iron,at(z-.039,y+q*.023,.047),at(z-.023,y+q*.039,.047),
        at(z+.039,y-q*.023,.047),at(z+.023,y-q*.039,.047))
    }
    for(let j=0;j<10;j++){
      const point=(k,r,d)=>at(.002+r*Math.sin(k*Math.PI/10),mid+r*Math.cos(k*Math.PI/10),d)
      tri(scarlet,at(.002,mid,.097),point(j,.147,.087),point(j+1,.147,.087))
      quad(0x891724,point(j,.147,.087),point(j+1,.147,.087),point(j+1,.158,.041),point(j,.158,.041))
    }
  }
  for(const u of [.002,w])quad(0x7c2423,p(u,0,-.039),p(u,h,-.039),p(u,h,.039),p(u,0,.039))
  for(const v of [0,h])quad(0x872323,p(.002,v,-.039),p(w,v,-.039),p(w,v,.039),p(.002,v,.039))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const leaf=new T.Mesh(geo,material)
  leaf.position.set(-hingeD,rim+.006,side*half)
  leaf.userData.playerSolid=true
  leaf.receiveShadow=true
  return leaf
}
export function addLampoonDoor(T,scene){
  const doors=new T.Group()
  doors.name='Lampoon · Freedom Square doors'
  doors.position.set(centerX,0,centerZ)
  doors.rotation.y=-Math.atan2(sin,cos)
  doors.scale.set(Math.hypot(cos,sin),1,Math.hypot(cos,sin))
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x110904})
  const left=makeLeaf(T,-1,material),right=makeLeaf(T,1,material)
  doors.add(left,right)
  sideDoor(T,doors)
  scene.add(doors)
  return doors
}

// Bow Street. The CBS tour (KPIX, Apr 8 2018, 42:17 and 46:08) shows
// the number, the letter slot and a single painted leaf. The 2025
// stream at 8:25:36–42 distinguishes the adjoining hatch and notice
// window. Preserve the approach and solid timber backing for interaction.
const sideU=3.167,sideHalf=.71
const pitch=Math.atan(.066),cosA=Math.cos(pitch),sinA=Math.sin(pitch)
const redTrim=0xa72236

function paintedDoor(B,face,box){
  // Local x increases to the visitor's right. Both painted fields share
  // the same profile but the small hatch has no number or letter plate.
  function field(u,h,w,t,d,n){
    const p=(x,y,z=0)=>face.p(u-x,h+y,d+z)
    const rect=(x,y,w,t,z,c)=>B.quad('solid',c,p(x-w/2,y-t/2,z),p(x+w/2,y-t/2,z),
      p(x+w/2,y+t/2,z),p(x-w/2,y+t/2,z))
    function boss(x,y,r,z,c,edge,count=12){
      const vertex=(i,s,v)=>p(x+s*Math.cos(i*2*Math.PI/count),y+s*Math.sin(i*2*Math.PI/count),v)
      for(let i=0;i<count;i++){
        const a=vertex(i,r*.93,z),b=vertex(i+1,r*.93,z)
        B.tri('solid',c,p(x,y,z+r*.06),a,b)
        B.quad('solid',edge,a,b,vertex(i+1,r,z-.014),vertex(i,r,z-.014))
      }
    }
    for(const s of [-1,1]){
      B.tri('solid',0xffd91e,p(-w,t*s),p(w,t*s),p(0,0))
      B.tri('solid',0x483575,p(w*s,-t),p(w*s,t),p(0,0))
    }
    // Fine V joints follow the vertical boards through both colors.
    for(let i=1;i<n;i++){
      const u=w*(2*i/n-1),y=Math.abs(u)*t/w
      for(const s of [-1,1]){
        rect(u,s*(y+t)/2,.005,t-y,.002,0xc88f22)
        rect(u+.004,s*(y+t)/2,.003,t-y,.002,0xffed78)
      }
      rect(u,0,.006,2*y,.002,0x291f4d)
      rect(u+.005,0,.004,2*y,.002,0x655192)
    }
    boss(0,0,.255*w,.023,0xbd2131,0x7a1424,20)
    return {p,rect,boss}
  }
  field(1.793,1.007,.282,.679,.158,9)
  const {p,rect,boss}=field(sideU,1.257,.679,1.127,.07,19)
  const iron=0x312629,brass=0xd5a559
  function stud(x,y){
    for(const s of [-1,1])B.quad('solid',iron,p(x-.039,y+s*.017,.006),p(x-.017,y+s*.039,.006),
      p(x+.039,y-s*.017,.006),p(x+.017,y-s*.039,.006))
    boss(x,y,.019,.017,0x64504a,iron,6)
  }
  for(const s of [-1,1]){
    for(const x of [-.56,-.28,0,.28,.56])stud(x,s*.918)
    stud(0,s*.258)
    stud(s*.26,0)
  }
  // Projecting letter plate across the red roundel and its brass lip.
  box(B,face,sideU,1.199,.115,.444,.116,.045,0x795634)
  rect(0,.005,.438,.09,.07,brass)
  rect(0,.014,.390,.039,.073,0x493321)
  rect(0,.023,.37,.013,.075,0x241e18)
  rect(0,.046,.435,.009,.074,0xf8dc88)
  for(const x of [-.206,.206])boss(x,0,.007,.078,0x70532d,0x50371c,6)
  boss(-.589,.18,.044,.032,brass,0x76421d)
  boss(-.589,.18,.029,.037,0xe6b46b,0x855225)
  boss(0,.445,.018,.016,iron,brass)
  // Raised brass 44 with a darker bevel and small feet on the numerals.
  for(const x of [-.075,.075]){
    for(const [offset,z,c] of [[-.008,.009,0x563725],[0,.015,brass]]){
      const at=(u,v)=>p(x+u,.60+v+offset,z)
      B.quad('solid',c,at(-.058,-.022),at(-.036,-.022),at(.035,.086),at(.017,.086))
      rect(x+.026,.6+offset,.02,.172,z,c)
      rect(x,.572+offset,.114,.018,z,c)
      rect(x+.026,.517+offset,.054,.012,z,c)
    }
  }
}

// The recruitment notices seen on the window also temporarily cover
// the entrance in the stream. Leave the painted door visible year round.
function notices(B,face,box){
  const u=4.733
  box(B,face,u,.649,.047,.953,1.646,.134,stone)
  box(B,face,u,.759,.118,.735,1.426,.031,bronze)
  box(B,face,u,.630,.094,.982,.065,.195,light)
  for(let i=0;i<12;i++){
    const x=u+(i%2?-.168:.168),y=.937+Math.floor(i/2)*.215
    const fold=i%3===1?.023:.006
    const p=(a,b,d=0)=>face.p(x-a,y+b+.018*Math.sin(i*7)*a,.142+d+fold*Math.max(0,(-b-.068)/.036))
    const quad=(c,l,r,b,t,d)=>B.quad('solid',c,p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d))
    const gold=(i+Math.floor(i/2))%2
    quad(gold?0xffeea4:0xe4c5e8,-.165,.165,-.068,.104,0)
    quad(gold?0xeed489:0xcca6ce,-.165,.165,-.104,-.068,0)
    for(let j=0;j<3;j++){
      const w=.069+.031*Math.sin(i+j*2)
      quad(0x76616a,-w,w,.033-j*.025,.039-j*.025,.002)
    }
    quad(0x665a64,-.14,-.118,-.062,-.04,.002)
  }
}
export function lampoonSideEntry(B,face,box){
  for(const sign of [-1,1]){
    box(B,face,sideU+sign*(sideHalf+.095),.065,-.064,.19,2.475,.45,stone)
    box(B,face,sideU+sign*(sideHalf+.015),.105,.061,.095,2.34,.125,redTrim)
    box(B,face,sideU+sign*(sideHalf+.032),.105,.125,.018,2.34,.021,0xc03140)
    box(B,face,sideU+sign*(sideHalf+.10),.113,.086,.205,.175,.22,light)
  }
  box(B,face,sideU,2.412,-.065,1.573,.23,.456,stone)
  box(B,face,sideU,2.381,.061,1.55,.081,.125,redTrim)
  box(B,face,sideU,2.625,-.012,1.95,.081,.482,light)
  // Narrow secondary hatch beside the entrance.
  box(B,face,1.793,.268,.066,.684,1.485,.16,redTrim)
  box(B,face,1.793,.205,.089,.73,.071,.182,light)
  paintedDoor(B,face,box)
  notices(B,face,box)
  // The filmed approach is directly off the brick walk. Only a shallow
  // stone sill separates the painted leaf from the sidewalk.
  box(B,face,sideU,0,.17,1.83,.098,.505,stone)
  box(B,face,sideU,.098,.18,1.82,.017,.496,light)
  box(B,face,sideU,.115,.102,1.42,.012,.105,bronze)
}

function sideDoor(T,doors){
  const jamb=new T.Group()
  jamb.name='Lampoon · Bow Street'
  jamb.position.set(sideU*cosA,.115,-2.29-sideU*sinA)
  jamb.rotation.y=pitch
  doors.add(jamb)
  const parts=[],rail=0x702c22
  const part=(u,y,d,w,h,t,color)=>parts.push([u,y,d-.017,w,h,t,color])
  part(0,1.147,0,1.412,2.281,.088,0x4e211d)
  // Only the interior face has raised timber panels.
  for(const x of [-.312,.312]){
    for(const [y,h] of [[.304,.375],[.807,.445],[1.648,1.018]]){
      part(x,y,.05,.524,h,.028,0x371a18)
      part(x,y,.063,.458,h-.067,.023,rail)
    }
  }
  part(.596,1.061,.083,.107,.335,.034,0xc3965a)
  part(.538,1.031,.116,.19,.035,.052,0xdcc389)
  part(0,1.768,.082,.43,.157,.025,0x927041)
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts.length)
  const matrix=new T.Matrix4()
  parts.forEach(([x,y,z,w,h,d,c],i)=>{
    mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
    mesh.setColorAt(i,new T.Color(c))
  })
  mesh.userData.playerSolid=true
  mesh.receiveShadow=true;jamb.add(mesh)
}
