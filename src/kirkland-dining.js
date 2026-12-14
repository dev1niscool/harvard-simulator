// Smith Halls · the hall runs east from the entry vestibule. +x is the court.
// Dimensions and connections scaled from the first sheet of the public plan
// https://kirkland.harvard.edu/resource/kirklandblueprintsallfloorspdf
// Looking toward the servery, The Crimson, image 1348999, March 2021
// https://www.thecrimson.com/flyby/article/2021/3/10/kirkland-housing-2021/
// Furnishing, portraits and servery finishes are interpretations.
const pi=Math.PI,ivory=0xfff0d6,pearl=0xfff8e8,linen=0xead9bc,shade=0xcbb798
const brass=0xb48646,gold=0xffd380,bronze=0x66401c,walnut=0x653721,oak=0xc18850
const ink=0x33251f,silver=0xb9bcb4,crimson=0x9b2637,glow=0xffecbb
const north=5.08,end=22.35,width=10.16,extension=8.90,ceiling=5.62
const bay=end/7

// Width, height and projection into the room, in a given wall's local frame.
function frame(B,x,z,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  const p=(u,y,d=0)=>[x+c*u+s*d,y,z-s*u+c*d]
  const box=(u,y,d,w,h,l,col,f)=>B.box(...p(u,y,d),w,h,l,col,f,yaw)
  function panel(u,y,d,w,h,col,f){
    B.quad(p(u-w/2,y,d),p(u+w/2,y,d),p(u+w/2,y+h,d),p(u-w/2,y+h,d),col,f)
  }
  function surround(u,y,d,w,h,r,col){
    for(const k of [-1,1])box(u+k*(w-r)/2,y+h/2,d,r,h,.022,col)
    for(const a of [y+r/2,y+h-r/2])box(u,a,d,w-r*2,r,.022,col)
  }
  return {p,box,panel,surround,yaw}
}
function arch(B,F,u,h,d,r,w,col,n=20,start=0,stop=pi){
  const point=(i,radius)=>{
    const a=start+(stop-start)*i/n
    return F.p(u+radius*Math.cos(a),h+radius*Math.sin(a),d)
  }
  for(let i=0;i<n;i++)B.quad(point(i,r),point(i+1,r),point(i+1,r+w),point(i,r+w),col)
}

