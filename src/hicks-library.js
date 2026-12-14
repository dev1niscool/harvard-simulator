// John Hicks House, Kirkland library. The public 2004 house plans (sheets
// 1–2) supply the partitions, hearths, bay, stair core and glazed C link.
// https://www.kirkland.harvard.edu/resource/kirklandblueprintsallfloorspdf
// Dimensions fit Cambridge object 437-9. Local +x runs towards South Street,
// +z in from JFK. The turned stair follows Esther Stevens Fraser's description
// in Proceedings of the Cambridge Historical Society, vol. 20, pp. 110–124.
// The Gazette's Oct 2021 Harvard class on supernatural stories shows the
// dark shelves, labels and lamps. Specific furnishings are reconstructions.
import {hicksJoinery} from './hicks-upper.js'
const {series,tooling,shade}=hicksJoinery

const pi=Math.PI,half=pi/2
const white=0xede6d6,bead=0xd4c7ac,shadow=0xa7997c,sage=0xd5decd
const walnut=0x573225,edge=0x885337,oak=0x986642,ebony=0x39241e
const bronze=0x513d2c,brass=0xc49d59,paper=0xf4edcf,amber=0xffe4af
const covers=[0x4a4440,0x385041,0x36455e,0x8b342c,0x72322b,0x865238,0x412d25,0x353133,0x39515b,0xad8548,0x784231,0x655644,0x743744]
function frame(B,x,z,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const p=(u,y,d)=>[x+c*u+s*d,y,z-s*u+c*d]
  const box=(u,y,d,w,h,l,col=walnut,m='wood',turn=0)=>B.box(...p(u,y,d),w,h,l,col,m,yaw+turn)
  const solid=(u,y,d,w,h,l)=>B.solid(...p(u,y,d),w,h,l,yaw)
  const rod=(a,b,r,col=walnut,m='wood',r2=r,n=7)=>B.rod(p(...a),p(...b),r,col,m,r2,n)
  const ball=(u,y,d,w,h,l,col,m)=>B.ball(...p(u,y,d),w,h,l,col,m)
  const face=(u,y,d,w,h,col,m='plain')=>B.quad(p(u-w/2,y-h/2,d),p(u+w/2,y-h/2,d),p(u+w/2,y+h/2,d),p(u-w/2,y+h/2,d),col,m)
  return {p,box,solid,rod,ball,face}
}
function shell(B){
  // One structural floor per wing. The west bay returns obliquely into
  // the front room, while the link stands a storey high on its own.
  const slab=(x0,x1,z0,z1,top=false)=>{
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0,y=top?2.785:-.065
    B.solid(x,y,z,w,.13,d)
    B.box(x,y,z,w,.13,d,top?0xf9f2e1:0x634332,top?'plaster':'wood')
    if(top)return
    const n=Math.ceil(w/.176)
    for(let i=0;i<n;i++){
      const a=x0+i*w/n,b=a+w/n-.003
      const tint=[0xa8744e,0xac7c56,0x9b6946,0xb2825e,0xa77651,0xa16c46][i%6]
      for(let t=z0;t<z1;){
        const v=Math.min(z1,t+(t===z0?1.1+(i*1.26)%2.64:3.94))
        B.quad([a,.001,t],[b,.001,t],[b,.001,v-.003],[a,.001,v-.003],tint,'wood')
        t=v
      }
    }
  }
  slab(0,11.8,0,6.1)
  slab(0,11.8,0,1.30,true);slab(0,4.60,1.30,3.36,true);slab(7.20,11.8,1.30,3.36,true);slab(0,11.8,3.36,6.1,true)
  for(const top of [true,false]){
    slab(1.60,10.8,6.1,12.95,top);slab(-9.30,1.60,7.75,10.79,top)
    const y=top?2.72:0,pts=[[0,y,1.66],[-1.17,y,2.25],[-1.17,y,3.86],[0,y,4.58]]
    B.quad(...pts,top?0xf9f2e1:0x9f7049,top?'plaster':'wood');B.barrier(...pts)
  }
}
// A continuous outside collision plane closes each bank of deeply set,
// divided-light double-hung windows. Glass and muntins sit in real reveals.
function wall(B,x,z,X,Z,windows=[],color=sage){
  const len=Math.hypot(X-x,Z-z),yaw=Math.atan2(z-Z,X-x)
  const {box,face,solid}=frame(B,x,z,yaw)
  const run=(l,r,y,h)=>{if(r>l)box((l+r)/2,y,0,r-l,h,.145,color,'plaster')}
  solid(len/2,1.36,0,len,2.72,.15)
  let at=0
  for(const [u,w=.90,b=.71,h=1.52] of windows){
    const l=u-w/2,r=u+w/2
    run(at,l,1.36,2.72);run(l,r,b/2,b);run(l,r,(2.72+b+h)/2,2.72-b-h)
    at=r
    face(u,b+h/2,-.058,w,h,0xb5c7c2,'glass')
    for(let j=0;j<6;j++)face(u,b+h*(j+.5)/6,-.053,w,h/6+.001,[0xbac2ac,0xc3cfb5,0xd8ddc9,0xe7e7d8,0xe3eff0,0xd7e4ee][j],'glass')
    for(const k of [-1,1]){
      box(u+k*(w/2+.036),b+h/2,.10,.091,h+.10,.082,white)
      box(u+k*(w/2+.070),b+h/2,.146,.016,h+.116,.018,bead)
      box(u+k*(w/2-.017),b+h/2,.008,.044,h,.11,white)
      box(u+k*w/6,b+h/2,.018,.019,h,.025,white)
    }
    for(let j=0;j<=6;j++)box(u,b+h*j/6,.017,w,j%3?.018:.047,.046,white)
    box(u,b+h+.052,.117,w+.21,.102,.080,white)
    box(u,b+h+.106,.12,w+.27,.021,.111,bead)
    box(u,b-.012,.098,w+.255,.043,.255,white)
    box(u,b-.081,.103,w+.13,.094,.063,bead)
    box(u,b+h/2+.023,.065,.086,.028,.035,bronze,'metal')
    // Lower louvres are drawn across the five windows in the bay room.
    if(x<.01&&u<4){
      for(let k=0;k<39;k++){
        const y=b+h*(k+.5)/39
        face(u,y,.076,w,.029,0xe0ddcf,'wood')
        face(u,y-.013,.078,w,.005,0xbbb4a2)
      }
      for(const k of [-1,0,1])box(u+k*w*.476,b+h/2,.09,.047,h,.021,white)
      for(const y of [b+.02,b+h/2,b+h-.02])box(u,y,.088,w,.043,.028,white)
    }
  }
  run(at,len,1.36,2.72)
  for(const [y,h,d,c] of [[.075,.15,.18,white],[.164,.025,.20,bead],[2.576,.07,.185,white],[2.635,.065,.235,bead],[2.689,.062,.305,white]]){
    box(len/2,y,0,len,h,d,c)
  }
}
function casing(B,x,z,yaw,width,closed=false){
  const {box,face,ball,solid}=frame(B,x,z,yaw)
  box(0,2.425,0,width+.018,.59,.148,sage,'plaster')
  for(const s of [-1,1]){
    box(s*(width/2-.021),1.086,0,.084,2.17,.206,white)
    box(s*(width/2+.020),1.08,0,.018,2.16,.23,bead)
  }
  box(0,2.146,0,width+.144,.106,.212,white)
  box(0,2.211,0,width+.20,.038,.24,bead)
  if(!closed)return
  box(0,1.053,0,width,2.106,.095,white);solid(0,1.06,0,width,2.12,.125)
  for(const s of [-1,1])for(const [y,h] of [[.51,.744],[1.315,.60],[1.888,.259]]){
    const u=s*width*.216
    face(u,y,.051,width*.343,h,shadow)
    box(u,y,.058,width*.305,h-.044,.026,bead)
    box(u,y,.074,width*.255,h-.089,.014,white)
  }
  box(width*.356,1.06,.081,.085,.209,.031,bronze,'metal')
  ball(width*.356,1.079,.133,.042,.042,.043,brass,'metal')
}
function fabric(B){
  wall(B,0,0,11.8,0,[[1.18],[3.54],[8.26],[10.62]])
  casing(B,5.9,.092,0,1.06,true)
  wall(B,11.8,0,11.8,6.10,[[1.52],[4.58]])
  wall(B,0,1.66,0,0);wall(B,0,4.58,-1.17,3.86,[[.68,.91]])
  wall(B,-1.17,3.86,-1.17,2.25,[[.805,1.01]])
  wall(B,-1.17,2.25,0,1.66,[[.655,.90]]);wall(B,0,6.10,0,4.58)
  for(const x of [4.6,7.2]){
    const lo=x<5?2.34:1.29
    wall(B,x,lo,x,4.69)
    casing(B,x,.710,half,1.16)
    casing(B,x,5.38,half,1.38)
  }
  // Broad central chimney, closed back and two shallow hearth recesses.
  wall(B,4.6,3.41,7.2,3.41)
  wall(B,4.6,4.65,7.2,4.65)
  wall(B,5.0,6.10,0,6.10);wall(B,11.8,6.10,6.16,6.10)
  casing(B,5.58,6.1,0,1.16)
  wall(B,1.6,7.75,1.6,6.1)
  wall(B,1.6,12.95,1.6,10.79)
  wall(B,10.8,12.95,1.6,12.95,[[1.33],[3.73],[5.90]])
  wall(B,10.8,6.1,10.8,12.95,[[3.12],[5.41]])
  casing(B,10.704,6.79,-half,1.04,true)
  // Short lobby, service stair cupboard, book room and rear parlour.
  wall(B,4.30,6.10,4.30,6.91);wall(B,4.30,8.19,4.30,12.95)
  casing(B,4.30,7.55,half,1.28)
  wall(B,6.16,6.10,6.16,8.49);wall(B,6.16,8.49,9.39,8.49)
  wall(B,9.39,8.49,9.39,6.10)
  wall(B,4.30,8.49,4.99,8.49);casing(B,5.575,8.49,0,1.17)
  casing(B,6.061,6.76,-half,.98,true);casing(B,6.061,7.91,-half,.95,true)
  wall(B,1.60,10.66,4.30,10.66)
  casing(B,2.40,10.57,pi,.99,true)
  const bays=[1.18,3.25,5.31,7.38,9.63].map(u=>[u,1.39,.66,1.69])
  wall(B,-9.30,7.75,1.60,7.75,bays)
  wall(B,1.60,10.79,-9.30,10.79,[[1.26,1.52,.66,1.69],[3.49,1.52,.66,1.69],[7.81,1.52,.66,1.69],[9.81,1.44,.66,1.69]])
  casing(B,-4.10,10.69,pi,1.23,true)
  wall(B,-9.3,10.79,-9.3,7.75);casing(B,-9.20,9.27,half,1.48,true)
  // Sidelights to the glazed connector. Leave the paired doors open.
  for(const z of [8.05,10.49]){
    B.box(1.60,1.35,z,.12,2.7,.57,white,'wood');B.solid(1.60,1.35,z,.12,2.7,.57)
  }
  casing(B,1.6,9.27,half,1.91)
}

