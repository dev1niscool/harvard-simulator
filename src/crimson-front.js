import {createElevationBatch, elevationFrame} from './house-upgrades.js'

const materials = new URL('../assets/crimson-office/', import.meta.url)
const groupName = 'The Harvard Crimson · 14 Plympton Street'
const brick = 'crimson-bond', granite = 'crimson-granite', glass = 'crimson-glass'
const ivory = 0xe6dece, stone = 0xd3c8b5, shade = 0xb1a595, sash = 0xf1eee4
const iron = 0x292a28, lead = 0x56605c, red = 0x913443
const white = 0xffffff

// Cambridge 3D object 14815 supplies the corners, two eaves, ridge and front
// gable. The west elevation reads north to south from the public sidewalk.
const front = elevationFrame(34.895,-129.06,-14.70,-5.01)
const halfWidth = Math.hypot(14.70,5.01)/2
const firstRow = [.88,2.86], secondRow = [4.63,6.23]

function surface(B,f,mat,u0,u1,y0,y1,d,tint=white) {
  if(u1-u0<=.0001||y1-y0<=.0001)return
  const width=mat===brick?9.27:1.51, height=mat===brick?1.44:.82
  const corners=[[u0,y0],[u1,y0],[u1,y1],[u0,y1]]
  for(const tri of [[0,1,2],[0,2,3]]){
    const pts=tri.map(i=>corners[i]);B.tri(mat,tint,pts.map(([u,y])=>f.at(u,y,d)),pts.map(([u,y])=>[u/width,y/height]))
  }
}

// A facade is built around rectangular openings. The glass below sits behind
// four reveal faces and the painted sash; the masonry has no triangles there.
function wall(B,f,u0,u1,top,d,holes) {
  const levels=[...new Set([0,top,.34,...holes.flatMap(h=>[h.y0,h.y1])])].sort((a,b)=>a-b)
  for(let i=1;i<levels.length;i++){
    const y0=levels[i-1],y1=levels[i],mid=(y0+y1)/2
    let start=u0
    for(const h of holes.filter(h=>mid>h.y0&&mid<h.y1).sort((a,b)=>a.u-b.u)){
      surface(B,f,mid<.34?granite:brick,start,h.u-h.w/2,y0,y1,d)
      start=h.u+h.w/2
    }
    surface(B,f,mid<.34?granite:brick,start,u1,y0,y1,d)
  }
}

function holesAt(centres){
  return centres.flatMap(u=>[firstRow,secondRow].map(([y0,y1])=>({u,w:1.07,y0,y1})))
}

function reveal(B,f,{u,w,y0,y1},frontD,backD,color){
  const left=u-w/2,right=u+w/2
  for(const x of [left,right])B.quad('solid',color,f.at(x,y0,frontD),f.at(x,y0,backD),f.at(x,y1,backD),f.at(x,y1,frontD))
  for(const y of [y0,y1])B.quad('solid',color,f.at(left,y,frontD),f.at(right,y,frontD),f.at(right,y,backD),f.at(left,y,backD))
}

function surround(B,f,h,d,thick,depth,color){
  const {u,w,y0,y1}=h
  for(const x of [u-w/2,u+w/2])B.block(f,x,y0,d,thick,y1-y0,depth,color)
  for(const y of [y0,y1])B.block(f,u,y-thick/2,d,w+thick,thick,depth,color)
}

function pane(B,f,u,w,y0,y1,d){ B.panel(f,glass,u,y0,d,w,y1-y0) }

// A splayed jack arch has a raised central key and four individually cut
// voussoirs. The white joint between the stones narrows towards the sash.
function jackArch(B,f,u,y,d,w){
  const bottom=[-.50,-.18,-.09,.09,.18,.50],top=[-.80,-.32,-.13,.13,.32,.80]
  for(let i=0;i<5;i++){
    const height=i===2?.344:.293
    const l=u+bottom[i]*w+.006,r=u+bottom[i+1]*w-.006,lt=u+top[i]*w+.006,rt=u+top[i+1]*w-.006
    const face=d+(i===2?.067:.049)
    const p=[f.at(l,y,face),f.at(r,y,face),f.at(rt,y+height,face),f.at(lt,y+height,face)]
    B.quad('solid',[0xdacfbb,0xd1c7b3,0xe0d5bf,0xd4cab7,0xd9cfbb][i],...p)
    B.quad('solid',shade,p[1],f.at(r,y,d),f.at(rt,y+height,d),p[2])
    B.quad('solid',stone,p[2],f.at(rt,y+height,d),f.at(lt,y+height,d),p[3])
  }
}

