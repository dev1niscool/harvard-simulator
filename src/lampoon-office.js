// Ground-floor passage and business office. The order of the rooms comes
// from a visitor's account. Materials follow the public-room photographs in
// Architecture (1910, p.61) and David L. Ryan's 2023 Globe office photograph.
// The photo booth and little cover designs are interpretive, drawn here.
const floor=1.4,start=5.92,finish=15.35,pi=Math.PI
const north=x=>-2-.066*x,south=x=>2.44+.05*x
const cream=0xe7d9b8,oak=0x8d5331,walnut=0x54321f,edge=0x6e4127,ink=0x272221,mahogany=0x3b261e
const brass=0xc69558,paper=0xe5cfaa,enamel=0x384551,claret=0x88252d
const colors=[0x522a27,0x83412d,0x866137,0x40333f,0xd6c1a2,0x435259,0x6c2836]
const signs={
  P:['11110','10001','11110','10000','10000'],H:['10001','10001','11111','10001','10001'],
  O:['01110','10001','10001','10001','01110'],T:['11111','00100','00100','00100','00100'],
  S:['01111','10000','01110','00001','11110'],L:['10000','10000','10000','10000','11111'],
  A:['01110','10001','11111','10001','10001'],M:['10001','11011','10101','10001','10001'],
  N:['10001','11001','10101','10011','10001']
}

// Positive depth is from a wall toward the observer.
function frame(B,x,z,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const p=(u,h,v)=>[x+u*c+v*s,floor+h,z-u*s+v*c]
  function box(u,h,v,w,height,d,color=walnut,finish='wood'){
    B.box(...p(u,h,v),w,height,d,color,finish,yaw)
  }
  const solid=(u,h,v,w,height,d)=>B.solid(...p(u,h,v),w,height,d,yaw)
  const face=(u,h,v,w,height,col,mat='plain')=>{
    B.quad(p(u-w/2,h-height/2,v),p(u+w/2,h-height/2,v),p(u+w/2,h+height/2,v),p(u-w/2,h+height/2,v),col,mat)
  }
  const rod=(a,b,r,col,f='metal',end=r,n=7)=>B.rod(p(...a),p(...b),r,col,f,end,n)
  function text(word,u,h,v,w,height,col){
    const pitch=w/(6*word.length-1)
    for(const [j,glyph] of [...word].entries())for(const [i,row] of signs[glyph].entries()){
      for(const m of row.matchAll(/1+/g)){
        const span=m[0].length
        face(u-w/2+(j*6+m.index+span/2)*pitch,h+(2-i)*height/5,v,pitch*span,height/5,col)
      }
    }
  }
  return {p,box,solid,face,rod,text}
}

