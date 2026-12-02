// Ware and Van Brunt's Memorial Hall. Metres in the Cambridge mesh's local
// ridge frame. The survey supplies every roof, gable and polygonal east wall.
import {carve} from './facade-clipping.js'

const length=Math.hypot(23.9,4.19), cos=23.9/length, sin=4.19/length
export function memorialPoint(u,y,v){return [146+u*cos-v*sin,y,-553+u*sin+v*cos]}
const local=([x,y,z])=>[(x-146)*cos+(z+553)*sin,y,-(x-146)*sin+(z+553)*cos]
const buff=0xc1a880, pale=0xd3bb90, brown=0x9c7459, brick=0xb77b65, shadow=0x54443e, iron=0x38383a
const faces=[]
function face(a,b,side,register=true){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/length,v=(b[1]-a[1])/length,nx=-side*v,nz=side*u
  const f={length,holes:[],point:(t,y,d=0)=>memorialPoint(a[0]+t*u+d*nx,y,a[1]+t*v+d*nz),
    project:([x,y,z])=>[(x-a[0])*u+(z-a[1])*v,y,(x-a[0])*nx+(z-a[1])*nz]}
  if(register)faces.push(f)
  return f
}
// Two circular arcs meet at the apex of a lancet. All outlines wind CCW in
// wall elevation coordinates so the same profile can cut both survey triangles.
function arch(t,y,w,h,rise,segments=6){
  const r=w/2,sh=y+h-rise
  if(!rise)return [[t-r,y],[t+r,y],[t+r,y+h],[t-r,y+h]]
  const a=[[t-r,y],[t+r,y],[t+r,sh]]
  for(let i=1;i<=segments;i++){
    const angle=Math.PI*i/(3*segments)
    a.push([t+(2*Math.cos(angle)-1)*r,sh+rise*Math.sin(angle)/Math.sin(Math.PI/3)])
  }
  for(let i=segments-1;i>=0;i--){
    const angle=Math.PI*i/(3*segments)
    a.push([t-(2*Math.cos(angle)-1)*r,sh+rise*Math.sin(angle)/Math.sin(Math.PI/3)])
  }
  return a
}
function cut(f,type,t,y,w,h,rise=0){
  const hole={type,t,y,w,h,rise,p:arch(t,y,w,h,rise)}
  f.holes.push(hole);return hole
}
const nave=[
  face([-33.53,12.67],[15.06,12.56],1),
  face([-33.60,-7.70],[15.21,-7.81],-1)
]
const west=face([-33.60,-12.11],[-33.51,17.09],1)
const transepts=[
  {center:face([22.63,19.19],[31.60,19.18],1),sides:[
    face([15.08,19.73],[22.63,19.71],1),face([31.60,19.72],[39.17,19.70],1)]},
  {center:face([22.39,-14.73],[31.33,-14.77],-1),sides:[
    face([14.98,-14.69],[22.39,-14.73],-1),face([31.32,-14.90],[39.09,-14.92],-1)]}
]
const upperGables=[
  face([21.46,12.05],[32.62,12.02],1),
  face([21.39,-7.33],[32.55,-7.36],-1)
]
for(const f of upperGables)cut(f,'vent',f.length/2,27.99,1.35,3.88,.85)
const tower=[
  face([21.45,8.64],[32.61,8.61],1),face([32.61,8.61],[32.56,-3.95],1),
  face([32.56,-3.95],[21.41,-3.93],1),face([21.41,-3.93],[21.45,8.64],1)
]
const apsePath=[[39.10,-13.75],[44.75,-13.80],[54.17,-10.74],[60.02,-2.66],[59.91,7.48],[54.27,15.52],[44.96,18.59],[39.17,18.60]]
const apse=apsePath.slice(1).map((p,i)=>face(apsePath[i],p,-1))
for(const [side,f] of nave.entries()){
  for(let i=0;i<9;i++){
    const t=6+(i+.5)*(f.length-6)/9
    cut(f,'paired',t,7.25,3.15,5.56,1.8)
    if(side===0)for(const x of [-.67,.67])cut(f,'basement',t+x,1.52,.92,2.12,.25)
  }
}
cut(west,'westRose',14.64,7.92,11.05,13.4,5.45)
for(let i=-3;i<=3;i++)cut(west,'cloister',14.64+i*1.85,1.55,1.52,3.26,1.20)
for(const i of [-1,1])cut(west,'slit',14.64+i*.46,22.35,.53,1.65)
for(const [side,g] of transepts.entries()){
  const t=g.center.length/2
  cut(g.center,side?'northRose':'southRose',t,6.76,7.48,11.34,4.14)
  if(side)cut(g.center,'northNiche',t,20.24,1.59,3.56,.93)
  cut(g.center,'door',t,.10,3.46,5.26,1.85)
  for(const f of g.sides){
    for(let i=0;i<2;i++)cut(f,'basement',f.length*(i+1)/3,1.38,1.38,3.1,.28)
    for(let i=0;i<3;i++)cut(f,'simple',(f.length-1.54)*(i+.5)/3+.77,7.29,1.33,4.16,1.15)
    for(let i=0;i<5;i++)cut(f,'arcade',(f.length-.90)*(i+.5)/5+.45,13.16,.89,3.08,.77)
    cut(f,'vent',f.length/2,18.99,.83,2.55,.67)
  }
}
for(const f of tower)for(let i=0;i<6;i++)cut(f,'belfry',.60+(f.length-1.20)*(i+.5)/6,35.44,(f.length-1.20)/6-.33,4.24,1.2)
for(const [i,f] of apse.entries()){
  const t=f.length/2
  if(i===0||i===6){
    cut(f,'basement',t,1.26,1.48,2.67,.19)
    continue
  }
  cut(f,'apseLower',t,2.27,2.04,3.84)
  cut(f,'apseUpper',t,9.32,2.20,3.50)
}

