import {addPresidentDetail} from './lampoon-president.js'
// The street tower, vestibule, double-height stair and library passage.
// Heights meet the west stair landing and the exterior belt above the windows.
// The exact turns and riser positions are reconstructed, not a measured survey.
const walnut=0x5c3626,oak=0x8e5b39,trim=0x392720,old=0xa57950,plaster=0xe2d0ac
const iron=0x363032,bronze=0xc99b4c,base=1.4,upper=4.6,low=-1.95
const pi=Math.PI
function partition(B,a,b,h,top,color=plaster,finish='plaster',solid=true){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=-Math.atan2(b[1]-a[1],b[0]-a[0])
  const p=[(a[0]+b[0])/2,(h+top)/2,(a[1]+b[1])/2,w+.016,top-h,.088]
  B.box(...p,color,finish,ang)
  if(solid)B.solid(...p,ang)
  for(const y of [h+.09,top-.07])B.box(p[0],y,p[2],w+.02,.135,.135,walnut,'wood',ang)
}
function floor(B,x1,x2,z1,z2,y,tint,finish='wood',solid=true){
  const p=[(x1+x2)/2,y-.065,(z1+z2)/2,x2-x1,.13,z2-z1]
  B.box(...p,tint,finish)
  if(solid)B.solid(...p)
}
function sconce(B,x,y,z,side=1){
  B.box(x,y,z,.19,.38,.06,iron,'metal')
  B.box(x,y-.12,z+side*.117,.044,.046,.28,bronze,'metal')
  B.rod([x,y-.125,z+side*.246],[x,y+.21,z+side*.246],.065,0xffd78e,'emit',.086)
  for(const dy of [-.11,.21])B.rod([x,y+dy-.025,z+side*.246],[x,y+dy+.025,z+side*.246],.105,bronze,'metal')
  B.glow(x,y+.05,z+side*.27,.62)
  B.light(x,y+.1,z+side*.47,4.1,1.65)
}
// Stone winders and Moravian tile risers around built-up masonry cores.
// A continuous ramp beneath each flight keeps mouse, keyboard and thumbstick
// traversal smooth when the player's shoulders straddle several narrow steps.
// Looking down with +x to the right and +z down, increasing angles
// turn clockwise. Follow the tower drum, then run out tangent to the
// last winder. The last straight treads face the cellar landing.
export function cellarTread(j,r=1.16){
  const a=pi+Math.min(j,12)*pi/21.6,d=Math.max(0,j-12)*.23
  return [r*Math.cos(a)-d*Math.sin(a),base+(low-base)*j/18,-.53+r*Math.sin(a)+d*Math.cos(a)]
}
const ashlar=[0xa49076,0xb9a385,0xa99078,0x98846e,0xb9a88e,0xa59682]
// Solid newels with staggered block joints. The wall backs are recessed
// just enough to show a thin bed of mortar between successive courses.
function drum(B,x,z,r,bottom,top){
  const rows=Math.ceil((top-bottom)/.297),height=(top-bottom)/rows
  // The landing cuts each core on its diameter. Full round columns here
  // would narrow the passage between the two adjacent starts to 27 cm.
  const s=Math.sign(z)
  const point=(k,y,rad=r)=>[x+Math.cos(k*pi/12)*rad,y,z+s*Math.sin(k*pi/12)*rad]
  B.quad(point(0,bottom),point(12,bottom),point(12,top),point(0,top),0xa8977e,'stone')
  for(let j=0;j<12;j++){
    B.quad(point(j,bottom,r-.012),point(j+1,bottom,r-.012),point(j+1,top,r-.012),point(j,top,r-.012),0x796b59,'stone')
    B.tri(point(j,top),point(j+1,top),[x,top,z],0xac987c,'stone')
    for(const y of [bottom,top-.065]){
      B.quad(point(j,y,r+.017),point(j+1,y,r+.017),point(j+1,y+.065,r+.017),point(j,y+.065,r+.017),0xb0987d,'stone')
    }
    for(let i=0;i<rows;i++){
      const k=j+i%2,h=bottom+i*height+.004,b=j+(k%3===2?.9:1)
      B.quad(point(j,h),point(b,h),point(b,h+height-.009),point(j,h+height-.009),ashlar[(i+Math.floor(k/3)*5)%6],'stone')
    }
  }
}

