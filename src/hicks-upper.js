// John Hicks House, second floor. Rooms and the projecting bay follow
// Kirkland's B-2 plan. Esther Stevens Fraser, Cambridge Historical Society
// Proceedings XX, pp. 110–112 and 123–124, records the splayed fireplace,
// turned stair, plain plaster and removable library shelving. The dark
// cases, white labels, conical lamps and ivory trim follow the 2021 Gazette
// visit (102021_Supernatural_167). Furnishings are an interpretation.
const Y=2.92,H=2.74,pi=Math.PI
const ivory=0xeee8d8,putty=0xc9bea6,oak=0x8e5537,mahogany=0x573225,cherry=0x704330
const ebony=0x291f1c,brown=0x38231f,brass=0xb48a4b,claret=0x7f2c33
const chalk=0xf2e8d1,mint=0xdce3d7,wheat=0xe6dcc6
const bindings=[0x682b26,0x81302b,0x314448,0x514437,0x232b40,0x752834,0x21343b,0x9f8145,0x7a4634,0x45372e,0x404b5e,0x996440,0x3f594d]

function frame(B,x,z,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const p=(u,y,v)=>[x+c*u+s*v,(B.floorY??Y)+y,z-s*u+c*v]
  const box=(u,y,v,w,h,d,col=mahogany,finish='wood',a=0)=>B.box(...p(u,y,v),w,h,d,col,finish,yaw+a)
  const solid=(u,y,v,w,h,d)=>B.solid(...p(u,y,v),w,h,d,yaw)
  const rod=(a,b,r,color=mahogany,style='wood',end=r,n=7)=>B.rod(p(...a),p(...b),r,color,style,end,n)
  const face=(u,y,v,w,h,col,finish='plain')=>B.quad(p(u-w/2,y-h/2,v),p(u+w/2,y-h/2,v),p(u+w/2,y+h/2,v),p(u-w/2,y+h/2,v),col,finish)
  const text=(u,y,v,w,h,str,ink=mahogany,bg=ivory)=>B.text?.(...p(u,y,v),w,h,yaw,str,ink,bg)
  return {p,box,solid,face,rod,text}
}

