// East Atrium, Science and Engineering Complex, Allston.
// Stair direction, column grid and glazed vestibule follow Behnisch's
// ground-floor plan. Palette, furniture, louvre soffit and exhibition case:
// https://seas.harvard.edu/tour/allston/3/east-atrium
// For the visible portion of the machine and its individual counters:
// https://news.harvard.edu/gazette/story/2021/07/harvards-mark-1-finds-its-new-home/
// Dimensions of the display, individual cabinets and furniture are estimates.
const pi=Math.PI,sides=[-1,1],k=Math.SQRT1_2
const white=0xf8f6ee,off=0xdddcd5,alu=0xc3c5c0,slate=0x444547,ink=0x222528
const oak=0xdfae69,honey=0xd09851,lemon=0xf0c92a,orange=0xed9d1e
const concrete=0xbebbb2,floor=0xc3bfb4,blue=0x9dbac5,cream=0xfff1c6
const oxblood=0xa31d30,vermillion=0xd72431,turquoise=0x398da3

function post(B,x,z,b,t,r,color,material='metal',sides=10){
  B.rod([x,b,z],[x,t,z],r,color,material,r,sides)
}
function wall(B,x,z,w,d,b,t,col,mat='plain'){
  const dims=[x,(t+b)/2,z,w,t-b,d]
  B.box(...dims,col,mat)
  B.solid(...dims)
}
const up=(p,h)=>[p[0],p[1]+h,p[2]]
const along=(p,q,t)=>p.map((v,i)=>v+t*(q[i]-v))