function staircase(B){
  // The drawings show winders tight to the chimney. Use two straight runs
  // with a turning landing in that well to keep the full walking width.
  const rise=2.92/16,run=.22
  const box=(x,y,z,w,h,d,c)=>B.box(x,y,z,w,h,d,c,'wood')
  function newel(x,y,z,drop=false){
    box(x,y+.44,z,.079,.91,.079,white)
    for(const h of [.12,.81,.91])box(x,y+h,z,.107,.03,.107,bead)
    B.ball(x,y+.98,z,.049,.066,.049,walnut,'wood')
    if(drop){
      B.rod([x,y-.12,z],[x,y,z],.044,white,'wood',.05)
      B.ball(x,y-.157,z,.036,.063,.036,walnut,'wood')
      B.ball(x,y-.137,z,.043,.024,.043,edge,'wood')
    }
  }
  for(const top of [false,true]){
    const z=top?2.845:1.815,side=top?2.33:1.33
    const height=i=>(top?16-i:i+1)*rise
    const a=[4.614,height(0)+.89,side],b=[6.14,1.46+.89,side]
    for(let i=0;i<7;i++){
      const x=4.6+run*(i+.5),h=height(i)
      box(x,h/2,z,run,h,1.03,white);B.solid(x,h/2,z,run,h,1.03)
      box(x,h-.019,z,run+.014,.038,1.034,walnut)
      box(x+(top?1:-1)*.111,h-.016,z,.025,.025,1.037,edge)
      box(x,h+.002,z,run,.004,.635,0x385149)
      for(const s of [-1,1])box(x,h+.004,z+s*.284,run,.003,.016,0xb3a57b)
      for(const dx of [-.056,.056]){
        const u=x+dx,cap=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]),length=cap-h
        B.rod([u,h,side],[u,cap,side],.016,white,'wood',.017,6)
        for(const t of [.17,.65]){
          B.rod([u,h+t*length,side],[u,h+(t+.13)*length,side],.032,white,'wood',.016,7)
          B.ball(u,h+t*length,side,.03,.038,.03,white,'wood')
        }
      }
    }
    B.beam(a,b,.068,.073,walnut);B.rod(a,b,.042,edge,'wood')
    newel(a[0],height(0),side,top);newel(b[0],1.46,side)
    B.solid(5.38,top?1.90:1.05,side,1.56,top?3.8:2.10,.052)
  }
  B.solid(6.64,.73,2.33,1,1.46,2.06)
  box(6.64,.73,2.33,1,1.46,2.06,white)
  box(6.64,1.441,2.33,1,.038,2.06,walnut)
  box(6.58,1.462,2.33,.873,.004,1.68,0x385149)
  B.light(5.73,2.57,1.1,3.9,.95,0xffe0b9)
}

