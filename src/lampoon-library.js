// The narthex. David L. Ryan's photograph in Renée Loth, Boston Globe,
// 27 April 2023, shows the ceiling books, trophy ledge, three casements,
// desk and mismatched chairs. The volumes and objects here are original
// geometry. This is a visual reconstruction, not an inventory of the library.
// Cross-checked against moving views in research/walkthroughs.md.
import {mapChest,folios,cup as visitingCup,shelfToy,oval} from './lampoon-collections.js'

const pi=Math.PI,X=13.15,Y=1.40,Z=-.805,radius=2.055
const mahogany=0x472a21,dark=0x2e1e1a,edge=0x6d412e,oak=0x865039,brass=0xd6a456
const paper=0xe6d5ac,ivory=0xebe6d4,red=0x983338
const covers=[0x933c32,0x743037,0x9c4f45,0x43574e,0x484863,0x354253,0x47332b,
  0xb4844f,0x834834,0x293c42,0x6e3e29,0x667467,0xc9aa79,0x7d2f2e,0x2c384f]
const polar=(a,y,r)=>[X+r*Math.cos(a),Y+y,Z+r*Math.sin(a)]
const start=.55-pi,arc=(2*pi-.72)/14

// Positive u runs to the reader's right, r toward the outer wall.
function bay(B,a){
  const c=Math.cos(a),s=Math.sin(a),yaw=-pi/2-a
  const p=(u,h,r)=>[X+c*r-s*u,Y+h,Z+s*r+c*u]
  function box(x,y,z,w,h,d,color=mahogany,finish='wood'){
    B.box(...p(x,y,z),w,h,d,color,finish,yaw)
  }
  const solid=(x,y,z,w,h,d)=>B.solid(...p(x,y,z),w,h,d,yaw)
  const rod=(from,to,r,col,finish='wood',r2=r,n=6)=>B.rod(p(...from),p(...to),r,col,finish,r2,n)
  const face=(x,y,z,w,h,col,finish='plain')=>{
    B.quad(p(x-w/2,y-h/2,z),p(x+w/2,y-h/2,z),p(x+w/2,y+h/2,z),p(x-w/2,y+h/2,z),col,finish)
  }
  return {box,p,solid,rod,face}
}

// The spines are shallow faceted bindings rather than a repeated book
// texture. Give the top page block and both leather edges their own relief.
function shelve(B,f,rand,x0,width,y,r,h,annuals=false){
  const n=Math.max(4,Math.round(width/(annuals?.043:.038)))
  const slope=annuals?0:(rand()-.5)*.081
  const loose=rand()<.59?Math.floor(rand()*6)+1:0
  const total=width-Math.abs(slope)
  let x=x0+Math.max(0,-slope)
  for(let i=0;i<n;i++){
    const remain=total+x0+Math.max(0,-slope)-x
    const pitch=i===n-1?remain:remain/(n-i)*(annuals?.96+.08*rand():.55+.80*rand())
    const w=pitch-.002
    const height=h*(annuals?.97+.029*rand():.62+.36*rand())
    const v=r+(annuals?.008:.048)*rand()
    const cover=annuals?[0x7d272c,0x91292f,0x8c2830][i%3]:covers[Math.floor(rand()*covers.length)]
    const lean=(slope>=0?i<loose:i>=n-loose)?slope:0
    function q(u,t,d){return f.p(x+u+lean*t,y+t*height,v+d)}
    B.quad(q(0,0,0),q(w,0,0),q(w,1,0),q(0,1,0),cover)
    B.quad(q(0,0,.162),q(0,0,0),q(0,1,0),q(0,1,.162),cover)
    B.quad(q(w,0,0),q(w,0,.162),q(w,1,.162),q(w,1,0),cover)
    B.quad(q(0,1,0),q(w,1,0),q(w,1,.162),q(0,1,.162),paper)
    const ink=rand()<.27?0xe6d9ac:brass
    function rule(t,tall,portion,col=ink){
      const l=w*(1-portion)*.5
      B.quad(q(l,t,-.0015),q(w-l,t,-.0015),q(w-l,t+tall,-.0015),q(l,t+tall,-.0015),col)
    }
    if(annuals||rand()<.64){
      rule(.90,.012,.94)
      rule(.72,.033,.68)
      rule(.66,.014,.55)
      rule(.11,.011,.91)
    }else{
      rule(.25,.51,.21)
      rule(.82,.034,.62,paper)
      rule(.11,.027,.46)
    }
    if(annuals){
      rule(.19,.038,.42)
      rule(.55,.011,.81)
      rule(.81,.011,.81)
      rule(.868,.008,.94)
    }
    x+=pitch
  }
}

