// Smith Halls, Harvard. Dimensions and openings from the public Kirkland
// House first-floor plan (SAPHYRE). Junior Common Room woodwork, curtains,
// lights, trophy cabinet and lounge groups after the photographs at
// flickr.com/photos/trevba/6942322851, /6942322195 and /6796208092.
// Both grand pianos are specified on Harvard's Room Reservations page.
// The Senior Common Room is an interpretation of the smaller room with
// kitchenette and reception easel described and pictured by Kirkland.
const oak=0x80482c,cherry=0x713d29,dark=0x47261d,lightOak=0xab7249,cream=0xfff0d2,
  chalk=0xf4ebd8,stone=0xc4b49b,iron=0x322a24,gold=0xc49446,bronze=0x85582d,
  brass=0xdda951,crimson=0x962334,sky=0xd7edff,ink=0x18161a,pi=Math.PI,tau=pi*2
const J=18.92,W=5.12,H=5.14

// X runs along the wall, Z extends from the paneling into the room.
function frame(B,x,z,a=0){
  const c=Math.cos(a),s=Math.sin(a)
  const p=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c]
  function box(u,y,v,w,h,d,color,finish='wood',block=false){
    const at=p(u,y,v)
    B.box(...at,w,h,d,color,finish,a)
    if(block)B.solid(...at,w,h,d,a)
  }
  const solid=(u,y,v,w,h,d)=>B.solid(...p(u,y,v),w,h,d,a)
  const beam=(u,y,v,U,Y,V,w,d,col,mat='wood')=>B.beam(p(u,y,v),p(U,Y,V),w,d,col,mat)
  const rod=(u,y,v,U,Y,V,r,col,mat='metal',r2=r,n=8)=>B.rod(p(u,y,v),p(U,Y,V),r,col,mat,r2,n)
  const ball=(u,y,v,w,h,d,col,mat='metal')=>B.ball(...p(u,y,v),w,h,d,col,mat)
  return {B,p,box,solid,beam,rod,ball}
}
function rectangle(F,u,y,z,w,h,t,color,mat='wood'){
  for(const s of [-1,1]){
    F.box(u+s*(w-t)/2,y,z,t,h,t,color,mat)
    F.box(u,y+s*(h-t)/2,z,w-2*t,t,t,color,mat)
  }
}
function panel(F,u,y,z,w,h){
  F.box(u,y,z,w,h,.028,cherry)
  rectangle(F,u,y,z+.021,w-.02,h-.02,.047,oak)
  rectangle(F,u,y,z+.032,w-.128,h-.128,.016,lightOak)
}
function crown(F,w,h){
  for(const [y,d,b,c] of [[.066,.14,.132,dark],[.175,.104,.096,oak],[1.03,.082,.065,dark],
    [1.105,.123,.087,oak],[h-.409,.096,.124,oak],[h-.316,.132,.042,lightOak],
    [h-.167,.178,.14,cherry],[h-.064,.244,.128,oak]]){
    F.box(0,y,d*.5,w,b,d,c)
  }
}
function entry(F,u,w,h,col=oak){
  for(const s of [-1,1]){
    F.box(u+s*(w/2+.09),h/2,.032,.18,h,.176,col)
    F.box(u+s*(w/2+.13),h/2,.135,.054,h,.052,lightOak)
    F.box(u+s*(w/2+.079),.164,.054,.18,.328,.226,dark)
  }
  F.box(u,h+.088,.043,w+.34,.176,.172,col)
  F.box(u,h+.202,.104,w+.503,.087,.203,lightOak)
}
function floor(B,left,right,near,far,h){
  const x=(left+right)/2,z=(near+far)/2,w=right-left,d=far-near
  B.box(x,-.09,z,w,.18,d,0xc58e55,'wood')
  B.solid(x,-.09,z,w,.18,d)
  B.box(x,h+.067,z,w,.134,d,cream,'plaster')
  B.solid(x,h+.067,z,w,.134,d)
  // Four staves per block, turned 90° at each joint as in F0l788n9iCQ.
  const nx=Math.ceil(w/.418),nz=Math.ceil(d/.418)
  const colors=[0xcf9b64,0xc68f57,0xbd884f,0xd39c60,0xdba86c]
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const turn=(i+j)%2,dx=w/nx-.004,dz=d/nz-.004
    const at=(s,t)=>[left+i*w/nx+dx*(turn?s:t),.003,near+j*d/nz+dz*(turn?t:s)]
    for(let k=0;k<4;k++){
      const a=k/4,b=(k+.98)/4
      const tone=colors[(i*7+j*13+i*j+k*3+k*j)%colors.length]
      B.quad(at(a,0),at(b,0),at(b,1),at(a,1),tone,'wood')
    }
  }
}
function carpet(B,x,z,w,d,red){
  const pad=(margin,y,tone)=>B.box(x,.007+y,z,w-margin*2,.009,d-margin*2,tone,'rug')
  pad(0,0,0x732430);pad(.041,.005,0xf0c690);pad(.083,.011,0x3c4759)
  pad(.22,.017,0xe0a36f);pad(.25,.023,red?0x982938:0xb24e42)
  const gem=(x,z,y,r,t)=>B.quad([x-r,y,z],[x,y,z-r],[x+r,y,z],[x,y,z+r],t,'rug')
  for(const side of [-1,1]){
    for(let u=-w/2+.19;u<w/2-.13;u+=.165)gem(x+u,z+side*(d/2-.151),.026,.06,0xffca90)
    for(let v=-d/2+.326;v<d/2-.17;v+=.165)gem(x+side*(w/2-.151),z+v,.026,.06,0xefaa70)
  }
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const a=x+i*(w-.934)/6,v=z+j*(d-.954)/6
    gem(a,v,.037,.177,0xdc935a)
    gem(a,v,.038,.112,(i+j)%2?0x784135:0x4b4751)
    gem(a,v,.039,.042,cream)
  }
}
// Cloth is upholstered over a rounded rectangle, with a bead at each seam.
function cushion(F,x,y,z,w,h,d,col,r=.103){
  const curve=(i,k,top)=>{
    const a=pi/2*(i+k*.5),u=Math.cos(a),v=Math.sin(a)
    return F.p(x+(i===0||i===3?1:-1)*(w/2-r)+u*(r-top*.023),
      y+h*(top-.5),z+(i<2?1:-1)*(d/2-r)+v*(r-top*.023))
  }
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const q=t=>curve(i,j,t),s=t=>j===2?curve((i+1)%4,0,t):curve(i,j+1,t)
    F.B.quad(q(0),s(0),s(1),q(1),col,'rug')
    F.B.tri(q(1),s(1),F.p(x,y+h*.551,z),col,'rug')
    F.B.tri(q(0),s(0),F.p(x,y-h*.5,z),col,'rug')
  }
}
function lounge(B,x,z,a,col,sofa=false,stripe=false){
  const F=frame(B,x,z,a),w=sofa?2.64:.946
  F.solid(0,.464,0,w,.927,.88)
  for(const s of [-1,1])for(const t of [-1,1])
    F.rod(s*(w/2-.135),.034,t*.354,s*(w/2-.184),.306,t*.296,.029,dark,'wood',.057,6)
  F.box(0,.248,0,w-.09,.112,.785,dark)
  cushion(F,0,.332,0,w-.033,.157,.865,col)
  cushion(F,0,.45,.054,w-.218,.153,.846,col)
  cushion(F,0,.753,-.331,w-.129,.758,.247,col)
  if(sofa)F.ball(0,1.075,-.342,w*.383,.144,.106,col,'rug')
  if(stripe)for(let i=-5;i<=5;i++){
    F.box(i*.065,.83,-.201,.022,.537,.012,0x6b3c2e,'rug')
    F.box(i*.065,.532,.096,.022,.009,.61,0x995e3b,'rug')
  }
  for(const s of [-1,1]){
    const u=s*(w/2-.086)
    cushion(F,u,.594,0,.173,.441,.82,col,.079)
    F.rod(u,.834,-.354,u,.767,.401,.124,col,'rug',.102,9)
    if(!sofa)F.rod(u,.78,-.275,u,1.123,-.296,.104,col,'rug',.124,8)
  }
}
function coffee(B,x,z){
  const F=frame(B,x,z)
  F.rod(0,.457,0,0,.516,0,.694,oak,'wood',.713,24)
  F.rod(0,.407,0,0,.456,0,.607,cherry,'wood',.616,24)
  F.solid(0,.266,0,1.152,.518,1.152)
  for(const s of [-1,1])for(const t of [-1,1])
    F.rod(s*.351,.036,t*.351,s*.306,.407,t*.306,.035,cherry,'wood',.054)
  for(let i=0;i<3;i++){
    F.box(.122+i*.022,.543+i*.05,-.181,.266,.05,.333,[crimson,0x414c67,0x45655d][i])
    F.box(.122+i*.022,.541+i*.05,-.174,.26,.031,.333,cream,'plain')
  }
}
function lamp(B,x,z,y=0){
  const at=(h)=>[x,y+h,z],h=y?1.033:1.945
  B.rod(at(.012),at(.077),.142,iron,'metal',.108,12)
  B.rod(at(.075),at(h-.307),.021,bronze,'metal')
  B.ball(...at(h-.401),.056,.106,.056,brass,'metal')
  B.rod(at(h-.312),at(h+.062),.295,0xffdfab,'glass',.137,14)
  B.rod(at(h-.318),at(h-.307),.297,0xffe6ba,'emit',.297,14)
  B.ball(...at(h+.085),.025,.024,.025,bronze,'metal')
  B.glow(...at(h-.245),.433,0xffc877)
}

