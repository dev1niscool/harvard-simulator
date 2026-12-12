// The two photographs show two different street faces of the same restaurant.
// Local x runs left to right from the sidewalk, z is positive toward the street.
import {createElevationBatch} from './house-upgrades.js'
import {windowOptics,reflectionFunction,configureGlazing} from './window-glazing.js'
import {elJefesLetters} from './el-jefes-lettering.js'
import {jefesBase,jefesFronts,jefesGrade,jefesRise} from './jefes-layout.js'

const textureRoot=new URL('../assets/storefronts/',import.meta.url)
const facade={at:(u,y,d=0)=>[u,y,d]}
const bronze=0xab9471,brassEdge=0xc8b48d,bronzeSide=0x706251,steel=0x49433e,mortar=0x59555a
const base=.055,fascia=4.32,granite='jefe-cut-granite'
const shopfronts=[
  {...jefesFronts.brattle,id:'Brattle',display:[[2.23,5.44],[6.16,9.37]],setback:.32,rise:0},
  {...jefesFronts.jfk,id:'JFK',display:[[4.58,7.90]],setback:.42,rise:jefesRise}
]

function block(B,x,y,z,w,h,d,color,mat){B.block(facade,x,y,z,w,h,d,color,mat)}
function panel(B,mat,x,y,z,w,h,col=0xffffff,repeat){B.panel(facade,mat,x,y,z,w,h,col,repeat)}
function quad(B,mat,col,a,b,c,d){B.quad(mat,col,a,b,c,d)}
function stone(B,l,r,b,t,front=.065,back=-.13){
  if(r-l<.012||t-b<.012)return
  // Each saw-cut slab gets its own veining and narrow shadow joint.
  const inset=.009,x0=l+inset,x1=r-inset,y0=b+inset,y1=t-inset
  const idx=Math.abs(Math.round((l+.37*b)*2.7))%4
  const uv=(x,y)=>[(x-l)/(r-l)*.41+(idx%2)*.5+.035,(y-b)/(t-b)*.40+Math.floor(idx/2)*.5+.035]
  const p=[[x0,y0,front],[x1,y0,front],[x1,y1,front],[x0,y1,front]]
  B.tri(granite,0xf5f4f3,[p[0],p[1],p[3]],[uv(x0,y0),uv(x1,y0),uv(x0,y1)])
  B.tri(granite,0xf5f4f3,[p[1],p[2],p[3]],[uv(x1,y0),uv(x1,y1),uv(x0,y1)])
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=p[i],b=p[j]
    quad(B,granite,0xb2aead,a,[a[0],a[1],back],[b[0],b[1],back],b)
  }
}
function plinth(B,l,r,y,top){
  panel(B,'solid',(l+r)/2,y,-.018,r-l,top-y,mortar)
  const n=Math.max(1,Math.round((r-l)/1.1))
  for(let i=0;i<n;i++)stone(B,l+i*(r-l)/n,l+(i+1)*(r-l)/n,y,top,.085)
}
function pier(B,l,r){
  panel(B,'solid',(l+r)/2,base,-.025,r-l,3.56-base,mortar)
  const heights=[base,.43,1.09,1.75,2.40,3.03,3.56]
  for(let i=1;i<heights.length;i++)stone(B,l,r,heights[i-1],heights[i])
}
function casing(B,l,r,b,t,z,thick,col,depth=.09){
  for(const x of [l+thick/2,r-thick/2])block(B,x,b,z,thick,t-b,depth,col)
  for(const y of [b,t-thick])block(B,(l+r)/2,y,z,r-l-2*thick,thick,depth,col)
}
function sleeve(B,l,r,y,h,front,back,col){
  for(const x of [l,r])quad(B,'solid',col,[x,y,front],[x,y,back],[x,y+h,back],[x,y+h,front])
  quad(B,'solid',col,[l,y+h,front],[r,y+h,front],[r,y+h,back],[l,y+h,back])
  quad(B,'solid',col,[l,y,back],[r,y,back],[r,y,front],[l,y,front])
}
function louvers(B,l,r,y,h){
  panel(B,'solid',(l+r)/2,y,-.126,r-l,h,0x393631)
  casing(B,l,r,y,y+h,-.105,.045,brassEdge)
  for(let n=0;n<9;n++){
    const yy=y+.05+n*(h-.09)/9
    quad(B,'solid',bronzeSide,[l+.04,yy,-.073],[r-.04,yy,-.073],[r-.04,yy+.031,-.126],[l+.04,yy+.031,-.126])
    B.quad('solid',bronze,[l+.04,yy,-.073],[r-.04,yy,-.073],[r-.04,yy+.012,-.070],[l+.04,yy+.012,-.070])
  }
}
function glazed(B,l,r,b,t,d,cols,split,trim=bronze){
  panel(B,'solid-shop-window',(l+r)/2,b,d,r-l,t-b)
  casing(B,l,r,b,t,d+.025,.065,trim,.075)
  for(let i=1;i<cols;i++)block(B,l+(r-l)*i/cols,b,d+.024,.053,t-b,.08,trim)
  if(split)block(B,(r+l)/2,split,d+.03,r-l,.074,.09,trim)
}
function display(B,l,r,brattle){
  const h=brattle?3.59:3.56,low=brattle?.24:.37,glass=-.232
  plinth(B,l,r,base,low)
  panel(B,'solid',(l+r)/2,2.79,-.27,r-l,h-2.79,steel)
  sleeve(B,l,r,low,h-low,.058,glass-.02,bronzeSide)
  glazed(B,l+.08,r-.08,low+.045,2.81,glass,3,brattle?1.78:2.36)
  panel(B,'solid',(l+r)/2,2.80,-.13,r-l-.12,.19,bronze)
  louvers(B,l+.085,r-.085,2.985,.382)
  block(B,(r+l)/2,3.38,-.095,r-l-.13,.125,.105,steel)
  block(B,(r+l)/2,low-.01,-.050,r-l+.025,.065,.37,brassEdge)
  // The large circular Brattle logo is the dining-room mural seen through
  // this pane. Only the small red menu words are vinyl on the glass itself.
  panel(B,'jefe-window-menu',(l+r)/2,1.24,glass+.058,r-l-.25,.175)
}
function plaque(B,x,y,z,w,h,mat,col=0x3d3837){
  block(B,x,y,z,w,h,.046,col)
  panel(B,mat,x,y+.026,z+.027,w-.044,h-.052)
}
function blade(B,x,y,texture,width,height,near=.15){
  const far=near+width,edge=.054
  for(const h of [y+.115,y+height-.11]){
    block(B,x,h-.041,.075,.108,.117,.033,0x2b2929)
    block(B,x,h,near/2,.055,.042,near+.13,steel)
    for(const s of [-1,1])block(B,x+s*.039,h+.012,.095,.013,.013,.013,brassEdge)
  }
  block(B,x,y,(near+far)/2,2*edge,height,width,steel)
  quad(B,texture,0xffffff,[x+edge+.002,y,far],[x+edge+.002,y,near],[x+edge+.002,y+height,near],[x+edge+.002,y+height,far])
  quad(B,texture,0xffffff,[x-edge-.002,y,near],[x-edge-.002,y,far],[x-edge-.002,y+height,far],[x-edge-.002,y+height,near])
}
function lettering(T,B,center,width){
  const y0=3.795,scale=width/700,z=.177
  // White faces, graphite returns, and a discrete horizontal channel. There
  // is real air between letters, including the bowls of the A, Q and R.
  block(B,center,y0-.055,.117,width+.08,.070,.105,steel)
  const point=(p,d)=>[center+(p.x-414.5)*scale,y0+(84-p.y)*scale,d]
  for(const glyph of elJefesLetters){
    const outline=glyph.map(g=>g.map(([x,y])=>new T.Vector2(x,y))),all=outline.flat()
    const top=T.ShapeUtils.triangulateShape(outline[0],outline.slice(1))
    for(const tri of top)B.tri('solid-jefe-letters',0xfffefa,tri.map(i=>point(all[i],z)))
    for(const loop of outline)for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length]
      quad(B,'solid',0x696560,point(a,z),point(b,z),point(b,.096),point(a,.096))
    }
  }
}
function brickField(B,l,r,b,t,out=-.018){
  if(r<=l||t<=b)return
  const a=[l,b,out],c=[r,t,out],d=[l,t,out],e=[r,b,out],uv=p=>[p[0]/1.85,p[1]/1.11]
  B.tri('jefe-pilaster-brick',0xf6f2ec,[a,e,d],[uv(a),uv(e),uv(d)])
  B.tri('jefe-pilaster-brick',0xf6f2ec,[e,c,d],[uv(e),uv(c),uv(d)])
}
function grille(B,l,r,b,h,z){
  const w=r-l,unit=w/5.75,col=0x5a5451,side=0x423e3c
  // Intersecting bronze Gothic chevrons with round-tipped peaks. Clip the
  // repeats at their rectangular frame as in the 7 JFK photograph.
  function strip(ax,ay,bx,by,thick){
    if(ax<l&&bx<l||ax>r&&bx>r)return
    const bound=x=>Math.max(l,Math.min(r,x))
    const a=bound(ax),c=bound(bx),dy=(by-ay)/(bx-ax||.00001)
    const yA=ay+(a-ax)*dy,yB=ay+(c-ax)*dy,span=Math.hypot(c-a,yB-yA)
    if(!span)return
    const ex=-(yB-yA)*thick/(2*span),ey=(c-a)*thick/(2*span)
    const p=[[a-ex,yA-ey,z],[c-ex,yB-ey,z],[c+ex,yB+ey,z],[a+ex,yA+ey,z]]
    quad(B,'solid',col,...p)
    for(const [i,j] of [[0,1],[2,3]])quad(B,'solid',side,p[i],p[j],[p[j][0],p[j][1],z-.044],[p[i][0],p[i][1],z-.044])
  }
  for(let i=-1;i<8;i++){
    const x=l+(i+.13)*unit
    for(const [peak,fan] of [[.96,1.05],[.72,.80],[.43,.53]]){
      const p=[[-fan,0],[-.17,peak-.095],[-.068,peak-.018],[0,peak],[.068,peak-.018],[.17,peak-.095],[fan,0]].map(([u,v])=>[x+u*unit,b+v*h])
      for(let j=1;j<p.length;j++)strip(...p[j-1],...p[j],.043)
    }
  }
  casing(B,l-.025,r+.025,b-.02,b+h+.04,z-.010,.060,steel,.12)
  block(B,(l+r)/2,b+.045,z+.003,w,.079,.10,0x5f5753)
}
function upper(B,S,neighbor=false){
  // The eave is a survey height. Only the wall above the storefront gives
  // up height on JFK, keeping the bronze frame and lettering at full scale.
  const br=S.id==='Brattle',left=neighbor?-S.width:br?1.46:0,w=neighbor?0:S.width,high=S.eave-S.rise,longTop=fascia+(high-fascia)*.568
  const bays=br?[[2.16,5.41],[6.14,9.37]]:neighbor?[[-7.90,-4.56],[-3.78,-.42]]:[[.42,3.78],[4.56,7.90]]
  // The neighboring shop retains the city wall as its solid backing. Keep
  // all its relief in front of that plane, including the recessed glass.
  const face=neighbor?.18:-.018
  const sill=fascia+.13,lowTop=longTop,upperBase=fascia+(high-fascia)*.678,upperTop=high-.91
  const openings=[]
  for(const [l,r] of bays)openings.push([l,r,sill,lowTop])
  for(const [l,r] of bays){
    const c=(l+r)/2
    openings.push([l+.025,c-.19,upperBase,upperTop],[c+.19,r-.025,upperBase,upperTop])
  }
  // Brick faces crop to their measured boundaries. No textured wall is
  // left behind a real window. There are two smaller top lights per broad bay.
  const levels=[fascia,sill,lowTop,upperBase,upperTop,high]
  for(let i=1;i<levels.length;i++){
    const b=levels[i-1],t=levels[i],holes=openings.filter(q=>q[2]<=b+.001&&q[3]>=t-.001)
    let prev=left
    for(const [l,r] of holes){brickField(B,prev,l,b,t,face);prev=r}brickField(B,prev,w,b,t,face)
  }
  for(const [l,r,b,t] of openings){
    const tall=b===sill,depth=neighbor?.054:tall?-.285:-.235
    sleeve(B,l,r,b,t-b,face+.01,depth,steel)
    const glass=[[l,b,depth],[r,b,depth],[r,t,depth],[l,t,depth]],glassUV=([x,y])=>[.052+.89*(x+(neighbor?S.width:0))/S.width,.080+.84*(y-fascia)/(high-fascia)]
    for(const ix of [[0,1,3],[1,2,3]])B.tri('jefe-upper-reflection',tall?0xccccca:0xb9b8b4,ix.map(i=>glass[i]),ix.map(i=>glassUV(glass[i])))
    casing(B,l,r,b,t,depth+.036,.066,steel,.092)
    if(tall){
      for(const percent of [.22,.52,.79])block(B,l+(r-l)*percent,b,depth+.065,percent===.52?.16:.055,t-b,.11,steel)
      block(B,(l+r)/2,t-.26,depth+.039,r-l-.10,.20,.09,0x796f68)
      grille(B,l+.045,r-.045,b+(t-b)*.382,(t-b)*.207,neighbor?.206:-.032)
    }else{
      block(B,l+(r-l)*.38,b,depth+.062,.052,t-b,.085,steel)
      block(B,(l+r)/2,t-.535,depth+.061,r-l-.12,.055,.085,steel)
    }
  }
  for(const [y,h,d,col] of [[fascia+.045,.095,.13,0x6a625d],[upperBase-.55,.08,.13,0x7a6e68],[upperBase-.46,.21,.09,0x8b7c72],[high-.45,.13,.12,0x63564f],[high-.27,.10,.18,0x6e615a],[high-.14,.12,.23,0x534a46]])
    block(B,(w+left)/2,y,d*.2+(neighbor?.198:0),w-left,h,d,col)
  if(!br){
    for(let i=0;i<8;i++)for(const x of [left+.148,w-.148])
      block(B,x,upperBase+.066+i*.262,face+.011,.29,.22,.073,0x9a6753)
  }
  if(neighbor){
    for(const x of [left+.009,-.009])block(B,x,fascia,.067,.018,high-fascia,.223,0x684c42)
    return
  }
  if(br){
    // Skinny, recessed 14 Brattle vertical return adjoining the granite work.
    panel(B,'solid-glass',left/2,fascia,-.32,left,high-fascia,0x66757c)
    casing(B,0,left,fascia,high,-.25,.072,steel,.14)
    block(B,left/2,10.86,-.24,left,.31,.19,steel)
    block(B,left/2,fascia,-.22,.067,high-fascia,.14,steel)
    // The adjacent bank has a shallower reveal and its granite projects
    // beyond the restaurant's. Return the stone and brick to that plane.
    block(B,w-.014,base,.044,.041,fascia-base,.342,0x655f60)
    block(B,w-.014,fascia,.058,.041,high-fascia,.242,0x744f49)
    block(B,left,fascia,-.159,.049,high-fascia,.319,0x4d4342)
  }else{
    // Narrow closure strips at the two seams cut from the municipal mesh.
    for(const x of [0,w]){
      block(B,x,base,-.036,.056,fascia-base,.167,0x514c4c)
      block(B,x,fascia,-.038,.052,high-fascia,.108,0x764f48)
    }
  }
}