function casework(B,random,x,z,a,w,rows=7){
  const {face,box,solid,p}=frame(B,x,z,a)
  const h=rows===7?2.525:1.19
  box(0,h/2,.099,w,h,.036,ebony);solid(0,h/2,.242,w,h,.355)
  for(const s of [-1,1])box(s*(w/2-.021),h/2,.24,.042,h,.317)
  box(0,.077,.24,w,.154,.33,walnut)
  box(0,h-.03,.24,w,.06,.365,walnut)
  const step=(h-.212)/rows
  for(let row=0;row<rows;row++){
    const y=.164+row*step
    box(0,y-.013,.24,w-.064,.026,.327,0x70412c)
    const n=Math.floor((w-.118)/.048),pitch=(w-.118)/n
    const loose=random()>.5?Math.ceil(random()*5):0
    const run=series(x,z,row,n-loose)
    for(let i=0;i<n-loose;i++){
      const matched=run&&i>=run.start&&i<run.end
      const x0=i*pitch-(w-.118)/2,x1=x0+pitch*(matched?.9+.04*random():.73+.24*random())
      const d=matched?.352+random()*.009:.326+random()*.048
      const hh=matched?run.height+.006*random():step*(.63+.28*random())
      const lean=i===n-loose-1&&loose?.061:0
      const q=(x,t,k=0)=>p(x+t*lean,y+t*hh,d+k)
      const cover=covers[Math.floor(random()*covers.length)],col=matched?run.color:cover
      B.quad(q(x0,0),q(x1,0),q(x1,1),q(x0,1),col)
      B.quad(q(x1,0),q(x1,0,-.18),q(x1,1,-.18),q(x1,1),col)
      B.quad(q(x0,1),q(x1,1),q(x1,1,-.18),q(x0,1,-.18),paper)
      if(i===0||i===n-loose-1)B.quad(q(x0,0),q(x0,0,-.19),q(x0,1,-.19),q(x0,1),col)
      const u=(x0+x1)*.5
      face(u+lean*.13,y+.13*hh,d+.001,(x1-x0)*.72,.036,0xe3dfcc)
      face(u+lean*.13,y+.13*hh,d+.002,(x1-x0)*.48,.004,0x746859)
      if(matched){tooling(face,u,y,d,x1-x0,hh);continue}
      face(u+lean*.8,y+.8*hh,d+.001,(x1-x0)*.71,.008,0xbda87d)
      if(i%3)face(u+lean*.68,y+.68*hh,d+.001,(x1-x0)*.46,.015,0xbc9757)
    }
  }
  if(rows===7){
    box(0,2.57,.259,w,.082,.382,white)
    box(0,2.607,.279,w,.019,.407,bead)
    box(0,2.56,.489,.36,.042,.063,brass,'metal')
    box(0,2.548,.439,.043,.038,.105,bronze,'metal')
    box(0,2.536,.49,.316,.01,.036,amber,'emit')
  }
}

