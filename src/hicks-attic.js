// Hicks House, two third-floor common rooms in the gambrel.
// Kirkland's 2004 plan, sheet 3, supplies the room outlines and stair core.
// E. S. Fraser, Proceedings of the Cambridge Historical Society XX, pp.
// 111–112 and 124, describes the plain hearth, boards and new dormers.
// The shelving and furniture arrangements are interpretive.
import {hicksJoinery} from './hicks-upper.js'

const {frame,stacks,windsor,club,writing,lamp,rail}=hicksJoinery
const pi=Math.PI,half=pi/2,level=5.84
const ivory=0xefe8d5,cream=0xe3d8be,shade=0xb9ac92,smoke=0x463730
const oak=0xa46933,edge=0x78421d,walnut=0x503125,brass=0xb38b52,black=0x302421

function windowSeat(B,x,z,angle){
  const {p,box,face,rod,solid}=frame(B,x,z,angle)
  box(0,1.39,.072,1.033,1.526,.112,ivory)
  face(0,1.39,.134,.90,1.39,0x817661)
  for(let i=-1;i<2;i++)for(let j=0;j<6;j++)
    face(i*.287,.823+j*.226,.144,.285,.227,[0xb8c5a4,0xc6d3b5,0xcedbce,0xd9e3eb,0xdde8ef,0xe6eff7][j],'glass')
  for(let i=0;i<=6;i++)box(0,.711+i*.226,.162,.899,i===3?.052:i%3===0?.044:.015,.034,ivory)
  for(const u of [-.446,-.143,.143,.446])box(u,1.386,.162,Math.abs(u)>.4?.031:.017,1.391,.041,ivory)
  box(0,1.389,.201,.08,.021,.054,brass,'metal')
  box(0,.681,.14,1.09,.05,.284,ivory)
  box(0,2.15,.156,1.07,.08,.179,cream)
  box(0,2.031,.204,.932,.16,.059,0xe1d8c4,'rug')
  box(0,.253,.249,.995,.46,.451,ivory)
  box(0,.487,.258,1.052,.053,.466,oak)
  box(0,.545,.26,.919,.072,.385,0x5d7769,'rug')
  solid(0,.268,.25,.991,.535,.446)
  for(const s of [-1,1]){
    box(s*.232,.243,.481,.403,.297,.027,shade)
    box(s*.232,.243,.499,.354,.256,.021,cream)
    B.ball(...p(s*.232,.333,.52),.016,.016,.019,brass,'metal')
  }
  rod([.422,2.11,.249],[.422,1.778,.249],.006,shade)
  B.light(...p(0,1.714,.574),3.81,1.097,0xe3ecff)
}

