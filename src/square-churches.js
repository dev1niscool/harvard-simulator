// Cambridge's mesh includes both towers and the dormer silhouettes. All
// stations below use those measured faces, in metres along and across each nave.
import {makeYardBatch} from './yard-detail-distance.js'

const limestone=0xc5b9a3,grey=0x98928a,stone=0x726e6c,shade=0x302d31,
  glass=0x364052,lead=0x2b2a2b,brick=0x9d6249,red=0x774633,gold=0xc99a50
const pi=Math.PI,cos=Math.cos,sin=Math.sin
function atelier(T,scene,name,x,z,a,b,cx,cz) {
  const colors=new Map(),shell=makeYardBatch('solid'),fine=makeYardBatch('solid')
  let detail=false
  function emit(color,...points){
    if(!colors.has(color))colors.set(color,new T.Color(color))
    ;(detail?fine:shell).add('always',colors.get(color),points,[])
  }
  // A station's positive depth points outside the wall. Rotating the
  // station lets one moulding wrap the corners of square or polygonal towers.
  function face(u,v,angle=0){
    const r=cos(angle),s=sin(angle)
    return (w,h,d=0)=>{
      const along=u+w*r+d*s,across=v+d*r-w*s
      return [x+a*along-b*across,h,z+b*along+a*across]
    }
  }
  function rect(f,u,y,w,h,d,col){
    emit(col,f(u-w/2,y,d),f(u+w/2,y,d),f(u+w/2,y+h,d),f(u-w/2,y+h,d))
  }
  function box(f,u,y,w,h,d,col,back=0){
    const l=u-w/2,r=u+w/2,t=y+h
    rect(f,u,y,w,h,d,col)
    emit(col,f(l,y,d),f(l,t,d),f(l,t,back),f(l,y,back))
    emit(col,f(r,y,d),f(r,y,back),f(r,t,back),f(r,t,d))
    emit(col,f(l,t,d),f(r,t,d),f(r,t,back),f(l,t,back))
    emit(col,f(l,y,d),f(l,y,back),f(r,y,back),f(r,y,d))
  }
  function stroke(f,x1,y1,x2,y2,w,d,col,depth=0){
    const k=w*.5/Math.hypot(x2-x1,y2-y1),u=k*(y2-y1),v=k*(x1-x2)
    const edge=q=>[f(x1+u,y1+v,q),f(x2+u,y2+v,q),f(x2-u,y2-v,q),f(x1-u,y1-v,q)]
    const p=edge(d)
    emit(col,...p)
    if(depth){
      const q=edge(d-depth)
      for(const j of [0,2])emit(col,p[j],q[j],q[j+1],p[j+1])
    }
  }
  function ring(f,u,y,r,w,d,col,fill=0,n=24){
    const at=(i,t)=>f(u+t*cos(i*2*pi/n),y+t*sin(i*2*pi/n),d)
    for(let i=0;i<n;i++){
      emit(col,at(i,r),at(i+1,r),at(i+1,r-w),at(i,r-w))
      if(fill)emit(fill,at(i,r-w),at(i+1,r-w),f(u,y,d))
    }
  }
  function arch(f,u,low,w,h,d,trim,fill,lining,point=false){
    const r=w/2, rise=Math.min(r*(point?1.62:1),h*.63),spring=low+h-rise
    if(fill)rect(f,u,low,w,spring-low,d,fill)
    const count=w>2.4?16:8
    const p=(i,t,v)=>{
      const theta=pi*i/count
      const q=point?1-Math.abs(cos(theta)):sin(theta)**2
      return f(u+(r+t)*cos(theta),spring+(rise+t)*Math.sqrt(q),v)
    }
    for(let j=0;j<count;j++){
      if(fill)emit(fill,p(j,0,d),p(j+1,0,d),f(u,spring,d))
      if(trim){
        emit(lining,p(j,trim,d+trim),p(j+1,trim,d+trim),p(j+1,0,d+trim),p(j,0,d+trim))
        emit(shade,p(j,0,d+trim),p(j+1,0,d+trim),p(j+1,0,d),p(j,0,d))
      }
    }
    if(trim)for(const s of [-1,1])box(f,u+s*(r+trim/2),low,trim,spring-low,d+trim,lining,d-.05)
  }
  function close(fn){const prior=detail;detail=true;fn();detail=prior}
  function finish(){
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    for(const [batch,limit] of [[shell,260],[fine,86]]){
      const {geometry}=batch.finish(T)
      const mesh=new T.Mesh(geometry,material)
      mesh.castShadow=mesh.receiveShadow=true
      const lod=new T.LOD()
      lod.name=name+(batch===shell?' | masonry':' | tracery')
      lod.position.set(cx,10,cz)
      mesh.position.set(-cx,-10,-cz)
      lod.addLevel(mesh,0);lod.addLevel(new T.Group(),limit,.06)
      scene.add(lod)
    }
  }
  return {face,box,rect,ring,stroke,arch,close,finish,emit}
}