function fan(B,mat,color,p,uv){
  for(let j=1;j<p.length-1;j++)B.tri(mat,color,p[0],p[j],p[j+1],uv[0],uv[j],uv[j+1])
}
function wall(B,f,p){
  fan(B,'brick',0xffe4d2,p.map(q=>f.point(...q)),p.map(([x,y])=>[x/5.2,y/4.0]))
}
export function memorialHallTriangle(B,a,b,c){
  const points=[a,b,c],q=points.map(local),[p,v,w]=q
  const d=v.map((n,i)=>n-p[i]),e=w.map((n,i)=>n-p[i])
  const nx=d[1]*e[2]-d[2]*e[1],ny=d[2]*e[0]-d[0]*e[2],nz=d[0]*e[1]-d[1]*e[0]
  const norm=Math.hypot(nx,ny,nz)
  if(norm<.0001||Math.max(...q.map(p=>p[1]))<.12)return
  const slope=Math.abs(ny)/norm,u=(p[0]+v[0]+w[0])/3,y=(p[1]+v[1]+w[1])/3
  const tangent=Math.hypot(nx,nz)
  const across=([x,,z])=>tangent?(nz*x-nx*z)/tangent:x
  // Eight steep upper tower faces rise only 1.7–2.2 m horizontally in 15.4 m.
  if(slope>.145||y>43.38){
    let kind='apse',base=13.55,span=13.94
    if(y>43.35){kind='tower';base=43.37;span=15.4}
    else if(u<15.07&&y>13.32){kind='nave';base=13.58;span=12.8}
    else if(u<39.3&&y>18){base=18.40;span=13.15}
    if(slope>.985||y<6.5){B.tri('slate',0xa7a49f,...points,...q.map(([x,,z])=>[x/5,z/5]));return}
    B.tri('memorial-'+kind+'-slate',0xffffff,...points,...q.map(r=>[across(r)/4.75,(r[1]-base)/span]))
    return
  }
  for(const f of faces){
    const projected=q.map(f.project)
    if(projected.some(v=>Math.abs(v[2])>.17))continue
    const minX=Math.min(...projected.map(v=>v[0])),maxX=Math.max(...projected.map(v=>v[0]))
    const minY=Math.min(...projected.map(v=>v[1])),maxY=Math.max(...projected.map(v=>v[1]))
    if(maxX<-.20||minX>f.length+.20)continue
    let pieces=[projected]
    for(const hole of f.holes){
      if(hole.t+hole.w/2<=minX||hole.t-hole.w/2>=maxX||hole.y+hole.h<=minY||hole.y>=maxY)continue
      const next=[]
      for(const piece of pieces){
        if(carve(piece,hole.p).length<3){next.push(piece);continue}
        carve(piece,hole.p,next)
      }
      pieces=next
    }
    for(const piece of pieces)wall(B,f,piece)
    return
  }
  B.tri('brick',0xffe4d2,...points,...q.map(r=>[across(r)/5.2,r[1]/4]))
}