function stack(f,rand,u,h,r,n){
  for(let i=0;i<n;i++){
    const width=.235+.048*rand(),th=.023+.023*rand(),x=u+(rand()-.5)*.041,z=r+.021*rand()
    const col=covers[Math.floor(rand()*covers.length)]
    f.box(x,h+th/2,z+.083,width,th,.17,col,'plain')
    f.face(x,h+th/2,z-.003,width-.013,th-.008,i%3?paper:0xb39365)
    h+=th+.001
  }
}

function bookcase(B,f,rand,k){
  const {box,solid,face}=f
  const levels=[.083,.449,.797,1.113,1.396,1.685,1.972,2.255]
  solid(0,1.14,1.874,.698,2.28,.336)
  box(0,1.15,1.997,.82,2.30,.054,dark)
  box(0,.044,1.831,.706,.088,.337,dark)
  for(const sign of [-1,1]){
    box(sign*.337,1.155,1.846,.032,2.226,.313,mahogany)
    box(sign*.337,1.155,1.687,.016,2.225,.016,edge)
  }
  for(let j=0;j<levels.length-1;j++){
    if(k===-4&&j===4){folios(B,f);continue}
    if(k===-4&&j===5)continue
    const y=levels[j],height=levels[j+1]-y
    box(0,y,1.844,.662,.027,.307)
    box(0,y+.003,1.687,.66,.012,.018,edge)
    if(j===2&&(k===1||k===-1||k===4)){
      // Piles of bound papers forward of the spines along the window wall.
      for(const x of [-.153,.16])stack(f,rand,x,y+.015,1.669,6)
    }else if(k===-5&&j===5){
      box(.013,y+.141,1.783,.188,.246,.019,dark)
      face(.013,y+.141,1.77,.16,.214,0xcab087)
      face(.013,y+.141,1.767,.144,.198,0x65382d)
      B.ball(...f.p(.016,y+.168,1.741),.039,.049,.017,0xd2a16f)
      B.tri(f.p(-.05,y+.061,1.743),f.p(.069,y+.061,1.743),f.p(.018,y+.143,1.743),0x222127)
      shelve(B,f,rand,-.315,.207,y+.014,1.74,height-.04)
      shelve(B,f,rand,.14,.177,y+.014,1.74,height-.04)
    }else if(j>1&&(k*17+j*5)%4===0&&rand()<.78){
      stack(f,rand,-.15,y+.015,1.71,3+Math.floor(rand()*3))
      if(rand()<.4)stack(f,rand,.15,y+.015,1.717,5)
      else shelve(B,f,rand,.01,.31,y+.014,1.734,height-.033)
    }else shelve(B,f,rand,-.315,.63,y+.014,1.726,height-.037,(j<2&&k!==6)||(j===2&&k<-3))
  }
}

