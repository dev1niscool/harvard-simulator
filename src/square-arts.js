// Street-side details at Harvard's literary and performing arts buildings.
// Cambridge 3D supplies the roof and backing walls. See research/square-arts.md
// for the distinction between the Advocate's end and side elevations.
import {createElevationBatch,elevationFrame} from './house-upgrades.js'

const pi=Math.PI,ivory=0xeee6d5,stone=0xd5c9b4,shade=0xa99987,iron=0x282928
const charcoal=0x393832,bronze=0x97714c,brass=0xca9f5f,red=0x952735
const room='solid-beren-room',glazing='solid-glass',sides=[-1,1]
const root=new URL('../assets/crimson-office/',import.meta.url)

function tools(B,f){
  const p=(x,y,z)=>f.at(x,y,z)
  function box(x,y,z,w,h,d,c,close=false){
    B.block(f,x,y,z,w,h,d,c)
    if(close)B.quad('solid',c,p(x-w/2,y,z-d/2),p(x+w/2,y,z-d/2),p(x+w/2,y,z+d/2),p(x-w/2,y,z+d/2))
  }
  const face=(x,y,z,w,h,c,m='solid')=>B.panel(f,m,x,y,z,w,h,c)
  const quad=(a,b,c,d,color)=>B.quad('solid',color,p(...a),p(...b),p(...c),p(...d))
  function rail(a,b,r,c,n=5){
    const v=b.map((u,i)=>u-a[i]),l=Math.hypot(...v),k=Math.hypot(v[0],v[1])
    const h=k?[-v[1]/k,v[0]/k,0]:[1,0,0]
    const up=h.map((_,i)=>(v[(i+1)%3]*h[(i+2)%3]-v[(i+2)%3]*h[(i+1)%3])/l)
    const edge=(q,t)=>q.map((d,j)=>d+r*(Math.cos(t*2*pi/n)*h[j]+Math.sin(t*2*pi/n)*up[j]))
    for(let i=0;i<n;i++)quad(edge(a,i),edge(b,i),edge(b,i+1),edge(a,i+1),c)
  }
  function ring(x,y,z,r,w,c,n=24,from=0,to=2*pi){
    const at=(i,R)=>[x+R*Math.cos(from+(to-from)*i/n),y+R*Math.sin(from+(to-from)*i/n),z]
    for(let i=0;i<n;i++)quad(at(i,r),at(i+1,r),at(i+1,r-w),at(i,r-w),c)
  }
  return {box,face,rail,quad,ring,p}
}

// Small hand-cut inscription alphabet. Every bar stands on the lintel.
const letters={
 A:[14,17,17,31,17,17,17],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],H:[17,17,17,31,17,17,17],
 I:[14,4,4,4,4,4,14],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
 T:[31,4,4,4,4,4,4],V:[17,17,17,17,17,10,4]
}
function title(t,word,x,y,d,w,h,c){
  const u=w/(word.length*6-1),v=h/7
  for(const [j,l] of [...word].entries()){
    if(l===' ')continue
    for(const [i,row] of letters[l].entries()){
      for(const m of row.toString(2).padStart(5,'0').matchAll(/1+/g))
        t.face(x-w/2+u*(j*6+m.index+m[0].length/2),y+(6-i)*v,d,u*m[0].length,v,c)
    }
  }
}