function fabric(B){
  const {p,box,solid}=frame(B,0,0)
  function slab(x,X,z,Z){
    const w=X-x,d=Z-z
    box((x+X)/2,-.049,(z+Z)/2,w,.098,d,0x795135)
    solid((x+X)/2,-.049,(z+Z)/2,w,.098,d)
    const n=Math.ceil(d/.191)
    for(let j=0;j<n;j++){
      const v=z+d*j/n
      B.quad(p(x,.002,v),p(X,.002,v),p(X,.002,v+d/n-.003),p(x,.002,v+d/n-.003),
        [0xb78a5c,0xb78650,0xb47943,0xb88354,0xb68454][j%5],'wood')
    }
  }
  slab(.23,4.6,.34,5.245);slab(7.2,11.64,.34,5.245)
  slab(4.6,7.2,.34,1.30);slab(4.6,7.2,3.36,5.245)
  // Low knee walls, horizontal boarding below the chair rail and a flat
  // plaster ceiling beneath the short upper slopes of the gambrel.
  function plaster(a,b,c,d){
    B.quad(a,b,c,d,0xf6f0e1,'plaster')
    B.barrier(a,b,c,d)
  }
  const L=.23,R=11.64
  plaster(p(L,2.728,1.447),p(R,2.728,1.447),p(R,2.728,4.274),p(L,2.728,4.274))
  for(const x of [.285,11.585]){
    box(x,1.352,2.799,.097,2.73,4.899,0xebe4d3,'plaster')
    solid(x,1.352,2.799,.097,2.73,4.899)
  }
  function knee(l,r,rear){
    const z=rear?5.208:.392,top=rear?4.274:1.447,dir=rear?-1:1
    box((l+r)/2,.666,z,r-l,1.342,.073,0xd7cfb9)
    solid((l+r)/2,.666,z,r-l,1.342,.073)
    for(let j=0;j<6;j++)box((l+r)/2,.094+.156*j,z+dir*.046,r-l,.151,.035,ivory)
    box((l+r)/2,.961,z+dir*.06,r-l,.053,.074,shade)
    plaster(p(l,1.331,z),p(r,1.331,z),p(r,2.728,top),p(l,2.728,top))
    box((l+r)/2,2.70,top,r-l,.053,.094,ivory)
  }
  knee(L,R,false)
  let end=L
  for(const x of [1.39,3.548,10.394]){
    const l=x-.578,r=x+.578
    knee(end,l,true);end=r
    for(const s of [l,r]){
      B.quad(p(s,1.326,5.809),p(s,1.326,5.208),p(s,2.728,4.274),p(s,2.728,5.809),ivory,'plaster')
      box(s,.668,5.52,.034,1.338,.618,ivory)
      solid(s,1.171,5.52,.034,2.342,.618)
      box(s,1.946,5.803,.081,1.589,.132,cream)
    }
    box(x,1.363,5.808,1.166,2.73,.077,cream,'plaster')
    solid(x,1.363,5.808,1.166,2.73,.077)
    slab(l,r,5.245,5.824)
    windowSeat(B,x,5.808,pi)
    // The inner cheeks and lintel return through the pitched ceiling.
    plaster(p(l,2.728,4.274),p(r,2.728,4.274),p(r,2.728,5.809),p(l,2.728,5.809))
  }
  knee(end,R,true)
  windowSeat(B,.305,2.821,half)
  windowSeat(B,11.559,2.821,-half)
  for(const x of [.923,3.052,4.585,7.215,8.87,10.978]){
    box(x,2.683,2.86,.093,.101,2.835,ivory)
    B.beam(p(x,1.318,.42),p(x,2.67,1.463),.086,.069,ivory)
  }
  // A guard across the front of the stair, and a gallery at the back.
  rail(B,4.60,1.30,7.20,1.30)
  rail(B,4.60,3.36,7.20,3.36)
  rail(B,4.60,1.30,4.60,2.33)
  rail(B,7.20,1.30,7.20,3.36)
  for(const x of [4.60,7.20]){
    const a=x===4.60?2.315:3.347
    box(x,1.361,(.39+a)/2,.12,2.723,a-.39,0xe1d6bf,'plaster')
    solid(x,1.361,(.39+a)/2,.12,2.723,a-.39)
    box(x,1.185,5.045,.125,2.37,.335,cream)
    solid(x,1.185,5.045,.125,2.37,.335)
    box(x,2.448,4.187,.13,.557,1.583,ivory)
    solid(x,2.448,4.187,.13,.557,1.583)
    for(const sign of [-1,1])box(x,1.097,4.187+sign*.675,.168,2.194,.085,ivory)
    box(x,2.147,4.187,.195,.097,1.486,cream)
  }
  box(4.6,2.441,2.804,.121,.569,1.137,cream)
  solid(4.6,2.441,2.804,.121,.569,1.137)
  box(4.6,1.059,3.376,.118,2.117,.101,ivory)
  // Painted stair soffit fittings frame the low window niche above.
  box(5.9,1.372,.406,2.47,2.723,.079,cream)
  for(const [x,z] of [[2.54,2.708],[5.96,2.694],[9.346,2.702]]){
    B.rod(p(x,2.574,z),p(x,2.74,z),.097,brass,'metal',.142,12)
    B.ball(...p(x,2.539,z),.154,.078,.154,0xffe2a6,'emit')
    B.light(...p(x,2.269,z),4.55,1.301,0xffebbd)
  }
}