// The north-facing panes splay back into the reveals. Concentric glazing bars
// spring from five vertical lights. Dummy fanlights repeat over the two doors.
function sash(B,F,h=1.05,transom=false){
  const {p,box,panel}=F
  const r=.819,head=4.04,reveal=transom?.062:-.188,bar=reveal+.032
  const glass=transom?0xd8cdb0:0xe6f4ff,lead=transom?shade:0xbab4a6
  const ring=(angle,a,b,d)=>p(a*Math.cos(angle),head+b*Math.sin(angle),d)
  const taper=transom?0:.106
  for(let i=0;i<20;i++){
    const a=i*pi/20,b=(i+1)*pi/20
    B.tri(p(0,head,reveal),ring(a,r,r,reveal),ring(b,r,r,reveal),glass,'glass')
    B.quad(ring(a,r,r,reveal),ring(b,r,r,reveal),ring(b,r+taper,r+taper,.032),ring(a,r+taper,r+taper,.032),ivory)
  }
  for(const [dr,w,d,color] of [[0,.09,.036,ivory],[.09,.019,.051,shade],[.109,.031,.058,pearl],[-.025,.022,.043,linen]]){
    arch(B,F,0,head,d,r+taper+dr,w,color)
    for(const s of [-1,1])box(s*(r+taper+dr+w/2),(h+head)/2,d,w,head-h,.031,color)
  }
  for(const s of [-1,1]){
    const v=s*r,k=s*(r+taper)
    B.quad(p(v,h,reveal),p(v,head,reveal),p(k,head,.035),p(k,h,.035),s===1?pearl:linen)
  }
  panel(0,h,reveal,r*2,head-h,glass,'glass')
  // Recessed panes carry a faint representation of the trees across the court.
  if(!transom){
    const side=Math.cos(p(0,0)[2]*4)>0?-1:1
    panel(0,h+.01,reveal+.003,1.631,.57,0xc7dcbd,'glass')
    panel(0,h+.58,reveal+.003,1.631,.72,0xe6d4ca,'glass')
    for(const a of [-.6,0,.6])panel(a,h+.677,reveal+.005,.26,.41,0xc3d4de,'glass')
    const pts=[[-.54,0],[-.49,.73],[-.57,1.42],[-.19,2.12],[-.12,2.60]]
    for(let i=0;i<pts.length-1;i++){
      const at=(j,du)=>p(side*(pts[j][0]+du),h+pts[j][1],reveal+.009)
      const w=.037-.007*i
      B.quad(at(i,-w),at(i,w),at(i+1,w-.007),at(i+1,-w+.007),0xb5b8ae,'glass')
      if(i>0)B.tri(at(i,-w),at(i,w),p(side*(pts[i][0]+(i%2===1?.65:-.53)),h+pts[i][1]+.49,reveal+.009),0xb5b8ae,'glass')
    }
  }
  // The court sash is five panes across, three courses above and three
  // below a broad meeting rail. See Kirkland's 2017 film mk-XTN74ZAY
  // and the Gazette's 041516_dininghalls_gallery_1798.
  for(let i=0;i<=5;i++)box((i-2.5)*r*.4,(h+head)/2,bar,.023,head-h,.025,lead)
  const count=transom?3:6
  for(let i=0;i<=count;i++){
    const rail=!transom&&i===3
    box(0,h+(head-h)*i/count,bar+.001,r*2,rail?.061:.022,.038,rail?ivory:lead)
  }
  if(!transom){
    for(const s of [-1,1]){
      box(s*.8,(head+h)/2,bar+.024,.028,head-h,.035,bronze)
      box(s*.784,(head+h)/2,bar+.048,.037,head-h,.041,ivory)
      box(s*.535,(head+h)/2+.034,bar+.051,.111,.017,.03,brass,'metal')
    }
    box(0,(h+head)/2-.032,bar+.035,r*2,.013,.039,shade)
  }
  for(const a of [.174,.54,.806])arch(B,F,0,head,bar,a,.026,lead)
  for(let i=1;i<8;i++){
    const a=i*pi/8
    B.beam(ring(a,.182,.182,bar),ring(a,.811,.811,bar),.023,.022,lead,'plain')
  }
  box(0,h-.051,.082,2.17,.101,.23,ivory)
  box(0,h-.12,.041,2.03,.041,.142,linen)
}
function pilaster(B,F,u,top=5.04){
  const {box,p}=F
  box(u,top/2,.096,.405,top,.191,ivory)
  for(let j=-2;j<=2;j++){
    const i=u+j*.077
    box(i,top/2,.196,.041,top-.56,.017,shade)
    box(i-.019,top/2,.209,.022,top-.55,.015,pearl)
  }
  for(const [y,w,h,d] of [[.137,.521,.274,.247],[.297,.474,.055,.228],[.349,.442,.049,.21],
    [top-.424,.442,.059,.224],[top-.365,.497,.053,.25],[top-.124,.594,.072,.302],[top-.055,.653,.065,.337]]){
    box(u,y,d/2,w,h,d,ivory)
  }
  for(const s of [-1,1]){
    const v=u+.184*s
    B.rod(p(v,top-.253,.159),p(v,top-.253,.273),.105,linen,'plain',.105,10)
    arch(B,F,v,top-.253,.28,.079,.024,pearl,13,-pi,pi)
    arch(B,F,v,top-.253,.282,.04,.017,shade,11,-pi,pi)
    B.ball(...p(v,top-.253,.283),.034,.034,.034,ivory)
  }
}
function sconce(B,F,u,h=2.54){
  const {p}=F
  B.rod(p(u,h-.18,.026),p(u,h-.18,.093),.084,bronze,'metal')
  B.rod(p(u,h-.18,.089),p(u,h-.18,.142),.069,brass,'metal',.047)
  B.rod(p(u,h-.333,.105),p(u,h-.231,.105),.014,bronze,'metal',.036)
  for(const side of [-1,1]){
    const x=u+side*.132
    const curve=i=>p(u+side*.132*Math.sin(i*pi/8),h-.171-.061*Math.sin(i*pi/4),.121+.136*i/4)
    for(let i=0;i<4;i++)B.rod(curve(i),curve(i+1),.012,brass,'metal',.012,6)
    B.rod(p(x,h-.174,.257),p(x,h-.106,.257),.023,brass,'metal',.041)
    B.rod(p(x,h-.12,.257),p(x,h-.103,.257),.063,bronze,'metal')
    B.rod(p(x,h-.104,.257),p(x,h+.012,.257),.021,glow,'emit')
    B.ball(...p(x,h+.054,.257),.032,.069,.032,0xfff8d6,'emit')
    B.glow(...p(x,h+.054,.257),.445,0xffbd54)
  }
}
function courtBay(B,z,side){
  const F=frame(B,side===1?north:-extension,z,-side*pi/2)
  const {box,panel,surround}=F
  // Opening cut from the face so the reveals have real depth.
  for(const k of [-1,1]){
    const w=bay/2-.909
    panel(k*(.909+w/2),0,0,w+.003,ceiling,ivory,'plaster')
    surround(k*1.254,.265,.018,.348,1.678,.026,linen)
    surround(k*1.254,.316,.031,.276,1.565,.018,pearl)
    box(k*1.254,2.014,.031,.416,.074,.071,ivory)
    sconce(B,F,k*1.247,2.828)
  }
  panel(0,0,0,1.82,1.02,linen)
  const at=(i,t)=>{
    const a=i*pi/20
    return F.p(.923*Math.cos(a),t?ceiling:4.04+.923*Math.sin(a),.002)
  }
  for(let i=0;i<20;i++)B.quad(at(i,0),at(i+1,0),at(i+1,1),at(i,1),ivory,'plaster')
  sash(B,F)
  box(0,.573,.128,2.009,.665,.237,linen)
  box(0,.919,.145,2.09,.069,.332,ivory)
  for(const h of [.371,.774]){
    panel(0,h-.086,.248,1.754,.172,0x72665b)
    for(let i=-13;i<=13;i++)panel(i*.063,h-.087,.252,.031,.174,linen)
  }
  for(const [y,h,d,col] of [[.068,.136,.134,shade],[.184,.098,.108,ivory],[5.11,.17,.1,linen],[5.304,.169,.172,ivory],[5.455,.108,.297,pearl],[5.563,.11,.374,ivory]]){
    box(0,y,d/2,bay,h,d,col)
  }
  for(let i=-10;i<=10;i++)box(i*.152,5.178,.111,.078,.111,.132,ivory)
}
function chandelier(B,x,z,y){
  const stem=(a,b,r,col=brass,r2=r)=>B.rod([x,y+a,z],[x,y+b,z],r,col,'metal',r2,10)
  const top=5.11-y
  stem(.032,top,.013,bronze)
  for(let i=0;i<15;i++)stem(.92+i*.068,.942+i*.068,.023,brass)
  stem(top-.124,top,.037,brass,.183)
  B.ball(x,y-.071,z,.167,.155,.167,brass,'metal')
  for(const [a,b,r,r2] of [[-.278,-.201,.016,.058],[-.04,.083,.133,.063],[.083,.19,.083,.036],[.19,.244,.036,.087],[.24,.306,.087,.038],[.304,.616,.045,.024],[.61,.649,.037,.072],[.649,.71,.073,.042],[.71,.792,.042,.063],[.788,.894,.063,.022]])stem(a,b,r,brass,r2)
  for(let k=0;k<10;k++){
    const a=k*pi/5,c=Math.cos(a),s=Math.sin(a)
    const p=(r,d)=>[x+c*r,y+d,z+s*r]
    const path=[[.064,.091],[.159,.102],[.243,.028],[.343,-.06],[.427,-.079],[.533,-.045],[.591,.06],[.603,.158]]
    for(let j=1;j<path.length;j++)B.beam(p(...path[j-1]),p(...path[j]),.023,.024,brass,'metal')
    B.rod(p(.603,.151),p(.603,.19),.032,brass,'metal',.081)
    B.rod(p(.603,.179),p(.603,.338),.018,0xffdd84,'emit')
    B.ball(...p(.603,.364),.033,.076,.033,0xfffada,'emit')
    B.glow(...p(.603,.364),.55,0xffbb52)
  }
  B.light(x,y+.379,z,6.86,.771,0xffdea3)
}