function casement(B,f,j){
  const {box,p,face,solid}=f
  solid(0,1.135,1.918,.71,2.27,.243)
  box(0,1.13,1.997,.811,2.26,.05,ivory,'plaster')
  box(0,1.675,1.962,.758,1.115,.033,mahogany)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      face(s*.158,1.242+j*.169,1.943,.279,.171,[0xcaced8,0xd7ddd9,0xdce1ea,0xe3e6eb,0xe7e7ed,0xe8edf1][j],'glass')
    }
    for(let j=1;j<6;j++)face(s*.158,1.159+j*.169,1.927,.283,.009,0x423b3a)
    box(s*.158,1.669,1.925,.009,1.02,.013,0x453d36)
    box(s*.325,1.661,1.864,.058,1.146,.189)
    box(s*.056,1.626,1.901,.016,.134,.029,0x493123,'metal')
    for(const y of [1.56,1.69])box(s*.033,y,1.902,.058,.015,.034,dark)
    box(s*.212,1.64,1.844,.186,1.058,.014,0x6b1423,'rug')
    // A hemmed velvet curtain gathered into hand-pleated vertical folds.
    const count=18
    function curtain(t,depth){
      const fold=Math.cos(t*Math.PI*count)
      const width=(j?.124:.088)+depth*.007
      return p(s*(((j?.154:.195)+(t-.5)*width*2+.011*Math.sin(depth*pi))),2.171-depth*(1.061+.011*fold+.025*t),1.795+.033*fold)
    }
    for(let i=0;i<count;i++)for(let j=0;j<4;j++){
      const a=i/count,b=(i+1)/count,d=j/4,e=(j+1)/4
      B.quad(curtain(a,d),curtain(b,d),curtain(b,e),curtain(a,e),i%2?0xb3213b:0x6e0b1b,'rug')
    }
    for(let i=0;i<6;i++)box(s*(.053+i*.046),2.19,1.786,.012,.053,.016,brass,'metal')
  }
  box(0,1.67,1.927,.018,1.10,.055,dark)
  if(j){
    face(0,1.668,1.936,.10,.998,0xfff9ea,'emit')
    face(0,1.67,1.899,.018,1.02,0xaba89b)
  }
  for(const s of [-1,1]){
    const u=s*(j?.032:.069)
    box(u,1.606,1.746,.01,.142,.018,brass,'metal')
    for(const h of [1.537,1.677])box(u,h,1.765,.017,.011,.049,brass,'metal')
  }
  box(0,2.20,1.78,.662,.019,.027,brass,'metal')
  box(0,1.092,1.822,.704,.042,.384,dark)
  box(0,1.116,1.82,.697,.018,.396,edge)
  if(j===0){
    box(0,.916,1.836,.672,.31,.266,mahogany)
    face(0,.923,1.696,.231,.082,brass,'metal')
    for(const t of [-1,0,1])face(0,.925+t*.016,1.694,t===1?.129:.172,.005,dark)
  }
  box(0,.39,1.852,.694,.773,.231,ivory,'plaster')
  face(0,.39,1.728,.598,.566,0x53473e)
  for(let j=-15;j<=15;j++)face(j*.019,.39,1.719,.007,.574,ivory)
  for(let j=-13;j<=13;j++)face(0,.39+j*.021,1.717,.60,.006,0xc7bdae)
  box(0,.791,1.816,.717,.055,.349,dark)
  box(0,.049,1.736,.711,.091,.091,0xbda580,'tile')
  for(let j=-4;j<=4;j++)face(j*.073,.05,1.684,.043,.041,0x456282,'tile')
  B.light(...p(0,1.71,1.53),2.44,j?.57:.72,0xdde3ff)
}