function cellarEntrance(B){
  // Seen from Bow Street this is a flat return, with a portal around
  // the corner from the side door. No moving leaf at the stairhead.
  const z=-.578,soffit=4.464
  partition(B,[.884,-2.287],[.884,z],base,soffit)
  partition(B,[-.414,z],[.884,z],base,soffit)
  partition(B,[-2.383,z],[-1.838,z],base,soffit)
  partition(B,[-1.838,z],[-.414,z],3.713,soffit)
  B.box(-.477,4.461,-1.43,2.865,.089,1.71,0xc7b291,'plaster')
  for(let k=0;k<3;k++){
    const y=1.558+k*.323
    for(let j=0;j<4;j++){
      B.box(.938,y,-.783-j*.42,.064,.312,.407,ashlar[(k*3+j)%6],'stone')
      B.box(-.243+j*.317,y,-.523,.303,.312,.053,ashlar[(k*3+j+2)%6],'stone')
    }
  }
  B.box(.965,2.381,-1.429,.089,.087,1.77,oak,'wood')
  B.box(.234,2.381,-.493,1.412,.087,.089,oak,'wood')
  for(const x of [-1.844,-.408]){
    B.box(x,2.536,z,.136,2.278,.236,walnut,'wood')
    B.box(x,1.534,z,.191,.257,.282,0x9e896f,'stone')
    B.box(x,2.55,z+.123,.081,1.83,.043,oak,'wood')
    B.box(x,3.575,z,.192,.119,.297,old,'wood')
  }
  B.box(-1.126,3.693,z,1.683,.145,.33,walnut,'wood')
  B.box(-1.126,3.794,z,1.772,.06,.373,old,'wood')
  // Narrow brass latch plate set into the wooden reveal.
  B.box(-.475,2.376,z,.014,.183,.065,bronze,'metal')
  B.box(-.486,2.408,z,.012,.057,.037,trim)
}

function spiral(B,cx,cz,inner,outer,y0,y1,direction=1){
  const count=18
  const descending=y1<y0
  function on(i,r,h){
    if(descending){const p=cellarTread(i,r);p[1]=h;return p}
    const angle=pi*(1-i/count)
    return [cx+direction*Math.cos(angle)*r,h,cz+direction*Math.sin(angle)*r]
  }
  const tint=[0x914829,0xad6133,0x82503a,0x9c5135,0xa6613d]
  const at=(j,r,offset=0)=>on(j,r,y0+(y1-y0)*j/count+offset)
  drum(B,cx,cz,inner,Math.min(y0,y1),descending?4.415:y1+2.327)
  B.solid(cx,(y0+y1)/2,cz+Math.sign(cz)*inner*.45,inner*1.48,Math.abs(y1-y0)-.01,inner*.9)
  for(let j=0;j<count;j++){
    const rise=(y1-y0)/count,step=(j+.5)*rise+y0
    const p=(i,r,d=0)=>on(i,r,step+d)
    const a=p(j,inner),b=p(j,outer),c=p(j+1,outer),d=p(j+1,inner)
    B.quad(a,b,c,d,[0x998770,0xa68d76,0xa4937d,0xb9a58b,0x988873][j%5],'stone')
    B.quad(a,b,p(j,outer,-rise),p(j,inner,-rise),tint[j%5],'tile')
    B.quad(p(j,inner,-.23),p(j,outer,-.23),p(j+1,outer,rise-.23),p(j+1,inner,rise-.23),walnut,'wood')
    const nose=rise>0?j:j+1
    B.beam(p(nose,inner),p(nose,outer),.034,.054,0xc0ae91,'stone')
    // Split the tapered, slightly twisted ramp into short cells.
    for(let l=0;l<3;l++){
      const r=inner+l*(outer-inner)/3,t=r+(outer-inner)/3
      B.barrier(at(j,r),at(j,t),at(j+1,t),at(j+1,r))
    }
    for(const r of [inner,outer]){
      B.quad(p(j,r),p(j+1,r),p(j+1,r,rise-.23),p(j,r,-.23),walnut,'wood')
      if(descending&&r===inner&&j>=15)continue
      if(!(r===outer&&j===count-1))B.barrier(at(j,r,-.09),at(j+1,r,-.09),at(j+1,r,.86),at(j,r,.86))
    }
    if(descending){
      // The curved part joins the run-out just before the cellar soffit.
      // The last few inner edges stay open into the gate landing.
      if(j>=12){
        const l=on(j,outer,1.302),r=on(j+1,outer,1.302)
        B.quad(at(j,outer,-.1),at(j+1,outer,-.1),r,l,0x847460,'stone')
        if(j<15)B.quad(at(j,inner,-.12),at(j+1,inner,-.12),on(j+1,inner,1.302),on(j,inner,1.302),0xab9980,'stone')
      }
      continue
    }
    // A full plaster lining behind the winding flight, with individual
    // dressed stones along its foot. Keep the inset floor above unobstructed.
    const point=(i,h,r=outer+.036)=>on(i,r,h)
    const ceiling=y1+2.61
    B.quad(point(j,y0-.021),point(j+1,y0-.021),point(j+1,ceiling),point(j,ceiling),plaster,'plaster')
    for(let k=0;k<3;k++){
      const h=step+k*.278
      B.quad(point(j,h,outer+.012),point(j+.974,h,outer+.012),point(j+.974,h+.267,outer+.012),point(j,h+.267,outer+.012),ashlar[(j+k*3)%6],'stone')
    }
    B.quad(point(j,step-.235,outer),point(j+1,step-.235,outer),point(j+1,step,outer),point(j,step,outer),0x73634f,'stone')
  }
}

