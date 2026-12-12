// El Jefe's, The Abbot, Cambridge. The open kitchen, stacks of takeout
// bowls, corrugated zinc and scuffed signboards follow Melissa Ostrow's
// service-line view for Studio Tyak and The Crimson's August 2022 close-up.
// Equipment behind the counter is reconstructed at reduced depth to fit
// the lease. The menu uses the operator's food categories, without prices.
const enamel=0xb8252b,black=0x212324,green=0x067c51,cream=0xe9ded0,
  redKey=0xcc3b28,amberKey=0xf2b538,greyIron=0x4b4a49,
  steel=0xb6b7b4,shadow=0x6a6c68,bright=0xe1e0d8,gold=0xe9b423,
  walnut=0x804820,cedar=0xae6b35,glass='solid-counter-glass',
  bulb='solid-bulb',decal='solid-jefes-menu',tau=Math.PI*2
const tiles={
  fascia:[0,0,1536,220],screen:[0,224,864,472],rewards:[872,224,270,350],
  new:[1150,224,380,224],order:[1150,456,380,122],wood:[872,588,664,180],menu:[0,700,864,68]
}
export function taqueriaAtlas(T){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=768
  const g=canvas.getContext('2d')
  if(!g)return null
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const text=(s,x,y,fontsize,width,color)=>{
    g.font='900 '+fontsize+'px Arial, sans-serif'
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
    g.fillText(s,x,y,width)
  }
  let state=22123
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  function grain(x,y,w,h,amount,color){
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
    for(let i=0;i<amount;i++){
      g.globalAlpha=.075+.21*rand()
      rect(x+rand()*w,y+rand()*h,1+rand()**3*68,.3+rand()*2.1,color)
    }
    g.restore()
  }
  const red='#bd392d',ink='#382e24',white='#fff8e8'
  rect(0,0,1536,220,'#e0d6c5')
  for(let k=0;k<5;k++){
    const yy=44*k
    rect(0,yy,1536,2,'#9b958d')
    rect(0,yy+2,1536,2,'#fff1df')
    for(const x of [38,196,726,1282,1487])rect(x,yy+24,5,3,'#836850')
  }
  for(const [dx,dy,color] of [[5,6,ink],[2,3,white],[0,0,red]]){
    text('TAQUERIA',732+dx,117+dy,155,950,color)
    for(let k=0;k<3;k++)for(const x of [60,1149]){
      const a=x+dx+53*k
      g.beginPath();g.moveTo(a,113+dy);g.lineTo(a+36,74+dy);g.lineTo(a+36,152+dy)
      g.fillStyle=color===red?'#367345':color;g.fill()
    }
  }
  g.fillStyle=red;g.beginPath();g.moveTo(1335,141);g.bezierCurveTo(1462,166,1371,185,1454,155)
  g.lineTo(1536,146);g.lineTo(1536,135);g.closePath();g.fill()
  // Weathered limewash over old planks, kept clear of the display below.
  grain(0,0,1536,220,3004,'#64472d')
  grain(0,0,1536,220,5105,'#fff7e2')
  rect(0,224,864,472,'#171917')
  text('EL JEFE’S',432,292,66,642,'#f6cb4d')
  for(let i=0;i<3;i++){
    const x=147+i*286
    rect(x-127,344,254,5,i===1?'#bb4232':'#639672')
    text(['TACOS','BURRITOS','BOWLS'][i],x,393,43,239,white)
  }
  text('QUESADILLAS     •     NACHOS     •     ENSALADAS',432,477,31,810,'#ecede7')
  text('BREAKFAST    •    LUNCH    •    DINNER    •    LATE NIGHT',432,552,26,791,'#f2cf7c')
  rect(42,605,780,2,'#507265')
  text('HARVARD SQUARE',432,649,31,728,white)
  rect(872,224,270,350,'#162322')
  for(const [i,s] of ['TRY OUR','NEW','REWARDS','PROGRAM'].entries())text(s,1007,273+i*44,39,249,'#8de4c8')
  text('EL JEFE’S',1007,474,33,218,'#ffc440')
  for(let i=0;i<6;i++)rect(915,505+i*7,181-(i%3)*8,3,'#fff1d6')
  rect(1150,224,380,224,'#f9edd5')
  text('NEW IN',1396,267,48,206,ink);text('TOWN',1396,320,55,187,ink)
  text('HORCHATA',1396,398,32,233,red)
  rect(1174,298,89,108,'#b07e49');rect(1167,290,104,17,'#5a4c32')
  rect(1150,456,380,122,white)
  text('ORDER THIS WAY',1340,496,34,352,ink)
  text('‹ ‹ ‹ ‹ ‹',1340,547,56,285,red)
  rect(872,588,664,180,'#b47641')
  for(const v of [634,682,727])rect(872,v,664,1,'#7b4c32')
  grain(872,588,664,180,1761,'#451c0c')
  rect(0,700,864,68,'#e7dcc4')
  for(const [i,name,first,last] of [
    [0,'TACOS','Pollo Asado','Carne Asada'],[1,'BURRITOS','Carnitas','Chorizo'],
    [2,'BOWLS','Vegetariano','Camarones'],[3,'SIDES','Chips & Salsa','Guacamole'],
    [4,'BEBIDAS','Horchata','Jarritos'],[5,'TOPPINGS','Pico de Gallo','Sour Cream'],
    [6,'POSTRE','Flan','Churros']
  ]){
    const x=i*123+62
    rect(x-61,703,122,17,'#77654e')
    g.save();g.translate(x,0);g.scale(.584,1)
    text(name,0,714,15,142,white)
    text(first,0,733,15,166,ink);text(last,0,754,15,166,ink)
    g.restore()
    rect(x-62,703,1,64,ink)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}

function graphics(B,f,x,y,z,w,h,key,table=false){
  const [u,v,du,dv]=tiles[key],a=(u+2)/1536,b=(u+du-2)/1536,c=1-(v+dv-2)/768,d=1-(v+2)/768
  const p=(s,t)=>f.at(x+s*w/2,y+(table?0:t*h),z-(table?t*h:0))
  const A=p(-1,0),D=p(1,1)
  B.tri(decal,0xffffff,[A,p(1,0),D],[[a,c],[b,c],[b,d]])
  B.tri(decal,0xffffff,[A,D,p(-1,1)],[[a,c],[b,d],[a,d]])
}

// A turned profile with separate metal rims for bowls, lids and cups.
function vessel(B,f,x,y,z,r,h,R,color,n=12){
  const pt=(i,t)=>f.at(x+Math.cos(i*tau/n)*(t?R:r),y+t*h,z+Math.sin(i*tau/n)*(t?R:r))
  for(let i=0;i<n;i++){
    B.quad('solid',color,pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1))
    B.tri('solid',color,[pt(i,1),pt(i+1,1),f.at(x,y+h,z)])
  }
}
function canopy(B,f){
  const box=(...args)=>B.block(f,...args)
  box(0,2.946,-.343,7.468,1.278,1.229,0x91b7ad)
  box(-.463,3.064,.318,1.607,.841,.075,black)
  graphics(B,f,-.463,3.092,.357,1.544,.782,'screen')
  box(.304,3.074,.358,.014,.014,.006,green,bulb)
  box(0,2.109,-.04,7.312,.664,.788,0xbb9151)
  for(const y of [2.087,2.769])box(0,y,-.046,7.379,.037,.859,gold)
  for(const s of [-1,1])box(s*3.669,2.107,.005,.035,.662,.776,gold)
  graphics(B,f,0,2.124,.359,7.297,.637,'fascia')
  for(const x of [-3.556,-1.195,1.195,3.556]){
    box(x,1.012,.545,.036,1.08,.052,enamel)
    box(x,2.066,.34,.038,.036,.461,enamel)
    B.quad('solid',enamel,f.at(x,1.207,.542),f.at(x,1.238,.542),f.at(x,1.523,.2),f.at(x,1.523,.166))
    box(x,1.501,.275,.035,.036,.534,enamel)
    box(x,1.511,.029,.043,.603,.05,enamel)
    for(const z of [-.255,.197]){
      box(x,2.801,z,.039,.169,.038,enamel)
      box(x,2.928,z,.108,.023,.102,enamel)
    }
  }
  for(const z of [-.319,.235])box(0,2.069,z,7.16,.018,.072,0xffe6af,bulb)
  for(const x of [-2.847,-1.713,-.386,.949,2.511]){
    vessel(B,f,x,2.802,0,.175,.042,.204,0x9f4525)
    vessel(B,f,x,2.839,0,.097,.099,.057,0xc99552)
  }
  box(0,2.821,-.389,7.081,.04,.031,0xffe8b4,bulb)
}
function counter(B,f){
  const box=(...args)=>B.block(f,...args)
  box(0,.014,.16,7.206,.915,.747,shadow)
  box(0,.028,.522,7.225,.072,.052,black)
  box(0,.925,.176,7.349,.086,.848,steel)
  box(0,1.002,.586,7.346,.016,.047,bright)
  // Zinc is folded in section. Recessed valleys stay visible at a low angle.
  for(let i=0;i<89;i++)for(let j=0;j<2;j++){
    const u=-3.605+(i+j*.5)*.081
    const a=.539+.024*j,b=.563-.024*j
    B.quad('solid',j?0xaaa9a1:0xbcbab4,f.at(u,.097,a),f.at(u+.0405,.097,b),f.at(u+.0405,.925,b),f.at(u,.925,a))
  }
  graphics(B,f,.284,.42,.571,.375,.13,'order')
  for(let i=0;i<6;i++){
    const a=-3.56+i*1.186,b=a+1.186
    if(i>0){
      B.panel(f,glass,(a+b)/2,1.016,.545,1.167,.508,0xd5e4df)
      B.quad(glass,0xd5e4df,f.at(a,1.525,-.027),f.at(b,1.525,-.027),f.at(b,1.525,.544),f.at(a,1.525,.544))
      box((a+b)/2,1.517,.538,1.182,.012,.018,0x93ae9e)
    }
    box(a,1.014,.548,.04,.519,.052,enamel)
    box(a,1.011,.548,.085,.015,.084,0xb0332f)
    box(a,1.527,.548,.051,.011,.065,bright)
  }
  for(const [x,w,h,key] of [[.415,.168,.234,'rewards'],[.663,.246,.14,'new']]){
    box(x,1.17,.565,w+.016,h+.017,.023,black)
    graphics(B,f,x,1.178,.579,w,h,key)
  }
}