function arch(F,x,y,z,r,w,col,style='wood'){
  for(let k=0;k<16;k++){
    const at=(i,h)=>F.p(x+Math.cos(pi*i/16)*h,y+Math.sin(pi*i/16)*h,z)
    F.B.quad(at(k,r),at(k+1,r),at(k+1,r+w),at(k,r+w),col,style)
  }
}
function bay(F,x){
  const bottom=.687,spring=3.382,r=.779
  F.box(x,(bottom+spring)/2,.096,r*2,spring-bottom,.055,sky,'glass')
  for(let k=0;k<12;k++){
    const at=i=>F.p(x+r*Math.cos(pi*i/12),spring+r*Math.sin(pi*i/12),.123)
    F.B.tri(F.p(x,spring,.123),at(k),at(k+1),sky,'glass')
  }
  arch(F,x,spring,.134,r,.106,dark)
  arch(F,x,spring,.146,r+.071,.019,lightOak)
  arch(F,x,spring,.136,r*.514,.026,iron)
  for(let i=1;i<8;i++){
    const a=i*pi/8
    F.beam(x+.411*Math.cos(a),spring+.411*Math.sin(a),.149,
      x+r*Math.cos(a),spring+r*Math.sin(a),.149,.019,.021,iron)
  }
  for(let j=-2;j<=2;j++)F.box(x+j*r/2,2.033,.145,.028,2.714,.042,iron)
  for(let k=0;k<=6;k++)F.box(x,bottom+k*(spring-bottom)/6,.154,r*2,k%3?.018:.045,.034,iron)
  F.box(x,bottom-.046,.168,1.983,.084,.31,lightOak)
  F.box(x,bottom-.132,.112,1.793,.082,.207,dark)
  F.box(x,.31,.186,1.747,.391,.223,cherry)
  F.box(x,.309,.304,1.637,.292,.018,iron,'metal')
  for(let j=-3;j<=3;j++)F.box(x,.313+.038*j,.322,1.638,.014,.021,0x664835,'metal')
  for(const s of [-1,1])F.box(x+s*.714,.304,.337,.024,.311,.014,bronze,'metal')
  for(const s of [-1,1]){
    F.box(x+s*(r+.042),2.039,.109,.098,spring-bottom+.02,.156,dark)
    for(let i=0;i<6;i++){
      const u=x+s*(r-.054+i*.058)
      const pt=(k,y)=>F.p(u+.062*k+s*(y<2?.071:0),y,.324+.059*((i+k)%2))
      F.B.quad(pt(0,.747),pt(1,.747),pt(1,4.321),pt(0,4.321),i%2?0x811229:0xb22b40,'rug')
    }
  }
  F.rod(x-1.126,4.347,.281,x+1.126,4.347,.281,.026,bronze)
}
function giltFrame(F,x,y,z,w,h){
  F.box(x,y,z,w,h,.081,dark)
  rectangle(F,x,y,z+.066,w+.029,h+.029,.079,gold,'metal')
  rectangle(F,x,y,z+.094,w-.084,h-.084,.017,brass,'metal')
}
function portrait(F,x,y){
  // Small oval silhouettes, in the positions of the gilt framed oils.
  giltFrame(F,x,y,.108,.974,1.453)
  F.box(x,y,.202,.805,1.29,.019,0x423528,'rug')
  const ellipse=(u,v,z,w,h,tone)=>{
    const p=i=>F.p(x+u+w*Math.cos(i*pi/8),y+v+h*Math.sin(i*pi/8),z)
    for(let j=0;j<16;j++)F.B.tri(p(j),p(j+1),F.p(x+u,y+v,z),tone)
  }
  ellipse(0,-.288,.218,.33,.302,0x191e26)
  ellipse(0,.196,.221,.199,.252,0x746049)
  ellipse(-.037,.155,.223,.139,.181,0xad6a43)
  F.B.tri(F.p(x-.108,y-.033,.227),F.p(x+.127,y-.044,.227),F.p(x+.05,y-.258,.227),cream)
  F.B.tri(F.p(x-.164,y+.18,.226),F.p(x-.191,y+.125,.226),F.p(x-.151,y+.115,.226),0xb97648)
  ellipse(-.108,.199,.228,.014,.012,ink)
  ellipse(.057,.228,.229,.051,.123,0x6d5941)
  F.box(x,y-.747,.216,.255,.063,.017,brass,'metal')
}
function chandelier(B,z){
  const y=3.738,pt=(i,r,h)=>[Math.cos(i*tau/18)*r,h,z+Math.sin(i*tau/18)*r]
  B.rod([0,4.789,z],[0,H,z],.113,bronze,'metal',.193,12)
  B.ball(0,4.719,z,.121,.162,.121,brass,'metal')
  for(let i=0;i<18;i++){
    if(i%3===0)B.beam(pt(i,.084,4.736),pt(i,.663,y),.019,.022,brass,'metal')
    for(const [r,h] of [[.573,y-.107],[.658,y-.018],[.711,y+.046]]){
      B.beam(pt(i,r,h),pt(i+1,r,h),.042,.039,gold,'metal')
    }
    B.beam(pt(i,.573,y-.106),pt(i,.711,y+.046),.039,.031,bronze,'metal')
    B.ball(...pt(i,.572,y-.161),.026,.061,.026,gold,'metal')
    B.rod(pt(i,.704,y+.041),pt(i,.704,y+.112),.027,gold,'metal',.052,6)
    B.ball(...pt(i,.704,y+.149),.048,.068,.048,0xffe7af,'emit')
    B.glow(...pt(i,.704,y+.144),.288)
  }
  B.light(0,y+.21,z,8.77,1.57,0xffda92)
}
function casework(F,u,y,h,w){
  const n=4
  for(const s of [-1,1])F.box(u+s*(w/2-.054),y+h/2,.163,.108,h,.303,oak)
  F.box(u,y+h/2,.071,w-.214,h,.089,dark)
  let seed=186
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const colors=[0x814135,0x7d2429,0x1b4752,0x41372a,0x8e7856,0x513b59,0x264d45,0x926246]
  for(let i=0;i<=n;i++){
    const h0=y+i*h/n
    F.box(u,h0,.189,w,.059,.359,cherry)
    if(i===n)continue
    for(let q=-w/2+.157;q<w/2-.189;){
      const a=.041+.05*random(),b=h/n*(.488+.352*random()),x=u+q+a/2,z=.236+.023*random()
      F.box(x,h0+.031+b/2,z,a-.004,b,.189,colors[Math.floor(random()*colors.length)],'rug')
      if(random()>.48)F.box(x,h0+.062+b*.592,z+.096,a*.65,.014,.006,gold)
      q+=a
    }
  }
}
// Kirkland film frames oXWtxxiUZO8 and hKKW7FJ36Mk locate the crest and
// trophy case. The Gazette's 040518_Scherba_007/008 resolve the carved
// flower wreath, ribbon, corner scrolls and drop garlands. Each leaf has
// a raised midrib so the highlights change as you walk past the fire.
function medal(F){
  const {B,p}=F,y0=3.067
  function leaf(x,y,z,a,l,w,tint=oak){
    const u=Math.cos(a),v=Math.sin(a)
    const at=(t,r,h)=>p(x+u*l*t-v*w*r,y+v*l*t+u*w*r,z+w*h)
    const base=at(0,0,0),peak=at(.5,0,.78),tip=at(1,0,.21)
    for(const side of [-1,1]){
      const edge=at(.48,side,.08)
      B.tri(base,edge,peak,tint,'wood')
      B.tri(peak,edge,tip,side<0?tint:cherry,'wood')
    }
  }
  function rose(x,y,z,r){
    for(let i=0;i<7;i++)leaf(x,y,z,i*tau/7,r,r*.51,oak)
    for(let i=0;i<5;i++)leaf(x,y,z+r*.31,(i+.5)*tau/5,r*.49,r*.35,0x92583a)
  }
  // Return the floral panel to the oak cornice with a pair of scrolls.
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const y=2.074+i*.278,x=s*(1.182+.019*Math.sin(i*2))
      for(const k of [-1,1])leaf(x,y,.303,k*.53-pi/2,.21,.051)
      if(i%2)rose(x,y-.056,.35,.107)
    }
    for(const top of [-1,1]){
      const point=i=>{
        const r=.34-i*.011,a=i*.369
        return [s*(.78-r*Math.cos(a)),y0+top*(.904+r*Math.sin(a))]
      }
      for(let i=0;i<24;i++){
        const [x,y]=point(i),[u,v]=point(i+1)
        F.beam(x,y,.303,u,v,.303,.049,.044,oak)
        if(i%3===0)leaf(x,y,.311,Math.atan2(v-y,u-x)+s*top*.82,.127,.043)
      }
      rose(s*.78,y0+top*.904,.327,.108)
    }
  }
  for(const [z,r,c] of [[.31,1.044,oak],[.335,1.013,dark],[.358,.824,oak],[.365,.79,cherry]])
    F.rod(0,y0,z-.079,0,y0,z,r,c,'wood',r,56)
  for(let i=0;i<18;i++){
    const a=i*tau/18,x=.919*Math.cos(a),y=y0+.919*Math.sin(a)
    rose(x,y,.345,.088)
    for(const s of [-1,1])leaf(x,y,.349,a+pi/2+s*.236,.237,.048)
  }
  for(const s of [-1,1]){
    F.beam(-.168*s,y0-1.254,.352,.101*s,y0-.831,.397,.106,.063,oak)
    F.beam(-.168*s,y0-1.254,.391,.101*s,y0-.831,.433,.021,.017,0x94593a)
  }
  // A curved shield face and three projecting, open volumes. The
  // binding clasps are visible in Harvard's seal film at 00:33.
  for(const s of [-1,1]){
    const edge=[[0,.49],[.183,.431],[.347,.425],[.468,.449],[.455,.03],[.417,-.157],
      [.338,-.312],[.214,-.456],[0,-.592]]
    for(let i=1;i<edge.length;i++){
      const [x,y]=edge[i-1],[u,v]=edge[i]
      const a=p(s*x,y+y0,.438),b=p(s*u,v+y0,.438)
      B.tri(a,b,p(0,y0,.438),0x754028,'wood')
      B.quad(a,b,p(s*u,v+y0,.36),p(s*x,y+y0,.36),dark,'wood')
      F.beam(s*x,y+y0,.439,s*u,v+y0,.439,.018,.018,0x985b38)
    }
    for(let j=0;j<12;j++){
      const a=(j-5.5)*.23,x=s*.559*Math.cos(a),y=y0+.635*Math.sin(a)
      leaf(x,y,.372,a*s+pi/2+s*.42,.175,.051)
      if(j%3===0)rose(x,y,.388,.067)
    }
  }
  for(const [u,y,word] of [[-.207,3.291,'VE'],[.207,3.291,'RI'],[0,2.931,'TAS']]){
    F.box(u,y,.453,.355,.258,.028,dark)
    for(const s of [-1,1]){
      const page=(t,side)=>p(u+s*t*.166,y+side*.118+(t===.5?.015:0),t===.5?.498:.481)
      for(const k of [0,.5])B.quad(page(k,-1),page(k,1),page(k+.5,1),page(k+.5,-1),oak,'wood')
      for(const k of [-1,1]){
        F.box(u+s*.179,y+k*.078,.467,.031,.033,.036,bronze)
        F.beam(u+s*.082,y+k*.118+.012,.496,u+s*.166,y+k*.118,.481,.007,.01,lightOak)
      }
    }
    F.B.text(...p(u,y,.502),.304,.185,pi,word,0xe9b566)
  }
}
function fire(F){
  panel(F,0,3,.215,2.807,2.91)
  F.box(0,.767,.236,2.633,1.534,.465,cherry,'wood',true)
  F.box(0,.666,.493,2.213,1.299,.089,stone,'stone')
  F.box(0,.579,.549,1.844,1.138,.052,ink)
  rectangle(F,0,.678,.595,2.082,1.237,.119,cream,'stone')
  F.box(0,.039,.77,2.656,.072,.824,0x83705d,'stone')
  for(const [y,w,h,c] of [[1.353,2.709,.17,dark],[1.465,2.877,.065,lightOak],[1.547,3.026,.101,oak],[1.642,3.157,.091,cherry]])
    F.box(0,y,.337,w,h,.701,c)
  for(const s of [-1,1]){
    F.rod(s*.59,.135,.716,-s*.49,.312,.661,.107,cherry,'wood')
    F.box(s*.742,.207,.739,.04,.389,.052,iron)
    F.ball(s*.742,.415,.739,.063,.061,.058,gold)
  }
  F.box(0,.091,.834,1.595,.071,.031,iron)
  for(let j=-7;j<=7;j++)F.box(j*.104,.217,.84,.012,.226,.014,iron)
  for(const s of [-1,1])for(const x of [1.672,1.973]){
    const u=s*x
    F.box(u,2.189,.195,.263,4.339,.198,cherry)
    for(const y of [.225,4.281])F.box(u,y,.234,.311,.369,.262,oak)
    for(let i=-2;i<=2;i++)F.box(u+i*.049,2.297,.299,.022,3.531,.026,lightOak)
    for(const v of [-.069,.069])F.ball(u+v,4.271,.397,.068,.094,.065,bronze,'wood')
  }
  medal(F)
}
function trophies(F,x){
  F.box(x,2.342,.145,2.292,2.384,.194,dark)
  arch(F,x,3.43,.289,1.075,.094,oak)
  arch(F,x,3.43,.298,1.03,.038,lightOak)
  for(const v of [-1.134,0,1.134])F.box(x+v,2.325,.312,.061,2.303,.079,oak)
  for(const h of [1.232,2.181,3.343])F.box(x,h,.376,2.308,.095,.386,oak)
  // Two salvers on the high shelf and the cups clear of the divider,
  // as in The Crimson's 2025 Kirkland housing guide.
  F.box(x,3.902,.311,.067,1.042,.094,oak)
  for(const s of [-1,1]){
    const u=x+s*.562,tint=s<0?brass:steelCup
    for(const [z,r,c] of [[.353,.414,0x85776a],[.383,.404,tint],[.397,.373,0xb7aca2],
      [.419,.344,tint],[.432,.316,s<0?0xb48952:0xaba9a5],[.447,.073,tint]]){
      F.rod(u,2.711,z-.041,u,2.711,z,r,c,'metal',r,32)
    }
    for(const side of [-1,1])F.beam(u+side*.196,2.228,.49,u+side*.14,2.425,.426,.037,.048,dark)
  }
  for(const [dx,h,t,col] of [[-.752,1.282,.527,brass],[-.324,1.282,.795,steelCup],[.347,1.282,.713,gold],[.819,1.282,.468,steelCup]]){
    const x0=x+dx
    F.box(x0,h+.063,.411,.239,.126,.179,dark)
    F.box(x0,h+.063,.504,.138,.051,.007,brass,'metal')
    const level=v=>h+.127+v*(t-.127),r=.05+t*.126
    for(const [a,b,r0,r1] of [[0,.1,.103,.029],[.1,.427,.029,.021],[.427,.51,.021,.062],
      [.51,.614,.062,.055],[.614,.72,.055,r*.78],[.72,.974,r*.78,r],[.974,1,r*1.076,r*1.076]])
      F.rod(x0,level(a),.401,x0,level(b),.401,r0,col,'metal',r1,12)
    for(const s of [-1,1]){
      const at=a=>F.p(x0+s*r*(.87+.54*Math.sin(a)),level(.811+.141*Math.cos(a)),.405)
      for(let i=0;i<6;i++)F.B.rod(at(i*pi/6),at((i+1)*pi/6),.011,col,'metal',.011,5)
    }
  }
}
const steelCup=0xcececd