// On the leasing gallery's JFK view, two more grille bays carry across the
// adjoining lobby and display. The narrow strip at the other end is glazed.
// Sloped aprons meet the grade at every sidewalk station, while the occupied
// floors and their headers stay level. Neither neighbor is a working entrance.
function jfkReturns(B,S){
  const left=-S.width,high=S.eave-S.rise
  const grade=x=>jefesGrade(x)-S.rise+jefesBase
  function apron(l,r,top){
    const xs=[l]
    for(let i=Math.floor(l)+1;i<r;i++)xs.push(i)
    xs.push(r)
    for(let i=1;i<xs.length;i++){
      const a=xs[i-1],b=xs[i]
      quad(B,granite,0xaba9a8,[a,grade(a)-.069,.115],[b,grade(b)-.069,.115],[b,top,.115],[a,top,.115])
    }
  }
  apron(left,0,.215)
  plinth(B,left,0,3.56,fascia-.15)
  for(const [l,r] of [[left,-7.9],[-4.56,-3.78],[-.42,0]])pier(B,l,r)
  block(B,left/2,fascia-.148,.087,-left,.057,.107,0x353337)
  block(B,left/2,fascia-.087,.093,-left,.085,.133,0x726e6e)
  for(const [l,r] of [[-7.9,-4.56],[-3.78,-.42]]){
    const c=(l+r)/2
    panel(B,'solid-glass',c,.18,.053,r-l,2.69,0x485967)
    casing(B,l,r,.179,2.861,.11,.074,bronze,.096)
    for(let i=1;i<=2;i++)block(B,l+(r-l)*i/3,.183,.101,.066,2.67,.08,bronze)
    block(B,c,2.366,.103,r-l-.149,.071,.08,bronze)
    block(B,c,2.852,.073,r-l,.708,.098,0x443d35)
    block(B,c,2.868,.119,r-l-.116,.153,.061,bronze)
    for(let k=0;k<9;k++)block(B,c,3.04+k*.044,.129,r-l-.131,.022,.048,brassEdge)
  }
  const jamb=0x2c2927
  block(B,-2.627,.092,.13,2.307,2.686,.067,jamb)
  for(const x of [-3.147,-2.107]){
    panel(B,'solid-glass',x,.123,.168,.98,2.255,0x282e36)
    casing(B,x-.493,x+.493,.124,2.399,.191,.07,jamb,.042)
    const side=x< -2.63?1:-1
    cylinder(B,x+side*.33,.245,.822,1.58,.017,brassEdge)
    for(const y of [.851,1.51])block(B,x+side*.33,y,.215,.024,.054,.077,steel)
  }
  upper(B,S,true)
  // The Comedy Studio entrance sits in the slim reveal beside the banner.
  const l=S.width,r=9.64,m=(l+r)/2
  apron(l,r,.15)
  panel(B,'solid-glass',m,.144,.051,r-l,high-.177,0x38434b)
  casing(B,l,r,.12,high,.086,.059,jamb,.113)
  for(const y of [2.46,3.38,4.26,6.58,9.61,10.63,13.43])
    block(B,m,y,.096,r-l-.114,.095,.09,steel)
  block(B,m,3.51,.098,r-l-.12,.727,.085,steel)
  casing(B,l+.089,r-.089,.127,2.46,.119,.064,steel,.079)
  cylinder(B,l+.238,.228,.767,1.46,.017,steel)
  for(const y of [.793,1.406])block(B,l+.238,y,.19,.031,.026,.089,jamb)
}