function windowBay(B,f,h,d,blind=false){
  const {u,w,y0,y1}=h,H=y1-y0
  reveal(B,f,h,d,d-.21,shade)
  // The inner sash sits farther back on the lower half of each double hung window.
  for(let row=0;row<2;row++){
    const low=y0+row*H/2, high=low+H/2, depth=d-.195+row*.038
    B.panel(f,blind && row===1?'crimson-glass-blind':glass,u,low+.022,depth,w-.06,high-low-.042)
    for(const s of [-1,1])B.block(f,u+s*w/6,low+.03,depth+.018,.013,high-low-.05,.022,sash)
    B.block(f,u,(low+high)/2,depth+.017,w-.07,.017,.025,sash)
  }
  surround(B,f,h,d-.107,.057,.128,sash)
  B.block(f,u,y0+H*.50-.027,d-.099,w-.07,.055,.11,sash)
  B.block(f,u,y0-.09,d+.031,w+.14,.11,.206,ivory)
  B.block(f,u,y1+.004,d-.004,w+.072,.064,.125,shade)
  jackArch(B,f,u,y1+.064,d,w)
}

function cornice(B,f,u,l,d){
  for(const [y,h,dep,thick,kind] of [[6.78,.10,.045,.155,shade],[6.865,.074,.080,.21,stone],[6.925,.09,.122,.28,ivory],[7.002,.046,.147,.32,lead]])
    B.block(f,u,y,d+dep,l+.035,h,thick,kind)
}

function courses(B,f,l,r,d){
  const w=r-l,mid=(l+r)/2
  B.block(f,mid,3.49,d+.017,w,.18,.062,ivory)
  B.block(f,mid,4.48,d+.013,w,.113,.056,ivory)
  // Soldier course over the granite water table.
  for(let i=0,n=Math.round(w/.083);i<n;i++){
    const c=i%7===0?0x854b45:i%3===1?0xa56453:0x95584c
    B.panel(f,'solid',l+(i+.5)*w/n,.345,d+.01,w/n-.009,.157,c)
  }
  cornice(B,f,mid,w,d)
}

function quoins(B,f,x,sign,d){
  for(let i=0;i<12;i++){
    const w=i%2?.29:.245
    B.block(f,x+sign*w/2,.39+i*.545,d+.012,w,.295,.063,i%3?ivory:stone)
  }
}

function rod(B,f,a,b,r,color,sides=6){
  // A circular bar in elevation coordinates, including bars directed away
  // from the wall. This also supplies the round handrail and flagstaffs.
  const vec=(p,q)=>p.map((v,i)=>v-q[i]),cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]
  const unit=v=>v.map(x=>x/Math.hypot(...v))
  const axis=unit(vec(b,a)),side=unit(cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0])),up=cross(axis,side)
  const ring=(p,i)=>{const t=i*Math.PI*2/sides;return f.at(...p.map((v,j)=>v+r*(Math.cos(t)*side[j]+Math.sin(t)*up[j])))}
  for(let i=0;i<sides;i++)B.quad('solid',color,ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i))
}

function decal(B,f,u,y,d,w,h,rect,tint=white){
  const [x0,y0,x1,y1]=rect
  for(const tri of [[[0,0],[1,0],[1,1]],[[0,0],[1,1],[0,1]]])B.tri('crimson-carving',tint,tri.map(([x,v])=>f.at(u+(x-.5)*w,y+v*h,d)),tri.map(([x,v])=>[(x0+(x1-x0)*x)/512,1-(y1-(y1-y0)*v)/256]))
}

