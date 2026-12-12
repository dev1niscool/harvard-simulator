// An interpretation of the Castle's upper room. The gable stations and
// widening plan come from the exterior model. The timber interior and brass
// plates refer to Renée Loth's April 2023 Globe account. Early photographs
// in Architecture p. 60 and The Brickbuilder, plate 43 show the pointed
// chimney arch and splayed opening. The art and glass are original designs.
// The National Register nomination describes Wheelwright’s perspective
// trick. Over the sixty feet of the hall, span, pitch, timber arches and
// chandelier diameters all grow in the same direction.
const start=6.832,end=25.12,floor=4.6,eaves=6.51
const ridge=x=>9.23+(x-start)*.045
const half=x=>2.13+.053*x
const tau=Math.PI*2
const oak=0x714225,dark=0x432819,chestnut=0x946039,ebony=0x30211a,iron=0x373333
const brass=0xb78640,gold=0xe2b363,burnished=0x83552c,wax=0xf7e7ba,linen=0xd0b480
const rock=0xac987d,red=0x8b2924
const wood=[0xa16b46,0x925d39,0x995f3d,0x986843,0x885638]
const glass=[0x306f87,0x264768,0x692938,0xcf9c47,0x4a8086,0x9eb3af,0x2e5563,0x6d2934]
const sides=[-1,1]
const dormers=[[9.1,.73,8.30],[13.05,.79,8.32],[17.04,.79,8.35],[22.5,1.13,8.78]]
const trusses=[7.88,10.92,15.03,19.25]
const side=(x,y,s,offset=0)=>[x,y,s*(half(x)-offset)]
const roof=(x,y,s)=>[x,y,s*half(x)*(ridge(x)-y)/(ridge(x)-eaves)]

function floorboards(B){
  const at=(x,u)=>[x,floor,half(x)*u]
  B.quad(at(start,-1),at(start,1),at(end,1),at(end,-1),ebony,'wood')
  B.barrier(at(start,-1),at(start,1),at(end,1),at(end,-1))
  // Butt joints alternate along the tapered hall. The dark subfloor is
  // exposed only inside the joints.
  for(let j=0;j<32;j++){
    const u=j/16-1+.001,v=(j+1)/16-1-.001
    const p=(x,t)=>[x,floor+.006,t*half(x)]
    for(let x=start;x<end;){
      const b=Math.min(end,x+(x===start?1.64+j*1.37%3.1:4.135))
      if(b-x>.012)B.quad(p(x,u),p(x,v),p(b-.005,v),p(b-.005,u),wood[(j*7+Math.ceil(x))%5],'wood')
      x=b
    }
  }
  for(const sign of sides){
    const a=start+.18,b=end-.19
    B.beam(side(a,4.614,sign,.17),side(b,4.614,sign,.17),.035,.28,oak)
  }
  // Narrow crimson wool runner with checked borders beneath the trestle.
  B.box(16.76,4.616,0,12.7,.016,3.04,0x7e342d,'rug')
  for(const s of sides){
    for(const [z,w,c] of [[1.49,.03,linen],[1.38,.126,0x213d42],[1.26,.018,linen]])
      B.box(16.76,4.626,z*s,12.61,.006,w,c,'rug')
    for(let i=0;i<42;i++){
      const x=10.6+i*.301,z=s*1.38
      B.quad([x-.066,4.631,z],[x,4.631,z+.052],[x+.066,4.631,z],[x,4.631,z-.052],0xc39951,'rug')
    }
  }
}