function cylinder(B,x,z,low,high,r,col){
  for(let i=0;i<8;i++){
    const a=Math.PI*i/4,b=Math.PI*(i+1)/4,at=(ang,y)=>[x+r*Math.cos(ang),y,z+r*Math.sin(ang)]
    quad(B,'solid',col,at(a,low),at(b,low),at(b,high),at(a,high))
  }
}
function leaf(B,S,l,r,hinge,two,index,name){
  const w=r-l,depth=-S.setback,top=two?2.43:2.36
  B.setHouse(name)
  const toe=jefesBase+.024
  panel(B,'solid-shop-window',(l+r)/2,toe+.009,depth,w-.02,top-toe-.015)
  casing(B,l+.008,r-.008,toe,top,depth+.015,two?.083:.070,two?bronze:steel,.09)
  block(B,(r+l)/2,toe+.042,depth+.013,w-.122,.173,.086,two?bronze:steel)
  for(const y of [.325,1.20,2.072])cylinder(B,hinge,depth-.046,y,y+.113,.019,brassEdge)
  const handle=hinge===l?r-.115:l+.115
  for(const side of [-1,1]){
    const front=depth+side*.115
    cylinder(B,handle,front,.56,1.60,.0145,brassEdge)
    for(const y of [.69,1.47])block(B,handle,y,depth+side*.077,.032,.034,.11,steel)
  }
  if(!two||index===0)panel(B,'jefe-white-decal',(l+r)/2,1.13,depth+.059,two?.48:.51,two?.37:.40)
  if(two&&index===1)panel(B,'jefe-hours-decal',(l+r)/2,1.18,depth+.059,.42,.30)
}
function threshold(B,S){
  // Flush, honed granite apron under the doors. Its two courses return to
  // the recessed sill, with a continuous metal weather strip at the pivot.
  const [l,r]=S.door,two=S.id==='JFK',mid=(l+r)/2,y=jefesBase+.004
  const back=-S.setback-.072,front=.047,depth=front-back
  // Let the continuous mapped slab handle walking. Even a few millimetres
  // of projecting metal can catch a player's capsule at the sidewalk seam.
  B.setHouse(S.id+' threshold')
  block(B,mid,y-.032,(back+front)/2,r-l,.03,depth,0x474447)
  const count=two?4:3,step=(r-l)/count
  for(let i=0;i<count;i++)for(let row=0;row<2;row++){
    const x0=l+step*i+.004,x1=x0+step-.008
    const z0=back+row*depth/2+.004,z1=z0+depth/2-.008
    quad(B,granite,(i+row)%2?0xece9df:0xe0dfde,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0])
  }
  block(B,mid,y+.0005,-S.setback,r-l-.033,.0015,.106,brassEdge)
  B.setHouse(S.id)
  if(!two)return
  // The double doors have a pale ceiling over the recess and dark granite
  // returns on the feet of the sidelights. Keep the walking span clear.
  const underside=2.727
  quad(B,'solid',0xe8dcc6,[l,underside,-.042],[l,underside,-.35],[r,underside,-.35],[r,underside,-.042])
  for(const [a,b] of [[.41,l],[r,3.78]]){
    block(B,(a+b)/2,.373,-.092,b-a,.025,.375,brassEdge)
    const x=a===r?a+.003:b-.003
    quad(B,granite,0xb6b4b0,[x,y,.083],[x,.374,.083],[x,.374,back],[x,y,back])
  }
  for(const x of [mid-.277,mid+.277]){
    block(B,x,underside-.017,-.19,.074,.017,.074,steel)
    quad(B,'solid-jefe-letters',0xffedc9,[x-.025,underside-.019,-.215],[x+.025,underside-.019,-.215],
      [x+.025,underside-.019,-.165],[x-.025,underside-.019,-.165])
  }
}
function door(B,S,pivots){
  const [l,r]=S.door,two=S.id==='JFK',d=-S.setback
  const openingTop=two?2.59:2.54
  threshold(B,S)
  if(two){
    const a=.41,b=3.78,y=.37
    panel(B,'solid',(a+b)/2,2.79,-.27,b-a,.77,steel)
    // The sidelights stay in the front wall while the two leaves sit at the
    // back of a short vestibule. The granite feet stop at the walking opening.
    plinth(B,a,l,base,y);plinth(B,r,b,base,y)
    for(const [x0,x1] of [[a,l],[r,b]]){
      sleeve(B,x0,x1,y,2.80-y,.058,-.21,bronzeSide)
      glazed(B,x0+.07,x1-.03,y+.04,2.80,-.205,1,2.30)
    }
    sleeve(B,a,b,2.80,.76,.058,-.26,bronzeSide)
    block(B,(a+b)/2,2.80,-.126,b-a-.12,.18,.063,bronze)
    louvers(B,a+.085,b-.085,2.985,.382)
    block(B,(a+b)/2,3.38,-.094,b-a-.12,.135,.11,steel)
    // Looking up from the threshold reveals the underside of the lintel.
    sleeve(B,l,r,base,2.75-base,-.177,d-.065,bronzeSide)
    for(const x of [l,r])block(B,x,.392,-.134,.051,2.343,.164,bronze)
    glazed(B,l+.021,r-.021,2.44,2.72,d,3,0)
    panel(B,'jefe-door-number',(r+l)/2,2.49,d+.054,.21,.20)
  }else{
    for(const [a,b] of [[0,l],[r,1.71]])if(b>a)block(B,(a+b)/2,base,-.12,b-a,fascia-base,.31,steel)
    sleeve(B,l,r,base,fascia-base,.034,d-.05,steel)
    glazed(B,l+.018,r-.018,2.38,3.81,d,2,2.93,steel)
    panel(B,'jefe-door-number-brattle',(l+r)/2,2.54,d+.055,.31,.18)
    block(B,(r+l)/2,3.81,d+.048,r-l,.50,.10,steel)
    for(const y of [3.861,4.172])block(B,.85,y,.047,1.706,.05,.079,0x33302d)
  }
  for(const x of [l-.016,r+.016])block(B,x,base,d+.011,.06,openingTop-base,.145,two?bronze:steel)
  const mid=(r+l)/2
  for(const [i,span] of (two?[[l,mid],[mid,r]]:[[l,r]]).entries()){
    const hinge=i===1?span[1]:span[0],name=S.id+' door leaf '+(i+1)
    leaf(B,S,...span,hinge,two,i,name)
    pivots.push({name,hinge,sign:i===1?-1:1})
  }
  B.setHouse(S.id)
}
function renderFront(T,B,S,pivots){
  const br=S.id==='Brattle',w=S.width,start=br?1.71:0
  B.setHouse(S.id)
  const holes=br?S.display:[[.41,3.78],...S.display]
  let last=start
  for(const [l,r] of holes){pier(B,last,l);last=r}
  pier(B,last,w)
  // Stacked, jointed granite fascia and the slightly projecting weather cap.
  plinth(B,start,w,3.56,fascia-.15)
  block(B,(start+w)/2,fascia-.148,.087,w-start,.057,.107,0x353337)
  block(B,(start+w)/2,fascia-.087,.093,w-start,.085,.133,0x726e6e)
  for(const [l,r] of S.display)display(B,l,r,br)
  door(B,S,pivots)
  lettering(T,B,br?5.81:4.095,br?4.62:4.75)
  blade(B,br?1.96:4.16,br?2.13:2.40,'jefe-blade',br?.62:.59,.59)
  if(!br){
    plaque(B,8.17,1.05,.102,.29,.51,'jefe-jfk-poster')
    blade(B,8.30,3.12,'jefe-comedy-sign',.64,.37)
    jfkReturns(B,S)
  }
  upper(B,S)
}
function upperGlass(T,group,material){
  configureGlazing(T,group,'solid-glass',material)
  const setup=material.onBeforeCompile.bind(material)
  material.onBeforeCompile=(shader,renderer)=>{
    setup(shader,renderer)
    // A cloud reflection emits sky radiance even on the shaded north wall.
    // Keep the moving district reflection and let the depicted sky fade at dusk.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 photographedSky=texture2D(map,vMapUv).rgb*vec3(.82,.90,1.0);
      outgoingLight=mix(outgoingLight,photographedSky,.46*(1.-campusDusk));
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'jefe-office-reflections-v1'
}
function shopGlass(T,root,material){
  const optics=windowOptics(T,root)
  material.color.set(0xa1abb1);material.transparent=true;material.depthWrite=false;material.opacity=.12
  material.onBeforeCompile=shader=>{
    shader.uniforms.campusSurroundings={value:optics.surroundings}
    shader.uniforms.campusDusk=optics.dusk
    const field='varying vec3 jefeGlassWorld;\n'
    shader.vertexShader=field+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\njefeGlassWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=field+reflectionFunction+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(cameraPosition-jefeGlassWorld);
      vec3 outward=inverseTransformDirection(normal,viewMatrix);
      float grazing=pow(1.-abs(dot(eye,outward)),2.7);
      vec3 seen=campusOutside(jefeGlassWorld,reflect(-eye,outward));
      outgoingLight=seen*vec3(.79,.87,.94);
      diffuseColor.a=.12+.57*grazing;
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'jefe-transparent-glass'
  return optics
}

export function addElJefesExterior(T,root){
  const allDoors=[],collections=new T.Group(),meshParents=new Map()
  collections.name='El Jefe’s • Brattle Street and JFK Street';root.add(collections)
  // One batch shares the material and texture register across both streets
  // and the three moving leaves. Use the walk's existing district reflections.
  const lightingScene=root.parent?.isScene?root.parent:root
  const batchName='Surveyed restaurant frontage'
  const B=createElevationBatch(T,lightingScene,textureRoot,batchName)
  for(const S of shopfronts){
    const group=new T.Group(),[tx,tz]=S.tangent
    group.name='El Jefe’s • '+S.id
    group.position.set(S.origin[0],S.rise,S.origin[1]);group.rotation.y=-Math.atan2(tz,tx);collections.add(group)
    meshParents.set(S.id,{group,moving:false})
    meshParents.set(S.id+' threshold',{group,moving:false,trim:true})
    const pivots=[]
    renderFront(T,B,S,pivots)
    for(const p of pivots){
      const hinge=new T.Group();hinge.name=p.name
      hinge.position.set(p.hinge,0,-S.setback);group.add(hinge)
      meshParents.set(p.name,{group:hinge,moving:true});p.group=hinge
    }
    const center=(S.door[0]+S.door[1])/2
    allDoors.push({x:S.origin[0]+center*tx+S.setback*tz,z:S.origin[1]+center*tz-S.setback*tx,tx,tz,rise:S.rise,pivots,angle:0})
  }
  B.finish()
  const batch=lightingScene.getObjectByName(batchName),configured=new Set()
  for(const mesh of [...batch.children]){
    const [id,materialName]=mesh.name.split('/'),{group,moving,trim}=meshParents.get(id)
    group.add(mesh)
    if(moving)mesh.position.copy(group.position).multiplyScalar(-1)
    if(moving||trim){
      mesh.userData.noPlayerCollision=true
    }else{
      mesh.userData.playerSolid=true
    }
    if(materialName==='solid-shop-window'){
      if(!configured.has(mesh.material)){shopGlass(T,lightingScene,mesh.material);configured.add(mesh.material)}
      mesh.renderOrder=1
    }else if(materialName==='jefe-upper-reflection'&&!configured.has(mesh.material)){
      upperGlass(T,lightingScene,mesh.material);configured.add(mesh.material)
    }else if(materialName==='solid-jefe-letters'){
      mesh.material.emissive.setHex(0xf8f8ef);mesh.material.emissiveIntensity=.34
    }
  }
  batch.removeFromParent()
  return function updateDoors(x,z,dt,eyeY=1.76){
    let dirty=false
    for(const door of allDoors){
      const dx=x-door.x,dz=z-door.z
      const along=dx*door.tx+dz*door.tz,outward=-dx*door.tz+dz*door.tx
      const target=eyeY>=door.rise&&eyeY<door.rise+4.5&&Math.abs(along)<1.22&&Math.abs(outward)<2.90?1.53:0
      if(Math.abs(target-door.angle)<.00001)continue
      const step=Math.min(.15,Math.max(0,dt))*4.10
      door.angle+=Math.sign(target-door.angle)*Math.min(Math.abs(target-door.angle),step)
      for(const p of door.pivots)p.group.rotation.y=p.sign*door.angle
      dirty=true
    }
    return dirty
  }
}