// The plain moulding and broad single overpanel, without a mantel shelf,
// follow Fraser's description of the room before conversion to a library.
function chimney(B){
  const f=frame(B,4.524,1.748,-half)
  const {box,face,solid}=f
  solid(0,1.206,.123,1.073,2.403,.286)
  box(0,1.33,.134,1.091,2.647,.244,0xc8b898)
  for(let j=-4;j<=4;j++)box(j*.121,1.335,.259,.114,2.604,.027,0xe1dac8)
  box(0,.026,.383,1.124,.046,.642,0x7f6046,'brick')
  face(0,.429,.277,.79,.786,0x694432,'brick')
  face(0,.376,.28,.64,.651,0x231d1c)
  for(const s of [-1,1]){
    box(s*.434,.463,.292,.08,.887,.071,ivory)
    box(s*.379,.435,.312,.025,.812,.032,shade)
    box(s*.453,1.52,.297,.054,1.071,.056,ivory)
    box(s*.246,.118,.391,.038,.183,.183,black,'metal')
  }
  for(const y of [.877,1.035,2.017])box(0,y,.301,.961,.072,.064,ivory)
  for(const y of [1.077,1.977])box(0,y,.302,.862,.024,.043,shade)
  box(0,.208,.387,.61,.031,.182,black,'metal')
  for(let i=-3;i<=3;i++)box(i*.083,.254,.476,.013,.106,.027,black,'metal')
}

// Short incised strokes on a honey-coloured trestle table, drawn from the
// legible initials and dates in Rose Lincoln's November 2015 detail.
// https://news.harvard.edu/wp-content/uploads/2015/11/112815_libraries_0011_922.jpg
function oakTable(B,random){
  const f=frame(B,2.192,2.889),{box,solid,p}=f
  solid(0,.395,0,1.817,.773,.953)
  box(0,.74,0,1.82,.058,.96,edge)
  for(let j=0;j<4;j++)box(0,.771,(j-1.5)*.238,1.816,.018,.236,j%2?0xc9883f:0xc38035)
  for(const s of [-1,1]){
    box(s*.674,.096,0,.118,.11,.783,walnut)
    box(s*.674,.39,0,.118,.574,.173,edge)
    box(s*.674,.656,0,.141,.124,.759,edge)
    for(const sign of [-1,1])B.beam(p(s*.674,.285,.078*sign),p(s*.674,.627,.315*sign),.066,.058,oak)
  }
  box(0,.259,0,1.541,.089,.08,walnut)
  function line(x,z,X,Z,r=.0011,col=0x644327,y=.782){
    const dx=X-x,dz=Z-z,q=r/(Math.hypot(dx,dz)||1),h=-dz*q,v=dx*q
    B.quad(p(x+h,y,z+v),p(x-h,y,z-v),p(X-h,y,Z-v),p(X+h,y,Z+v),col)
  }
  // Tiny nicks in many orientations break up the finish outside the initials.
  for(let i=0;i<240;i++){
    const x=(random()-.5)*1.702,z=(random()-.5)*.851
    if(Math.abs(x)<.174&&z>.051)continue
    const d=random()*.068,a=random()*pi
    line(x,z,x+d*Math.cos(a),z+d*Math.sin(a),.0006+random()*.001,
      [0x895829,0xe7ac68,0x915629,0x734427][i%4],.7815)
  }
  const paths={
    A:['062046','1333'],D:['06003041453606'],E:['40000646','0323'],G:['41301001051636454323'],K:['0006','400346'],
    L:['000646'],P:['06003041423303'],R:['06003041423303','2346'],S:['400003434606'],
    M:['0600234046'],V:['002646'],J:['00404606'],H:['0006','4046','0343'],
    T:['0040','2026'],'+':['0343','2125'],'.':['2625'],
    0:['0040460600'],1:['102026','1636'],2:['01103041420646'],3:['00404606','2343'],
    8:['103041421304051636454423020110'],9:['423313020110304142352616']
  }
  function cut(x,z,a,size,str,col=0x4b341f){
    const at=(u,v)=>[x+size*(u*Math.cos(a)-v*Math.sin(a)),z+size*(u*Math.sin(a)+v*Math.cos(a))]
    for(const [j,k] of Array.from(str).entries())for(const path of paths[k]||[]){
      for(let t=2;t<path.length;t+=2){
        const u=+path[t-2]+j*6,v=+path[t-1],U=+path[t]+j*6,V=+path[t+1]
        line(...at(u,v),...at(U,V),.0018,col,.783)
      }
    }
  }
  const cx=-.135,cz=.145
  for(const [a,b,c,d] of [[0,0,.213,-.078],[.213,-.078,.292,.134],[.292,.134,.076,.211],[.076,.211,0,0]])
    line(cx+a,cz+b,cx+c,cz+d,.0018,0x492c22,.784)
  cut(-.113,.154,-.347,.0044,'D.A.R.R.')
  cut(-.019,.175,-.347,.0055,'+')
  cut(-.081,.231,-.347,.00415,'K.E.L.G.')
  cut(-.002,.277,-.347,.0062,'82')
  cut(.203,.273,.076,.0066,'1999')
  for(const [x,z,a,s] of [[-.66,.31,.46,'PLS'],[-.728,-.26,-.211,'H 82'],[-.35,-.133,.764,'J.M.'],[.369,-.02,-1.052,'AL'],[.471,.364,-.039,'1998'],[-.608,.367,-.448,'RR']])
    cut(x,z,a,.0041,s,0x653c23)
  // A loose book, two notebooks and a pencil along the far edge.
  for(const [x,v] of [[.567,-.245],[-.54,-.295]]){
    box(x,.794,v,.224,.025,.305,0x662c29)
    box(x,.808,v,.205,.021,.285,ivory,'plain')
    box(x,.824,v,.224,.012,.305,0x284f49)
  }
  box(.562,.84,-.249,.19,.023,.26,0x795045)
  f.rod([.061,.787,-.255],[.229,.787,-.326],.005,0xeda438)
  f.rod([.229,.787,-.326],[.248,.787,-.335],.005,0xf8cf82,'wood',.001)
}

