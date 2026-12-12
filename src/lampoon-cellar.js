// Elmer, Lower Starr and the east closets follow the proportions of the
// historic Harvard Lampoon Basement Floorplan on Wikimedia Commons.
// Lower Starr's cream arch, brass trim, wall rack and instruments are built
// from primitives. The arrangement beyond the music corner is interpretive.
// ART Architects records a newsroom in the renovated cellar. Its millwork
// and tile palette here borrow from the business office photographed for the
// Boston Globe by David L. Ryan. No photograph is mapped onto the interior.
const floor = -1.95, high = 3.08, width = x => 1.55 + .054*x
const ink=0x241e20, pitch=0x17141a, chalk=0xfff3da, brass=0xdeb25a, bronze=0x93622c
const walnut=0x603727, oak=0x874d31, red=0x932e2d, cream=0xe8decd
const pi=Math.PI, tau=2*pi
const point=([x,h,z])=>[x,floor+h,z]
const cycle=(colors,i)=>colors[(i%colors.length+colors.length)%colors.length]

export function addLampoonCellar(B){
  const box=(x,h,z,w,t,d,c,mat,yaw)=>B.box(x,floor+h,z,w,t,d,c,mat,yaw)
  const solid=(x,h,z,w,t,d,yaw)=>B.solid(x,floor+h,z,w,t,d,yaw)
  const rod=(a,b,r,c,mat,r2=r,n=8)=>B.rod(point(a),point(b),r,c,mat,r2,n)
  const beam=(a,b,w,d,c,mat)=>B.beam(point(a),point(b),w,d,c,mat)
  const ball=(x,h,z,a,b,d,c,mat)=>B.ball(x,floor+h,z,a,b,d,c,mat)
  const light=(x,h,z,r,power,c)=>B.light(x,floor+h,z,r,power,c)
  const glow=(x,h,z,d,c)=>B.glow(x,floor+h,z,d,c)
  const quad=(a,b,c,d,tint,mat)=>B.quad(point(a),point(b),point(c),point(d),tint,mat)
  const barrier=(a,b,c,d)=>B.barrier(point(a),point(b),point(c),point(d))
  function side(x0,x1,sign,h,t,thick,inset,c,mat){
    const x=(x0+x1)/2
    box(x,h,sign*(width(x)-inset),1.0014*(x1-x0),t,thick,c,mat,-sign*Math.atan(.054))
  }
  // The last stair and the short landing share a tread height. Keep the
  // side of the opening clear all the way to the start of the flared wall.
  for(const [x0,x1,color,mat] of [[4.1,9.6,0x837669,'stone'],[9.6,19.85,0x985d39,'wood'],[19.85,25.12,0x382623,'tile']]){
    const wall=mat==='stone'?0x958571:mat==='tile'?0x79452b:cream
    const below=[[x0,0,-width(x0)],[x1,0,-width(x1)],[x1,0,width(x1)],[x0,0,width(x0)]]
    const above=below.map(([x,,z])=>[x,high,z])
    barrier(...below)
    barrier(...above)
    for(const sign of [-1,1]){
      const [a,b]=sign===-1?[0,1]:[2,3]
      barrier(below[a],below[b],above[b],above[a])
      side(x0,x1,sign,high/2,high,.09,-.045,wall,mat==='tile'?'wood':mat==='stone'?'stone':'plaster')
      for(const y of [.1,high-.064]){
        side(x0,x1,sign,y,.18,.09,.02,mat==='stone'?0x625548:walnut,mat==='stone'?'stone':'wood')
        side(x0,x1,sign,y+.088,.022,.105,.029,mat==='stone'?0x91816c:oak,'wood')
      }
    }
    // Split the long spans for the local pools of light.
    for(let i=0;i<8;i++){
      const a=x0+i*(x1-x0)/8,b=x0+(i+1)*(x1-x0)/8
      for(let j=0;j<6;j++){
        const l=(k,x)=>(k/3-1)*width(x)
        for(const y of [0,high]){
          const tint=y===0?color:mat==='wood'?0xf0e5d4:mat==='tile'?walnut:0x675847
          const finish=y===0?mat:mat==='wood'?'plaster':mat==='tile'?'wood':'stone'
          quad([a,y,l(j,a)],[a,y,l(j+1,a)],[b,y,l(j+1,b)],[b,y,l(j,b)],tint,finish)
        }
      }
    }
  }
  for(const [l,r] of [[-width(4.1),-.51],[1.39,width(4.1)]]){
    box(4.13,high/2,(l+r)/2,.06,high,r-l,0x857260,'stone')
    solid(4.13,high/2,(l+r)/2,.06,high,r-l)
  }
  // The long recess behind Elmer is represented by its stone partition.
  box(6.85,1.54,-1.442,5.49,high,1.016,0x847463,'stone')
  solid(6.85,1.54,-1.442,5.49,high,1.016)
  box(25.17,high/2,0,.1,high,width(25.12)*2,walnut,'wood')
  solid(25.17,high/2,0,.1,high,width(25.12)*2)

  // Real open archways, soffits and spandrels. The play room has individual
  // voussoirs. The second arch has two rolled brass edges on cream plaster.
  function arch(x,center,r,stoney){
    const y=stoney?1.625:1.72,n=20,face=stoney?0xa79176:0xf3e8d8
    const mat=stoney?'stone':'plaster',cap=.109
    const axis=(j,d=x,R=r)=>[d,y+R*Math.sin(j*pi/n),center+R*Math.cos(j*pi/n)]
    for(const s of [-1,1]){
      const d=width(x)+.01-s*center-r,z=center+s*(r+d/2)
      box(x,high/2,z,2*cap,high,d,face,mat)
      solid(x,high/2,z,2*cap,high,d)
      if(stoney){
        for(let i=0;i<6;i++){
          box(x,y/6*(i+.5),center+s*(r+.096),.346,y/6-.008,.216,i%2?0xbaa78c:0xa99478,'stone')
        }
      }else{
        for(const k of [-1,1]){
          rod([x+k*cap,0,center+s*r],[x+k*cap,y,center+s*r],.031,brass,'metal')
          box(x+k*cap,y/2,center+s*(r+.07),.061,y,.024,bronze,'metal')
        }
      }
    }
    solid(x,(high+2.22)/2,center,2*cap,high-2.22,2*r)
    for(let j=0;j<n;j++){
      const p=axis(j),q=axis(j+1)
      quad(axis(j,x-cap),axis(j+1,x-cap),axis(j+1,x+cap),axis(j,x+cap),face,mat)
      for(const k of [-1,1]){
        const f=x+k*cap
        quad(axis(j,f),axis(j+1,f),[f,high,q[2]],[f,high,p[2]],face,mat)
        if(stoney){
          const a=j+.022,b=j+.978,u=f+k*.059
          const tone=cycle([0xa8967a,0xbcaa90,0x97876f],j)
          quad(axis(a,u),axis(b,u),axis(b,u,r+.204),axis(a,u,r+.204),tone,mat)
          quad(axis(a,f),axis(b,f),axis(b,u),axis(a,u),0x8b7968,mat)
          quad(axis(a,u,r+.204),axis(b,u,r+.204),axis(b,f,r+.204),axis(a,f,r+.204),tone,mat)
        }else{
          rod(axis(j,f),axis(j+1,f),.031,brass,'metal')
          rod(axis(j,f,r+.074),axis(j+1,f,r+.074),.017,bronze,'metal')
        }
      }
    }
  }
  arch(9.6,1.005,.758,false)
  // The recollected blue at the far end and the plan's small washroom
  // passage. The divided lights and panel profiles are approximations.
  const blue=0x215883,deep=0x18324c
  for(const s of [-1,1]){
    const z=s*1.776-.118
    box(19.85,1.54,z,.173,3.08,1.596,cream,'plaster')
    solid(19.85,1.54,z,.173,3.08,1.596)
    box(19.787,1.192,s*.967-.118,.243,2.384,.127,deep,'wood')
    // Open leaves fold back against the passage walls.
    const leaf=s*1.426-.118
    box(19.691,1.154,leaf,.081,2.308,.885,blue,'wood')
    box(19.632,.368,leaf,.039,.527,.694,deep,'wood')
    box(19.603,.368,leaf,.031,.443,.623,blue,'wood')
    for(let j=0;j<2;j++)for(let k=0;k<5;k++){
      box(19.627,.878+k*.29,leaf+.178*(2*j-1),.023,.249,.32,0x5d869d,'glass')
      box(19.61,.878+k*.29,leaf+.178*(2*j-1),.016,.217,.291,0x82a7b6,'glass')
    }
    ball(19.542,.998,leaf+s*.376,.047,.043,.044,brass,'metal')
  }
  box(19.85,2.73,-.118,.173,.717,1.97,cream,'plaster')
  box(19.779,2.37,-.118,.244,.153,2.152,deep,'wood')
  solid(19.85,2.73,-.118,.173,.717,1.97)
  // An opaque door at the end of the short corridor. The alcove beside
  // it remains accessible and catches the desk light beyond the turn.
  box(21.689,1.54,-1.303,.136,high,2.86,cream,'plaster')
  solid(21.689,1.54,-1.303,.136,high,2.86)
  box(21.572,1.168,-.74,.103,2.336,1.178,walnut,'wood')
  box(21.508,1.103,-.74,.046,2.206,.994,0x526675,'wood')
  box(21.466,1.59,-.74,.039,.224,.345,0x183247,'metal')
  const letter=(u,v,w,h)=>box(21.441,1.59+v,-.74+u,.013,h,w,chalk)
  for(const x of [-.124,-.062,.001])letter(x,.002,.016,.119)
  for(const x of [-.093,-.031])letter(x,-.054,.058,.015)
  letter(.05,0,.018,.128)
  for(const y of [-.056,.056])letter(.09,y,.083,.016)
  box(21.448,1.061,-.327,.055,.161,.083,brass,'metal')
  box(21.383,1.093,-.391,.061,.039,.177,brass,'metal')
  box(20.78,2.959,-.54,.947,.08,.382,0xffedcf,'emit')


  // Recessed joint lines, irregular limestone and a low sprung vault at the
  // end of the stairs. The curve dies into masonry behind the wall lamps.
  const blocks=[0x968570,0x94816a,0x806f5d,0xaa9980,0xaf9b83,0x827363]
  for(const s of [-1,1]){
    const zAt=x=>s<0?-.93:width(x)
    for(let row=0;row<6;row++)for(let i=0;i<10;i++){
      const a=4.1+.601*i-.303*(row%2),b=a+.594
      if(a>=9.49||b<=4.17)continue
      const s0=Math.max(4.17,a),s1=Math.min(9.49,b),x=(s0+s1)/2
      box(x,.344+row*.309,zAt(x)-s*.008,s1-s0,.301,.061,
          cycle(blocks,7*i+row*3+Math.floor(i/4)),'stone',s>0?-Math.atan(.054):0)
    }
    const vault=(x,j)=>[x,1.94+.994*Math.sin(j*pi/16),.481+(zAt(x)-.481)*Math.cos(j*pi/16)]
    for(const x of [4.42,6.85,9.285]){
      for(let j=0;j<6;j++)box(x,.18+.325*j,zAt(x)-s*.066,.175,.317,.166,cycle(blocks,j+3),'stone')
      box(x,1.925,zAt(x)-s*.1,.245,.155,.222,0xb5a789,'stone')
      for(let j=0;j<8;j++)beam(vault(x,j),vault(x,j+1),.119,.125,cycle(blocks,j+1),'stone')
    }
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=4.15+1.34*i,a=x+1.34
      quad(vault(x,j),vault(a,j),vault(a,j+1),vault(x,j+1),
        cycle([0x8f7f6b,0x7b6c5d,0x796658],i+j),'stone')
    }
  }

  const matTop=(x,y,z,w,d,tint,material='rug')=>quad(
    [x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],tint,material)
  function carpet(x,z,w,d){
    for(const [i,col] of [walnut,0xb58451,0x6b2931,0x39434a,0xbd9762,0x74272e].entries()){
      matTop(x,.014+i*.002,z,w-i*.086,d-i*.086,col)
    }
    for(const s of [-1,1])for(let j=-6;j<=6;j++){
      box(x+j*w/15,.022,z+s*(d/2-.119),.072,.003,.072,0xdeb787,'rug',pi*.25)
    }
  }
  // Elmer doubles as the Dungeon. The recollected iron swags hang on
  // the stone ribs at the right turn. Each link rotates in the next one.
  const iron=0x444548
  for(const a of [4.477,6.904]){
    const p=(t,o)=>[a+2.301*t,1.938-.617*4*t*(1-t),width(a+2.301*t)-o]
    for(const t of [0,1]){
      const [x,y,z]=p(t,.246)
      box(x,y,z,.135,.185,.095,iron,'metal')
      ball(x,y,z-.061,.03,.03,.032,bronze,'metal')
    }
    for(let j=0;j<=28;j++){
      const t=j/28,[x,y,z]=p(t,.317),theta=Math.atan((2*t-1)*1.07)
      const link=k=>{
        const u=.068*Math.cos(k*tau/10),v=.039*Math.sin(k*tau/10),rot=j%2?.39:-.967
        return [x+u*Math.cos(theta)-v*Math.cos(rot)*Math.sin(theta),
          y+u*Math.sin(theta)+v*Math.cos(rot)*Math.cos(theta),z+v*Math.sin(rot)]
      }
      for(let k=0;k<10;k++)rod(link(k),link(k+1),.012,iron,'metal',.012,4)
    }
  }
  for(const x of [5.598,8.021]){
    const z=width(x)-.34
    box(x,.413,z,1.798,.141,.51,0x705646,'stone')
    box(x,.513,z,1.67,.081,.462,0x552322,'rug')
    solid(x,.283,z,1.775,.566,.511)
    for(const dx of [-.624,.624]){
      box(x+dx,.184,z,.193,.361,.451,0x826b55,'stone')
      box(x+dx,.052,z,.261,.094,.507,0x755d4c,'stone')
    }
    // Pointed blind arches above the ledges.
    for(const s of [-1,1]){
      const along=(k,h)=>[x+k*s,h,width(x+k*s)-.135]
      for(const [i,k] of [.79,.617,.415,.198].entries()){
        const hs=[1.134,1.542,1.897,2.081,2.211]
        beam(along(k,hs[i]),along(k-.198,hs[i+1]),.12,.115,0x775e4c,'stone')
      }
      box(x+.797*s,.827,width(x+.797*s)-.135,.125,.68,.123,0x775e4c,'stone')
    }
  }
  light(6.93,1.95,1.177,4.169,2.19,0xff170d)
  function lantern(x,z){
    const y=1.84
    rod([x,y-.193,z],[x,y+.182,z],.089,0xff5131,'emit',.114,6)
    for(let j=0;j<6;j++){
      const a=j*pi/3,offset=k=>[x+Math.cos(a)*k,y+(k<.1?-.199:.19),z+Math.sin(a)*k]
      rod(offset(.091),offset(.117),.008,ink,'metal',.008,4)
    }
    rod([x,y+.185,z],[x,y+.277,z],.142,ink,'metal',.024,6)
    rod([x,y-.257,z],[x,y-.19,z],.014,ink,'metal',.101,6)
    glow(x,y,z,.795,0xff280d)
    light(x,y,z,3.7,1.23,0xff4626)
  }
  lantern(5.012,-.757)
  lantern(8.619,-.757)
  for(const x of [5.012,8.619]){
    box(x,1.97,-.866,.164,.456,.042,ink,'metal')
    box(x,2.12,-.809,.04,.034,.178,bronze,'metal')
  }

  // Lower Starr. The lettering, cover illustrations and small framed prints
  // are coloured paper shapes built here, rather than scans of real covers.
  const glyphs={L:['100','100','100','100','111'],A:['010','101','111','101','101'],
    M:['101','111','111','101','101'],P:['110','101','110','100','100'],
    O:['010','101','101','101','010'],N:['110','110','101','011','011']}
  function title(x,y,z,w,c){
    const p=w/27
    Array.from('LAMPOON').forEach((char,i)=>{
      glyphs[char].forEach((row,j)=>{
        for(let k=0;k<3;k++)if(row[k]==='1'){
          const cy=y+p*(2-j),cx=x+p*(13-i*4-k)
          quad([cx-p*.53,cy-p*.55,z],[cx-p*.53,cy+p*.55,z],
            [cx+p*.53,cy+p*.55,z],[cx+p*.53,cy-p*.55,z],c)
        }
      })
    })
  }
  // From Elmer the visitor sees the music corner ahead on the right-hand
  // wall. Its keyboard faces the open aisle and the framed covers are above.
  const musicWall=2.231
  function cover(x,y,w,i,z=musicWall){
    const h=1.28*w,sky=[0xded8c7,0x9cbdca,0xe49546,0x517053]
    box(x,y,z-.014,w,h,.034,ink,'wood')
    box(x,y,z-.032,w-.037,h-.037,.007,cream)
    function patch(a,b,c,d,color,offset=0){
      const p=(u,v)=>[x-u*w,y+h*v,z-.037-.001*offset]
      quad(p(a,b),p(c,b),p(c,d),p(a,d),color)
    }
    patch(-.423,-.436,.423,.436,sky[i])
    // Geometric campus silhouettes, bright pennants and checkerboard spines.
    for(let j=0;j<8;j++){
      const a=-.422+j*.105,b=a+.106,k=.074*Math.sin(j*4+i*7)
      patch(a,-.422,b,k-.038,cycle([0x4e3a34,0x8a4844,0x52324a],i+j),1)
      for(let l=0;l<3;l++)patch(a+.021,-.35+l*.107,a+.048,-.31+l*.107,0xebad76,2)
    }
    const top=y+h*.229
    if(i===2){
      for(const t of [-1,1]){
        B.tri(point([x,top,z-.044]),point([x,y-h*.197,z-.044]),point([x+t*w*.271,top,z-.044]),brass)
        B.tri(point([x+t*w*.271,top,z-.044]),point([x,y-h*.197,z-.044]),point([x+t*w*.271,y-h*.197,z-.044]),0x573e74)
      }
      box(x,y+h*.016,z-.046,w*.122,w*.122,.005,red)
    }else if(i===1){
      patch(-.14,-.26,.14,.13,0x90382d,7)
      for(const v of [-.064,.064])patch(v-.031,.017,v+.031,.08,0xffde67,8)
      patch(-.056,-.135,.056,-.022,0xffde67,8)
      patch(-.167,.126,.167,.148,ink,9)
      B.tri(point([x,y+h*.24,z-.048]),point([x+w*.165,y+h*.14,z-.048]),
        point([x-w*.165,y+h*.14,z-.048]),0x29897e)
    }else{
      for(let j=0;j<16;j++){
        const a=j*tau/16,k=j%2?.149:.311
        const q=(v,r)=>point([x+w*r*Math.sin(v),y+h*(.027+r*.75*Math.cos(v)),z-.046])
        B.tri(q(a,k),q(a+pi/16,k),q(a,0),j%2?brass:0x902c38)
      }
    }
    title(x,y+h*.335,z-.054,w*.75,i===3?chalk:0x513336)
  }
  box(14.425,1.54,musicWall+.078,2.35,3.08,.156,cream,'plaster')
  for(const [i,x] of [15.18,14.425,13.67].entries())cover(x,2.196,.565,i)
  // Walnut cabinet with perforated brass screen, radio and speaker.
  rod([13.352,1,2.189],[13.352,2.995,2.189],.03,brass,'metal')
  box(15.51,1.377,2.214,.075,.135,.039,0x97928b)
  const cabinetX=14.425
  box(cabinetX,.536,2.039,1.956,1.065,.371,walnut,'wood')
  box(cabinetX,1.081,2.016,2.02,.082,.412,0x502d20,'wood')
  solid(cabinetX,.561,2.015,1.964,1.124,.416)
  for(const x of [13.977,14.873]){
    box(x,.531,1.848,.745,.782,.025,ink)
    for(let i=0;i<20;i++)box(x-.345+i*.036,.533,1.835,.009,.755,.009,bronze,'metal')
    for(let j=0;j<15;j++)box(x,.188+j*.049,1.833,.738,.01,.008,bronze,'metal')
  }
  cover(15.053,1.348,.343,3,2.132)
  box(14.244,1.326,2.023,.776,.407,.271,ink,'metal')
  box(14.244,1.335,1.879,.712,.355,.015,pitch)
  for(const x of [14.02,14.46]){
    for(const [d,r,col] of [[.057,.12,0x494242],[.064,.102,pitch],[.07,.079,0x373034],[.079,.037,ink]]){
      rod([x,1.315,1.922-d],[x,1.315,1.913-d],r,col,'metal',r,18)
    }
  }
  title(14.245,1.457,1.836,.37,brass)
  for(const y of [1.271,1.36]){
    rod([14.237,y,1.877],[14.237,y,1.847],.033,0xbeb9ac,'metal')
  }
  // A plaster recess picks up the brass mouldings of the entry arch.
  const curve=(i,r,z)=>[16.275+r*Math.cos(pi*i/24),1.805+r*Math.sin(pi*i/24),z]
  for(const s of [-1,1]){
    box(16.275+s*.603,.902,2.247,.178,1.805,.312,cream,'plaster')
    rod([16.275+s*.516,0,2.09],[16.275+s*.516,1.805,2.09],.026,brass,'metal')
    rod([16.275+s*.663,0,2.09],[16.275+s*.663,1.805,2.09],.014,bronze,'metal')
  }
  for(let i=0;i<24;i++){
    quad(curve(i,.516,2.09),curve(i+1,.516,2.09),curve(i+1,.69,2.09),curve(i,.69,2.09),cream,'plaster')
    for(const r of [.516,.69])quad(curve(i,r,2.09),curve(i+1,r,2.09),curve(i+1,r,2.447),curve(i,r,2.447),cream,'plaster')
    rod(curve(i,.516,2.09),curve(i+1,.516,2.09),.026,brass,'metal')
    rod(curve(i,.663,2.09),curve(i+1,.663,2.09),.014,bronze,'metal')
  }

  // Pairs of pendant shades over the music corner.
  for(const x of [10.39,12.59,14.32,16.05,17.78,19.25]){
    for(const side of [-1,1]){
      const z=side*1.077
      for(const d of (x===14.32&&side>0?[-.211,.211]:[0])){
        const u=z+d
        rod([x,2.64,u],[x,3.058,u],.013,bronze,'metal')
        rod([x,2.659,u],[x,2.739,u],.057,brass,'metal')
        rod([x,2.541,u],[x,2.67,u],.127,0xebebe7,'plain',.056,16)
        rod([x,2.533,u],[x,2.539,u],.115,0xfff1d6,'emit',.115,16)
        glow(x,2.516,u,.189,0xffdc9d)
      }
    }
  }
  for(const x of [11.4,13.42,15.38,17.41,19.34]){
    box(x,3.008,0,.14,.141,2*width(x),walnut,'wood')
  }
  for(const s of [-1,1])for(const x of [11.18,14.98,18.476]){
    if(x===18.476&&s<0)light(20.48,2.47,-.539,3.65,1.51,0xffead1)
    else light(x,2.37,s*1.116,3.98,s>0&&x===13.42?1.65:1.05,0xffe9d1)
  }
  carpet(14.977,1.411,3.59,1.619)

  // Five-octave keyboard on an X stand with raised black keys, end cheeks
  // and control strip. Keep the playable aisle clear in front of the stand.
  const kx=14.392,kz=1.351
  solid(kx,.435,kz,1.27,.87,.44)
  for(const sign of [-1,1]){
    rod([kx+sign*.443,.081,kz-.198],[kx+sign*.443,.081,kz+.198],.036,pitch,'metal')
    for(const j of [-1,1])beam([kx+sign*.443,.067,kz+j*.097],
      [kx-sign*.396,.741,kz+j*.097],.037,.042,pitch,'metal')
  }
  box(kx,.778,kz,1.24,.106,.398,ink)
  const blackKeys=[0,1,3,4,5]
  for(let j=0;j<36;j++){
    const x=kx+.552-j*.0316
    box(x,.833,kz-.069,.0306,.047,.224,0xf6efda)
    if(blackKeys.includes(j%7)&&j<35)box(x-.0158,.867,kz-.025,.018,.042,.128,pitch)
  }
  for(const s of [-1,1])box(kx+s*.594,.829,kz,.053,.076,.403,pitch)
  box(kx,.831,kz+.11,1.153,.069,.151,0x25252d)
  box(kx,.87,kz+.091,.143,.015,.068,0x6095a9,'glass')
  for(let i=0;i<21;i++){
    if(i>8&&i<12)continue
    box(kx+(i-10)*.046,.872,kz+.099,.025,.017,.035,cycle([0x695d5e,0xaeaeae,0xcf5354],i))
  }

  const chrome=0xbfbeb5
  // Drum shells, chrome hoops and two hand-spun cymbals.
  solid(15.677,.472,1.392,.914,.944,1.068)
  function drum(x,y,z,r,h){
    rod([x,y,z],[x,y+h,z],r,0x733831,'wood',r,16)
    for(let j=0;j<8;j++){
      const a=tau*j/8,dx=x+(r+.006)*Math.cos(a),dz=z+(r+.006)*Math.sin(a)
      rod([dx,y,dz],[dx,y+h,dz],.009,chrome,'metal',.009,5)
    }
    for(const v of [y,y+h])rod([x,v-.011,z],[x,v+.011,z],r+.012,chrome,'metal',r+.012,18)
    rod([x,y+h+.01,z],[x,y+h+.015,z],r-.011,0xece6da,'plain',r-.011,18)
  }
  drum(15.656,.548,1.492,.182,.181)
  drum(15.321,.237,1.281,.21,.41)
  rod([15.703,.303,1.345],[15.703,.303,.967],.269,0x4a2431,'wood',.269,20)
  rod([15.703,.303,.966],[15.703,.303,.953],.278,chrome,'metal',.278,20)
  rod([15.703,.303,.951],[15.703,.303,.946],.257,pitch,'plain',.257,20)
  for(const [x,z,h,r] of [[15.353,1.676,1.057,.227],[15.997,1.137,1.297,.246]]){
    for(let j=0;j<3;j++){
      const a=tau*j/3
      rod([x,.216,z],[x+.211*Math.cos(a),.031,z+.211*Math.sin(a)],.012,chrome,'metal')
    }
    rod([x,.088,z],[x,h+.084,z],.012,chrome,'metal')
    for(const [a,b,R,T] of [[0,.022,r,.086],[.021,.041,.086,.045],[.04,.06,.045,.022]]){
      rod([x,h+a,z],[x,h+b,z],R,brass,'metal',T,20)
    }
    ball(x,h+.079,z,.021,.016,.021,ink,'metal')
  }
  rod([15.742,.372,1.911],[15.742,.489,1.911],.18,ink,'plain',.18,12)
  rod([15.742,.03,1.911],[15.742,.421,1.911],.041,chrome,'metal')

  // Wall-hung frames, low cabinets and bench seating around the open floor.
  // Do not obstruct the two off-centre arches or the columns between them.
  const dyes=[0xcaa657,0x843939,0x98734d,0x3b5848,0xa98868,0x3b4456]
  function books(x,h,z,n){
    for(let j=0;j<n;j++){
      const thickness=.052,height=.22+.072*Math.cos(j*7+z)
      const dz=j*.055
      box(x,h+height/2,z+dz,.163,height,thickness,cycle(dyes,j*5))
      box(x,h+.061,z+dz,.167,.014,thickness,0xe8c88b)
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<9;i++){
      const x=sign>0&&i===6?16.275:10.606+i*1.033
      if(sign>0&&i>=3&&i<=5)continue
      if((i+1)%3===0||sign>0&&i===6){
        side(x-.431,x+.431,sign,1.428,.743,.1,.093,walnut,'wood')
        for(const k of [-1,1]){
          side(x-.377,x+.377,sign,1.428+k*.33,.044,.259,.143,oak,'wood')
          side(x+k*.364-.02,x+k*.364+.02,sign,1.428,.632,.219,.129,oak,'wood')
          side(x-.377,x+.377,sign,1.701+k*.023,.029,.215,.13,bronze,'metal')
        }
        for(let j=0;j<10;j++){
          const a=x-.339+j*.067,h=.326+.121*Math.cos(j*7+sign)
          side(a,a+.063,sign,1.118+h/2,h,.149,.189,cycle(dyes,j+sign),'plain')
          side(a,a+.063,sign,1.231,.03,.162,.193,0xd0a775,'metal')
        }
        continue
      }
      const art=(y,w,h,d,inset,col)=>side(x-w/2,x+w/2,sign,y,h,d,inset,col,'plain')
      art(1.859,.744,.929,.045,.091,ink)
      art(1.859,.705,.889,.038,.108,chalk)
      art(1.859,.603,.775,.019,.130,cycle(dyes,i+2*sign))
      for(let j=0;j<8;j++){
        const dx=x-.286+j*.075,h=.168+.127*Math.cos(5*j+i*8+sign)
        side(dx,dx+.061,sign,1.502+h/2,h,.01,.144,cycle(dyes,i+j),'plain')
      }
      art(2.154,.455,.063,.018,.148,0xe4c583)
      if(i%2){
        for(let j=0;j<5;j++)art(1.805+j*.047,.292-j*.045,.047,.012,.171,cycle(dyes,i+sign))
      }else{
        const pos=(u,y)=>point([x+u,y,sign*(width(x+u)-.171)])
        for(let j=0;j<12;j++){
          const a=j*tau/12,b=a+tau/12
          B.tri(pos(0,1.89),pos(.161*Math.sin(a),1.89+.161*Math.cos(a)),
            pos(.161*Math.sin(b),1.89+.161*Math.cos(b)),cycle(dyes,i+sign+Math.floor(j/6)))
        }
      }
    }
    for(const x of sign>0?[11.372,18.174]:[13.969,17.384]){
      const z=sign*(width(x)-.427)
      box(x,.284,z,2.225,.309,.619,walnut,'wood')
      box(x,.243,z,.12,.421,.61,oak,'wood')
      for(const dx of [-1.08,1.08])box(x+dx,.416,z,.132,.502,.689,oak,'wood')
      for(let i=-1;i<=1;i++){
        const a=x+i*.673
        box(a,.459,z,.661,.159,.622,0x892b28,'rug')
        box(a,.753,z+sign*.246,.665,.516,.141,0x7b2824,'rug')
      }
      solid(x,.501,z,2.243,1,.636)
    }
  }

  // A compact editorial desk, archive shelves and a warm light by the east
  // end. The desk is a nod to the newer basement newsroom.
  for(let j=0;j<25;j++)for(let k=0;k<24;k++){
    if((j+k)%2===0)matTop(20.064+j*.201,.006,-2.309+k*.201,.196,.196,0x974634,'tile')
  }
  box(24.911,1.122,0,.339,2.219,4.62,walnut,'wood')
  box(24.476,.784,0,.949,.103,4.664,oak,'wood')
  solid(24.577,1.164,0,1.07,2.321,4.691)
  for(const sign of [-1,1]){
    const z=sign*1.814
    box(24.426,.356,z,.711,.714,.775,walnut,'wood')
    for(let k=0;k<4;k++){
      const h=.115+k*.168
      box(24.065,h,z,.046,.153,.707,oak,'wood')
      rod([24.019,h,z-.089],[24.019,h,z+.089],.016,brass,'metal')
    }
    box(24.674,1.592,z,.201,1.512,.919,oak,'wood')
    for(let k=0;k<4;k++){
      const h=.862+k*.351
      box(24.437,h,z,.402,.039,.864,walnut,'wood')
      books(24.418,h+.018,z-.378,14)
    }
    const u=.717*sign
    box(24.632,1.808,u,.216,1.118,.979,ink,'wood')
    box(24.519,1.806,u,.03,.996,.846,0xeddbb8,'glass')
    for(const j of [-1,0,1])box(24.471,1.806+j*.334,u,.097,.032,.871,walnut,'wood')
    for(const dx of [-1,1])box(24.461,1.806,u+.133*dx,.096,.996,.031,walnut,'wood')
    for(let k=0;k<8;k++)box(24.343,.842+k*.018,sign*1.127,.263,.016,.315,
      cycle([0xeee0c4,0xc1966d,0xdecba4],k),'plain',Math.sin(k*13)*.11)
    box(23.443,.407,sign*.731,.48,.13,.464,oak,'wood')
    box(23.228,.734,sign*.731,.06,.529,.398,walnut,'wood')
    for(const a of [-1,1])for(const b of [-1,1])box(23.443+a*.179,.186,sign*.731+b*.203,.044,.37,.043,walnut,'wood')
    solid(23.443,.463,sign*.731,.479,.919,.479)
  }
  // Typewriter, roller and offset keys.
  box(24.375,.883,0,.331,.09,.493,ink,'metal')
  rod([24.495,1.027,-.273],[24.495,1.027,.273],.043,ink,'metal')
  box(24.531,1.103,0,.008,.269,.27,chalk)
  for(let j=0;j<4;j++)for(let i=0;i<10;i++)box(24.253+j*.048,.935+j*.009,-.187+.041*i,.038,.038,.037,0xc5ac81)
  for(const x of [20.79,22.18,23.56,24.97])box(x,2.975,0,.174,.18,width(x)*2,0x432518,'wood')
  const x=22.402
  rod([x,2.33,0],[x,3.04,0],.021,bronze,'metal')
  for(let i=0;i<5;i++){
    const a=tau*i/5,p=x+.36*Math.cos(a),q=.36*Math.sin(a)
    rod([x,2.381,0],[p,2.277,q],.016,brass,'metal')
    ball(p,2.231,q,.085,.108,.085,0xffddab,'emit')
    glow(p,2.213,q,.326)
  }
  light(x,2.11,0,5.69,1.78,0xffd79c)
}