function sash(t,x,y,w,h,d,paint,cols,rows){
  const {face,box}=t
  face(x,y,d,w,h,0x626461,room)
  for(const s of sides){
    box(x+s*(w/2-.028),y,d+.058,.057,h,.112,paint)
    box(x,s<0?y:y+h-.059,d+.054,w,.059,.106,paint,true)
    box(x+s*(w/2-.067),y+.054,d+.039,.023,h-.108,.059,paint)
  }
  box(x,y-.066,d+.104,w+.143,.077,.21,paint,true)
  for(let i=1;i<rows;i++){
    const mid=i*2===rows,H=mid?.054:.017
    box(x,y+h*i/rows-H*.5,d+(mid?.045:.021),w-.09,H,mid?.075:.027,paint)
  }
  for(let i=1;i<cols;i++)box(x+w*(i/cols-.5),y+.056,d+.022,.019,h-.11,.034,paint)
}
function bike(t,x,z,paint){
  const {rail,ring,box}=t
  const axle=.424,w=.322
  for(const s of sides){
    const u=x+s*.537
    ring(u,axle,z,w,.038,0x252322,28)
    ring(u,axle,z,w-.028,.009,0xb3ada3,28)
    for(let j=0;j<8;j++){
      const a=j*pi/8,dx=.295*Math.cos(a),dy=.295*Math.sin(a)
      rail([u-dx,axle-dy,z],[u+dx,axle+dy,z],.0034,0xb6b5b0,3)
    }
    rail([u,axle,z-.073],[u,axle,z+.073],.027,iron)
  }
  const rear=[x-.537,axle,z+.047],seat=[x-.205,.851,z+.046],crank=[x-.102,.393,z+.047]
  const fork=[x+.421,.869,z+.045],front=[x+.537,axle,z+.047]
  for(const [a,b] of [[rear,seat],[seat,crank],[crank,rear],[seat,fork],[crank,fork],[fork,front]])rail(a,b,.021,paint)
  ring(crank[0],crank[1],z+.073,.091,.022,iron,16)
  rail([x-.244,1.011,z+.041],crank,.015,iron)
  box(x-.236,1.001,z+.044,.215,.052,.147,iron,true)
  rail(fork,[x+.435,1.062,z+.046],.021,iron)
  rail([x+.435,1.059,z-.176],[x+.435,1.059,z+.274],.018,iron)
  for(const s of sides)rail([x+.435,1.059,z+.046+.227*s],[x+.322,1.045,z+.046+.227*s],.023,iron)
}

