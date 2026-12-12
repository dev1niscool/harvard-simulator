// Mill and Plympton streets. Beren is the 2017 addition on the east end of
// Cambridge object 390 (437-10). The survey combines it with Gore Hall.
// References for the corner and section: the architects' views published at
// https://news.harvard.edu/gazette/story/2016/05/winthrop-house-renewal-to-begin/
// https://winthrop.harvard.edu/ and the City assessor's 161-58 rear view.
// All fittings below are interpretive, in metres. No elevation photo planes.
import {createElevationBatch,elevationFrame} from './house-upgrades.js'
import {windowOptics,reflectionFunction} from './window-glazing.js'

const brick='eliot-brick',arms='../references/river-streets/winthrop-arms'
const tint=0xe7cbc2,cream=0xf5efdf,sill=0xd6cec0,stone=0xbcb6ad,shadow=0x736b60
const detail='solid-grille',glass='solid-clear',metal=0x323135
function span(x,z,x2,z2){
  const width=Math.hypot(x2-x,z2-z)
  return {...elevationFrame(x,z,z-z2,x2-x),width}
}
// Endpoints retain the slight skew of the surveyed east oriel and the two
// independent street bearings. Positive depth always points into the street.
const mill=span(-72.891,86.734,-80.327,84.280)
const oriel=span(-75.792,97.797,-71.552,87.792)
const terrace=span(-81.856,84.207,-98.046,78.560)
const rear=span(-102.743,92.210,-77.575,100.342)
const corner=span(-71.552,87.792,-73.073,87.290)
const link=span(-80.454,84.669,-81.856,84.207)
const attic=[
  span(-86.094,83.466,-87.620,82.940),
  span(-89.765,82.180,-91.413,81.609),
  span(-93.582,80.930,-95.137,80.392)
]
const at=(f,x,z)=>[(x-f.x)*f.nz-(z-f.z)*f.nx,(x-f.x)*f.nx+(z-f.z)*f.nz]
function onRun(f,[x,,z],slack=.02){
  const [u,d]=at(f,x,z)
  return Math.abs(d)<slack&&u>=-slack&&u<=f.width+slack
}
// Remove the closed faces only, leaving Cambridge's roof, returns and
// service volumes intact. The new lights are set inside actual reveals.
const fronts=[mill,oriel,terrace,rear,corner,link,...attic]
export function berenWall(a,b,c){
  if(a[0]<-103||a[2]<78||Math.max(a[1],b[1],c[1])<.25)return false
  const low=Math.min(a[1],b[1],c[1])
  const candidates=low<.25?fronts:low>20?[mill]:attic
  return candidates.some(f=>onRun(f,a)&&onRun(f,b)&&onRun(f,c))
}
export function berenEdge(edge){
  return fronts.some(f=>onRun(f,[edge.x,0,edge.z],.35))
}

