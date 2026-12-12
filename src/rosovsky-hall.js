// Harvard Hillel, Rosovsky Hall. Cambridge object 742 (424-7).
// Mount Auburn runs along the U axis; D runs toward Mount Auburn. The plan
// and the three vault profiles were measured in the municipal triangle mesh.
// Safdie's plan, entry photograph, court and aerial views give the openings,
// circular trellis, entry lantern and standing seams. Current doors and stair:
// https://www.safdiearchitects.com/projects/harvard-rosovsky-hall
// https://www.cambridgema.gov/assess/PropertyDatabase/161-94
// https://thumbnails.thecrimson.com/photos/2019/09/12/203842_1339119.jpg.1200x800_q95_crop-smart_upscale.jpg
import {createElevationBatch,elevationFrame as frame} from './house-upgrades.js'

const tau=2*Math.PI
const stone=0xc4b4a5,light=0xe0d3c3,shadow=0x938373,iron=0x393b3e,white=0xe5e4dc
const zinc=0xbcbfc6,steel=0x757c83,trim=0xbcb7a5,bronze=0x484543
const pane='solid-hillel-room',brick='kirk-masonry'
const world=(u,y,d)=>[-28.9+.9146*u+.4044*d,y,-27.38+.4044*u-.9146*d]
function side(u,d,U,D){
  const [x,,z]=world(u,0,d),[X,,Z]=world(U,0,D)
  const f=frame((x+X)/2,(z+Z)/2,z-Z,X-x)
  f.width=Math.hypot(X-x,Z-z)
  return f
}

// Small free-standing metal members. A triangular section keeps the truss
// visible from above and below without spending a draw call on each member.
function rod(B,a,b,w,c){
  const [x,y,z]=b.map((v,i)=>v-a[i]),n=Math.hypot(x,y,z),r=Math.hypot(x,z)
  const s=r>1e-6?[z/r,0,-x/r]:[1,0,0]
  const t=[y*s[2]/n,(z*s[0]-x*s[2])/n,-y*s[0]/n]
  const p=(v,i)=>v.map((d,j)=>d+w*.60*(s[j]*Math.cos(i*tau/3)+t[j]*Math.sin(i*tau/3)))
  for(let i=0;i<3;i++)B.quad('solid',c,p(a,i),p(b,i),p(b,i+1),p(a,i+1))
}

function brickwork(B,f,l,r,b,t){
  if(r-l<=.001||t-b<=.001)return
  const corners=[[l,b],[r,b],[r,t],[l,t]]
  for(const ids of [[0,1,2],[0,2,3]])B.tri(brick,0xfbded5,ids.map(i=>f.at(...corners[i],0)),
    ids.map(i=>[corners[i][0]/5.37,corners[i][1]/4.60]))
}

function glazed(B,f,x,b,w,h,n=3,rows=4,d=0,depth=.185,paint=trim,door=false){
  const l=x-w/2,r=x+w/2,t=b+h,back=d-depth
  for(const k of [l,r])B.quad('solid',shadow,f.at(k,b,d),f.at(k,t,d),f.at(k,t,back),f.at(k,b,back))
  for(const y of [b,t])B.quad('solid',shadow,f.at(l,y,d),f.at(r,y,d),f.at(r,y,back),f.at(l,y,back))
  B.panel(f,w<.60?'solid-glass':pane,x,b,back,w,h,w<.60?0x4a5054:0x818b8e)
  for(let i=0;i<=n;i++)B.block(f,l+i*w/n,b,back+.038,door?.102:.036,h,.087,paint)
  for(let i=0;i<=rows;i++)B.block(f,x,b+h*i/rows-.018,back+.038,w,door?.132:.035,.077,paint)
  if(door){
    B.block(f,x,b,back+.048,w,.19,.085,paint)
    B.block(f,x,b+1.02,back+.038,w,.064,.07,paint)
  }
}