function casement(B,x,s,w,top){
  const lo=x-w,hi=x+w,bottom=w>1?5.24:6.55
  const p=(a,y,d=.046)=>side(a,y,s,d)
  // A recess through the sloping ceiling, with deep paneled cheeks.
  B.quad(p(lo,eaves),p(hi,eaves),p(hi,top),p(lo,top),ebony,'wood')
  B.quad(roof(lo,top,s),roof(hi,top,s),p(hi,top),p(lo,top),oak,'wood')
  for(const a of [lo,hi]){
    B.tri(p(a,eaves),p(a,top),roof(a,top,s),0x5c3f2a,'wood')
    B.beam(p(a,eaves,.10),roof(a,top,s),.083,.112,dark)
    B.beam(p(a,top-.06),roof(a,top-.06,s),.10,.12,chestnut)
    B.beam(p(a,bottom-.08,.11),p(a,top,.11),.131,.124,chestnut)
  }
  B.beam(p(lo,bottom-.035,.145),p(hi,bottom-.035,.145),.09,.27,chestnut)
  B.beam(p(lo,top-.07,.15),p(hi,top-.07,.15),.13,.16,oak)
  // Jewel-coloured, leaded lozenges and alternating ruby/sapphire borders.
  const cols=w>1?9:6,rows=w>1?12:8
  const dx=(2*w-.19)/cols,dy=(top-bottom-.21)/rows
  for(let i=0;i<cols;i++){
    for(let j=0;j<rows;j++){
      const X=lo+.095+i*dx,Y=bottom+.08+j*dy
      const band=i===0||i===cols-1||j===0||j===rows-1
      const idx=(i*3+j*7+Math.round(x)+s)%8
      const base=band?(idx%2?0xae722c:0x861f25):glass[idx%3===0?6:1]
      const c=band?(idx%2?0xffcc68:0xcf8541):glass[idx]
      const corner=(a,b,d)=>p(X+a*dx,Y+b*dy,.061+d)
      B.quad(corner(.025,.019,0),corner(.975,.019,0),corner(.975,.981,0),corner(.025,.981,0),base,'glass')
      B.quad(corner(.5,.062,.009),corner(.937,.5,.009),corner(.5,.938,.009),corner(.063,.5,.009),c,'glass')
    }
  }
  for(let j=1;j<=2;j++){
    const X=lo+.095+j*cols*dx/3
    B.beam(p(X,bottom,.112),p(X,top-.028,.112),.064,.112,dark)
  }
  for(let j=2;j<rows;j+=3){
    const y=bottom+.08+j*dy
    B.beam(p(lo,y,.114),p(hi,y,.114),.031,.044,iron,'metal')
  }
  // Distinct wheel and eight-pointed star at the head of each lancet.
  const y=bottom+(top-bottom)*.62,r=w*.385
  const petal=(i,m,d)=>p(x+r*m*Math.sin(tau*i/16),y+r*m*Math.cos(tau*i/16),d)
  for(let i=0;i<16;i++){
    B.tri(p(x,y,.155),petal(i,1,.155),petal(i+1,1,.155),i%2?0x173844:0x4f2033,'glass')
    B.tri(p(x,y,.16),petal(i,i%2?.4:.92,.16),petal(i+1,i%2?.92:.4,.16),i%2?0xffdc82:0xd29639,'glass')
    B.quad(petal(i,1,.16),petal(i,1.085,.16),petal(i+1,1.085,.16),petal(i+1,1,.16),brass,'metal')
  }
}

function walls(B){
  for(const s of sides){
    const P=(x,y,d=0)=>side(x,y,s,d)
    B.barrier(P(start,floor),P(end,floor),P(end,eaves),P(start,eaves))
    B.barrier(roof(start,eaves,s),roof(end,eaves,s),roof(end,ridge(end),s),roof(start,ridge(start),s))
    const granite=[0x91816e,0xa18e79,0x907a62,0x8f8375,0xa59785,0xa3937d,0x958978]
    B.quad(P(start,floor),P(end,floor),P(end,eaves),P(start,eaves),0x554535,'stone')
    for(let j=0;j<8;j++){
      const y=floor+j*.233
      for(let a=start;a<end;){
        const n=Math.round((a-start)*3.5)+j*17+s+9
        const b=Math.min(end,a+.37+(n*37%9)*.043)
        if(b-a>.02){
          const l=a+.006,r=b-.006,d=.028+.004*(n%5)
          const lo=y+.005,h=y+.227
          B.quad(P(l,lo,d),P(r,lo,d),P(r,h,d),P(l,h,d),granite[n%7],'stone')
          B.quad(P(l,h,d),P(r,h,d),P(r,h+.006,.021),P(l,h+.006,.021),0xc3ae91,'stone')
        }
        a=b
      }
    }
    for(const [a,b] of [[start,21.37],[23.63,end]]){
      B.beam(P(a,eaves-.105,.085),P(b,eaves-.105,.085),.167,.155,dark)
      B.beam(P(a,eaves-.19,.104),P(b,eaves-.19,.104),.05,.171,chestnut)
    }
    B.beam(P(start,4.70,.08),P(end,4.70,.08),.164,.115,oak)
    let a=start
    const vault=(l,r,y)=>{
      B.quad(roof(l,y,s),roof(r,y,s),roof(r,ridge(r),s),roof(l,ridge(l),s),0x563927,'wood')
      const n=Math.max(1,Math.round((r-l)/.53))
      for(let j=0;j<=n;j++){
        const x=l+(r-l)*j/n
        if(j<n||r===end)B.beam(roof(x,y,s),roof(x,ridge(x),s),.061,.082,0x755134)
      }
      for(const line of [7.20,8.64,9.36])if(line>y+.1&&line<ridge(l)-.2){
        B.beam(roof(l,line,s),roof(r,line,s),.152,.177,oak)
      }
    }
    for(const [x,w,h] of dormers){
      vault(a,x-w,eaves)
      vault(x-w,x+w,h)
      casement(B,x,s,w,h)
      a=x+w
    }
    vault(a,end,eaves)
  }
  B.beam([start,ridge(start)-.11,0],[end,ridge(end)-.11,0],.27,.29,dark)
  // Passage and upper gallery share the centre line of the western gable.
  for(const x of [start,end]){
    const w=half(x),go=x===start
    const wall=(a,b,y,h)=>{
      if(b<=a)return
      B.quad([x,y,a],[x,y,b],[x,h,b],[x,h,a],0xa4947c,'stone')
      B.barrier([x,y,a],[x,y,b],[x,h,b],[x,h,a])
    }
    const cap=[[x,eaves,-w],[x,ridge(x),0],[x,eaves,w]]
    if(go){
      const t=w*(ridge(x)-7.03)/(ridge(x)-eaves)
      wall(-w,-.79,floor,eaves)
      wall(.79,w,floor,eaves)
      for(const s of sides){
        const q=[[x,eaves,.79*s],[x,eaves,w*s],[x,7.03,t*s],[x,7.03,.79*s]]
        B.quad(...q,oak,'wood')
        B.barrier(...q)
      }
      wall(-t,t,7.03,7.22)
      for(const s of sides){
        const cheek=[[x,7.22,s*.85],roof(x,7.22,s),roof(x,8.30,s),[x,8.30,s*.85]]
        // Separate the hall trim from the plaster on the Ibis side.
        B.quad(...cheek.map(([u,y,z])=>[u+.013,y,z]),0x74472d,'wood')
        B.barrier(...cheek)
        B.box(x+.044,7.773,s*.923,.098,1.126,.139,dark,'wood')
      }
      for(const s of sides){
        B.box(x+.065,5.82,.875*s,.13,2.44,.17,dark,'wood')
        B.box(x+.087,6.054,.875*s,.155,.096,.182,brass,'metal')
        for(let i=0;i<3;i++){
          const z=s*(1.201+i*.464)
          B.box(x+.018,5.44,z,.048,1.47,.437,chestnut,'wood')
          B.box(x+.042,5.44,z,.043,1.35,.339,oak,'wood')
        }
        B.box(x+.06,6.37,s*1.62,.15,.17,1.32,dark,'wood')
      }
      B.box(x+.079,7.124,0,.17,.18,1.96,oak,'wood')
      B.box(x+.081,7.23,0,.19,.04,2.04,chestnut,'wood')
      continue
    }else wall(-w,w,floor,eaves)
    B.tri(...cap,0x593720,'wood')
    B.barrier(cap[0],cap[1],cap[2],cap[0])
  }
}