function architecture(B){
  const F=frame(B,0,0),{p,box,solid}=F
  function floor(l,r,b,t){
    box((l+r)/2,-.055,(b+t)/2,r-l,.11,t-b,0x845336)
    solid((l+r)/2,-.065,(b+t)/2,r-l,.13,t-b)
    const n=Math.round((t-b)/.161)
    for(let i=0;i<n;i++){
      const y=b+(i+.5)*(t-b)/n
      const tone=[0xac7956,0xa67450,0xb17d5a,0xab754f,0xb5805d][i%5]
      B.quad(p(l,.003,y-.5*(t-b)/n+.002),p(r,.003,y-.5*(t-b)/n+.002),
        p(r,.003,y+.5*(t-b)/n-.002),p(l,.003,y+.5*(t-b)/n-.002),tone,'wood')
    }
  }
  floor(.07,4.60,.06,6.08);floor(7.20,11.71,.06,6.08)
  floor(4.60,7.20,.06,1.30);floor(4.60,7.20,3.36,6.08)
  floor(4.42,10.59,6.08,12.68)
  function ceiling(l,r,b,t){
    box((l+r)/2,H+.041,(b+t)/2,r-l,.082,t-b,0xf9f4e9,'plaster')
    solid((l+r)/2,H+.041,(b+t)/2,r-l,.082,t-b)
  }
  ceiling(.07,4.60,.06,6.08);ceiling(7.20,11.71,.06,6.08)
  ceiling(4.60,7.20,.06,1.30);ceiling(4.60,7.20,3.36,6.08)
  ceiling(4.42,10.59,6.08,12.68)
  function wall(x,z,X,Z,col=mint){
    const w=Math.hypot(x-X,z-Z),f=frame(B,(x+X)/2,(z+Z)/2,Math.atan2(z-Z,X-x))
    f.box(0,H/2,0,w+.005,H,.1,col,'plaster')
    f.solid(0,H/2,0,w,H,.1)
    for(const [y,h,d,c] of [[.089,.178,.148,ivory],[.187,.026,.157,putty],[H-.062,.124,.154,ivory],[H-.025,.050,.219,ivory],[H-.139,.03,.166,putty]])
      f.box(0,y,0,w,h,d,c)
  }
  function door(x,z,w,a=0,closed=false){
    const f=frame(B,x,z,a)
    for(const s of [-1,1]){
      f.box(s*(w/2-.023),1.11,0,.083,2.22,.179,ivory)
      f.box(s*(w/2-.059),1.069,0,.028,2.138,.20,putty)
    }
    f.box(0,2.455,0,w,.571,.102,wheat,'plaster')
    f.box(0,2.167,0,w+.074,.112,.19,ivory)
    f.box(0,2.228,0,w+.123,.028,.217,putty)
    f.solid(0,2.425,0,w,.626,.097)
    if(!closed)return
    f.box(0,1.064,0,w-.088,2.128,.057,ivory);f.solid(0,1.064,0,w,2.128,.061)
    for(const s of [-1,1])for(const [y,h] of [[.488,.65],[1.303,.743],[1.884,.237]]){
      f.box(s*w*.19,y,.03,w*.323,h,.025,putty)
      f.box(s*w*.19,y,.047,w*.323-.042,h-.048,.023,ivory)
    }
    f.box(.33,1.011,.052,.063,.157,.03,brass,'metal')
    B.ball(...f.p(.33,1.041,.101),.04,.04,.04,brass,'metal')
  }
  wall(.11,.11,11.66,.11);wall(11.66,.11,11.66,6.03)
  wall(.11,.1,.11,1.74);wall(.11,4.43,.11,6.03)
  wall(.11,6.03,4.49,6.03);wall(7.21,6.03,11.66,6.03)
  wall(4.47,6.03,4.47,12.61,wheat);wall(4.47,12.61,10.52,12.61,wheat)
  wall(10.52,6.03,10.52,12.61,wheat)
  // South projecting bay follows the three exterior survey faces.
  for(const [x,z,X,Z] of [[.11,1.74,-.99,2.34],[-.99,2.34,-.99,3.76],[-.99,3.76,.11,4.43]]){
    wall(x,z,X,Z)
    sash(B,(x+X)/2,(z+Z)/2,Math.atan2(Z-z,x-X),.805)
  }
  const bay=[p(.11,.002,1.74),p(-.99,.002,2.34),p(-.99,.002,3.76),p(.11,.002,4.43)]
  B.quad(...bay,0xb07853,'wood');B.barrier(...bay)
  const top=bay.map(([x,,z])=>p(x,H,z));B.quad(...top,ivory,'plaster');B.barrier(...top)
  // Paired front rooms flank the central stack. Two doors from each room
  // reach the galleries on either side of the winding stair.
  for(const x of [4.6,7.2]){
    door(x,.706,1.19,pi/2);door(x,5.469,1.137,pi/2)
    wall(x,3.36,x,4.9,ivory)
    if(x>5)wall(x,1.30,x,3.36,wheat)
  }
  // A narrow hall separates the rear stair, the small service room and
  // the two rear reading rooms. Their outer walls step in on this floor.
  wall(4.47,6.03,5.81,6.03);wall(5.81,6.03,5.81,6.56)
  door(5.81,7.105,1.09,pi/2,true);wall(5.81,7.65,5.81,8.72)
  wall(4.47,8.72,5.59,8.72,wheat);door(6.284,8.72,1.388)
  wall(6.98,8.72,6.98,12.61,wheat)
  wall(7.21,6.03,7.21,6.25);door(7.21,6.805,1.11,-pi/2,true)
  wall(7.21,7.36,7.21,7.56);wall(6.98,7.56,10.52,7.56,wheat)
  door(7.102,7.992,.864,pi/2)
  wall(6.98,8.421,6.98,8.72)
  // The small cupboard behind the eastern reading room.
  wall(8.89,11.49,10.52,11.49,wheat);wall(8.89,11.49,8.89,12.61,wheat)
  door(9.70,11.424,1.075,pi,true)
  // Shallow floor covering under the upper-level entry hall.
  box(6.50,.011,7.041,1.02,.014,2.218,0x2e5453,'rug')
  for(let i=0;i<15;i++)box(6.50,.020,6.013+.143*i,.946,.003,.022,i%3?0x678582:0xd3b67f,'rug')
  for(const x of [1.18,3.54,5.9,8.26,10.62])sash(B,x,.11,0)
  for(const z of [1.532,4.558])sash(B,11.66,z,-pi/2)
  for(const z of [9.17,11.386])sash(B,10.52,z,-pi/2,.82)
  sash(B,5.723,12.61,pi,.86)
}