// Warm ashlar frame and the ROSOVSKY inscription cut into the entrance lintel.
const letters={
 R:[[[0,0],[0,1],[.66,1],[1,.86],[1,.62],[.66,.48],[0,.48]],[[.5,.48],[1,0]]],
 O:[[[.18,0],[.82,0],[1,.18],[1,.82],[.82,1],[.18,1],[0,.82],[0,.18],[.18,0]]],
 S:[[[1,.88],[.82,1],[.18,1],[0,.85],[0,.7],[.18,.56],[.82,.44],[1,.3],[1,.15],[.82,0],[.18,0],[0,.12]]],
 V:[[[0,1],[.5,0],[1,1]]], K:[[[0,0],[0,1]],[[1,1],[0,.48],[1,0]]], Y:[[[0,1],[.5,.5],[1,1]],[[.5,.5],[.5,0]]]
}
function inscription(B,f){
  for(const [index,char] of [...'ROSOVSKY'].entries()){
    const pos=(p,d)=>f.at((index-3.5)*.161+(p[0]-.5)*.117,3.873+p[1]*.155,d)
    for(const path of letters[char])for(let j=1;j<path.length;j++){
      rod(B,pos(path[j-1],.014),pos(path[j],.014),.029,0x887765)
      rod(B,pos(path[j-1],.029),pos(path[j],.029),.019,light)
    }
  }
}

function entranceWall(B,f,front){
  const half=f.width/2
  for(const x of [-half+.09,-1.079,1.079,half-.09])B.block(f,x,.04,-.062,.192,10.77,.33,stone)
  B.block(f,0,.01,-.08,f.width,.817,.27,shadow)
  for(const [b,h] of [[3.47,.96],[7.08,.99]]){
    B.block(f,0,b,-.122,f.width,h,.254,0xb9a798)
    for(const y of [b,b+h-.213])B.block(f,0,y,.021,f.width,.213,.144,stone)
    for(const x of [-1.724,-.941,.941,1.724])B.block(f,x,b,.03,.125,h,.11,stone)
  }
  for(const [b,h] of [[.82,2.65],[4.43,2.65]]){
    const door=front&&b<1
    const w=half-1.34
    for(const s of [-1,1])glazed(B,f,s*(1.17+w/2),b,w,h,1,4,.044,.153,white)
    glazed(B,f,0,b,1.98,h,door?2:4,door?1:4,.044,.167,white,door)
  }
  B.block(f,0,9.80,-.08,f.width,.20,.25,stone)
  B.block(f,0,10.48,-.12,f.width,.38,.34,stone)
  if(!front)return
  B.fine(()=>{
    inscription(B,f)
    // Two brushed steel pulls forming a circle across the glass meeting rail.
    for(const sign of [-1,1]){
      const p=a=>f.at(sign*(.04+.346*Math.sin(a)),1.899+.346*Math.cos(a),.096)
      for(let j=0;j<14;j++)rod(B,p(tau*j/28),p(tau*(j+1)/28),.037,white)
      for(const y of [1.553,2.245])B.block(f,sign*.042,y,.027,.04,.036,.16,steel)
    }
    B.block(f,1.766,1.89,.118,.103,.242,.075,iron)
    B.panel(f,'solid',1.766,2.05,.157,.066,.043,0x99ae86)
  })
}

// The open lantern supports a shallow glazed cap. Its lattice is suspended
// below the rim as an inverted cone, visible from the front stair.
function lantern(B,f,height){
  // The coarse city solid stops at the open lintel. Use the higher
  // inventory elevation for the crest of the glass cap.
  const p=(r,h,a)=>f.at(r*Math.cos(a),h,-1.88+r*Math.sin(a))
  const ribs=16,n=6
  for(let i=0;i<ribs;i++){
    const a=i*tau/ribs,b=(i+1)*tau/ribs
    const cap=(k,theta)=>p(1.64*Math.cos(k*tau/(4*n)),10.846+(height-10.846)*Math.sin(k*tau/(4*n)),theta)
    for(let j=0;j<n;j++){
      const a0=cap(j,a),a1=cap(j+1,a),b1=cap(j+1,b),b0=cap(j,b)
      if(j===n-1)B.tri('solid-dome',0x82b7cd,[a0,b0,a1])
      else B.quad('solid-dome',0x82b7cd,a0,b0,b1,a1)
      if(i%2===0)rod(B,a0,a1,.024,steel)
    }
    rod(B,cap(0,a),cap(0,b),.084,bronze)
    rod(B,cap(2,a),cap(2,b),.022,steel)
    const cone=(k,theta)=>p(k*.397,9.01+k*.446,theta)
    for(let k=0;k<4;k++){
      rod(B,cone(k,a),cone(k+1,a),.034,iron)
      if(k!==0){
        rod(B,cone(k,a),cone(k,b),.032,iron)
        rod(B,cone(k,a),cone(k+1,b),.029,iron)
      }
    }
  }
  for(const s of [-1,1])for(const t of [-1,1])rod(B,f.at(s*1.68,10.7,-1.88+t*1.68),f.at(s*1.12,10.79,-1.88+t*1.12),.076,iron)
}