// The clock and two flanking grilles face the portrait across the room.
// https://news.harvard.edu/wp-content/uploads/2011/06/kirkland_009.jpg
function clock(B,F){
  const {box,p,panel,surround}=F
  for(const s of [-1,1]){
    panel(s*.741,3.274,.052,.508,.617,0x594e40)
    for(let i=0;i<12;i++)panel(s*.741,3.289+i*.05,.056,.498,.019,0xa49477)
    surround(s*.741,3.25,.079,.574,.658,.036,ivory)
  }
  for(const [r,d,c] of [[.465,.122,linen],[.408,.185,gold],[.371,.194,pearl]]){
    B.rod(p(0,3.58,.032),p(0,3.58,d),r,c,c===gold?'metal':'plain',r,28)
  }
  for(let i=0;i<12;i++){
    const at=r=>p(Math.sin(i*pi/6)*r,3.58+Math.cos(i*pi/6)*r,.20)
    B.beam(at(.271),at(.329),.025,.019,bronze,'plain')
  }
  for(const [u,v] of [[-.16,-.098],[.11,.271]])B.beam(p(0,3.58,.21),p(u,3.58+v,.21),.025,.025,ink,'plain')
  box(0,2.85,.103,.451,.225,.143,crimson,'emit')
  B.text?.(0,2.85,.179,.366,.15,0,'EXIT',0xfff4dd)
  for(const h of [2.592,3.071,4.037]){
    box(0,h,.134,2.37,.106,.274,ivory)
    box(0,h+.081,.117,2.27,.053,.193,pearl)
  }
}