// A projected frame is used only for furniture and carving. Its back face and
// all reveals are physically recessed behind the measured exterior wall.
function slab(B,f,t,y,w,h,out,col,back=0,mat='solid'){
  const corners=(d)=>[[t-w/2,y],[t+w/2,y],[t+w/2,y+h],[t-w/2,y+h]].map(([x,z])=>f.point(x,z,d))
  const p=corners(out),q=corners(back)
  B.quad(mat,col,...p)
  if(back!==out)for(let i=0;i<4;i++){const j=(i+1)%4;B.quad(mat,col,p[i],q[i],q[j],p[j])}
}
function beam(B,f,a,b,width,depth,col){
  const dx=b[0]-a[0],dy=b[1]-a[1],scale=width/(2*Math.hypot(dx,dy))
  const p=[a,b,b,a].map((v,i)=>f.point(v[0]+(i<2?-dy:dy)*scale,v[1]+(i<2?dx:-dx)*scale,depth))
  B.quad('solid',col,...p)
}
function ring(B,f,outer,inner,z1,z2,col,alternates=false){
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length,color=alternates&&i>1&&i<outer.length-1&&i%3===0?buff:col
    B.quad('solid',color,f.point(...outer[i],z1),f.point(...outer[j],z1),f.point(...inner[j],z2),f.point(...inner[i],z2))
  }
}
function traceryCircle(B,f,t,y,r,thick,depth,col,n=16){
  const p=[],q=[]
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,x=Math.cos(a),v=Math.sin(a)
    p.push([t+r*x,y+r*v]);q.push([t+(r-thick)*x,y+(r-thick)*v])
  }
  ring(B,f,p,q,depth,depth+.025,col)
}
function windowDetail(B,f,hole){
  const {t,y,w,h,rise,p,type}=hole
  const great=type.endsWith('Rose'),door=type==='door'||type==='service',open=type==='belfry'
  const small=type==='slit'||type==='basement',trim=great?.26:door?.27:open?.18:small?.08:.125
  const depth=door?-.68:great?-.46:open?-.45:small?-.27:-.36
  const profile=(s)=>arch(t,y-s,w+2*s,h+2*s,rise?rise+s:0)
  ring(B,f,profile(trim),p,.085,.105,small?brown:great?brown:brick,!small)
  ring(B,f,p,profile(-trim*.50),.105,-.035,great||door?pale:buff)
  ring(B,f,profile(-trim*.50),profile(-trim),-.035,depth,open?brown:shadow)
  if(open)return
  const inside=profile(-trim),base=y+trim,high=y+h-trim
  const panel=inside.map(q=>f.point(...q,depth))
  const uv=inside.map(([x,v])=>[(x-(t-w/2+trim))/(w-2*trim),(v-base)/(high-base)])
  const mat=door||type==='vent'||type==='slit'||type==='cloister'||type==='northNiche'?'solid':type==='southRose'?'memorial-south-glass':type==='westRose'?'memorial-west-glass':'memorial-lancet-glass'
  const tone=door?0x4e362d:type==='vent'||type==='slit'?0x342b2c:type==='cloister'||type==='northNiche'?0x424b47:type.startsWith('apse')?0x647477:great?0xd4cbc5:type==='paired'?0x9fa8aa:0xa4a3a2
  fan(B,mat,tone,panel,uv)
  if(door){
    const frame=0x694b3b,inner=0x45312b
    for(let row=0;row<3;row++)for(let i=0;i<4;i++){
      const px=t+(i-1.5)*(w-.38)/4,py=base+.20+row*(h-rise-.24)/3
      slab(B,f,px,py,(w-.62)/4,(h-rise-.56)/3,depth+.045,frame,depth)
      slab(B,f,px,py+.07,(w-.97)/4,(h-rise-.99)/3,depth+.055,inner)
    }
    slab(B,f,t,base,.065,h-rise,depth+.085,brown,depth)
    slab(B,f,t,base+h-rise-.12,w-.2,.14,depth+.085,brown,depth)
    traceryCircle(B,f,t,base+h-rise+.5,.43,.065,depth+.065,brown)
    return
  }
  if(type==='vent'){
    for(let i=0;i<8;i++)slab(B,f,t,base+.13+i*(h-rise-.28)/8,w-.20,.055,depth+.07,shadow,depth+.01)
    crossGable(B,f,t,base+h-rise-.23,w+.68,rise+1.05,.14,buff)
    return
  }
  if(type==='northNiche'){
    slab(B,f,t,base+.14,.31,.56,depth+.13,buff,depth);return
  }
  if(small||type==='cloister'){
    if(type==='basement'){slab(B,f,t,base,.055,h-trim*2,depth+.045,iron,depth);slab(B,f,t,base+h*.56,w-2*trim,.06,depth+.05,iron,depth)}
    return
  }
  if(great){
    const western=type==='westRose',rose=w*(western?.228:.286),cy=y+h*(western?.806:.743)
    const barY=y+h*(western?.54:.482),stone=type==='southRose'?0xb99e78:buff
    // Upper west glass depicts Annenberg's own shield and its two roundels.
    if(type==='westRose'){
      const clipped=carve(inside,[[t-w,barY],[t+w,barY],[t+w,high+.1],[t-w,high+.1]])
      if(clipped.length>=3)fan(B,'memorial-west-rose',0xe6ddd1,clipped.map(q=>f.point(...q,depth+.018)),clipped.map(([x,z])=>[(x-t)/w+.5,(z-barY)/(high-barY)]))
    }
    if(!western)slab(B,f,t,barY-.08,w-2*trim,.16,-.17,stone,-.31)
    for(let i=0;i<5;i++){
      const pitch=(w-2*trim)/5,m=t+(i-2)*pitch
      const p=arch(m,base,pitch,h*(western?.568:.435),rise*.225,4)
      for(let j=2;j<p.length-1;j++)beam(B,f,p[j],p[j+1],w*.014,-.22,stone)
      if(i<4)slab(B,f,m+pitch/2,base,w*.016,h*(western?.485:.394),-.20,stone,-.33)
      if(type==='northRose')traceryCircle(B,f,m,barY-.55,pitch*.23,w*.012,-.23,stone,10)
    }
    traceryCircle(B,f,t,cy,rose,w*.018,-.19,stone,28)
    if(western){
      for(const k of [-1,1])traceryCircle(B,f,t+k*w*.356,y+h*.682,w*.113,w*.011,-.24,stone,16)
      return
    }
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4
      beam(B,f,[t+.12*Math.cos(a),cy+.12*Math.sin(a)],[t+(rose-.12)*Math.cos(a),cy+(rose-.12)*Math.sin(a)],w*.010,-.24,stone)
    }
    for(const k of [-1,1])traceryCircle(B,f,t+k*w*.357,barY+w*.105,w*.088,w*.011,-.24,stone)
    return
  }
  const frame=type==='paired'?buff:brown
  if(type==='paired'){
    slab(B,f,t,base,.105,h-rise*.78,-.16,frame,-.28)
    for(const k of [-1,1]){
      const p=arch(t+k*w*.24,base,w*.46,h*.78,rise*.57,4)
      for(let j=2;j<p.length-1;j++)beam(B,f,p[j],p[j+1],.075,-.19,buff)
    }
    traceryCircle(B,f,t,base+h*.795,w*.14,.075,-.19,buff)
  }else{
    slab(B,f,t,base,.065,h-rise*.62,depth+.065,frame,depth)
  }
  for(let i=1;i<3;i++)slab(B,f,t,base+(h-rise)*i/3,w-2*trim,.046,depth+.055,iron,depth)
}