// The display ledge breaks out from the cases beneath the lit coves.
function display(B,f,j){
  const {p,rod,box,face}=f
  const h=2.302
  function bottle(x,r,col){
    rod([x,h,r],[x,h+.146,r],.034,col,'metal')
    rod([x,h+.146,r],[x,h+.179,r],.034,col,'metal',.014)
    rod([x,h+.179,r],[x,h+.239,r],.014,col,'metal')
    rod([x,h+.233,r],[x,h+.25,r],.018,brass,'metal')
    face(x,h+.079,r-.035,.047,.061,paper)
  }
  function cup(x,r){
    box(x,h+.024,r,.129,.048,.12,dark)
    face(x,h+.024,r-.061,.083,.022,brass,'metal')
    rod([x,h+.046,r],[x,h+.083,r],.054,brass,'metal',.017)
    rod([x,h+.083,r],[x,h+.152,r],.016,brass,'metal')
    rod([x,h+.152,r],[x,h+.269,r],.026,brass,'metal',.082,10)
    rod([x,h+.269,r],[x,h+.289,r],.085,0xffcd5a,'metal',.085,10)
    for(const s of [-1,1]){
      const nodes=[[.065,.247],[.126,.268],[.131,.237],[.096,.192],[.047,.188]]
      for(let k=1;k<nodes.length;k++){
        const a=nodes[k-1],b=nodes[k]
        rod([x+s*a[0],h+a[1],r],[x+s*b[0],h+b[1],r],.009,brass,'metal')
      }
    }
  }
  function plaque(x,r,redMat){
    box(x,h+.166,r,.235,.33,.024,edge)
    face(x,h+.166,r-.014,.222,.318,brass,'metal')
    face(x,h+.166,r-.016,.203,.296,redMat?red:0x2b413a)
    rod([x,h+.196,r-.019],[x,h+.196,r-.024],.071,0xe4c589,'metal',.071,14)
    rod([x,h+.196,r-.025],[x,h+.196,r-.027],.059,0x814a25,'metal',.059,14)
    face(x,h+.077,r-.023,.159,.022,ivory)
    // Old silhouette miniature, an ivory profile and flared collar.
    B.ball(...p(x-.004,h+.212,r-.036),.027,.034,.014,0xe4c589,'metal')
    B.tri(p(x-.031,h+.211,r-.036),p(x-.043,h+.204,r-.038),p(x-.016,h+.198,r-.036),paper)
    B.tri(p(x-.04,h+.159,r-.034),p(x+.04,h+.159,r-.034),p(x,h+.202,r-.035),paper)
    for(const side of [-1,1])face(x+side*.091,h+.166,r-.022,.005,.27,brass,'metal')
  }
  if(j===0){
    // Seven-arm brass candelabrum over the centre window.
    box(0,h+.029,1.777,.144,.059,.115,dark)
    rod([0,h+.052,1.777],[0,h+.363,1.777],.013,brass,'metal')
    for(const s of [-1,1])for(let n=1;n<=3;n++){
      const x=s*.042*n
      rod([0,h+.23-.039*n,1.777],[x,h+.28-.027*n,1.777],.008,brass,'metal')
      rod([x,h+.28-.027*n,1.777],[x,h+.36,1.777],.008,brass,'metal')
      rod([x,h+.35,1.777],[x,h+.376,1.777],.01,brass,'metal',.018)
    }
    bottle(.207,1.843,0x2d3932);bottle(-.219,1.831,0x403136)
  }else if(j===-1||j===1){
    // Model cars displayed to either side of the centre window.
    box(.046,h+.026,1.813,.396,.047,.162,dark)
    const paint=j===1?0xb22323:0x344743
    box(.04,h+.114,1.794,.347,.079,.121,paint,'metal')
    box(-.015,h+.169,1.798,.157,.073,.107,0x282829,'metal')
    box(-.014,h+.207,1.798,.17,.012,.122,paint,'metal')
    for(const s of [-1,1]){
      face(-.015+s*.033,h+.176,1.741,.053,.043,0x8a9394)
      const x=.039+s*.105
      rod([x,h+.093,1.728],[x,h+.093,1.849],.045,0x262326,'plain',.045,12)
      rod([x,h+.093,1.721],[x,h+.093,1.729],.023,brass,'metal',.023,10)
      face(.04+s*.17,h+.108,1.72,.012,.029,brass)
    }
    bottle(-.229,1.812,j===1?0x633932:0x3f4534)
  }else if(j===-2){
    shelfToy(B,f)
    bottle(-.189,1.755,0x454739)
    plaque(-.109,1.86,true)
  }else if(j===-4){
    oval(B,f)
  }else if(j===4){
    visitingCup(B,f,.027,h,1.756)
    bottle(-.239,1.793,0x323534)
  }else if(j===-3){
    // Painted souvenir football and a framed keepsake.
    for(let i=0;i<10;i++){
      const point=j=>[.045+.219*Math.cos(pi*j/10),h+.167,1.826]
      const size=j=>.007+.11*Math.sin(pi*j/10)
      rod(point(i),point(i+1),size(i),i===1||i===8?ivory:0x96292a,'rug',size(i+1),10)
    }
    face(.045,h+.172,1.704,.127,.008,ivory)
    for(let i=-3;i<=3;i++)face(.045+.017*i,h+.172,1.701,.005,.042,ivory)
    box(.041,h+.039,1.836,.246,.079,.176,mahogany)
    plaque(-.158,1.748,false)
  }else if(j%3===0){
    cup(-.148,1.792);plaque(.113,1.865,j<0)
  }else if(j%2===0){
    bottle(-.154,1.838,0x695336);bottle(-.25,1.785,0x262e26);plaque(.081,1.921,j>0)
    box(.144,h+.052,1.742,.149,.102,.089,0x742723,'plain')
    face(.144,h+.055,1.694,.083,.012,brass)
  }else{
    // A keepsake tin and old brass plates propped on the cornice.
    rod([-.079,h+.147,1.912],[-.079,h+.147,1.878],.142,brass,'metal',.142,16)
    rod([-.079,h+.147,1.876],[-.079,h+.147,1.863],.117,0x936733,'metal',.117,16)
    rod([-.079,h+.147,1.86],[-.079,h+.147,1.856],.084,brass,'metal',.084,16)
    for(let k=0;k<16;k++){
      const a=k*pi/8
      rod([-.079+.101*Math.cos(a),h+.147+.101*Math.sin(a),1.852],[-.079+.101*Math.cos(a),h+.147+.101*Math.sin(a),1.86],.008,brass,'metal')
    }
    rod([.174,h,1.81],[.174,h+.179,1.81],.061,0x55312f,'metal')
    rod([.174,h+.176,1.81],[.174,h+.20,1.81],.066,brass,'metal')
    face(.174,h+.105,1.747,.082,.043,paper)
  }
}