// Keep a continuous collision pane inside each top rail, independent of
// vertical mullion spacing. All heights are relative to the deck or ramp.
function rail(B,a,b,stair=false){
  const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.36)
  const A=up(a,1.114),C=up(b,1.114)
  B.barrier(a,b,C,A)
  B.rod(A,C,.043,oak,'wood',.043,10)
  B.beam(up(a,.079),up(b,.079),.114,.11,white,'metal')
  for(let i=0;i<=count;i++){
    const p=along(a,b,i/count)
    B.beam(p,up(p,1.124),.042,.056,white,'metal')
    B.box(p[0],p[1]+.102,p[2],.133,.068,.133,alu,'metal')
    if(i===count)continue
    const q=along(a,b,(i+1)/count)
    B.quad(up(p,.13),up(q,.13),up(q,1.072),up(p,1.072),blue,'glass')
    if(stair)for(const h of [.31,.54,.77]){
      B.beam(up(p,h),up(q,h),.011,.011,alu,'metal')
    }
  }
}
function eastStair(B){
  // Each metre of plan displacement along X also moves a metre south.
  // First flight 119/13.5 to 115/17.5, second 114/18.5 to 110/22.5.
  // Clear travel width, 2.6m. Thirty-two actual risers share two ramp
  // collision planes and a flat landing, with clear headroom to the south.
  const half=1.30
  const at=(s,h,u)=>[119-s+k*u,h,13.5+s+k*u]
  for(const [a,b,y,t,n] of [[0,4,0,2.7,16],[4,5,2.7,2.7,1],[5,9,2.7,5.4,16]]){
    const points=dy=>[at(a,y+dy,-half),at(a,y+dy,half),at(b,t+dy,half),at(b,t+dy,-half)]
    B.barrier(...points(0))
    B.barrier(...points(-.267))
    B.quad(...points(-.267),white,'plain')
    for(const side of sides){
      const u=side*half,p=at(a,y,u),q=at(b,t,u)
      B.quad(up(p,-.265),up(q,-.265),up(q,.166),up(p,.166),white,'plain')
      B.barrier(up(p,-.267),up(q,-.267),q,p)
      B.beam(up(p,.116),up(q,.116),.119,.127,white,'metal')
      rail(B,p,q,true)
    }
    for(let j=0;j<n;j++){
      const s=a+(b-a)*j/n,e=s+(b-a)/n,h=y+(t-y)*(j+1)/n
      const [x,,z]=at((s+e)/2,h,0)
      const depth=(e-s)*Math.SQRT2
      B.box(x,h-.087,z,half*2,.174,depth+.008,j%3?honey:oak,'wood',-pi/4)
      B.beam(at(s+.021,h+.002,-1.24),at(s+.021,h+.002,1.24),.011,.034,0x956e40,'metal')
      for(const side of sides)B.beam(at(s+.022,h+.004,side*1.04),at(s+.022,h+.004,side*1.206),.013,.05,cream,'emit')
    }
  }
  // Clad the inaccessible low wedge. Leave both storeys open under the
  // bridge, including the east-west ground concourse between z21 and z26.
  for(const side of sides){
    const u=side*1.245
    const points=[at(.39,0,u),at(4,0,u),at(4,2.448,u),at(.39,.011,u)]
    B.quad(...points,white,'plain')
    B.barrier(...points)
    B.box(...at(4,1.21,u),.09,2.42,.087,white,'metal')
  }
  B.quad(at(4,0,-1.25),at(4,0,1.25),at(4,2.46,1.25),at(4,2.46,-1.25),white,'plain')
  B.barrier(at(4,0,-1.25),at(4,0,1.25),at(4,2.46,1.25),at(4,2.46,-1.25))

  // Gallery is a polygonal landing spliced to the top step along edge 1–2.
  // South and west edges are flush with the building's continuous L2.
  const lo=at(9,5.4,-half),hi=at(9,5.4,half)
  const poly=[[104,5.4,lo[2]],lo,hi,[116,5.4,hi[2]],[116,5.4,27],[104,5.4,27]]
  // Split along lo -> (104,27) and hi -> (104,27) to keep the inside
  // corner at hi out of the walkable polygon.
  for(const face of [[0,1,2,5],[5,2,3,4]]){
    const top=face.map(j=>poly[j]),base=top.map(p=>up(p,-.48))
    B.quad(...top,floor,'stone')
    B.barrier(...top)
    B.quad(...base,off,'plain')
    B.barrier(...base)
  }
  for(const i of [0,1,2,3]){
    const a=poly[i],b=poly[i+1]
    B.quad(a,b,up(b,-.48),up(a,-.48),white,'plain')
    if(i!==1)rail(B,a,b)
  }
  // Guard the other three sides of the lightwell, preserving the route
  // to the library at x108 on the south edge and the west-side walkway.
  for(const [x,z,u,v] of [[104,lo[2],104,7],[104,7,126,7],[126,7,126,27],[126,27,116,27]])
    rail(B,[x,5.4,z],[u,5.4,v])
  for(const [x,z,u,v] of [[104,27,104,7],[104,7,126,7],[126,7,126,27],[126,27,104,27]])
    rail(B,[x,10.8,z],[u,10.8,v])
  // Closely spaced vertical blades shade the gallery soffit.
  for(let i=0;i<60;i++){
    const x=104.1+i*.2,z=Math.min(hi[2],lo[2]+Math.max(0,x-lo[0]))+.026
    B.box(x,4.81,(z+27)/2,.048,.223,27-z,off,'metal')
  }
  for(const x of [104.6,107,109.4,111.8,114.2])B.box(x,4.742,25.34,.065,.036,2.743,cream,'emit')
}