function sash(B,x,z,yaw,w=.911){
  const f=frame(B,x,z,yaw),{box,face}=f
  box(0,1.696,.088,w+.172,1.641,.102,ivory)
  box(0,1.696,.132,w,1.479,.039,0x978c78)
  for(let i=0;i<3;i++)for(let j=0;j<6;j++)
    face((i-1)*w*.313,1.113+j*.232,.154,w*.311,.233,[0xb9c8b1,0xcad7c1,0xd1ddc8,0xd4e1e0,0xe0ecf8,0xe7f3ff][j],'glass')
  for(const s of [-1,1]){
    box(s*w*.478,1.7,.171,.047,1.488,.087,ivory)
    box(s*w*.158,1.7,.171,.017,1.401,.024,ivory)
    box(s*(w*.5+.058),1.7,.143,.022,1.621,.016,putty)
  }
  for(let j=0;j<=6;j++)box(0,.995+j*.233,.171,w*.91,j===3?.058:j%3===0?.035:.017,.049,ivory)
  box(0,1.712,.216,.073,.036,.044,brass,'metal')
  box(0,.938,.174,w+.206,.064,.26,ivory)
  box(0,.855,.111,w+.084,.108,.083,ivory)
  box(0,2.473,.19,w+.09,.085,.146,ivory)
  box(0,2.382,.211,w-.055,.115,.052,0xd7cfb8,'rug')
  f.rod([w*.413,2.39,.248],[w*.413,2.016,.248],.004,0x958464,'plain')
}

function rail(B,x,z,X,Z){
  const L=Math.hypot(X-x,Z-z),f=frame(B,(x+X)*.5,(z+Z)*.5,Math.atan2(z-Z,X-x))
  f.solid(0,.501,0,L,1.002,.074)
  f.box(0,.043,0,L,.086,.087,ivory)
  f.box(0,.922,0,L,.078,.084);f.box(0,.966,0,L,.036,.112,cherry)
  const n=Math.ceil(L/.134)
  for(let i=1;i<n;i++){
    const u=L*(i/n-.5)
    f.box(u,.166,0,.043,.157,.043,ivory)
    for(const [a,b,r,s] of [[.239,.292,.025,.037],[.292,.42,.037,.014],[.42,.749,.014,.022],[.749,.811,.025,.035],[.811,.898,.035,.019]])
      f.rod([u,a,0],[u,b,0],r,ivory,'wood',s,6)
  }
  for(const u of [-L/2,L/2]){
    f.box(u,.501,0,.109,1.002,.109,ivory)
    f.box(u,.992,0,.131,.048,.131)
    f.rod([u,1.036,0],[u,1.137,0],.025,cherry,'wood',.052)
    B.ball(...f.p(u,1.133,0),.053,.037,.053,mahogany,'wood')
  }
}

// The B-3 drawing carries the front stair through a second turn.
// Build thin, open-backed flights over the lower stairs so the existing
// turning landing remains walkable below, in both directions.
function atticStair(B){
  const {box,solid,p,rod}=frame(B,0,0)
  const rise=2.92/16,run=.22
  for(const back of [false,true]){
    const z=back?2.845:1.815,side=back?3.36:2.33
    const height=i=>(back?16-i:i+1)*rise
    for(let i=0;i<7;i++){
      const x=4.60+(i+.5)*run,h=height(i)
      solid(x,h-.082,z,run,.164,1.03)
      box(x,h-.104,z,run,.204,1.028,ivory)
      box(x,h-.019,z,run+.015,.038,1.03,mahogany)
      box(x,h+.002,z,run,.004,.645,0x36564a,'rug')
      for(const s of [-1,1])box(x,h+.004,z+s*.28,run,.003,.019,0xd7b477,'rug')
      for(const dx of [-.05,.05]){
        const a=x+dx,y=h+.897+(back?-1:1)*dx*rise/run
        rod([a,h,side],[a,y,side],.017,ivory)
        for(const e of [.144,.63])rod([a,h+e,side],[a,h+e+.117,side],.032,ivory,'wood',.019)
      }
    }
    const edgeHeight=i=>height(i)+.897
    B.beam(p(4.71,edgeHeight(0),side),p(6.03,edgeHeight(6),side),.081,.077,mahogany)
    B.beam(p(4.71,height(0)-.19,z),p(6.035,height(6)-.19,z),.089,1.031,ivory,'plaster')
    for(const i of [0,6]){
      const x=4.71+i*run
      box(x,height(i)+.462,side,.093,.924,.093,ivory)
      box(x,edgeHeight(i)+.032,side,.111,.032,.111)
      B.ball(...p(x,edgeHeight(i)+.112,side),.049,.072,.049,mahogany,'wood')
    }
  }
  // Side guards occupy only the centre line, keeping the half-landing open.
  solid(5.37,1.53,2.33,1.54,3.03,.045)
  solid(6.64,1.39,2.33,1,.14,2.06)
  box(6.64,1.386,2.33,1,.145,2.06,ivory)
  box(6.64,1.439,2.33,1,.042,2.06,mahogany)
  box(6.61,1.463,2.33,.896,.005,1.68,0x36564a,'rug')
  solid(5.90,2.047,1.31,2.60,4.09,.038)
  solid(5.90,2.047,3.35,2.60,4.09,.038)
  for(const [u,v] of [[4.6,1.30],[4.6,3.36]]){
    box(u,1.367,v,.076,2.734,.073,ivory)
    box(u,2.654,v,.12,.091,.113,putty)
  }
  // Skirt board along the face of the flight above the hall.
  B.beam(p(4.70,.064,1.31),p(6.15,1.283,1.31),.144,.065,ivory)
  B.light(...p(6.059,2.73,2.034),3.491,1.02,0xffe5bd)
}

