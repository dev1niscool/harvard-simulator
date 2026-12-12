// The Dungeon gate is interpreted from recollection. Keep the masonry and
// upper fanlight fixed while the lower grille pivots as one rigid assembly.
const pi=Math.PI
const floor=-1.95,ceiling=1.21,spring=floor+2.2,cx=3.1,cz=-.25,r=.725
const iron=0x302a2a,edge=0x514744,black=0x16171b,brass=0xc48a45,bronze=0x926441
const stone=[0x897a6c,0xb0a089,0x968374,0xbba486,0x9c8471,0x89786b,0xb29a80]

// One small iron cage lamp on each face. The returning side casts a deeper
// red through the gaps in the bars, toward the foot of the stair.
function gateLamp(B,s){
  const x=3.987,y=-.205,z=cz+s*.355
  B.box(x,y-.072,cz+s*.17,.14,.382,.061,iron,'metal')
  B.beam([x,y-.228,cz+s*.17],[x,y-.173,z],.038,.041,iron,'metal')
  B.rod([x,y-.173,z],[x,y+.116,z],.069,s<0?0xffb04b:0xff3b18,'emit',.084,6)
  for(let i=0;i<6;i++){
    const dx=Math.cos(pi*i/3),dz=Math.sin(pi*i/3)
    B.rod([x+dx*.07,y-.17,z+dz*.07],[x+dx*.089,y+.115,z+dz*.089],.009,iron,'metal',.009,4)
  }
  B.rod([x,y-.212,z],[x,y-.173,z],.029,black,'metal',.087,6)
  B.rod([x,y+.117,z],[x,y+.202,z],.108,iron,'metal',.026,6)
  B.rod([x,y+.105,z],[x,y+.124,z],.097,bronze,'metal',.097,6)
  B.ball(x,y+.209,z,.022,.029,.022,brass,'metal')
  B.glow(x,y-.024,z+s*.085,.698,s<0?0xff9129:0xff2e10)
  B.light(x-.23,y+.018,z+s*.31,3.19,s<0?2.16:3.42,s<0?0xffa453:0xff290f)
}

export function addGateFrame(B){
  // Continuous backing behind the joints closes the view between blocks.
  for(const s of [-1,1]){
    const width=s<0?.335:.315,x=cx+s*(r+width/2)
    const wall=[x,(floor+ceiling)/2,cz,width,ceiling-floor,.212]
    B.box(...wall,0x584840,'brick')
    B.solid(...wall)
    const courses=[0,.198,.426,.709,1.024,1.311,1.555,1.871,2.066,2.2,2.459,2.71,2.934,3.16]
    for(let i=0;i<courses.length-1;i++){
      const a=courses[i],b=courses[i+1]
      const h=b-a-.011,y=floor+(a+b)/2,cap=i===0||i===9
      const w=cap?width-.002:i>9?width-.012:width-(i%2?.051:.008)
      const d=cap?.372:.285+.021*Math.cos(4*i+s)
      B.box(cx+s*(r+w/2),y,cz,w,h,d,stone[(4*i+3+s)%7],'stone')
      if(cap){
        for(const dy of [-1,1])B.box(x,y+dy*(h/2-.017),cz,width-.008,.029,d+.034,0x968475,'stone')
      }
    }
  }
  B.solid(cx,(spring+ceiling)/2,cz,r*2,ceiling-spring,.212)

  // Shallow chamfers carry the dressed stone over both sides of the opening.
  // The wedges extend through the reveal and meet at a proud keystone.
  const n=13
  const p=(i,radius,z)=>[cx+Math.cos(i*pi/n)*radius,spring+Math.sin(i*pi/n)*radius,cz+z]
  for(let i=0;i<n;i++){
    const key=i===6,rad=key?.943:.906+.008*Math.sin(i*5)
    const a=i+.016,b=i+.984,d=key?.205:.163+.009*Math.sin(7*i)
    const color=key?0xd3bd9c:stone[(5*i+1)%7]
    const start=p(i,r,0),end=p(i+1,r,0)
    B.quad(p(i,r,-.106),p(i+1,r,-.106),p(i+1,r,.106),p(i,r,.106),0x665849,'stone')
    B.quad(p(a,r,-d),p(a,r,d),p(b,r,d),p(b,r,-d),color,'stone')
    for(const s of [-1,1]){
      const z=s*.106,g=s*d,f=g+s*.016
      B.quad(p(i,r,z),p(i+1,r,z),[end[0],ceiling,cz+z],[start[0],ceiling,cz+z],0x816755,'brick')
      B.quad(p(a,r,g),p(b,r,g),p(b,r+.014,f),p(a,r+.014,f),color,'stone')
      B.quad(p(a,r+.014,f),p(b,r+.014,f),p(b,rad-.013,f),p(a,rad-.013,f),color,'stone')
      B.quad(p(a,rad-.013,f),p(b,rad-.013,f),p(b,rad,g),p(a,rad,g),color,'stone')
      B.quad(p(a,rad,g),p(b,rad,g),p(b,rad,z),p(a,rad,z),color,'stone')
      for(const j of [a,b]){
        B.quad(p(j,r,z),p(j,r,g),p(j,rad,g),p(j,rad,z),0x675644,'stone')
        B.quad(p(j,r,g),p(j,r+.014,f),p(j,rad-.013,f),p(j,rad,g),color,'stone')
      }
    }
  }

  // The fan occupies the arch above the flat top of the swinging grille.
  // Radiating spokes meet two concentric hoops at a gilt hourglass boss.
  B.box(cx,spring+.028,cz,2*r,.055,.089,black,'metal')
  for(const rad of [.269,.659]){
    for(let j=0;j<26;j++)B.rod(p(j/2,rad,0),p((j+1)/2,rad,0),.018,edge,'metal',.018,6)
  }
  for(let j=1;j<12;j++){
    const t=j*n/12
    B.rod(p(t,.092,0),p(t,.73,0),.015,iron,'metal',.015,6)
    B.rod(p(t,.631,0),p(t,.685,0),.027,bronze,'metal',.027,6)
  }
  for(const s of [-1,1]){
    const y=spring+.113,z=cz+s*.059
    B.rod([cx,y,cz],[cx,y,z],.11,bronze,'metal',.103,12)
    B.rod([cx,y,z],[cx,y,z+s*.008],.087,black,'metal',.087,12)
    for(const side of [-1,1]){
      const k=z+s*.01
      B.tri([cx-.052,y+side*.056,k],[cx+.052,y+side*.056,k],[cx,y,k],brass,'metal')
    }
    gateLamp(B,s)
  }
}