function baptist(B){
  const {face,box,rect,ring,stroke,arch,close,emit}=B
  // Dark rubble courses around the cut-stone dressings. Vary the
  // joint widths deterministically and stop at the surveyed gable rake.
  let seed=3196
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function rubble(f,w,h,top=h){
    close(()=>{
      const shades=[0x615e5b,0x6a6769,0x777574,0x726e6d,0x787574,0x777069]
      for(let y=.06;y<top-.35;){
        const size=.24+random()*.21
        const span=w*.5*(y<h?1:Math.max(0,(top-y-size)/(top-h)))
        for(let u=-span;u<span;){
          const width=Math.min(.55+random()*.69,span-u)
          if(width>.11)rect(f,u+width*.5,y,width-.035,size-.033,.044,shades[Math.floor(random()*6)])
          u+=width
        }
        y+=size
      }
    })
  }
  function pier(f,u,h,d){
    box(f,u,0,.7,h,d,stone)
    for(let i=0;i<3;i++){
      const t=h*i/3
      box(f,u,t,1-i*.13,h/3-.16,d+.45-i*.18,i===0?0x625d58:0x807970)
      box(f,u,t+h/3-.16,1.09-i*.13,.17,d+.54-i*.18,grey)
      close(()=>{for(let j=1;j<h/1.3;j++)rect(f,u,t+j*.43,1-i*.13,.024,d+.458-i*.18,shade)})
    }
  }
  function lancet(f,u,y,w,h,d=.12,color=glass){
    arch(f,u,y,w,h,d,.155,color,grey,true)
    box(f,u,y-.13,w+.45,.14,d+.24,grey)
    close(()=>{
      const top=y+h-w*.74
      for(let k=y+.37;k<top;k+=.52)rect(f,u,k,w,.036,d+.025,lead)
      rect(f,u,y,.043,h-.12,d+.03,lead)
      for(let i=y+.15;i<top-.52;i+=.54)for(const s of [-1,1]){
        stroke(f,u,i,u+s*w*.41,i+.27,.018,d+.035,0x97978a)
        stroke(f,u+s*w*.41,i+.27,u,i+.54,.018,d+.035,0x97978a)
      }
    })
  }
  function gate(f,u,d=0){
    arch(f,u,.47,2.45,4.7,d+.11,.34,shade,grey,true)
    arch(f,u,.52,2.10,4.28,d+.14,.13,0x651728,0x432e2e,true)
    for(let i=0;i<4;i++)box(f,u,i*.128,3.23,.13,d+1.65-i*.33,grey)
    close(()=>{
      for(let i=-6;i<7;i++)rect(f,u+i*.15,.52,.02,i===0?4.2:2.95,d+.16,0x43141e)
      for(const s of [-1,1]){
        rect(f,u+s*.25,1.37,.12,.39,d+.19,lead)
        box(f,u+s*.25,1.45,.048,.22,d+.27,gold,d+.16)
        for(const k of [1.04,2.73])rect(f,u+s*.68,k,.7,.07,d+.17,lead)
      }
    })
  }
  function great(f,east){
    rubble(f,east?12.54:10.8,east?7.32:9.77,east?17.57:20.8)
    const y=east?3.1:6.34,h=east?10.36:10.42,cor=y+h
    arch(f,0,y,6.72,h,.075,.4,shade,grey,true)
    arch(f,0,y+.05,6.39,h-.43,.14,.136,glass,limestone,true)
    box(f,0,y-.32,7.63,.34,.57,grey)
    for(let i=-2;i<=2;i++){
      const u=i*1.269
      arch(f,u,y+.09,1.109,h-3.81,.21,.084,i%2===0?0x525c6a:0x455269,limestone,true)
      close(()=>{
        for(let j=1;j<8;j++)rect(f,u,y+j*.658,1.1,.055,.245,lead)
        for(let j=-1;j<=1;j++)rect(f,u+j*.295,y+.1,.025,5.65,.242,lead)
        if(east){
          ring(f,u,y+5.41,.43,.07,.31,limestone,0x324565,16)
          for(let j=0;j<4;j++)rect(f,u,y+.28+j*.97,.22,.53,.27,[gold,0x5a2831,0x5d7584][(i+j+3)%3])
        }
      })
    }
    for(const [u,v,r] of [[0,2.36,1.32],[-1.83,3.57,.78],[1.83,3.57,.78]]){
      ring(f,u,cor-v,r,.16,.31,limestone,glass)
      ring(f,u,cor-v,r*.68,.06,.34,grey,0x4b5872)
      close(()=>{for(let j=0;j<6;j++)ring(f,u+cos(j*pi/3)*r*.42,cor-v+sin(j*pi/3)*r*.42,r*.248,.04,.362,grey,0,12)})
    }
    const top=east?17.57:20.8
    lancet(f,0,top-3,.64,1.65,.21,shade)
    for(const s of [-1,1]){
      stroke(f,0,top,s*(east?6.39:6),east?7.32:10.42,.26,.29,grey,.39)
      pier(f,s*(east?6.29:5.62),east?8.6:9.7,.39)
    }
    box(f,0,top-.16,.17,.97,.18,limestone,-.21)
    box(f,0,top+.42,.65,.14,.19,limestone,-.22)
  }
  const west=face(-.34,0),south=face(-.73,-49.69,pi)
  great(west,false);great(south,true)
  for(let i=-2;i<=2;i++)lancet(west,i*1.18,2,.79,2.99)
  gate(face(0,-3.02),8.14)
  gate(face(0,-48.66,pi),11.36)
  const annex=face(0,-46.12,pi)
  for(const u of [-11.16,-8.76,8.07,14.86])lancet(annex,u,1.48,1.28,3.84)
  for(const u of [-11.88,-7.81,7.65,15.66])pier(annex,u,6.63,.37)
  // Smoothly tapering eight-sided spire. Chamfers at the belfry carry the
  // ribs up to the measured apex rather than a second roof over the survey.
  for(let i=0;i<4;i++){
    const a=i*pi/2,r=[3.19,-5.8,-3.79,-12.79][i]
    const f=face(i%2?r:-9.2,i%2?-.16:r,a)
    rubble(f,4.79,23.54)
    if(!i)gate(f,0)
    for(const y of [6.14,11.9,16.73,23.18])box(f,0,y,5.16,.18,.29,grey)
    for(const s of [-1,1]){
      pier(f,s*2.16,16.77,.54)
      for(const y of [8.16,17.29])lancet(f,s*.76,y,1.11,y===8.16?3.53:4.65,.13,y<9?glass:0x25262a)
      close(()=>{for(let j=0;j<16;j++)rect(f,s*.76,17.52+j*.205,1.09,.06,.19,stone)})
    }
    const peak=face(-9.18,-.38,a)
    for(const s of [-1,1]){
      const p=peak(s*2.43,23.53,3.55)
      emit(grey,p,peak(s*2.32,23.53,3.57),peak(0,48.95,0))
      stroke(peak,0,24.72,s*2.5,23.5,.15,3.59,grey,.3)
    }
    arch(peak,0,24.93,1.05,2.99,3.24,.14,shade,grey,true)
  }
  for(const sign of [-1,1]){
    const f=face(sign===1?10.1:-11.25,0,sign*pi/2)
    for(let i=0;i<7;i++){
      const u=sign*(5.55+i*4.28)
      lancet(f,u,1.67,1.62,4.58,.15)
      pier(f,u-sign*2.13,6.88,.28)
      if(i<6)lancet(face(sign===1?5.82:-6.96,0,sign*pi/2),u,9.94,.87,2.17)
    }
    box(f,sign*18.63,1.2,29,.19,.27,grey)
    box(f,sign*18.56,7,29.3,.23,.28,stone)
    const cross=face(sign===1?12.76:-16.88,-39.75,sign*pi/2)
    for(let i=-1;i<=1;i++)lancet(cross,i*1.64,1.26,1.27,4.47)
    for(const i of [-1,1])lancet(cross,i*.76,6.27,1,2.13)
    ring(cross,0,8.58,.56,.115,.16,grey,shade)
  }
}

