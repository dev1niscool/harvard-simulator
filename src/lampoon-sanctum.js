// The 1910 first-floor plan places the Sanctum between the public room
// and the Shop. The timber panelling, Delft plates over the cupboard,
// tiled hearth, table, casement and clock follow the period interior
// photographs in Architecture and The Brickbuilder. Starr Book Shop is
// named in the 1977 National Register nomination. Its stock, connecting
// door and printing display are an interpretation of a period bookshop.
const west=15.35,divide=20,east=25.12,floor=1.4,top=4.39
const north=x=>-2-.066*x,south=x=>2.44+.05*x
const oak=0x844928,walnut=0x542e20,dark=0x3d241b,pine=0xab7043
const cream=0xf2e3cb,chalk=0xe5e5d5,cobalt=0x304f87,brass=0xd19a46
const black=0x282225,iron=0x383735,paper=0xf4e6c7,red=0xa02e29
const pi=Math.PI

function shell(B){
  for(const [a,b,sanctum] of [[west,divide,true],[divide,east,false]]){
    const mid=(a+b)/2
    const outline=h=>[[a,h,north(a)],[a,h,south(a)],[b,h,south(b)],[b,h,north(b)]]
    for(const h of [floor,top]){
      B.barrier(...outline(h))
      B.quad(...outline(h),h===top?walnut:sanctum?black:oak,h===top?'wood':'plain')
    }
    for(const edge of [north,south]){
      const z=edge(mid),ang=-Math.atan((edge(b)-edge(a))/(b-a)),len=(b-a)/Math.cos(ang)
      const wall=[mid,2.89,z,len+.015,3.04,.088]
      B.box(...wall,sanctum?chalk:cream,sanctum?'tile':'plaster',ang)
      B.solid(...wall,ang)
      for(const y of [1.49,4.26,4.11])B.box(mid,y,z,len,.143,.177,walnut,'wood',ang)
    }
    const count=sanctum?8:10
    for(let j=0;j<=count;j++){
      const x=a+.046+(b-a-.092)*j/count
      B.box(x,4.286,(north(x)+south(x))/2,.116,.206,south(x)-north(x),dark,'wood')
      B.box(x,4.183,(north(x)+south(x))/2,.084,.026,south(x)-north(x),oak,'wood')
    }
    if(sanctum){
      // The inset checker floor is laid on the diagonal.
      const diamond=(x,z,y,d,color)=>B.quad([x-d,y,z],[x,y,z+d],[x+d,y,z],[x,y,z-d],color,'stone')
      for(let i=0;i<23;i++)for(let j=0;j<30;j++){
        if((i+j)%2)continue
        const x=15.48+i*.20,z=-2.90+j*.20
        diamond(x,z,1.404,.194,i%2?0x5a4439:(j%5?0xdcc8ac:0xc6b798))
      }
    }else{
      for(let j=0;j<31;j++){
        const x=a+.081+j*.165
        B.box(x,1.402,(north(x)+south(x))/2,.163,.008,south(x)-north(x),j%3?pine:0x965831,'wood')
      }
    }
  }
  for(const [x,z0,z1,y,color] of [[divide,north(divide),1.408,floor,chalk],[divide,2.80,south(divide),floor,chalk],
    [divide,1.408,2.8,3.68,walnut],[east,north(east),south(east),floor,cream]]){
    const wall=[x,(y+top)/2,(z0+z1)/2,.139,top-y,z1-z0]
    B.box(...wall,color,color===chalk?'tile':color===cream?'plaster':'wood')
    B.solid(...wall)
    if(y===floor)for(const h of [1.48,4.21])B.box(x,h,wall[2],.25,.15,z1-z0,walnut,'wood')
  }
  for(const x of [divide,west+.018]){
    for(const s of [-1,1]){
      B.box(x,2.52,2.10+s*.70,.26,2.26,.114,walnut,'wood')
      B.box(x,2.52,2.10+s*.753,.295,2.26,.044,oak,'wood')
    }
    B.box(x,3.684,2.10,.278,.173,1.58,walnut,'wood')
    B.box(x,3.812,2.10,.334,.075,1.7,oak,'wood')
  }
}