// Vary the silhouette and colour of the contents along the steam table.
// Each mound shares its edge vertices instead of stacking little cubes.
function filling(B,f,x,y,z,w,d,h,color,seed,n=11,m=5){
  const ripple=(i,j)=>Math.sin(i*12.81+j*7.837+seed*5.99)*.5+.5
  const point=(i,j)=>{
    const edge=i===0||i===n||j===0||j===m
    const r=ripple(i,j)
    return f.at(x+w*((i+(edge?0:r*.56-.28))/n-.5),
      y+(edge?0:h*(.12+.88*r)),z+d*((j+(edge?0:.25-.5*r))/m-.5))
  }
  const colors=[color,((color>>1)&0x7f7f7f)+((color>>2)&0x3f3f3f),color,((color>>2)&0x3f3f3f)*3+0x38362b]
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=point(i,j),c=point(i+1,j+1)
    B.tri('solid',colors[(i*3+j*j+seed)%4],[a,point(i+1,j),c])
    B.tri('solid',colors[(i+j*5+seed+2)%4],[a,c,point(i,j+1)])
  }
}
function pans(B,f){
  const box=(...args)=>B.block(f,...args)
  const shades=[0x7c4928,0xd6b357,0xbd5e32,0x965029,0xb67844,0x78452b,
    0xa6bc52,0xd74329,0x64332e,0xf2d784,0x7d9e42,0xefe5c7]
  for(const [x0,n,w] of [[-2.07,4,.491],[1.379,5,.444]]){
    for(let i=0;i<n;i++)for(let j=0;j<2;j++){
      const x=x0+(i+.5)*w,z=.08+.271*j
      const tint=shades[(i+j*5+(x0<0?4:0))%shades.length]
      box(x,1.013,z,w-.011,.041,.266,steel)
      box(x,1.053,z,w-.029,.006,.251,shadow)
      filling(B,f,x,1.059,z,w-.054,.221,.026+.007*(i%3),tint,i+j*4)
      const s=(i+j)%2?1:-1
      box(x+.04*s,1.071,z,.066,.017,.067,steel)
      for(const d of [0,.015]){
        const a=x+.054*s,b=x+.169*s
        B.quad('solid',bright,f.at(a,1.079,z+d),f.at(a+.014,1.079,z+d),f.at(b+.014,1.252,z+d-.036),f.at(b,1.252,z+d-.036))
      }
      box(x+.18*s,1.246,z-.032,.034,.018,.038,shadow)
    }
  }
  // Paper soup cups and nested white and kraft takeaway cartons.
  for(const [x,h,r,c] of [[-2.275,.29,.057,cream],[-2.132,.22,.057,bright],[.061,.318,.078,cream],[.277,.432,.108,0xb58c56],[.972,.415,.119,cream],[1.225,.275,.096,0xdab37d]]){
    vessel(B,f,x,1.015,.361,r,h,r,c)
    vessel(B,f,x,1.015+h,.361,r,.038,r*.72,c)
    for(let j=.015;j<h;j+=.022){
      const p=(i,t)=>f.at(x+Math.cos(i*tau/12)*(r+.002),1.015+j+t,.361+Math.sin(i*tau/12)*(r+.002))
      for(let i=0;i<12;i++)B.quad('solid',bright,p(i,0),p(i+1,0),p(i+1,.004),p(i,.004))
    }
  }
  for(const [x,h] of [[.533,.37],[.747,.426]]){
    box(x,1.013,.345,.207,h,.257,cream)
    for(let k=.018;k<h;k+=.024)box(x,1.012+k,.345,.212,.004,.261,0xf6f0e1)
    box(x,1.015+h,.345,.18,.026,.231,0xfbf7ec)
  }
  for(let i=0;i<11;i++)box(-.042+i*.004,1.011+.006*i,.093,.222,.006,.145,cream)
  // Point-of-sale base, clerk-facing screen and small card reader.
  box(-3.063,1.014,.291,.458,.082,.379,black)
  box(-3.063,1.092,.295,.074,.178,.077,steel)
  box(-3.063,1.183,.281,.364,.228,.043,black)
  box(-3.063,1.194,.306,.337,.191,.012,0x293c40)
  box(-3.063,1.211,.314,.258,.103,.005,0x457175)
  box(-2.689,1.014,.482,.158,.113,.16,black)
  box(-2.689,1.079,.565,.129,.045,.009,0x6ac4bf)
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)
    box(-2.739+i*.026,1.027+j*.018,.565,.019,.011,.009,i===4?(j?redKey:green):steel)
}
function cookline(B,f){
  const box=(...args)=>B.block(f,...args)
  box(0,.024,-1.121,7.261,2.96,.105,shadow)
  for(let i=0;i<9;i++)box(-3.224+i*.806,.801,-1.054,.794,1.916,.024,i%2?0xa5a5a0:steel)
  box(0,.041,-.808,7.207,.817,.539,0x949693)
  box(0,.857,-.782,7.247,.073,.619,bright)
  box(.248,1.926,-.825,6.735,.071,.529,steel)
  box(.248,1.929,-.555,6.735,.016,.024,bright)
  box(.247,1.902,-.848,6.556,.02,.116,0xffefcd,bulb)
  box(0,2.26,-.734,7.215,.624,.674,steel)
  box(0,1.906,-.51,6.806,.241,.048,shadow)
  graphics(B,f,0,1.92,-.484,6.754,.216,'menu')
  for(let i=0;i<13;i++)box(-3.312+i*.55,2.109,-.783,.531,.146,.454,0x969995)
  for(const x of [-2.92,-1.65,.16,1.641,3.395]){
    box(x,1.999,-.708,.024,.256,.034,greyIron)
    box(x,1.913,-.781,.059,.029,.532,shadow)
  }
  for(const [x,y,n] of [[-.744,1.997,3],[.065,1.997,2],[1.447,1.997,4],[.143,1.49,3],[2.743,1.49,2]]){
    const w=.33
    for(let i=0;i<n;i++){
      const u=x+(i-(n-1)/2)*.354
      box(u,y,-.782,w-.025,.093,.349,steel)
      box(u,y+.093,-.782,w,.019,.388,bright)
      box(u,y+.113,-.782,w-.038,.022,.333,shadow)
      if(i%2===0)box(u,y+.135,-.782,.108,.024,.042,black)
    }
  }
  box(.168,1.436,-.823,1.862,.054,.428,steel)
  box(2.865,1.436,-.823,1.072,.054,.428,steel)
  for(const x of [-.543,.789,2.45,3.272])box(x,1.489,-.995,.026,.444,.026,shadow)
  // Stove with inset black griddle and chrome-edged row of controls.
  box(-1.497,.929,-.758,1.397,.231,.617,steel)
  box(-1.497,1.155,-.764,1.353,.03,.574,black)
  for(const x of [-2.161,-.833])box(x,1.18,-.758,.023,.09,.59,bright)
  box(-1.497,.952,-.436,1.343,.143,.031,black)
  for(let j=0;j<6;j++){
    const u=-2.028+j*.21
    box(u,.982,-.416,.101,.084,.028,shadow)
    box(u+.004,1.001,-.397,.036,.058,.032,steel)
  }
  filling(B,f,-1.51,1.187,-.734,1.103,.442,.082,0x97532d,3,26,11)
  // Rice warmers, panini presses and metal holding cabinet.
  for(const x of [.424,2.046]){
    vessel(B,f,x,.93,-.764,.211,.073,.206,greyIron)
    vessel(B,f,x,1.001,-.764,.243,.221,.25,0xe2ded1)
    vessel(B,f,x,1.22,-.764,.262,.052,.21,steel)
    box(x,1.271,-.766,.146,.028,.044,black)
    box(x,.94,-.546,.157,.073,.053,black)
    box(x+.037,.963,-.513,.029,.021,.018,0xf45d32,bulb)
    for(const s of [-1,1])box(x+s*.267,1.164,-.766,.047,.043,.135,black)
  }
  for(const x of [-.309,1.262,2.933]){
    box(x,.934,-.74,.549,.128,.533,steel)
    box(x,1.062,-.74,.532,.021,.517,black)
    box(x,1.084,-.74,.535,.047,.498,shadow)
    for(const s of [-1,1])box(x+.208*s,1.118,-.529,.037,.135,.034,steel)
    box(x,1.251,-.529,.478,.026,.028,black)
    box(x,.947,-.469,.393,.076,.023,black)
    box(x+.13,.965,-.452,.036,.04,.022,redKey)
  }
  box(-2.926,.932,-.771,.912,.927,.516,steel)
  for(const y of [1.009,1.396]){
    box(-2.926,y,-.504,.844,.347,.014,black)
    box(-2.926,y+.046,-.49,.811,.223,.013,0x475049)
    box(-2.926,y+.281,-.463,.811,.029,.041,bright)
    box(-2.558,y+.019,-.448,.035,.034,.021,amberKey,bulb)
  }
}