function rug(B,x,z,w,d,tint){
  const {box,p}=frame(B,x,z)
  box(0,.01,0,w,.012,d,tint,'rug')
  for(const s of [-1,1]){
    box(0,.017,s*(d*.5-.071),w-.11,.001,.037,0xc4a06d,'rug')
    box(s*(w*.5-.071),.017,0,.037,.001,d-.11,0xc4a06d,'rug')
  }
  for(let j=0;j<15;j++)for(const s of [-1,1]){
    const x=(j-7)*(w-.367)/15,z=s*(d*.5-.178)
    B.quad(p(x,.018,z-.058),p(x+.053,.018,z),p(x,.018,z+.058),p(x-.053,.018,z),j%2?0xa16a47:0xe0c293,'rug')
  }
}

export function addHicksAttic(workshop){
  const B=Object.create(workshop)
  B.floorY=level
  let state=1762
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const cases=(x,z,a,w,n)=>stacks(B,random,x,z,a,w,n)
  fabric(B);chimney(B)
  rug(B,2.235,2.91,2.836,2.86,0x843f37)
  rug(B,9.52,2.96,2.725,2.736,0x385550)
  // Low cases fit under the eaves. The taller cases stand on the gable.
  for(const x of [1.08,2.249,3.418,7.922,9.101,10.28])cases(x,.393,0,1.162,3)
  for(const x of [.318,11.472])for(const z of [1.721,3.892])cases(x,z,x<5?half:-half,.942,5)
  cases(2.428,5.209,pi,.845,3)
  cases(8.747,5.209,pi,1.729,3)
  cases(7.2,2.291,half,1.698,6)
  const f=frame(B,7.2,2.291,half)
  f.text(0,2.322,.182,1.475,.135,'HISTORICAL THEORY',ivory,walnut)
  oakTable(B,random)
  windsor(B,1.908,2.211,.11);windsor(B,2.654,3.57,pi+.135)
  lamp(B,.801,3.793)
  writing(B,9.814,2.375,0,1.544,.748)
  windsor(B,9.731,3.002,pi-.073)
  club(B,10.558,4.144,-1.852)
  lamp(B,10.978,3.553)
  B.light(...f.p(.22,1.948,.659),3.126,.958,0xffe2a8)
}