function frenchDoor(B,f){
  const h={u:0,w:1.46,y0:3.72,y1:6.55},d=.26
  reveal(B,f,h,d+.09,d-.24,stone)
  pane(B,f,0,h.w-.07,h.y0,h.y1,d-.235)
  surround(B,f,h,d-.21,.078,.064,sash)
  for(const s of [-1,1]){
    B.block(f,s*.052,h.y0,d-.145,.065,h.y1-h.y0,.083,sash)
    B.block(f,s*.391,h.y0+.12,d-.188,.027,h.y1-h.y0-.22,.04,sash)
  }
  for(let i=0;i<=6;i++)B.block(f,0,h.y0+.07+(h.y1-h.y0-.14)*i/6,d-.155,h.w-.06,i===0||i===6?.09:.036,.086,sash)
  for(const sign of [-1,1]){
    B.block(f,sign*.889,3.68,.32,.307,3.11,.19,ivory)
    B.block(f,sign*1.045,3.69,.33,.065,3.19,.24,stone)
    B.block(f,sign*.749,3.70,.337,.044,2.92,.23,shade)
  }
  B.block(f,0,6.55,.34,1.79,.26,.25,ivory)
  B.block(f,0,6.79,.33,2.16,.085,.27,stone)
}

function entrance(B,f){
  const h={u:0,w:1.40,y0:.285,y1:2.86}
  reveal(B,f,h,.365,-.12,stone)
  const face=-.074
  // Painted stile-and-rail entrance door: a 4-light transom, 3 x 3 lights
  // above the brass pull and a single sunken lower panel.
  for(const x of [-.62,.62])B.block(f,x,.28,face,.16,2.58,.096,red)
  B.block(f,0,.28,face,1.13,.72,.094,red)
  B.block(f,0,.39,face+.052,.80,.45,.031,0x662732)
  surround(B,f,{u:0,w:.79,y0:.39,y1:.84},face+.083,.035,.045,0x843646)
  pane(B,f,0,1.03,1.00,2.23,face-.032)
  for(const x of [-.172,.172])B.block(f,x,1.0,face+.013,.047,1.23,.065,red)
  for(const y of [.97,1.39,1.80,2.22])B.block(f,0,y,face+.012,1.14,.054,.082,red)
  B.block(f,0,2.28,face,1.18,.155,.105,red)
  pane(B,f,0,.97,2.44,2.68,face-.043)
  for(const x of [-.48,-.24,0,.24,.48])B.block(f,x,2.43,face,.043,.26,.10,red)
  B.block(f,0,2.68,face,1.19,.17,.11,red)
  surround(B,f,h,face+.028,.061,.13,0x652932)
  B.block(f,-.577,.997,face+.104,.11,.21,.039,0x977b48)
  rod(B,f,[-.575,1.08,face+.12],[-.425,1.08,face+.16],.021,0xcead60)
  for(const sign of [-1,1]){
    B.block(f,sign*.812,.27,.259,.223,2.86,.246,ivory)
    B.block(f,sign*.946,.26,.30,.075,2.91,.19,stone)
    B.block(f,sign*1.39,.237,.326,.28,3.18,.265,ivory)
    const profile=[[2.91,.44],[2.935,.505],[2.985,.54],[3.035,.531],[3.09,.499],[3.14,.478],[3.21,.51],[3.275,.60],[3.32,.71],[3.39,.758],[3.445,.72]]
    for(let i=1;i<profile.length;i++){
      const [a,da]=profile[i-1],[b,db]=profile[i],left=sign*1.27-.12,right=sign*1.27+.12
      B.quad('solid',ivory,f.at(left,a,da),f.at(right,a,da),f.at(right,b,db),f.at(left,b,db))
      for(const x of [left,right])B.quad('solid',stone,f.at(x,a,.425),f.at(x,a,da),f.at(x,b,db),f.at(x,b,.425))
    }
  }
  B.block(f,0,2.85,.256,1.83,.294,.255,ivory)
  decal(B,f,0,2.918,.388,1.55,.165,[6,195,506,248],ivory)
  B.block(f,0,3.13,.287,2.14,.093,.338,stone)
  B.block(f,0,3.221,.27,2.39,.254,.313,ivory)
  // Alarm beacon and the small brass letterbox at the entrance's north pier.
  B.block(f,-1.48,2.08,.466,.12,.255,.11,iron)
  B.block(f,-1.48,2.22,.525,.105,.119,.105,0x2c82b7)
  B.block(f,-1.475,.82,.456,.22,.315,.063,0xb9a57e)
  B.block(f,-1.475,1.045,.494,.146,.035,.023,0x746c59)
  for(const [y,d,w,run] of [[.08,1.55,3.57,1.84],[.18,1.25,3.52,1.68],[.275,.96,3.48,1.45]])
    B.block(f,0,y-.095,d,w,.104,run,0xcac6b9)
}