function casement(B,x,z){
  B.box(x,3.15,z,1.154,1.57,.13,walnut,'wood')
  B.box(x,3.15,z+.069,.984,1.42,.018,0xcddff2,'glass')
  for(let i=-2;i<=2;i++)B.box(x+i*.168,3.15,z+.085,i?.012:.056,1.443,.037,iron,'metal')
  for(let i=-3;i<=3;i++)B.box(x,3.15+.18*i,z+.089,.991,.017,.035,iron,'metal')
  for(const d of [-.55,.55])B.box(x+d,3.15,z+.08,.109,1.481,.10,oak,'wood')
  for(const y of [2.38,3.94])B.box(x,y,z+.079,1.345,.069,.235,walnut,'wood')
  B.box(x,2.375,z+.101,1.293,.034,.248,pine,'wood')
  B.light(x,3.12,z+.49,3.52,1.63,0xb8daff)
}

// Blue-and-white charger with flared rim and a hand-built rosette.
function plate(B,x,y,z,right=false){
  const p=(u,h,d)=>right?[x+d,y+h,z+u]:[x+u,y+h,z+d]
  for(const [r,t,c] of [[.174,0,cream],[.163,.006,cobalt],[.14,.012,chalk],[.082,.018,cobalt],[.068,.021,chalk]])
    B.rod(p(0,0,t),p(0,0,t+.006),r,c,'plain',r,16)
  for(let j=0;j<8;j++){
    const s=Math.sin(j*pi/4),c=Math.cos(j*pi/4)
    B.tri(p(.097*s,.097*c,.019),p(.117*s+.022*c,.117*c-.022*s,.019),p(.134*s-.012*c,.134*c+.012*s,.019),cobalt)
    B.tri(p(.055*s,.055*c,.029),p(.021*c,-.021*s,.029),p(-.021*c,.021*s,.029),cobalt)
  }
}
function hearth(B){
  const X=16.71,Z=-2.496
  B.solid(X,2.56,Z-.257,2.282,2.30,.63)
  B.box(X,1.471,Z-.074,2.344,.141,1.026,0xa39b87,'stone')
  B.box(X,2.06,Z-.506,1.285,1.03,.047,0x392722,'brick')
  for(const s of [-1,1]){
    const x=X+.827*s
    B.box(x,2.025,Z-.232,.604,.99,.545,chalk,'tile')
    B.box(x,2.025,Z+.04,.056,.99,.024,0xc6d1d7,'tile')
    B.rod([x,2.204,Z+.056],[x,2.204,Z+.084],.184,iron,'metal',.176,16)
    B.rod([x,2.205,Z+.085],[x,2.205,Z+.097],.135,black,'metal',.13,16)
    B.box(x,2.451,Z+.068,.04,.183,.029,iron,'metal')
    for(let i=0;i<3;i++)for(let j=0;j<5;j++){
      const a=x+(i-1)*.195,h=1.61+j*.193
      B.quad([a-.026,h,Z+.057],[a,h-.043,Z+.057],[a+.026,h,Z+.057],[a,h+.043,Z+.057],cobalt)
    }
    plate(B,X+s*.727,3.65,Z-.15)
    const cx=X+.392*s
    for(const [y,h,r,t] of [[3.44,.049,.091,.064],[3.49,.192,.032,.036],[3.68,.053,.069,.045]])
      B.rod([cx,y,Z],[cx,y+h,Z],r,brass,'metal',t)
    B.rod([cx,3.73,Z],[cx,3.926,Z],.027,cream)
    B.ball(cx,3.967,Z,.017,.046,.016,0xffde8e,'emit')
    B.glow(cx,3.962,Z,.32)
  }
  B.box(X,2.719,Z-.193,2.215,.427,.612,0x977667,'tile')
  for(const [y,h,d,w,c] of [[2.95,.126,.766,2.292,walnut],[3.136,.34,.665,2.164,dark],
    [3.312,.093,.706,2.318,oak],[3.396,.11,.791,2.445,walnut]])
    B.box(X,y,Z-.202,w,h,d,c,'wood')
  for(let j=0;j<9;j++)B.box(X+(j-4)*.224,3.147,Z+.148,.148,.19,.024,walnut,'wood')
  B.ball(X,3.636,Z,.104,.219,.103,0x526450,'glass')
  B.rod([X,3.737,Z],[X,3.91,Z],.061,0x526450,'metal',.078)
  for(let j=0;j<4;j++)B.rod([16.33,1.565+j*.061,Z-.32+.09*j],[17.071,1.568+j*.049,Z-.019-.061*j],.068,j===1?0x972712:dark,'wood')
  for(let i=-3;i<=3;i++){
    const x=X+.09*i,t=1.98+.119*Math.cos(i*5)
    B.rod([x,1.641,Z-.213],[x+.051,t,Z-.202],.079,0xd43a0c,'emit',.006)
    B.rod([x,1.661,Z-.136],[x-.011,t-.086,Z-.15],.059,0xffb940,'emit',.003)
  }
  for(let j=-4;j<=4;j++)B.rod([X+.095*j,1.54,Z-.086],[X+.095*j,1.782,Z+.04],.012,iron,'metal')
  for(let h of [1.626,1.725])B.rod([X-.45,h,Z+.042],[X+.45,h,Z+.042],.015,iron,'metal')
  for(const [i,x] of [17.913,18.108].entries()){
    B.rod([x,1.48,Z],[x,2.564,Z-.179],.013,iron,'metal')
    B.ball(x,2.564,Z-.179,.032,.052,.032,brass,'metal')
    if(i)B.ball(x,1.657,Z,.092,.119,.022,iron,'metal')
  }
  B.glow(X,1.829,Z,1.32,0xff7135)
  B.light(X,1.98,Z+.321,3.23,2.997,0xff8243)
  B.light(X,3.77,Z+.31,2.82,1.37)
}