// Five shallow granite treads turn back at the left cheek toward Mt Auburn.
function forecourt(B,f){
  for(let k=0;k<5;k++){
    const y=.164*k,d=3.04-k*.31,w=2.62-k*.102
    const points=[[-3.96,-1.48],[-3.96,-1.13],[-w,d],[w,d],[w,0],[1.77,-.24],[-1.8,-.24]]
    const p=(i,y)=>f.at(points[i][0],y,points[i][1])
    for(let j=0;j<points.length;j++){
      const i=(j+1)%points.length
      B.quad('solid',0xafa294,p(i,y),p(j,y),p(j,y+.164),p(i,y+.164))
      B.tri('solid',light,[f.at(0,y+.164,.15),p(i,y+.164),p(j,y+.164)])
      if(j===2)B.block(f,0,y+.122,d+.009,2*w,.041,.031,stone)
    }
  }
  // Raised planter beside the stair and the curved west bay.
  B.block(f,3.056,.02,.31,1.56,.616,4.73,stone)
  B.block(f,3.056,.632,.31,1.594,.103,4.752,light)
  B.block(f,3.056,.735,.31,1.328,.025,4.53,0x453c31)
  for(let j=0;j<7;j++){
    const d=2.16-j*.62,u=3.05+.083*Math.sin(j*1.98),height=.47+.153*Math.sin(j*3.65)
    const ring=(k,r,h)=>f.at(u+r*Math.cos(k*tau/8),.758+h*height+.038*Math.sin(k*1.84+j),d+r*.693*Math.sin(k*tau/8))
    for(let k=0;k<8;k++){
      B.quad('kirk-hedge',0xd3d991,ring(k,.44,0),ring(k+1,.44,0),ring(k+1,.66,.52),ring(k,.66,.52),[.56,.76])
      B.quad('kirk-hedge',0xd0e09f,ring(k,.66,.52),ring(k+1,.66,.52),ring(k+1,.43,.97),ring(k,.43,.97),[.56,.76])
      B.tri('kirk-hedge',0xe1eaad,[ring(k,.43,.97),ring(k+1,.43,.97),f.at(u,.759+height,d)])
    }
  }
  for(const s of [-1,1]){
    const x=s*1.98
    for(const [d,y] of [[3.14,.021],[1.65,.807]])B.block(f,x,y,d,.046,.976,.046,iron)
    for(const [a,b] of [[[3.14,1.01],[2.88,1.01]],[[2.88,1.01],[1.48,1.779]],[[1.48,1.779],[1.23,1.779]]]){
      rod(B,f.at(x,a[1],a[0]),f.at(x,b[1],b[0]),.057,iron)
    }
  }
}

// Two stories of red, dark-fired brick with paired horizontal limestone
// courses. The service side is mostly blank, as is the corner by the stair.
function masonryWall(B,f,openings=[],top=7.77){
  const half=f.width/2
  for(const [b,t,y] of [[.78,3.42,0],[4.45,7.08,1]]){
    let left=-half
    for(const [x,w,rows=4,storey=-1] of openings){
      if(storey!==-1&&storey!==y)continue
      brickwork(B,f,left,x-w/2,b,t)
      glazed(B,f,x,b,w,t-b,w>2?4:2,rows)
      for(const s of [-1,1])B.block(f,x+s*(w/2+.044),b,.005,.089,t-b,.13,stone)
      left=x+w/2
    }
    brickwork(B,f,left,half,b,t)
  }
  brickwork(B,f,-half,half,3.72,4.15)
  for(const [y,h] of [[.005,.78],[3.42,.30],[4.15,.30],[7.08,top-7.08]])B.block(f,0,y,-.05,f.width+.035,h,.174,stone)
  B.block(f,0,top-.08,.006,f.width+.045,.08,.152,shadow)
  B.fine(()=>{
    for(let x=-half+1.21;x<half;x+=1.21)B.panel(f,'solid',x,7.095,.040,.012,top-7.19,shadow)
    B.panel(f,'solid',0,.461,.042,f.width,.018,shadow)
  })
}