function balcony(B,f){
  B.block(f,0,3.445,.60,3.19,.124,.99,shade)
  B.block(f,0,3.569,.635,3.29,.117,1.05,ivory)
  B.block(f,0,3.684,.655,3.34,.046,1.07,lead)
  const base=3.73,rail=4.59,far=1.13
  for(const y of [base+.065,rail-.078,rail]){
    rod(B,f,[-1.59,y,far],[1.59,y,far],y===rail?.024:.014,iron)
    for(const x of [-1.59,1.59])rod(B,f,[x,y,.33],[x,y,far],.019,iron)
  }
  for(let i=-10;i<=10;i++){
    if(i===-7||i===0||i===7)continue
    const x=i*.158;B.block(f,x,base,far,.022,rail-base,.032,iron)
  }
  for(const x of [-1.106,0,1.106]){
    // Two pointed leaves loop through a lozenge in each ornamental field.
    for(const s of [-1,1]){
      let last=[x,base+.08,far]
      for(let i=1;i<=8;i++){
        const t=i/8,p=[x+s*.122*Math.sin(Math.PI*t),base+.08+.70*t,far]
        rod(B,f,last,p,.012,iron,5);last=p
      }
    }
    for(const sign of [-1,1]){
      rod(B,f,[x,base+.21,far],[x+sign*.079,base+.42,far],.013,iron,5)
      rod(B,f,[x+sign*.079,base+.42,far],[x,base+.64,far],.013,iron,5)
    }
  }
  for(const x of [-1.59,1.59]){
    for(let i=0;i<5;i++)B.block(f,x,base,.34+i*.194,.024,rail-base+.012,.025,iron)
    B.block(f,x,base,far,.048,1.0,.047,iron)
    for(const s of [-1,1]){
      let prev=[x,rail-.03,far]
      for(let i=1;i<=8;i++){
        const angle=i*Math.PI*1.34/8,pt=[x+s*(.047-.047*Math.cos(angle)),rail-.02+.07*Math.sin(angle)+i*.010,far]
        rod(B,f,prev,pt,.013,iron,5);prev=pt
      }
    }
  }
  for(const x of [-1.47,1.47]){
    const s=Math.sign(x),toe=[x,5.25,.367],tip=[x+s*.11,7.27,2.39]
    B.block(f,x,5.12,.306,.144,.34,.141,shade)
    rod(B,f,toe,tip,.031,0x50504c,9)
    rod(B,f,tip,[tip[0]+s*.012,tip[1]+.09,tip[2]+.083],.044,0x65635b,8)
  }
}

function rake(B,f,x0,y0,x1,y1,d,color,thick=.095){
  B.quad('solid',color,f.at(x0,y0,d+.056),f.at(x1,y1,d+.056),f.at(x1,y1+thick,d+.056),f.at(x0,y0+thick,d+.056))
  B.quad('solid',color,f.at(x0,y0+thick,d-.18),f.at(x0,y0+thick,d+.056),f.at(x1,y1+thick,d+.056),f.at(x1,y1+thick,d-.18))
}

function frontPediment(B,f){
  B.tri('solid',stone,[f.at(-1.96,6.93,.267),f.at(1.96,6.93,.267),f.at(0,7.89,.267)])
  B.tri('solid',0xd7d0bd,[f.at(-1.64,6.948,.281),f.at(1.64,6.948,.281),f.at(0,7.67,.281)])
  for(const sign of [-1,1]){
    rake(B,f,sign*1.99,6.95,0,7.83,.373,ivory,.091)
    rake(B,f,sign*2.01,7.02,0,7.90,.387,lead,.035)
    rake(B,f,sign*1.81,6.956,0,7.742,.319,shade,.064)
  }
  decal(B,f,0,6.715,.441,1.50,.995,[128,6,384,184])
}