// Brass framed oil impression, drawn with layered painted silhouettes.
// https://news.harvard.edu/wp-content/uploads/2016/04/14-041516_dininghalls_gallery_1809_922.jpg
function portrait(B,F){
  const {panel,surround,box,p}=F
  const h=3.56
  const band=(w,y,d,r,col)=>surround(0,h-y/2,d,w,y,r,col)
  band(2.94,2.263,.095,.125,linen)
  band(2.846,2.187,.113,.041,pearl)
  band(2.701,2.071,.11,.034,pearl)
  for(const i of [-1,1])for(let j=0;j<15;j++){
    const u=-1.25+j*.178,d=h+i*1.075
    B.quad(p(u-.061,d,.134),p(u,d+.037,.134),p(u+.061,d,.134),p(u,d-.037,.134),ivory)
  }
  for(const [w,t,d,r,col] of [[1.247,1.579,.229,.125,bronze],[1.23,1.565,.254,.031,gold],[1.116,1.442,.249,.048,brass],[1.046,1.372,.261,.028,gold]])band(w,t,d,r,col)
  for(let k=0;k<12;k++)for(const s of [-1,1]){
    const u=s*.571,y=h-.64+k*.115
    B.quad(p(u-.037,y,.274),p(u,y-.049,.269),p(u+.037,y,.274),p(u,y+.049,.283),k%2?brass:gold,'metal')
  }
  panel(0,h-.69,.209,1.065,1.401,0x63402f)
  let depth=.211
  function patch(c,...outline){
    const d=depth+=.0009
    const point=i=>p(outline[2*i],h+outline[2*i+1],d)
    for(let i=2;i<outline.length/2;i++)B.tri(point(0),point(i-1),point(i),c)
  }
  patch(0x965542,-.51,.69,-.51,-.16,-.18,.26,-.036,.69)
  patch(0x65402c,-.47,-.132,-.29,.67,-.25,.67,-.32,-.024)
  patch(0x504433,.09,.67,.51,.67,.51,-.11,.217,.089)
  patch(0x262421,-.45,-.661,-.31,-.224,-.128,-.1,.074,-.049,.393,-.19,.489,-.662)
  patch(0xaa9780,-.167,-.16,-.085,-.011,.12,.003,-.036,-.237)
  patch(0xf3dfc0,-.143,-.086,.125,.019,.099,-.066,-.087,-.169)
  patch(0x4c3a30,-.07,-.176,.167,-.064,.107,-.247,-.139,-.464)
  patch(0xa88c67,-.158,.204,-.128,.296,.032,.332,.136,.273,.169,.162,.101,.03,-.036,-.028)
  patch(0xe1b187,-.174,.192,-.141,.26,-.034,.277,.085,.197,.066,.039,-.077,-.051,-.166,-.01)
  patch(0xbb7958,.017,.222,.098,.177,.089,.047,-.055,-.039,-.026,.074)
  patch(0xd6bea4,-.127,.264,-.028,.323,.118,.291,.141,.228,.124,.132,.058,.211,-.029,.261)
  patch(0x805138,-.159,.123,-.108,.177,.011,.135,-.073,.147,-.083,.12)
  patch(0x894933,-.157,.023,-.088,.026,-.056,.04,-.119,.051)
  patch(0xf1c08d,-.105,.159,-.211,.062,-.107,.063)
  for(const x of [-.18,-.061])patch(ink,x,.125,x+.026,.139,x+.029,.124,x+.012,.109)
  for(let i=0;i<3;i++)panel(-.071-i*.018,3.17-.091*i,.247,.018,.024,brass)
  box(0,h-.841,.174,.431,.076,.078,brass,'metal')
}
function hearth(B,F){
  const {box,panel,surround}=F
  box(0,1.12,.094,3.99,2.24,.179,ivory)
  panel(0,.023,.187,2.634,1.596,0x4c443a,'stone')
  surround(0,.009,.212,2.703,1.644,.149,0xa39a89)
  panel(0,0,.234,2.344,1.389,0x211c18,'brick')
  for(const s of [-1,1]){
    box(s*1.486,.863,.224,.324,1.726,.204,ivory)
    surround(s*1.486,.093,.332,.237,1.523,.042,linen)
    for(let i=0;i<4;i++)box(s*(1.38+.071*i),.911,.345,.021,1.339,.015,ivory)
    for(const y of [.128,1.607])box(s*1.49,y,.249,.431,.147,.321,pearl)
  }
  for(const [y,w,h,d,col] of [[1.811,3.462,.194,.298,ivory],[1.958,3.602,.1,.353,linen],[2.057,3.823,.098,.431,pearl],[2.139,3.967,.066,.48,ivory]])box(0,y,d/2,w,h,d,col)
  for(let i=-14;i<=14;i++)box(i*.111,1.92,.334,.048,.118,.058,pearl)
  box(0,.032,.362,3.453,.064,.722,0x625748,'stone')
  for(let i=0;i<4;i++)box(0,.111+i*.062,.411,1.547,.062,.136,0x38251b,'wood',(i%2-.5)*.185)
  for(const s of [-1,1]){
    box(s*.867,.337,.459,.052,.553,.052,bronze,'metal')
    B.ball(...F.p(s*.867,.627,.459),.074,.074,.074,brass,'metal')
  }
  portrait(B,F)
  B.solid(0,1.049,end-.23,3.781,2.098,.46)
}
function wallEnds(B){
  const front=frame(B,0,0,0),back=frame(B,0,end,pi)
  function wall(F,intervals){
    let at=-north
    for(const [u,w,h] of [...intervals,[north,0,ceiling]]){
      const left=u-w/2,center=(left+at)/2
      if(left>at){
        F.box(center,ceiling/2,-.058,left-at,ceiling,.111,ivory,'plaster')
        B.solid(...F.p(center,1.61,-.065),left-at,3.22,.137)
      }
      if(w)F.box(u,(h+ceiling)/2,-.058,w,ceiling-h,.111,ivory,'plaster')
      at=u+w/2
    }
    for(let i=0;i<7;i++)F.box(0,4.96+i*.089,.058+i*.017,width,.08,.128+i*.047,[ivory,linen,pearl][i%3])
    for(let j=-32;j<=32;j++)F.box(j*.155,5.171,.244,.072,.132,.121,pearl)
  }
  wall(front,[[-3.46,1.16,2.32],[0,1.6,2.42]])
  wall(back,[[-3.46,1.27,2.36],[3.46,1.27,2.36]])
  for(const [F,jamb] of [[front,1.6],[back,1.27]]){
    for(const s of [-1,1]){
      sash(B,frame(B,s*3.46,F===front?0:end,F.yaw),2.51,true)
      for(const offset of [1.99,4.85])pilaster(B,F,offset*s)
      for(const off of [-1,1]){
        F.box(3.46*s+.743*off,1.162,.052,.169,2.324,.125,ivory)
        F.box(3.46*s+.674*off,1.162,.12,.044,2.324,.092,linen)
      }
      if(F===front)F.box(s*(jamb/2+.088),1.199,.109,.176,2.4,.211,ivory)
      F.box(3.46*s,2.406,.094,1.925,.112,.188,pearl)
      sconce(B,F,s*2.43)
    }
  }
  for(let i=-2;i<=2;i++)front.box(3.46+.295*i,1.264,.048,.027,2.193,.046,linen)
  front.panel(3.46,.164,.016,1.285,2.233,0xe1d6be,'glass')
  for(let j=0;j<7;j++)front.box(3.46,.194+.346*j,.047,1.322,.029,.045,linen)
  for(const F of [front,back]){
    for(const u of [-1.866,1.866])F.box(u,2.103,.046,.107,3.985,.092,ivory)
    for(const s of [-1,1])F.surround(s*1.341,.211,.052,.551,1.767,.051,linen)
  }
  clock(B,front)
  hearth(B,back)
}

