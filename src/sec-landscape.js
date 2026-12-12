// 150 Western Avenue, Allston. Paths are traced in the ground-plan axes
// from the Behnisch site plan and the SEAS overhead photo. The foreground
// furniture and planting palette follow the Engineering Yard tour gallery.
// https://seas.harvard.edu/tour/allston/10/engineering-yard
// https://behnisch.com/work/harvard-university-science-and-engineering-complex-sec
const pi=Math.PI
const ink=0x41484a,pearl=0xe8e4d9,curb=0xb7b4ab,path=0xcdc8be
const crimson=0xa9132e,red=0xe2342c,sage=0x788546,moss=0x526939
export const secTrees=[
  ...[-11,-1,7,16,24,33,42,50,73,81,90,99,108,117,127].map(x=>[x,-8.33]),
  ...[-26,-17,-8,1,11,21,31,42,54,72,82,92,104,115,127,138].map(x=>[x,-30.44]),
  [-24,3],[-24,16],[-24,29],[-23,42],[-18,56],[-11,64],[-1,75],[6,86],
  [135,6],[140,15],[144,26],[149,37],[154,49],[161,59],
  [96,48],[104,53],[111,63],[119,73],[129,79],[147,70],[135,76],
  [41,78],[44,66],[53,60],[58,55],[74,56],[51,88],[65,103],
  [24,94],[33,95],[43,94],[95,110],[109,103],[122,99],[35,116],
  [45,125],[57,134],[80,150],[113,131],[117,119],[142,107],[152,132]
]

function rect(B,x,z,X,Z,y,c,style='plain'){
  B.quad([x,y,z],[X,y,z],[X,y,Z],[x,y,Z],c,style)
}
function run(B,pts,w,y,c,style='concrete'){
  // Miter adjacent sidewalk slabs on both edges to eliminate overlapping
  // corners where the three walks fold around the terraced wings.
  const normal=([x,z],[X,Z])=>{
    const l=Math.hypot(x-X,z-Z)
    return [(z-Z)/l,(X-x)/l]
  }
  const edges=pts.map(([x,z],i)=>{
    const [a,b]=normal(pts[Math.max(0,i-1)],pts[i||1])
    const [e,f]=normal(pts[Math.min(i,pts.length-2)],pts[Math.min(i+1,pts.length-1)])
    const m=.5*w/(1+a*e+b*f)
    return [-1,1].map(s=>[x+s*m*(a+e),y,z+s*m*(b+f)])
  })
  for(let i=1;i<edges.length;i++)B.quad(...edges[i-1],edges[i][1],edges[i][0],c,style)
}
function avenue(B){
  rect(B,-160,-27.5,310,-15.5,-.055,0x575c60,'rug')
  for(const d of [-.105,.105])rect(B,-160,-21.5+d-.053,310,-21.5+d+.053,-.044,0xe5be51)
  for(const s of [-1,1]){
    const z=-21.5+6*s
    rect(B,-160,z,310,z+5*s,-.03,path,'concrete')
    B.box(75,-.04,z,470,.082,.199,curb,'stone')
    const line=z-1.7*s
    for(const [x,X] of [[-160,-37],[-28,41],[79,135],[146,310]])rect(B,x,line-.061,X,line+.061,-.043,pearl)
    for(let x=-154;x<306;x+=25){
      const u=z-.388*s
      rect(B,x,u-.175,x+.792,u+.175,-.048,ink)
      for(let j=0;j<7;j++)rect(B,x+.076+j*.103,u-.17,x+.103+j*.103,u+.17,-.043,0x76726e)
    }
  }
  for(const [x,z] of [[-33,-15],[133,-15]]){
    for(let j=0;j<14;j++)rect(B,x-1.8,z-.87-j*.833,x+1.8,z-.44-j*.833,-.038,0xe5e1d5)
    for(const k of [-15.2,-28.23])rect(B,x-1.81,k,x+1.81,k+.628,-.019,0xd4b360,'rug')
  }
  // Paved apron, door pads, and the short strips of contrasting granite
  // in front of the three Western Avenue vestibules.
  rect(B,-16.6,-10.55,131.7,.39,-.026,0xccc6bc,'stone')
  for(const [x,X,t] of [[-4,11.7,8.52],[54,74,4.57],[109,130,5.66]]){
    rect(B,x,.37,X,t,-.028,0xccc6bc,'stone')
    for(const u of [x+.22,X-.22])rect(B,u,-10.1,u+.23,t,-.012,0x918f88,'stone')
  }
  for(const x of [58.56,60.47,67.34,69.25])rect(B,x,-12.03,x+.072,3.941,-.01,0xa7a39c,'metal')
  for(const x of [-9,7,23,39,82,99,115]){
    B.box(x,.202,-4.236,3.114,.424,.603,0x98968c,'stone')
    for(let j=0;j<5;j++)B.box(x,.443,-4.48+j*.122,3.24,.077,.105,0xa77c52,'wood')
    B.solid(x,.224,-4.24,3.15,.45,.601)
  }
}