function truss(B,x){
  const w=half(x),rise=ridge(x)-7.19,scale=w/2.9
  for(const s of sides){
    const p=(h,a)=>[x,h,s*a]
    B.beam(p(4.62,w-.159),p(6.24,w-.159),.236,.227,dark)
    for(const [y,h,d,c] of [[4.82,.32,.32,oak],[5.02,.068,.37,chestnut],[5.987,.076,.3,chestnut],[6.113,.19,.336,oak]]){
      B.box(x,y,s*(w-.167),d,h,d,c,'wood')
    }
    const arc=(t,offset=0)=>p(6.192+rise*t*(1.79-.79*t)+offset,(w-.22)*(1-t))
    const web=t=>p(6.43+t*(ridge(x)-6.63),(w-.15)*(1-t))
    B.beam(web(0),web(1),.172,.162,dark)
    for(let j=0;j<10;j++){
      const a=j/10,b=(j+1)/10
      B.beam(arc(a),arc(b),.19*scale,.174*scale,dark)
      B.beam(arc(a,-.115),arc(b,-.115),.209*scale,.053*scale,chestnut)
      B.beam(arc(a,-.153),arc(b,-.153),.148*scale,.041*scale,ebony)
      if(j%3===0){
        B.beam(arc(a),web(a),.12,.129,oak)
        for(const d of sides){
          const [,y,z]=arc(a)
          B.rod([x+d*.086*scale,y,z],[x+d*.123*scale,y,z],.031,brass,'metal',.019,6)
        }
      }
    }
    B.beam(arc(.37),web(.75),.114,.123,oak)
    B.beam(arc(.84),web(1),.098,.117,chestnut)
  }
  B.beam([x,ridge(x)-1.02,0],[x,ridge(x)-.02,0],.146,.15,oak)
  B.box(x,ridge(x)-.987,0,.235,.244,.25,chestnut,'wood')
  B.rod([x,ridge(x)-1.201,0],[x,ridge(x)-1.05,0],.013,brass,'metal',.11,6)
}

function taper(B,x,y,z,h,r=.032){
  const tip=y+h,s=r*1.01
  B.rod([x,y,z],[x,tip,z],r,wax,'plain',r*.87,7)
  B.rod([x,tip-.01,z],[x+.004,tip+.042,z],.006,ebony,'plain',.004,4)
  B.rod([x,tip+.015,z],[x+.006,tip+.06,z],s*.33,0xff8e29,'emit',s,6)
  B.rod([x+.006,tip+.06,z],[x-.011,tip+.148,z+.008],s,0xffeabd,'emit',.001,6)
  B.glow(x,tip+.061,z,.28+r*2,0xffb64b)
}