function hearth(B,x,z,a,paneled){
  const f=frame(B,x,z,a),{box,p,face}=f
  const tone=paneled?0xc0cbbe:ivory
  box(0,.031,.359,1.536,.047,.717,0x866951,'brick')
  f.solid(0,1.302,.158,1.51,2.604,.331)
  // Firebox set back between splayed cheeks, with its own inner brick.
  face(0,.508,.094,1.147,.964,ebony,'brick')
  for(const s of [-1,1]){
    B.quad(p(.56*s,.061,.092),p(.406*s,.061,.30),p(.406*s,.948,.30),p(.56*s,.948,.092),0x6c4536,'brick')
    box(s*.58,.545,.207,.287,1.055,.295,tone)
    box(s*.596,.531,.36,.181,.817,.035,ivory)
    box(s*.596,.531,.381,.139,.763,.018,tone)
    box(s*.44,.509,.364,.047,.87,.034,putty)
    box(s*.25,.136,.281,.043,.122,.359,ebony,'metal')
    f.rod([s*.25,.145,.433],[s*.25,.341,.433],.016,brass,'metal')
    B.ball(...p(s*.25,.353,.433),.03,.035,.03,brass,'metal')
  }
  for(let i=0;i<7;i++)box((i-3)*.108,.192,.246,.019,.026,.272,ebony,'metal')
  box(0,1.027,.188,1.362,.186,.294,tone)
  box(0,1.117,.231,1.451,.069,.329,putty)
  box(0,1.177,.238,1.524,.054,.382,ivory)
  if(paneled){
    box(0,1.974,.147,1.396,1.527,.173,tone)
    for(const y of [1.302,2.50])box(0,y,.248,1.346,.076,.065,ivory)
    for(const u of [-.616,-.317,.317,.616])box(u,1.917,.239,.041,1.21,.059,ivory)
  }
  box(0,1.423,.293,.703,.448,.063,mahogany)
  face(0,1.423,.332,.646,.398,0xe5cf9c)
  face(0,1.459,.336,.581,.226,0x7e9fa3)
  for(let j=0;j<8;j++){
    const u=(j-3.5)*.067,h=.061+(j*5%7)*.009
    face(u,1.363+h*.5,.338,.063,h,j%3?0x975b47:0xe6c58c)
    B.tri(p(u-.032,1.363+h,.339),p(u,1.39+h,.339),p(u+.032,1.363+h,.339),0x443333)
  }
  f.text(0,1.296,.34,.487,.047,'CAMBRIDGE',brown,0xe5cf9c)
}