export function addCastleStairs(B){
  const r=2.53
  // The rounded tower's interior surfaces and door reveal.
  for(let j=0;j<48;j++){
    const ang=i=>i*2*pi/48
    const p=i=>[r*Math.cos(ang(i)),r*Math.sin(ang(i))]
    const a=p(j),b=p(j+1),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
    if(x<.5){
      partition(B,a,b,x<0&&Math.abs(z)<.85?3.66:base,10.43)
      if(x<0&&Math.abs(z)>.85){
        for(const y of [1.84,2.31,4.49,7.27])B.beam([a[0],y,a[1]],[b[0],y,b[1]],.073,.15,oak)
      }
      const v=(k,y)=>[p(k)[0],y,p(k)[1]]
      B.tri([0,10.43,0],v(j,10.43),v(j+1,10.43),0xc6b99f,'plaster')
    }
    if(x>=.5){
      const roof=(v,y)=>[v[0],y,v[1]]
      B.tri([0,10.43,0],roof(a,10.43),roof(b,10.43),0x926543,'wood')
      if(Math.abs(z)>1.04){
        partition(B,a,b,7.08,10.43,0x917048,'wood',false)
      }
    }
    if(x<0&&z>0){
      const f=(v,h)=>[v[0],h,v[1]]
      B.tri([0,base,0],f(a,base),f(b,base),0xac7757,'tile')
      B.barrier([.001,base,0],f(a,base),f(b,base),[0,base,0])
    }
  }
  // The interior has its own two solid doors, with a painted hourglass
  // on the front leaf and dark fielded panels at the Bow Street landing.
  for(const entrance of [true,false]){
    const plane=(u,y,v,w,h,d,color,style='wood')=>{
      if(entrance)B.box(-2.603+v,y,u,d,h,w,color,style)
      else B.box(3.16+u,y,-2.492+v,w,h,d,color,style)
    }
    if(entrance)B.solid(-2.57,2.57,0,.16,2.48,1.94)
    else B.solid(3.16,2.57,-2.487,1.79,2.48,.16)
    plane(0,2.523,0,1.63,2.34,.135,walnut)
    if(entrance){
      const point=(u,y)=>[-2.525,y,u]
      for(const sign of [-1,1]){
        const y=2.53+1.09*sign
        B.tri(point(-.702,y),point(.702,y),point(0,2.53),0xf5c433,'wood')
        B.tri(point(.702*sign,1.44),point(.702*sign,3.62),point(0,2.53),0x412777,'wood')
        for(let j=-1;j<2;j++)plane(.21*j,2.53+.89*sign,.09,.049,.052,.027,iron,'metal')
      }
      B.rod([-2.521,2.53,0],[-2.458,2.53,0],.146,0xad2126,'wood',.155,12)
      plane(0,2.53,.085,.012,2.21,.008,0x532c1b)
    }else{
      for(const y of [1.981,3.055])for(const x of [-.308,.308]){
        plane(x,y,.079,.583,1.006,.044,oak)
        plane(x,y,.108,.51,.93,.019,trim)
        plane(x,y,.125,.439,.843,.026,walnut)
      }
      plane(0,2.53,.161,.304,.396,.027,bronze,'metal')
      plane(0,2.53,.177,.224,.324,.018,0x36291c)
    }
    plane(.528,2.421,.156,.083,.297,.06,bronze,'metal')
    plane(.51,2.444,.213,.211,.052,.081,bronze,'metal')
  }
  floor(B,-2.77,-2.21,-.84,.84,base+.004,0xbca993,'stone')
  for(const s of [-1,1]){
    B.box(-2.48,2.54,.879*s,.48,2.34,.14,oak,'wood')
    B.box(-2.32,2.54,.93*s,.12,2.37,.24,walnut,'wood')
    B.box(-2.31,2.55,.939*s,.13,2.38,.025,bronze,'metal')
  }
  B.box(-2.55,3.71,0,.55,.17,1.78,walnut,'wood')
  B.box(-2.27,3.78,0,.14,.22,2.14,oak,'wood')
  // Full-depth wood linings around the secondary stair and tower landings.
  B.box(3.16,4.087,-2.33,1.78,.683,.25,plaster,'plaster')
  B.box(-2.322,4.12,0,.16,.648,1.88,plaster,'plaster')
  B.light(-2.03,3.35,-.45,3.9,1.21,0xffe0b4)
  B.light(.18,4.04,1.78,3.55,1.47)
  B.light(-1.42,6.56,.14,4.6,1.6)
  // A single level landing connects the two winding flights. Leave
  // the northern quadrant open down to the stone steps.
  floor(B,-2.49,.86,-.53,-.001,base,0xac7757,'tile')
  floor(B,.86,3.83,-2.33,.001,base,0xac7757,'tile')
  floor(B,0,4.13,0,2.46,base,0xa87152,'tile')
  floor(B,-2.41,-1.86,-1.27,-.53,base,0xa87152,'tile')
  floor(B,-.40,.86,-.97,-.53,base,0xa87152,'tile')
  cellarEntrance(B)
  // Close the hollow below the rising stair and between its turn and
  // the side-door vestibule. The first tread remains visible to the right.
  partition(B,[-.395,.556],[1.948,.556],base,4.457)
  partition(B,[1.948,.556],[1.948,2.435],base,4.457)
  for(const side of [-1,1]){
    const z=side<0?-2.28:2.45
    partition(B,[0,z],[side<0?2.45:3.56,z],base,7.26)
    B.box(2.87,7.31,z/2,1.46,.14,Math.abs(z)+.05,walnut,'wood')
  }
  spiral(B,0,.538,.40,1.90,base,upper)
  spiral(B,0,-.53,.40,1.82,base,low)
  for(let j=0;j<12;j++){
    const v=(i,y,r=1.831)=>{const [x,,z]=cellarTread(i,r);return [x,y,z]}
    B.quad(v(j,low,1.85),v(j+1,low,1.85),v(j+1,4.44,1.85),v(j,4.44,1.85),0x746659,'stone')
    for(let k=0;k<21;k++){
      const y=low+k*.304
      B.quad(v(j,y),v(j+.968,y),v(j+.968,y+.294),v(j,y+.294),ashlar[(j+5*k)%6],'stone')
    }
  }
  // The right-hand door at the end of the passage opens into a
  // short stone return. It conceals the long view to Lower Starr.
  floor(B,-2.4,4.12,-2.48,1.8,low,0x988570,'stone')
  partition(B,[-2.35,-2.46],[4.14,-2.46],low,1.33,0x8e7e6b,'stone')
  partition(B,[-2.35,1.72],[4.14,1.72],low,1.33,0xb0997d,'stone')
  partition(B,[4.1,-2.46],[4.1,-.20],low,1.33,0x978473,'stone')
  partition(B,[-2.29,-2.46],[-2.29,1.74],low,1.33,0x96513e,'brick')
  partition(B,[2.09,-.25],[2.09,1.73],low,1.33,0x938272,'stone')
  partition(B,[-2.29,-.25],[1.00,-.25],low,1.31,0x938272,'stone')
  partition(B,[1,-.25],[2.09,-.25],.32,1.31,0x8e7d6b,'stone')
  for(const x of [1.012,2.02])B.box(x,-.825,-.253,.085,2.25,.19,walnut,'wood')
  B.box(1.54,.32,-.253,1.156,.122,.19,oak,'wood')
  floor(B,-2.31,4.10,-.25,1.74,1.295,0xc7b591,'plaster',false)
  floor(B,.86,4.10,-2.48,-.25,1.295,0x8d7962,'stone',false)
  for(let row=0;row<10;row++){
    for(let j=0;j<8;j++){
      const a=Math.max(-2.43,-2.45+.391*(j-(row%2)*.5)),b=Math.min(-.33,a+.38)
      if(a<b)B.box(4.035,low+.16+.31*row,(a+b)/2,.054,.302,b-a,
        [0x807365,0x736454,0x938276,0x786958][(row+j*3)%4],'stone')
    }
  }
  B.light(-1.15,1.67,-1.54,3.8,1.48,0xffd291)
  B.light(1.48,.62,-1.68,2.8,.97,0xffbb79)
  // Blot retains its writing desk under the west entry.
  B.box(-1.863,-1.14,.736,.772,.092,1.78,oak,'wood')
  B.solid(-1.863,-1.53,.736,.772,.85,1.78)
  for(const z of [.04,1.46])B.box(-1.86,-1.54,z,.69,.78,.148,walnut,'wood')
  for(let j=0;j<18;j++){
    B.box(-1.795,-1.08+j*.0148,.16,.447,.014,.29,j%3?0xc7ac82:0xe9d6bf,'plain',Math.sin(j)*.091)
    B.box(-2.09,-.416,.033+(j%9)*.155,.27,.42,.136,[oak,trim,0x355351,0x943537][j%4],'wood')
  }
  B.box(-2.074,-.67,.56,.41,.093,1.86,walnut,'wood')
  sconce(B,-.39,.018,-.17)
  sconce(B,2.83,.045,-2.38)
  B.light(2,.65,.87,3.8,1.2)

  // Side entrance. Look right (west) for the tower, left toward the
  // office passage, or turn down the tighter flight to the Elmer Room.
  floor(B,3.83,5.93,-2.39,.036,base+.001,0xab7656,'tile')
  floor(B,2.24,4.19,-2.81,-2.32,base,0xae8059,'tile')
  floor(B,4.09,5.93,-.03,2.64,base,0x8a5740)
  partition(B,[3.87,-2.31],[5.96,-2.39],base,4.48)
  partition(B,[3.56,2.45],[5.93,2.70],base,4.48)
  partition(B,[5.91,-2.40],[5.91,-1.92],base,4.46)
  partition(B,[5.91,-.38],[5.91,2.75],base,4.46)
  partition(B,[5.91,-1.92],[5.91,-.38],3.69,4.46,walnut,'wood')
  for(const z of [-1.96,-.34])B.box(5.84,2.63,z,.146,2.5,.122,oak,'wood')
  B.box(5.82,3.71,-1.15,.19,.17,1.85,walnut,'wood')
  for(const x of [2.41,3.91])B.box(x,2.58,-2.39,.12,2.37,.45,walnut,'wood')
  B.box(3.16,3.78,-2.38,1.76,.19,.47,oak,'wood')
  // Wainscot, ironwork and portraits continue through the vestibule.
  for(let i=0;i<6;i++){
    const x=1.947+i*.36
    B.box(x,1.84,2.349,.349,.839,.069,walnut,'wood')
    B.box(x,1.835,2.291,.28,.72,.048,oak,'wood')
  }
  B.box(2.91,2.31,2.285,2.28,.11,.17,walnut,'wood')
  sconce(B,3.38,3.18,2.362,-1)
  partition(B,[4.12,.035],[4.12,2.56],base,4.52)
  // President's writing room behind the right jamb.
  for(const z of [.35,2.04]){
    B.box(5.54,1.85,z,.55,.87,.32,walnut,'wood')
    for(let i=0;i<3;i++)B.box(5.25,1.57+i*.28,z,.076,.21,.29,oak,'wood')
  }
  B.box(5.51,2.30,1.19,.685,.057,2.09,oak,'wood')
  B.rod([5.51,2.31,1.74],[5.51,2.73,1.74],.024,bronze,'metal')
  B.rod([5.51,2.67,1.74],[5.51,2.88,1.74],.19,0xffda8c,'emit',.098)
  B.glow(5.51,2.67,1.74,.55)
  B.light(5.11,2.63,1.58,2.9,2.18)
  for(let j=0;j<6;j++)B.box(5.43,2.34+j*.032,.62,.38,.03,.26,0xd3be9c,'plain',Math.sin(j)*.13)
  B.solid(5.52,1.856,1.19,.65,.91,2.09)
  sconce(B,4.77,3.23,-2.294)
  sconce(B,.65,3,-2.203)
  // Cover the narrow space between the curved shell and the upper
  // landings, closing the timber soffit above the vestibule.
  B.box(4.57,4.48,0,4.94,.095,4.675,walnut,'wood')
  B.box(1.359,4.482,-1.405,1.555,.094,1.735,walnut,'wood')
  // The west tower landing opens onto the two upper offices.
  floor(B,.10,2.11,-.51,.538,upper,0x976040)
  floor(B,1.94,6.85,-.66,.66,upper,0x8f5a39)
  floor(B,2.11,6.83,-2.26,-.65,upper,0x885030)
  floor(B,2.11,6.83,.65,2.33,upper,0x906041)
  for(const side of [-1,1]){
    const z=side*.783
    const lim=side<0?-2.25:2.32
    partition(B,[2.12,z],[3.76,z],upper,7.18,walnut,'wood')
    partition(B,[5.03,z],[6.84,z],upper,7.18,walnut,'wood')
    partition(B,[3.76,z],[5.03,z],6.78,7.16,walnut,'wood')
    partition(B,[2.12,z],[2.12,lim],upper,7.24)
    partition(B,[2.12,lim],[6.82,lim],upper,7.18,0x796453,'wood')
    for(const x of [3.75,5.04])B.box(x,5.76,z,.108,2.32,.215,old,'wood')
    for(const x of [2.34,3.56,5.18,6.51])B.box(x,5.79,z*.92,.068,2.32,.096,trim,'wood')
    B.box(4.41,4.994,side*2.051,2.7,.778,.39,walnut,'wood')
    B.box(4.41,5.40,side*2.05,2.77,.058,.441,old,'wood')
    B.solid(4.41,4.99,side*2.051,2.76,.837,.43)
    for(let i=0;i<16;i++) {
      const x=3.18+i*.15
      if(side<0){
        const h=.21+.13*Math.sin(i*43.69)
        B.rod([x,5.43,side*2.04],[x,5.43+h,side*2.04],.056,i%3?0x546353:0x6d3820,'glass',.053)
        B.rod([x,5.43+h,side*2.04],[x,5.51+h,side*2.04],.021,0x473e23)
      }else{
        B.box(x,5.72,side*2.07,.123,.51+.1*Math.cos(i),.25,i%2?0x483526:0x763535,'wood')
      }
    }
    sconce(B,4.29,6.47,side*2.17,-side)
  }
  partition(B,[.111,-.54],[.111,.548],upper,7.112,plaster)
  // Upper rise turns back around the tower to the Ibis room.
  spiral(B,0,-.508,.414,1.814,upper,7.22,-1)
  floor(B,-2.01,2.11,-.515,.535,7.22,0x886044)
  for(const side of [-1,1]){
    const z=side*.524
    const from=side===1?-1.97:-.34
    partition(B,[from,z],[2.1,z],7.22,9.904)
  }
  B.box(4.47,7.143,0,4.78,.072,4.56,oak,'wood')
  B.box(2.105,8.4,-1.48,.13,2.61,1.37,walnut,'wood')
  B.box(2.105,8.4,1.48,.13,2.61,1.37,walnut,'wood')
  B.light(3.11,6.61,.17,4.19,1.55)
  B.light(6.37,6.47,.07,4.29,1.48)
  B.light(-.03,8.89,-.21,4.09,1.5)
  // Dressed stone at the ground-floor landing. Joints alternate and
  // continue around the outer curve of the stair.
  const stones=[0x998874,0xb19d88,0x9a8d7e,0xa59a85,0xb0a188]
  for(let row=0;row<3;row++)for(let i=0;i<6;i++){
    const left=Math.max(.908,(i-row%2*.5)*.475)
    const right=Math.min(2.33,(i+1-row%2*.5)*.475)
    if(right>left)B.box((left+right)/2,1.576+row*.305,-2.208,right-left-.012,.294,.058,stones[(row+3*i)%5],'stone')
  }
  B.box(1.624,2.365,-2.173,1.409,.081,.132,oak,'wood')
  // Original, small gilt-framed silhouettes made from simple shapes.
  const coats=[0x342539,0x6f3935,0x324652,0x43513a,0x5b5043]
  function portrait(x,y,z,a,w,i){
    const dx=Math.sin(a),dz=Math.cos(a)
    const panel=(off,v,width,height,d,col)=>B.box(x+dx*off,y+v,z+dz*off,width,height,d,col,'wood',a)
    panel(.0,0,w,w*1.3,.055,old)
    panel(.025,0,w*.91,w*1.21,.03,bronze)
    panel(.046,0,w*.82,w*1.12,.029,i%2?0x72503b:0x364049)
    panel(.052,-w*.36,w*.45,w*.36,.022,coats[i%5])
    B.ball(x+dx*.07,y+.12*w,z+dz*.07,.117*w,.186*w,.117*w,i%3?0xca9267:0xab7756)
    B.ball(x+dx*.052,y+.239*w,z+dz*.052,.132*w,.11*w,.132*w,trim)
    panel(.076,-w*.14,w*.157,w*.11,.022,0xf2dbc1)
    panel(.07,-w*.638,w*.316,.05,.021,bronze)
  }
  addPresidentDetail(B,portrait)
  portrait(2.58,3.26,2.308,pi,.94,3)
  portrait(.215,3.119,-.477,0,.643,8)
  portrait(.968,3.133,-1.395,pi/2,.809,2)
  portrait(.176,2.894,.492,pi,.66,3)
  portrait(1.17,3.071,.499,pi,.75,4)
  portrait(2.009,3.146,1.364,pi/2,.76,3)
  portrait(.182,5.973,0,pi/2,.621,0)
  sconce(B,.601,3.178,-.477)
  portrait(1.466,3.15,-2.194,0,.814,3)
  portrait(2.073,2.88,-2.194,0,.324,6)
  portrait(2.073,3.414,-2.194,0,.324,1)
  portrait(4.165,2.968,-2.245,0,.51,2)
  portrait(5.419,2.978,-2.285,0,.628,4)
  portrait(3.611,3.126,2.342,pi,.716,0)
  for(const s of [-1,1]){
    for(const x of [2.98,5.84])portrait(x,5.99,.723*s,s<0?0:pi,.759,Math.floor(x*3)+s)
    for(let j=0;j<6;j++){
      const a=.243+.513*j,c=Math.cos(a),v=Math.sin(a)*s
      const r=s>0?1.853:1.765,x=r*c,z=(s>0?.538:-.508)+r*v
      const y=s>0?upper-3.2*a/pi:upper+2.62*a/pi
      portrait(x,y+1.504,z,Math.atan2(-c,-v),.499+(j%3)*.068,j+(s+2)*4)
    }
    for(const x of [-.092,.851,1.663])if(s>0||x>.1)portrait(x,8.557,s*.461,s>0?pi:0,.547,Math.floor(x*4)+6)
  }
}