function yard(B){
  // Main lawn, broad café terrace, three stepped parallel paths and the
  // diagonal link south from the atrium, as seen in the overhead image.
  const slab=(pts,w,y=-.039)=>run(B,pts,w,y,path)
  slab([[41,57],[64,45],[108,47]],6.31)
  rect(B,60.51,42.74,77.85,51.39,-.032,0xcac5bb,'stone')
  slab([[78.71,46],[98.42,83.27],[142,85],[178,101]],4.403,-.035)
  slab([[65,47],[54,54],[48,65],[43.6,94.6],[77.3,112.4],[82,143],[111,143],[131,109],[146,86]],4.16,-.041)
  slab([[16,102],[44,94.5]],3.74,-.046)
  for(let j=0;j<3;j++){
    slab([[6,88+j*3],[39+j*2.452,90+j*2.852],[45.272+j*2.412,59+j*1.32],[66,43.88+j*1.62]],1.501,-.054+.002*j)
    slab([[100+j*2,46],[122.7+j*1.427,80.61-j*2.99],[159,67.6-j*2.611]],1.54,-.054+.002*j)
  }
  slab([[144,85],[163,64.1]],3.08,-.047)
  slab([[30,104],[38,121],[69,126],[81,143]],1.66,-.048)
  slab([[80,143],[40,165],[146,154],[116,143],[111,143]],2.94,-.049)
  slab([[135,84],[119,102],[121,143]],1.916,-.044)
  slab([[137,112],[151,111],[158,137],[147,142],[137,112]],2.119,-.048)
  const grass=[ [54,55],[64,51.9],[78.4,53.7],[96,84],[87,106],[76,109],[46,92],[50,66] ]
  for(let i=0;i<grass.length;i++){
    const v=k=>[grass[k][0],-.083,grass[k][1]]
    B.tri([69,-.083,74],v(i),v((i+1)%grass.length),0x70913d,'rug')
  }
  // Sidewalks continue past the lower wings and return along the south.
  slab([[-19,-10.7],[-19,46],[-10,59],[13,83],[20,100],[39,161]],3.36,-.044)
  slab([[139,-10.5],[153,29],[173,71],[187,106]],4.341,-.041)
  slab([[132,-3],[138,14],[163,60],[137,79],[126,82]],4.23,-.036)
  slab([[113,46],[127,69],[142,61]],3.725,-.04)
}

function light(B,x,z,s=-1){
  const y=5.243
  B.rod([x,0,z],[x,y,z],.103,ink,'metal',.066,8)
  B.rod([x,0,z],[x,.392,z],.161,0x525554,'metal')
  B.beam([x,y-.054,z],[x,y+.173,z+s*1.245],.078,.071,ink,'metal')
  B.box(x,y+.161,z+s*1.452,.421,.11,.698,ink,'metal')
  B.box(x,y+.103,z+s*1.452,.378,.047,.655,0xf9ecd4,'emit')
  B.solid(x,1.563,z,.157,3.126,.157)
}
function marker(B,x,z,yaw,label){
  const cos=Math.cos(yaw),sin=Math.sin(yaw)
  B.box(x,1.179,z,1.628,2.416,.188,0x444645,'metal',yaw)
  B.box(x,2.097,z,1.634,.578,.199,crimson,'metal',yaw)
  B.text(x+sin*.103,2.108,z+cos*.103,1.368,.283,yaw,'HARVARD',0xffffff)
  B.text(x+sin*.102,1.358,z+cos*.102,1.441,.559,yaw,label,pearl)
  B.solid(x,1.172,z,1.631,2.411,.181,yaw)
}