function grand(B,x,z,yaw,open){
  const F=frame(B,x,z,yaw)
  const ebony=0x21191a
  F.solid(0,.518,-.019,1.519,1.029,2.224)
  // Grand case in plan. The bass rim runs straight, with the treble rim
  // sweeping in towards the sounding board and the curved tail.
  const edge=[[-.762,.829],[.761,.829],[.761,.253],[.748,.052],[.698,-.131],
    [.58,-.283],[.328,-.477],[.201,-.614],[.126,-.811],[.086,-1.017],
    [.026,-1.132],[-.106,-1.224],[-.267,-1.257],[-.497,-1.227],
    [-.655,-1.14],[-.736,-1.033],[-.762,-.853]]
  const hinge=(u,v)=>F.p(-.765+(u+.765)*(open?.871:1),1.013+(open?(u+.765)*.491:0),v)
  for(let j=0;j<edge.length;j++){
    const [u,v]=edge[j],[a,b]=edge[(j+1)%edge.length]
    const pt=h=>F.p(u,h,v),to=h=>F.p(a,h,b),lid=hinge(u,v),end=hinge(a,b)
    B.quad(pt(.628),to(.628),to(.962),pt(.962),ebony,'wood')
    B.tri(pt(.712),to(.712),F.p(-.269,.712,.177),0xb88140,'metal')
    B.beam(pt(.979),to(.979),.057,.041,ink,'wood')
    B.beam(lid,end,.038,.036,ebony,'wood')
    B.tri(lid,end,hinge(-.269,.177),ebony,'wood')
  }
  if(open){
    F.rod(.552,.738,.362,.485,1.717,.336,.017,oak,'wood')
    for(let i=0;i<29;i++){
      const u=-.672+.043*i
      F.beam(u,.754,.467,-.546+.018*i,.787,-1.072+.018*i,.004,.005,gold,'metal')
    }
    for(const u of [-.623,-.164,.37])F.beam(u,.811,.407,-.451+.183*u,.816,-1.08,.054,.052,gold,'metal')
  }
  for(const [u,v] of [[-.629,.681],[.629,.681],[-.39,-.946]]){
    F.box(u,.377,v,.087,.596,.102,ebony)
    F.box(u,.605,v,.135,.192,.139,ebony)
    F.box(u,.086,v,.084,.062,.093,gold,'metal')
    F.ball(u,.049,v,.043,.051,.046,ink)
  }
  F.box(0,.674,.968,1.52,.104,.285,ebony)
  F.box(0,.832,.846,1.494,.222,.051,ebony)
  for(const u of [-.698,.698]){
    F.box(u,.742,.96,.102,.148,.308,ebony)
    F.box(u*.16,.396,.64,.038,.51,.044,ebony)
  }
  F.box(0,.176,.648,.374,.067,.135,ink)
  for(const u of [-.063,0,.063])F.box(u,.157,.785,.039,.033,.17,brass,'metal')
  for(let i=0;i<52;i++){
    const u=.622-i*.02442
    F.box(u,.744,.971,.0227,.041,.224,cream,'plain')
    if(i<51&&![1,4].includes(i%7))F.box(u-.012,.778,.941,.011,.036,.133,ink)
  }
  F.box(0,.864,.879,.226,.021,.009,brass,'metal')
  if(open){
    F.box(0,1.113,.713,.717,.29,.041,ebony)
    for(const s of [-1,1]){
      F.box(s*.117,1.126,.741,.221,.302,.009,cream,'plain')
      for(let i=0;i<19;i++)F.box(s*.117,.999+i*.014,.748,.177,.002,.003,iron)
    }
  }
  F.box(0,.495,1.579,.838,.095,.382,ink,'rug',true)
  for(const s of [-1,1])for(const d of [-1,1])F.box(s*.357,.237,1.579+d*.146,.053,.464,.059,ebony)
}
function study(B,x,z,s){
  const F=frame(B,x,z,s*pi/2)
  F.box(0,.782,0,2.362,.067,.802,lightOak,'wood')
  F.box(0,.698,0,2.225,.124,.712,oak)
  F.solid(0,.409,0,2.29,.818,.809)
  for(const u of [-.981,.981]){
    for(const v of [-.28,.28])F.rod(u,.01,v,u,.667,v,.036,oak,'wood',.063)
    F.box(u,.183,0,.059,.055,.624,oak)
  }
  F.box(0,.185,0,1.991,.059,.049,oak)
  for(const u of [-.589,.589]){
    F.rod(u,.423,.713,u,.472,.713,.224,cherry,'wood',.234,12)
    for(const v of [-.155,.155])for(const k of [-.159,.159])
      F.rod(u+v*1.18,.017,.713+k,u+v,.429,.709+k*.827,.016,dark,'wood',.024,6)
    for(let j=-2;j<=2;j++)F.beam(u+j*.072,.457,.889,u+j*.096,.905,.995,.012,.018,oak)
    F.beam(u-.23,.916,.996,u+.23,.916,.996,.051,.034,oak)
  }
  lamp(B,x,z,.818)
}
function jcrShell(B){
  floor(B,-W,W,0,J,H)
  for(const s of [-1,1]){
    const F=frame(B,s*W,J/2,-s*pi/2)
    F.box(0,H/2,-.067,J,H,.134,cherry,'wood',true)
    crown(F,J,H)
    const pitch=J/6
    for(let j=0;j<6;j++){
      const u=(j-2.5)*pitch
      bay(F,u)
      if(j<5){
        panel(F,u+pitch/2,2.737,.025,1.316,3.011)
        portrait(F,u+pitch/2,2.614)
      }
      if(j%2===0)B.light(...F.p(u+.684,2.396,.71),8.026,1.242,0xbad8ff)
    }
    for(let j=0;j<19;j++)panel(F,(j-9)*.976,.532,.01,.923,.666)
    for(let k=-3;k<=3;k++)F.box(k*pitch,2.73,.065,.088,3.431,.093,dark)
  }
  for(let i=0;i<7;i++){
    const z=Math.min(J-.161,Math.max(.161,i*J/6))
    B.box(0,4.927,z,2*W,.418,.433,cherry,'wood')
    B.box(0,4.738,z,2*W,.128,.516,oak,'wood')
    for(const side of [-1,1]){
      B.box(0,4.879,z+side*.237,2*W,.048,.075,lightOak,'wood')
      for(let k=0;k<31;k++){
        const x=-4.92+k*.328
        B.box(x,4.82,z+side*.224,.084,.085,.072,oak,'wood')
      }
    }
  }
  // Clear passage along the mantel's left side through to A entry.
  for(const rear of [true,false]){
    const F=frame(B,0,rear?J:0,rear?pi:0),u=rear?-3.57:0,w=rear?1.38:1.65
    for(const [a,b] of [[-W,u-w/2],[u+w/2,W]]){
      F.box((a+b)/2,H/2,rear?.024:-.028,b-a,H,.082,cherry,'wood',true)
      F.box((a+b)/2,.111,.087,b-a,.222,.112,dark)
    }
    F.box(u,(H+2.426)/2,0,w,H-2.426,.124,cherry,'wood',true)
    entry(F,u,w,2.426)
    F.box(u,2.637,.217,.359,.147,.034,0x94121b,'glass')
    B.text(...F.p(u,2.637,.239),.306,.132,rear?pi:0,'EXIT',whiteSign)
    for(const k of [-3.535,3.535]){
      arch(F,k,3.418,.254,1.153,.139,oak)
      arch(F,k,3.418,.259,1.104,.023,lightOak)
      for(const s of [-1,1])F.box(k+s*1.211,1.728,.181,.153,3.455,.173,oak)
      if(!rear)panel(F,k,1.355,.082,2.168,2.23)
    }
    if(rear){
      fire(F)
      trophies(F,3.519)
    }else{
      for(const s of [-1,1]){
        panel(F,s*1.719,2.86,.083,.892,3.242)
        F.box(s*2.208,2.195,.104,.215,4.39,.196,oak)
      }
      panel(F,0,3.657,.054,2.81,1.357)
      F.rod(0,3.608,.146,0,3.608,.316,.477,bronze)
      F.rod(0,3.608,.306,0,3.608,.347,.411,cream,'plain',.412,28)
      for(let i=0;i<12;i++){
        const a=i*pi/6
        F.beam(.32*Math.cos(a),3.608+.32*Math.sin(a),.361,.384*Math.cos(a),3.608+.384*Math.sin(a),.361,.016,.02,iron)
      }
      F.beam(0,3.608,.366,-.189,3.696,.366,.036,.016,ink)
      F.beam(0,3.608,.372,.277,3.754,.372,.028,.016,ink)
    }
  }
}
const whiteSign=0xffedca