function dresser(B){
  B.solid(15.528,2.609,-.727,.343,2.47,4.209)
  B.box(15.53,2.62,-.727,.35,2.426,4.209,dark,'wood')
  for(let i=0;i<8;i++){
    const z=-2.555+i*.524
    for(const [y,h] of [[1.901,.657],[2.945,1.311]]){
      B.box(15.734,y,z,.079,h,.455,oak,'wood')
      B.box(15.777,y,z,.024,h-.064,.387,walnut,'wood')
    }
    B.ball(15.814,2.453,z+.162*(i%2?-1:1),.034,.031,.032,brass,'metal')
    if(i<7)plate(B,15.743,3.909,z+.272,true)
  }
  for(const y of [1.505,2.23,3.677])B.box(15.659,y,-.727,.544,.111,4.245,walnut,'wood')
  // Eight-day clock with an iron chapter ring and long brass weights.
  const x=19.41,z=-2.99
  B.box(x,3.725,z,.46,.588,.234,walnut,'wood')
  B.ball(x,4.031,z,.195,.119,.107,walnut,'wood')
  B.rod([x,3.727,z+.11],[x,3.727,z+.136],.194,brass,'metal',.194,24)
  B.rod([x,3.727,z+.136],[x,3.727,z+.145],.177,cream,'plain',.177,24)
  for(let j=0;j<12;j++){
    const a=j*pi/6
    B.box(x+.154*Math.cos(a),3.727+.154*Math.sin(a),z+.15,.017,.017,.02,black)
  }
  for(const [dx,dy] of [[-.075,.062],[.12,.068]])B.beam([x,3.727,z+.162],[x+dx,3.727+dy,z+.162],.012,.017,black)
  for(const s of [-1,1]){
    const y=s>0?2.46:1.983
    B.rod([x+s*.119,3.452,z],[x+s*.119,y,z],.008,brass,'metal')
    B.rod([x+s*.119,y,z],[x+s*.119,y+.17,z],.047,brass,'metal')
  }
  casement(B,18.565,-3.079)
}
function chair(B,x,z,yaw){
  const p=(u,h,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),floor+h,z+v*Math.cos(yaw)-u*Math.sin(yaw)]
  const box=(u,h,v,w,t,d,color)=>B.box(...p(u,h,v),w,t,d,color,'wood',yaw)
  box(0,.464,0,.49,.055,.466,oak)
  box(0,.504,0,.443,.032,.429,pine)
  for(const side of [-1,1]){
    for(const v of [-.194,.194]){
      B.rod(p(side*.208,.006,v),p(side*.208,v<0?1.129:.46,v),.023,walnut,'wood',.026)
      if(v<0)B.ball(...p(side*.208,1.14,v),.041,.063,.041,oak,'wood')
    }
    box(side*.208,.186,0,.029,.03,.395,walnut)
  }
  for(const h of [.15,.68,.84,1])box(0,h,-.196,.4,.06,.034,walnut)
  B.solid(...p(0,.507,0),.47,1.012,.445,yaw)
}
function table(B){
  const x=17.72,z=-.31
  B.solid(x,1.821,z,1.13,.828,2.041)
  for(const [h,w,d,t,col] of [[2.156,1.055,1.96,.166,dark],[2.24,1.185,2.06,.057,pine],[2.28,1.221,2.08,.052,walnut]])
    B.box(x,h,z,w,t,d,col,'wood')
  for(const side of [-1,1])for(const sign of [-1,1]){
    const X=x+side*.441,Z=z+sign*.839
    for(const [y,r,h,t] of [[1.4,.055,.096,.077],[1.557,.09,.071,.081],[1.628,.07,.229,.041],[1.857,.051,.254,.093]])
      B.rod([X,y,Z],[X,y+h,Z],r,walnut,'wood',t)
    for(const [y,r] of [[1.537,.103],[1.91,.09],[2.056,.087]])B.ball(X,y,Z,r,r*.91,r,oak,'wood')
    B.box(X,1.637,z,.049,.064,1.696,oak,'wood')
    B.box(x,1.636,Z,.94,.068,.073,walnut,'wood')
  }
  chair(B,18.645,-.58,-pi/2+.059)
  chair(B,16.488,-.05,pi/2-.18)
  chair(B,19.461,.849,-pi/2)
  for(const dz of [-.646,.013,.669])issue(B,x+.079,2.31,z+dz,.057*Math.cos(dz*4.1))
  const y=3.731
  B.rod([x,4.33,z],[x,y,z],.021,iron,'metal')
  B.ball(x,y,z,.087,.144,.087,iron,'metal')
  for(let i=0;i<6;i++){
    const a=i*pi/3,at=(r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]
    const arm=[[0,0],[.19,-.127],[.311,-.093],[.401,-.03],[.409,.05]]
    for(let j=1;j<arm.length;j++)B.rod(at(...arm[j-1]),at(...arm[j]),.017,iron,'metal')
    B.rod(at(.409,.05),at(.409,.086),.037,iron,'metal',.079)
    B.rod(at(.409,.086),at(.409,.217),.034,cream)
    B.ball(...at(.409,.268),.025,.051,.026,0xffe6b0,'emit')
    B.glow(...at(.409,.26),.54)
  }
  B.light(x,3.601,z,4.89,3.278)
  B.light(17.51,3.717,2.135,3.48,1.62)
}