function chair(B,a,arms){
  const {box,rod,solid,p}=bay(B,a)
  const center=1.403,wood=arms?edge:oak
  solid(0,.438,center,.423,.876,.402)
  box(0,.447,center,.419,.057,.38,wood)
  box(0,.417,center,.361,.035,.319,mahogany)
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      const leg=(h,offset)=>[s*(.137+offset),h,center+d*(.137+offset)]
      rod(leg(.005,.059),leg(.26,.023),.021,wood,'wood',.015)
      rod(leg(.26,.023),leg(.424,0),.033,wood,'wood',.023)
      rod(leg(.236,.027),leg(.265,.023),.026,edge)
    }
    rod([s*.174,.166,center-.174],[s*.174,.166,center+.174],.012,edge)
    rod([s*.156,.451,center+.149],[s*.221,.922,center+.236],.016,wood)
    if(arms){
      rod([s*.17,.462,center-.103],[s*.244,.665,center-.103],.018,edge)
      rod([s*.244,.665,center-.115],[s*.199,.702,center+.194],.026,wood)
    }
  }
  rod([-.184,.185,center],[.184,.185,center],.016,wood)
  for(let j=-2;j<=2;j++)rod([j*.051,.46,center+.146],[j*.074,.922,center+.229],.009,dark)
  // Curved crest rail, with two nested beads and splayed spindles.
  for(let i=-6;i<6;i++){
    const point=(j,y)=>[j*.042,y-.049*(j/6)**2,center+.244-.052*(j/6)**2]
    const edgeAt=(j,y,z)=>{const [x,v,d]=point(j,y);return p(x,v,d+z)}
    for(const d of [-.015,.015])B.quad(edgeAt(i,.91,d),edgeAt(i+1,.91,d),edgeAt(i+1,.978,d),edgeAt(i,.978,d),wood,'wood')
    B.quad(edgeAt(i,.978,-.015),edgeAt(i+1,.978,-.015),edgeAt(i+1,.978,.015),edgeAt(i,.978,.015),wood,'wood')
    for(const y of [.91,.978])rod(point(i,y),point(i+1,y),.008,edge)
  }
}

function desk(B,rand){
  const f=bay(B,0),{box,solid,rod,face,p}=f,r=1.391
  solid(0,.38,r,.973,.76,.479)
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      const post=h=>[s*.409,h,r+d*.168]
      // Turned feet and legs.
      const profile=[[0,.051],[.064,.066],[.107,.039],[.163,.054],[.214,.033],[.362,.047],[.394,.062],[.539,.041]]
      for(let i=1;i<profile.length;i++){
        const [h,r0]=profile[i-1],[hh,r1]=profile[i]
        rod(post(h),post(hh),r0,mahogany,'wood',r1,8)
      }
    }
    box(s*.41,.163,r,.076,.065,.39)
  }
  box(0,.162,r,.822,.059,.052,dark)
  box(0,.608,r,.908,.172,.399,mahogany)
  box(0,.712,r,.979,.049,.449,edge)
  box(0,.753,r,1.007,.043,.474,dark)
  for(const side of [-1,1]){
    const u=.22*side,front=r-.199
    box(u,.606,front-.006,.403,.121,.019,edge)
    box(u,.606,front-.024,.381,.098,.022,mahogany)
    for(const s of [-1,1]){
      for(let i=0;i<8;i++){
        const point=j=>[u+s*(.114+.039*Math.cos(j*pi/4)),.606+.026*Math.sin(j*pi/4),front-.039]
        rod(point(i),point(i+1),.0045,oak,'wood',.0045,4)
      }
      B.ball(...p(u+s*.114,.607,front-.042),.005,.011,.012,brass,'metal')
    }
    for(const s of [-1,1])face(u,.605+s*.039,front-.036,.317,.009,edge)
    rod([u,.61,front-.036],[u,.61,front-.063],.017,brass,'metal',.01)
    rod([u,.61,front-.061],[u,.61,front-.076],.019,brass,'metal')
  }
  // Stacks of archived issues beneath the desk.
  box(0,.21,r,.82,.037,.293,mahogany)
  stack(f,rand,-.16,.231,r-.134,5)
  stack(f,rand,.15,.231,r-.129,3)
  for(const s of [-1,1])for(let i=0;i<7;i++){
    const u=s*.22+.04*(i-3)
    rod([u-.021,.493,r-.206],[u,.461,r-.206],.008,oak)
    rod([u,.461,r-.206],[u+.021,.493,r-.206],.008,oak)
    B.ball(...p(u,.484,r-.206),.007,.008,.008,brass,'metal')
  }
  // Blue cloth-bound volume with a gilt cartouche.
  box(.069,.787,r-.06,.212,.018,.269,0x283c59,'plain')
  box(.069,.814,r-.06,.20,.036,.252,paper,'plain')
  box(.069,.839,r-.06,.212,.015,.269,0x314869,'plain')
  box(-.036,.816,r-.06,.01,.06,.268,0x283c59,'plain')
  box(.069,.848,r-.06,.102,.003,.036,brass,'metal')
}