function connector(B){
  floor(B,-.727,5.24,J,24.27,3.1)
  // Two joined short passages between the public suites.
  for(const [x,z,w,d] of [[5.238,21.59,.129,5.353],[-.708,21.59,.116,5.353],
    [3.68,22.85,.155,2.793]]){
    B.box(x,1.552,z,w,3.1,d,cream,'plaster')
    B.solid(x,1.552,z,w,3.1,d)
    B.box(x,.084,z,w+.037,.168,d+.041,cherry,'wood')
  }
  B.box(3.867,1.541,21.418,2.703,3.1,.18,cream,'plaster')
  B.solid(3.867,1.541,21.418,2.703,3.1,.18)
  for(const x of [3.236,3.916])for(const y of [1.403,2.085]){
    B.box(x,y,21.292,.547,.584,.062,dark,'wood')
    B.box(x,y,21.252,.454,.483,.028,chalk)
    B.box(x,y,21.233,.294,.259,.016,0x81705a,'rug')
  }
  for(const [x,z] of [[3.109,19.985],[1.315,22.98]]){
    B.rod([x,3.032,z],[x,3.094,z],.261,0xffedc5,'emit',.268,12)
    B.light(x,2.975,z,4.82,1.632,0xffe1ac)
  }
  B.box(-.616,1.667,21.69,.103,1.426,2.015,oak,'wood')
  B.box(-.559,1.667,21.69,.022,1.273,1.886,0x4d423a,'rug')
  for(let i=0;i<4;i++)B.box(-.544,1.678,21.038+i*.426,.009,.555,.345,i%2?0xfadca5:cream)
  B.text(-.522,2.131,21.687,1.676,.148,pi/2,'KIRKLAND  HOUSE',cream)
}