// The 405-2 corner photograph shows the narrow front gable of the
// Advocate just beyond the brick house. The view in 405-22 is across
// the parking bays, showing eight windows under a long eave.
function advocate(B){
  const front=elevationFrame(-287.89,-58.655,-.511,.859),t=tools(B,front)
  const {box,face,rail,ring,p,quad}=t
  const lead=0x333933,cream=0xe8e5dc,pale=0xd3d3cc
  const corner=front.at(3.666,0,.186)
  const side=elevationFrame(corner[0],corner[2],front.nz,-front.nx),g=tools(B,side)
  // Lapped boards end at the actual sash reveals. The flat face of each
  // board slopes out over a narrower shadow line below.
  function siding(T,a,b,depth,holes){
    T.box((a+b)/2,.014,depth-.069,b-a,.226,.193,0x817974)
    const segments=40
    for(let i=0;i<segments;i++){
      const low=.22+i*.146,high=low+.146
      function board(l,r){
        if(l+.002>=r)return
        T.quad([l,low,depth+.024],[r,low,depth+.024],[r,high,depth],[l,high,depth],i%7?cream:0xdfdfd9)
        T.quad([l,low,depth+.024],[r,low,depth+.024],[r,low,depth-.011],[l,low,depth-.011],0x9e9a88)
      }
      let from=a
      for(const [x,y,w,h] of holes.filter(o=>low>=o[1]-.002&&high<=o[1]+o[3]+.002).sort((u,v)=>u[0]-v[0])){
        board(from,x-w/2)
        from=x+w/2
      }
      board(from,b)
    }
    for(const x of [a+.096,b-.096]){
      T.box(x,.207,depth,.211,5.911,.134,pale)
      T.box(x,.207,depth+.062,.127,5.897,.069,cream)
    }
    for(const [y,h,d,c] of [[5.968,.117,.178,pale],[6.061,.103,.262,cream],[6.164,.071,.309,0x67635e]])
      T.box((a+b)/2,y,depth+.038,b-a+.15,h,d,c,true)
  }
  const upper=3.14,windows=[]
  for(const x of [-2.194,2.194]){
    windows.push([x,.804,1.044,1.752],[x,upper,1.225,2.19])
  }
  const middle=1.54
  siding(t,-3.691,3.697,.175,[...windows,[0,.22,1.548,2.482],[0,upper,middle,2.19]])
  for(const [x,y,w,h] of windows)sash(t,x,y,w,h,.103,lead,3,y===upper?8:6)
  // A round-headed divided light over the dark entrance.
  sash(t,0,upper,middle,2.19,.117,lead,4,7)
  ring(0,5.33,.214,.791,.785,0x505b5e,26,0,pi)
  ring(0,5.33,.226,.79,.085,lead,26,0,pi)
  for(let i=-1;i<=1;i++){
    const x=i*.356
    box(x,5.322,.229,.023,Math.sqrt(.732**2-x*x),.03,lead)
  }
  for(const dy of [.228,.454])box(0,5.317+dy,.23,2*Math.sqrt(.706**2-dy*dy),.027,.035,lead)
  box(0,2.778,.259,1.704,.175,.273,lead,true)
  box(0,2.948,.3,1.78,.106,.389,lead,true)
  box(0,.18,.13,1.594,2.627,.077,iron)
  for(const s of sides){
    box(s*.718,.18,.197,.152,2.624,.112,lead)
    for(const [y,h] of [[.417,.871],[1.447,1.109]]){
      box(s*.32,y,.19,.561,h,.074,0x1e2120)
      box(s*.32,y+.058,.242,.45,h-.115,.054,lead)
    }
    rail([s*.068,1.148,.251],[s*.068,1.371,.251],.023,brass,7)
    box(s*1.068,2.31,.255,.155,.248,.098,bronze)
    box(s*1.068,2.445,.323,.11,.191,.126,0xf5d18c,true)
  }
  for(const [y,d,w] of [[.066,.53,1.966],[.162,.361,1.866]])box(0,y,d,w,.102,.49,0x9e5640)
  title(t,'ADVOCATE',0,2.811,.409,1.03,.098,brass)
  B.tri('solid',cream,[p(-3.669,6.202,.201),p(3.669,6.202,.201),p(0,8.269,.201)])
  for(const s of sides){
    rail([0,8.232,.234],[s*3.683,6.175,.234],.101,pale,4)
    rail([0,8.271,.258],[s*3.751,6.177,.258],.057,cream,4)
    quad([0,8.271,.235],[s*3.694,6.191,.235],[s*3.694,6.191,-.111],[0,8.271,-.111],0x575451)
  }
  // The white relief in the pediment reads as a shallow circular rosette.
  ring(0,7.002,.224,.47,.088,pale,32)
  ring(0,7.002,.245,.408,.027,0xaaa499,32)
  for(let j=0;j<12;j++){
    const a=j*pi/6,b=a+pi/12
    B.tri('solid',j%2?ivory:0xbcb8ad,[p(0,7.002,.237),p(.349*Math.cos(a),7.002+.349*Math.sin(a),.244),
      p(.353*Math.cos(b),7.002+.353*Math.sin(b),.244)])
  }
  const sideWindows=[]
  for(const u of [1.534,3.718,6.071,8.599])for(const h of [.804,3.722])sideWindows.push([u,h,1.071,1.752])
  siding(g,.01,10.193,.155,sideWindows)
  for(const [x,y,w,h] of sideWindows)sash(g,x,y,w,h,.087,lead,2,4)
  g.box(5.083,6.049,.276,10.329,.112,.113,0xb5b6ae)
  for(const x of [.251,9.93])g.rail([x,.237,.254],[x,6.119,.254],.051,0xcdd0c8,8)
  for(const [u,d] of [[.679,1.38],[1.672,1.38]]){
    g.rail([u,.099,d],[u,.98,d],.037,iron)
    g.rail([u,.969,d],[u,.969,d+.502],.034,iron)
    g.rail([u,.969,d+.502],[u,.099,d+.502],.037,iron)
  }
  bike(g,1.16,1.62,0x384253)
  // Brick chimney and cap follow the projecting stack on the west flank.
  for(const d of [-4.008,-3.206])box(-3.424,6.37,d,.892,2.706,.27,0x834a39)
  box(-3.417,9.036,-3.596,1.13,.107,1.311,0x765443,true)
  box(-3.42,9.125,-3.596,1.046,.093,1.205,0x8a6957,true)
}

