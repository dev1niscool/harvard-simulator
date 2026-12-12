// Western teaching wing. Room outlines follow the public Behnisch ground
// plan. Bench equipment and seating follow Harvard SEAS's Active Learning
// Labs and Classrooms tours. Contents are illustrative, doors left open.
const white=0xf6f5ef,off=0xe0e2df,alu=0xc1c4c3,grey=0x818486,ink=0x27272b,
  steel=0x505154,red=0xeb3928,amber=0xffbc18,lemon=0xe3db47,oak=0xdeb47d,
  glass=0x9dbac5,light=0xfff8e8,pi=Math.PI

// Local x points forward, z across. The same frame handles the faceted
// lecture benches, angled glazed corners and chairs around seminar tables.
function frame(B,x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  return (u,y,v,w,h,d,color,style='plain',solid=false)=>{
    const p=[x+c*u+s*v,y,z-s*u+c*v,w,h,d]
    B.box(...p,color,style,a)
    if(solid)B.solid(...p,a)
  }
}
function partition(B,x,z,X,Z,color=white,opening=false){
  const length=Math.hypot(X-x,Z-z),a=-Math.atan2(Z-z,X-x)
  const part=frame(B,(x+X)/2,(z+Z)/2,a)
  if(color!==glass&&!opening){
    part(0,2.68,0,length,5.36,.16,color,'plain',true)
    part(0,.078,0,length,.156,.185,color===ink?steel:alu,'metal')
    return
  }
  const top=opening?2.78:3.8
  part(0,(5.36+top)/2,0,length,5.36-top,.192,color===glass?white:color,'plain',true)
  part(0,top,0,length,.09,.22,color===ink?steel:alu,'metal')
  for(const k of [-1,1])part(k*(length-.06)/2,top/2,0,.075,top,.106,alu,'metal')
  if(opening)return
  const n=Math.ceil(length/1.62)
  // A single pane with joints avoids double-tinting both sides of a box.
  B.quad([x,0,z],[X,0,Z],[X,top,Z],[x,top,z],glass,'glass')
  B.solid((x+X)/2,top/2,(z+Z)/2,length,top,.04,a)
  part(0,.04,0,length,.08,.1,alu,'metal')
  for(let i=1;i<n;i++)part(length*(i/n-.5),top/2,0,.016,top,.026,grey,'metal')
}
function front(B,x,end,z,door,color=glass){
  partition(B,x,z,door-1.24,z,color)
  partition(B,door-1.24,z,door+1.24,z,color,true)
  partition(B,door+1.24,z,end,z,color)
}
function panel(B,x,z,w,s=1){
  B.box(x,2.23,z,w,1.74,.105,steel)
  B.box(x,2.235,z+s*.063,w-.09,1.65,.03,white)
  B.box(x,1.37,z+s*.136,w-.05,.04,.19,alu,'metal')
  for(let i=0;i<3;i++)B.box(x-.4+i*.23,1.406,z+s*.167,.162,.029,.03,[ink,red,0x265896][i])
}
function lightBar(B,x,z,d,y=4.1){
  for(const s of [-1,1])B.box(x,(y+5.36)/2,z+s*(d/2-.17),.015,5.36-y,.015,grey)
  B.box(x,y,z,.187,.137,d,white,'metal')
  B.box(x,y-.077,z,.152,.034,d-.02,light,'emit')
}
function laptop(B,x,y,z,s=1){
  B.box(x,y+.013,z,.373,.025,.263,alu,'metal')
  B.box(x,y+.03,z,.345,.012,.153,ink)
  B.box(x,y+.142,z-s*.134,.373,.25,.016,ink)
  B.box(x,y+.142,z-s*.123,.35,.218,.006,0xb4dbf2,'emit')
  for(let i=0;i<4;i++)B.box(x-.12+i*.071,y+.082+i*.014,z-s*.118,.045,.067+i*.023,.005,i%2?0x16778b:0xe48c43)
}
function bench(B,x,z,birch){
  const top=birch?oak:white
  B.box(x,.93,z,3.18,.09,1.46,top,birch?'wood':'plain')
  B.solid(x,.489,z,3.15,.978,1.44)
  for(const i of [-1,1]){
    for(const s of [-1,1])B.box(x+i*1.41,.46,z+s*.602,.082,.92,.082,off,'metal')
    B.box(x+i*1.41,.21,z,.08,.064,1.18,off,'metal')
    B.box(x,.823,z+i*.675,2.93,.121,.062,birch?steel:off,'metal')
    if(birch)for(let k=-4;k<=4;k++)B.box(x+k*.33,.82,z+i*.714,.162,.065,.03,ink)
  }
  B.box(x,.22,z,2.83,.08,.068,alu,'metal')
}
function cabinet(B,x,z,w,s=1){
  B.box(x,.108,z,w-.08,.2,.61,grey)
  B.box(x,.5,z,w,.78,.687,off)
  const n=Math.max(1,Math.round(w/.79))
  for(let i=0;i<n;i++){
    const a=x+(i-(n-1)/2)*w/n
    const count=i%2?1:3
    for(let j=0;j<count;j++){
      const h=.77/count,y=.887-j*h
      B.box(a,y-h/2,z+.35*s,w/n-.017,h-.011,.037,white)
      B.box(a,y-.076,z+.398*s,.339,.028,.023,grey,'metal')
    }
  }
}
// Enclosed desktop printer and a spool of bright filament.
function printer(B,x,z,k){
  const filament=[0x1e9aad,red,amber,0x77b267][k%4]
  for(const y of [1.054,1.704])B.box(x,y,z,.69,.129,.593,ink,'metal')
  for(const s of [-1,1]){
    B.box(x+s*.315,1.37,z,.056,.587,.58,steel)
    B.box(x+s*.25,1.4,z-.13,.025,.536,.025,alu,'metal')
  }
  B.box(x,1.384,z-.27,.564,.57,.046,ink)
  B.box(x,1.182,z,.55,.04,.46,alu)
  B.box(x,1.52,z-.085,.575,.041,.065,alu)
  B.box(x,1.467,z,.126,.122,.156,grey)
  B.rod([x,1.201,z],[x,1.337,z],.126,filament,'plain',.072,8)
  B.box(x+.156,1.059,z+.306,.215,.081,.016,0x73cdec,'emit')
  B.quad([x-.291,1.115,z+.287],[x+.291,1.115,z+.287],[x+.291,1.64,z+.287],[x-.291,1.64,z+.287],glass,'glass')
  B.rod([x,1.953,z-.1],[x,1.953,z+.1],.189,filament,'plain',.189,12)
  for(const s of [-1,1])B.rod([x,1.953,z+s*.102],[x,1.953,z+s*.126],.204,ink,'metal',.204,12)
  B.box(x,1.95,z+.131,.067,.067,.018,alu)
}
function reel(B,x,z,sgn){
  B.box(x,4.26,z,.051,.515,.054,alu,'metal')
  B.rod([x-.153,4.01,z],[x+.153,4.01,z],.289,ink,'metal',.289,12)
  for(const q of [-1,1]){
    B.rod([x+q*.153,4.01,z],[x+q*.181,4.01,z],.241,steel,'metal',.241,10)
    B.box(x+q*.2,4.01,z,.04,.086,.085,0xf88627)
  }
  const cord=sgn<0?0xf6b91a:0xe75128
  B.beam([x,3.83,z],[x+.083,2.56,z+.113],.026,.026,cord)
  B.beam([x+.083,2.56,z+.113],[x+.3,1.046,z+.24*sgn],.024,.024,cord)
  B.box(x+.287,1.08,z+.223*sgn,.082,.228,.076,ink)
}
function workshop(B){
  partition(B,8.55,8.2,15.4,18.35,glass)
  partition(B,15.4,18.35,19.76,19.6,glass)
  partition(B,19.76,19.6,22.24,19.6,glass,true)
  partition(B,22.24,19.6,32,19.6,glass)
  partition(B,32,.15,32,9.45)
  partition(B,32,9.45,32,12.22,glass,true)
  partition(B,32,12.22,32,19.6,glass)
  front(B,32,53,19.6,47)
  partition(B,53,.13,53,19.6)
  for(const x of [15,23,31,39,46,52])for(const z of [2.14,15.65]){
    B.box(x,2.69,z,.555,5.38,.555,white,'concrete')
    B.solid(x,2.69,z,.555,5.38,.555)
  }
  // A few wheeled project carts along the side aisle.
  for(const z of [6.1,15.3]){
    const x=29.562
    B.solid(x,.474,z,.736,.948,1.43)
    for(const i of [-1,1])for(const j of [-1,1]){
      B.box(x+i*.341,.567,z+j*.67,.037,.971,.037,grey,'metal')
      B.box(x+i*.341,.071,z+j*.67,.093,.141,.106,ink)
    }
    for(const y of [.174,.576,.919])B.box(x,y,z,.761,.066,1.434,red,'metal')
    for(const i of [-1,1]){
      B.box(x,.347,z+i*.32,.559,.251,.493,alu)
      B.box(x-.281,.381,z+i*.32,.013,.067,.194,steel)
    }
    B.box(x,1.113,z,.453,.314,.797,steel)
    B.box(x-.23,1.111,z-.121,.017,.245,.444,ink)
    B.box(x-.246,1.111,z-.121,.019,.192,.388,0x286987,'emit')
    for(const y of [1.054,1.173])B.box(x-.247,y,z+.211,.044,.067,.069,alu)
  }
  for(const x of [16,20.7,24,27.85,34.52,38.14,41.9,46.7,50.75]){
    for(const z of [4.96,13.38])lightBar(B,x,z,6.7)
    B.box(x-.63,4.72,9.42,.438,.298,17.99,off,'metal')
    B.box(x-.63,4.54,9.42,.23,.067,17.99,alu)
  }
  for(let i=0;i<7;i++){
    const z=1.82+i*2.64
    B.box(34,5.018,z,37,.354,.236,white)
    B.box(34,4.52,z+.261,37,.112,.184,off)
    for(const x of [18,25,36,43,49]){
      B.box(x,4.885,z-1,.133,.386,.088,alu)
      B.box(x,4.691,z-1,.566,.046,.113,alu)
    }
  }
  for(const x of [17.96,25.88,36.55,43.92]){
    B.box(x,4.47,10,.218,.168,16,off,'metal')
    for(const z of [5.36,9.27,13.27,17.21]){
      if(x<30)reel(B,x,z,z<10?1:-1)
      else{
        B.box(x,4.082,z,.151,.637,.151,alu)
        B.box(x,3.713,z,.309,.169,.357,white)
        B.box(x,3.62,z,.239,.03,.239,light,'emit')
      }
    }
  }
  for(const x of [17.96,25.88,36.55,43.92])for(let i=0;i<4;i++){
    const z=[5.36,9.27,13.27,17.21][i],birch=x<30
    bench(B,x,z,birch)
    if(!birch){
      cabinet(B,x-.96,z,.813,i%2?1:-1)
      if(i%2===0){
        for(const s of [-1,1])B.box(x+s*1.43,1.594,z,.062,1.24,.092,off,'metal')
        for(const y of [1.59,2.196]){
          B.box(x,y,z,2.995,.061,.493,white)
          B.box(x,y-.046,z,.11,.034,.409,light,'emit')
        }
        for(let k=0;k<4;k++)B.box(x+.164+k*.261,1.752,z,.199,.25,.386,k%3?alu:amber)
      }
    }
    for(const s of [-1,1])for(const t of [-1,1]){
      if(!birch&&t<0)continue
      const u=x+t*(.83+i*.051),v=z+s*(.886+.037*s*t)
      if(birch){
        B.box(u,.626,v,.438,.076,.369,red,'metal')
        B.box(u,.665,v,.12,.005,.025,ink)
        for(const a of [-1,1]){
          for(const b of [-1,1])B.beam([u+.188*a,.62,v+.157*b],[u+.241*a,.02,v+.201*b],.034,.033,red,'metal')
          B.box(u,.225,v+a*.18,.43,.029,.03,red)
        }
      }else{
        B.rod([u,.12,v],[u,.628,v],.034,steel,'metal',.034,5)
        B.box(u,.638,v,.463,.097,.413,0xf3a026)
        B.box(u,.843,v+s*.198,.46,.358,.062,0xf3a026)
        for(const a of [-1,1]){
          B.box(u,.085,v,.597,.063,.058,steel,'metal',a*.785)
          for(const b of [-1,1])B.box(u+a*.193,.041,v+b*.193,.06,.082,.064,ink)
        }
        B.box(u,.302,v-s*.143,.459,.023,.048,alu,'metal')
      }
    }
    if(i%2===0||birch)laptop(B,x+.911,.977,z-.322,-1)
    B.box(x-.838,.998,z+.337,.418,.034,.319,i%2?0x267488:amber)
    B.box(x-.814,1.019,z+.328,.385,.012,.308,white)
    B.box(x-.703,1.04,z+.269,.016,.016,.199,ink)
  }
  for(const x of [18,26,37,45,50]){
    const w=x===50?3.5:6.9
    B.box(x,.934,.93,w,.094,.924,white)
    B.solid(x,.5,.93,w,1,.9)
    cabinet(B,x,.93,w-.062)
    if(x<30)for(let i=0;i<4;i++)printer(B,x-2.19+i*1.487,1.018,i)
  }
  for(const z of [4.15,8.42,14,17.8]){
    B.box(52.1,1.51,z,1.38,3.02,3.237,white)
    B.solid(52.1,1.51,z,1.38,3.02,3.237)
    B.box(51.37,1.736,z,.11,1.588,2.967,alu,'metal')
    B.box(51.3,1.736,z,.061,1.425,2.86,0xc5d7dc)
    B.box(51.04,.943,z,.646,.064,3.151,off)
    B.box(51.16,2.43,z,.318,.051,2.769,0xd4eaff,'emit')
    B.box(51.195,1.762,z,.073,1.371,.037,white)
    B.box(51.18,1.527,z,.06,.034,2.87,white)
  }
  for(const z of [4.26,16.11])for(const s of [-1,1]){
    B.box(32+s*.14,2.146,z,.12,2.118,5.41,ink)
    B.box(32+s*.207,2.146,z,.024,2.021,5.233,white)
  }
  B.text(26.6,4.359,19.706,6.3,.39,0,'Active Learning Labs',steel)
}