function wings(B){
  const wall=(u,d,U,D,openings,h)=>masonryWall(B,side(u,d,U,D),openings,h)
  wall(-16.92,14.45,-14.42,11.97)
  // Drum around the spiral stair between the lantern and library.
  const spiral=[[-14.42,11.97],[-14.97,11.30],[-15.35,10.37],[-15.59,9.31],[-15.49,8.29],[-14.96,7.36],[-14.39,6.69],[-15.50,6.68]]
  for(let i=1;i<spiral.length;i++)wall(...spiral[i-1],...spiral[i])
  wall(-15.50,6.68,-15.35,-4.92,[[-3.257,3.79],[-.46,1.29],[1.25,1.29],[3.81,2.73]],8.10)
  wall(-15.35,-4.92,-15.70,-6.17)
  wall(-15.70,-6.17,-15.73,-18.96,[[-3.46,2.37],[1.01,1.32],[3.49,1.32]])
  wall(-15.73,-18.96,-8.82,-18.94,[[.23,1.25]])
  wall(-8.82,-18.94,-6.51,-19.03,[[-.04,1.91]])
  wall(-6.51,-19.03,4.53,-19.06,[[-3.69,1.74,4,1],[-1.43,1.74,4,1],[.83,1.74,4,1],[3.09,1.74,4,1]])
  wall(4.53,-19.06,4.24,-15.23)
  // Twin barrel ends on Plympton. Tall louvered grilles, not storefronts.
  for(const d of [-11.335,12.985]){
    const f=side(5.24,d-3.905,5.24,d+3.905)
    masonryWall(B,f,[],7.98)
    B.block(f,0,4.43,.076,1.43,2.66,.161,trim)
    B.panel(f,'solid',0,4.53,.162,1.27,2.48,steel)
    B.fine(()=>{for(let j=0;j<28;j++)B.block(f,0,4.57+j*.087,.175,1.265,.03,.068,0x969798)})
  }
  wall(4.24,-15.23,5.24,-15.24)
  wall(5.23,-7.43,4.05,-7.43)
  wall(4.05,-7.43,3.23,-5.95)
  wall(3.31,7.57,4.24,9.08)
  wall(4.24,9.08,5.24,9.08)
  wall(5.23,16.89,-6.42,16.90,[[4.08,1.087]],7.98)
  const joint=side(-6.42,16.90,-7.66,16.99)
  glazed(B,joint,0,.08,1.24,7.68,1,9,0,.245,bronze)
  const blank=side(-7.66,16.99,-11.65,17.10)
  masonryWall(B,blank)
  B.block(blank,.04,.015,.002,.89,2.34,.124,0xaa9785)
  for(const y of [.46,1.01,2.25])B.panel(blank,'solid',.04,y,.066,.883,.015,shadow)
  B.block(blank,-.26,4.52,.074,.177,.122,.185,0x9a3534)
  wall(-11.65,17.10,-11.82,14.77)
}