export function addKirklandJunior(B){
  jcrShell(B)
  connector(B)
  for(const z of [4.737,9.46,14.18])chandelier(B,z)
  for(const z of [3.811,9.365,14.913]){
    carpet(B,0,z,4.855,5.106,z===9.365)
    coffee(B,0,z)
  }
  for(const [x,z,a] of [[-3.519,2.118,0],[-3.541,16.791,pi]])grand(B,x,z,a,z<5)
  lounge(B,0,2.524,0,0xa52529,true)
  lounge(B,0,5.38,pi,0x8b2925,true)
  lounge(B,0,13.353,0,0xac3032,true)
  lounge(B,0,16.379,pi,0x982626,true)
  for(const s of [-1,1]){
    lounge(B,s*1.599,3.911,-s*pi/2,0x77412c,false,true)
    lounge(B,s*1.388,9.336,-s*pi/2,0x374365)
    lounge(B,s*1.625,14.978,-s*pi/2,0xba8745)
    lounge(B,0,9.268+s*1.33,s>0?pi:0,0x84553b,false,true)
    study(B,s*4.238,7.63,-s)
    study(B,s*4.259,11.37,-s)
    lamp(B,s*2.477,17.661)
    B.light(s*2.441,1.819,17.513,5.128,1.081,0xffd292)
  }
  B.light(0,3.807,16.987,4.081,.957,0xffd689)
  B.light(0,3.12,1.481,4.75,.826,0xffe3ba)
}