function bond(B,f,l,r,y,h){
  if(h<=0||r<=l)return
  const p=(u,v)=>f.at(u,v,0),uv=(u,v)=>[u/1.85,v/1.39]
  const q=[[l,y],[r,y],[r,y+h],[l,y+h]]
  for(const seq of [[0,1,2],[2,3,0]]){
    B.tri(brick,tint,seq.map(i=>p(...q[i])),seq.map(i=>uv(...q[i])))
  }
}
function reveal(B,f,u,y,w,h,d){
  for(const side of [-1,1]){
    const x=u+w*side/2
    B.quad('solid',0x804f44,f.at(x,y),f.at(x,y,d),f.at(x,y+h,d),f.at(x,y+h))
  }
  for(const v of [y,y+h]){
    const l=u-w/2,r=u+w/2
    B.quad('solid',shadow,f.at(l,v,d),f.at(r,v,d),f.at(r,v),f.at(l,v))
  }
}
function light(B,f,u,y,w,h,{d=-.175,clear=false,upper=.48,rows=3,cols=4,color=0x425564}={}){
  const bar=(x,v,w,h,k=0,t=.054)=>B.block(f,u+x,v,d+.031+k,w,h,t,cream)
  B.panel(f,clear?glass:'solid-beren-room',u,y,d,w,h,clear?0xffffff:color)
  for(const side of [-1,1])bar((w-.094)*side/2,y,.094,h)
  for(const v of [y,y+h-.099])bar(0,v,w,.099)
  const cross=y+h*(1-upper)
  bar(0,cross-.047,w,.094,.012,.064)
  B.fine(()=>{
    for(let i=1;i<cols;i++)bar((w-.14)*(i/cols-.5),cross,.022,y+h-cross-.06,-.012,.023)
    for(let j=1;j<rows;j++)bar(0,cross+(y+h-cross-.044)*j/rows,w-.14,.021,-.008,.023)
    if(!clear&&upper>=.45){
      for(let i=1;i<cols;i++)bar((w-.14)*(i/cols-.5),y+.08,.019,cross-y-.10,-.014,.021)
      for(let j=1;j<rows;j++)bar(0,y+(cross-y)*j/rows,w-.14,.019,-.01,.02)
    }
  })
}
function course(B,f,lo,hi,y,h,centers,w,params={}){
  let x=0
  const colors=[0x2d3946,0x4a5052,0x474948,0x596263,0x343f49]
  bond(B,f,0,f.width,lo,y-lo)
  bond(B,f,0,f.width,y+h,hi-y-h)
  centers.forEach((u,i)=>{
    const l=u-w/2,r=u+w/2,d=params.d??-.175
    bond(B,f,x,l,y,h);x=r
    reveal(B,f,u,y,w,h,d)
    light(B,f,u,y,w,h,{color:colors[(Math.round(lo)+3*i)%colors.length],...params})
    B.block(f,u,y-.108,-.041,w+.17,.108,.315,sill)
    B.block(f,u,y+h,.01,w+.075,.062,.093,sill)
    B.fine(()=>{
      // Splayed brick lintels with radial joints.
      for(let j=0;j<=11;j++){
        const a=(j/11-.5)*w,b=(j/11-.5)*(w+.27)
        B.quad('solid',0xb58a7c,f.at(u+a,y+h+.061,.005),f.at(u+a+.012,y+h+.061,.005),
          f.at(u+b+.012,y+h+.27,.005),f.at(u+b,y+h+.27,.005))
      }
    })
  })
  bond(B,f,x,f.width,y,h)
}
function band(B,f,y,w,h,c=sill,over=0){
  B.block(f,f.width*.5,y,w*.3,f.width+over*2,h,w,c)
}
function floors(B,f,cols){
  for(let i=0;i<3;i++){
    const base=4.02+i*3.35
    course(B,f,base,base+3.35,base+.60,2.14,cols,1.24)
  }
  band(B,f,13.94,.18,.13,sill,.055)
}
function arcade(B,f,start,end,n,{y=.165,h=3.86,open=true,cap=true}={}){
  const w=end-start,bay=w/n,base=y+.64,top=y+h-.39,c=(start+end)/2
  const rail=(v,a,b,d,color)=>B.block(f,c,y+v,d*.16,w+a,b,d,color)
  rail(.01,.035,.68,.43,sill)
  rail(.05,.11,.16,.54,stone)
  rail(.63,.13,.075,.5,cream)
  for(let i=0;i<n;i++){
    const u=start+bay*(i+.5),span=bay-.238
    B.block(f,u,y+.254,.238,span-.068,.293,.028,0xb7ae9c)
    B.block(f,u,y+.272,.259,span-.109,.257,.02,0xded5c3)
    light(B,f,u,base,span,top-base,{clear:open,upper:.29,rows:3,d:-.132})
    for(const sign of [-1,1]){
      const x=u+sign*span*.5
      B.block(f,x,base,-.014,.092,top-base,.28,sill)
      B.block(f,x,base,.133,.053,top-base,.034,cream)
    }
  }
  for(let i=0;i<=n;i++){
    const u=start+bay*i
    B.block(f,u,y+.18,.04,.227,h-.54,.42,cream)
    B.block(f,u,y+h-.62,.062,.283,.15,.46,sill)
    B.block(f,u,y+h-.49,.069,.343,.13,.5,cream)
  }
  rail(h-.39,.18,.23,.47,sill)
  rail(h-.18,.28,.115,.62,cream)
  if(cap)rail(h-.065,.41,.073,.71,0x887f71)
}
function roundel(B,f,u,v,r){
  const point=(j,s,d)=>f.at(u+Math.cos(j*Math.PI/12)*s,v+Math.sin(j*Math.PI/12)*s,d)
  for(let j=0;j<24;j++){
    B.tri('solid',sill,[f.at(u,v,.024),point(j,r,.024),point(j+1,r,.024)])
    for(const [a,b,d,e,c] of [[.83,.93,.024,.075,cream],[.93,1,.075,.015,stone]]){
      B.quad('solid',c,point(j,r*a,d),point(j,r*b,e),point(j+1,r*b,e),point(j+1,r*a,d))
    }
  }
}
function gable(B,f){
  const c=f.width*.5
  course(B,f,14.07,20.237,14.38,3.73,[c],2.04,{upper:.30,clear:true})
  for(const sign of [-1,1]){
    B.block(f,c+sign*1.12,14.25,-.018,.207,3.99,.27,cream)
    roundel(B,f,c+sign*2.3,16.17,.40)
    const x=c+sign*(c+.27)
    for(const [drop,depth,h,color] of [[-.22,.15,.27,sill],[.008,.24,.139,cream],[.14,.27,.068,stone]]){
      const p=(s,v)=>f.at(s?x:c,(s?20.14:21.884)+drop+v,depth)
      B.quad('solid',color,p(0,0),p(1,0),p(1,h),p(0,h))
      B.quad('solid',color,p(0,0),p(1,0),f.at(x,20.14+drop,-.10),f.at(c,21.884+drop,-.1))
    }
  }
  B.tri(brick,tint,[f.at(0,20.237),f.at(f.width,20.237),f.at(3.84,21.883)],[[0,0],[f.width/1.85,0],[3.84/1.85,1.646/1.39]])
  for(const [y,w,h,d] of [[14.21,2.6,.18,.3],[18.11,2.52,.18,.24],[18.27,2.76,.115,.36],[19.05,1.45,1.67,.145]]){
    B.block(f,c,y,.033,w,h,d,cream)
  }
  B.panel(f,arms,c,19.14,.112,1.27,1.454)
}