function theatreSeats(B){
  const {box,solid,rod}=bay(B,-1.83)
  solid(0,.464,1.468,.975,.928,.313)
  for(const s of [-1,1]){
    const x=s*.24
    box(x,.506,1.592,.43,.802,.08,dark)
    box(x,.671,1.536,.407,.452,.12,0x9e302f,'rug')
    box(x,.321,1.394,.413,.399,.135,0xb93932,'rug')
    box(x,.321,1.382,.439,.425,.081,0x7c2928,'rug')
  }
  for(const x of [-.478,0,.478]){
    rod([x,0,1.509],[x,.562,1.526],.022,0x3d3430,'metal')
    box(x,.571,1.447,.056,.051,.337,edge)
    box(x,.018,1.493,.078,.033,.288,0x393533,'metal')
  }
  const side=bay(B,-2.333)
  side.rod([0,0,1.49],[0,.568,1.49],.115,0x252227,'metal',.12,12)
  side.rod([0,.562,1.49],[0,.586,1.49],.128,0x695449,'metal',.125,12)
  side.rod([0,.586,1.49],[0,.592,1.49],.115,0x19171a,'plain',.115,12)
}

function floorAndCeiling(B,rand){
  const divisions=84
  for(let i=0;i<divisions;i++){
    const a=2*pi*i/divisions,b=2*pi*(i+1)/divisions
    const ring=(r,y,s,h,color,finish='wood')=>{
      const inner=typeof r==='number'?()=>r:r,outer=typeof s==='number'?()=>s:s
      B.quad(polar(a,y,inner(a)),polar(a,h,outer(a)),polar(b,h,outer(b)),polar(b,y,inner(b)),color,finish)
    }
    B.tri([X,Y+.009,Z],polar(b,.009,radius),polar(a,.009,radius),0x85243d,'rug')
    ring(1.584,.012,1.678,.012,0x521a25,'rug')
    // Curved pale quatrefoil soffit between dark mouldings. The two
    // elevations leave an open gold-lit cove above the display shelves.
    const lobe=t=>1.426-.294*Math.cos(4*t)
    const rim=t=>lobe(t)+.136
    ring(.658,2.581,.69,2.525,dark)
    ring(.69,2.525,.895,2.525,mahogany)
    ring(.895,2.525,.907,2.547,edge)
    ring(.907,2.547,lobe,2.872,ivory,'plain')
    ring(lobe,2.872,lobe,2.841,edge)
    ring(lobe,2.841,rim,2.841,dark)
    ring(rim,2.841,rim,2.939,mahogany)
    ring(rim,2.939,.936,2.939,dark)
    ring(.914,2.992,radius,2.992,0xf6ddaf,'plaster')
    ring(.658,2.581,.658,2.698,dark)
    ring(.658,2.698,.936,2.698,mahogany)
    ring(.936,2.698,.936,3.102,ivory,'plain')
    ring(.936,3.066,.694,3.066,edge)
    ring(.694,3.066,.694,3.114,dark)
    B.tri([X,Y+3.114,Z],polar(a,3.114,.694),polar(b,3.114,.694),ivory,'plaster')
    if(i%2===0){
      const c=b+2*pi/divisions
      B.barrier([X,Y,Z],polar(c,0,radius),polar(b,0,radius),polar(a,0,radius))
      B.barrier([X,Y+2.52,Z],polar(a,2.52,radius),polar(b,2.52,radius),polar(c,2.52,radius))
    }
  }
  // The ceiling "oculus" is itself a cabinet. Bindings and loose stacks
  // are readable from the rug through its dark timber reveal.
  for(let j=0;j<12;j++){
    const f=bay(B,2*pi*j/12)
    f.box(-.186,2.882,.798,.032,.368,.224,mahogany)
    if(j%4===0)stack(f,rand,0,2.698,.706,8)
    else shelve(B,f,rand,-.168,.336,2.698,.704,.294,j%3===1)
  }
  for(const [height,size,col] of [[3.064,.097,ivory],[3.042,.073,0xcda572],[3.021,.048,ivory]])
    B.rod([X,Y+height,Z],[X,Y+height+.041,Z],size,col,'metal',size,16)
  B.light(X,Y+2.825,Z,1.34,.86,0xffd799)
}