// Checkered floor and fluted colonnade on the projecting south side.
// https://news.harvard.edu/wp-content/uploads/2016/10/101916_huds_1381_605.jpg
function hall(B){
  B.box(0,-.079,end/2,width,.158,end,0x604534,'plain')
  B.solid(0,-.088,end/2,width,.176,end)
  B.box(0,ceiling+.082,end/2,width,.164,end,pearl,'plaster')
  const d=extension-north,x=-(north+extension)/2
  B.solid(x,-.081,bay*3.5,d,.162,bay*5)
  B.box(x,ceiling+.076,bay*3.5,d,.152,bay*5,pearl,'plaster')
  for(let i=0;i<6;i++)for(let j=0;j<25;j++){
    const u=-extension+i*d/6,v=bay*(1+j/5),col=(i+j)%2?0xf4e1bf:0x403e3d
    B.quad([u,0,v],[u+d/6,0,v],[u+d/6,0,v+bay/5],[u,0,v+bay/5],col,'stone')
  }
  B.solid(north-.071,1.511,end/2,.27,3.023,end)
  B.solid(-extension+.082,1.511,end/2,.281,3.023,5*bay)
  for(let j=0;j<7;j++){
    courtBay(B,bay*(j+.5),1)
    if(j>=1&&j<=5)courtBay(B,bay*(j+.5),-1)
  }
  for(const [v,dir] of [[bay,0],[bay*6,pi]]){
    const F=frame(B,x,v,dir)
    F.box(0,ceiling/2,-.062,d,ceiling,.122,ivory,'plaster')
    B.solid(x,1.58,v,d,3.16,.124)
    sash(B,F,2.534,true)
    F.panel(0,.008,.032,1.41,2.501,0xb9c7c6,'glass')
    for(const s of [-1,1]){
      pilaster(B,F,s*1.59)
      F.box(s*.741,1.231,.097,.089,2.458,.159,ivory)
    }
    for(let k=-2;k<=2;k++)F.box(k*.273,1.256,.089,.028,2.412,.065,linen)
    for(let j=0;j<8;j++)F.box(0,.192+j*.331,.091,1.414,.033,.047,linen)
    F.box(.603,1.132,.174,.058,.218,.066,brass,'metal')
    F.box(1.204,1.638,.098,.336,.257,.038,brass,'metal')
    F.box(-1.15,2.68,.091,.184,.22,.104,crimson)
  }
  for(const v of [bay*.5,bay*6.5]){
    const F=frame(B,-north,v,pi/2)
    F.box(0,ceiling/2,-.062,bay,ceiling,.122,ivory,'plaster')
    B.solid(-north,1.55,v,.115,3.1,bay)
    if(v>end/2){
      sash(B,F,2.531,true)
      for(const k of [-1,1]){
        F.box(k*.339,1.169,.061,.665,2.338,.106,ivory)
        F.surround(k*.339,.136,.118,.551,.677,.042,linen)
        F.surround(k*.339,.916,.118,.551,1.294,.042,linen)
        F.box(k*.102,1.26,.161,.062,.345,.061,brass,'metal')
      }
    }else{
      F.surround(0,.181,.042,2.69,1.849,.094,linen)
      F.box(0,1.65,.121,1.648,1.345,.098,walnut,'wood')
      F.box(0,1.65,.181,1.528,1.225,.06,0x243833)
      B.text?.(...F.p(0,1.989,.215),1.33,.344,F.yaw,'KIRKLAND  •  IMs',0xffdfb4)
      B.text?.(...F.p(0,1.456,.215),1.28,.501,F.yaw,'SOCCER   /   FLAG FOOTBALL\nGO BOARS!',0xd5ddd8)
      F.box(0,1.047,.198,1.597,.063,.161,oak,'wood')
    }
  }
  for(let j=1;j<=6;j++){
    const v=j*bay
    pilaster(B,frame(B,north,v,-pi/2),0)
    if(j>1&&j<6)pilaster(B,frame(B,-extension,v,pi/2),0)
    const exposed=j>1&&j<6
    if(exposed){
      B.box(-north,2.52,v,.319,5.04,.319,ivory)
      for(const k of [-1,1])pilaster(B,frame(B,-north+.089*k,v,k*pi/2),0)
      for(const k of [-1,1])for(let i=-2;i<=2;i++)B.box(-north+.067*i,2.48,v+k*.157,.034,4.317,.022,shade)
      B.solid(-north,2.45,v,.547,4.9,.547)
    }else pilaster(B,frame(B,-north,v,pi/2),0)
    const size=exposed?extension+north:width,center=north-size/2
    B.box(center,5.341,v,size,.56,.473,ivory)
    B.box(center,5.055,v,size,.114,.55,pearl)
    for(const k of [-1,1]){
      for(const [h,a,w,c] of [[5.178,.05,.057,linen],[5.318,.064,.093,pearl],[5.47,.142,.205,ivory],[5.585,.08,.314,pearl]]){
        B.box(center,h,v+k*(.224+w/2),size,a,w,c)
      }
      for(let i=0;i<Math.floor(size/.189);i++){
        const u=north-.229-i*.189
        B.box(u,5.385,v+k*.331,.093,.084,.114,linen)
      }
    }
    if(j===1||j===3||j===5){
      for(const u of [-3.235,3.235])chandelier(B,u,v,3.163)
    }
  }
  chandelier(B,0,5*bay,3.163)
  B.box(-north,5.337,end/2,.562,.542,end,ivory)
  for(const s of [-1,1])B.box(-north+s*.28,5.56,end/2,.448,.117,end,pearl)
  for(const v of [1.61,7.79,14.42,20.45])B.light(4.304,2.97,v,8.54,.887,0xeaf1ff)
  for(const v of [4.681,10.88,17.67])B.light(-7.69,3.15,v,8.982,1.09,0xfff7e7)
  B.light(-1.376,3.65,end-2.043,7.88,.799,0xffe0ad)
  wallEnds(B)
}