function farkas(B){
  const axis=elevationFrame(-94.055,-174.39,-.914,-.406)
  const [x,,z]=axis.at(-7.528,0)
  const f=elevationFrame(x,z,-.914,-.406)
  const t=tools(B,f),{box,face,ring,p,rail,quad}=t
  const brick=[0x9b4f3d,0x884637,0x9b5544,0x874537,0x975043],ash=0x614e42
  // Use the original reveal positions. The upper openings are six
  // double-hung sashes paired over three wide, tripartite lower bays.
  for(const [l,r] of [[6,11],[17,22],[32,38],[43,49],[60,66],[71,77]]){
    const w=(r-l)*.17824,u=(r+l)*.08912
    sash(t,u,5.333,w-.109,2.081,-.109,stone,3,6)
    box(u,5.258,.033,w+.052,.068,.171,0x90715c)
    box(u,7.399,.013,w+.052,.067,.104,ash,true)
  }
  for(const [l,r] of [[3,21],[30,49],[58,77]]){
    const w=(r-l)*.17824,u=(r+l)*.08912,R=w/2,y=4.46667-R
    for(const i of [-1,0,1]){
      const a=u+i*w/3
      face(a,1.077,-.107,w/3-.088,y-1.136,0x5a594e,room)
      for(const side of sides){
        box(a+side*(w/6-.053),1.062,-.024,.093,y-1.025,.18,stone)
        box(a+side*(w/6-.103),1.08,-.046,.023,y-1.12,.116,ivory)
      }
    }
    box(u,1.006,.018,w+.103,.119,.315,stone,true)
    box(u,y-.081,.026,w+.062,.134,.296,stone,true)
    box(u,y+.026,.086,w+.087,.051,.179,ivory,true)
    for(const s of sides)ring(u+s*(R-.067),y,.181,.087,.036,shade,12)
    for(let j=0;j<32;j++){
      const v=(i,r,d)=>[u+r*Math.cos(i*pi/32),y+r*Math.sin(i*pi/32),d]
      B.tri(glazing,0x525551,[p(u,y,-.108),p(...v(j,R-.028,-.108)),p(...v(j+1,R-.028,-.108))])
      // Radial mortar joints and separately stepped brick archivolts.
      for(const [inside,outside,d] of [[.006,.124,.129],[.161,.294,.117],[.321,.386,.142]]){
        quad(v(j+.051,R+inside,d),v(j+.051,R+outside,d),v(j+.952,R+outside,d),v(j+.952,R+inside,d),brick[(j+Math.floor(u))%5])
        quad(v(j,R+inside,d),v(j,R+inside,.063),v(j+1,R+inside,.063),v(j+1,R+inside,d),0x66372b)
      }
    }
    for(let k=1;k<10;k++){
      const dx=(k/10-.5)*(w-.095)
      box(u+dx,y+.053,-.036,.026,Math.sqrt((R-.042)**2-dx*dx)-.051,.066,stone)
    }
    for(let i=1;i<=3;i++){
      const a=R*i/4
      box(u,y+a,-.034,2*Math.sqrt((R-.047)**2-a*a),.028,.06,stone)
    }
  }
  for(const u of [.37,4.57,9.38,14.33]){
    ring(u,4.707,.14,.324,.082,0x784538,24)
    for(let j=0;j<20;j++){
      const a=pi*j/10,b=a+.293
      const v=(h,r)=>[u+r*Math.cos(h),4.707+r*Math.sin(h),.157]
      quad(v(a,.236),v(b,.236),v(b,.321),v(a,.321),brick[j%5])
    }
  }
  // A deep eave leaves the band of vertical modillions below in shadow.
  for(const [y,h,d,c] of [[10.963,.102,.29,shade],[11.254,.127,.68,stone],[11.369,.082,.746,ivory],[11.449,.055,.781,0x70685b]])
    box(7.53,y,d/2-.038,15.44,h,d,c,true)
  for(let j=0;j<29;j++){
    const u=.248+j*.517
    box(u,11.075,.329,.089,.193,.459,stone,true)
    box(u,11.026,.176,.14,.064,.278,shade,true)
  }
  // Exposed eastern return. A narrow ribbon of metal and glass occupies
  // the joint between the old auditorium and the larger stagehouse.
  const corner=f.at(15.06,0,0),s=elevationFrame(corner[0],corner[2],f.nz,-f.nx)
  const right=tools(B,s)
  for(const [h,d,c] of [[10.218,.159,stone],[11.281,.353,ivory],[11.413,.415,shade]]){
    right.box(3.019,h,d/2,6.077,.125,d,c,true)
  }
  for(let j=0;j<3;j++){
    right.face(1.694+j*.801,5.318,.071,.76,5.815,0x687677,glazing)
    right.box(1.321+j*.801,5.277,.109,.049,5.82,.11,0x494d50)
  }
  for(const h of [5.325,8.655,11.029])right.box(2.503,h,.108,2.41,.071,.149,iron)
  // South portico on Holyoke Street, and the return to the left of the arches.
  for(const [u,scale] of [[16.437,1],[-1.339,.904]]){
    const w=2.786*scale
    const lintel=0xe7ddcf
    box(u,.267,-.431,w-.141,4.031,.121,0x402e24)
    for(const s of sides){
      const a=u+s*.566*scale
      face(a,.461,-.315,1.036*scale,2.89,0x4f5151,glazing)
      box(u+s*1.151*scale,.343,-.076,.154,3.618,.827,ash)
      box(u+s*1.145*scale,.462,.242,.181,3.578,.237,ivory)
      for(const y of [.481,3.758,3.91])box(u+s*1.145*scale,y,.244,.318,.119,.328,stone,true)
      for(let j=-2;j<=2;j++)box(u+s*1.145*scale+j*.032,.736,.362,.013,2.991,.031,stone)
      box(a,.437,-.217,.074,2.82,.136,0x71645a)
      box(u+s*.13,.919,-.204,.066,.535,.037,brass)
      box(u+s*1.129*scale,.063,.31,.427,.392,.601,brick[2],true)
    }
    for(const h of [.401,1.234,2.722,3.272])box(u,h,-.237,w-.329,.081,.116,0x64594c,true)
    box(u,3.368,-.134,w-.189,.548,.743,0x513d31,true)
    box(u,3.978,.02,w,.47,.921,lintel,true)
    for(const [y,h,d,c] of [[4.393,.117,.559,shade],[4.507,.103,.632,ivory],[4.591,.129,.691,stone],[4.717,.061,.72,ivory]])
      box(u,y,d-.386,w+.131,h,.786,c,true)
    for(let i=-7;i<=7;i++){
      const a=u+i*w/16
      box(a,4.762,.245,.057,.53,.068,stone)
      for(const h of [4.819,5.123])box(a,h,.245,.092,.076,.094,ivory)
    }
    box(u,5.235,.219,w+.149,.092,.252,ivory,true)
    for(const s of sides)box(u+s*(w/2-.046),4.708,.217,.238,.579,.248,stone)
    for(let j=0;j<3;j++)box(u,.075+j*.096,.461-.244*j,w-.379,.096,.349,0xb7ab9e)
    box(u,3.139,.083,.289,.417,.249,bronze,true)
    box(u,3.176,.103,.209,.332,.267,0xffce73,true)
    box(u,3.552,.086,.038,.435,.039,iron)
    for(const dx of [-.126,.126])box(u+dx,3.144,.242,.025,.406,.037,iron)
  }
  title(t,'FARKAS HALL',16.437,4.132,.492,1.6,.151,charcoal)
  // Historic theatre poster case beside the main entrance.
  box(14.344,.169,.198,.904,1.474,.132,0x292a2e,true)
  face(14.344,.251,.272,.792,1.317,0x662b37)
  title(t,'FARKAS',14.344,1.431,.282,.605,.072,ivory)
  for(const a of [1.157,1.187,1.317,.42,.383,.342])face(14.344,a,.281,.582,.011,stone)
  for(const s of sides){
    ring(14.344+s*.134,.815,.279,.209,.044,0xdcb97e,18,pi,2*pi)
    box(14.344+s*.216,.934,.279,.039,.168,.012,stone)
  }
  // Steel bracket supporting the old angled fixture above the right pier.
  rail([14.39,5.291,.017],[14.39,5.79,.824],.03,iron)
  rail([14.39,5.79,.824],[14.39,5.931,.115],.025,iron)
}