// The Grille photograph shows a folding cream service screen, a stone
// counter, four woven stools, maple tables and a red bench along the wall.
// https://winthrop.harvard.edu/winthrop-grille
function grille(B){
  const y=.222,wood=0x6a4137,base=0x352d2a,oat=0xe8ddc8
  const put=(u,v,z,w,h,d,c)=>B.block(mill,u,y+v,-z,w,h,d,c,detail)
  // The ceiling is seen from below, so give it a down-facing plane.
  const plane=(v,c)=>{
    const pts=[[0,.14],[7.7,.14],[7.7,11.26],[-.49,11.26],[-1.432,.83],[0,.83]]
    for(let i=1;i<pts.length-1;i++){
      B.tri(detail,c,[pts[2],pts[(i+2)%6],pts[(i+3)%6]].map(([u,z])=>mill.at(u,y+v,-z)))
    }
  }
  plane(0,0xd0bca1);plane(3.45,0xf3e6cc)
  put(7.53,0,5.96,.20,3.48,11.65,oat);put(3.31,0,11.2,8.32,3.48,.23,oat)
  put(7.36,0,5.77,.14,.155,11.38,shadow);put(3.31,0,11,8.27,.155,.175,shadow)
  for(const v of [.03,.79,2.74,3.26])put(7.075,v,5.66,.58,.095,5.6,0xb8a991)
  put(7.18,0,5.66,.68,3.43,5.59,0xa59b8b)
  for(let i=0;i<10;i++){
    const z=3.17+i*.555
    for(const [v,h] of [[.12,.71],[.96,1.70],[2.72,.61]]){
      put(6.808,v,z,.089,h,.538,oat)
      put(6.748,v+.067,z,.04,h-.135,.419,0xddcfba)
    }
    if(i===4||i===6){
      put(6.712,1.80,z,.012,.325,.22,i===4?0xa3283b:0xf1efed)
      for(let j=0;j<5;j++)put(6.702,1.84+j*.034,z,.01,.012,.176,i===4?oat:base)
    }
  }
  put(6.678,.87,5.66,.902,.107,5.94,0x928979)
  put(7.307,.03,9.85,.16,2.42,1.19,0x342e28);put(7.183,1,9.39,.138,.05,.21,0xc7ac73)
  for(const x of [1.04,5.53]){
    put(x,.19,10.417,2.41,.255,.77,0x7e2630);put(x,.41,10.473,2.42,.151,.83,0xab4040)
    put(x,.33,10.884,2.41,.788,.195,0x943739)
  }
  for(const [x,z] of [[1.26,2],[4.68,2],[1.8,4.8],[3.73,7.2],[1.06,9.52],[5.54,9.52]]){
    put(x,.718,z,1.14,.075,.907,0xd5a362);put(x,.038,z,.128,.684,.126,metal)
    put(x,.004,z,.643,.038,.43,metal)
    if(z<9){
      chair(x-.754,z,-1,0);chair(x+.754,z,1,0);chair(x,z+.63,0,1)
    }else chair(x,z-.7,0,-1)
  }
  for(const z of [3.72,4.78,5.8,7.2])chair(5.96,z,-1,0,.69)
  function chair(x,z,dx,dz,h=.455){
    const piece=(u,v,d,w,t,b,c)=>put(x+dx*d-dz*u,v,z+dz*d+dx*u,dx?b:w,t,dx?w:b,c)
    piece(0,h-.075,0,.467,.086,.471,wood)
    for(const side of [-.185,.185]){
      piece(side,0,-.18,.044,h-.042,.044,base)
      piece(side,0,.19,.044,h+.366,.044,base)
    }
    B.fine(()=>{
      if(h>.6)piece(0,.235,-.18,.408,.028,.026,base)
      for(let j=-2;j<=2;j++)piece(j*.087,h+.107,.203,.056,.276,.023,wood)
      for(let i=0;i<3;i++)piece(0,h+.123+i*.092,.202,.446,.067,.034,0x865044)
    })
  }
  // Recessed downlights, narrow HVAC register, cove over the bar.
  put(6.61,3.284,5.6,.98,.157,5.97,oat)
  for(const u of [1.72,4.56,6.31])for(let i=0;i<4;i++){
    B.block(mill,u,y+(u>6?3.26:3.428),-2.02-i*2.39,.164,.022,.167,0xffedc1,'solid-bulb')
  }
  for(const z of [2.16,8.31])for(const d of [-.05,.05])put(3.1,3.425,z+d,1.36,.015,.044,shadow)
}