function paul(B){
  const {face,box,rect,ring,stroke,arch,close,emit}=B
  function band(f,u,y,w,d){
    box(f,u,y,w,.18,d,red)
    box(f,u,y+.16,w+.11,.11,d+.065,limestone)
    close(()=>{for(let i=u-w/2+.2;i<u+w/2;i+=.375)rect(f,i,y+.005,.205,.138,d+.01,brick)})
  }
  function crest(f,u,h,d,scale){
    box(f,u,h,.16*scale,1.87*scale,d,0x777365,d-.24)
    box(f,u,h+1.1*scale,.93*scale,.18*scale,d+.04,0x777365,d-.17)
    box(f,u,h-.17,.48*scale,.34*scale,d+.09,grey,d-.26)
  }
  function twin(f,u,y,d){
    arch(f,u,y-.25,1.93,4.8,d,.14,0x633e36,brick)
    for(const s of [-1,1]){
      arch(f,u+s*.401,y,.57,4,d+.04,.103,0x292630,0x99664d)
      close(()=>{
        for(let i=0;i<7;i++)rect(f,u+s*.401,y+.34+i*.51,.57,.035,d+.075,0x766658)
      })
    }
    box(f,u,y-.07,1.92,.13,d+.25,grey)
  }
  function portal(f,u,w,d){
    box(f,u,.51,w,4.41,d,shade)
    for(const s of [-1,1]){
      const x=u+s*w*.215
      rect(f,x,.53,w*.414,3.69,d+.018,0x4b3025)
      box(f,u+s*(w/2+.19),.53,.32,4.53,d+.54,0xa98d6c)
      close(()=>{
        for(let j=0;j<4;j++){
          rect(f,x,.74+j*.83,w*.341,.721,d+.039,0x6d4531)
          rect(f,x,.81+j*.83,w*.293,.589,d+.052,0x46302a)
        }
        box(f,u+s*.12,1.42,.055,.46,d+.18,gold,d+.04)
      })
    }
    box(f,u,4.75,w+.88,.26,d+.61,limestone)
    box(f,u,4.41,w,.19,d+.41,0x81654c)
  }
  // Bow Street. The rose sits in a field of tall blind round arches.
  const front=face(.45,-1.45,pi)
  for(let i=-7;i<=7;i++){
    const u=i*.875,top=24.25-Math.abs(i)*.39
    arch(front,u,6.99,.732,top-6.99,.155,.06,0x714f40,0x9a7056)
    box(front,u+.43,7,.122,top-7.3,.319,brick,.1)
  }
  for(const s of [-1,1]){
    box(front,s*6.78,0,1.79,22.2,.47,0x905642)
    box(front,s*6.78,.6,1.89,.19,.61,grey)
    for(let j=0;j<3;j++)box(front,s*6.78,21.83+j*.18,1.96+j*.19,.19,.53+j*.11,brick)
    stroke(front,0,25.68,s*6.92,22.21,.295,.43,brick,.66)
    stroke(front,0,25.83,s*6.92,22.37,.119,.49,limestone,.68)
    close(()=>{for(let i=0;i<20;i++)box(front,s*(i*.309+.12),25.17-i*.155,.138,.32,.37,red,.08)})
  }
  crest(front,0,25.72,.34,1)
  const ry=15.6
  ring(front,0,ry,3.95,.24,.364,red,shade,48)
  ring(front,0,ry,3.75,.23,.506,limestone,0x2c3745,48)
  ring(front,0,ry,3.44,.13,.56,0x827461,0,48)
  ring(front,0,ry,2.61,.16,.594,0x947a5b,0,48)
  ring(front,0,ry,.79,.18,.62,limestone,0x3f534e)
  for(let i=0;i<16;i++){
    const q=i*pi/8,dx=cos(q),dy=sin(q)
    stroke(front,.66*dx,ry+.66*dy,2.56*dx,ry+2.56*dy,.11,.62,0xae9b77,.126)
    ring(front,2.96*dx,ry+2.96*dy,.359,.082,.61,0xb09e7f,0x43525c,12)
    const a=q+pi/16
    close(()=>{
      ring(front,2.11*cos(a),ry+2.11*sin(a),.404,.091,.65,limestone,i%2?0x5b4a4e:0x374956,12)
      ring(front,3.646*dx,ry+3.646*dy,.092,.04,.657,0x89725b,shade,8)
    })
  }
  // A deep central archivolt and two recessed lateral doorways.
  for(let i=0;i<4;i++)box(front,0,i*.135,11.84,.138,3.56-.38*i,grey,-.42)
  portal(front,0,3.46,.47)
  arch(front,0,4.96,4.23,2.16,.57,.41,0x66513c,limestone)
  arch(front,0,4.92,3.3,1.69,.603,.19,0x362929,0x9a7350)
  for(const s of [-1,1]){
    portal(front,s*4.45,1.98,.19)
    box(front,s*4.69,5.01,4.05,1.17,1.0,0x985f41)
    band(front,s*4.68,6.1,4.42,1.23)
    box(front,s*2.43,.57,.626,4.54,1.58,limestone,.65)
    for(const y of [.64,4.62,4.94])box(front,s*2.43,y,.949,.23,1.71,limestone,.53)
    emit(0x985d43,front(0,8.73,1.38),front(s*3.02,7.03,1.38),front(s*3,5,1.38),front(0,5,1.38))
    stroke(front,0,8.84,s*3.39,6.95,.24,1.95,limestone,2.15)
    emit(0x555554,front(0,8.97,1.95),front(s*3.39,7.08,1.95),front(s*3.39,7.08,0),front(0,8.97,0))
  }
  arch(front,0,4.98,4.41,2.37,1.394,.377,0x47342c,limestone)
  arch(front,0,4.97,3.49,1.91,1.41,.18,0x775941,0xb39064)
  ring(front,0,5.91,.579,.145,1.51,0xc1a478,0x795939)
  for(const s of [-1,1]){
    const aisle=face(.45+s*9.64,-.32,pi)
    band(aisle,0,1.47,4.43,.28);band(aisle,0,8.87,4.55,.28)
    arch(aisle,0,3.85,.42,1.97,.149,.16,shade,brick)
    const high=face(s===1?7.98:-7.47,0,s*pi/2)
    band(high,-19*s,20.18,38,.52)
    for(let i=0;i<10;i++)twin(high,-s*(2.14+i*3.79),14.49,.421)
    const low=face(s===1?12.23:-11.14,0,s*pi/2)
    for(let i=0;i<5;i++){
      const u=-s*(2.37+i*4.27)
      arch(low,u,3.12,1.39,4.99,.152,.28,shade,0xa36b4c)
      arch(low,u,3.25,1.04,4.41,.192,.11,glass,red)
      rect(low,u,3.28,.059,4.39,.29,grey)
      close(()=>{for(let j=0;j<7;j++)rect(low,u,3.72+j*.463,1.09,.041,.31,lead)})
    }
    band(low,-s*11.21,1.41,22.54,.32);band(low,-s*11.21,10,22.56,.29)
    const stack=face(.1+s*6.25,39.86)
    for(let i=0;i<4;i++){
      const f=face(.1+s*6.25+1.29*sin(i*pi/2),39.86+1.32*cos(i*pi/2),i*pi/2)
      band(f,0,25.45,2.57,.12)
      for(let j=-1;j<=1;j++)arch(f,j*.643,26.04,.44,1.38,.074,.113,lead,brick)
      band(f,0,28.14,2.84,.24)
    }
    box(stack,0,17.02,.56,5.18,1.34,red,1.21)
    const rear=face(.2+s*10.94,45.51)
    band(rear,0,1.2,9.64,.24)
    for(let i=-1;i<=1;i++)arch(rear,2.19*i,2.37,1.18,3.31,.15,.21,glass,brick)
    band(rear,0,6.89,9.74,.34)
  }
  const rear=face(.1,39.26)
  for(let i=-1;i<=1;i++)twin(rear,i*2.42,13.64,.155)
  band(rear,0,12.65,10.13,.19)
  band(rear,0,21.82,10.39,.22)
  const rectory=face(26.19,30.02)
  portal(rectory,0,2.38,.17)
  gateToCourt(B)
  campanile(B)
}