// Look south through the glass. U increases to the viewer's right (west).
// A separate palette is useful here: olive upper cabinets, aged brushed
// steel covers, bare brass relays, dark enamel switchboard, pale oak skids.
function markOne(B){
  const steel=0xbdb6a6,tarnish=0x958972,brass=0xe1b05a,bronze=0x956536
  const green=0x41524c,black=0x1b1e1a,side=0x6c706d,paper=0xffefc7
  const px=u=>115.41-u
  const part=(u,y,z,w,h,d,c,mat='metal')=>B.box(px(u),y,z,w,h,d,c,mat)
  const front=(u,y,z,r,h,c,n=8)=>B.rod([px(u),y,z],[px(u),y,z-h],r,c,'metal',r,n)
  const wire=(u,y,z,U,Y,Z,w,c)=>B.beam([px(u),y,z],[px(U),Y,Z],w,w,c,'metal')
  const caption=(u,y,z,w,h,s,c,bg=null)=>B.text(px(u),y,z,w,h,pi,s,c,bg)
  // Recessed light shelf and nearly invisible butt joints of the case.
  wall(B,110.13,27.918,11.73,.162,0,4.94,white)
  wall(B,110.13,27.068,11.72,1.708,.015,.221,white)
  B.box(110.13,3.767,27.063,11.73,.128,1.76,white)
  B.box(110.13,3.694,27.2,11.45,.029,1.246,cream,'emit')
  B.box(110.13,4.324,27.796,11.74,1.167,.116,white)
  for(let i=0;i<=7;i++){
    const x=104.28+i*1.67
    B.box(x,1.963,26.205,.016,3.505,.024,0x769692,'metal')
    if(i<7)B.box(x+.835,1.962,26.216,1.65,3.497,.017,blue,'glass')
  }
  for(const x of [104.28,115.97]){
    B.box(x,1.956,27,.022,3.485,1.566,blue,'glass')
    B.solid(x,1.89,27,.066,3.76,1.58)
  }
  B.solid(110.13,1.942,26.213,11.72,3.612,.03)
  for(const h of [.227,3.69])B.box(110.13,h,26.22,11.74,.025,.044,alu,'metal')

  // The surviving unit is a section of the original machine. Its exhibition
  // platform has two stacked timber runners, inset shims, and anchor plates.
  for(const z of [26.646,27.516])part(4.189,.316,z,8.903,.177,.21,honey,'wood')
  part(4.19,.437,27.08,8.981,.087,1.124,oak,'wood')
  for(let i=0;i<9;i++)part(i*1.009+.112,.511,27.127,.101,.119,.96,ink)
  part(4.178,1.73,27.348,8.474,2.302,.54,black)
  part(4.178,2.941,27.119,8.546,.164,1.026,steel)
  caption(3.893,2.928,26.594,7.489,.117,'I B M    A U T O M A T I C    S E Q U E N C E    C O N T R O L L E D    C A L C U L A T O R',ink)
  caption(8.019,2.931,26.593,.582,.113,'MARK I',ink)
  // Bank of rotary switches. Distinct stems, rims and angled black handles
  // preserve the raking light and staggered rows in the Gazette close-up.
  part(.756,2.012,26.897,1.526,1.647,.292,black)
  B.near?.(34)
  for(let j=0;j<18;j++){
    for(let i=0;i<16;i++){
      const u=.074+i*.088+(j%2)*.041,y=1.297+j*.085
      front(u,y,26.759,.033,.021,steel,8)
      front(u,y,26.738,.023,.007,black,8)
      const a=((i*61+j*81)%13)*pi/13
      const dx=Math.cos(a)*.029,dy=Math.sin(a)*.029
      wire(u-dx,y-dy,26.723,u+dx,y+dy,26.71,.023,black)
    }
  }
  B.near?.(0)
  for(const u of [-.022,1.556,2.146,3.174,4.166,5.157,5.746]){
    part(u,1.72,26.816,.102,2.314,.342,steel)
    part(u-.043,1.985,26.641,.014,1.703,.02,tarnish)
    for(const y of [.616,1.147,2.77])front(u,y,26.633,.019,.009,side,5)
  }
  // Stacked relay chassis. Every eighth relay shares a carrier. The dark
  // recesses and the narrow cable loom remain visible between the banks.
  for(let i=0;i<8;i++){
    const u=1.854+i*.499
    part(u,2.006,26.962,.428,1.72,.245,0x2d291f)
    B.near?.(34)
    for(let j=0;j<12;j++){
      const y=1.232+j*.134
      part(u,y,26.774,.42,.018,.212,steel)
      part(u,y+.091,26.832,.42,.012,.044,(i+j)%3?0x815529:0x374469)
      for(let m=0;m<6;m++){
        const U=u-.16+m*.064
        part(U,y+.056,26.756,.043,.056,.082,(i+j+m)%4?bronze:brass)
        part(U,y+.087,26.739,.017,.015,.061,steel)
        part(U,y+.067,26.709,.028,.023,.016,0xecda91)
      }
    }
    B.near?.(0)
    part(u,1.116,26.789,.486,.062,.274,steel)
    part(u,.779,26.782,.372,.217,.193,green)
    for(let j=0;j<9;j++){
      const U=u+(j-4)*.041
      wire(U,.747,26.671,U+.017,.591,26.868,.012,[0x476188,0x274d48,0x823228,brass][i%4])
    }
  }
  for(let i=0;i<6;i++){
    const u=.219+i*.977
    part(u,.942,26.704,.207,.248,.13,side)
    for(let j=0;j<3;j++)part(u,.871+j*.069,26.627,.155,.031,.041,steel)
  }
  for(const [y,c] of [[.579,0x9f341b],[.761,brass],[1.129,steel]])part(2.873,y,26.641,5.802,.055,.063,c)
  // Reader units with two tape transports. Canted guide arms and looped
  // paper strips pass in front of the circular spindles.
  part(6.771,2.047,26.95,1.935,1.687,.207,0x272723)
  part(6.899,.91,26.997,2.189,.769,.617,green)
  for(let i=0;i<18;i++)for(let j=0;j<3;j++)front(5.944+i*.094,2.496+j*.086,26.841,.014,.023,paper,5)
  for(const u of [6.271,7.249]){
    part(u,1.64,26.85,.802,.768,.203,black)
    part(u,1.524,26.712,.413,.454,.103,green)
    for(const s of sides){
      const U=u+s*.22
      front(U,2.075,26.857,.173,.224,tarnish,12)
      front(U,2.075,26.623,.14,.036,slate,12)
      front(U,2.075,26.584,.051,.056,steel,9)
      wire(U,2.064,26.568,U-s*.088,1.696,26.691,.054,paper)
      wire(U+s*.181,2.162,26.659,U+s*.022,2.26,26.656,.036,steel)
      wire(U,2.201,26.607,U,1.926,26.609,.016,steel)
    }
    part(u,1.232,26.69,.734,.119,.313,steel)
    part(u,1.491,26.624,.268,.102,.15,tarnish)
  }
  // Typewriter and outfeed surface with a small auxiliary console.
  part(8.082,1.008,26.992,1.086,.936,.658,green)
  part(8.101,1.507,26.91,1.14,.082,.875,steel)
  part(8.213,1.139,26.609,.429,.383,.142,ink)
  part(8.001,1.639,26.974,.62,.142,.29,black)
  part(8.028,1.789,27.024,.813,.142,.163,side)
  for(const u of [9.101,10.272])part(u,.661,26.967,.075,.85,.699,side)
  part(9.691,1.097,26.983,1.335,.058,.802,steel)
  part(9.691,1.178,26.89,.735,.113,.426,side)
  for(let i=0;i<12;i++)for(let j=0;j<4;j++)part(9.382+i*.056,1.249,26.763+j*.073,.036,.044,.045,i%4===1?paper:ink)
  part(9.695,1.388,27.214,.676,.383,.306,green)
  part(9.695,1.531,27.036,.577,.086,.093,tarnish)
  B.rod([px(8.922),1.359,26.968],[px(9.271),1.359,26.968],.126,paper,'plain',.126,16)
  for(const s of sides)wire(9.71+s*.58,1.088,26.776,9.71+s*.678,.382,27.219,.023,ink)
  caption(9.437,2.971,27.823,1.064,.234,'M A R K   I',slate)
  caption(9.524,2.742,27.818,1.803,.088,'HARVARD UNIVERSITY   /   1944',slate)
  caption(9.535,2.601,27.82,1.868,.07,'AUTOMATIC SEQUENCE CONTROLLED CALCULATOR',slate)
  caption(9.527,2.307,27.82,1.835,.413,
    'Developed by IBM and Harvard, this computer\nread punched paper tape. The original machine\nwas 50 feet long and weighed five tons.\nThis section came to Allston in 2021.',slate)
  // Short solid text rail at the base, oblique to avoid reflection of
  // the overhead strip light across the placards.
  for(let i=0;i<3;i++){
    const p=px(1.392+1.444*i)
    B.quad([p-.637,.236,26.267],[p+.637,.236,26.267],[p+.637,.446,26.433],[p-.637,.446,26.433],slate,'plain')
    for(let j=0;j<5;j++)B.box(p-.109,.268+.032*j,26.284+.026*j,.963-j*.048,.008,.006,paper)
  }
}