// Three curved banks of red, terracotta and saffron upholstered seats.
// One continuous sloped collision surface per strip lets people climb the
// aisles without catching against the little edges of the oak risers.
function auditorium(B){
  const wall=0x292728,trim=0x686368,maple=0xf1d29d,tan=0xe4bd88
  front(B,36,53,24,50.5,wall)
  partition(B,53,24,53,47.63,wall)
  partition(B,53,47.63,48.5,49,wall)
  partition(B,48.5,49,36,49,wall)
  partition(B,36,49,36,24,wall)
  B.box(44.5,.012,35.88,16.96,.024,23.81,maple,'wood')
  for(let j=0;j<14;j++){
    const x=37.56+1.043*j
    for(const z of [24.11,48.9]){
      if(z>48&&x>48.5)continue
      if(z<25&&x>48.5)continue
      B.box(x,2.593,z,1.026,5.079,.07,j%2?0x383538:0x323132,'rug')
    }
  }
  // The angled ceiling folds into shallow diamonds of warm maple.
  for(let i=0;i<6;i++)for(let j=0;j<8;j++){
    const x=36+17*(i+.5)/6,z=24+3*(j+.5)
    const h=4.852-.164*((i+j)%2),mid=[x,h,z]
    const rim=[[x-1.417,5.101,z-1.5],[x+1.417,5.101,z-1.5],[x+1.417,5.101,z+1.5],[x-1.417,5.101,z+1.5]]
    for(let k=0;k<4;k++)B.tri(mid,rim[k],rim[(k+1)%4],[0xe7c59f,0xf8d4aa,0xe8bf97,0xf1d4af][k],'wood')
    B.rod([x,h-.038,z],[x,h+.052,z],.071,light,'emit',.089,8)
  }
  for(const z of [28.75,36,43.25]){
    B.box(52.805,2.439,z,.179,3.651,6.986,ink)
    B.box(52.68,2.43,z,.093,3.45,6.784,0x6d7170)
    B.box(52.609,2.431,z,.092,3.28,6.621,0xe8f2f1,'emit')
    for(const y of [.439,4.431])B.box(52.648,y,z,.492,.105,7.14,steel,'metal')
    B.box(52.055,.03,z,.383,.016,6.45,steel)
    B.box(41.1,4.66,z,.049,1.24,.051,grey,'metal')
    B.box(41.1,4.018,z,.787,.393,.747,ink)
    B.rod([41.5,4.023,z+.094],[41.598,4.023,z+.094],.119,grey,'metal',.123,12)
    B.box(41.601,4.023,z+.094,.021,.117,.119,white,'emit')
    for(let n=0;n<6;n++)B.box(41.05+n*.051,4.054,z-.38,.018,.21,.018,steel)
    for(let n=0;n<4;n++){
      const v=z+(n-1.5)*1.7
      B.box(51.3,4.491,v,.022,.727,.019,grey)
      B.rod([51.3,4.441,v],[51.449,4.246,v],.098,off,'metal',.106,10)
      B.rod([51.45,4.246,v],[51.464,4.222,v],.088,light,'emit',.087,10)
    }
  }
  B.box(51.299,4.507,36,.048,.065,21.89,alu)
  for(const z of [25,32.39,39.64,46.91]){
    B.box(52.36,3.752,z,.554,1.266,.476,ink)
    for(let j=0;j<4;j++)B.box(52.073,3.288+j*.303,z,.024,.279,.468,steel,'rug')
  }
  const bend=z=>.0132*(z-36)**2,lip=z=>48+bend(z),rise=.168,tread=1.118,count=9
  for(let j=0;j<22;j++){
    const z=25+j,a=lip(z),b=lip(z+1),l=count*tread,y=.024+rise*count
    B.barrier([a,.024,z],[a-l,y,z],[b-l,y,z+1],[b,.024,z+1])
    B.barrier([a-l,y,z],[36.05,y,z],[36.05,y,z+1],[b-l,y,z+1])
    B.quad([a-l,y,z],[36.05,y,z],[36.05,y,z+1],[b-l,y,z+1],tan,'wood')
    for(let i=0;i<count;i++){
      const x=a-i*tread,X=b-i*tread,h=.024+(i+1)*rise
      B.quad([x,h,z],[X,h,z+1],[X-tread,h,z+1],[x-tread,h,z],i%2?maple:tan,'wood')
      B.quad([x,h,z],[X,h,z+1],[X,h-rise,z+1],[x,h-rise,z],0xb1895d,'wood')
      if(j===5||j===6||j===15||j===16)B.beam([x,h,z],[X,h,z+1],.023,.025,0x8f744e)
    }
  }
  for(const z of [25.077,46.923]){
    const x=lip(z)
    B.quad([x,.012,z],[x-count*tread,1.549,z],[36.064,1.549,z],[36.064,.012,z],tan,'wood')
    B.barrier([x,.012,z],[x-count*tread,1.549,z],[36.064,1.549,z],[36.064,.012,z])
  }
  const colors=[0xec7628,0xe15227,0xffab1c,0xd72634,0xd32d47,0xf48928,0xda4142]
  for(const [center,number] of [[27.654,7],[36,12],[44.346,7]])for(let i=0;i<count;i++){
    const y=.024+(i+1)*rise
    for(let k=0;k<number;k++){
      const z=center+(k-(number-1)/2)*.635,x=lip(z)-(i+.5)*tread
      const seat=frame(B,x,z,Math.atan(.0264*(z-36))),color=colors[(i*5+k*3+i*k+Math.round(center))%colors.length]
      seat(-.03,y+.223,0,.304,.414,.264,ink)
      seat(0,y+.443,0,.471,.108,.532,color,'rug')
      seat(-.226,y+.706,0,.107,.649,.526,color,'rug')
      seat(-.25,y+1.032,0,.075,.025,.484,color,'rug')
      seat(.012,y+.329,.282,.428,.622,.074,color,'rug')
      seat(.01,y+.668,.282,.436,.036,.074,steel)
      if(k===0){
        seat(.012,y+.329,-.282,.428,.622,.074,color,'rug')
        seat(.01,y+.668,-.282,.436,.036,.074,steel)
      }
      B.solid(x,y+.49,z,.554,.971,.63,Math.atan(.0264*(z-36)))
    }
  }
  for(const z of [25.13,29.985,32.22,39.78,42.015,46.87]){
    const x=lip(z)
    for(let i=0;i<=count;i++){
      B.box(x-i*tread,1.068+rise*i-.503,z,.032,1.062,.032,alu,'metal')
    }
    B.beam([x,1.073,z],[x-count*tread,count*rise+1.073,z],.052,.052,maple,'wood')
  }
  for(const z of [28.775,42.565]){
    B.rod([37.05,1.47,z],[37.05,5.255,z],.37,0xc9bfaa,'concrete',.37,18)
    B.solid(37.05,3.25,z,.738,3.521,.738)
  }
  for(const z of [30.274,36,41.726]){
    B.box(36.096,3.57,z,.051,.228,.51,0x59b774,'emit')
    B.box(36.113,3.57,z,.056,.046,.4,light,'emit')
  }
  // AV cart, paired displays and presenter controls.
  B.box(50.183,.459,34.742,.662,.879,1.41,ink)
  B.box(50.183,.942,34.742,.815,.089,1.621,trim)
  B.solid(50.183,.5,34.742,.824,1,1.586)
  for(const s of [-1,1]){
    B.box(49.851,.977,34.743+.358*s,.042,.361,.066,alu,'metal')
    B.box(49.868,1.304,34.743+.358*s,.095,.397,.647,ink)
    B.box(49.921,1.304,34.743+.358*s,.018,.347,.59,0x367ca8,'emit')
  }
  B.beam([50.029,.984,34.099],[49.893,1.46,34.074],.016,.016,grey)
  B.beam([49.893,1.46,34.074],[50.242,1.521,34.098],.016,.016,grey)
  B.box(50.251,1.529,34.098,.076,.036,.039,ink)
  B.text(50.5,3.28,23.886,2.37,.357,pi,'Lecture Hall',white)
}