function shutters(B,x,z,a,w=.90){
  // Shutters fold back against the books. Ribbed iron radiators are visible
  // below the sills in the Gazette's photograph of the catalogued collection.
  const {box,solid}=frame(B,x,z,a)
  for(const s of [-1,1]){
    const u=s*(w/2+.05)
    box(u,1.472,.238,.031,1.525,.296,white)
    for(let i=0;i<37;i++)box(u-s*.022,.75+i*.04,.24,.019,.014,.26,0xc5bda9)
    for(const y of [.73,1.47,2.218])box(u,y,.24,.057,.047,.32,white)
  }
  for(let j=-5;j<=5;j++){
    box(j*.065,.344,.195,.036,.495,.164,0xaaa69d,'metal')
    box(j*.065,.344,.275,.022,.454,.021,0xc5c1b6,'metal')
  }
  for(const y of [.149,.541])box(0,y,.197,.733,.052,.112,shadow,'metal')
  for(const s of [-1,1])box(s*.247,.065,.215,.053,.13,.117,shadow,'metal')
  solid(0,.312,.20,.742,.63,.215)
}

function hearth(B,x,z,a,w){
  const {box,face,solid}=frame(B,x,z,a)
  box(0,.028,.418,w,.056,.66,0x71675e,'stone')
  box(0,.738,.218,w,1.475,.30,white)
  face(0,.543,.371,w-.27,.987,0x744637,'brick')
  face(0,.455,.378,w-.448,.805,0x2d211f)
  solid(0,.743,.207,w,1.49,.353)
  for(const s of [-1,1]){
    box(s*(w/2-.076),.616,.377,.145,1.23,.106,white)
    for(const j of [-1,0,1])box(s*(w/2-.076)+j*.033,.624,.431,.012,1.037,.01,bead)
  }
  box(0,1.07,.377,w,.158,.085,white)
  for(const [y,d] of [[1.16,.095],[1.197,.14],[1.244,.197]])box(0,y,.386,w+d*.57,.045,d,bead)
  box(0,1.276,.387,w+.146,.045,.258,white)
  face(0,1.817,.37,w-.07,.676,white,'wood')
  for(const y of [1.38,2.19])box(0,y,.401,w-.091,.049,.046,bead)
  for(const s of [-1,1])box(s*(w/2-.07),1.785,.401,.046,.80,.046,bead)
  // A small brass fire fender and andirons in the unlit firebox.
  box(0,.116,.57,w-.191,.061,.053,bronze,'metal')
  for(const s of [-1,1]){
    box(s*.246,.244,.473,.034,.36,.035,bronze,'metal')
    box(s*.246,.367,.473,.064,.041,.062,brass,'metal')
  }
}