// The 9IrkQ5bfQcg Kirkland film preview shows gilt sets grouped together
// beside unrelated bindings. The Gazette's 112815_libraries_0010 shows
// their little white labels. Group runs without reseeding the other books.
function series(x,z,row,n){
  const seed=Math.abs(Math.round(31*x+43*z))
  if(n<6||(seed+row)%3!==0)return null
  const length=Math.min(13,n-1),start=seed%(n-length)
  return {
    start,end:start+length,
    height:.252+.009*((seed+row)%5),
    color:[0x672a24,0x372623,0x693b22,0x2e3931][(seed+row)%4]
  }
}
function tooling(face,u,y,d,w,h){
  face(u,y+h*.691,d+.001,w*.88,h*.205,0x401f19)
  for(const v of [.258,.554,.82,.922])face(u,y+v*h,d+.002,w*.96,.005,0xb58b4a)
  face(u,y+h*.701,d+.002,w*.693,.009,0xe3bd75)
  face(u,y+h*.644,d+.002,w*.413,.005,0xd3a761)
  face(u,y+h*.365,d+.002,w*.216,.011,0xd8b16a)
}
function stacks(B,random,x,z,yaw,w,rows=7){
  const f=frame(B,x,z,yaw),{box,face,p}=f
  const h=rows*.335+.181
  f.solid(0,h/2,.188,w,h,.361)
  box(0,h/2,.089,w,h,.055,brown)
  for(const s of [-1,1]){
    box(s*(w/2-.024),h/2,.214,.048,h,.283)
    box(s*(w/2-.028),h/2,.366,.054,h,.023,cherry)
  }
  box(0,.068,.219,w,.136,.339)
  box(0,h-.037,.21,w+.054,.071,.369,oak)
  if(w>.88){
    f.rod([0,h-.067,.358],[0,h-.037,.514],.012,brass,'metal')
    box(0,h-.021,.507,.414,.051,.079,brass,'metal')
    box(0,h-.057,.507,.391,.023,.05,0xffd594,'emit')
  }
  for(let j=0;j<rows;j++){
    const y=.133+j*.335
    box(0,y,.212,w-.073,.028,.291)
    box(0,y,.369,w-.057,.017,.026,cherry)
    const n=Math.max(4,Math.floor((w-.118)/.048))
    const pitch=(w-.128)/n,run=series(x,z,j,n)
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*pitch
      const matched=run&&i>=run.start&&i<run.end
      const cover=bindings[Math.floor(random()*bindings.length)]
      const c=matched?run.color:cover
      const height=matched?run.height+random()*.006:.187+random()*.113
      const d=matched?.317+random()*.009:.289+random()*.055
      const b=y+.015
      face(u,b+height/2,d,pitch-.003,height,c)
      for(const s of [-1,1]){
        const px=u+s*(pitch/2-.0015)
        B.quad(p(px,b,d),p(px,b+height,d),p(px,b+height,d-.142),p(px,b,d-.142),c)
      }
      B.quad(p(u-pitch*.48,b+height,d),p(u+pitch*.48,b+height,d),p(u+pitch*.48,b+height,d-.141),p(u-pitch*.48,b+height,d-.141),0xd3c39f)
      face(u,b+.032,d+.0018,pitch*.6,.031,ivory)
      if(matched){tooling(face,u,b,d,pitch-.003,height);continue}
      face(u,b+height-.041,d+.002,pitch*.73,.012,0xd4b575)
      if((i+j)%3)face(u,b+height-.062,d+.002,pitch*.42,.006,chalk)
    }
  }
}