function yellowChair(B,x,y,z,a,rolling=false){
  const place=frame(B,x,z,a)
  place(0,y+.465,0,.43,.053,.46,amber)
  place(-.204,y+.68,0,.042,.411,.455,rolling?0xf1dcae:amber)
  if(rolling){
    for(const i of [-1,1])for(const j of [-1,1]){
      place(i*.171,y+.25,j*.194,.021,.454,.021,grey,'metal')
      place(i*.171,y+.046,j*.194,.079,.084,.049,ink)
    }
  }else{
    place(0,y+.261,0,.05,.394,.05,grey,'metal')
    for(const i of [-1,1])place(0,y+.085,i*.152,.398,.042,.027,grey,'metal')
    place(0,y+.092,0,.036,.041,.32,grey,'metal')
  }
}
function seminar(B){
  // Yellow soffits and the little six-sided tables visible through the
  // glass from the main hall. The outer partition tapers in plan.
  front(B,9.22,21.28,23.65,11)
  partition(B,21.28,23.65,25.31,35.71,glass)
  partition(B,9.322,23.65,9.322,35.71,lemon)
  partition(B,9.22,35.71,25.31,35.71)
  B.box(15.227,.012,29.687,11.84,.024,11.92,grey,'stone')
  B.tri([21.147,.024,23.727],[25.16,.024,35.616],[21.147,.024,35.616],grey,'stone')
  B.box(9.47,2.311,29.645,.116,2.294,9.634,ink)
  B.box(9.573,1.149,29.645,.262,.056,9.741,alu,'metal')
  for(const d of [25.41,32.305])B.box(9.69,1.223,d,.061,.041,.218,white)
  B.box(9.594,2.371,29.645,.187,1.914,3.462,steel)
  B.box(9.699,2.371,29.645,.042,1.79,3.339,0x111b27)
  B.text(9.725,2.433,29.645,2.45,.461,pi/2,'1.402',white)
  panel(B,15.487,35.56,7.38,-1)
  panel(B,21.79,35.56,4.615,-1)
  for(let i=0;i<6;i++)lightBar(B,10.68+i*1.926,29.83,10.621,4.122)
  for(const [x,z] of [[14.9,26.1],[18.735,26.1],[14.9,29.754],[18.735,29.754],[14.9,33.407],[18.735,33.407],[22.151,33.412]]){
    B.rod([x,.746,z],[x,.816,z],1.149,white,'plain',1.149,6)
    B.solid(x,.399,z,1.878,.798,1.902)
    for(let i=0;i<6;i++){
      const a=i*pi/3,s=Math.sin(a),c=Math.cos(a)
      if(i%2===0){
        B.box(x+.784*c,.383,z+.784*s,.068,.721,.068,grey,'metal')
        B.box(x+.784*c,.073,z+.784*s,.164,.083,.156,ink)
      }
      yellowChair(B,x-1.278*c,.024,z+1.278*s,a,true)
    }
    B.box(x,.824,z,.344,.015,.197,grey)
    if(x<16||z>32)laptop(B,x+.112,.823,z-.61,-1)
  }
  B.box(11.546,.81,29.46,.785,.076,2.053,white)
  B.solid(11.546,.41,29.46,.785,.829,2.053)
  for(const d of [-1,1]){
    B.box(11.546,.419,29.46+d*.784,.088,.742,.085,grey,'metal')
    B.box(11.546,.07,29.46+d*.784,.671,.078,.07,grey,'metal')
  }
  B.box(11.801,1.104,29.46,.046,.547,.058,steel)
  B.box(11.796,1.36,29.46,.067,.47,.761,ink)
  B.box(11.751,1.36,29.46,.021,.416,.71,0x5091a8,'emit')
}
function curvedClassroom(B){
  front(B,-13.81,6.6,23.65,4)
  partition(B,-13.81,23.65,-13.81,35.71,ink)
  partition(B,-13.81,35.71,6.6,35.71)
  partition(B,6.6,35.71,6.6,23.65,glass)
  B.box(-3.654,.012,29.683,20.123,.024,11.884,0xe6be86,'wood')
  B.box(-3.654,2.551,35.581,20.123,5.019,.067,amber)
  for(let k=0;k<3;k++){
    const z=26.082+k*3.611
    B.box(-13.609,2.329,z,.228,3.714,3.585,steel)
    for(const y of [1.419,3.258])B.box(-13.448,y,z,.101,1.763,3.488,0x4e5955)
    B.box(-13.34,.529,z,.429,.113,3.56,ink)
    B.box(-5.24,4.576,z,.059,1.21,.054,grey)
    B.box(-5.24,4.039,z,.542,.288,.681,white)
    B.box(-5.532,4.053,z+.121,.06,.197,.279,ink)
  }
  for(let i=0;i<7;i++)lightBar(B,-12.398+2.901*i,29.65,10.623,4.735)
  // White wraparound teaching counters and staggered yellow swivel seats.
  for(let i=0;i<5;i++){
    const x=-9.643+2.781*i
    for(const s of [-1,1])for(let j=0;j<5;j++){
      const v=(.5+j)*.782+1.051,z=29.682+s*v
      const u=x-.039*v*v,a=Math.atan(.078*s*v),local=frame(B,u,z,a)
      local(0,.812,0,.673,.074,.816/Math.cos(a),white,'plain',true)
      local(-.26,.573,0,.051,.476,.815/Math.cos(a),off)
      if(j%2===0)local(-.144,.405,0,.391,.776,.069,white)
      local(0,.853,0,.088,.013,.199,alu,'metal')
      yellowChair(B,u+.61*Math.cos(a),.02,z-.61*Math.sin(a),pi+a)
    }
  }
  for(const [x,z] of [[-11.776,25.144],[-11.622,34.081]])yellowChair(B,x,.012,z,0,true)
  B.box(-11.631,.946,31.785,.726,.089,1.656,white)
  B.box(-11.631,.472,31.785,.559,.907,1.422,off)
  B.solid(-11.631,.489,31.785,.726,.963,1.656)
  laptop(B,-11.627,1,31.822)
}
function south(B){
  // Smaller rooms deeper in the teaching wing keep the movable tables,
  // yellow seats and orange pleated curtains seen in the classroom tour.
  front(B,-13.81,6.6,37.3,4)
  partition(B,-13.81,37.3,-13.81,49.79)
  partition(B,6.6,37.3,6.6,49.79)
  partition(B,9.22,37.3,9.22,49.79)
  front(B,9.22,21.5,37.3,11)
  partition(B,21.5,37.3,21.5,49.8)
  for(const x of [-3.598,15.36]){
    const w=x<0?20.119:12.08
    B.box(x,.016,43.604,w,.032,12.391,0x999a93,'rug')
    for(let i=0;i<Math.floor(w/.168);i++){
      const u=x-w/2+.1+i*.168
      B.box(u,2.33,49.371,.182,4.63,.031,i%2?0xff8922:0xe87417,'rug',i%2?.399:-.399)
    }
    B.box(x,4.626,49.37,w,.138,.122,steel)
    for(let k=-1;k<=1;k++)lightBar(B,x+k*3.7,43.534,10.3,4.22)
    if(x<0){
      for(const k of [-1,1])lightBar(B,x+k*7.4,43.534,10.3,4.22)
      panel(B,x-4.533,37.488,7.217)
      panel(B,x+2.754,37.488,5.314)
    }else panel(B,x+.991,37.488,6.229)
  }
  for(const x of [-10.68,-5.034,.559,14.016,18.611]){
    B.box(x,.79,43.603,1.838,.075,5.134,white)
    B.solid(x,.413,43.603,1.838,.826,5.134)
    for(const s of [-1,1]){
      for(const k of [-1,1])B.box(x+s*.719,.408,43.603+k*2.326,.068,.765,.068,grey,'metal')
      B.box(x,.837,43.603+s*1.222,.226,.019,.458,grey,'metal')
      for(let i=0;i<5;i++)yellowChair(B,x+s*1.231,.031,43.603+(i-2)*1.01,s<0?0:pi,true)
    }
  }
}
export function addSecLabs(B){
  B.near(104)
  workshop(B)
  curvedClassroom(B)
  seminar(B)
  south(B)
  auditorium(B)
  B.near(0)
}