// Low-poly bowed Windsor backs. The curved rail and seven fine spindles
// are individual solids, leaving the spaces between them open.
function windsor(B,x,z,side,offset){
  const F=frame(B,x,z,side*pi/2+offset),{p,box}=F
  const c=offset>0?0x804324:0x794127
  box(0,.447,0,.472,.061,.405,c,'wood')
  for(const k of [-1,1]){
    for(const j of [-1,1])B.beam(p(k*.156,.438,j*.133),p(k*.203,.013,j*.202),.034,.035,c)
    B.beam(p(k*.187,.19,-.157),p(k*.187,.19,.173),.024,.023,walnut)
    B.beam(p(k*.223,.425,-.136),p(k*.254,.659,-.127),.023,.024,c)
    B.beam(p(k*.254,.647,-.171),p(k*.228,.68,.218),.036,.036,c)
  }
  B.beam(p(-.184,.204,.013),p(.184,.204,.013),.024,.023,walnut)
  const rim=(x,y)=>p(x,y,.212+.138*(y-.525))
  for(let i=-3;i<=3;i++){
    const a=i*.067,h=.673+Math.sqrt(.238*.238-a*a)
    B.beam(p(.74*a,.469,.165),rim(a,h),.018,.018,c)
  }
  for(let i=-1;i<10;i++){
    const at=j=>j<0?rim(-.21,.456):j>9?rim(.21,.456):rim(-.238*Math.cos(pi*j/9),.673+.238*Math.sin(pi*j/9))
    B.beam(at(i),at(i+1),.033,.032,c)
  }
}
function diningTable(B,x,z,group){
  const length=2.003
  // Cast trestle rail, spread feet, bevelled top and brushed steel shakers.
  B.box(x,.752,z,1.077,.064,length,group%3===0?0xc99153:oak,'wood')
  B.box(x,.706,z,1.021,.034,length-.073,walnut,'wood')
  B.box(x,.231,z,.061,.081,1.422,ink)
  for(const s of [-1,1]){
    const v=z+.69*s
    B.box(x,.36,v,.106,.71,.086,ink)
    B.box(x,.058,v,.819,.095,.096,ink)
    for(const k of [-1,1])B.beam([x,.269,v],[x+k*.235,.061,v],.049,.061,ink,'plain')
    for(let k=-1;k<=1;k++)windsor(B,x+s*.791,z+.638*k,s,.093*Math.sin(4.28*group+2.91*s+1.73*k))
    B.rod([x+s*.043,.787,z+.591],[x+s*.043,.899,z+.591],.029,s>0?pearl:ink,'glass',.026,6)
    B.rod([x+s*.043,.894,z+.591],[x+s*.043,.929,z+.591],.032,silver,'metal',.027,6)
  }
  if(group%5===3){
    B.box(x+.219,.803,z-.241,.331,.037,.248,crimson,'wood',.181)
    B.box(x+.211,.829,z-.238,.311,.015,.235,ivory,'plain',.181)
    B.box(x+.141,.841,z-.214,.015,.012,.189,ink,'plain',-.26)
  }
  B.solid(x,.459,z,1.784,.918,length)
}
// The 2025 housing-day view has square tables set diagonally around a
// central aisle. The checkerboard wing has longer, joined trestles.
// https://www.thecrimson.com/flyby/article/2025/3/12/harvard-kirkland-housing-market-2025/
function salt(B,x,z){
  for(const s of [-1,1]){
    const u=x+s*.043
    B.rod([u,.787,z],[u,.897,z],.028,s>0?pearl:ink,'glass',.026,6)
    B.rod([u,.891,z],[u,.923,z],.031,s===1?silver:crimson,'metal',.024,6)
  }
}
function cafeTable(B,x,z,index){
  const a=pi*.25+Math.sin(index*4.173)*.061
  B.box(x,.75,z,.968,.07,.968,index%3===1?0xcd935f:oak,'wood',a)
  B.box(x,.704,z,.922,.037,.922,walnut,'wood',a)
  B.box(x,.384,z,.114,.689,.114,ink,'metal')
  for(const angle of [a,a+pi/2])B.box(x,.052,z,.814,.083,.088,ink,'plain',angle)
  for(let i=0;i<4;i++){
    const yaw=a+i*pi/2,place=.683+.05*Math.sin(index*4.1+i)
    windsor(B,x+Math.sin(yaw)*place,z+Math.cos(yaw)*place,1,yaw-pi*.5+.127*Math.cos(7.33*index+i))
  }
  B.solid(x,.463,z,1.447,.926,1.426)
  salt(B,x+.073,z+.154)
  if(index%7===4){
    B.box(x-.134,.809,z-.129,.259,.043,.196,crimson,'wood',-.127)
    B.box(x-.137,.836,z-.13,.246,.012,.185,ivory,'plain',-.127)
    B.box(x-.083,.848,z-.118,.012,.009,.16,ink,'plain',.144)
  }
}
function tableGroups(B){
  const bases=[]
  for(const u of [-3.604,-1.24,1.24,3.604])for(let j=0;j<9;j++){
    const v=2.49+j*2.019
    cafeTable(B,u,v,bases.length)
    bases.push([u,v])
  }
  for(let i=0;i<6;i++)diningTable(B,-6.956,5.757+i*2.13,i+2)
  // Subtle wear and occlusion on individual quarry pavers. A dark rim follows
  // the table legs and skirting without a shadow pass for every candle.
  const cols=39,rows=86
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const u=(i+.5)*width/cols-north,v=(j+.5)*end/rows
    let dist=1.32
    for(const [x,z] of bases){
      if(Math.abs(v-z)>1.21||Math.abs(u-x)>1.21)continue
      dist=Math.min(dist,Math.max(Math.abs(u-x),Math.abs(v-z)))
    }
    const dim=Math.min(1,Math.max(.61,.612+.461*dist),.772+.28*Math.min(v,end-v,north-Math.abs(u)))
    const t=dim*(.98+.048*Math.sin(17.69*i+39.41*j+1.74*i*j))
    const pigment=(Math.round(163*t)<<16)+(Math.round(93*t)<<8)+Math.round(63*t)
    const dx=width/cols/2-.004,dz=end/rows/2-.004
    B.quad([u-dx,.003,v-dz],[u+dx,.003,v-dz],[u+dx,.003,v+dz],[u-dx,.003,v+dz],pigment,'wood')
  }
}