// Metal-clad vaults. Recover the actual eave, springline and crown heights
// from Cambridge rather than interpreting the curved roofs as dormer gables.
function vault(B,f,length,spring,rise,vent=false){
  const r=f.width/2
  const arc=(angle,d,o=0)=>f.at((r+o)*Math.sin(angle),spring+(rise+o)*Math.cos(angle),d)
  const segments=24
  for(let j=0;j<segments;j++){
    const a=(j/segments-.5)*Math.PI,b=((j+1)/segments-.5)*Math.PI
    const skylight=j===11||j===12
    B.quad(skylight?'solid-glass':'solid',skylight?0x638496:zinc,arc(a,0),arc(b,0),arc(b,-length),arc(a,-length))
    if(j===11||j===13)rod(B,arc(a,0,.025),arc(a,-length,.025),.054,steel)
    for(const z of [0,-length]){
      const c=vent&&z===0?0x57595a:0xb4b6ba
      B.tri('solid',c,[f.at(0,spring,z),arc(a,z),arc(b,z)])
      B.quad('solid',steel,arc(a,z),arc(b,z),arc(b,z,.064),arc(a,z,.064))
    }
    B.fine(()=>{
      for(let k=0;k<=12;k++){
        const d=-length*k/12
        B.quad('solid',skylight?trim:0x969a9f,arc(a,d,.022),arc(b,d,.022),arc(b,d-.03,.022),arc(a,d-.03,.022))
      }
    })
  }
  for(const d of [0,-length])B.block(f,0,7.732,d,f.width,spring-7.73,.066,stone)
  for(const s of [-1,1])B.block(f,r*s,7.732,-length/2,.07,spring-7.73,length,stone)
  if(!vent)B.fine(()=>{
    for(let i=1;i<=3;i++){
      const u=r*Math.sqrt(1-(i/4)**2)
      B.panel(f,'solid',0,spring+rise*i/4,.017,2*u,.019,0x989698)
    }
  })
  if(vent)B.fine(()=>{
    for(let j=0;j<23;j++){
      const kh=(j+.3)/23
      B.block(f,0,spring+rise*kh,.01,r*2*Math.sqrt(1-kh*kh),.048,.088,0x868583)
    }
  })
}

function roof(B,values){
  // Retain the municipal mesh for the flat roof, service structures and
  // spiral skylight base. Exclude its three vaults and closed lantern box.
  for(let i=0;i<values.length;i+=9){
    const tri=[0,3,6].map(j=>[values[i+j],values[i+j+1],values[i+j+2]])
    const h=Math.max(...tri.map(p=>p[1]))
    if(tri.some(p=>p[1]<7.76))continue
    const equipment=tri.every(([x,,z])=>.9146*(x+28.9)+.4044*(z+27.38)<-7&&.4044*(x+28.9)-.9146*(z+27.38)<-6)
    const stair=h<8.65&&tri.every(([x,,z])=>.9146*(x+28.9)+.4044*(z+27.38)<-6.34&&.4044*(x+28.9)-.9146*(z+27.38)>6.9)
    if(h<7.79||equipment||stair)B.tri('solid',h<7.79?0x948f89:steel,tri)
  }
  vault(B,side(5.24,-15.24,5.24,-7.43),11.66,7.98,2.88)
  vault(B,side(5.24,9.08,5.24,16.89),11.66,7.98,2.88)
  vault(B,side(-8.94,6.75,-15.50,6.68),11.60,8.10,2.68,true)
  const skylight=side(-14.23,11.78,-11.56,14.52)
  for(const s of [-1,1]){
    const p=(a,k)=>skylight.at(a,7.78+.97*k,2.02+s*1.91*(1-k))
    B.quad('solid-glass',0x56788f,p(-1.72,0),p(1.72,0),p(1.72,1),p(-1.72,1))
    for(let j=0;j<=6;j++)rod(B,p((j-3)*.57,0),p((j-3)*.57,1),.053,bronze)
    B.tri('solid-glass',0x779397,[p(1.72*s,0),p(1.72*s,1),skylight.at(1.72*s,7.78,2.02-s*1.91)])
  }
}