function envelope(B){
  const mid=(start+finish)/2
  for(const side of [north,south]){
    const angle=side===north?Math.atan(.066):pi-Math.atan(.05)
    const {box,solid}=frame(B,mid,side(mid),angle),w=(finish-start)/Math.abs(Math.cos(angle))
    box(0,1.49,-.04,w,3.025,.08,cream,'plaster')
    solid(0,1.49,-.04,w,3.025,.08)
    for(const [h,t,d] of [[.07,.136,.063],[.918,.061,.055],[2.86,.144,.085],[2.756,.033,.124]]){
      if(side===north)box(-2.14,h,d/2,w-4.28,t,d,h===2.756?edge:walnut)
      else box(0,h,d/2,w,t,d,h===2.756?edge:walnut)
    }
  }
  const plane=(h,a,b,width,depth)=>[[a,h,b],[a,h,b+depth],[a+width,h,b+depth],[a+width,h,b]]
  const perimeter=h=>[[start,h,north(start)],[start,h,south(start)],[finish,h,south(finish)],[finish,h,north(finish)]]
  B.quad(...perimeter(floor),0x8b4b35,'tile')
  B.barrier(...perimeter(floor))
  // Checkered inset bordered by two rows of dark quarry tiles.
  const t=.136
  for(let i=0;i<25;i++)for(let j=0;j<17;j++){
    const x=7.47+i*t,z=-.05+j*t,rim=Math.min(i,j,24-i,16-j)
    const color=rim===0||rim===2?0x30211d:rim===1?0xa64e30:(i+j)%2?0xae5238:0x3b302b
    B.quad(...plane(1.405,x,z,t-.004,t-.004),color)
  }
  for(let i=0;i<2;i++){
    const s=i?.109:.128
    B.quad([9.164,1.407+i*.002,1.105-s],[9.164-s,1.407+i*.002,1.105],[9.164,1.407+i*.002,1.105+s],[9.164+s,1.407+i*.002,1.105],i?ink:brass)
  }
  // The raised library book crown occupies its own aperture in this deck.
  const panels=[[start,11.13,north(11.14),south(11.14)],[11.13,finish,1.18,south(finish)],[11.13,finish,north(finish),-2.17]]
  for(const [x0,x1,z0,z1] of panels){
    const n=Math.ceil((z1-z0)/.155),level=x0===start?4.386:4.432
    for(let j=0;j<n;j++)B.box((x0+x1)/2,level,z0+(z1-z0)*(j+.5)/n,x1-x0,.049,(z1-z0)/n-.002,j%3?walnut:edge,'wood')
    B.barrier(...plane(4.36,x0,z0,x1-x0,z1-z0))
  }
  for(const x of [6.01,7.23,11.01]){
    B.box(x,4.287,(north(x)+south(x))/2,.18,.19,south(x)-north(x),mahogany,'wood')
    B.box(x,4.196,(north(x)+south(x))/2,.151,.022,south(x)-north(x),edge,'wood')
  }
  // Narthex partition. Its jambs return into the round cases. The passage
  // on the right continues along the south side to the Sanctum.
  const front=frame(B,11.087,0,-pi/2)
  for(const [a,b] of [[north(11.087),-1.874],[-.457,1.30]]){
    front.box((a+b)/2,1.43,0,b-a,2.99,.14,cream,'plaster')
    front.solid((a+b)/2,1.43,0,b-a,2.99,.14)
    for(const y of [.098,.925,2.826])front.box((a+b)/2,y,.097,b-a,.081,.08)
  }
  front.box(-1.164,2.597,.015,1.469,.77,.191,mahogany)
  for(const s of [-1,1]){
    front.box(-1.164+s*.719,1.114,.139,.134,2.24,.16)
    front.box(-1.164+s*.719,1.124,.222,.047,2.241,.047,edge)
  }
  front.box(-1.164,2.246,.168,1.626,.164,.181)
  front.box(-1.164,2.346,.161,1.746,.047,.266,edge)
  B.box(11.347,4.132,-1.158,.572,.556,1.41,mahogany,'wood')
  for(const [z,x,z2] of [[-1.87,11.704,-1.678],[-.452,11.467,-.518]]){
    const dx=x-11.087,dz=z2-z
    const wall=frame(B,(x+11.087)/2,(z+z2)/2,-Math.atan2(dz,dx))
    wall.box(0,1.112,0,Math.hypot(dx,dz)+.03,2.24,.11)
    wall.solid(0,1.112,0,Math.hypot(dx,dz)+.03,2.24,.11)
  }
  B.box(11.441,3.637,-1.162,.709,.154,1.55,walnut,'wood')
  B.box(11.335,3.794,-1.162,.529,.148,1.334,edge,'wood')
  const passage=frame(B,13.21,1.30)
  passage.box(0,1.49,0,4.281,3.015,.102,cream,'plaster')
  passage.solid(0,1.49,0,4.281,3.015,.102)
  for(const y of [.08,.929,2.76])passage.box(0,y,.077,4.28,.11,.071)
  const end=frame(B,finish-.046,0,-pi/2)
  for(const [a,b] of [[north(finish),1.49],[2.71,south(finish)]]){
    end.box((a+b)/2,1.49,0,b-a,3.02,.092,cream,'plaster')
    end.solid((a+b)/2,1.49,0,b-a,3.02,.092)
  }
  for(const s of [-1,1])end.box(2.1+s*.683,1.12,.04,.141,2.24,.159)
  end.box(2.1,2.603,0,1.277,.764,.155,mahogany)
  end.box(2.1,2.299,.042,1.604,.167,.199,edge)
  end.solid(2.1,2.603,0,1.277,.764,.155)
  // Gently reduced plaster arch inside its timber head.
  for(let j=0;j<16;j++){
    function point(i,bottom){
      const a=i*pi/16
      return end.p(2.1+.61*Math.cos(a),bottom?2.075+.142*Math.sin(a):2.238,.11)
    }
    B.quad(point(j,true),point(j+1,true),point(j+1,false),point(j,false),walnut,'wood')
    B.beam(point(j,true),point(j+1,true),.032,.053,oak)
  }
}