// A second furnished volume behind the high six-light oriel. From
// https://winthrop.harvard.edu/beren-rooftop-room
function rooftop(B){
  const put=(x,y,z,w,h,d,c)=>B.block(mill,x,y,-z,w,h,d,c,detail)
  put(3.15,14.04,5.75,9,.22,11.43,0xaf7c58)
  put(7.66,14.06,5.7,.18,5.62,11.44,cream);put(3.33,14.06,11.26,8.41,5.45,.25,sill)
  for(const v of [18.24,18.54])put(7.42,v,5.67,.4,.18,11.05,stone)
  for(const x of [1.55,5.07])for(const z of [3.2,7.74]){
    put(x,14.26,z,1.627,.42,.83,0x625b56);put(x,14.67,z+.33,1.62,.357,.21,0x746a64)
  }
  for(const z of [3.32,7.76]){
    put(3.56,18.15,z,.032,1.243,.032,metal)
    const p=(a,r,y)=>mill.at(3.56+r*Math.cos(a),y,-z+r*Math.sin(a))
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9,b=(i+1)*Math.PI/9
      B.quad(detail,metal,p(a,.74,18.04),p(b,.74,18.04),p(b,.74,18.15),p(a,.74,18.15))
      B.quad(detail,metal,p(a,.74,18.04),p(b,.74,18.04),p(b,.66,18.04),p(a,.66,18.04))
      B.block(mill,3.56+.736*Math.cos(a),17.965,-z+.736*Math.sin(a),.062,.093,.068,0xffe4ac,'solid-bulb')
      if(i%6===0)B.quad(detail,metal,p(a,.74,18.14),p(a,.712,18.14),p(a,0,18.91),p(a,0,18.943))
    }
  }
}

// The two return walls leave the first-floor window bay proud of the
// building line. The green door and perpendicular red house flag are
// visible in the architects' northeast corner view.
function cornerDetail(B){
  const c=.8
  B.block(corner,c,.115,.057,1.07,2.431,.14,cream)
  B.block(corner,c,.135,.135,.941,2.33,.055,0x153c31)
  for(const v of [.29,.88,1.52])for(const sign of [-1,1]){
    B.block(corner,c+sign*.209,v,.171,.36,.466,.03,0x214c3e)
  }
  B.block(corner,c+.342,1.105,.21,.041,.258,.056,0xc2aa74)
  B.block(corner,c,.095,.23,1.21,.111,.59,stone)
  light(B,corner,c,2.55,1.052,1.17,{d:.061,upper:.53,rows:2})
  for(const u of [.106,corner.width-.098]){
    B.block(corner,u,.145,.086,.158,3.77,.274,cream)
  }
  band(B,corner,3.71,.31,.211,cream,.126)
  const point=mill.at(.98,0,.96)
  const flag=elevationFrame(point[0],point[2],-mill.nz,mill.nx)
  for(const y of [3.17,4.46]){
    B.block(flag,0,y,0,2.001,.047,.049,metal)
    B.block(flag,-.928,y-.092,0,.091,.218,.211,metal)
  }
  B.block(flag,.339,3.197,0,1.012,1.261,.028,0xab2039)
  for(const d of [-.018,.018])B.panel(flag,arms,.339,3.427,d,.658,.768)
}