function gableEnd(B,sign){
  const corner=front.at(sign*halfWidth,0,-4.02),f=elevationFrame(corner[0],corner[2],sign*front.nz,-sign*front.nx)
  const h=holesAt([-2.28,2.28]),d=.012
  wall(B,f,-4.02,4.02,7.02,d,h)
  // The rear eave is fourteen centimetres higher in the survey mesh.
  const points=[[-4.02,7.02],[4.02,7.02],[4.02,7.09+.07*sign],[0,9.18],[-4.02,7.09-.07*sign]]
  for(let i=1;i<points.length-1;i++){
    const pts=[points[0],points[i],points[i+1]];B.tri(brick,white,pts.map(([x,y])=>f.at(x,y,d)),pts.map(([x,y])=>[x/9.27,y/1.44]))
  }
  for(const a of h)windowBay(B,f,a,d)
  for(const [y,H] of [[3.49,.18],[4.48,.113]])B.block(f,0,y,.043,8.045,H,.095,ivory)
  for(const s of [-1,1]){
    quoins(B,f,s*4.00,-s,.018)
    rake(B,f,s*4.07,7.006+.07*(1+s*sign),0,9.107,.086,shade,.082)
    rake(B,f,s*4.09,7.076+.07*(1+s*sign),0,9.177,.114,ivory,.065)
  }
  const half=.848,c=.394
  // Full-height end stacks rise through both eaves. The belt over the first
  // storey wraps around each shaft and the bottom meets the granite plinth.
  for(const [y0,y1,mat] of [[0,.34,granite],[.34,10.18,brick]]){
    surface(B,f,mat,-half,half,y0,y1,c)
    for(const s of [-1,1]){
      const p=f.at(s*half,0,0),ret=elevationFrame(p[0],p[2],s*f.nz,-s*f.nx)
      surface(B,ret,mat,Math.min(-s*c,0),Math.max(-s*c,0),y0,y1,0)
    }
  }
  // Above the roof a stack has four brick faces including the inside wall.
  surface(B,f,brick,-half,half,8.0,10.18,-.285)
  for(const s of [-1,1]){
    const p=f.at(s*half,0,0),ret=elevationFrame(p[0],p[2],s*f.nz,-s*f.nx)
    surface(B,ret,brick,Math.min(s*.285,0),Math.max(s*.285,0),8.0,10.18,0)
  }
  B.block(f,0,3.49,.207,half*2+.023,.18,.414,ivory)
  B.block(f,0,10.17,.045,half*2+.13,.092,.82,0x696763)
}

function railBeds(B,f,side){
  const start=side*1.84,end=side*7.67,far=2.03
  for(const y of [.23,.62])rod(B,f,[start,y,far],[end,y,far],.015,iron)
  for(let i=0;i<=34;i++){
    const x=start+(end-start)*i/34
    B.block(f,x,.10,far,i%8===0?.029:.018,.55+(i%8===0?.07:0),.025,iron)
    if([5,17,29].includes(i))for(const s of [-1,1]){
      rod(B,f,[x,.28,far],[x+s*.16,.425,far],.012,iron,5)
      rod(B,f,[x+s*.16,.425,far],[x,.57,far],.012,iron,5)
    }
  }
  for(const x of [start,end]){
    const near=x===end?.10:.58
    for(const y of [.23,.62])rod(B,f,[x,y,near],[x,y,far],.015,iron)
    for(let i=0;i<=8;i++)B.block(f,x,.10,near+(far-near)*i/8,.021,.57,.021,iron)
  }
  const left=Math.min(start,end),right=Math.max(start,end),g='../environment/gravel'
  B.quad(g,side<0?0xd3ccbd:0xa29a84,f.at(left,.106,.16),f.at(right,.106,.16),f.at(right,.106,far),f.at(left,.106,far),[4,1.3])
  B.block(f,(start+end)/2,.073,far+.065,Math.abs(end-start),.064,.13,stone)
}