// A little crest, masthead, and ruled columns on each folded issue.
function issue(B,x,y,z,a){
  const line=(u,v,h,w,d,c)=>B.box(x+u*Math.cos(a)+v*Math.sin(a),y+h,z+v*Math.cos(a)-u*Math.sin(a),w,.003,d,c,'plain',a)
  line(0,0,0,.378,.464,paper)
  line(0,-.182,.005,.327,.049,red)
  for(let j=0;j<7;j++)line(-.128+j*.043,-.182,.010,.022,.03,cream)
  line(-.082,-.051,.005,.151,.136,0x6a6156)
  for(let i=0;i<17;i++)for(let j=0;j<2;j++){
    if(i<8&&!j)continue
    line(j?.081:-.081,-.119+.019*i,.005,i%4?.142:.086,.006,black)
  }
}
function press(B){
  // Standing iron platen press, with turned feet, two cheek pieces,
  // flywheel, lead screw and type bed facing the binding bench.
  const x=22.505,z=-.531
  B.solid(x+.103,2.316,z,2.107,1.826,1.101)
  for(const s of [-1,1]){
    const a=x+s*.635
    B.box(a,1.485,z,.217,.129,1.043,iron,'metal')
    B.box(a,2.366,z,.123,1.738,.159,black,'metal')
    for(const [h,w,t,d] of [[2.241,.203,.177,.683],[2.44,.198,.096,.683],[3.058,.201,.082,.268]])
      B.box(a,h,z,w,t,d,iron,'metal')
    for(const d of [-.442,.442])B.beam([a,1.545,z+d],[a,2.209,z],.078,.099,iron,'metal')
    B.beam([a,3.219,z],[x,3.501,z],.133,.208,iron,'metal')
    B.ball(a,3.242,z,.075,.121,.078,brass,'metal')
  }
  B.box(x,3.138,z,1.34,.154,.189,iron,'metal')
  B.box(x,2.374,z,1.408,.121,.929,dark,'wood')
  B.box(x,2.454,z,1.24,.064,.836,pine,'wood')
  B.box(x,2.811,z,1.112,.115,.809,iron,'metal')
  B.box(x,2.861,z,.248,.187,.193,black,'metal')
  B.rod([x,2.912,z],[x,3.612,z],.068,black,'metal',.069,12)
  for(let i=0;i<13;i++)B.rod([x,2.919+.05*i,z],[x,2.934+.05*i,z],.081,brass,'metal',.079,12)
  for(const u of [-.237,.237])issue(B,x+u,2.488,z+.13,u*.229)
  const wheel=a=>[x+.94,2.271+.587*Math.cos(a),z+.587*Math.sin(a)]
  for(let i=0;i<32;i++){
    const p=wheel(i*pi/16)
    B.rod(p,wheel((i+1)*pi/16),.036,iron,'metal')
    if(i%4===0)B.rod([x+.94,2.271,z],p,.027,iron,'metal',.016)
  }
  B.rod([x+.526,2.271,z],[x+1.023,2.271,z],.082,brass,'metal',.063)
  const [u,v,w]=wheel(.7854)
  B.rod([u,v,w],[u+.171,v,w],.032,oak,'wood')
}
function shop(B){
  const x=22.548,z=-2.807
  // Two deep type cases with staggered, partly open drawers.
  B.solid(x,1.895,z,3.579,.99,.958)
  for(const s of [-1,1]){
    const X=x+s*.864
    B.box(X,1.91,z,1.696,.996,.838,walnut,'wood')
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      const dx=X+(j-.5)*.822,h=1.515+i*.119,dz=z+(i===6&&j===1?.569:.453)
      B.box(dx,h,dz-.093,.799,.109,.291,i%2?oak:pine,'wood')
      B.box(dx,h,dz+.059,.21,.054,.025,brass,'metal')
      B.box(dx,h,dz+.075,.159,.031,.006,cream)
      for(const v of [-.27,.27])B.ball(dx+v,h,dz+.084,.028,.027,.03,brass,'metal')
    }
    B.box(X,2.432,z,1.725,.067,.95,oak,'wood')
    B.box(X,2.489,z,.995,.045,.651,dark,'wood')
    for(let i=0;i<10;i++)B.box(X-.481+i*.107,2.527,z,.014,.045,.643,pine,'wood')
    for(let j=0;j<7;j++)B.box(X,2.528,z-.315+j*.105,.963,.046,.016,pine,'wood')
    for(let j=0;j<54;j++){
      const h=.02+.016*Math.cos(j*1.382)
      B.box(X+(j%9-4)*.107,2.511+h/2,z+(Math.floor(j/9)-2.5)*.105,.079,h,.083,j%4?iron:0x777472,'metal')
    }
    casement(B,X,-3.263)
  }
  for(const z of [-2.89,-1.548,-.206,1.136,2.478]){
    B.box(24.751,2.679,z,.459,2.506,1.344,walnut,'wood')
    B.solid(24.751,2.679,z,.485,2.506,1.344)
    B.box(24.528,2.68,z-.656,.426,2.501,.044,dark,'wood')
    B.box(24.528,3.886,z,.499,.081,1.341,oak,'wood')
    for(let i=0;i<6;i++){
      const h=1.54+i*.411
      B.box(24.532,h,z,.419,.054,1.338,pine,'wood')
      if(i===5)continue
      if(i===0||i===3&&z<-.5){
        for(let j=0;j<3;j++){
          const n=4+Math.floor(3*Math.cos(i*43+j*3+z))
          for(let k=0;k<n;k++)B.box(24.523,h+.048+.042*k,z+(j-1)*.438,.315,.039,.386,k%3?paper:0xcfac82,'plain',.077*Math.sin(i*12+j+k))
        }
      }else{
        // Binding widths, heights and fore-edge vary independently.
        for(let j=0;j<21;j++){
          const key=47*i+j+Math.trunc(100*z),col=bindings[Math.abs(key)%bindings.length]
          const width=.052+.005*Math.sin(key*1.82),x=24.426+.026*Math.cos(4.67*key)
          const tall=.272+.051*Math.sin(key*.64),bottom=h+.028,d=z+(j-10)*.06
          B.box(x+.126,bottom+tall/2,d,.252,tall,width,col,'wood')
          const band=(y,t,w,color)=>B.quad([x-.002,y,d-w],[x-.002,y,d+w],[x-.002,y+t,d+w],[x-.002,y+t,d-w],color)
          for(const v of [.105,.763,.89])band(bottom+tall*v,.005,width*.47,brass)
          band(bottom+tall*.58,.022,width*.32,key%2?cream:brass)
        }
      }
    }
  }
  // Bindery table on the south wall; leave the passage to the Sanctum free.
  B.box(22.739,2.246,3.013,3.409,.097,.865,oak,'wood')
  B.solid(22.739,1.844,3.013,3.409,.893,.865)
  for(const s of [-1,1]){
    for(const v of [-.322,.322])B.box(22.739+1.501*s,1.823,3.013+v,.143,.846,.134,walnut,'wood')
    const X=22.739+1.024*s
    B.rod([X,2.294,3.227],[X,2.332,3.227],.154,brass,'metal',.11)
    B.rod([X,2.33,3.227],[X,2.765,3.227],.024,brass,'metal')
    B.box(X,2.782,3.09,.459,.178,.224,0x2d634e,'glass')
    B.box(X,2.687,3.09,.399,.032,.191,0xffdb87,'emit')
    B.light(X,2.62,2.97,2.286,1.669,0xffdb94)
  }
  for(let i=0;i<4;i++)issue(B,21.774+i*.597,2.303,2.88,Math.sin(i)*.204)
  chair(B,22.715,2.191,-.111)
  press(B)
  display(B)
  for(const X of [21.329,23.91]){
    B.rod([X,3.678,.388],[X,4.405,.388],.016,black,'metal')
    B.rod([X,3.706,.388],[X,3.879,.388],.289,0x49635b,'metal',.062,16)
    B.ball(X,3.689,.388,.15,.119,.15,0xffdb9c,'emit')
    B.glow(X,3.617,.388,.968)
    B.light(X,3.459,.388,4.278,2.016,0xffdbb4)
  }
}
export function addLampoonSanctum(B){
  shell(B)
  hearth(B)
  dresser(B)
  table(B)
  delft(B)
  shop(B)
}