function booth(B){
  const {box,face,p,rod,text,solid}=frame(B,6.606,-.222,pi)
  solid(0,1.039,-.514,1.32,2.078,1.034)
  box(0,1.033,-.974,1.318,2.056,.116,mahogany)
  for(const s of [-1,1]){
    box(s*.621,1.045,-.502,.073,2.079,1.008)
    box(s*.626,1.045,.029,.042,2.087,.055,edge)
  }
  box(0,.079,-.451,1.33,.147,1.083,mahogany)
  box(0,1.929,-.458,1.341,.344,1.097)
  box(0,2.131,-.467,1.361,.062,1.132,oak)
  box(0,2.169,-.467,1.375,.027,1.156,edge)
  face(0,1.924,.101,1.217,.242,brass,'metal')
  face(0,1.924,.105,1.161,.199,0xf8bc72,'emit')
  text('PHOTOS',0,1.923,.109,.824,.142,0x531512)
  B.glow(...p(.26,1.928,.111),.32)
  B.light(...p(.142,1.779,.289),1.64,.84)
  // Brass slot, sample strips and black lens bezel with an opal flash.
  box(-.415,.93,-.029,.392,1.731,.159,edge)
  face(-.415,1.1,.055,.282,.417,brass,'metal')
  face(-.415,1.213,.061,.19,.029,ink)
  rod([-.416,.991,.071],[-.416,.991,.092],.061,ink,'metal',.061,16)
  rod([-.416,.991,.092],[-.416,.991,.106],.039,claret,'plain',.039,16)
  for(const u of [-.483,-.347]){
    face(u,1.548,.058,.107,.405,paper)
    for(let i=0;i<4;i++){
      const h=1.405+i*.094
      face(u,h,.063,.094,.083,i%2?0x474244:0x337077)
      rod([u,h+.014,.065],[u,h+.014,.067],.018,paper,'plain')
      face(u,h-.018,.068,.053,.014,paper)
    }
  }
  box(-.186,.94,-.411,.088,1.64,.883,mahogany)
  for(const [r,x,tint] of [[.117,-.125,brass],[.096,-.106,ink],[.062,-.079,0x38585a]]){
    rod([x,1.257,-.447],[x+.02,1.257,-.447],r,tint,'metal',r,14)
  }
  box(-.127,1.536,-.45,.033,.143,.274,0xffdeaa,'emit')
  rod([.329,.142,-.49],[.329,.514,-.49],.041,brass)
  rod([.329,.5,-.49],[.329,.595,-.49],.186,claret,'rug',.186,15)
  // Curved velvet curtain swept aside to expose the stool and camera.
  rod([-.197,1.725,-.03],[.595,1.725,-.03],.018,brass)
  const fold=(i,j)=>p(.155+.414*i/24+.227*Math.sin(j*pi/7.4)*(1-i/24),1.722-j*(1.471+.036*Math.cos(pi*i))/6,-.033+.033*Math.cos(pi*i))
  for(let i=0;i<24;i++)for(let j=0;j<6;j++)B.quad(fold(i,j),fold(i+1,j),fold(i+1,j+1),fold(i,j+1),i%2?0x8a2025:0xac3e35,'rug')
  for(let j=0;j<8;j++)box(.19+j*.052,1.724,-.026,.018,.077,.067,brass,'metal')
}

// Painted covers stand upright above the rail. A few lines, sun, hill,
// arch, or spire and a seven-letter masthead distinguish the little issues.
function issue(B,f,x,h,z,i,width=.255){
  const {box,p,face,rod,text}=f
  const sky=[0x152e42,0xe3ac48,0x883734,0x5b797f,0xe2b682,0x4a5977,0x3b554e]
  const sun=i%3===1?claret:0xffdca4
  box(x,h,z,width,.337,.033,sky[i%7],'plain')
  const v=z+.018
  text('LAMPOON',x,h+.139,v,width*.91,.036,i%3===1?ink:paper)
  face(x,h-.142,v,width*.83,.014,sun)
  const u=i%2?.036:-.036
  rod([x+u,h+.036,v+.001],[x+u,h+.036,v+.003],.054,sun,'plain',.054,18)
  const t=width*.481
  B.tri(p(x-t,h-.116,v+.005),p(x+u,h+(i%2?.027:.092),v+.005),p(x+t,h-.116,v+.005),i%2?0x6c3432:ink)
  if(i%2)face(x-u,h-.057,v+.008,.042,.14,ink)
  else for(const s of [-1,1])face(x+u+s*.018,h-.044,v+.008,.017,.044,0xdca960)
}