// White inner shutters, ribbed cast iron radiators and the green floor
// covering are visible in Rose Lincoln's photographs of the second floor.
// https://news.harvard.edu/wp-content/uploads/2016/02/112815_libraries_0008_922.jpg
function shutters(B,x,z,a,pile=false){
  const f=frame(B,x,z,a),{box}=f
  for(const s of [-1,1]){
    const [u,,v]=f.p(s*.521,0,.385)
    const panel=frame(B,u,v,a+s*1.405)
    panel.box(0,1.688,0,.413,1.507,.032,ivory)
    for(let j=0;j<28;j++)panel.face(0,.997+j*.051,.018,.358,.016,putty)
    panel.box(0,1.688,.015,.421,.063,.019,ivory)
    B.ball(...panel.p(s*.16,1.694,.051),.018,.018,.018,brass,'metal')
  }
  // The deeper radiator projects beyond the sill underneath the books.
  const z0=pile?.392:.199
  box(0,.438,z0,.766,.642,.123,0x646467,'metal')
  for(let j=-6;j<=6;j++){
    box(j*.059,.452,z0,.037,.714,.179,0x908f88,'metal')
    box(j*.059,.807,z0,.038,.014,.15,0xaea89b,'metal')
  }
  f.rod([.427,.012,z0],[.427,.787,z0],.018,brass,'metal')
  f.rod([.427,.77,z0],[.427,.821,z0],.039,brown,'metal')
  if(pile){
    // Books resting on the cast iron fins in 112815_libraries_0010.
    let bottom=.815
    for(let i=0;i<10;i++){
      const w=.246+.024*Math.sin(i*3.7),h=.025+.005*(i%4),u=.015*Math.sin(i*2),angle=.107*Math.cos(i*7)
      const c=bindings[(i*5+3)%bindings.length]
      box(u,bottom+h/2,z0,w,h,.136,c,'wood',angle)
      box(u-.01*Math.sin(angle),bottom+h/2,z0-.01*Math.cos(angle),w+.002,h-.009,.122,ivory,'plain',angle)
      box(u+.069*Math.sin(angle),bottom+h/2,z0+.069*Math.cos(angle),w*.35,.006,.003,brass,'plain',angle)
      bottom+=h
    }
  }
}
// A broad parchment shade around the bulb, with piped edges, seams,
// an open mouth and a wire spider visible from above and below.
function shade(B,p,h){
  const at=(i,t)=>{
    const a=i*pi/12,r=.299-.158*t
    return p(r*Math.cos(a),h+.309*t,r*Math.sin(a))
  }
  for(let i=0;i<24;i++){
    for(const [a,b,col] of [[0,.03,0xb18854],[.03,.62,i%2?0xffd398:0xfed08c],[.62,.965,0xeabd7e],[.965,1,0xca955d]]){
      B.quad(at(i,a),at(i+1,a),at(i+1,b),at(i,b),col,'emit')
    }
    if(i%4===0)B.beam(at(i,0),at(i,1),.004,.004,0xd9a46b,'emit')
    if(i%8===0)B.rod(at(i,1),p(0,h+.308,0),.003,brown,'metal',.003,5)
  }
  B.rod(p(0,h-.008,0),p(0,h+.313,0),.011,brass,'metal')
  B.ball(...p(0,h+.147,0),.047,.063,.047,0xffedbc,'emit')
  B.ball(...p(0,h+.324,0),.016,.022,.016,brass,'metal')
}
function lamp(B,x,z,torch=false){
  const {p,rod}=frame(B,x,z)
  rod([0,.02,0],[0,.071,0],.16,brown,'metal',.11,12)
  rod([0,.072,0],[0,.22,0],.062,brown,'metal',.021)
  const h=torch?1.94:1.311
  rod([0,.22,0],[0,h,0],.018,ebony,'metal')
  rod([0,h-.146,0],[0,h,0],.031,brown,'metal',.063)
  if(torch){
    rod([0,h,0],[0,h+.114,0],.084,ebony,'metal',.204,14)
    rod([0,h+.111,0],[0,h+.129,0],.211,0xffd597,'emit',.193,14)
  }else{
    shade(B,p,h)
  }
  B.light(...p(0,h+.167,0),2.56,1.21,0xffdfa8);B.glow(...p(0,h+.148,0),.42)
}
function windsor(B,x,z,a){
  const {solid,box,rod}=frame(B,x,z,a)
  solid(0,.415,0,.471,.83,.455)
  box(0,.466,0,.492,.059,.429,cherry)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      rod([s*.207,.017,t*.21],[s*.169,.459,t*.163],.017,oak,'wood',.032)
      rod([s*.196,.104,t*.197],[s*.19,.17,t*.19],.028,mahogany,'wood',.021)
    }
    rod([s*.194,.178,.19],[s*.194,.178,-.19],.017)
    rod([s*.199,.461,.173],[s*.23,.688,.177],.016,mahogany,'wood',.029)
    rod([s*.235,.678,.203],[s*.235,.715,-.19],.019,cherry,'wood',.028)
  }
  rod([-.196,.179,0],[.196,.179,0],.016)
  for(let j=-3;j<=3;j++){
    const x=j*.076,h=.953-x*x*1.36
    rod([x*.852,.48,-.166],[x,h,-.252+x*x*.73],.011,cherry)
    if(j<3)rod([x,h,-.252+x*x*.73],[x+.076,.953-(x+.076)**2*1.36,-.252+(x+.076)**2*.73],.019)
  }
}
function club(B,x,z,a){
  const f=frame(B,x,z,a),{solid,box}=f
  const hide=0x482922
  solid(0,.428,0,.827,.857,.764)
  box(0,.246,0,.778,.255,.717,brown,'rug')
  box(0,.426,.114,.654,.144,.571,hide,'rug')
  box(0,.623,-.281,.779,.617,.167,hide,'rug')
  for(const s of [-1,1]){
    for(const t of [-1,1])box(.303*s,.078,.29*t,.083,.147,.081)
    box(s*.338,.422,.063,.147,.375,.589,hide,'rug')
    f.rod([s*.338,.619,-.248],[s*.338,.619,.37],.098,hide,'rug',.098,10)
    for(let j=0;j<6;j++)B.ball(...f.p(s*.337,.266+j*.062,.368),.009,.009,.008,brass,'metal')
  }
  for(let i=-3;i<=3;i++)B.ball(...f.p(.105*i,.714,-.201),.062,.224,.043,hide,'rug')
}