const bindings=[0x23414a,0x6e2826,0x594438,0xa6682e,0x284534,0x335475,0x703440,0x48566a,0x5b382b]
// Three-tier display in the western bay. A name board and individual
// coloured cloth covers are built into the joinery, without a texture.
function display(B){
  const x=20.127,z=-.537
  B.solid(x+.175,2.63,z,.468,2.46,2.763)
  B.box(x,2.62,z,.121,2.431,2.785,walnut,'wood')
  for(const s of [-1,1])B.box(x+.165,2.717,z+s*1.367,.412,2.623,.103,oak,'wood')
  B.box(x+.189,1.62,z,.437,.411,2.701,oak,'wood')
  for(let j=0;j<3;j++){
    const y=1.879+j*.619,d=x+.119+j*.004
    B.box(d+.06,y,z,.455,.085,2.681,pine,'wood')
    B.box(d+.275,y+.056,z,.054,.098,2.683,walnut,'wood')
    for(let i=0;i<6;i++){
      const Z=z+(i-2.5)*.424,k=i*4+j*5,h=.398+.059*Math.cos(k*.81)
      const c=bindings[k%bindings.length],a=h+y+.049
      B.box(d,y+.048+h/2,Z,.074,h,.289,c,'wood')
      B.box(d+.042,y+.048+h/2,Z,.021,h*.868,.251,c,'wood')
      for(const u of [-1,1])B.box(d+.055,y+.048+h/2,Z+u*.118,.005,.79*h,.005,brass)
      B.box(d+.055,a-.091,Z,.005,.022,.186,brass)
      B.box(d+.055,a-.124,Z,.005,.008,.121,paper)
      for(const t of [-1,1])B.tri([d+.061,a-.214,Z+.063*t],[d+.061,a-.152,Z],[d+.061,a-.272,Z],t===1?pine:cream)
      B.box(d+.055,y+.115,Z,.005,.015,.131,paper)
    }
  }
  B.box(x+.184,3.839,z,.479,.279,3.079,dark,'wood')
  B.box(x+.414,3.839,z,.041,.226,2.998,walnut,'wood')
  const letters={
    S:[15,8,15,1,15],T:[14,4,4,4,4],A:[6,9,15,9,9],R:[14,9,14,10,9],
    B:[14,9,14,9,14],O:[6,9,9,9,6],K:[9,10,12,10,9],H:[9,9,15,9,9],P:[14,9,14,8,8]
  }
  for(const [j,l] of [...'STARR BOOK SHOP'].entries()){
    if(!letters[l])continue
    for(const [k,row] of letters[l].entries())for(let i=0;i<4;i++)if((8>>i)&row){
      const t=3.841+(2.5-k)*.031,a=z-((j-7)*5+i-2)*.032
      B.quad([x+.44,t,a],[x+.44,t,a-.032],[x+.44,t-.031,a-.032],[x+.44,t-.031,a],brass,'metal')
    }
  }
  B.light(x+1.137,3.38,z,3.246,1.33,0xffd3a7)
}