function chair(f,x,v){
  const {box,rod,solid}=f
  solid(x,.46,v,.413,.92,.322)
  box(x,.456,v,.44,.057,.394,oak)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      rod([x+.221*s,.012,v+.228*t],[x+.128*s,.451,v+.14*t],.017,oak,'wood',.035)
      rod([x+.168*s,.235,v+.178*t],[x+.16*s,.261,v+.168*t],.034,walnut,'wood')
    }
    rod([x+s*.174,.203,v-.191],[x+s*.174,.203,v+.188],.013,edge,'wood')
    rod([x+s*.151,.471,v+.147],[x+s*.241,.951,v+.247],.017,oak,'wood')
  }
  rod([x-.173,.204,v],[x+.173,.204,v],.016,oak,'wood')
  for(let i=-2;i<=2;i++)rod([x+i*.046,.471,v+.143],[x+i*.078,.908,v+.223],.011,walnut,'wood')
  const top=i=>[x+i*.081,.909+.004*i*i,v+.243-.005*i*i]
  for(let i=-3;i<3;i++)rod(top(i),top(i+1),.022,edge,'wood')
}

function builtIns(B,rand){
  // L-shaped planked desks turn from the glass-fronted pigeonholes onto
  // the narrow front windows. The splashback repeats blue Delft motifs.
  const west=frame(B,7.145,1.248,pi/2)
  const sunny=frame(B,9.111,south(9.111),pi-Math.atan(.05))
  function workstation(f,w){
    const {box,face,solid}=f
    box(0,.41,.132,w,.77,.092,cream,'plaster')
    box(0,.798,.366,w,.072,.639,walnut)
    box(0,.818,.688,w,.032,.041,oak)
    box(0,.726,.338,w,.084,.512,mahogany)
    box(0,1.077,.054,w,.071,.074,mahogany)
    solid(0,.411,.354,w,.82,.677)
    for(let i=0;i<Math.floor(w/.144);i++){
      const x=.148*(i+.5)-w/2
      face(x,.933,.128,.144,.174,cream)
      face(x,.946,.131,.013,.087,enamel)
      for(const s of [-1,1]){
        B.tri(f.p(x,.95,.134),f.p(x+s*.033,.974,.134),f.p(x+s*.021,.941,.134),enamel)
        face(x+s*.025,.899,.134,.029,.013,enamel)
      }
    }
    for(const s of [-1,1]){
      box(s*(w/2-.071),.406,.366,.127,.774,.572)
      for(let i=0;i<2;i++){
        const x=s*.244,h=.234+i*.329
        box(x,h,.354,.482,.317,.561,mahogany)
        box(x,h,.648,.444,.285,.028,walnut)
        face(x,h+.074,.664,.095,.029,brass,'metal')
        box(x,h,.694,.132,.014,.017,brass,'metal')
        for(const d of [-1,1])box(x+d*.062,h+.014,.677,.014,.032,.041,brass,'metal')
      }
    }
  }
  workstation(west,2.77)
  workstation(sunny,3.63)
  chair(sunny,-.536,.757)
  chair(sunny,.963,.951)
  const {box,face,solid}=west
  solid(0,1.39,-.022,2.756,2.78,.16)
  box(0,1.48,-.002,2.793,2.956,.167)
  box(0,1.275,.085,2.74,.82,.028,cream,'plaster')
  box(0,2.236,.118,2.78,1.27,.214,mahogany)
  // Hand-sorted paper files, brass fittings and a few empty pigeonholes.
  for(let row=0;row<3;row++)for(let col=0;col<7;col++){
    const u=(col-3)*.386,h=1.864+row*.389
    box(u,h,.231,.379,.394,.064,edge)
    box(u,h,.276,.338,.346,.083,ink)
    for(const s of [-1,1])box(u+.177*s,h,.281,.022,.374,.155,walnut)
    if((row+col)%3===0||row===2){
      for(let k=0;k<9;k++){
        const hh=.207+rand()*.093
        box(u-.141+k*.035,h-.159+hh/2,.295+rand()*.023,.031,hh,.073,colors[Math.floor(rand()*7)],'plain')
      }
    }else if(row!==0||col!==5){
      for(let k=0;k<7;k++){
        const x=u+.029*(rand()-.5),y=h-.147+.046*k
        box(x,y,.323,.289,.013+.021*rand(),.037,k%3?paper:0x987b61,'plain')
      }
    }
    box(u,h-.183,.301,.385,.026,.14,walnut)
    box(u+.141,h,.374,.022,.047,.039,brass,'metal')
  }
  for(const x of [-.879,.872]){
    box(x,1.407,.21,.788,.38,.242,walnut)
    for(const h of [1.327,1.507]){
      box(x,h,.344,.737,.163,.046,mahogany)
      box(x,h,.388,.326,.084,.054,brass,'metal')
      box(x,h,.418,.287,.052,.017,ink,'metal')
    }
  }
  west.rod([-.289,.841,.425],[-.289,.984,.425],.058,brass,'metal',.053,10)
  for(let i=0;i<6;i++)box(.916,.843+i*.009,.379,.244,.009,.304,i%2?paper:cream,'plain')
  // Twin casements flanking a closed cupboard; centreline matches the
  // surveyed street bays to within the depth of the interior reveals.
  for(const s of [-1,1]){
    const x=s*.904
    sunny.box(x,1.779,.128,.862,1.389,.262,cream,'plaster')
    sunny.face(x,1.812,.268,.542,1.049,0xf5ffff,'glass')
    for(const t of [-1,1])sunny.box(x+t*.291,1.812,.265,.047,1.128,.104,mahogany)
    sunny.box(x,1.812,.291,.039,1.107,.058,ink)
    for(let j=0;j<7;j++)sunny.box(x,1.277+j*.18,.289,.56,.014,.039,mahogany)
    sunny.box(x,1.238,.245,.73,.069,.317,walnut)
    for(let j=0;j<8;j++)sunny.box(x+.091+j*.025,1.841,.351+j%2*.029,.032,1.082,.055,j%2?0x353333:0x28262b,'rug')
    B.light(...sunny.p(x,1.655,.483),2.307,1.21,0xc4e2ff)
    sunny.box(s*.302,1.809,.168,.594,1.377,.323,walnut)
    sunny.box(s*.302,1.809,.333,.534,1.295,.037,edge)
    sunny.box(s*.302,1.809,.356,.493,1.262,.028,walnut)
    sunny.box(s*.066,1.782,.394,.022,.147,.045,brass,'metal')
  }
  sunny.box(0,2.643,.224,3.77,.564,.467,mahogany)
  sunny.box(0,2.423,.428,3.83,.057,.184,edge)
  for(let i=0;i<12;i++)if(i!==6&&i!==5)issue(B,sunny,(i-5.5)*.278,2.628,.481,i)
}