// Add the smaller clues visible against the existing quoined masonry,
// from the passage lights over the door to bicycles on the angled fence.
function crimson(B){
  const f=elevationFrame(34.895,-129.06,-14.70,-5.01),t=tools(B,f)
  const {rail,box,face,ring,quad}=t
  bike(t,2.967,2.176,0x879086)
  bike(t,4.558,2.204,0x52353b)
  // Thin rods flank the granite treads and follow their stepped nosings.
  for(const u of [-1.662,1.662]){
    for(const d of [.69,1.41,2.268]){
      const y=1.187-.154*d
      rail([u,.141,d],[u,y,d],.018,iron)
      ring(u,y,d+.018,.03,.029,iron,9)
    }
    rail([u,1.088,.64],[u,.838,2.279],.024,iron,7)
    rail([u,1.126,.424],[u,1.088,.64],.024,iron,7)
  }
  // Front door. A continuous brass mail slot and bevels meet the existing
  // stile-and-rail geometry. A warm ceiling shows through all four lights.
  for(const x of [-.36,-.12,.12,.36]){
    face(x,2.443,-.077,.207,.226,0xe4c08e,'solid-theatre-light')
    face(x,2.599,-.069,.211,.029,0x765738)
  }
  box(0,.721,.074,.417,.085,.032,brass,true)
  box(0,.759,.094,.361,.017,.016,iron)
  box(-1.464,1.477,.477,.212,.331,.092,bronze,true)
  for(let i=0;i<6;i++)face(-1.464,1.541+i*.033,.524,.147,.009,iron)
  for(let i=0;i<6;i++)face(0,3.292+.025*i,.433,1.833-i*.103,.009,shade)
  // Hand-forged finials and stone gutters.
  for(const side of sides){
    for(const x of [2.025,3.22,4.417,5.615,6.814,7.67]){
      const u=x*side
      box(u,.111,2.049,.039,.582,.038,iron)
      ring(u,.715,2.072,.044,.043,iron,10)
    }
    for(const y of [1.307,3.04,5.887,6.534]){
      rail([side*7.038,y,.124],[side*7.038,y+.065,.124],.076,0x605549,9)
    }
    for(let i=0;i<19;i++)box(side*(2.177+i*.288),6.734,.117,.094,.111,.131,ivory,true)
  }
  // Climbing rose beside the south bank of privet.
  for(let j=0;j<9;j++){
    const u=5.39+.47*Math.sin(j*5.3),z=.828+.271*Math.cos(j*1.67)
    const y=1.271+.341*Math.sin(j*1.31)+.291*Math.cos(j*4.87)
    rail([5.29,.225,.718],[u,y,z],.012,0x3f542c)
    for(let i=1;i<9;i++){
      const R=i*.102,U=u-.102*Math.cos(i*1.32),Z=z+.114*Math.sin(i*1.65)
      const q=[U,y-R,Z],s=i%2?-.097:.109
      quad(q,[U+s*.56,y-R+.071,Z-.102],[U+s,y-R+.094,Z-.069],[U+s*.82,y-R+.031,Z+.027],i%3?0x4b692d:0x72904a)
    }
    ring(u,y,z+.019,.048,.047,j%2?red:0xc64441,7)
  }
}

