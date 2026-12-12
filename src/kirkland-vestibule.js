// Smith Halls. Between the two public double doors the cross hall wraps
// around a stair enclosure. The PDR opens to the dining hall, not the foyer.
// Kirkland lists ten seats. The finishes and table setting are a study
// based on the adjoining photographed rooms, not a surveyed restoration.
const wood=0x824726,oak=0xb27742,dark=0x51291c,trim=0xfff0d8,cream=0xdfceb0
const gold=0xbc8945,bronze=0x73421d,maroon=0x762037,blue=0x26485b,pi=Math.PI
function wall(B,x,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  const p=(u,y,d)=>[x+u*c+d*s,y,z-u*s+d*c]
  const box=(u,y,d,w,h,l,color,style)=>B.box(...p(u,y,d),w,h,l,color,style,angle)
  const text=(u,y,d,w,h,label)=>B.text(...p(u,y,d),w,h,angle,label,0xffe6a6)
  function panel(a,b,solid=true){
    const m=(a+b)/2,w=b-a,n=Math.round(w/.76)
    if(solid)B.solid(...p(m,1.7,-.048),w,3.4,.096,angle)
    box(m,1.7,-.048,w,3.4,.096,0xece0c5,'plaster')
    box(m,.56,.016,w,1.12,.04,cream,'wood')
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*w/n
      box(u,.609,.044,w/n-.092,.77,.025,trim)
      box(u,.609,.06,w/n-.134,.724,.025,0xe9dbbd)
      box(u,.609,.073,w/n-.223,.641,.022,trim)
    }
    for(const [y,h,d,col] of [[.074,.148,.096,cream],[.168,.044,.084,trim],[1.06,.1,.105,trim],[1.136,.052,.134,cream],[3.15,.035,.094,trim],[3.22,.1,.118,cream],[3.31,.089,.17,trim],[3.38,.061,.215,cream]])box(m,y,d/2,w,h,d,col)
  }
  function doorway(u,w,name,top=2.42){
    box(u,(3.4+top)/2,-.035,w,3.4-top,.09,cream)
    for(const side of [-1,1]){
      box(u+side*(w/2+.084),top/2,.055,.168,top,.106,trim)
      box(u+side*(w/2+.128),top/2,.122,.022,top,.034,cream)
    }
    box(u,top+.078,.086,w+.38,.156,.172,trim)
    box(u,top+.189,.096,w+.51,.072,.203,cream)
    box(u,top+.384,.05,1.42,.216,.076,gold,'metal')
    box(u,top+.384,.098,1.385,.18,.03,0x34271f)
    text(u,top+.384,.116,1.26,.112,name)
  }
  function frame(u,y,w,h,print){
    for(const [i,col] of [dark,gold,bronze,0xf8ebcd].entries())box(u,y,.06+i*.016,w-i*.045,h-i*.045,.032,col,'wood')
    box(u,y,.13,w-.27,h-.27,.024,blue)
    const f=w-.27
    if(print==='shield'){
      // Three stars on the dark band of the House arms.
      box(u,y,.146,f,h-.27,.013,0xe9ddc2)
      box(u,y+.092,.161,.61,.486,.019,0xb62737)
      const cap=(a,b)=>p(u+a,y+b,.171)
      for(const k of [-1,1]){
        B.tri(cap(0,-.15),cap(k*.305,-.15),cap(k*.20,-.311),0xb62737)
        B.tri(cap(0,-.15),cap(0,-.466),cap(k*.20,-.311),0xb62737)
      }
      box(u,y+.032,.18,.607,.186,.014,trim)
      box(u,y+.032,.193,.61,.168,.014,0x241f20)
      for(let i=-1;i<=1;i++){
        const star=j=>p(u+i*.177+.065*Math.sin(j*2*pi/5),y+.03+.065*Math.cos(j*2*pi/5),.203)
        for(let j=0;j<5;j++)B.tri(star(j),star(j+2),p(u+i*.177,y+.03,.203),trim)
      }
      return
    }
    // Small framed prints, with a common silhouette and individual skies.
    const [sky,bank,roof,river,sun]=print==='sunset'?[0xedb37c,0x6e4543,0x3a3640,0x9a6763,.28]:
      print==='winter'?[0xc5d2d3,0x955745,0xf4f2db,0x74818a,-.25]:
      print==='dawn'?[0xb5c4c7,0x9a5d46,0x573b35,0x446077,-.34]:[0x96aab7,0x754139,0x402b27,blue,.22]
    box(u,y,.145,f,h-.27,.012,river)
    box(u,y+(h-.27)*.25,.153,f,(h-.27)*.5,.012,sky)
    B.ball(...p(u+sun*f,y+h*.21,.165),.068,.068,.007,0xfde1a4)
    const ax=u-sun*f*.46
    box(u,y-.023,.176,f,.143,.017,bank)
    box(u,y+.059,.188,f,.031,.016,roof)
    for(let i=-5;i<=5;i++)box(u+f*i*.087,y-.026,.19,.029,.049,.016,cream)
    box(ax,y+.129,.199,.092,.226,.019,trim)
    B.tri(p(ax-.067,y+.239,.211),p(ax+.067,y+.239,.211),p(ax,y+.342,.211),roof)
    for(let i=0;i<7;i++)box(u+Math.sin(i*2.6+sun)*f*.29,y-.148-i*.034,.16,f*(.13+.22*(i%2)),.009,.014,sky)
    if(print==='winter'||print==='dawn'){
      const pine=print==='winter'?0x31463b:0x454738
      for(let i=0;i<3;i++){
        const a=u+f*(.407-.084*i)
        B.tri(p(a-.09,y-.107,.221),p(a+.09,y-.107,.221),p(a,y+.23-.064*i,.221),pine)
      }
    }else{
      const a=u+sun*f
      B.tri(p(a-.12,y-.206,.195),p(a+.014,y-.205,.195),p(a+.014,y+.016,.195),trim)
      box(a,y-.226,.189,.257,.016,.018,dark)
    }
  }
  return {box,panel,doorway,text,frame}
}
function pendant(B,x,z,y){
  const stem=(a,b,r,c=bronze,e=r)=>B.rod([x,a,z],[x,b,z],r,c,'metal',e,16)
  stem(3.35,3.405,.065,gold,.166);stem(y,3.35,.016)
  stem(y-.05,y+.24,.054,gold,.108);stem(y+.24,y+.39,.108,bronze,.021)
  for(let i=0;i<6;i++){
    const a=pi*i/3,p=(d,h)=>[x+Math.cos(a)*d,y+h,z+Math.sin(a)*d]
    B.rod(p(.034,.12),p(.25,-.034),.014,gold,'metal')
    B.rod(p(.25,-.034),p(.373,.064),.018,gold,'metal')
    B.rod(p(.373,.064),p(.373,.094),.03,bronze,'metal',.066)
    B.rod(p(.373,.094),p(.373,.216),.026,trim)
    B.ball(...p(.373,.244),.035,.067,.035,0xfff7c0,'emit')
    B.glow(...p(.373,.26),.25,0xffda99)
  }
  B.ball(x,y-.065,z,.073,.083,.073,gold,'metal')
  B.light(x,y-.1,z,5.76,1.89,0xffe2b6)
}
function dining(B){
  const x=-3.035,z=-3.49
  for(let k=0;k<25;k++)B.box(-5+.164*k,.001,z,.161,.01,6.896,[0xaa693d,0x935635,0x9f6239,0xa2643b][k%4],'wood')
  const wallLeft=wall(B,-4.99,z,pi/2)
  wallLeft.panel(-3.41,3.36)
  for(const u of [-1.69,1.69]){
    const {box}=wallLeft
    box(u,1.845,.082,1.21,2.28,.127,cream)
    box(u,1.893,.148,1.063,1.959,.027,0xcbe1ef,'glass')
    for(let i=0;i<6;i++)box(u,1.14+i*.309,.174,1.1,.029,.033,trim)
    for(let i=-1;i<=1;i++)box(u+.262*i,1.886,.184,.028,1.958,.036,trim)
    box(u,.93,.15,1.31,.061,.28,trim)
    box(u,2.96,.171,1.45,.09,.298,oak)
    for(const k of [-1,1])for(let j=0;j<6;j++)box(u+k*(.478+j*.04),1.841,.21+(j%2)*.036,.061,2.105,.062,j%2?maroon:0xa53839,'rug')
    B.light(-4.4,2.1,z-u,4,1.24,0xcbe4ff)
  }
  const inner=wall(B,-1.057,z,-pi/2)
  inner.panel(-3.35,3.372)
  inner.frame(0,2.133,1.84,1.28,'sunset')
  const end=wall(B,x,-6.798,0)
  end.panel(-1.955,1.985,false);end.frame(0,1.99,1.284,1.336,'shield')
  const east=wall(B,0,-.136,pi)
  east.panel(1.06,2.88,false);east.panel(4.04,4.99,false)
  east.doorway(3.46,1.16,'DINING HALL',2.32)
  for(const [i,color] of [dark,cream,maroon,blue,maroon].entries())B.box(x,.013+.003*i,z,2.72-.153*i,.005,4.524-.153*i,color,'rug')
  for(const k of [-1,1])for(let j=-7;j<=7;j++)B.box(x+k*1.147,.032,z+j*.251,.1,.006,.1,gold,'rug',pi/4)
  for(const k of [-1,1]){
    B.box(x,.174,z+.926*k,.918,.122,.167,dark,'wood')
    B.rod([x,.163,z+.926*k],[x,.71,z+.926*k],.105,wood,'wood',.081,12)
  }
  B.box(x,.705,z,1.112,.096,3.126,dark,'wood')
  B.box(x,.771,z,1.17,.06,3.186,oak,'wood')
  B.solid(x,.397,z,1.18,.795,3.2)
  B.box(x,.806,z,.23,.009,3.15,maroon,'rug')
  const seat=(a,b,angle)=>{
    const p=(u,y,d)=>[a+u*Math.cos(angle)+d*Math.sin(angle),y,b-u*Math.sin(angle)+d*Math.cos(angle)]
    B.box(a,.455,b,.472,.066,.46,wood,'wood',angle)
    B.solid(a,.51,b,.451,1.02,.466,angle)
    for(const k of [-1,1])for(const l of [-1,1])B.rod(p(k*.201,0,l*.204),p(k*.172,.463,l*.171),.017,dark,'wood',.028)
    for(let i=-3;i<=3;i++)B.rod(p(i*.061,.48,.18),p(i*.07,1.023,.254),.012,wood,'wood')
    B.box(...p(0,1.005,.257),.481,.092,.04,wood,'wood',angle)
    const dish=p(0,.805,-.545)
    B.rod(dish,p(0,.823,-.545),.102,trim,'plain',.124,20)
    B.rod(p(.186,.803,-.674),p(.186,.932,-.674),.036,0xc1b295,'glass',.04)
    B.box(...p(0,.829,-.544),.129,.01,.065,cream,'rug',angle)
  }
  for(const k of [-1,1]){
    seat(x,z+k*1.84,k===1?0:pi)
    for(const d of [-1.116,-.372,.372,1.116])seat(x+k*.865,z+d,k*pi/2)
    B.ball(x,.951,z+k*.37,.111,.157,.111,blue,'glass')
    for(let i=0;i<9;i++){
      const v=[x+.13*Math.cos(i*2.4),1.24+.069*Math.sin(i),z+k*.37+.13*Math.sin(i*2.4)]
      B.rod([x,1,z+k*.37],v,.005,0x537039)
      B.ball(...v,.049,.044,.05,i%2?maroon:trim,'rug')
    }
  }
  pendant(B,x,z,2.341)
}
export function addKirklandEntryHall(B){
  B.box(0,-.048,-3.475,10.17,.092,6.956,0xa05e42,'tile')
  B.box(0,3.49,-3.475,10.18,.18,6.96,0xfff3d5,'plaster')
  // Two short galleries around the back of the office wall.
  const east=wall(B,0,-.156,pi),west=wall(B,0,-6.806,0)
  east.panel(-5.06,-.8,false);east.panel(.8,.985,false);east.doorway(0,1.6,'D I N I N G   H A L L')
  east.frame(-2.75,2.139,1.53,1.259,'dawn')
  west.panel(-.98,-.825,false);west.panel(.825,1.19,false);west.doorway(0,1.65,'J U N I O R   C O M M O N   R O O M')
  const south=wall(B,-.96,-3.48,pi/2)
  south.panel(-3.36,3.36);south.frame(-1.37,2.061,1.35,1.205);south.frame(1.4,2.061,1.35,1.205,'winter')
  B.solid(3.098,1.7,-4.992,3.98,3.4,3.926)
  const office=wall(B,1.108,-4.931,-pi/2)
  office.panel(-1.943,1.91,false)
  for(let i=0;i<8;i++)office.box((i-3.5)*.33,.958,.138,.247,1.788,.128,wood,'wood')
  for(let i=0;i<8;i++)office.box((i-3.5)*.33,1.69,.21,.075,.047,.031,gold,'metal')
  const notice=wall(B,3.06,-3.029,0)
  notice.panel(-1.963,2.02,false)
  notice.box(0,1.904,.095,2.291,1.188,.123,dark,'wood')
  notice.box(0,1.904,.165,2.163,1.09,.041,0xa27a54,'rug')
  notice.box(0,2.523,.207,1.85,.199,.046,maroon,'rug')
  notice.text(0,2.523,.233,1.483,.146,'KIRKLAND   HOUSE')
  const papers=['RIVER RUN','CHESS','KIRKLAND','OPEN MIC','FOOD','STUDY','J C R','PIANO']
  papers.forEach((str,i)=>{
    const x=-.763+.51*(i%4)+(i>3?.051:0),y=i>3?1.659:2.128
    notice.box(x,y,.203,.367,.42,.01,[trim,0xf2c865,cream,0xb9d5cd][(i*3)%4])
    notice.box(x,y+.085,.216,.334,.126,.012,[blue,maroon,dark][i%3])
    notice.text(x,y+.085,.225,.304,.087,str)
    for(let n=0;n<4;n++)notice.box(x,y-.037-n*.033,.216,.273-.023*(n%2),.013,.009,0x776254)
    notice.box(x,y+.183,.22,.024,.026,.012,maroon)
  })
  const exit=wall(B,5.03,-1.74,-pi/2)
  exit.panel(-1.31,-.741);exit.panel(.741,1.63)
  exit.doorway(0,1.482,'KIRKLAND COURTYARD')
  B.solid(5.04,1.25,-1.74,.126,2.5,1.55)
  for(const k of [-1,1]){
    const u=.37*k
    exit.box(u,1.214,0,.736,2.428,.142,0x6c2026,'wood')
    for(const y of [.431,1.15,1.925]){
      exit.box(u,y,.08,.557,.604,.047,0x471823,'wood')
      exit.box(u,y,.11,.499,.544,.045,0x952c2e,'wood')
    }
    exit.box(k*.068,1.07,.112,.08,.381,.078,gold,'metal')
    exit.box(k*.068,1.07,.179,.031,.258,.052,bronze,'metal')
  }
  for(const [i,col] of [dark,maroon,gold,maroon].entries())B.box(2.65,.004+i*.004,-1.654,4.4-.088*i,.005,1.386-.081*i,col,'rug')
  B.text(4.79,2.889,-1.74,.415,.174,-pi/2,'EXIT',trim,maroon)
  pendant(B,2.757,-1.65,2.536);pendant(B,.019,-4.563,2.541)
  B.light(.13,1.804,-.642,3.625,.96,0xfff3d7)
  B.light(.016,1.688,-6.49,3.475,.87)
  dining(B)
}