function writing(B,x,z,a,w,depth,laptop=false){
  const f=frame(B,x,z,a),{box,solid,rod}=f
  solid(0,.387,0,w,.774,depth)
  box(0,.747,0,w,.048,depth,cherry)
  box(0,.696,0,w-.074,.075,depth-.075)
  box(0,.772,0,w-.019,.009,depth-.018,oak)
  for(const s of [-1,1])for(const t of [-1,1]){
    box(s*(w/2-.075),.359,t*(depth/2-.067),.066,.705,.063)
    box(s*(w/2-.075),.084,t*(depth/2-.067),.079,.106,.079,cherry)
  }
  for(let j=0;j<3;j++){
    const h=.793+j*.031,u=-w*.273+j*.014,c=bindings[(j+4)%bindings.length]
    box(u,h,.021,.224,.031,.287,c,'plain',.088*j)
    box(u,h,.024,.226,.023,.261,chalk,'plain',.088*j)
  }
  box(-.12,.78,.015,.20,.004,.27,ivory,'plain',.182)
  for(let j=0;j<11;j++)box(-.124,.783,.005+j*.009,.108,.001,.0015,brown,'plain')
  rod([-.202,.788,-.022],[-.145,.788,.129],.005,0x2a354c,'metal')
  rod([w*.285,.777,.069],[w*.285,.899,.069],.036,ivory,'plain',.043)
  rod([w*.285,.812,.069],[w*.285,.856,.069],.042,claret,'plain',.044)
  rod([w*.285,.897,.069],[w*.285,.914,.069],.046,brown,'plain')
  if(!laptop)return
  box(.143,.785,.018,.344,.015,.232,0xb3b9bc,'metal')
  box(.143,.911,-.089,.343,.247,.015,0x303236,'metal')
  f.face(.143,.911,-.08,.318,.205,0xabc0d1,'glass')
  f.face(.16,.909,-.078,.216,.179,0xf6f3e5,'glass')
  for(let j=0;j<12;j++)f.face(.151,.972-j*.011,-.076,j%4?.161:.107,.003,0x415468)
  for(let j=0;j<4;j++)box(.143,.794,j*.023-.048,.301,.003,.017,0x272626,'plain')
  box(.143,.794,.084,.106,.003,.065,0x92999b,'metal')
}

function cardCase(B,x,z){
  const f=frame(B,x,z),{box,solid}=f
  solid(0,.493,0,1.455,.986,.504)
  for(const s of [-1,1])for(const t of [-1,1])box(.653*s,.372,.189*t,.067,.735,.069)
  box(0,.705,0,1.457,.137,.521,cherry)
  box(0,.78,0,1.392,.038,.479,0x364841,'rug')
  for(const i of [-1,0,1]){
    box(.407*i,.805,0,.329,.017,.321,chalk,'plain',.04*i)
    for(let j=0;j<12;j++)box(.407*i,.815,-.091+.016*j,j%4?.244:.174,.002,.003,brown,'plain')
  }
  for(const s of [-1,1]){
    for(const t of [-1,1])box(.709*s,.892,.24*t,.018,.19,.018,brass,'metal')
    box(s*.705,.987,0,.016,.009,.49,brass,'metal')
    box(0,.988,.242*s,1.431,.011,.011,brass,'metal')
    box(0,.895,.242*s,1.412,.006,.006,0xc0d4d9,'glass')
  }
  B.text?.(x,Y+.71,z-.265,.552,.064,pi,'KIRKLAND HOUSE',ivory,brown)
  const g=frame(B,x,6.03,pi)
  // Sepia group print on the wall above the manuscripts.
  g.box(0,1.661,.116,.928,.717,.057,brown)
  g.face(0,1.661,.148,.864,.658,0xe3cdab)
  g.face(0,1.614,.15,.777,.461,0xbea789)
  for(let i=0;i<4;i++){
    const u=(i-1.5)*.165,ht=1.667+.017*(i%2)
    B.ball(...g.p(u,ht+.041,.154),.039,.048,.011,0x725b4a)
    B.tri(g.p(u,ht+.014,.161),g.p(u-.088,1.423,.161),g.p(u+.089,1.423,.161),0x3c3028)
    B.tri(g.p(u-.026,ht-.008,.162),g.p(u,1.574,.162),g.p(u+.021,ht-.008,.162),0xe1cda5)
  }
  g.face(0,1.496,.165,.63,.026,0x705039)
  g.text(0,1.893,.156,.409,.05,'HARVARD COLLEGE',brown,0xe3cdab)
}