function hasty(B){
  const f=elevationFrame(-203.754,-128.098,.921,.39),t=tools(B,f)
  const {box,rail,ring,face}=t
  // The five small lights are independent of the roof, which is surveyed.
  for(const [x,d] of [[-6.17,-.53],[-3.15,-.44],[-.09,-.43],[2.96,-.46],[6.08,-.57]]){
    sash(t,x,8.84,1.119,1.687,d+.036,ivory,3,6)
    box(x,10.565,d+.134,1.419,.12,.209,stone,true)
  }
  const x=-.138
  for(const s of sides){
    for(const [h,r] of [[.207,.332],[.29,.293],[3.109,.295],[3.203,.348],[3.31,.393]])
      box(x+s*.81,h,.572,r,.096,.376,ivory,true)
    box(x+s*.719,.274,.527,.072,2.909,.292,stone)
    for(let j=-1;j<=1;j++)box(x+s*.814+j*.052,.398,.69,.029,2.641,.028,ivory)
  }
  for(let i=-10;i<=10;i++)box(x+i*.095,3.377,.821,.048,.089,.134,stone,true)
  face(x,.194,.478,1.277,2.471,0x191c1d)
  for(const s of sides)for(const y of [.411,1.516]){
    box(x+s*.292,y,.504,.517,.949,.06,0x434039,true)
    box(x+s*.292,y+.043,.551,.429,.858,.057,0x202627,true)
  }
  for(const u of [-.414,0,.414])face(x+u,2.713,.45,.38,.364,0xd4b180,'solid-theatre-light')
  box(x+.542,1.146,.603,.099,.218,.034,brass)
  ring(x+.542,1.253,.642,.048,.047,bronze,9)
  rail([x-.733,1.688,.782],[x-.908,1.903,.745],.02,bronze)
  box(x-.922,1.417,.75,.116,.296,.139,bronze)
  title(t,'H P',x,3.122,.698,.406,.118,bronze)
  for(const dx of [-1.207,1.207])box(4.601+dx,3.471,1.341,.027,.171,.028,0xc4786b)
}