function privet(B,f,center,width,height,depth,seed){
  const mat='crimson-privet',rings=8,stacks=6
  const noise=(i,j)=>Math.sin((i+3)*19.949+j*83.22+seed*9.7)*.5+.5
  // The individual bushes overlap near the top. Their separated woody bases
  // leave small patches of the planting bed visible from the sidewalk.
  const point=(i,j)=>{
    const theta=i*2*Math.PI/rings,lat=j*Math.PI/stacks-Math.PI/2
    const horizontal=Math.max(.015,Math.pow(Math.max(0,Math.cos(lat)),.69))
    const rough=.935+.115*noise(i%rings,j)
    const x=width*.5*Math.cos(theta)*horizontal*rough, z=.57*Math.sin(theta)*horizontal*rough
    const y=.31+height*(.48+.52*Math.sin(lat))+.035*noise(i%rings,j)*horizontal
    return [center+x,y,depth+z]
  }
  for(let i=0;i<rings;i++)for(let j=0;j<stacks;j++){
    const p=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
    const uv=[[i/rings*3,j/stacks*1.65],[(i+1)/rings*3,j/stacks*1.65],[(i+1)/rings*3,(j+1)/stacks*1.65],[i/rings*3,(j+1)/stacks*1.65]]
    for(const tri of [[0,1,2],[0,2,3]])B.tri(mat,j>2?white:0xd8cfb9,tri.map(k=>f.at(...p[k])),tri.map(k=>uv[k]))
  }
  for(let i=0;i<3;i++)rod(B,f,[center-.03,.105,depth],[center+(i-1)*width*.19,.46+height*.25,depth+(i-1)*.09],.021,0x594535,6)
  // Upright sprigs from the photographed plant break up the trimmed outline.
  for(let i=0;i<34;i++){
    const angle=i*2.4,lat=.30+1.17*noise(i,2),ring=Math.cos(lat)
    const x=center+Math.cos(angle)*ring*width*.51,z=depth+Math.sin(angle)*ring*.586
    const y=.23+height*(.48+.52*Math.sin(lat)),h=.12+.13*noise(i,4),r=.06+.048*noise(i,1)
    const ux=r*Math.cos(angle+.6),uz=r*Math.sin(angle+.6)
    B.quad('crimson-sprig',white,f.at(x-ux,y,z-uz),f.at(x+ux,y,z+uz),f.at(x+ux+.025,y+h,z+uz),f.at(x-ux+.025,y+h,z-uz))
  }
}

export function addCrimsonFront(T,group,world){
  if(!world?.buildings?.some(b=>b.id==='401-1'))return
  const B=createElevationBatch(T,group,materials,groupName,['crimson-bond','crimson-granite','crimson-privet']),f=front
  B.setHouse('401-1')
  for(const sign of [-1,1]){
    const lo=sign<0?-halfWidth:1.965,hi=sign<0?-1.965:halfWidth,d=.018
    const holes=holesAt([sign*3.63,sign*5.83])
    wall(B,f,lo,hi,7.02,d,holes)
    for(const h of holes)windowBay(B,f,h,d,sign<0&&h.y0===firstRow[0])
    courses(B,f,lo,hi,d);quoins(B,f,sign*halfWidth,-sign,d)
    const x=sign*1.965
    B.quad(brick,white,f.at(x,0,d),f.at(x,0,.268),f.at(x,7.02,.268),f.at(x,7.02,d),[.027,4.88])
    // Cast iron downpipes are inboard of the quoined corner on each wing.
    rod(B,f,[sign*(halfWidth-.73),.11,.122],[sign*(halfWidth-.73),6.87,.122],.062,0x443b35,8)
    for(const y of [.7,2.79,5.48])B.block(f,sign*(halfWidth-.73),y,.119,.145,.055,.14,lead)
    railBeds(B,f,sign);gableEnd(B,sign)
  }
  wall(B,f,-1.965,1.965,7.02,.258,[{u:0,w:1.40,y0:.285,y1:2.86},{u:0,w:1.46,y0:3.72,y1:6.55}])
  for(const sign of [-1,1])quoins(B,f,sign*1.958,-sign,.262)
  entrance(B,f);frenchDoor(B,f);balcony(B,f);frontPediment(B,f)
  for(const [i,[u,w,h,d]] of [[2.62,1.42,.58,.81],[3.53,1.49,.64,1.04],[4.51,1.68,.68,.91],[5.58,1.63,.73,.96],[6.66,1.59,.68,.97],[7.15,1.02,.55,.85]].entries())privet(B,f,u,w,h,d,i)
  privet(B,f,-4.98,.85,.22,.66,8)
  B.finish()
  const blindMesh=group.getObjectByName(groupName)?.children.find(o=>o.name.endsWith('/crimson-glass-blind'))
  if(blindMesh){
    let scene=group
    while(scene.parent)scene=scene.parent
    blindMesh.material.emissive.set(0xe3aa70)
    blindMesh.onBeforeRender=()=>{blindMesh.material.emissiveIntensity=scene.userData.dusk?.28:0}
  }
}