// A small framed profile above the long manuscript beside the white door
// in the Gazette's 2015 study of the house libraries.
function mill(B,x,z,a){
  const f=frame(B,x,z,a),{box,face,p}=f
  box(0,1.654,.097,.413,.523,.036,ebony)
  face(0,1.654,.117,.377,.488,0xf1e2be)
  face(0,1.667,.122,.286,.353,0xb7a68f)
  B.ball(...p(.003,1.711,.125),.061,.085,.013,0x564942)
  B.tri(p(-.042,1.726,.133),p(-.076,1.691,.133),p(-.038,1.676,.133),0x564942)
  B.tri(p(.026,1.67,.138),p(-.101,1.503,.138),p(.113,1.503,.138),0x3b3027)
  B.tri(p(-.02,1.624,.14),p(-.06,1.521,.14),p(.015,1.615,.14),ivory)
  f.text(0,1.454,.126,.262,.034,'John Stuart Mill',brown,0xf1e2be)
  box(0,1.108,.097,.838,.323,.027,ebony)
  face(0,1.108,.113,.81,.292,0xe0c8a1)
  for(let i=0;i<15;i++)face(0,1.232-.008*i,.118,i%5?.688:.63,.002,0x775644)
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)face((i-2.5)*.117,1.09-.021*j,.118,.07,.005,0x755445)
}

export function addHicksUpper(B){
  let n=1963
  const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const shelf=(...q)=>stacks(B,random,...q)
  const half=pi/2
  architecture(B)
  rail(B,4.60,1.30,7.20,1.30);rail(B,4.60,3.36,7.20,3.36)
  rail(B,7.129,1.30,7.129,3.36)
  atticStair(B)
  hearth(B,4.59,4.14,-half,true);hearth(B,7.21,4.14,half,false)
  // Reception and portrait on the corridor side of the service door.
  mill(B,7.21,2.001,-half)
  for(const [x,z,w,d] of [[2.303,3.057,4.311,5.786],[9.422,3.057,4.423,5.786],[8.74,9.74,3.402,3.49],[5.721,10.63,2.40,3.371]]){
    B.box(x,Y+.010,z,w,.012,d,0x244b44,'rug')
  }
  for(const x of [1.18,3.54,8.26,10.62])shutters(B,x,.11,0,x===8.26)
  for(const z of [1.532,4.558])shutters(B,11.66,z,-half)
  // South common room, deep bay and the historic paneled chimney face.
  for(const x of [.774,1.66,2.546])shelf(x,6.03,pi,.867)
  shelf(.11,1.057,half,1.206);shelf(.11,5.078,half,1.016)
  shelf(2.36,.11,0,1.116)
  writing(B,1.827,1.686,0,1.376,.738,true)
  windsor(B,1.847,2.303,pi-.157)
  club(B,1.13,3.83,.983);club(B,2.24,4.661,2.981)
  lamp(B,1.021,4.763)
  writing(B,-.445,3.045,half,1.06,.521)
  // North common room, reading table, black torchieres and spindled chairs.
  shelf(9.432,.11,0,1.114)
  shelf(11.66,.614,-half,.549);shelf(11.66,2.622,-half,.901)
  shelf(11.66,3.522,-half,.859);shelf(11.66,5.521,-half,.677)
  shelf(7.20,2.044,half,1.19)
  writing(B,9.678,2.486,.012,1.519,.921,true)
  windsor(B,9.303,3.218,pi-.156);windsor(B,9.592,1.764,.063)
  windsor(B,10.629,2.665,-half+.064)
  lamp(B,10.922,1.117,true);lamp(B,8.274,1.131,true)
  club(B,10.708,4.632,-2.011)
  cardCase(B,9.571,5.61)
  // Rear study: stagger the seats so the two doorways remain open.
  shelf(4.47,10.088,half,1.415);shelf(4.47,11.693,half,1.523)
  writing(B,5.991,11.736,pi,1.284,.667,true);windsor(B,6.13,11.129,0)
  lamp(B,6.551,9.328)
  shelf(9.410,7.56,0,1.649)
  shelf(6.98,10.835,half,1.288)
  writing(B,9.378,9.617,half,1.287,.698)
  windsor(B,8.823,9.818,half-.03)
  club(B,7.985,11.892,2.973)
  lamp(B,8.493,12.155)
  // Soft reflected daylight at the sash pockets plus the warmer pools
  // on desks, gallery and book spines. No global point lights.
  for(const [x,z] of [[2.487,1.071],[.08,3.023],[8.976,1.061],[10.607,3.178],[5.843,.803],[9.598,10.085],[5.819,11.957]])
    B.light(x,Y+1.856,z,4.39,1.094,0xe0edff)
  for(const [x,z] of [[2.449,3.68],[9.261,3.58],[5.86,4.515],[6.441,7.405],[5.706,10.019],[8.539,9.405]]){
    B.rod([x,Y+2.57,z],[x,Y+H,z],.072,brass,'metal',.127,12)
    B.ball(x,Y+2.538,z,.178,.084,.178,0xffe1ab,'emit')
    B.light(x,Y+2.285,z,4.92,1.198,0xffdfa8)
  }
}

export const hicksJoinery={frame,stacks,windsor,club,writing,lamp,rail,series,tooling,shade}
