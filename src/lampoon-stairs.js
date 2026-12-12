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
// Stone winders and Moravian tile risers, eased collision surface and two continuous rails.
// A continuous ramp beneath each flight keeps mouse, keyboard and thumbstick
// traversal smooth when the player's shoulders straddle several narrow steps.
function spiral(B,cx,cz,inner,outer,y0,y1,direction=1){
  const count=18
  const on=(angle,r,h)=>[cx+direction*Math.cos(angle)*r,h,cz+direction*Math.sin(angle)*r]
  const tint=[0x914829,0xad6133,0x82503a,0x9c5135,0xa6613d]
  const at=(j,r,offset=0)=>on(pi*(1-j/count),r,y0+(y1-y0)*j/count+offset)
  B.rod([cx,Math.min(y0,y1),cz],[cx,Math.max(y0,y1),cz],inner-.02,walnut,'wood',inner-.02,24)
  B.solid(cx,(y0+y1)/2,cz,inner*1.48,Math.abs(y1-y0)-.01,inner*1.48)
  for(let j=0;j<count;j++){
    const rise=(y1-y0)/count,step=(j+.5)*rise+y0
    const p=(i,r,d=0)=>on(pi*(1-i/count),r,step+d)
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
      B.rod(at(j,r,-.02),at(j,r,.9),.021,iron,'metal')
      B.rod(at(j,r,.87),at(j+1,r,.87),.046,old,'wood')
      B.rod(at(j,r,.17),at(j+1,r,.17),.019,iron,'metal')
      if(!(r===outer&&j===count-1))B.barrier(at(j,r,-.09),at(j+1,r,-.09),at(j+1,r,.86),at(j,r,.86))
      if(j%3===0)B.ball(...at(j,r,.815),.041,.068,.041,bronze,'metal')
    }
  }
  for(const i of [0,count]){
    B.rod(at(i,outer),at(i,outer,1.02),.065,walnut,'wood')
    B.ball(...at(i,outer,1.04),.082,.083,.082,bronze,'metal')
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
    if(x<0){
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
  floor(B,0,3.83,-2.33,.035,base,0xac7757,'tile')
  floor(B,0,1.0,.035,2.55,base,0xa87152,'tile')
  for(const side of [-1,1]){
    const z=side<0?-2.28:2.45
    partition(B,[0,z],[side<0?2.45:3.56,z],base,7.26)
    B.box(2.87,7.31,z/2,1.46,.14,Math.abs(z)+.05,walnut,'wood')
  }
  // Tower spiral, coat rail and the secondary turn towards the basement.
  spiral(B,0,.538,.40,1.90,base,upper)
  spiral(B,2.586,.031,.272,1.484,base,low)
  // Basement stair enclosure and Blot, at the narrow end of the 2019 plan.
  floor(B,-2.31,4.12,-1.66,1.7,low,0x884a35,'tile')
  for(const side of [-1,1])partition(B,[-2.31,side*1.64],[4.1,side*1.67],low,1.29,0xb0997d,'stone')
  partition(B,[-2.29,-1.64],[-2.29,1.64],low,1.29,0x96513e,'brick')
  partition(B,[.86,.006],[.86,1.65],low,1.29,0xc9ad8a)
  partition(B,[.86,-1.65],[.86,.006],.41,1.29,0xc9ad8a)
  floor(B,-2.31,1.08,-1.66,1.66,1.345,0xc7b591,'plaster',false)
  for(const z of [-1.54,.03])B.box(.87,-.756,z,.17,2.42,.106,oak,'wood')
  B.box(.86,.45,-.747,.19,.146,1.73,oak,'wood')
  B.box(-1.863,-1.14,-.145,.772,.092,2.54,oak,'wood')
  B.solid(-1.863,-1.53,-.145,.772,.85,2.54)
  for(const z of [-1.27,.986])B.box(-1.86,-1.54,z,.69,.78,.148,walnut,'wood')
  for(let j=0;j<18;j++){
    B.box(-1.795,-1.08+j*.0148,-1.09,.447,.014,.29,j%3?0xc7ac82:0xe9d6bf,'plain',Math.sin(j)*.091)
    B.box(-2.09,-.416,.033+(j%9)*.155,.27,.42,.136,[oak,trim,0x355351,0x943537][j%4],'wood')
  }
  B.box(-2.074,-.67,.56,.41,.093,1.86,walnut,'wood')
  sconce(B,-.39,.018,-1.54)
  sconce(B,3.56,.045,-1.56)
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
  // Curved guard and a tiled partition around the cellar stair.
  for(let j=0;j<16;j++){
    const edge=i=>[2.585-1.542*Math.cos(pi*i/16),.03+1.542*Math.sin(pi*i/16)]
    const [u,v]=edge(j),[x,z]=edge(j+1)
    B.rod([u,1.47,v],[u,2.25,v],.018,iron,'metal')
    B.rod([u,2.24,v],[x,2.24,z],.041,oak,'wood')
    B.rod([u,1.47,v],[x,1.47,z],.033,bronze,'metal')
  }
  B.box(3.687,1.41,.024,.913,.10,.095,walnut,'wood')
  // Keep the way down in sight when arriving from Bow Street. The last
  // few balusters sit on a half-wall above the lower end of the stairs.
  partition(B,[3.05,.024],[4.09,.024],1.43,1.87,walnut,'wood')
  for(let i=0;i<8;i++){
    const x=3.064+i*.144
    B.rod([x,1.87,.024],[x,2.23,.024],.019,iron,'metal')
  }
  B.beam([3.03,2.24,.024],[4.12,2.24,.024],.071,.087,oak)
  B.box(3.06,1.869,.024,.109,.952,.11,walnut,'wood')
  B.ball(3.06,2.37,.024,.075,.089,.075,bronze,'metal')
  B.solid(3.58,2.04,.024,1.05,.46,.083)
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
  // landings, so a look over the handrail sees the timber soffit.
  B.box(4.57,4.48,0,4.94,.095,4.675,walnut,'wood')
  B.box(1.359,4.482,-1.405,1.555,.094,1.735,walnut,'wood')
  // Inscribed iron balusters in the tower overlook the west entry.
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
  // West-facing landing overlooks the hollow centre.
  for(const z of [-.55,.53]) {
    B.rod([.165,4.57,z],[.165,5.63,z],.057,oak,'wood')
    B.ball(.165,5.64,z,.078,.088,.078,bronze,'metal')
  }
  B.beam([.165,5.53,-.55],[.165,5.53,.54],.054,.056,old)
  B.barrier([.16,4.59,-.55],[.16,4.59,.54],[.16,5.52,.54],[.16,5.52,-.55])
  // Upper rise turns back around the tower to the Ibis room.
  spiral(B,0,-.508,.414,1.814,upper,7.22,-1)
  floor(B,-2.01,2.11,-.515,.535,7.22,0x886044)
  for(const side of [-1,1]){
    const z=side*.524
    const from=side===1?-1.97:-.34
    for(let x=from;x<2.08;x+=.135)B.rod([x,7.22,z],[x,8.094,z],.019,iron,'metal')
    B.beam([from,8.095,z],[2.1,8.095,z],.048,.063,old)
    B.barrier([from,7.20,z],[from,8.12,z],[2.1,8.12,z],[2.1,7.2,z])
  }
  B.box(4.47,7.143,0,4.78,.072,4.56,oak,'wood')
  B.box(2.105,8.4,-1.48,.13,2.61,1.37,walnut,'wood')
  B.box(2.105,8.4,1.48,.13,2.61,1.37,walnut,'wood')
  B.light(3.11,6.61,.17,4.19,1.55)
  B.light(6.37,6.47,.07,4.29,1.48)
  B.light(-.03,8.89,-.21,4.09,1.5)
  // Dressed stone at the ground-floor landing. Joints alternate and
  // continue up beneath the handrail on the outer curve of the stair.
  const stones=[0x998874,0xb19d88,0x9a8d7e,0xa59a85,0xb0a188]
  for(let row=0;row<3;row++)for(let i=0;i<6;i++){
    const left=Math.max(0,(i-row%2*.5)*.475)
    const right=Math.min(2.33,(i+1-row%2*.5)*.475)
    if(right>left)B.box((left+right)/2,1.576+row*.305,-2.208,right-left-.012,.294,.058,stones[(row+3*i)%5],'stone')
  }
  B.box(1.16,2.365,-2.173,2.32,.081,.132,oak,'wood')
  for(let i=0;i<18;i++){
    const point=(j,h)=>[-2.39*Math.cos(j*pi/18),1.4+j*3.2/18+h,.538+1.862*Math.sin(j*pi/18)]
    for(let k=0;k<3;k++){
      const h=k*.272
      B.quad(point(i,h),point(i+.978,h),point(i+.978,h+.26),point(i,h+.26),stones[(i+k*3)%5],'stone')
    }
    B.beam(point(i,.826),point(i+1,.826),.059,.059,old)
  }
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
  portrait(.206,3.058,-2.194,0,.56,8)
  portrait(1.466,3.15,-2.194,0,.814,3)
  portrait(2.073,2.88,-2.194,0,.324,6)
  portrait(2.073,3.414,-2.194,0,.324,1)
  portrait(4.165,2.968,-2.245,0,.51,2)
  portrait(5.419,2.978,-2.285,0,.628,4)
  portrait(3.611,3.126,2.342,pi,.716,0)
  for(const s of [-1,1]){
    for(const x of [2.98,5.84])portrait(x,5.99,.723*s,s<0?0:pi,.759,Math.floor(x*3)+s)
    for(let j=0;j<6;j++){
      const a=1.011+.348*j
      if(j<5){
        const lower=s>0?5.85-j*.507:4.395+j*.486
        portrait(2.38*Math.cos(a),lower,s*2.38*Math.sin(a),Math.atan2(-Math.cos(a),-s*Math.sin(a)),.46+(j%3)*.106,j+(s+2)*4)
      }
      portrait(2.386*Math.cos(a),s>0?6.68-j*.455:5.49+j*.48,s*2.386*Math.sin(a),
        Math.atan2(-Math.cos(a),-s*Math.sin(a)),.55,j+(s+1)*3)
    }
  }
}