function shade(B,x,z,y,rx,rz,dark,light){
  const edge=(i,r)=>[x+rx*r*Math.cos(tau*i/12),y,z+rz*r*Math.sin(tau*i/12)]
  for(let i=0;i<12;i++){
    B.tri([x,y,z],edge(i,.723),edge(i+1,.723),dark,'rug')
    B.quad(edge(i,.723),edge(i+1,.723),edge(i+1,1),edge(i,1),light,'rug')
  }
}
function bench(B,x,z,yaw){
  shade(B,x+.132,z+.081,-.071,.592,.537,0x587534,0x668638)
  const at=(u,y,d)=>[x+u*Math.cos(yaw)+d*Math.sin(yaw),y,z-u*Math.sin(yaw)+d*Math.cos(yaw)]
  for(const s of [-1,1]){
    B.beam(at(s*.321,.439,.311),at(s*.321,.041,-.556),.096,.133,crimson,'wood')
    B.box(...at(s*.328,.354,.209),.085,.696,.07,red,'wood',yaw)
    B.box(...at(s*.366,.681,.016),.162,.056,.735,red,'wood',yaw)
  }
  for(let i=-3;i<=3;i++){
    B.beam(at(i*.088,.403,-.113),at(i*.096,1.021-.006*i*i,-.412),.084,.045,red,'wood')
    B.beam(at(i*.088,.35,-.185),at(i*.088,.434,.312),.084,.048,red,'wood')
  }
  B.solid(x,.41,z,.775,.884,.749,yaw)
}
function bistro(B,x,z){
  if(x>0&&z<50)shade(B,x+.067,z+.072,-.016,.659,.56,0xb2ac9f,0xbfb9ae)
  B.rod([x,.711,z],[x,.763,z],.58,0xe8dfcf,'metal',.58,16)
  B.rod([x,.014,z],[x,.713,z],.048,red,'metal')
  B.rod([x,0,z],[x,.035,z],.326,crimson,'metal')
  for(let j=0;j<3;j++){
    const a=j*tau/3+x
    const p=(u,h,d)=>[x+Math.cos(a)*u-Math.sin(a)*(.787+d),h,z-Math.sin(a)*u-Math.cos(a)*(.787+d)]
    for(const k of [-1,1])for(const d of [-1,1])B.beam(p(k*.233,0,d*.204),p(k*.188,d>0?.861:.462,d*.166),.034,.032,red,'metal')
    B.box(...p(0,.451,0),.473,.045,.449,red,'metal',a)
    for(let i=0;i<7;i++)B.box(...p(0,.549+i*.046,.172),.443,.024,.037,red,'metal',a)
  }
  B.solid(x,.398,z,1.829,.867,1.829)
}
const tau=2*pi