function chandelier(B,x,k){
  // Turned brass baluster, pendant finial, two collars and eight scrolled
  // arms. The chain hangs clear of the truss behind each fixture.
  const scale=.70+k*.126,y=7.33+k*.195
  const stem=(h,r,h2,r2,c=brass)=>B.rod([x,y+h*scale,0],[x,y+h2*scale,0],r*scale,c,'metal',r2*scale,10)
  B.rod([x,y+.7*scale,0],[x,ridge(x),0],.016,burnished,'metal',.016,6)
  const profile=[[-.30,.018],[-.21,.072],[-.17,.042],[-.115,.139],[.04,.172],[.135,.076],[.22,.109],[.26,.056],[.53,.043],[.58,.116],[.625,.083],[.71,.032],[.82,.065]]
  for(let i=1;i<profile.length;i++)stem(...profile[i-1],...profile[i],i%4?brass:gold)
  for(let j=0;j<8;j++){
    const a=tau*(j+.5)/8
    const tip=(r,h)=>[x+Math.cos(a)*scale*r,y+h*scale,Math.sin(a)*scale*r]
    const turns=[[.055,.253],[.192,.215],[.32,.031],[.485,-.032],[.575,.022],[.623,.171]]
    for(let i=1;i<turns.length;i++)B.rod(tip(...turns[i-1]),tip(...turns[i]),.023*scale,brass,'metal',.019*scale,5)
    B.rod(tip(.623,.14),tip(.623,.197),.023*scale,gold,'metal',.117*scale,8)
    B.rod(tip(.623,.197),tip(.623,.277),.055*scale,brass,'metal',.046*scale,7)
    const [X,Y,Z]=tip(.623,.26)
    taper(B,X,Y,Z,scale*(.245+(j%3)*.026),.031*scale)
  }
  B.light(x,y+.23,0,4.66+k*.31,.825,0xffc17a)
}

function highChair(B,x,s){
  const z=1.066*s,back=z+s*.245
  B.box(x,4.962,z,.51,.085,.538,oak,'wood')
  B.box(x,5.014,z,.474,.064,.499,red,'rug')
  B.solid(x,4.822,z,.51,.444,.538)
  B.solid(x,5.427,back,.506,1.546,.069)
  for(const k of sides){
    const u=x+k*.222
    B.rod([u,4.62,z-s*.246],[u,4.96,z-s*.221],.027,dark,'wood',.046,6)
    B.rod([u,4.62,back],[u,6.25,back],.036,oak,'wood',.032,6)
    B.rod([u,6.207,back],[u,6.286,back],.046,brass,'metal',.071,6)
    B.rod([u,6.286,back],[u,6.404,back],.071,gold,'metal',.011,6)
    B.box(u,4.748,z,.047,.048,.511,dark,'wood')
    B.beam([u,6.159,back],[x,6.311,back],.084,.075,chestnut)
    B.box(u,5.096,back,.083,.055,.082,brass,'metal')
  }
  B.box(x,5.771,back,.425,.854,.068,dark,'wood')
  B.box(x,5.772,back-s*.021,.356,.735,.061,red,'rug')
  B.box(x,5.772,back+s*.034,.339,.726,.037,oak,'wood')
  for(const k of [-1,0,1])B.box(x+k*.114,5.787,back+s*.052,.037,.67,.03,chestnut,'wood')
  B.rod([x,6.171,back-.056],[x,6.171,back+.055],.055,brass,'metal',.055,8)
}

function refectory(B){
  const x=16.48,y=5.23,w=1.37,L=9.82
  B.box(x,y-.069,0,L,.124,w,oak,'wood')
  B.solid(x,4.922,0,L,.622,w)
  for(let i=0;i<6;i++)B.box(x,y-.012,w*((i+.5)/6-.5),L-.018,.033,w/6-.006,wood[(i*3)%5],'wood')
  for(const X of [x-L/2+.21,x+L/2-.21])B.box(X,y-.056,0,.074,.128,w+.028,dark,'wood')
  B.box(x,4.829,0,L-.68,.117,.103,dark,'wood')
  for(const X of [12.16,14.97,17.98,20.79]){
    B.box(X,4.712,0,.195,.149,1.18,dark,'wood')
    B.box(X,5.065,0,.205,.156,1.26,oak,'wood')
    for(const s of sides){
      B.beam([X,4.735,s*.495],[X,5.06,-s*.493],.14,.153,chestnut)
      B.rod([X-.108,4.745,s*.482],[X+.108,4.745,s*.482],.037,brass,'metal')
    }
  }
  for(const s of sides)for(let i=0;i<6;i++)highChair(B,12.512+i*1.568,s)
  // A shallow oak trestle at each end also gives a step onto the table.
  for(const X of [11.326,21.638]){
    B.box(X,4.904,0,.471,.088,.925,chestnut,'wood')
    for(const s of sides)B.box(X,4.736,s*.361,.379,.251,.077,oak,'wood')
    B.solid(X,4.785,0,.47,.322,.916)
  }
  // Bound issues and loose pages along the rim of the table.
  for(const s of sides){
    for(let i=0;i<3;i++){
      const X=x+s*(1.16+i*.41),Z=.452*s,theta=s*i*.107
      B.box(X,y+.012,Z,.291,.008,.336,linen,'plain',theta)
      for(let j=0;j<5;j++){
        const dz=(j-2)*.043
        B.box(X+dz*Math.sin(theta),y+.018,Z+dz*Math.cos(theta),j===0?.111:.183,.003,.009,ebony,'plain',theta)
      }
    }
  }
  B.box(x,4.639,0,L-.174,.014,1.486,0x3d1a13,'rug')
  for(const s of sides)B.box(x,4.636,s*.785,L-.18,.009,.098,0x58231f,'rug')
  // Leave the middle of the long table clear to walk along. The books,
  // pewter cups and small pools of candlelight are placed on its edges.
  for(const s of sides){
    const X=x+s*3.68,z=s*.487
    B.rod([X,y,z],[X,y+.034,z],.168,burnished,'metal',.123,12)
    B.rod([X,y+.03,z],[X,y+.233,z],.09,brass,'metal',.032)
    for(let j=-1;j<=1;j++){
      const Z=z+.10*j,base=y+.29-.087*Math.abs(j)
      B.rod([X,y+.145,z],[X+j*.145,base,Z],.015,brass,'metal')
      B.rod([X+j*.145,base,Z],[X+j*.145,base+.05,Z],.03,gold,'metal',.063)
      taper(B,X+j*.145,base+.05,Z,.267)
    }
    B.light(X,y+.58,z,2.58,.72,0xffab54)
    const book=x+s*2.86
    for(let j=0;j<3;j++){
      const by=y+.038+.068*j,yaw=(.16-j*.177)*s
      B.box(book,by,z,.407,.064,.256,j%2?0x3f634b:red,'wood',yaw)
      B.box(book,by,z,.394,.04,.261,linen,'plain',yaw)
      B.box(book,by+.033,z,.32,.004,.174,brass,'metal',yaw)
    }
    for(let j=0;j<3;j++){
      const u=x+s*(.4+j*.984),v=-s*.529
      B.rod([u,y+.01,v],[u,y+.034,v],.091,brass,'metal',.057)
      B.rod([u,y+.03,v],[u,y+.184,v],.057,0x958473,'metal',.084)
      B.rod([u,y+.184,v],[u,y+.193,v],.07,ebony,'plain')
    }
  }
}