const models=[
  ['389-9','Farkas Hall',-94.055,-174.39,farkas],
  ['405-22','The Harvard Advocate',-287.89,-58.655,advocate],
  ['401-1','The Harvard Crimson',34.895,-129.06,crimson],
  ['405-9','Hasty Pudding Institute',-203.754,-128.098,hasty]
]

export function addSquareArts(T,scene,world){
  const ids=new Set(world.buildings.map(b=>b.id))
  for(const [id,name,x,z,model] of models){
    if(!ids.has(id))continue
    const title=name+' · street joinery'
    const batch=createElevationBatch(T,scene,root,title)
    batch.setHouse('arts-'+id)
    model(batch)
    batch.finish()
    const group=scene.getObjectByName(title)
    for(const mesh of group.children){
      mesh.userData.noPlayerCollision=true
      if(mesh.name.endsWith('solid-theatre-light')){
        const m=mesh.material
        m.emissive.set(0xffc279)
        mesh.onBeforeRender=()=>{m.emissiveIntensity=scene.userData.dusk?.89:.21}
      }
    }
    // Reuse the surveyed building for collision at every distance. Center
    // the LOD on the pavement without changing survey-space shader inputs.
    const lod=new T.LOD()
    lod.name=name+' · fine street details'
    lod.position.set(x,3,z)
    group.position.copy(lod.position).multiplyScalar(-1)
    lod.addLevel(group,0)
    lod.addLevel(new T.Group(),id==='405-22'?196:137,.09)
    scene.add(lod)
  }
}