function campanile({face,box,rect,ring,stroke,arch,close}){
  const cx=-13.18,cz=25.22
  for(let i=0;i<4;i++){
    const a=i*pi/2,f=face(cx+2.672*sin(a),cz+2.672*cos(a),a)
    for(const y of [28.6,29.94,36.27,38.94,39.42]){
      const d=y<38?.18:y-38.72
      box(f,0,y,5.47+d,.178,d,0x744433)
    }
    arch(f,0,29.38,2.27,7.21,.136,.22,lead,red)
    for(let j=-1;j<=1;j++){
      arch(f,j*.768,29.69,.604,6.51,.19,.054,0x1f1d20,0xb39870)
      box(f,j*.776-.37,29.57,.101,6.28,.31,grey,.22)
    }
    box(f,0,29.12,2.85,.19,.76,lead)
    box(f,0,29.97,2.81,.073,.76,lead,.71)
    for(let j=-5;j<=5;j++){
      box(f,j*.262,29.3,.034,.7,.754,lead,.7)
      const u=j*.465
      box(f,u,38.87,.202,.82,.595,0x8b674c)
      close(()=>{
        for(let k=0;k<4;k++)if(Math.abs(j)>2||k>=1)stroke(f,u-.198,36.82+k*.456,u+.195,37.23+k*.456,.085,.149,limestone)
      })
    }
    // Black clock faces with an open gilt chapter ring.
    ring(f,0,25.56,1.45,.1,.19,0x4c4946,lead,32)
    ring(f,0,25.56,1.15,.045,.213,0xa47f49,0,32)
    for(let j=0;j<12;j++){
      const x=sin(j*pi/6),y=cos(j*pi/6)
      stroke(f,x*.91,25.56+y*.91,x*1.26,25.56+y*1.26,.081,.236,gold)
    }
    stroke(f,0,25.56,-.53,26.32,.129,.262,gold)
    stroke(f,0,25.56,1.01,26.19,.103,.267,0xf0be5d)
    arch(f,0,21.84,.271,1.69,.12,.091,shade,brick)
    for(let j=0;j<7;j++)for(const s of [-1,1])rect(f,s*1.37,3.94+j*3,.173,.23,.15,lead)
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4,f=face(cx+3.11*sin(a),cz+3.11*cos(a),a)
    arch(f,0,42.67,1.79,4.93,.145,.181,lead,red)
    for(const s of [-1,1]){
      arch(f,.419*s,42.72,.651,4.61,.177,.089,0x201e1e,0x966f51)
      rect(f,s*.332,41.55,.29,.477,.16,shade)
    }
    box(f,0,42.4,2.54,.151,.295,grey)
    box(f,0,48.25,2.92,.325,.401,0x4d4440)
    for(let k=-2;k<=2;k++)rect(f,k*.446,47.9,.174,.365,.244,grey)
  }
  const top=face(cx,cz)
  box(top,0,50.57,.099,2.74,.044,lead,-.044)
  box(top,0,52.27,1.5,.087,.057,lead,-.057)
  box(top,0,50.72,.43,.46,.22,gold,-.22)
}