function chimneyArch(B){
  const x=21.08,w=half(x)
  const tones=[0xb75238,0x904732,0xb96546,0x93422e,0xb05940,0xa24a34]
  // A pointed arch built from two courses of individual wedge bricks.
  // Each voussoir turns the corner to form the deep, shadowed soffit.
  for(const s of sides){
    B.box(x,5.29,s*(w-.435),.56,1.36,.84,0x9d513c,'brick')
    B.solid(x,5.30,s*(w-.435),.56,1.4,.84)
    B.box(x,4.747,s*(w-.435),.68,.22,.92,rock,'stone')
    B.box(x,5.974,s*(w-.435),.68,.154,.94,rock,'stone')
    B.box(x,6.061,s*(w-.435),.71,.057,1,0xdcbb8b,'stone')
    const arc=(t,d=0,r=0)=>{
      const y=6.064+(2.237+r)*t*(1.56-.56*t)
      return [x+d,y,s*(w-.845+r)*(1-t)]
    }
    for(let i=0;i<17;i++){
      const a=i/17,b=(i+1)/17,c=tones[(i+3*s+6)%6]
      const q=[arc(a,-.292),arc(b,-.292),arc(b,.292),arc(a,.292)]
      B.quad(...q,tones[(i+2)%6],'stone')
      B.barrier(...q)
      for(const f of [-.29,.29]){
        B.quad(arc(a,f),arc(b,f),arc(b,f,.415),arc(a,f,.415),rock,'stone')
        const d=f*1.025
        for(let row=0;row<3;row++){
          const r=.009+row*.136
          B.quad(arc(a+.002,d,r),arc(b-.002,d,r),arc(b-.002,d,r+.125),arc(a+.002,d,r+.125),row%2?tones[i%6]:c,'stone')
        }
        B.quad(arc(a,f,.415),arc(b,f,.415),roof(x+f,arc(b,f,.415)[1],s),roof(x+f,arc(a,f,.415)[1],s),0x9b4c38,'brick')
      }
    }
  }
  for(const f of [-.291,.291]){
    B.tri([x+f,8.71,0],roof(x+f,8.71,-1),[x+f,ridge(x+f),0],0x9b4c38,'brick')
    B.tri([x+f,8.71,0],[x+f,ridge(x+f),0],roof(x+f,8.71,1),0x9b4c38,'brick')
    B.box(x+f,8.553,0,.126,.521,.252,rock,'stone')
  }
}