// A little Dutch landscape in relief above the chair rail.
function delft(B){
  const x=19.893,z=-.775
  const panel=(d,u,y,w,h,c)=>B.box(x-d,y,z+u,.021,h,w,c,'wood')
  for(const [d,w,h,c] of [[0,1.646,1.147,dark],[.022,1.582,1.08,brass],[.043,1.518,1.031,walnut],[.065,1.433,.946,0xb0c6d2]])
    panel(d,0,3.189,w,h,c)
  panel(.087,0,2.886,1.434,.334,0x587386)
  panel(.111,0,3.027,1.434,.048,0x5f6c41)
  const a=(u,y)=>[x-.142,y,z+u]
  for(const u of [-.498,.282,.541]){
    panel(.126,u,3.097,.159,.121,cream)
    B.tri(a(u-.104,3.143),a(u+.104,3.143),a(u,3.235),red)
    panel(.149,u,3.089,.051,.086,dark)
  }
  B.quad(a(-.313,3.023),a(-.098,3.023),a(-.161,3.391),a(-.256,3.391),walnut)
  for(let j=0;j<4;j++){
    const c=Math.cos(j*pi/2+.478),s=Math.sin(j*pi/2+.478)
    const p=(r,t)=>[x-.16,3.357+c*r+s*t,z-.204+s*r-c*t]
    B.quad(p(0,0),p(.292,0),p(.292,.046),p(.092,.039),cream)
  }
  panel(.064,0,2.312,4.014,.083,oak)
  panel(.064,0,2.257,4.011,.031,walnut)
  B.rod([x-.155,3.357,z-.204],[x-.176,3.357,z-.204],.025,brass)
}