function collar(B,f,y,w,h,out,col,t=f.length/2){slab(B,f,t,y,w,h,out,col,-.09)}
function pier(B,f,t,width,steps){
  // Front and returned brickwork rises in setbacks beneath sloping stone caps.
  let h=0
  for(const [top,depth] of steps){
    const x0=t-width/2,x1=t+width/2
    const a=f.point(x0,h,depth),b=f.point(x1,h,depth),c=f.point(x1,top,depth),d=f.point(x0,top,depth)
    B.quad('brick',0xffe2cf,a,b,c,d,[0,h/4],[width/5.2,h/4],[width/5.2,top/4],[0,top/4])
    for(const x of [x0,x1])B.quad('brick',0xf6ded0,f.point(x,h,-.08),f.point(x,h,depth),f.point(x,top,depth),f.point(x,top,-.08),[0,h/4],[depth/5.2,h/4],[depth/5.2,top/4],[0,top/4])
    B.quad('solid',buff,d,c,f.point(x1,top+.25,-.03),f.point(x0,top+.25,-.03))
    slab(B,f,t,top-.14,width+.10,.15,depth+.055,buff,depth-.03)
    h=top+.12;width*=.85
  }
}
function crossGable(B,f,t,base,w,h,d,col){
  const a=[t-w/2,base],b=[t,base+h],c=[t+w/2,base]
  for(const [p,q] of [[a,b],[b,c]]){
    beam(B,f,p,q,.23,d,col)
    beam(B,f,[p[0],p[1]-.24],[q[0],q[1]-.24],.13,d-.02,brown)
  }
}
function finial(B,f,t,y,h,span){
  // Square stone stem terminating in four triangular faces.
  const ring=(v,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>f.point(t+x*d,v,z*d))
  const a=ring(y,span*.43),b=ring(y+h*.57,span*.28),tip=f.point(t,y+h,0)
  for(let i=0;i<4;i++){const j=(i+1)%4;B.quad('solid',brick,a[i],a[j],b[j],b[i]);B.tri('solid',buff,b[i],b[j],tip)}
}
function crest(B,f,base,from,to,height,spacing,spires=true){
  const n=Math.max(1,Math.round((to-from)/spacing)),pitch=(to-from)/n,col=iron
  slab(B,f,(from+to)/2,base,to-from,.07,.06,col,-.06)
  for(let i=0;i<n;i++){
    const x=from+i*pitch,mid=x+pitch/2
    for(const [a,b] of [[[x,base],[mid,base+height*.75]],[[mid,base+height*.75],[x+pitch,base]]])beam(B,f,a,b,.06,.018,col)
    beam(B,f,[mid,base],[mid,base+height],.05,.025,col)
    if(spires&&i%3===0)beam(B,f,[x,base],[x,base+height*1.23],.072,.026,col)
  }
}
function naveDetails(B){
  for(const [side,f] of nave.entries()){
    collar(B,f,12.95,f.length,.22,.16,brown)
    collar(B,f,13.34,f.length,.20,.25,buff)
    collar(B,f,7.05,f.length,.18,.14,buff)
    if(side===0)collar(B,f,1.17,f.length,.20,.19,buff)
    for(let i=0;i<=9;i++){
      const t=6+i*(f.length-6)/9
      pier(B,f,t,.75,[[5.65,.73],[8.77,.56],[12.65,.34]])
    }
  }
  const ridge=face([-33.56,2.53],[21.43,2.41],1,false)
  crest(B,ridge,26.38,0,50.9,.55,1.07,false)
  for(const [h,w] of [[1.14,29.1],[5.63,29.1],[7.34,27.7]]){
    collar(B,west,h,w,.18,.16,buff,14.64);collar(B,west,h+.27,w,.09,.11,brown,14.64)
  }
  for(const k of [-1,1]){
    collar(B,west,14.48,3.56,.18,.15,buff,14.64+k*7.43)
    collar(B,west,21.25,2.49,.15,.14,buff,14.64+k*2.48)
  }
  crossGable(B,west,14.64,13.58,20.31,12.76,.14,brown)
  for(const i of [-1,1])pier(B,west,14.64+i*13.97,.82,[[4.0,.37],[7.12,.23]])
  const f=face([-33.51,17.09],[-27.66,17.07],1,false)
  collar(B,f,7.02,f.length,.22,.22,buff)
}
function transeptDetails(B){
  for(const g of transepts){
    const f=g.center,t=f.length/2
    for(const k of [-1,1]){
      const x=t+k*3.18
      slab(B,f,x,.1,2.63,3.65,.026,buff,-.04)
      slab(B,f,x,.16,2.65,.30,.16,brown,-.04)
      // Molded stone field around the two blind niches beside the oak doors.
      for(const h of [.69,1.37,2.05,2.73,3.41])slab(B,f,x,h,2.62,.023,.036,brown,.024)
    }
    for(const [h,w] of [[6.30,8.95],[19.12,8.85],[20.6,6.75]])collar(B,f,h,w,.18,.18,buff)
    for(const x of [t-3.05,t+3.05]){
      const p=arch(x,.63,1.24,3.95,1.22)
      ring(B,f,arch(x,.55,1.51,4.26,1.42),p,.13,.19,buff)
      ring(B,f,p,arch(x,.75,.98,3.61,1.15),.19,.045,brown)
      crossGable(B,f,x,3.72,2.10,2.5,.21,buff)
      traceryCircle(B,f,x,4.97,.26,.082,.24,brown)
    }
    crossGable(B,f,t,18.48,f.length+.18,7.22,.23,buff)
    if(g===transepts[0]){
      traceryCircle(B,f,t,21.83,.50,.115,.15,buff)
      const round=[]
      for(let k=0;k<16;k++){const a=k*2*Math.PI/16;round.push(f.point(t+.38*Math.cos(a),21.83+.38*Math.sin(a),.045))}
      fan(B,'solid',shadow,round,round.map(()=>[0,0]))
    }
    for(const side of g.sides){
      for(const [h,d,col] of [[1.08,.16,buff],[4.85,.09,brown],[6.59,.18,buff],[11.78,.15,buff],[12.82,.10,brown],[16.61,.15,buff],[17.41,.30,buff],[17.93,.23,brown]])collar(B,side,h,side.length,.18,d,col)
      for(const x of [.24,side.length-.24])pier(B,side,x,.65,[[6.45,.26],[12.67,.22],[17.74,.19]])
      for(let i=0;i<16;i++)slab(B,side,(i+.5)*side.length/16,17.05,.16,.34,.19,brick)
    }
  }
  for(const f of upperGables){
    crossGable(B,f,f.length/2,27.95,f.length,7.03,.14,brown)
    collar(B,f,27.88,f.length,.19,.16,buff)
  }
  // The survey carries the four high pyramidal turrets. Add their iron tips.
  for(const [u,z,h] of [[18.85,15.55,31.53],[18.85,-10.63,31.69],[35.22,15.43,31.68],[35.10,-10.49,31.36]]){
    const westEast=face([u-.62,z],[u+.62,z],1,false)
    crest(B,westEast,h,0,1.24,.65,.62)
  }
}
function towerDetails(B){
  const timber=0x635044
  for(const f of tower){
    for(const [h,d,w,col] of [[32.10,.11,.12,brown],[33.51,.13,.15,buff],[34.98,.31,.27,buff],[35.28,.17,.13,brown],[40.17,.15,.17,buff],[40.71,.22,.18,brown],[41.29,.34,.29,pale],[41.71,.27,.34,brick],[42.20,.18,.16,brown],[43.15,.23,.21,timber]])collar(B,f,h,f.length+.22,w,d,col)
    for(let i=0;i<6;i++){
      const pitch=(f.length-1.2)/6,t=.6+pitch*(i+.5)
      crossGable(B,f,t,38.97,pitch+.03,1.42,.19,buff)
      for(const x of [t-pitch*.40,t+pitch*.40])slab(B,f,x,38.35,.29,.18,.20,buff)
    }
    for(let i=0;i<22;i++)slab(B,f,(i+.5)*f.length/22,40.87,.18,.37,.22,brown)
    // Dark pierced timber apron beneath the steep roof, with narrow paired posts.
    for(let i=0;i<7;i++){
      const pitch=f.length/7,t=(i+.5)*pitch
      slab(B,f,t,42.37,pitch*.73,.67,.045,shadow,-.02)
      beam(B,f,[t-pitch*.35,42.58],[t,42.99],.105,.10,timber)
      beam(B,f,[t,42.99],[t+pitch*.35,42.58],.105,.10,timber)
    }
    finial(B,f,0,40.92,5.7,.75)
    // Small real dormer set into each steep face. Recover slope from the
    // actual lower/upper edges of the central pavilion.
    const t=f.length/2, top=52.35,base=47.61
    const idx=tower.indexOf(f),eave=[1.23,1.11,1.18,.89][idx],lean=[1.72,1.75,1.80,2.22][idx]
    const inset=y=>-(eave+(y-43.37)/15.40*lean)
    const s=.61,d=inset(base)+.25,topD=inset(top)+.18
    const q=[f.point(t-s,base,d),f.point(t+s,base,d),f.point(t+s,top-.70,d),f.point(t,top,d),f.point(t-s,top-.70,d)]
    fan(B,'solid',shadow,q,q.map(()=>[0,0]))
    for(const k of [-1,1]){
      const x=t+k*s
      B.quad('solid',timber,f.point(x,base,d),f.point(x,top-.7,d),f.point(x,top-.7,topD),f.point(x,base,inset(base)-.16))
      beam(B,f,[x,base],[x,top-.62],.12,d+.04,brown)
      beam(B,f,[x,top-.67],[t,top+.15],.15,d+.08,buff)
    }
    slab(B,f,t,base,1.45,.13,d+.11,brown,d-.11)
    slab(B,f,t,base+.10,.08,top-base-.43,d+.08,brown,d)
  }
  // Hollow belfry reads through the six cut bays in each face.
  const deck=(h)=>[[21.43,-3.93],[32.56,-3.95],[32.60,8.61],[21.45,8.63]].map(([u,v])=>memorialPoint(u,h,v))
  B.quad('solid',shadow,...deck(35.32));B.quad('solid',shadow,...deck(40.09))
  const apex=[[24.51,-.93],[29.75,-.94],[29.77,5.67],[24.54,5.68]]
  for(let i=0;i<apex.length;i++){
    const f=face(apex[i],apex[(i+1)%4],1,false)
    crest(B,f,58.78,0,f.length,.83,.78)
    collar(B,f,59.55,f.length,.085,.055,iron)
    beam(B,f,[0,58.58],[0,60.12],.085,.045,iron)
  }
}
function apseDetails(B){
  for(const [i,f] of apse.entries()){
    const t=f.length/2
    for(const [h,d,w] of [[1.18,.21,.25],[1.86,.16,.13],[6.30,.21,.18],[6.82,.15,.17],[8.88,.17,.16],[13.33,.29,.22]])collar(B,f,h,f.length,w,d,buff)
    pier(B,f,.25,.78,[[5.86,.5],[10.51,.32],[13.27,.20]])
    if(i===0||i===6)continue
    for(const k of [-1,1]){
      const x=t+k*f.length*.307,w=f.length*.255
      slab(B,f,x,2.38,w,3.42,.084,brown,.0)
      brickPanel(B,f,x,2.48,w-.16,3.20,.10,'brick',0xe8d1c2)
      slab(B,f,x,2.30,w+.15,.13,.14,brown)
      slab(B,f,x,5.71,w+.12,.15,.13,brick)
      brickPanel(B,f,x,9.08,w+.52,4.09,.076,'memorial-diaper',0xfde9dc)
    }
    for(let j=0;j<16;j++)slab(B,f,(j+.5)*f.length/16,6.50,.14,.31,.17,brown)
    // The sandstone speaker reliefs sit inside brick and stone pointed gables.
    // Only the Demosthenes portrait has been identified in the photo record.
    crossGable(B,f,t,13.3,f.length*.84,3.67,.22,brown)
    const p=arch(t,13.20,2.6,2.67,1.02)
    fan(B,'solid',buff,p.map(q=>f.point(...q,.074)),p.map(()=>[0,0]))
    ring(B,f,p,arch(t,13.32,2.36,2.43,.95),.16,.11,brown)
    traceryCircle(B,f,t,14.69,.62,.11,.18,brown)
    if(i===3){
      B.quad('memorial-orator',0xf5e8d6,...[[t-.71,14],[t+.71,14],[t+.71,15.4],[t-.71,15.4]].map(q=>f.point(...q,.17)))
    }
    if(i===3||i===1)fireStair(B,f)
  }
}
function brickPanel(B,f,t,y,w,h,d,mat,tint){
  const p=[[t-w/2,y],[t+w/2,y],[t+w/2,y+h],[t-w/2,y+h]]
  B.quad(mat,tint,...p.map(q=>f.point(...q,d)),...p.map(([x,z])=>[x/3.80,z/3.80]))
}
function fireStair(B,f){
  const t=f.length/2,x0=t-2.65,x1=t+2.65,depth=1.32,col=0x41403c
  function deck(x,y,w){
    slab(B,f,x,y,w,.14,depth,col,.24)
    beam(B,f,[x-w/2,y+1.10],[x+w/2,y+1.10],.070,depth,col)
    for(let j=0;j<6;j++)slab(B,f,x+w*(j/5-.5),y,.034,1.10,depth,col,depth-.034)
    for(const k of [-1,1])beam(B,f,[x+k*w/2,y],[x+k*w/2,y-.66],.065,.26,col)
  }
  function flight(from,to,low,high,n){
    const stride=(to-from)/n,rise=(high-low)/n
    for(let j=0;j<n;j++){
      const x=from+(j+.5)*stride,y=low+j*rise
      slab(B,f,x,y,Math.abs(stride)+.065,.073,depth,col,.31)
      if(!(j%2))slab(B,f,x,y,.034,1.03,depth,col,depth-.034)
    }
    for(const d of [.33,depth]){
      beam(B,f,[from,low-.07],[to,high-.07],.12,d,col)
      beam(B,f,[from,low+1.02],[to,high+1.02],.075,d,col)
    }
  }
  deck(x0,2.23,1.43);deck(x1,5.82,1.42);deck((x0+t)/2,9.20,t-x0+1.40)
  flight(t-.05,x0+.60,.15,2.23,12)
  flight(x0+.60,x1-.60,2.31,5.82,18)
  flight(x1-.60,x0+.60,5.94,9.2,17)
}
// Keep projecting trim in a building-local batch for frustum culling. The
// authoritative footprint stays intact and facade materials share district batches.
export function addMemorialHall(B){
  B.yardFace(null,()=>{
    for(const f of faces)for(const hole of f.holes)windowDetail(B,f,hole)
    naveDetails(B);transeptDetails(B);towerDetails(B);apseDetails(B)
  })
}