function hearth(B){
  const x=24.21
  B.box(x+.44,5.72,0,.85,2.26,2.74,0x995143,'brick')
  B.box(x+.44,8.813,0,.85,.834,1.392,0x93523f,'brick')
  B.box(x+.436,9.432,0,.85,.419,.713,0x90503e,'brick')
  for(const s of sides){
    B.box(x+.44,7.515,s*.893,.85,1.644,.883,0x995143,'brick')
    B.box(x+.44,8.528,s*.666,.85,.477,.429,0x995143,'brick')
  }
  B.solid(x+.32,6.07,0,1.22,2.96,3.08)
  B.box(x-.18,4.695,0,1.56,.144,3.39,0x8f806a,'stone')
  B.solid(x-.18,4.689,0,1.56,.132,3.39)
  B.box(x,5.384,0,.069,1.251,1.974,0x23140e,'stone')
  for(const s of sides){
    for(let i=0;i<6;i++){
      B.box(x-.191,4.88+i*.188,s*1.195,.54,.179,.396,i%2?dark:oak,'wood')
      B.box(x-.482,4.88+i*.188,s*1.195,.052,.135,.321,0x8b5630,'wood')
      B.rod([x-.504,4.88+i*.188,s*1.195],[x-.526,4.88+i*.188,s*1.195],.057,brass,'metal',.03,8)
    }
    B.box(x-.176,4.807,s*1.195,.598,.17,.48,0x786250,'stone')
    B.box(x-.186,5.923,s*1.195,.62,.134,.46,0xb0936f,'stone')
    B.rod([x-.53,4.78,s*.676],[x-.53,5.232,s*.676],.038,iron,'metal')
    B.ball(x-.53,5.265,s*.676,.079,.079,.079,burnished,'metal')
  }
  // A stepped, dark overmantel with dentils, carved scrolls and brass
  // bosses above the pale inner jambs visible in plate 40.
  B.box(x-.24,6.043,0,.56,.365,2.915,dark,'wood')
  B.box(x-.542,5.891,0,.104,.077,2.981,chestnut,'wood')
  B.box(x-.537,6.091,0,.073,.229,1.96,ebony,'wood')
  for(let i=-10;i<=10;i++)B.box(x-.578,5.929,i*.135,.094,.056,.072,brass,'metal')
  for(let i=-6;i<=6;i++){
    const z=i*.143,h=.033+.018*Math.cos(i*2)
    B.rod([x-.582,6.084,z],[x-.60,6.084,z],h,burnished,'metal',h*.64,7)
  }
  for(const s of sides){
    B.rod([x-.61,5.952,s*1.125],[x-.61,6.234,s*1.125],.077,oak,'wood',.085)
    B.box(x-.611,6.181,s*1.125,.148,.045,.19,brass,'metal')
    B.rod([x-.588,5.827,s*.428],[x-.606,5.827,s*.428],.054,brass,'metal',.049,8)
  }
  for(const s of sides){
    B.box(x-.24,5.354,s*.949,.41,1.207,.068,rock,'stone')
    B.box(x-.48,5.37,s*1.353,.132,1.104,.068,ebony,'wood')
  }
  B.box(x-.23,6.257,0,.81,.157,3.104,oak,'wood')
  B.box(x-.21,6.357,0,.904,.068,3.218,chestnut,'wood')
  for(let i=-4;i<=4;i++){
    const z=i*.32
    B.rod([x-.092,6.551,z],[x-.196,6.551,z],.087,burnished,'metal',.149,16)
    B.rod([x-.198,6.551,z],[x-.209,6.551,z],.149,gold,'metal',.132,16)
    B.rod([x-.216,6.551,z],[x-.225,6.551,z],.104,i%2?brass:burnished,'metal',.091,12)
    B.rod([x-.228,6.551,z],[x-.24,6.551,z],.048,gold,'metal',.033,8)
  }
  // Glowing coals between the andirons.
  for(let i=0;i<6;i++){
    B.rod([x-.61+i*.073,4.889,-.833],[x-.22-i*.078,4.953,.829],.077,i%2?ebony:0x614033,'wood')
  }
  for(let i=-7;i<=7;i++){
    const z=i*.102,y=4.91+Math.cos(i*3.4)*.047,h=.19+.11*Math.sin(i*2.63)+.036*Math.cos(i)
    B.rod([x-.42,y,z],[x-.289,y+h,z+.032],.063,0xeb5413,'emit',.005,6)
    B.rod([x-.475,y,z],[x-.413,y+h*.86,z-.019],.031,0xffab38,'emit',.005,5)
    if(i%3===0)B.glow(x-.505,y+.13,z,.54,0xff7d26)
  }
  B.light(x-.93,5.16,0,3.94,1.76,0xff8638)
  for(const s of sides)taper(B,x-.515,6.39,1.35*s,.356)
  // The historic fireplace plate shows a deeply splayed lancet above
  // a dark carved mantel, with twin sconces set into the brick.
  for(const s of sides){
    B.quad([x,6.83,.453*s],[x,8.396,.453*s],[x+.693,8.296,.207*s],[x+.693,7.083,.207*s],rock,'stone')
    B.rod([x+.04,7.342,s*.881],[x-.102,7.342,s*.881],.137,burnished,'metal',.083,12)
    B.rod([x-.102,7.342,s*.881],[x-.39,7.31,s*.881],.022,brass,'metal')
    B.rod([x-.39,7.31,s*.881],[x-.39,7.399,s*.881],.031,gold,'metal',.093)
    taper(B,x-.39,7.385,.881*s,.194)
  }
  B.quad([x,6.83,-.453],[x,6.83,.453],[x+.693,7.083,.207],[x+.693,7.083,-.207],rock,'stone')
  B.quad([x,8.396,-.453],[x,8.396,.453],[x+.693,8.296,.207],[x+.693,8.296,-.207],oak,'wood')
  B.box(x+.723,7.684,0,.036,1.226,.43,ebony,'wood')
  for(let j=0;j<6;j++)for(const s of sides){
    B.box(x+.697,7.19+j*.202,s*.099,.014,.184,.179,[0x69889a,0x807068,0xd1a44c][j%3],'glass')
  }
  B.box(x-.092,6.812,0,.227,.074,.979,rock,'stone')
  // Filled log niche and a side seat beyond the far pier.
  for(let i=0;i<16;i++){
    const z=1.828+.244*(i%5)+.055*Math.sin(i*2),y=4.744+Math.floor(i/5)*.201
    B.rod([24.544,y,z],[25.074,y,z],.108,0x77442b,'wood',.104,7)
    B.rod([24.532,y,z],[24.555,y,z],.087,0xb58458,'wood',.087,8)
  }
  B.solid(24.82,4.99,2.277,.622,.783,1.331)
  B.light(x-1.28,6.89,0,3.28,.82,0xffae55)
}