// Curved red shell chairs with a raised back, rolled lip and four polished
// spokes. Build the section in rings instead of stretching a sphere.
function swivel(B,x,z,base,angle){
  const basis=(u,y,v)=>[x+u*Math.cos(angle)+v*Math.sin(angle),base+y,z-u*Math.sin(angle)+v*Math.cos(angle)]
  const rim=(i,j)=>{
    const t=i*pi/9,c=Math.cos(t),s=Math.sin(t),back=(1+c)*.5
    const [w,d,h,rise]=[[.16,.123,.369,0],[.32,.29,.427,.031],[.45,.354,.489,.388],[.478,.387,.458,.469],
      [.433,.367,.413,.467],[.3,.227,.346,.056],[.138,.107,.325,.009]][j]
    return basis(s*w,h+back*rise,c*d)
  }
  for(let i=0;i<18;i++){
    for(let j=0;j<6;j++)B.quad(rim(i,j),rim(i+1,j),rim(i+1,j+1),rim(i,j+1),j<4?vermillion:oxblood,'rug')
    B.tri(rim(i,0),rim(i+1,0),basis(0,.417,0),vermillion,'rug')
  }
  B.ball(x,base+.432,z,.347,.089,.316,0xd22625,'rug')
  post(B,x,z,base+.061,base+.353,.038,alu)
  for(let i=0;i<4;i++)B.beam(basis(0,.086,0),basis(.354*Math.sin(i*pi/2),.026,.354*Math.cos(i*pi/2)),.034,.036,alu,'metal')
  B.solid(x,base+.334,z,.49,.67,.487,angle)
}
function cafeSeat(B,x,z,base,a,c){
  const pt=(u,y,v)=>[x+u*Math.cos(a)+v*Math.sin(a),base+y,z-u*Math.sin(a)+v*Math.cos(a)]
  for(const s of sides){
    B.beam(pt(s*.188,.039,-.186),pt(s*.182,.428,-.164),.019,.019,alu,'metal')
    B.beam(pt(s*.188,.039,.216),pt(s*.182,.448,.175),.019,.019,alu,'metal')
    B.beam(pt(s*.188,.025,-.186),pt(s*.188,.025,.216),.017,.023,alu,'metal')
  }
  B.box(x,base+.466,z,.47,.053,.43,c,'plain',a)
  const profile=[[.14,.478],[.202,.506],[.232,.607],[.263,.868]]
  for(let j=0;j<3;j++){
    const p=(k,s)=>pt((.233-k*.006)*s,profile[k][1],profile[k][0])
    B.quad(p(j,-1),p(j,1),p(j+1,1),p(j+1,-1),c,'plain')
  }
}
function table(B,x,z,base,r,red,angles){
  const top=base+(red?.519:.756)
  post(B,x,z,base+.008,base+.037,.269,alu,'metal',18)
  post(B,x,z,base+.026,top,.056,alu)
  post(B,x,z,top-.049,top,r,white,'plain',28)
  B.solid(x,base+(top-base)*.5,z,r*1.53,top-base,r*1.53)
  for(const a of angles){
    const ox=x+(r+.357)*Math.sin(a),oz=z+(r+.357)*Math.cos(a)
    if(red)swivel(B,ox,oz,base,a)
    else cafeSeat(B,ox,oz,base,a,base?0x9fbe45:lemon)
  }
}
function mission(B){
  // Small freestanding mission wall beside the north doors, with a planted
  // timber seat wrapping the base. The text is adapted from the SEAS tour.
  wall(B,113.018,10.155,.264,6.834,0,4.365,white)
  wall(B,105.1,13.46,15.93,.235,0,4.43,white)
  wall(B,105.1,6.846,15.93,.22,0,4.425,off)
  B.box(105.179,4.46,10.131,16.016,.159,6.85,white)
  B.barrier([97.17,4.541,6.707],[113.187,4.541,6.707],[113.187,4.541,13.556],[97.17,4.541,13.556])
  B.box(113.169,4.037,10.134,.192,.501,6.902,white)
  B.box(113.165,.143,10.136,.044,.286,6.837,alu,'metal')
  const onWall=(y,w,h,s,c)=>B.text(113.162,y,10.286,w,h,pi/2,s,c)
  onWall(3.427,2.956,.259,'OUR MISSION',slate)
  onWall(2.935,4.572,.254,'Through teaching and collaborative research,',0x746f63)
  onWall(2.606,4.308,.257,'we discover, design, and create',turquoise)
  onWall(2.264,4.832,.265,'novel technologies and approaches',0x746f63)
  onWall(1.946,4.75,.234,'to societal challenges',0xb58626)
  onWall(1.396,5.283,.452,'HARVARD JOHN A. PAULSON\nSCHOOL OF ENGINEERING AND APPLIED SCIENCES',oxblood)
  wall(B,113.758,10.024,1.107,6.133,.024,.429,off)
  B.box(114.348,.444,10.087,.569,.119,6.491,oak,'wood')
  B.box(113.681,.435,10.064,.898,.049,6.16,0x4d442b,'rug')
  B.solid(114.361,.255,10.087,.537,.51,6.439)
  // Alternating leaf fans, with narrow upright leaves among the lower cover.
  B.near?.(34)
  for(let i=0;i<91;i++){
    const x=113.264+.687*((i*13)%37)/36,z=7.165+5.832*((i*7)%89)/88
    for(let j=0;j<7;j++){
      const a=i*1.378+j*.897,c=Math.cos(a),s=Math.sin(a),r=.127+.058*Math.sin(i+j*7)
      const y=.568+.142*Math.cos(1.31*i+.6*j)
      B.quad([x,.449,z],[x+c*r*.68-s*.047,y,z+s*r*.68+c*.047],[x+c*r,y+.049,z+s*r],
        [x+c*r*.68+s*.047,y-.036,z+s*r*.68-c*.047],[0x5a7737,0x3f702d,0x799842,0x3b6026][(i+j)%4],'plain')
    }
  }
  B.near?.(0)
  table(B,115.774,8.738,0,.428,false,[0,pi])
  table(B,115.774,11.62,0,.459,false,[0,pi])
  for(const z of [8.738,11.62]){
    B.box(115.853,.818,z,.137,.113,.024,oxblood)
    B.box(115.853,.87,z,.138,.041,.025,white)
  }
}
function gallery(B){
  // Turquoise research wall and the travelling exhibition plinth.
  wall(B,97.96,16.768,.223,7.927,0,4.953,turquoise)
  B.box(98.085,.077,16.744,.039,.154,7.936,alu,'metal')
  B.text(98.098,3.808,16.753,7.044,.544,pi/2,'OUR RESEARCH',white)
  for(let i=0;i<4;i++){
    const z=14.033+i*1.285
    B.box(98.182,1.871,z,.179,2.721,1.192,white)
    B.box(98.281,1.01,z,.027,.942,1.171,[0x125485,0x1c6971,0x5a95ab,0x226d8b][i])
    B.box(98.292,2.973,z,.026,.127,.975,slate)
    for(let j=0;j<11;j++)B.box(98.293,2.739-j*.09,z+.033,.031,.021,j%5===4?.531:.918,[slate,alu,alu][j%3])
    for(let j=0;j<5;j++){
      const a=(i+.74)*j
      const next=(i+.74)*(j+1)
      B.beam([98.315,.995+.401*Math.sin(a),z+.439*Math.cos(a)],
        [98.315,.995+.401*Math.sin(next),z+.439*Math.cos(next)],.041,.045,j%2?lemon:cream)
    }
  }
  B.box(98.104,1.313,20.07,.129,2.624,1.147,white)
  B.box(98.205,1.032,19.659,.176,.057,.174,slate,'metal')
  B.text(102.5,3.77,13.591,4.84,.357,0,'ENGINEERING AT HARVARD',turquoise)
  wall(B,101.605,16.016,3.056,1.191,.06,.867,white)
  B.box(101.605,.926,16.016,3.097,.122,1.26,off)
  B.box(101.605,1.339,16.016,3.076,.844,1.238,blue,'glass')
  for(let j=0;j<10;j++){
    const h=.136+.099*(j%5)
    const x=100.448+.266*j
    B.box(x,1+h*.5,16.17,.226,h,.398,white)
    B.box(x,1+h,16.17,.239,.023,.415,alu)
  }
  table(B,101.571,19.237,0,.51,true,[-1.2,.097,1.739,3.147])
  table(B,118.952,19.085,0,.48,true,[-.096,1.51,3.072,4.593])
  table(B,123.772,19.14,0,.498,true,[.382,2.087,3.37,4.818])
  // Freestanding schedule kiosk immediately to the left on entering.
  wall(B,125.449,10.414,.389,1.282,0,2.49,off)
  B.box(125.223,1.459,10.414,.094,1.82,1.089,ink,'metal')
  B.box(125.173,1.459,10.414,.022,1.787,1.055,0xe4eff4,'emit')
  B.text(125.151,2.204,10.416,.948,.137,-pi/2,'TRANSPORTATION',oxblood)
  B.text(125.151,2.021,10.416,.872,.088,-pi/2,'HARVARD SHUTTLE',slate)
  for(let j=0;j<7;j++){
    B.box(125.156,1.861-.171*j,10.44,.011,.026,.655,j===4?oxblood:slate)
    B.box(125.157,1.827-.171*j,10.393,.011,.018,.552,alu)
    B.box(125.156,1.841-.171*j,9.999,.015,.093,.098,[oxblood,turquoise,0x278351][j%3])
  }
}
function structure(B){
  // Fair-faced concrete columns are continuous through the central void.
  // Keep columns and seats clear of the two wheelchair-width walking routes.
  for(const [x,z,r] of [[106.15,19.1,.354],[120.36,16.05,.444],[120.36,7.33,.348],
    [116.695,26.625,.36],[103.628,26.625,.367],[125.238,13.089,.365],[100.33,10.97,.394]]){
    post(B,x,z,.013,16.161,r,concrete,'concrete',24)
    B.solid(x,8.077,z,1.766*r,16.155,1.766*r)
    for(const h of [.147,5.017,10.421,15.907])post(B,x,z,h,h+.023,r+.011,alu,'metal',20)
    if(z>14&&x>119){
      B.box(x,1.656,z-r,.239,.301,.021,white)
      B.box(x,1.698,z-r-.016,.22,.183,.013,oxblood)
    }
  }
  // Mezzanine reading counters on the west edge, warm orange acoustic
  // wall and slatted soffit above the ground floor research gallery.
  for(const b of [5.4,10.8]){
    wall(B,97.291,15.067,.227,15.87,b,b+4.932,b===5.4?orange:0xb49d48)
    for(let i=0;i<9;i++)B.box(97.421,b+2.416,8.21+i*1.72,.046,4.849,.021,honey,'metal')
    for(let i=0;i<3;i++){
      const z=10.446+i*4.54
      table(B,99.556,z,b,.499,false,[0,pi,pi/2])
      B.box(97.508,b+2.248,z,.093,1.47,1.811,white)
      for(let j=0;j<6;j++)B.box(97.562,b+1.784+j*.143,z,.022,.018,1.494,alu)
    }
  }
  for(const h of [5.4,10.8]){
    for(const [x,z,w,d] of [[104,17,.148,20],[126,17,.148,20],[115,7,22,.147],[115,27,22,.147]]){
      B.box(x,h-.238,z,w,.451,d,white)
      B.box(x,h-.467,z,w+.019,.046,d+.019,alu,'metal')
    }
    for(let j=0;j<35;j++){
      const x=97.121+j*.197
      B.box(x,h-.46,16.883,.051,.151,19.718,off,'metal')
    }
    for(const z of [14.693,17.761,20.826,23.892])B.box(100.574,h-.486,z,6.472,.05,.052,cream,'emit')
    for(const x of [99.428,102.255])B.box(x,h-.244,16.942,.096,.142,19.312,slate,'metal')
  }
  // White suspended service lines and spotlight tracks below the roof.
  for(const x of [105.811,111.675,117.54,123.405]){
    B.box(x,15.624,16.84,.098,.13,18.84,white,'metal')
    for(let i=0;i<8;i++){
      const z=8.43+i*2.39
      post(B,x,z,15.632,16.199,.012,slate)
      post(B,x,z,15.373,15.568,.076,white)
      post(B,x,z,15.352,15.376,.067,cream,'emit')
    }
  }
}
export function addSecEast(B){
  eastStair(B)
  structure(B)
  mission(B)
  gallery(B)
  markOne(B)
}