// Geometry relative to the hinge at (2.375, -1.95, -.25). Negative yaw
// opens the free end toward positive z. The movement code owns its collider.
export function addGateLeaf(B){
  // Tightly fitted, bevelled oak boarding below the iron openwork.
  const timbers=[0x764333,0x613322,0x824b32,0x694031,0x815034,0x663721,0x74452d]
  B.box(.725,.56,0,1.353,1.016,.05,0x271b1b,'wood')
  for(let i=0;i<9;i++){
    const x=.125+.15*i,d=.081+.003*Math.sin(i*7)
    B.box(x,.552,0,.145,1.042,d,timbers[i%7],'wood')
    for(const s of [-1,1]){
      // Short vertical checks taper into the board grain.
      for(let j=0;j<3;j++){
        const u=x+.055*Math.sin(3*i+j*4),y=.228+.218*j+.098*Math.cos(i*4-j),z=s*(d/2+.001)
        B.tri([u-.002,y,z],[u+.003,y+.025,z],[u+.004,y+.207,z],0x462418,'wood')
      }
    }
  }
  for(const x of [.042,1.408])B.box(x,1.106,0,.062,2.131,.109,iron,'metal')
  for(const y of [.089,1.09,2.128]){
    B.box(.725,y,0,1.406,.087,.12,black,'metal')
    B.box(.725,y+.034,0,1.404,.018,.129,edge,'metal')
  }

  // Ten gaps give a clear view into the red-lit room even when shut.
  for(let i=1;i<=9;i++){
    const x=.042+1.366*i/10
    B.box(x,1.603,0,.038,1.009,.038,edge,'metal',pi/4)
    for(const y of [1.194,2.015]){
      B.rod([x,y-.038,0],[x,y+.038,0],.039,iron,'metal',.039,8)
      for(const f of [-1,1])B.rod([x,y+.028*f-.005,0],[x,y+.028*f+.005,0],.042,bronze,'metal')
    }
    if(i%2){
      const y=1.528
      B.rod([x,y-.102,0],[x,y,0],.022,edge,'metal',.057,4)
      B.rod([x,y,0],[x,y+.102,0],.057,iron,'metal',.022,4)
    }
  }
  // Pinned, double-sided straps with tapered ends and large domed rivets.
  for(const y of [.272,.83,2.079]){
    B.rod([.013,y-.113,0],[.013,y+.113,0],.053,black,'metal')
    for(const k of [-1,1])B.rod([.013,y+k*.087-.013,0],[.013,y+k*.087+.013,0],.056,bronze,'metal')
    for(const s of [-1,1]){
      const z=s*.079
      B.box(.333,y,s*.062,.639,.077,.033,iron,'metal')
      B.tri([.469,y+.091,z],[.469,y-.091,z],[.784,y,z],iron,'metal')
      for(const x of [.112,.317,.523,.685]){
        B.rod([x,y,z],[x,y,z+s*.018],.026,bronze,'metal',.013,6)
      }
    }
  }
  // A heavy ring hangs clear of the oak on each side of the latch.
  for(const s of [-1,1]){
    const x=1.22
    B.box(x,.948,s*.055,.208,.287,.028,black,'metal')
    for(const t of [-1,1]){
      B.box(x,.948+t*.127,s*.071,.229,.032,.014,edge,'metal')
      for(const u of [-1,1])B.rod([x+u*.081,.948+t*.127,s*.076],
        [x+u*.081,.948+t*.127,s*.09],.013,bronze,'metal',.008,6)
    }
    B.rod([x,1.042,s*.069],[x,1.042,s*.132],.053,bronze,'metal',.031,8)
    const loop=j=>[x+.103*Math.cos(pi*j/10),.939+.103*Math.sin(pi*j/10),s*(.133-.015*Math.sin(pi*j/10))]
    for(let j=0;j<20;j++)B.rod(loop(j),loop(j+1),.015,brass,'metal',.015,7)
  }
  // Lights stay local to the swinging assembly in castleWorkshop's shader.
  B.light(1.281,1.638,-.782,3.1,1.81,0xffb266)
  B.light(.901,1.394,.768,3.21,2.94,0xff3b1c)
}