// The 2011 House photograph shows a free-standing invitation on red
// construction paper in front of the bright Senior Common Room windows.
function reception(B){
  const F=frame(B,2.03,2.891,pi)
  for(const s of [-1,1])F.beam(s*.374,.024,.067,s*.18,1.853,-.055,.047,.04,dark)
  F.beam(0,.016,-.452,0,1.752,-.044,.048,.049,dark)
  F.box(0,1.513,.051,1.071,.835,.069,0xe5deca)
  F.box(0,1.962,.035,1.001,.055,.052,iron)
  F.box(0,1.641,.091,.977,.347,.023,0xc23643,'plain')
  F.box(0,1.282,.092,.78,.311,.02,0xeb6955,'plain')
  B.text(...F.p(0,1.684,.11),.913,.224,pi,'Senior Common Room',ink)
  B.text(...F.p(0,1.291,.11),.695,.221,pi,'Students\nJoin us for lunch!',ink)
  F.solid(0,.855,0,.914,1.801,.368)
}
function kitchenette(B){
  const F=frame(B,-9.41,2.45,pi/2)
  for(const [a,b] of [[0,.318],[1.841,4.9]]){
    const q=[-7.72,1.846,(a+b)/2,.121,3.692,b-a]
    B.box(...q,cream,'plaster')
    B.solid(...q)
  }
  B.box(-7.72,3.087,1.079,.124,1.222,1.524,cream,'plaster')
  B.solid(-7.72,3.087,1.079,.124,1.222,1.524)
  F.box(0,.459,.314,4.726,.918,.602,oak,'wood',true)
  F.box(0,.945,.33,4.81,.069,.673,0xe6dfce,'stone')
  F.box(0,1.337,.022,4.793,.73,.021,0xe3dbc9,'tile')
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.581
    F.box(x,.502,.623,.566,.758,.033,0xb97d46)
    rectangle(F,x,.502,.645,.475,.644,.032,oak)
    F.ball(x+.166,.744,.678,.024,.024,.024,brass)
    F.box(x,2.126,.196,.57,.802,.392,lightOak)
    rectangle(F,x,2.126,.413,.5,.716,.032,oak)
    F.ball(x+.158,1.892,.451,.022,.022,.022,brass)
  }
  F.box(0,1.692,.287,4.488,.032,.156,0xffedbf,'emit')
  F.box(-.197,.982,.382,.81,.022,.475,iron,'metal')
  F.box(-.197,.996,.382,.741,.009,.407,0x999da0,'metal')
  F.rod(-.203,.964,.126,-.203,1.25,.126,.021,stone)
  F.rod(-.203,1.25,.126,-.203,1.25,.352,.021,stone)
  F.rod(-.203,1.25,.352,-.203,1.207,.352,.022,stone)
  F.box(1.599,1.242,.32,.566,.534,.419,iron,'metal')
  F.box(1.596,1.237,.53,.435,.417,.031,ink)
  F.box(1.59,1.371,.551,.301,.084,.026,0x73a4be,'glass')
  for(let j=0;j<3;j++){
    const u=.529+j*.19
    F.rod(u,.981,.452,u,1.122,.452,.055,chalk,'plain',.061,12)
    F.rod(u,1.122,.452,u,1.124,.452,.051,dark,'plain',.051,12)
    F.rod(u+.051,1.02,.442,u+.085,1.097,.442,.019,chalk,'plain')
  }
  B.light(-8.51,2.496,2.068,3.928,2.174,0xffecc6)
}
function seniorWindows(B,x){
  const F=frame(B,x,4.9,pi)
  F.box(0,1.861,.079,1.503,2.438,.095,0xd9eefb,'glass')
  rectangle(F,0,1.861,.137,1.569,2.506,.094,cream)
  for(let i=-1;i<=1;i++)F.box(i*.37,1.861,.142,.025,2.414,.035,cream)
  for(let i=-2;i<=2;i++)F.box(0,1.861+i*.406,.143,1.483,i===0?.074:.031,.039,cream)
  F.box(0,.616,.147,1.771,.078,.288,cream)
  F.rod(-1.118,3.233,.223,1.118,3.233,.223,.022,bronze)
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const u=s*(.709+j*.061),t=.17+j%2*.065
    F.B.quad(F.p(u,.672,t),F.p(u+s*.061,.672,.405-t),
      F.p(u+s*.061,3.217,.405-t),F.p(u,3.217,t),j%2?0xc3ac85:0xe5d0ac,'rug')
  }
  B.light(x,2.042,4.126,5.102,1.079,0xd6edff)
}
function seniorHearth(B){
  const F=frame(B,4.16,2.464,-pi/2)
  F.box(0,.594,.184,1.944,1.188,.367,chalk,'wood',true)
  F.box(0,.51,.382,1.273,1.023,.037,0x483834,'brick')
  rectangle(F,0,.556,.435,1.467,1.055,.108,0x978d7f,'stone')
  F.box(0,1.194,.236,2.139,.084,.469,chalk)
  F.box(0,.058,.576,1.878,.101,.68,stone,'stone')
  for(const s of [-1,1]){
    F.box(s*.823,.561,.428,.127,1.101,.111,cream)
    F.rod(s*.437,.127,.587,-s*.45,.257,.499,.093,dark,'wood')
    F.rod(s*.716,1.234,.267,s*.716,1.337,.267,.068,gold)
    F.rod(s*.716,1.337,.267,s*.716,1.552,.267,.026,cream,'plain')
    F.ball(s*.716,1.573,.267,.018,.041,.019,cream,'emit')
  }
  portrait(F,0,2.282)
  B.light(3.09,2.165,2.082,3.841,.859,0xffda98)
}
export function addKirklandSenior(B){
  const h=3.698,l=-9.41,r=4.16,d=4.90
  floor(B,l,r,0,d,h)
  for(const [x,z,w,a] of [[r,d/2,d,-pi/2],[l,d/2,d,pi/2],[(l+r)/2,d,r-l,pi],[(l-.825)/2,0,-.825-l,0],[(r+.825)/2,0,r-.825,0]]){
    const F=frame(B,x,z,a)
    F.box(0,h/2,-.063,w,h,.126,0xe6d6b3,'plaster',true)
    for(const [y,v,t,b,c] of [[.493,.019,.053,.986,cream],[.096,.082,.095,.192,0xc9b698],
      [.999,.083,.116,.083,chalk],[h-.116,.072,.148,.207,chalk],[h-.251,.024,.09,.05,stone]])
      F.box(0,y,v,w,b,t,c)
    const count=Math.round(w/.98)
    for(let i=0;i<count;i++)rectangle(F,(i-.5*(count-1))*w/count,.548,.071,w/count-.098,.627,.033,chalk)
  }
  const door=frame(B,0,0)
  door.box(0,3.06,-.053,1.65,1.286,.138,0xe6d6b3,'plaster',true)
  entry(door,0,1.65,2.425,cream)
  for(const x of [-6.209,-3.29,-.412,2.555])seniorWindows(B,x)
  kitchenette(B)
  seniorHearth(B)
  reception(B)
  carpet(B,-3.642,2.341,5.122,4.391,false)
  lounge(B,-3.611,3.718,pi,0x3f6056,true)
  lounge(B,-5.236,2.345,pi/2,0x8f3940,false,true)
  lounge(B,-2.077,2.354,-pi/2,0x8f3940,false,true)
  coffee(B,-3.664,2.334)
  lamp(B,-5.394,3.956)
  lamp(B,-1.792,3.943)
  casework(frame(B,-3.593,0),0,.331,1.718,3.278)
  portrait(frame(B,-6.115,0),0,2.097)
  carpet(B,2.215,2.395,2.619,3.628,true)
  lounge(B,1.987,.956,0,0x354465)
  lounge(B,2.794,3.978,pi,0x354465)
  for(const x of [-5.662,-1.311,2.125]){
    B.rod([x,2.988,2.51],[x,h,2.51],.017,bronze,'metal')
    B.rod([x,2.865,2.51],[x,3.121,2.51],.293,cream,'glass',.414,16)
    B.rod([x,3.122,2.51],[x,3.167,2.51],.421,brass,'metal',.414,16)
    B.light(x,2.921,2.51,5.297,1.441,0xffdcaa)
    B.glow(x,2.846,2.51,.438)
  }
}