function chandelier(B,x,z){
  const f=frame(B,x,z)
  f.rod([0,2.91,0],[0,2.976,0],.107,brass,'metal',.136,14)
  f.rod([0,2.47,0],[0,2.91,0],.022,brass)
  B.ball(...f.p(0,2.479,0),.085,.098,.085,brass,'metal')
  f.rod([0,2.33,0],[0,2.47,0],.022,brass,'metal',.048,8)
  for(let j=0;j<6;j++){
    const a=j*pi/3
    const p=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r]
    const arm=[p(.035,2.475),p(.185,2.397),p(.259,2.431),p(.286,2.49),p(.286,2.563)]
    for(let i=1;i<arm.length;i++)f.rod(arm[i-1],arm[i],.012,brass)
    f.rod(p(.286,2.547),p(.286,2.577),.059,brass,'metal',.036)
    f.rod(p(.286,2.577),p(.286,2.686),.073,j%3?0xffdb9d:0xf0b762,'emit',.045,10)
    B.glow(...f.p(...p(.286,2.636)),.43,0xffd78b)
  }
  B.light(...f.p(0,2.403,0),3.9,1.60,0xffc782)
}

function gallery(B){
  const hall=frame(B,8.51,north(8.51),Math.atan(.066))
  // Raised dark rails and restrained framed drawings along the walk.
  for(let i=0;i<5;i++){
    const u=(i-2)*.964
    hall.box(u,1.731,.051,.715,.974,.092,walnut)
    hall.face(u,1.731,.103,.634,.894,brass,'metal')
    hall.face(u,1.731,.106,.599,.868,cream)
    hall.face(u,1.79,.109,.492,.571,colors[(i+4)%7])
    hall.face(u,1.388,.116,.233,.038,brass)
    // Small pen-and-ink townscapes, with a distinct skyline on each.
    for(let k=0;k<7;k++){
      const x=u+(k-3)*.062,y=1.546,h=.134+.053*((i+k*3)%5)
      hall.face(x,y+h/2,.117,.06,h,k%2?0x503c31:0x885d44)
      B.tri(hall.p(x-.03,y+h,.118),hall.p(x,y+h+.053,.118),hall.p(x+.03,y+h,.118),ink)
      for(let j=0;j<3;j++)hall.face(x,y+.032+j*.038,.121,.017,.02,paper)
    }
    for(const s of [-1,1])hall.box(u+s*.333,1.731,.105,.023,.971,.033,edge)
  }
  hall.box(0,.346,.123,1.219,.643,.203,0x393536,'metal')
  for(let j=-12;j<=12;j++)hall.box(j*.046,.361,.262,.026,.532,.059,0x645b52,'metal')
  hall.solid(0,.35,.146,1.23,.7,.29)
  for(const u of [-1.414,1.414]){
    hall.box(u,2.042,.056,.144,.293,.117,mahogany)
    hall.rod([u,1.935,.049],[u,1.963,.274],.016,brass)
    hall.rod([u,1.944,.269],[u,2.152,.269],.031,brass)
    hall.rod([u,2.056,.269],[u,2.18,.269],.102,0xffdfad,'emit',.07)
    B.glow(...hall.p(u,2.118,.272),.43)
    B.light(...hall.p(u,2.117,.45),2.823,1.24,0xffc177)
  }
  const front=frame(B,10.99,.277,-pi/2)
  front.box(0,1.257,.16,1.11,2.52,.406,mahogany)
  front.solid(0,1.257,.16,1.11,2.52,.406)
  for(const s of [-1,1]){
    for(const i of [0,1]){
      const x=.271*s,y=.708+i*1.16
      front.box(x,y,.382,.529,1.132,.057,walnut)
      front.box(x,y,.415,.424,1.023,.02,edge)
      front.box(x,y,.433,.39,.978,.03,walnut)
      front.rod([s*.046,y,.457],[s*.046,y,.496],.016,brass,'metal',.033)
      for(const dh of [-.369,.369]){
        front.face(s*.431,y+dh,.462,.173,.034,ink)
        front.face(s*.484,y+dh,.464,.023,.16,ink)
      }
    }
  }
  for(const y of [.064,1.268,2.481])front.box(0,y,.278,1.175,.095,.449,edge)
  B.light(...front.p(0,2.186,.707),2.674,.79,0xffc08f)

  // The business editors' passage rounds the south side of the library.
  const pass=frame(B,13.213,1.36)
  pass.box(0,1.737,.067,3.866,1.174,.108,mahogany)
  for(let i=0;i<2;i++)for(let j=0;j<12;j++){
    const x=(j-5.5)*.301,h=1.501+i*.483
    issue(B,pass,x,h,.142,j+i*11,.262)
  }
  for(const h of [1.317,1.799,2.281])pass.box(0,h,.148,3.792,.032,.154,oak)
  for(const x of [11.555,13.196,14.835]){
    const f=frame(B,x,south(x),pi-Math.atan(.05))
    f.box(0,1.717,.055,.808,1.444,.101,walnut)
    f.face(0,1.721,.12,.657,1.251,0xbfcbd7,'glass')
    for(let i=-3;i<=3;i++)f.box(0,1.72+i*.178,.133,.636,.022,.047,ink)
    for(let i=-1;i<=1;i++)f.box(i*.214,1.72,.14,.025,1.255,.047,ink)
    f.box(0,1.029,.109,.877,.079,.237,oak)
    if(x===13.196)B.light(...f.p(0,1.705,.317),2.359,.794,0xbee3ff)
  }
  for(const x of [12.065,14.153]){
    B.rod([x,4.059,2.165],[x,4.357,2.165],.019,brass,'metal')
    B.rod([x,3.94,2.165],[x,4.112,2.165],.148,0xffc87f,'emit',.071,9)
    B.glow(x,3.947,2.165,.433)
    B.light(x,3.829,2.165,2.479,.914)
  }
}

export function addLampoonOffice(B){
  let seed=1909
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  envelope(B)
  gallery(B)
  booth(B)
  builtIns(B,rand)
  chandelier(B,9.32,1.35)
}