function courtyard(B){
  // Circular court. The paired uprights of the open trellis complete the
  // circle of the glazed wall while leaving the Plympton approach passable.
  const xy=(a,r=7.83)=>[-.73+r*Math.cos(a),.8+r*Math.sin(a)]
  const p=(a,r,y)=>world(xy(a,r)[0],y,xy(a,r)[1])
  const sectors=30
  for(let i=0;i<sectors;i++){
    const a=(i-5)*tau/sectors,b=a+tau/sectors
    const f=side(...xy(b),...xy(a)),w=f.width
    if(i>=10){
      B.block(f,0,.036,.002,w+.04,.18,.18,stone)
      B.block(f,0,3.579,.012,w+.04,.315,.238,shadow)
      B.block(f,0,7.42,.017,w+.04,.364,.26,stone)
      for(const y of [.215,3.888])glazed(B,f,0,y,w,3.525,2,4,0,.119,bronze)
    }
    for(const r of [7.46,7.99]){
      if(i<10||r<7.8){
        const [u,d]=xy(a,r),[x,,z]=world(u,0,d)
        const column=frame(x,z,f.nx,f.nz)
        B.block(column,0,.027,0,.125,7.335,.153,trim)
        B.block(column,0,.027,0,.181,.23,.204,shadow)
      }
      for(const y of [7.335,7.885])B.quad('solid',trim,p(a,r,y),p(b,r,y),p(b,r,y+.055),p(a,r,y+.055))
      B.quad('solid',trim,p(a,r,7.35),p(b,r,7.35),p(b,r+.049,7.35),p(a,r+.049,7.35))
      B.fine(()=>{
        for(let j=0;j<4;j++){
          const t=a+j*(b-a)/4
          rod(B,p(t,r,7.35),p(t,r,7.913),.026,trim)
          if(r<7.8)rod(B,p(t,r,7.93),p(t,8.0,7.93),.04,trim)
        }
      })
    }
    B.block(f,w/2,7.291,.039,.141,.109,.682,trim)
    B.tri('solid',0xb5a493,[world(-.73,.055,.8),p(a,7.93,.055),p(b,7.93,.055)])
    B.quad('solid',shadow,p(a,7.94,.01),p(b,7.94,.01),p(b,7.94,.055),p(a,7.94,.055))
  }
  // Two thin splays bring the circular glazing into the short straight
  // masonry returns from the measured survey at either end.
  for(const [a,u,d] of [[tau/6,3.31,7.57],[-tau/6,3.23,-5.95]]){
    const f=side(...xy(a),u,d)
    B.panel(f,'solid',0,.02,0,f.width+.115,7.74,trim)
  }
  B.fine(()=>{
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const u=-.73+i*3.37,d=.8+j*3.37
      const square=(mat,c,h,s)=>B.quad(mat,c,world(u-s,h,d-s),world(u+s,h,d-s),world(u+s,h,d+s),world(u-s,h,d+s),[s*.40,s*.49])
      square(brick,0xcfb7aa,.064,1.57)
      square('solid',0xbaa997,.071,1.377)
      square(brick,0xc1a799,.077,1.313)
    }
  })
}

function frontage(B){
  // Low brick wall along Mt Auburn, with iron pickets between capped piers.
  const f=side(5.48,19.32,-6.72,19.32),pitch=f.width/5
  for(let j=0;j<=5;j++){
    const x=-f.width/2+j*pitch
    const [px,,pz]=f.at(x,0,0)
    for(let k=0;k<4;k++){
      const n=tau*k/4,a=f.nx*Math.cos(n)-f.nz*Math.sin(n),b=f.nz*Math.cos(n)+f.nx*Math.sin(n)
      B.panel(frame(px,pz,a,b),brick,0,.006,.212,.424,1.187,0xe0c4b5,[.08,.25])
    }
    B.block(f,x,1.17,0,.492,.121,.49,stone)
    if(j===5)break
    const c=x+pitch/2
    B.block(f,c,.02,0,pitch,.208,.243,stone)
    for(const y of [.24,1.13])B.block(f,c,y,0,pitch,.038,.048,iron)
    B.fine(()=>{for(let k=1;k<14;k++)B.block(f,x+.20+k*(pitch-.40)/14,.237,0,.022,.91,.023,iron)})
  }
}

export function addRosovskyHall(T,scene,values,height=12.60){
  const name='Rosovsky Hall · Harvard Hillel'
  const B=createElevationBatch(T,scene,new URL('../assets/textures/',import.meta.url),name,[brick])
  B.setHouse('rosovsky')
  const corners=[[-14.31,17.21],[-16.92,14.45],[-14.23,11.78],[-11.56,14.52]]
  const front=side(...corners[0],...corners[1])
  for(let i=0;i<4;i++)entranceWall(B,side(...corners[i],...corners[(i+1)%4]),i===0)
  B.block(front,0,7.68,-1.86,3.72,.16,3.78,shadow)
  lantern(B,front,height)
  forecourt(B,front)
  wings(B)
  roof(B,values)
  courtyard(B)
  frontage(B)
  B.finish()
  const group=scene.getObjectByName(name)
  group.userData.webAnchor=true
  const dome=group.getObjectByName('rosovsky/solid-dome')
  Object.assign(dome.material,{transparent:true,opacity:.61,depthWrite:false})
  dome.userData.noPlayerCollision=true
  return group
}