function sideboards(B,s){
  const X=15.04,z=s*(half(X)-.43)
  B.box(X,5.181,z,2.823,1.115,.54,oak,'wood',-s*.053)
  B.solid(X,5.23,z,2.85,1.24,.6,-s*.053)
  B.box(X,5.783,z,2.98,.096,.651,chestnut,'wood',-s*.053)
  for(let i=-2;i<=2;i++){
    const x=X+i*.536,Z=s*(half(x)-.693)
    B.box(x,5.175,Z,.464,.873,.066,dark,'wood',-s*.053)
    B.box(x,5.175,Z-s*.039,.39,.799,.033,chestnut,'wood',-s*.053)
    B.box(x,5.175,Z-s*.057,.322,.723,.016,oak,'wood',-s*.053)
    B.ball(x+.131,5.396,Z-s*.082,.027,.027,.027,brass,'metal')
  }
  for(let i=0;i<15;i++){
    const x=X-.957+i*.071,h=.19+.049*Math.sin(i*2)
    B.box(x,5.846+h*.5,z,.063,h,.173,[0x384942,0x792626,0x443228,0x503936][i%4],'wood')
    B.box(x,5.914,z-s*.089,.052,.014,.01,gold,'metal')
  }
  for(let i=0;i<3;i++)taper(B,X+.503+i*.258,5.83,z,.154+.15*((i+1)%3),.05)
  B.light(X+.75,6.18,z-s*.263,3.17,.83,0xffb35c)
}

// Portrait gallery in miniature. Gesso, carved rails and metal plaques
// stand proud of the stone. Original silhouettes are painted as small
// coloured facets so the collection needs no image or font downloads.
function portrait(B,x,s,w,variant){
  const y=5.665,h=variant%4===2?.827:1.147
  const Z=s*(half(x)-.121),yaw=-s*.053
  const slab=(a,b,d,W,H,D,c,f='wood')=>B.box(x+a,y+b,Z+s*(.053*a-d),W,H,D,c,f,yaw)
  const stroke=(u,v,d)=>[x+u*w,y+v*h,Z+s*(.053*u*w-d)]
  const facet=(d,c,...p)=>{
    const points=p.map(([u,v])=>stroke(u,v,.056+.002*d))
    if(points.length===3)B.tri(...points,c)
    else B.quad(...points,c)
  }
  slab(.023,-.034,-.02,w+.061,h+.057,.031,0x4b3829)
  slab(0,0,0,w,h,.066,variant%2?dark:ebony)
  slab(0,0,.034,w-.062,h-.054,.025,variant%2?burnished:brass,'metal')
  slab(0,0,.044,w-.112,h-.113,.016,[0x31201a,0x202c2b,0x493932,0x202235][variant%4])
  for(const a of sides){
    slab(0,h*.5*a,.016,w+.029,.027,.05,chestnut)
    slab(w*.5*a,0,.016,.027,h,.05,chestnut)
  }
  slab(0,.014-h*.5,.057,.176,.046,.018,brass,'metal')
  if(variant%4===2){
    // River, distant spires, a late sun and a pair of canvas sails.
    facet(0,0x798988,[-.39,-.38],[.39,-.38],[.39,.38],[-.39,.38])
    facet(1,0xc79164,[-.39,-.12],[.39,-.12],[.39,.13],[-.39,.23])
    facet(2,0x354341,[-.39,-.086],[.39,-.086],[.39,.081],[-.39,-.022])
    facet(2,0x52302b,[.146,.026],[.231,.034],[.201,.238])
    facet(2,0x315062,[-.39,-.38],[.39,-.38],[.39,-.084],[-.39,-.084])
    facet(3,linen,[-.105,-.175],[-.105,.221],[-.268,-.154])
    facet(3,0xab5c36,[-.093,-.161],[-.092,.155],[.02,-.148])
    facet(4,ebony,[-.291,-.178],[.027,-.182],[-.008,-.241],[-.211,-.232])
    return
  }
  const reflected=variant%3===0?-1:1
  const paint=(d,c,...p)=>facet(d,c,...p.map(([u,v])=>[u*reflected,v]))
  const jacket=[0x70302b,0x233832,0x4e3845,0x263039][variant%4]
  const face=[0xbf885e,0xe2ac78,0xb07049,0x986044][variant%4]
  const hair=[0x463429,0x6b5341,0xb9a384,0x382122][variant%4]
  paint(1,jacket,[-.375,-.39],[.35,-.39],[.281,-.124],[-.285,-.076])
  paint(1,jacket,[-.29,-.087],[.284,-.136],[.074,-.012],[-.063,.015])
  paint(2,0xddd1af,[-.137,-.042],[.101,-.248],[.17,-.073],[.033,.024])
  paint(3,face,[-.137,.208],[-.012,-.017],[.134,.007],[.129,.215])
  paint(4,0x99674a,[.105,.072],[.191,.091],[.116,.155])
  paint(4,0x603a32,[.126,.132],[.035,.132],[.094,.159])
  paint(4,hair,[-.187,.074],[.12,.19],[.121,.277],[-.133,.264])
  paint(5,hair,[-.167,-.038],[-.038,.026],[-.052,.212],[-.186,.163])
  if(variant%3)paint(6,ebony,[-.28,.24],[-.059,.365],[.264,.28],[.017,.206])
  else paint(5,hair,[-.037,.059],[.132,.042],[.051,-.079])
  paint(7,brass,[-.182,-.076],[-.019,-.255],[-.04,-.26])
  paint(7,brass,[-.019,-.255],[.201,-.146],[.017,-.263])
}