// Small wall treatment above the back banquettes. Draw the lettering as
// strips so it scales with the room and adds no text texture or draw call.
function wallSign(B){
  const paths={
    W:[[0,6,1,0,2,3,3,0,4,6]],I:[[2,0,2,6],[.7,0,3.3,0],[.7,6,3.3,6]],
    N:[[0,0,0,6,4,0,4,6]],T:[[0,6,4,6],[2,6,2,0]],H:[[0,0,0,6],[4,0,4,6],[0,3,4,3]],
    R:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3],[2,3,4,0]],O:[[0,1,0,5,1,6,3,6,4,5,4,1,3,0,1,0,0,1]],
    P:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3]],G:[[4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1,4,3,2,3]],
    L:[[0,6,0,0,4,0]],E:[[4,6,0,6,0,0,4,0],[0,3,3,3]]
  }
  const label='WINTHROP GRILLE',s=.052,c=3.29,y=2.016
  B.block(mill,c,y-.22,-10.97,5.032,.762,.082,0x6a4731,detail)
  B.block(mill,c,y-.17,-10.912,4.906,.656,.04,0x812434,detail)
  B.fine(()=>{
    for(let i=0;i<label.length;i++)for(const path of paths[label[i]]||[]){
      const left=c+s*((i-7)*5.84-2)
      for(let j=0;j+3<path.length;j+=2){
        const a=path[j],b=path[j+1],dx=path[j+2]-a,dy=path[j+3]-b,h=.29/Math.hypot(dx,dy)
        const p=(t,q)=>mill.at(left+s*(a+dx*t-dy*q*h),y+s*(b+dy*t+dx*q*h),-10.883)
        B.quad(detail,cream,p(-.055,-1),p(-.055,1),p(1.055,1),p(1.055,-1))
      }
    }
  })
}

function decorate(B){
  const c=mill.width*.5
  // Individual mullions where the two grilles turn the street corner.
  floors(B,mill,[c-2.38,c,c+2.38])
  arcade(B,mill,.61,mill.width-.61,3)
  bond(B,mill,0,.61,.08,3.94);bond(B,mill,mill.width-.61,mill.width,.08,3.94)
  gable(B,mill)
  floors(B,oriel,[2.32,5.43,8.54])
  arcade(B,oriel,1.8,oriel.width-1.8,3)
  for(const [a,b] of [[0,1.80],[oriel.width-1.80,oriel.width]]){
    bond(B,oriel,a,b,.069,3.951)
    B.block(oriel,(a+b)/2,.08,.034,b-a,.263,.156,stone)
  }
  band(B,oriel,3.912,.26,.147,sill,.101)
  arcade(B,oriel,0,oriel.width,6,{y:14.06,h:4.53})
  band(B,oriel,18.52,.5,.136,cream,.247)
  bond(B,corner,0,corner.width,.08,13.99)
  arcade(B,corner,0,corner.width,1,{y:14.06,h:4.53})
  // The return turns the oriel into the Mill gable behind it.
  cornerDetail(B)
  {
    const f=mill,u=.355
    B.block(f,u,1.26,.073,.749,.59,.145,sill)
    B.block(f,u,1.32,.154,.606,.477,.028,0x9e8e73)
  }
  band(B,corner,3.912,.23,.147,sill,.063)
  course(B,link,.11,18.54,4.53,12.33,[.706],.878)
  for(const y of [7.56,10.92,14.16])band(B,link,y,.2,.226)
  const six=Array.from({length:6},(_,i)=>1.61+2.79*i)
  floors(B,terrace,six)
  bond(B,terrace,0,.45,.14,3.88)
  bond(B,terrace,terrace.width-.45,terrace.width,.14,3.88)
  arcade(B,terrace,.45,terrace.width-.45,6,{open:false})
  for(const f of attic){
    course(B,f,14.064,16.946,14.338,2.347,[f.width/2],f.width-.307)
    band(B,f,16.866,.266,.125,cream,.09)
    band(B,f,16.992,.346,.095,0x8d847a,.121)
  }
  // South facade and recessed ribbon looking towards the planted terrace.
  const seven=Array.from({length:7},(_,i)=>1.76+2.565*i)
  course(B,rear,.145,4.02,1.08,2.29,seven,1.38,{upper:.32})
  floors(B,rear,seven)
  for(const y of [3.903,10.59])band(B,rear,y,.14,.075)
  for(const u of [19.18,23.68])roundel(B,rear,u,12.27,.345)
  band(B,rear,.085,.16,.29,stone)
  grille(B);wallSign(B);rooftop(B)
}