export function addHicksLibrary(B){
  let seed=1762
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  shell(B);fabric(B);staircase(B);readingRooms(B)
  const cases=(x,z,yaw,width,n=1,rows=7)=>{
    for(let i=0;i<n;i++){
      const u=width/n*(i+.5)-width/2
      casework(B,random,x+u*Math.cos(yaw),z-u*Math.sin(yaw),yaw,width/n,rows)
    }
  }
  for(const x of [1.18,3.54,8.26,10.62])shutters(B,x,0,0)
  for(const z of [1.52,4.58])shutters(B,11.8,z,-half)
  for(const x of [2.36,9.44])cases(x,0,0,1.24)
  cases(.34,0,0,.495)
  cases(.0,1.02,half,1.14);cases(0,5.24,half,1.25)
  cases(2.22,6.10,pi,3.58,4)
  cases(9.61,6.10,pi,3.35,4)
  cases(11.8,3.05,-half,1.75,2)
  cases(11.8,.60,-half,.92);cases(11.8,5.40,-half,.48)
  cases(7.2,2.16,half,1.47)
  hearth(B,4.6,3.95,-half,1.32);hearth(B,7.2,3.95,half,1.32)
  // The former kitchen has a broad fireplace surrounded by bookstacks.
  hearth(B,7.81,12.95,pi,2.68)
  cases(4.30,11.52,half,2.64,3)
  cases(10.8,10.37,-half,1.04)
  cases(7.78,8.49,0,3.01,3)
  cases(2.73,6.10,0,1.86,2)
  cases(4.30,9.12,-half,1.62,2,3)
  B.text?.(5.9,2.356,.099,.50,.118,0,'EXIT',0xfff3dc,0x1b6135)
  B.text?.(-4.10,2.356,10.601,.50,.118,pi,'EXIT',0xfff3dc,0x1b6135)
  B.text?.(-9.038,1.695,9.27,.61,.145,half,'SMITH  •  C',0xf4dfba,0x453127)
  B.text?.(5.58,2.365,6.188,1.02,.132,0,'HICKS HOUSE',0x573225)
  // Practical lighting belongs to this floor's mesh only.
  for(const [x,y,z,r,k,c] of [
    [1.18,1.82,.58,4.75,.88,0xe3efff],[-.46,1.72,3.1,4.13,.98,0xe6f4ff],
    [3.00,2.33,3.68,5.28,1.70],[5.58,2.3,5.47,4.22,1.16],
    [9.21,1.82,.58,4.97,1.16,0xe9efff],[11.17,1.74,3.54,4.27,1.39,0xecf4ff],
    [8.62,2.23,3.57,5.19,1.76],[2.39,1.98,8.28,4.87,1.29],
    [5.50,2.21,8.61,4.80,1.29],[7.58,2.29,10.58,4.85,1.67],
    [10.15,1.95,10.1,5.07,1.49,0xe3edff],[-.71,1.68,9.07,4.86,1.53,0xf0f6ff],
    [-4.40,1.71,9.57,5.35,1.56,0xffeed6],[-7.89,1.80,8.93,4.66,1.58,0xecf1ff]
  ])B.light(x,y,z,r,k,c??0xffe3c2)
}