export function addLampoonLibrary(B){
  let seed=1976
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  floorAndCeiling(B,rand)
  for(let j=-6;j<=7;j++){
    const a=start+(j+6)*arc,b=a+arc
    const f=bay(B,(a+b)/2)
    B.quad(polar(a,0,radius),polar(b,0,radius),polar(b,2.994,radius),polar(a,2.994,radius),ivory,'plaster')
    if(j===3)mapChest(B,f)
    else if(j===0||Math.abs(j)===2)casement(B,f,j)
    else bookcase(B,f,rand,j)
    // Trapezoidal top shelves meet across the angles of the wall.
    for(const h of [2.242,2.30])
      B.quad(polar(a,h,1.641),polar(b,h,1.641),polar(b,h,radius),polar(a,h,radius),mahogany,'wood')
    f.box(0,2.271,1.62,.657,.063,.054,dark)
    f.box(0,2.29,1.59,.656,.012,.015,edge)
    // The glowing recesses are interrupted by dark coves. Leave the
    // shaded ledges open so the ceiling reads as a continuous lobed rim.
    const lit=Math.abs(j)<=1||Math.abs(j)===4||Math.abs(j)===5
    if(!lit)f.face(0,2.627,1.965,.794,.645,0x504137,'wood')
    else{
      const {p}=f
      // Warmest behind the objects, then shaded at the underside of
      // the soffit. The reflected amber falls off into the wood trim.
      const stops=[[2.30,0xffbb51],[2.48,0xffd978],[2.74,0xf1ae48],[2.92,0xc47834]]
      for(let i=1;i<stops.length;i++){
        const [lo,base]=stops[i-1],[hi,top]=stops[i]
        B.wash(p(-.397,lo,1.965),p(.397,lo,1.965),p(.397,hi,1.965),p(-.397,hi,1.965),base,top)
      }
      B.wash(p(-.397,2.92,1.967),p(.397,2.92,1.967),p(.307,2.916,1.528),p(-.307,2.916,1.528),0xc47834,0xffb854)
      f.box(0,2.328,1.94,.735,.026,.032,0xffe097,'emit')
      for(const side of [-1,1])f.box(side*.38,2.61,1.931,.02,.61,.085,edge)
    }
    display(B,f,j)
  }
  // The two jambs stop short of the entry aisle.
  for(const a of [start,start+14*arc]){
    const f=bay(B,a)
    f.box(0,1.138,1.841,.054,2.273,.357,mahogany)
    f.box(0,1.138,1.66,.076,2.273,.034,edge)
  }
  const door=bay(B,pi+.19)
  door.box(0,2.64,1.893,1.436,.72,.084,ivory,'plaster')
  door.box(0,2.286,1.862,1.45,.089,.198,mahogany)
  door.box(0,2.334,1.856,1.461,.028,.223,edge)
  for(const a of [0,1.74,pi,-1.74]){
    B.light(...polar(a,2.678,1.706),2.03,a===pi?.64:2.30,0xffb854)
    if(a!==pi)B.glow(...polar(a,2.68,1.645),.57,0xffbd53)
  }
  B.light(X,Y+2.43,Z,3.56,.74,0xffe1cd)
  desk(B,rand)
  for(const a of [-1.26,-.648,.72,1.91])chair(B,a,a===.72||a===-1.26)
  theatreSeats(B)
}