function ledges(B,f){
  const box=(...args)=>B.block(f,...args)
  // Red expanded-metal modesty panels under the wood shelves. The open
  // diamonds are real gaps, leaving the corrugated metal visible beyond.
  for(const x of [-2.80,2.65]){
    const w=1.428,z=1.24
    box(x,.925,z,w,.081,.429,walnut)
    graphics(B,f,x,1.007,z+.213,w,.426,'wood',true)
    box(x,.989,z-.204,w,.105,.035,cedar)
    for(const s of [-1,1]){
      const u=x+s*(w/2-.04)
      box(u,.02,z-.126,.046,.909,.047,enamel)
      box(u,.018,z-.126,.105,.016,.14,enamel)
      box(u,.883,z,.053,.048,.369,enamel)
      box(x+s*(w/2-.012),.974,z,.025,.124,.425,cedar)
    }
    const start=x-.643
    for(const h of [.11,.842])box(x,h,z-.126,1.329,.041,.036,enamel)
    for(const s of [-1,1])for(let u=-.426;u<1.29;u+=.044){
      const a=Math.max(u,0),b=Math.min(u+.426,1.286)
      if(b-a<.004)continue
      const p=(k,t)=>f.at(start+k+t,.496+s*((k-u)/.426-.5)*.702,z-.117)
      B.quad('solid',enamel,p(a,0),p(a,.006),p(b,.006),p(b,0))
    }
    for(const side of [-1,1]){
      const u=x+side*.348,v=1.727
      box(u,.663,v,.352,.061,.35,green)
      box(u,.724,v,.106,.003,.029,black)
      for(const a of [-1,1]){
        for(const b of [-1,1]){
          const p=(i,j,h)=>f.at(u+a*(i+.021),h,v+b*(j+.019))
          B.quad('solid',green,p(.17,.17,.017),p(.17,.133,.017),p(.125,.071,.674),p(.125,.125,.674))
          B.quad('solid',green,p(.17,.17,.017),p(.133,.17,.017),p(.071,.125,.674),p(.125,.125,.674))
          box(u+a*.18,.006,v+b*.18,.041,.023,.041,black)
        }
        box(u,.209,v+a*.168,.339,.025,.022,green)
        box(u+a*.168,.209,v,.023,.025,.339,green)
      }
    }
  }
}

export function addTaqueria(B,f){
  canopy(B,f)
  counter(B,f)
  B.fine(()=>{
    cookline(B,f)
    pans(B,f)
    ledges(B,f)
  })
}