// Catholic Center and Choir School on the same parcel. The address-point
// record and the photographed street face lie on different survey objects.
function gateToCourt({face,rect,box,ring,stroke,close,emit}){
  function windows(f,n,span,exterior=false){
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*span/n
      for(let j=0;j<3;j++){
        const y=1.16+j*4.1,w=j&&exterior?1.91:1.61,h=j&&exterior?3.76:2.49
        box(f,u,y,w,h,.33,lead)
        for(const s of [-1,1])rect(f,u+s*w*.232,y+.084,w*.424,h-.169,.351,j%2===1?0x56616a:0x454851)
        rect(f,u,y+h*.69,w,.093,.37,lead)
        box(f,u,y-.127,w+.24,.137,.44,grey)
        if(j&&exterior)for(const s of [-1,1])box(f,u+s*(w*.5+.181),y-.22,.23,h+.33,.54,limestone)
        close(()=>{for(const s of [-1,1])rect(f,u+s*w*.25,y+.13,.03,h-.35,.36,0x797978)})
      }
    }
    box(f,0,4.63,span,.135,.465,red)
    box(f,0,12.82,span,.24,.57,grey)
  }
  windows(face(38.02,-2.62,pi-.054),5,19.28,true)
  windows(face(28.25,11.56,-pi/2-.012),7,29.15)
  windows(face(31.73,26.5),2,7.39)
  windows(face(34.83,35.64,-pi/2),4,18.12)
  windows(face(56.41,44.82),3,10.16)
  windows(face(43.04,45.22),4,15.98,true)
  const f=face(38.82,45.27)
  box(f,0,4.94,7.66,8.31,.651,0xb9ab96)
  for(const s of [-1,1]){
    box(f,s*3.62,4.91,.258,8.52,.81,limestone)
    stroke(f,0,15.32,s*3.97,13.2,.25,.79,limestone,1.16)
    stroke(f,0,15.01,s*3.58,13.07,.114,.823,grey)
    box(f,s*3.32,13,.827,.222,.79,limestone)
  }
  emit(0xb3a087,f(-3.84,13,.65),f(3.84,13,.65),f(0,15.24,.65))
  box(f,0,13,7.83,.18,.762,grey)
  box(f,0,8.5,3.17,3.13,.78,0xe1d8be)
  ring(f,0,10.08,1.14,.086,.813,grey,0xf1e6cd,32)
  rect(f,0,9.78,1.39,.976,.823,0x862332)
  for(let i=-1;i<=1;i++)rect(f,i*.414,10.13,.297,.223,.841,limestone)
  stroke(f,-.65,9.83,0,9.39,.109,.841,0x862332)
  stroke(f,.65,9.83,0,9.39,.109,.841,0x862332)
  const gate=face(24.9,38.3)
  for(const s of [-1,1]){
    box(gate,8.45*s,0,.67,3.97,.29,brick,-.29)
    box(gate,8.45*s,3.95,.83,.167,.421,limestone,-.421)
    box(gate,s*5.01,0,6.17,.59,.214,red,-.214)
  }
  for(let i=0;i<66;i++){
    const u=(i-32.5)*.247
    box(gate,u,0,.033,2.78+.53*cos(u*.195),.024,lead,-.025)
  }
  for(const y of [.62,2.46,2.67])box(gate,0,y,16.56,.064,.058,lead,-.058)
}

export function addSquareChurches(T,scene,world){
  const churches=[
    ['408-5','Old Cambridge Baptist Church',239.195,-96.655,-.832,-.554,227,-74,baptist],
    ['439-6','St. Paul Church and Catholic Center',114,-48,.906,.423,118,-20,paul]
  ]
  for(const [id,name,x,z,a,b,cx,cz,build] of churches){
    if(!world.buildings.some(o=>o.id===id))continue
    const B=atelier(T,scene,name,x,z,a,b,cx,cz)
    build(B)
    B.finish()
  }
}
