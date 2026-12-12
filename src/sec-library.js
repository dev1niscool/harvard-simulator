// Harvard SEAS tour stops 4 and 9, and Harvard Library's two views of the
// Wojcicki lounge. The 288 m² second-floor room keeps the photographed colors,
// materials and furniture families. Individual tables and walls are estimates.
// https://library.harvard.edu/libraries/susan-wojcicki-library
// https://seas.harvard.edu/tour/allston/9/susan-wojcicki-library
// https://seas.harvard.edu/tour/allston/4/main-atrium

const pi=Math.PI,white=0xf7f6f0,oak=0xc89865,maple=0xe7bd89,iron=0x34353a,
  nickel=0xb5b9b9,ivory=0xfff9e4,red=0xd5311b,orange=0xf86a18,gold=0xffb913,
  gray=0x9c9d99,glass=0xbadce6,black=0x14181c

export function addSecLibrary(B){
  let base=0
  // Local origin on the northwest corner. The stair meets the north side
  // of the library at u=11. Both the landing and interior remain level.
  const p=(u,h,v)=>[97+u,base+h,29+v]
  const box=(x,y,z,w,h,d,c,m='plain',a=0)=>B.box(...p(x,y,z),w,h,d,c,m,a)
  const solid=(x,z,w,d,h=1)=>B.solid(...p(x,h/2,z),w,h,d)
  function bar(x,y,z,x1,y1,z1,r,c=nickel,m='metal',r1=r,n=8){
    B.rod(p(x,y,z),p(x1,y1,z1),r,c,m,r1,n)
  }
  function drum(x,y,z,r,h,c,m='plain',r1=r,n=24){
    bar(x,y-h/2,z,x,y+h/2,z,r,c,m,r1,n)
  }
  const sign=(x,y,z,w,h,a,s,c=iron,bg=null)=>B.text(...p(x,y,z),w,h,a,s,c,bg)
  function wall(x,z,w,d,h=4){
    box(x,h/2,z,w,h,d,white)
    solid(x,z,w,d,h)
  }
  // Glazed acoustic partitions, narrow head rails and a band at eye level.
  function glazing(x,z,len,side=false,h=3.45){
    function member(t,y,w,b,d,c,m){
      if(side)box(x,y,z+t,d,b,w,c,m)
      else box(x+t,y,z,w,b,d,c,m)
    }
    member(0,h/2,len,h,.018,glass,'glass')
    for(const y of [.07,h-.07])member(0,y,len,.135,.085,nickel,'metal')
    member(0,1.24,len,.026,.026,white)
    const n=Math.ceil(len/1.5)
    for(let i=0;i<=n;i++)member(len*(i/n-.5),h/2,.042,h,.084,white,'metal')
    solid(x,z,side?.09:len,side?len:.09,h)
  }
  function baffles(x,z,w,d,y=3.66){
    box(x,y+.37,z,w,.08,d,0x99958d,'concrete')
    for(let i=-d/2+.085;i<d/2;i+=.195)box(x,y,z+i,w,.14,.042,0xf9f6eb)
    for(let dx=-w/2+.27;dx<w/2;dx+=1.8){
      box(x+dx,y+.1,z,.05,.065,d,iron,'metal')
      for(const off of [-.36,.36])bar(x+dx,y+.1,z+d*off,x+dx,5.2,z+d*off,.011)
    }
  }
  function disk(x,z,y=2.72,r=.48){
    for(const a of [-.24,.24])bar(x+a,y,z,x+a,3.74,z,.007,gray)
    drum(x,y,z,r,.085,white)
    drum(x,y-.049,z,r*.965,.014,ivory,'emit')
  }
  // Bent injection-molded shell. Each profile ring first curves across
  // the seat then climbs into the backrest. The feet splay out sideways.
  function chair(x,z,angle,c,lounge=false){
    const ca=Math.cos(angle),sa=Math.sin(angle)
    const local=(u,h,v)=>p(x+u*ca+v*sa,h,z-u*sa+v*ca)
    const width=lounge?.345:.218
    for(const u of [-1,1])for(const v of [-1,1])
      B.rod(local(u*width,.026,v*width),local(u*width*.6,.425,v*width*.53),lounge?.023:.012,lounge?maple:nickel,lounge?'wood':'metal',lounge?.033:.014,6)
    const slices=[[.22,.415,.96], [.20,.46,1],[-.11,.44,1],[-.19,.485,.94],[-.21,.585,.92],[-.252,.81,.89]]
    let prev=null
    for(const [v,h,scale] of slices){
      const row=[]
      for(let i=-3;i<=3;i++){
        const f=i/3,t=f*f
        row.push(local(f*width*scale,h+(lounge?.084:.022)*t, v*(lounge?1.42:1)+(h>.48?.06:.005)*t))
      }
      if(prev)for(let i=0;i<6;i++)B.quad(prev[i],prev[i+1],row[i+1],row[i],c,lounge?'rug':'plain')
      prev=row
    }
  }
  function table(x,z,r=.59,small=false){
    const h=small?.46:.744
    drum(x,.055,z,.29,.048,iron,'metal')
    drum(x,h*.51,z,.043,h-.04,iron,'metal')
    drum(x,h,z,r,.04,white)
    drum(x,h-.027,z,r-.02,.019,0xb1aba0)
    solid(x,z,r*1.52,r*1.52,h)
  }
  function group(x,z,c,count=3,shift=0){
    table(x,z)
    for(let i=0;i<count;i++){
      const a=shift+2*pi*i/count
      chair(x-.811*Math.sin(a),z-.811*Math.cos(a),a,c)
    }
  }
  function plantBox(x,z,w){
    box(x,.28,z,w,.54,.53,white)
    box(x,.56,z,w-.075,.022,.45,0x463934)
    solid(x,z,w,.48,.6)
    for(let i=0;i<Math.round(w*8);i++){
      const xx=x-w/2+.04+i*.125
      for(let j=0;j<6;j++){
        const a=i*1.31+j*2.397,r=.16+.105*Math.sin(i+j)**2
        const dx=r*Math.cos(a),dz=r*Math.sin(a)
        const q=(t,b,y)=>p(xx+dx*t+b*dz,.58+y,z+dz*t-b*dx)
        B.quad(q(0,0,0),q(.57,.25,.23),q(1,0,.21+.14*Math.sin(a)),q(.57,-.25,.22),
          [0x4e7938,0x8caa4e,0x3a602f,0x6f8e42][(i+j)%4])
      }
    }
  }
  // Oak plank courses under the lounge furniture.
  function floor(x,z,w,d){
    const colors=[0xe2b37c,0xe8bd8e,0xdca975,0xeac193,0xe2b685]
    const n=Math.ceil(w/.198)
    for(let i=0;i<n;i++){
      const x0=x-w/2+i*w/n,x1=x0+w/n
      let a=z-d/2
      for(let j=0;a<z+d/2-.01;j++){
        const b=Math.min(z+d/2,a+(j?2.7:1+(i*.857%1.65)))
        B.quad(p(x0,.021,a),p(x0,.021,b),p(x1,.021,b),p(x1,.021,a),colors[(i*13+j*7)%5],'wood')
        a=b
      }
    }
  }
  // Ground floor. The glass and aluminum counter is open to the north
  // aisle. Shallow stainless pans, a warming shelf and a prep area sit behind it.
  function cafe(){
    baffles(19.5,4.5,13.4,8.3,3.8)
    wall(19.65,7.7,13.5,.14,4.2)
    wall(26.4,4.25,.14,6.91,4.2)
    box(19.5,.5,2,12.6,.97,1.11,0xd9dcda,'metal')
    box(19.5,.98,2,12.7,.08,1.17,white,'stone')
    box(19.5,.092,1.44,12.6,.11,.035,iron)
    solid(19.5,2,12.6,1.12,1.2)
    for(let i=0;i<76;i++)box(13.29+i*.165,.54,1.42,.151,.8,.027,i%3===0?oak:maple,'wood')
    for(const x of [14.8,17.8,20.8,23.8]){
      disk(x,2.6,3.11,.42)
      box(x,2.43,7.57,2.6,1.33,.08,iron)
      box(x,2.43,7.51,2.53,1.27,.025,0x243132)
      for(let i=0;i<4;i++){
        box(x-.24,2.51-.18*i,7.492,1.44-(i%3)*.18,.025,.012,0xe2e1ba)
        box(x+.86,2.51-.18*i,7.492,.27,.025,.012,0xffc360)
      }
    }
    for(const [i,s] of ['COFFEE','SANDWICHES','GRAIN BOWLS','SALADS'].entries())
      sign(14.8+i*3,2.82,7.484,1.84,.198,pi,s,ivory)
    box(19.5,3.49,1.07,12.62,.76,.19,0xf6f3ea)
    sign(19.5,3.47,.955,3.8,.44,pi,'SEC CAFÉ',0xac2635)
    for(let i=0;i<6;i++)bar(16.55+i*1.785,1,1.64,16.55+i*1.785,1.67,1.64,.024)
    box(21,1.67,1.98,9,.023,.91,glass,'glass')
    box(21,1.67,1.52,9,.024,.018,0x649c96)
    box(21,1.349,1.64,8.96,.61,.018,glass,'glass')
    const food=[0xdb9526,0x8db030,0xc43620,0x6f913e,0xecca58,0x775541,0x95b948,0xe0ae73]
    for(let i=0;i<16;i++)for(let j=0;j<2;j++){
      const x=17.25+.505*i,z=1.88+.41*j
      box(x,1.05,z,.49,.07,.39,nickel,'metal')
      box(x,1.089,z,.438,.018,.345,food[(i+j*5)%8])
      bar(x-.14,1.11,z-.04,x+.14,1.21,z+.15,.012)
      for(let k=0;k<5;k++)box(x+Math.sin(i+k*5)*.162,1.112,z+Math.cos(k*j+i+k)*.111,.055,.045,.078,food[(i+j*5+(k===1?1:0))%8],'plain',k)
    }
    for(let i=0;i<4;i++){
      const x=16.46+i*.14
      drum(x,1.15,1.9,.058,.26,food[i])
      drum(x,1.318,1.9,.055,.08,white,'plain',.014,10)
    }
    for(const x of [14,15.2,25.18]){
      box(x,1.19,2,.065,.39,.067,iron)
      box(x,1.38,2,.54,.36,.06,iron)
      box(x,1.38,1.963,.48,.3,.02,0x56838c)
    }
    box(19.1,.48,7,12,.96,1,white,'metal')
    box(19.1,.98,7,12,.055,1.03,nickel,'metal')
    solid(19.1,7,12,1)
    for(const x of [14.17,15.3,22.8,24]){
      box(x,1.33,7,1,.68,.72,gray,'metal')
      box(x,1.34,6.59,.88,.49,.08,iron)
      for(let j=0;j<3;j++)drum(x-.28+j*.29,1.14,6.45,.11,.23,white,'plain',.142,12)
    }
    // Loose groups, orange and green seats, with a through aisle at u=11.
    floor(5.39,8.1,10.35,15.52)
    baffles(5.4,7.95,10,14.82,3.94)
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const x=2.02+i*3.12,z=2.45+j*3.45
      group(x,z,[0xb4be31,red,orange][(i+j)%3],j===2?4:3,i*.47)
      if((i+j)%2===0)disk(x,z,3.04,.45)
    }
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)
      group(14.1+i*3.37,10.15+j*3.53,[orange,0xb9c536,red][(i+j)%3],3,.62*i)
    for(const x of [14.7,19.14,23.58])plantBox(x,8.2,3.78)
    plantBox(5.17,15.41,8.48)
  }

  cafe()
  base=5.4
  function ottoman(x,z,a,c){
    // Radial, three-lobed upholstered seats, including welt and toe recess.
    const pt=(t,r,h)=>{
      const f=r*(.68+.227*Math.cos(t*3)+.067*Math.cos(t*6))
      return p(x+Math.cos(t+a)*f,h,z+Math.sin(t+a)*f)
    }
    const rings=[[.94,.06],[.997,.094],[1,.394],[1.005,.407],[.96,.445],[.46,.457]]
    for(let i=0;i<42;i++){
      const t=i*2*pi/42,u=(i+1)*2*pi/42
      for(let j=0;j<rings.length-1;j++){
        const f=rings[j],g=rings[j+1]
        B.quad(pt(t,...f),pt(u,...f),pt(u,...g),pt(t,...g),j===0?0xcf7f11:c,'rug')
      }
      B.tri(pt(t,.46,.457),pt(u,.46,.457),p(x,.459,z),c,'rug')
    }
    drum(x,.06,z,.44,.075,iron)
    solid(x,z,1.02,1.02,.46)
  }
  function sofa(x,z){
    box(x,.213,z,3.68,.064,.89,iron,'metal')
    for(const u of [-1.31,0,1.31])for(const v of [-.32,.32])box(x+u,.13,z+v,.05,.23,.045,black,'metal')
    for(const u of [-1,0,1]){
      const dx=x+u*.962
      box(dx,.346,z,.952,.207,.87,red,'rug')
      box(dx,.645,z+.33,.952,.50,.225,red,'rug')
      box(dx,.556,z+.168,.885,.214,.152,0xee3e14,'rug')
      box(dx,.89,z+.324,.94,.025,.216,0xfa5023,'rug')
    }
    bar(x-.9,.43,z-.32,x-.9,.676,z-.32,.02,black)
    drum(x-.9,.687,z-.32,.237,.021,black)
    solid(x,z,3.29,.81)
  }
  function shelf(x,z,w=3.4){
    // Narrow browsing collection with individual covers and call-number bands.
    const palette=[0x274354,0xab3d2b,0xd1a347,0x447d85,0x2c586f,0xe8d8c7,0xae453e,0x948666,0x5e6534,0xefe4ca]
    const n=Math.round(w/.94)
    box(x,.704,z+.164,w,1.308,.022,0xd2d0c9)
    for(let i=0;i<=n;i++)box(x-w/2+i*w/n,.70,z,.026,1.36,.356,white,'metal')
    for(let j=0;j<=4;j++)box(x,.092+j*.315,z,w+.027,.024,.36,white)
    solid(x,z,w,.34,1.36)
    for(let j=0;j<4;j++)for(let i=0;i<n;i++){
      const face=x+(i/n-.5)*w+.03
      for(let t=0;t<14;t++){
        let k=j*21+i*37+t*13
        if((i+j)%4===0 && t>10)continue
        const h=.177+.105*Math.abs(Math.sin(k*1.8)),u=face+t*(w/n-.056)/14
        const a=.105+j*.315,v=z-.108+.03*Math.cos(k),d=(w/n-.071)/14
        const q=(dx,y,dz=0)=>p(u+dx,a+y,v+dz)
        const pigment=palette[k%10]
        B.quad(q(0,0),q(d,0),q(d,h),q(0,h),pigment)
        B.quad(q(0,h),q(d,h),q(d,h,.23),q(0,h,.23),0xe4d9c6)
        B.quad(q(0,0),q(0,h),q(0,h,.23),q(0,0,.23),pigment)
        B.quad(q(d,0),q(d,h),q(d,h,.23),q(d,0,.23),pigment)
        B.quad(q(.003,.023,-.001),q(d-.003,.023,-.001),q(d-.003,.049,-.001),q(.003,.049,-.001),white)
        if(k%3)B.quad(q(.006,h-.045,-.001),q(d-.006,h-.045,-.001),q(d-.006,h-.034,-.001),q(.006,h-.034,-.001),0xead7ab)
      }
      const u=face+.32
      box(u,1.491,z,.168,.252,.022,palette[(i*3+4)%10])
      box(u+.016,1.514,z-.013,.117,.012,.007,white)
    }
  }
  function booth(x){
    // Paired upholstered booths open toward the stair, with matching AV
    // screens and a white light box above the amber glazed backs.
    box(x,1.335,8.5,3.12,2.67,.12,0xf4a122)
    box(x,1.199,8.429,3,.62,.012,0xee971a)
    box(x,2.39,8.427,3.03,.52,.04,0xf9fbfe,'emit')
    box(x,2.091,8.415,3.1,.048,.026,nickel)
    box(x,1.414,8.34,1.022,.606,.057,iron)
    box(x,1.42,8.309,.982,.558,.022,0x181c23)
    box(x,1.75,8.341,.12,.064,.066,iron)
    drum(x,1.75,8.316,.016,.024,black)
    for(let j=-1;j<=1;j++){
      const dx=x+j*1.207
      if(j===0){
        box(x,.222,8.04,1.97,.381,.69,white)
        box(x,.46,7.99,1.985,.1,.789,orange,'rug')
        box(x,.56,8.293,2,.28,.115,orange,'rug')
      }else{
        box(dx,.215,7.275,.608,.395,2.25,white)
        box(dx,.452,7.275,.6,.114,2.244,orange,'rug')
        box(dx+j*.239,.666,7.29,.136,.428,2.2,orange,'rug')
        solid(dx,7.275,.58,2.23,.74)
      }
    }
    drum(x,.394,7.16,.333,.726,0x4a4542,'metal',.219)
    box(x,.772,7.126,1.89,.063,1.19,white)
    solid(x,7.22,1.68,1.13,.765)
    box(x,2.697,7.259,3.16,.074,2.65,gold)
    drum(x,2.64,7.076,.517,.062,white,'emit')
  }
  function library(){
    floor(8.98,7.99,17.82,15.91)
    // The north entry remains open for 4.4 m. A second entrance from
    // the main atrium passes the little group of red chairs on the west.
    glazing(4.42,.06,8.65)
    glazing(15.53,.06,4.74)
    glazing(.09,2.46,4.75,true)
    glazing(.09,11.7,8.28,true)
    glazing(17.9,7.99,15.8,true)
    box(8.986,3.694,.11,17.94,.49,.19,white)
    box(11.01,3.051,.107,4.41,.86,.19,white)
    sign(11,3.084,-.001,4.181,.329,pi,'Susan Wojcicki Library',0x353637)
    for(const x of [8.79,13.15]){
      box(x,1.32,.115,.09,2.64,.141,nickel,'metal')
      box(x,1.28,.022,.042,1.404,.04,iron)
    }
    baffles(4.47,7.89,8.56,15.6,3.74)
    baffles(13.41,7.89,8.82,15.6,3.74)
    for(const [x,z] of [[2.6,3.52],[6.79,3.18],[10.9,2.89],[15.76,3.45],[4.83,11.5],[7.6,11.27],[10.6,11.73],[15.48,11.2],[15.57,14.02]])
      disk(x,z,3.16,.56)
    for(const x of [4,13]){
      drum(x,2.615,10.37,.351,5.23,0xc4c1bb,'concrete')
      solid(x,10.37,.591,.591,5.23)
    }
    // Short run of reading tables beside the atrium and a timber ledge
    // facing a planted strip, as in the SEAS virtual tour.
    box(2.64,.028,3.168,4.56,.016,3.07,0x969491,'stone')
    plantBox(2.61,.57,4.86)
    box(2.62,.42,1.006,4.89,.111,.523,maple,'wood')
    for(const x of [.46,2.72,4.78])box(x,.207,1,.11,.415,.5,oak,'wood')
    for(const x of [1.5,3.75]){
      table(x,2.69,.506)
      chair(x-.725,2.72,pi/2,red)
      chair(x+.725,2.72,-pi/2,red)
    }
    // Book pickup lockers, self-check kiosk and library staff desk.
    wall(6.727,1.017,2.84,.166,2.48)
    for(let i=0;i<6;i++)for(let j=0;j<5;j++){
      const x=5.591+i*.453,y=.311+j*.377
      box(x,y,.788,.442,.366,.444,0xdfddd7)
      box(x+.161,y,.562,.046,.036,.013,0x525055)
    }
    sign(6.727,2.229,.538,2.246,.216,pi,'Book pickup',0x383638)
    shelf(6.707,4.252,3.18)
    box(6.707,.678,4.58,3.17,1.319,.363,0xefe9d9)
    sign(6.7,.937,4.775,2.27,.203,0,'New books',0x6e3d2c)
    box(8.079,1.546,4.472,.412,.343,.072,iron)
    box(8.079,1.55,4.512,.38,.275,.016,0x78a8b2,'emit')
    wall(15.54,4.507,3.093,.749,.957)
    box(15.54,.979,4.52,3.28,.067,.882,maple,'wood')
    box(15.54,.507,4.122,3.067,.72,.027,0xe7b46d,'wood')
    sign(15.54,.615,4.088,2.427,.198,pi,'Harvard Library',0x772236)
    box(15,1.153,4.466,.074,.327,.067,iron)
    box(15,1.399,4.466,.71,.412,.066,iron)
    chair(15.52,5.54,pi,0x505656)
    // Two orange media booths with a rippled yellow curtain between them.
    wall(9.19,8.595,6.34,.095,2.76)
    booth(7.623);booth(10.756)
    for(const x of [6.051,9.191,12.321])wall(x,7.258,.087,2.741,2.776)
    for(let j=0;j<34;j++){
      const u=j/34
      function fold(t,y){
        return p(9.162+(t-.5)*(.912-y*.052),y,5.753+.047*Math.cos(2*pi*t*8)+.02*Math.cos(t*21))
      }
      B.quad(fold(u,.025),fold(u+1/34,.025),fold(u+1/34,2.765),fold(u,2.765),0xfdbb16,'rug')
    }
    box(9.173,2.795,5.747,6.37,.049,.078,nickel,'metal')
    solid(9.181,5.755,.742,.091,2.76)
    for(const x of [6.07,12.344])box(x,1.365,5.76,.088,2.73,.081,white)
    // The quiet study room looks over the external glazing. The side entry
    // is recessed from the café end of the main corridor.
    glazing(15.971,7.188,3.81)
    wall(14.051,8.219,.111,2.14,1.119)
    glazing(14.051,8.219,2.14,true)
    glazing(14.051,13.751,4.233,true)
    sign(13.979,1.67,9.04,.72,.157,-pi/2,'Quiet study',iron,white)
    for(const z of [8.88,12.186,14.58]){
      box(16.377,.758,z,1.97,.069,.862,maple,'wood')
      for(const x of [15.564,17.193])box(x,.366,z,.05,.736,.735,nickel,'metal')
      solid(16.377,z,1.94,.802,.766)
      chair(16.165,z-.67,0,0x66898b)
      if(z<14)chair(16.782,z+.69,pi,0x497778)
    }
    // A low browsing collection and the orange lounge face the windows.
    shelf(8.883,9.071,5.2)
    sofa(8.821,10.31)
    ottoman(7.28,12.779,.521,0xffcd24)
    ottoman(10.474,12.172,1.006,0xffa90b)
    table(8.948,11.872,.502,true)
    for(const z of [9.5,13.85]){
      table(1.356,z,.46,true)
      chair(1.038,z-.899,.12,orange,true)
      chair(1.232,z+.86,pi,0xe65212,true)
    }
    // Freestanding banner seen in the Harvard Library lounge photograph.
    box(4.591,1.315,10.892,1.01,2.52,.031,0x272e26)
    for(const y of [.058,2.575])box(4.591,y,10.892,1.079,.029,.049,nickel)
    sign(4.591,1.412,10.922,.775,1.42,0,'Di\nver\nsity',ivory)
    solid(4.591,10.892,1.021,.073,2.57)
  }
  library()
}