export function addKirklandDining(B){
  hall(B)
  tableGroups(B)
  servery(B)
}

function servery(B){
  const z0=end,z1=end+10.3,z=(z0+z1)/2
  B.box(0,-.082,z,width,.164,10.3,0xb5aa94,'stone')
  B.solid(0,-.082,z,width,.164,10.3)
  B.box(0,3.46,z,width,.202,10.3,ivory,'plaster')
  for(const side of [-1,1]){
    B.box(side*north,1.67,z,.143,3.388,10.3,0xe2cda7,'plaster')
    B.solid(side*north,1.67,z,.143,3.388,10.3)
  }
  B.box(0,1.67,z1,.121+width,3.388,.142,ivory,'plaster')
  B.solid(0,1.67,z1,width,3.388,.142)
  for(const u of [-2.81,2.81])for(const v of [z0+2.38,z0+7.96]){
    B.box(u,3.314,v,1.118,.074,.638,0xfff6e1,'emit')
    B.light(u,3.118,v,7.81,1.59,0xfff9e8)
  }
  B.light(.05,2.69,z,6.91,1.04,0xffe5b8)
  serveryInterior(B,z)
}

// Rounded stainless sneeze-guard rails and a counter lip leave the service
// pans visible. Individual solids stop at counter height, clear of the aisle.
function buffet(B,x,z,yaw,n,offset,sign){
  const {box,panel,p}=frame(B,x,z,yaw),w=.607*n+.256
  const foods=[0x648345,0xba4c29,0xdaa44c,0xdcc892,0x517b2d,0xbf6647,0xe4c06a]
  B.solid(x,.626,z,w,1.252,1.016,yaw)
  box(0,.124,0,w-.137,.246,.817,ink)
  box(0,.512,0,w,.693,.913,0x836d5c,'wood')
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){
      const u=(i-n/2+.5)*.607
      box(u,.545,s*.46,.586,.549,.022,0xa88d71,'wood')
      box(u,.751,s*.481,.208,.018,.031,silver,'metal')
    }
    for(const k of [-1,1])box(k*(w/2-.081),1.232,s*.288,.03,.705,.03,silver,'metal')
    box(0,1.524,s*.287,w,.031,.031,silver,'metal')
    box(0,.806,s*.542,w,.038,.036,silver,'metal')
  }
  box(0,.884,0,w+.12,.085,1.057,0x50453e,'stone')
  box(0,1.599,0,w,.056,.682,0xb7bbb7,'metal')
  box(0,1.566,0,w-.138,.014,.495,0xffe5ac,'emit')
  for(let i=0;i<n;i++){
    const u=(i-n/2+.5)*.607,col=foods[(i+offset)%foods.length]
    box(u,.936,0,.579,.031,.758,silver,'metal')
    box(u,.952,0,.518,.024,.688,0x594839,'metal')
    box(u,.971,0,.464,.016,.624,col,'rug')
    for(let j=0;j<11;j++){
      const v=Math.sin(2.51*j+i)*.21
      box(u-.19+.1*(j%5),.994,v,.093,.047,.098,j%4?col:foods[(offset+i+2)%foods.length],'plain',j*1.312)
    }
    B.beam(p(u+.068,1.011,.175),p(u+.18,1.068,.422),.024,.018,silver,'metal')
    box(u,1.673,.014,.389,.157,.022,ivory)
    for(const y of [1.659,1.699])panel(u,y,.027,.216,.019,ink)
  }
  if(sign){
    box(0,2.333,.012,w-.088,.426,.063,walnut)
    B.text?.(...p(0,2.333,.046),w-.174,.337,yaw,sign,0xffedcc,0x753127)
    for(const s of [-1,1])box(s*w*.321,2.94,0,.019,.824,.02,bronze)
  }
}
function drinkStation(B,x,z,yaw){
  const {box,p,panel}=frame(B,x,z,yaw)
  B.solid(x,.919,z,3.094,1.838,.926,yaw)
  box(0,.459,0,3.069,.892,.792,walnut,'wood')
  box(0,.934,0,3.173,.094,.913,silver,'metal')
  box(-.652,1.151,-.133,1.582,.355,.466,ink)
  box(-.652,1.812,-.057,1.582,.47,.655,0x29272a,'metal')
  box(-.652,1.043,.18,1.614,.073,.357,silver,'metal')
  for(let i=0;i<6;i++){
    const u=-1.293+i*.254
    box(u,1.476,.162,.091,.224,.091,ink)
    box(u,1.312,.197,.038,.284,.036,silver,'metal')
    panel(u,1.677,.272,.199,.269,[0xb22938,0x293e70,0x2b7142,0xdf8d31,0x9cc5d5,0x6f2922][i])
    panel(u,1.75,.275,.117,.036,pearl)
  }
  for(let i=0;i<2;i++){
    const u=.504+i*.653
    B.rod(p(u,1.061,-.068),p(u,1.782,-.068),.218,silver,'metal',.223,12)
    for(const h of [1.044,1.728,1.794])B.rod(p(u,h,-.068),p(u,h+.042,-.068),.228,ink,'metal',.229,12)
    box(u,1.316,.201,.056,.218,.109,ink)
    box(u,1.365,.281,.065,.081,.114,crimson)
    for(let j=0;j<4;j++)B.rod(p(u+.219,.989+j*.031,.245),p(u+.219,1.064+j*.031,.245),.052,ivory,'plain',.067,8)
  }
}
function serveryInterior(B,z){
  buffet(B,-.273,z+.094,-pi/2,5,0,'SALAD BAR')
  buffet(B,-4.43,z-.056,pi/2,7,3,'HOT ENTRÉES')
  buffet(B,.399,z+4.436,pi,10,5,'KIRKLAND  •  GRILL')
  drinkStation(B,4.413,z-.866,-pi/2)
  for(let j=0;j<10;j++)B.box(0,3.327,end+.597+j,.113+width,.036,.027,silver)
  for(let j=-4;j<=4;j++)B.box(j,3.323,z,.027,.029,10.286,silver)
  for(let i=0;i<3;i++){
    const x=(i-1)*1.317
    B.box(x,1.156,end+.45,1.286,2.312,.841,0x433734,'wood')
    B.box(x,1.229,end+.891,1.166,1.762,.057,0x655346)
    for(let j=0;j<4;j++){
      const y=.422+j*.402
      B.box(x,y,end+.923,1.202,.047,.393,0xb4926e,'wood')
      for(let k=0;k<3;k++){
        const u=x+.341*(k-1)
        for(let a=0;a<4;a++){
          const h=y+.037+a*.039
          B.rod([u,h,end+1],[u,h+.039,end+1],.108,pearl,'plain',.147,8)
        }
      }
    }
  }
  B.solid(0,1.162,end+.602,3.984,2.324,1.204)
  B.box(-2.042,1.07,end+.475,.647,2.139,.881,silver,'metal')
  B.box(-2.04,1.27,end-.021,.612,1.012,.033,0x6c5d4b)
  for(let i=0;i<4;i++)B.box(-2.03+((i%2)-.5)*.238,1.016+.398*Math.floor(i/2),end-.054,.199,.307,.008,[pearl,crimson,ivory,0xe1c162][i])
  B.solid(-2.041,1.051,end+.432,.658,2.102,.925)
  B.box(-3.46,2.43,end-.092,.511,.247,.101,ivory)
  B.text?.(-3.46,2.43,end-.148,.401,.16,pi,'EXIT',0xcd4a42,0xfff3d0)
  B.text?.(-.229,2.333,z+.094,2.99,.336,pi/2,'SALAD BAR',0xffedcc,0x753127)
  for(const s of [-1,1]){
    const F=frame(B,s*3.46,end+.127,0)
    for(const k of [-1,1])F.box(.671*k,1.155,.032,.096,2.31,.124,shade)
    F.box(0,2.344,.032,1.446,.111,.124,ivory)
    F.box(0,2.607,.037,.538,.226,.103,brass,'metal')
    B.text?.(...F.p(0,2.607,.091),.491,.151,0,'DINING HALL',0x56252c,ivory)
  }
  // Low skirting and twin lines of quarry tile around the service aisle.
  for(const s of [-1,1]){
    const F=frame(B,s*(north-.079),z,-pi/2*s)
    F.box(0,.093,.016,10.241,.187,.073,0x877169)
    for(const h of [1.1,1.217])F.box(0,h,.014,10.241,.065,.043,h>1.2?0xbb975c:0x864933)
  }
  for(const k of [-1,1]){
    const F=frame(B,k*(north-.102),z+2.78,-pi/2*k)
    F.box(0,1.713,.041,1.467,.907,.092,walnut,'wood')
    B.text?.(...F.p(0,1.713,.091),1.354,.807,F.yaw,k===1?'BRAIN BREAK\nSunday – Thursday\n9 PM':'KIRKLAND HOUSE\nCOMMUNITY NIGHT\nThursday',0xffefcb,0x34433e)
  }
}