// The perimeter meadows have upright, pale seed heads interspersed with
// darker tufts. A coarse mound holds their silhouette at longer distances.
function planting(B){
  let seed=3827
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function bed(x,z,w,d,yaw,street){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const p=(u,h,v)=>[x+u*c+v*s,h,z-u*s+v*c]
    const floor=street?.047:-.07
    B.box(x,floor-.059,z,w,.12,d,street?0x634d36:sage,'rug',yaw)
    if(street){
      for(const k of [-1,1]){
        B.box(...p(0,.032,k*d/2),w+.05,.109,.074,curb,'stone',yaw)
        B.box(...p(k*w/2,.032,0),.079,.109,d,curb,'stone',yaw)
      }
    }
    const count=Math.min(42,Math.ceil(w*d*1.8))
    for(let i=0;i<count;i++){
      const u=(random()-.5)*w*.844,v=(random()-.5)*d*.763,h=(.224+random()*.232)*(street?.84:1.33)
      const r=Math.min(d*.285,w*.238,(street?.35:.656)+random()*.335)
      const col=[sage,moss,0x899139,0x668048,0x869749,0x9c9a47][i%6]
      const edge=j=>p(u+Math.cos(j*tau/6)*r,floor,v+Math.sin(j*tau/6)*r*.88)
      for(let k=0;k<6;k++)B.tri(edge(k),edge(k+1),p(u,floor+h,v),col,'rug')
    }
    B.near(66)
    for(let i=0;i<count*5;i++){
      const u=(random()-.5)*w*.948,v=(random()-.5)*d*.931,h=floor+.219+random()*(street?.245:.501)
      const q=p(u+.133*(random()-.5),h,v+.14*(random()-.5))
      for(const k of [-1,1])B.tri(p(u-.038,floor,v-.042*k),q,p(u+.038,floor,v+.042*k),i%2?sage:0x949646)
      if(i%3===0){
        const tint=[0xe6b034,0xf1cb82,0xf3eadb,0xb07585][i%4]
        for(const k of [-1,1])B.tri([q[0]-.056,q[1]-.065,q[2]-.039*k],[q[0]+.051,q[1]-.065,q[2]+.038*k],
          [q[0],q[1]+.053,q[2]],tint)
      }
    }
    B.near(0)
  }
  for(const [x,z] of secTrees)if(z===-8.33||z===-30.44)bed(x,z,4.981,1.835,0,true)
  for(const [x,z,w,d,a] of [[42,78,12,1.041,1.349],[128,74,13,1,.355],[110,60,13,1,-.97],
    [132,61,14,4,.51],[140,55,12,5,.51],[117,79,19,4,-.14],[107,72,11,6,-1.035],[105,92,12,5,.05],
    [98,100,21,6,1.054],[91,109,12,6,.349],[61,112,14,4,-.473],[33,104,11,3,.157],[148,44,16,4,-1.13],
    [28,92,19,3,-.15],[-10,54,13,4,0],[42,66,12,3,1.47],[117,57,11,4,-1.04]])bed(x,z,w,d,a,false)
}

export function addSecLandscape(B){
  avenue(B)
  yard(B)
  planting(B)
  for(const [x,z] of [[53,60],[58,55],[74,56],[96,48],[104,53]]){
    B.rod([x,-.088,z],[x,.035,z],.797,0x9a9588,'stone',.78,16)
    B.rod([x,.034,z],[x,.039,z],.692,0x634c36,'rug',.692,16)
  }
  for(const x of [-58,-18,14,45,85,113,146,182]){
    light(B,x,-14.557)
    light(B,x+14,-28.641,1)
  }
  for(const [x,z] of [[62,51.337],[47,69],[46,93],[96,89],[121,88],[144,73],[141,25],[-21,19],[6,78]])light(B,x,z,1)
  marker(B,55.351,-6.951,pi,'150 Western Ave\nScience and Engineering\nComplex')
  marker(B,115.134,-6.851,pi,'Science and Engineering\nComplex\nEast Atrium')
  marker(B,79.45,50.14,.41,'Engineering Yard\nScience and Engineering\nComplex')
  for(const [x,z,a] of [[57,62,1.49],[60,62,-1.76],[76,60,.71],[77.8,61,-1.17],[70,73,2.8],[69,71,.21],
    [82,77,-2.76],[81,75,.174],[58,79,.66],[59.3,81,-2.19],[83,91,2.97],[83.2,89,.41]])bench(B,x,z,a)
  for(const [x,z] of [[50,51.8],[54,50],[57.7,48.11],[76,46.7],[80.11,46.6],[84.12,45.8],[88,46.572],
    [51.83,58.83],[49.72,62.93],[118,87.1],[123,87.29],[-10.11,1.75],[-6.18,1.74]])bistro(B,x,z)
}