// Reflect the same district panorama as the other houses, preserving the
// clear head-on sightline and adding reflections at glancing angles.
function appearance(material,optics,clear){
  if(clear){
    material.transparent=true;material.depthWrite=false;material.forceSinglePass=true
  }
  material.customProgramCacheKey=()=>clear?'beren-glass-1':'beren-room-1'
  material.onBeforeCompile=shader=>{
    shader.uniforms.campusDusk=optics.dusk
    if(clear)shader.uniforms.campusSurroundings={value:optics.surroundings}
    const position='varying vec3 grillePosition;\n'
    shader.vertexShader=position+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\ngrillePosition=position;')
    const header=clear?reflectionFunction:'uniform float campusDusk;\n'
    shader.fragmentShader=position+header+shader.fragmentShader.replace('#include <opaque_fragment>',clear?`
      vec3 eye=normalize(cameraPosition-grillePosition);
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      float grazing=1.-clamp(abs(dot(n,eye)),0.,1.);
      outgoingLight=campusOutside(grillePosition,reflect(-eye,n))*vec3(.78,.93,1.)+vec3(.012,.022,.024);
      diffuseColor.a=.142+.565*grazing*grazing;
      #include <opaque_fragment>`:`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec2 xz=grillePosition.xz-vec2(-72.891,86.734);
      vec2 p=vec2(dot(xz,vec2(-.9496,-.3134)),dot(xz,vec2(-.3134,.9496)));
      float y=grillePosition.y;
      float localY=y>12.?y-14.26:y-.222;
      vec2 gridPosition=(p-vec2(1.72,2.02))/vec2(2.84,2.39);
      vec2 offset=fract(gridPosition+.5)-.5;
      float pool=exp(-6.*dot(offset,offset));
      float gradient=.76+.30*n.y+.092*n.x+.085*n.z;
      float warm=(.40+.20*campusDusk+.23*pool)*gradient;
      warm*=.78+.22*smoothstep(.0,.33,localY);
      vec3 furniture=diffuseColor.rgb;
      if(abs(n.y)>.9 && y<.235){
        vec2 joint=abs(fract(p*1.7)-.5);
        furniture*=.89+.11*smoothstep(.0,.028,min(joint.x,joint.y));
        if(p.y>3.5&&p.y<8.21&&p.x<5.55&&p.x>.23){
          vec2 tile=fract(3.94*vec2(p.x+p.y,p.x-p.y));
          furniture*=.71+.18*smoothstep(.0,.055,min(tile.x,tile.y));
        }
      }
      outgoingLight=outgoingLight*.52+furniture*vec3(1.,.83,.60)*warm;
      #include <opaque_fragment>`)
  }
}
export function addBerenHall(T,scene){
  const name='Beren Hall · Winthrop House'
  const B=createElevationBatch(T,scene,new URL('../assets/houses/',import.meta.url),name,[brick])
  B.setHouse('beren');decorate(B);B.finish()
  const optics=windowOptics(T,scene),group=scene.getObjectByName(name)
  group.userData.webAnchor=true
  for(const m of group.children){
    if(m.name==='beren/'+glass)appearance(m.material,optics,true)
    if(m.name==='beren/'+detail){
      m.userData.noPlayerCollision=true
      appearance(m.material,optics,false)
    }
    if(m.name==='beren/solid-bulb'){
      m.material.emissive.set(0xffd495)
      m.material.emissiveIntensity=1.6
    }
  }
  return group
}