function bar(B){
  // To the left when facing the chimney, behind the brick arch.
  const x=22.744,z=-1.987
  B.box(x,5.119,z,2.351,1.017,.602,oak,'wood')
  B.solid(x,5.166,z,2.437,1.112,.746)
  B.box(x,5.653,z,2.442,.134,.735,ebony,'wood')
  B.box(x,5.727,z,2.473,.048,.769,chestnut,'wood')
  B.box(x,4.641,z,2.538,.019,.824,0x43281c,'wood')
  B.rod([x-1.13,4.84,z+.459],[x+1.13,4.84,z+.459],.033,brass,'metal')
  for(let i=-2;i<=2;i++){
    const X=x+i*.454
    B.box(X,5.135,z+.314,.406,.823,.049,dark,'wood')
    B.box(X,5.135,z+.341,.348,.759,.029,chestnut,'wood')
    B.box(X,5.135,z+.365,.298,.679,.026,oak,'wood')
    if(i%2===0)B.rod([X,4.84,z+.31],[X,4.84,z+.459],.024,burnished,'metal')
  }
  for(const a of [-.726,.32]){
    const X=x+a,Z=z+.862
    B.solid(X,4.957,Z,.355,.689,.355)
    B.rod([X,5.245,Z],[X,5.314,Z],.215,red,'rug',.209,12)
    for(const m of sides)for(const n of sides)B.rod([X+m*.168,4.634,Z+n*.168],[X+m*.121,5.25,Z+n*.121],.027,oak,'wood',.038,6)
  }
  // Oak dresser with coloured glassware behind the bar, against the gable.
  B.box(24.879,5.581,-2.49,.249,1.89,1.498,dark,'wood')
  for(const y of [5.18,5.695,6.191]){
    B.box(24.737,y,-2.49,.402,.059,1.542,chestnut,'wood')
    for(let i=0;i<8;i++){
      const Z=-3.072+i*.164,X=24.64,h=.183+.046*Math.sin(i*6.87+y*4)
      const c=[0x243a32,0x77502d,0x4e3127,0x30382f,0x45544d][(i+Math.round(y*2))%5]
      B.rod([X,y+.03,Z],[X,y+h+.031,Z],.05,c,'plain',.05,6)
      B.rod([X,y+h+.031,Z],[X,y+h+.092,Z],.05,c,'plain',.019,6)
      B.rod([X,y+h+.09,Z],[X,y+h+.174,Z],.019,c,'plain',.019,6)
      B.rod([X,y+.06,Z],[X,y+.136,Z],.051,i%3?linen:red,'plain',.051,6)
    }
  }
  for(const u of [-.926,-.72,.842])taper(B,x+u,5.755,z-.089,.168+.05*Math.sin(5*u),.039)
  for(let i=0;i<5;i++){
    const X=x+i*.129-.34
    B.rod([X,5.752,z],[X,5.897,z],.039,0xb3a388,'metal',.058,8)
    B.rod([X,5.897,z],[X,5.909,z],.048,ebony,'plain',.048,8)
  }
}

export function addLampoonHall(B){
  floorboards(B)
  walls(B)
  for(const x of trusses)truss(B,x)
  for(const [i,x] of [9.19,12.98,16.89,20.01].entries())chandelier(B,x,i)
  for(const s of sides){
    sideboards(B,s)
    // Wall benches with crossed trestles, as seen in the early photographs.
    const X=9.24,z=s*(half(X)-.47)
    B.box(X,5.011,z,2.115,.092,.407,oak,'wood',-s*.053)
    B.solid(X,4.84,z,2.115,.463,.407,-s*.053)
    for(const u of [-.81,.81]){
      for(const d of sides)B.beam([X+u,4.627,z+s*.053*u+d*.16],[X+u,4.965,z+s*.053*u-d*.16],.071,.087,dark)
    }
  }
  chimneyArch(B)
  hearth(B)
  refectory(B)
  bar(B)
  const places=[[7.318,.584],[8.655,.763],[9.72,.916],[11.611,.948],[12.805,1.024],[17.126,1.018],[18.288,.97],[20.004,.773],[24.31,.85]]
  for(const s of sides)for(const [i,[x,w]] of places.entries())portrait(B,x,s,w,i+(s<0?2:5))
}