// The Crimson's 2025 housing survey shows the bay room with its blue
// settee, leather bucket chairs, Windsor chairs, red rug and trestle table.
// https://www.thecrimson.com/flyby/article/2025/3/12/harvard-kirkland-housing-market-2025/
function windsor(B,x,z,yaw){
  const {rod,box,solid}=frame(B,x,z,yaw)
  solid(0,.411,0,.555,.813,.53)
  box(0,.447,0,.492,.043,.435,edge)
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      rod([s*.231,.02,j*.206],[s*.161,.431,j*.152],.014,walnut,'wood',.025)
      rod([s*.221,.082,j*.197],[s*.212,.139,j*.189],.023,edge,'wood',.013)
    }
    rod([s*.201,.186,-.179],[s*.201,.186,.179],.015)
    rod([s*.217,.46,.113],[s*.239,.683,.141],.015,edge,'wood',.021)
    rod([s*.247,.672,.192],[s*.241,.702,-.143],.022,walnut,'wood',.027)
  }
  rod([-.207,.184,0],[.207,.184,0],.017)
  const arc=t=>[.264*Math.sin(t),.672+.282*Math.cos(t),-.136-.135*Math.cos(t)]
  for(let i=-8;i<8;i++)rod(arc(i*pi/16),arc((i+1)*pi/16),.016,edge)
  for(let j=-4;j<=4;j++){
    const t=j*.345,q=arc(t)
    rod([q[0]*.80,.46,q[2]*.706],q,.009,walnut,'wood',.011,5)
  }
}
function seat(B,x,z,yaw,sofa=false){
  const {box,p,solid,rod}=frame(B,x,z,yaw)
  const w=sofa?1.67:.795,col=sofa?0x28458c:0x533123,roll=sofa?0x385c9e:0x70422a
  const finish=sofa?'rug':'wood'
  solid(0,.375,0,w,.75,.734)
  box(0,.219,.004,w-.095,.29,.685,col,finish)
  box(0,.411,.032,w-.177,.116,.636,roll,finish)
  for(const s of [-1,1]){
    for(const t of [-1,1])rod([s*(w/2-.11),0,t*.28],[s*(w/2-.11),.111,t*.28],.027,walnut,'wood',.042)
    rod([s*(w/2-.053),.663,-.183],[s*(w/2-.064),.668,.335],.063,col,finish,.054,10)
    box(s*(w/2-.057),.408,.049,.105,.517,.56,col,finish)
  }
  const rim=(t,inset=0,f=1)=>{
    const a=t*pi/2
    return [(w/2-.047-inset)*Math.sin(a),.092+f*(.57+(sofa?.268:.146)*Math.cos(a)),-.172-(.176-inset)*Math.cos(a)]
  }
  for(let i=-9;i<9;i++){
    const a=i/9,b=(i+1)/9
    for(const k of [-.045,.043])B.quad(p(...rim(a,k,0)),p(...rim(a,k)),p(...rim(b,k)),p(...rim(b,k,0)),col,finish)
    rod(rim(a),rim(b),.054,col,finish,.054,6)
  }
}
function lamp(B,x,z){
  B.solid(x,.755,z,.224,1.51,.224)
  const post=(y,h,r,R,col,m='metal')=>B.rod([x,y,z],[x,y+h,z],r,col,m,R,14)
  post(.005,.052,.164,.132,bronze);post(.057,1.55,.016,.013,bronze)
  post(.087,.058,.066,.029,brass);post(1.324,.16,.032,.022,bronze)
  shade(B,frame(B,x,z).p,1.391)
  B.glow(x,1.56,z,.324,0xffdca0);B.light(x,1.551,z,2.94,1.57,0xffcb87)
}
function trestle(B,x,z,w){
  B.box(x,.75,z,w,.054,.88,oak,'wood');B.solid(x,.397,z,w,.794,.88)
  B.box(x,.743,z,w+.008,.016,.89,edge,'wood')
  for(const s of [-1,1]){
    const u=x+s*w*.341
    B.box(u,.396,z,.105,.673,.253,oak,'wood')
    B.box(u,.088,z,.168,.096,.737,edge,'wood')
    B.box(u,.681,z,.145,.093,.787,oak,'wood')
    B.box(u+s*.145,.26,z,.037,.195,.046,ebony,'wood')
  }
  B.box(x,.259,z,w*.693+.356,.112,.073,walnut,'wood')
  // The last reader left a folded paper with a crease down the centre.
  for(let j=0;j<2;j++){
    const u=x+w*.218+j*.16
    B.box(u,.791,z-.154,.156,.024,.291,paper,'plain')
    for(let i=0;i<3;i++)for(let k=0;k<11;k++)B.quad(
      [u-.063+i*.044,.804,z-.241+k*.018],[u-.026+i*.044,.804,z-.241+k*.018],
      [u-.026+i*.044,.804,z-.238+k*.018],[u-.063+i*.044,.804,z-.238+k*.018],0x91887a)
  }
}
function carpet(B,x,z,w,d){
  const navy=0x202d43,rust=0xa83d25,gold=0xe1ab68
  const rect=(x,z,w,d,h,col)=>B.quad([x-w/2,h,z-d/2],[x+w/2,h,z-d/2],[x+w/2,h,z+d/2],[x-w/2,h,z+d/2],col,'rug')
  const gem=(x,z,r,t,h,col)=>B.quad([x-r,h,z],[x,h,z-t],[x+r,h,z],[x,h,z+t],col,'rug')
  for(const [i,c] of [rust,gold,navy,gold,rust].entries()){
    const k=[0,.025,.046,.199,.213][i]
    rect(x,z,w-k*2,d-k*2,.006+.0015*i,c)
  }
  for(const s of [-1,1])for(const j of [0,1]){
    const n=Math.floor(((j?d:w)-.4)/.184)
    for(let i=0;i<n;i++){
      const a=(i+.5-n*.5)*.184,u=x+(j?s*(w/2-.127):a),v=z+(j?a:s*(d/2-.127))
      gem(u,v,.068,.068,.014,i%2?gold:rust)
      gem(u,v,.032,.033,.015,i%2?rust:paper)
    }
  }
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    const u=x+i*(w-.73)/8,v=z+j*(d-.73)/6
    gem(u,v,.109,.116,.014,(i+j)%2?0xcf7146:0x75291e)
    gem(u,v,.039,.061,.015,(i+j)%2?navy:gold)
    for(const k of [-1,1])gem(u+k*.089,v,.034,.021,.016,gold)
  }
}
function readingRooms(B){
  carpet(B,1.85,3.5,3.39,2.84)
  trestle(B,1.80,3.48,2.312)
  windsor(B,1.19,2.69,0);windsor(B,2.55,2.764,-.34)
  windsor(B,2.19,4.21,pi-.26)
  seat(B,-.480,3.09,half,true)
  seat(B,.891,1.201,.58);seat(B,3.129,1.127,-.56)
  B.rod([2.055,.597,.837],[2.055,.635,.837],.307,walnut,'wood',.309,24)
  B.rod([2.055,.022,.837],[2.055,.599,.837],.066,edge,'wood',.035)
  B.solid(2.055,.311,.837,.57,.622,.52)
  lamp(B,.075,1.765)
  // Green carpet in the study opposite, with book-laden reading table.
  B.box(9.527,.008,3.01,3.83,.012,4.81,0x24483d,'rug')
  trestle(B,9.493,3.04,1.970)
  for(const s of [-1,1])for(const t of [-1,1])windsor(B,9.49+t*.52,3.04+s*.757,(s>0?pi:0)+t*s*.136)
  lamp(B,10.87,1.12)
  for(let i=0;i<6;i++)B.box(8.829,.799+i*.031,3,.22,.029,.168,covers[i],'wood',Math.sin(i*1.4)*.18)
  // Broad former kitchen at the back beyond the enclosed stair.
  carpet(B,7.537,10.856,3.63,2.65)
  trestle(B,7.52,10.725,2.21)
  for(const x of [7.02,8.05])windsor(B,x,11.507,pi)
  seat(B,5.557,11.538,2.25);lamp(B,5.25,12.209)
  for(const [x,z] of [[5.526,5.25],[2.62,8.75],[-1.67,9.27],[-6.48,9.27]]){
    B.rod([x,2.685,z],[x,2.717,z],.135,brass,'metal',.136,12)
    B.ball(x,2.673,z,.131,.083,.131,amber,'emit')
  }
}
