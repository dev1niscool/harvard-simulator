// Weld Boat House, Cambridge 437-11, survey object 380. U follows the
// river elevation towards the east, D points out across the Charles.
// See research/square-river.md for the surveyed roof sections and photos.
import {createElevationBatch,elevationFrame} from './house-upgrades.js'

const tau=Math.PI*2,red=0x9c4c36,wood=0x713628,iron=0x3f3b36,sand=0xe7c593,
  pale=0xecd7b1,stone=0xb09a82,copper=0x679185,glass='solid-glass',stucco='street-base-brick'
const sin=.15258,cos=Math.sqrt(1-sin*sin)
const p=(u,y,d)=>[-420.63+u*cos+d*sin,y,175.13-u*sin+d*cos]
function side(u,d,nx,nz){
  const [x,,z]=p(u,0,d)
  return elevationFrame(x,z,nx*cos+nz*sin,nz*cos-nx*sin)
}
const base=side(0,0,0,1)

function strip(B,a,b,w,c){
  const v=b.map((x,i)=>x-a[i]),len=Math.hypot(...v),flat=Math.hypot(v[0],v[2])
  const s=flat<1e-6?[1,0,0]:[v[2]/flat,0,-v[0]/flat]
  const q=[v[1]*s[2]/len,(v[2]*s[0]-v[0]*s[2])/len,-v[1]*s[0]/len]
  const corner=(u,j)=>u.map((x,i)=>x+w*.5*((j===0||j===3?-1:1)*s[i]+(j<2?-1:1)*q[i]))
  for(let j=0;j<4;j++)B.quad('solid',c,corner(a,j),corner(b,j),corner(b,(j+1)%4),corner(a,(j+1)%4))
}

function wall(B,f,w,low,h){
  B.block(f,0,low,-.422,w,h,.38,sand)
  B.panel(f,stucco,0,low,-.227,w,h,0xffd89f,[w/6,h/5])
  if(low<1){
    B.block(f,0,0,-.172,w,1.78,.336,stone)
    B.panel(f,'lamp-masonry',0,1.75,.003,w,.58,0xe6d5cc,[w/5,.113])
    B.block(f,0,1.726,.021,w,.103,.178,0xc5ae93)
  }
  for(const s of [-1,1]){
    const x=s*(w/2-.245)
    B.block(f,x,Math.max(low,1.75),-.141,.495,low+h-Math.max(low,1.75),.33,red)
    for(let y=Math.max(low,2.31);y<low+h-.31;y+=.921)
      B.block(f,x-s*.195,y,-.103,.73,.372,.28,red)
    B.fine(()=>{
      const a=s*(w/2-.803)
      B.block(f,a,1.86,.093,.083,low+h-2,.086,iron)
      for(let y=2;y<low+h-.3;y+=1.31)B.block(f,a,y,.082,.141,.056,.171,iron)
    })
  }
  for(const [dy,depth,c] of [[-.31,.25,pale],[-.18,.4,stone],[-.074,.55,iron]])
    B.block(f,0,low+h+dy,0,w+.22,.108,depth,c)
}

// Recessed timber sash, masonry lining and sill, including the lower
// panels and double leaves on the shell-room openings.
function windowBay(B,f,x,y,w,h,door=false){
  B.panel(f,glass,x,y,-.199,w,h,0x576571)
  for(const s of [-1,1]){
    B.block(f,x+s*(w/2+.094),y-.036,-.052,.19,h+.085,.361,red)
    B.block(f,x+s*(w/2-.033),y,-.123,.084,h,.124,wood)
  }
  B.block(f,x,y-.1,-.019,w+.55,.111,.42,pale)
  B.block(f,x,y+h-.06,-.001,w+.355,.153,.31,red)
  B.block(f,x,y+h*.473,-.112,w,.074,.101,wood)
  if(door){
    B.block(f,x,y,-.108,.119,h,.124,wood)
    B.block(f,x,y,-.093,w,.46,.117,wood)
  }
  B.fine(()=>{
    for(let i=1;i<4;i++){
      if(i!==2||!door)B.block(f,x+w*(i/4-.5),y,-.145,.029,h,.05,wood)
      if(i!==2)B.block(f,x,y+i*h/4,-.146,w,.035,.046,wood)
    }
    if(door)for(const t of [-1,1]){
      B.block(f,x+t*w/4,y+.052,-.023,w*.397,.315,.049,red)
      B.block(f,x+t*.104,y+.899,-.039,.032,.266,.035,0xb18e52)
    }
  })
}

function fan(B,f,x,y,r,gable=false){
  const n=16,a=(i,r,d)=>f.at(x+r*Math.cos(i*tau/32),y+r*Math.sin(i*tau/32),d)
  for(let i=0;i<n;i++){
    B.tri(glass,0x465666,[a(i,r,-.182),a(i+1,r,-.182),f.at(x,y,-.182)])
    B.quad('solid',wood,a(i,r,-.198),a(i,r,.127),a(i+1,r,.127),a(i+1,r,-.198))
    B.quad('solid',gable?pale:red,a(i,r,.127),a(i,r+.257,.127),a(i+1,r+.257,.127),a(i+1,r,.127))
    B.quad('solid',gable?stone:wood,a(i,r+.257,.127),a(i,r+.257,-.258),a(i+1,r+.257,-.258),a(i+1,r+.257,.127))
    for(const k of [.35,.73,.986]){
      B.quad('solid',wood,a(i,r*k,-.056),a(i,r*k-.053,-.056),a(i+1,r*k-.053,-.056),a(i+1,r*k,-.056))
    }
    if(i%2===0&&i)strip(B,a(i,r*.34,-.065),a(i,r,-.065),gable?.102:.043,wood)
    B.fine(()=>strip(B,a(i,r,.132),a(i,r+.25,.132),.016,gable?stone:wood))
  }
  for(let j=-1;j<=1;j++)B.block(f,x+j*.144,y+r-.034,.132,.126,j?.364:.563,.16,pale)
}

function arch(B,f,x,r=1.221,door=true){
  const bottom=door?1.819:2.388,h=4.386-bottom
  windowBay(B,f,x,bottom,r*2,h,door)
  fan(B,f,x,4.386,r)
  for(const sign of [-1,1])for(const y of [2.518,3.293,4.07])
    B.block(f,x+sign*(r+.143),y,-.023,.315,.192,.369,red)
}

function balcony(B){
  const f=side(0,13.19,0,1)
  B.block(f,0,6.327,-1.806,14.46,.326,4.667,stone)
  B.block(f,0,6.262,.437,14.566,.134,.357,pale)
  for(const x of [-6.80,-6.32,-2.04,2.04,6.32,6.80]){
    for(let i=0;i<4;i++)B.block(f,x,5.819+i*.111,.087+i*.061,.242,.118,.475+i*.121,pale)
  }
  for(const y of [6.688,7.455])B.block(f,0,y,.455,14.396,.063,.069,iron)
  for(let j=-8;j<=8;j++)B.block(f,j*.888,6.607,.455,.061,.965,.064,iron)
  B.fine(()=>{
    for(let j=-40;j<=40;j++)B.block(f,j*.1776,6.675,.455,.027,.791,.027,iron)
    for(const x of [-4.082,.04,4.132]){
      strip(B,f.at(x,6.658,.444),f.at(x,8.967,2.731),.057,pale)
      B.block(f,x,6.65,.494,.171,.232,.153,iron)
    }
  })
}

function entrance(B){
  const f=side(0,-12.548,0,-1)
  // Rusticated centre break and carved entrance porch on Memorial Drive.
  B.block(f,0,1.736,.194,3.649,8.63,.887,sand)
  B.block(f,0,1.758,.687,1.993,3.508,.188,wood)
  for(const x of [-.442,.442])for(const y of [1.938,3.319])
    B.block(f,x,y,.801,.734,1.137,.081,0x4a3025)
  for(const s of [-1,1]){
    for(let j=0;j<10;j++)B.block(f,s*1.576,1.792+j*.828,.663,j%2?.566:.784,.409,.175,red)
    B.block(f,s*1.039,1.79,.829,.255,3.2,.46,pale)
    for(let i=0;i<4;i++)B.block(f,s*1.039,4.757+i*.094,.859,.296+i*.049,.1,.514+i*.071,pale)
    for(const y of [1.92,2.43,2.95]){
      B.block(f,s*1.039,y,.865,.334,.09,.495,stone)
    }
    B.block(f,s*1.509,3.726,.949,.17,.382,.194,iron)
    B.block(f,s*1.509,3.754,1.011,.144,.295,.14,0xffdda8)
  }
  for(const y of [5.135,10.325]){
    B.block(f,0,y,.774,3.037,.296,.899,pale)
    B.block(f,0,y+.247,.847,3.301,.118,.99,stone)
    for(let j=-6;j<=6;j++)B.block(f,j*.224,y-.111,1.159,.101,.16,.121,pale)
    for(const s of [-1,1]){
      const a=k=>f.at(s*(1.461-.07*k),y+.384+(y>9?1.916:.677)*(1-Math.cos(k*tau/80)),1.153)
      for(let k=0;k<20;k++)strip(B,a(k),a(k+1),.144,pale)
    }
    const high=y>9,apex=high?1.916:.677
    B.tri('solid',stone,[f.at(-1.283,y+.31,1.081),f.at(1.283,y+.31,1.081),f.at(0,y+.31+apex,1.081)])
    if(high)for(const t of [-1,1]){
      // The central cartouche rises out of paired scrolls and leaves.
      for(let j=0;j<14;j++){
        const scroll=i=>f.at(t*(.712+(.346-.018*i)*Math.cos(i*.503)),y+.657+(.346-.018*i)*Math.sin(i*.503),1.201)
        strip(B,scroll(j),scroll(j+1),.088,pale)
      }
      for(let j=0;j<3;j++){
        B.tri('solid',pale,[f.at(t*.05,y+.79,1.163),f.at(t*(.575-j*.135),y+1.14+j*.35,1.18),f.at(t*.045,y+1.398,1.189)])
      }
      strip(B,f.at(0,y+1.283,1.182),f.at(0,y+2.49,1.182),.134,pale)
    }
    B.block(f,0,y+.415,1.088,.627,.602,.1,iron)
    B.block(f,0,y+.458,1.156,.536,.513,.102,pale)
    B.block(f,0,y+.607,1.222,.378,.194,.037,red)
    B.tri('solid',red,[f.at(-.19,y+.638,1.245),f.at(.19,y+.638,1.245),f.at(0,y+.431,1.245)])
    for(const u of [-.092,.092,0])B.block(f,u,y+(u===0?.531:.69),1.245,.133,.089,.03,pale)
  }
  windowBay(B,side(0,-13.598,0,-1),0,6.522,1.255,2.87)
  for(let j=0;j<10;j++)B.block(f,0,.181*j,2.688-j*.165,5.652,.183,5.522-j*.33,0xbdab91)
  for(const s of [-1,1]){
    B.block(f,s*5.356,0,2.075,4.926,1.727,4.798,stone)
    B.block(f,s*5.356,1.728,2.25,4.728,.09,4.42,0x4e5f35)
    B.block(f,s*3.053,.026,4.371,.737,1.413,.774,stone)
    B.block(f,s*3.053,1.439,4.371,.922,.145,.957,pale)
  }
}

function elevations(B){
  for(const s of [-1,1]){
    const river=s>0
    const mid=side(0,river?13.18:-12.548,0,s)
    wall(B,mid,10.496,0,river?6.59:10.44)
    if(river){
      const upper=side(0,9.19,0,1)
      wall(B,upper,10.467,6.59,3.85)
      for(const x of [-3.867,0,3.867]){
        arch(B,mid,x,1.236)
        windowBay(B,upper,x,6.621,1.37,2.731,true)
      }
    }else{
      for(const x of [-3.714,3.714]){
        for(const y of [2.36,6.641])windowBay(B,mid,x,y,1.397,2.574)
        B.block(mid,x,5.067,.058,1.926,.253,.212,pale)
      }
    }
    for(const t of [-1,1]){
      const tower=side(9*t,13.22*s,0,s),wing=side(18.652*t,12.557*s,0,s)
      wall(B,tower,7.689,0,10.44)
      wall(B,wing,11.72,0,6.601)
      arch(B,tower,0,1.29)
      windowBay(B,tower,0,6.786,1.292,2.504)
      for(const x of [-2.902,2.902])arch(B,wing,x,1.248,river)
      B.block(base,t*12.664,6.502,s*9.179,.394,3.931,8.092,sand)
      B.block(base,t*5.231,6.535,s*11.081,.312,3.908,4.295,sand)
    }
    const end=side(s*24.46,0,s,0)
    wall(B,end,25.107,0,6.601)
    for(const x of [-3.608,0,3.608])arch(B,end,x,1.053,false)
    for(const x of [-10.016,-6.941,6.941,10.016]){
      windowBay(B,end,x,2.39,1.287,2.421)
      B.block(end,x,4.718,.062,.327,.391,.242,pale)
      B.block(end,x,5.411,.016,1.589,.542,.092,red)
      B.block(end,x,5.52,.089,1.259,.316,.065,stone)
    }
  }
  balcony(B)
  entrance(B)
}

// The two long raised ridges carry the four flared hips. Where the
// roof plane meets a cross gable the lower section continues to the eaves.
function roof(B){
  function tile(a,b,c,d,col=0xe28e70){
    const w=Math.hypot(...a.map((v,i)=>b[i]-v)),t=Math.hypot(...d.map((v,i)=>c[i]-v))
    const h=Math.hypot(...a.map((v,i)=>(v+b[i]-c[i]-d[i])/2))
    const uv=[[0,0],[w/4,0],[(w+t)/8,h/3.7],[(w-t)/8,h/3.7]]
    B.tri('lamp-masonry',col,[a,b,d],[uv[0],uv[1],uv[3]])
    if(t>.001)B.tri('lamp-masonry',col,[b,c,d],[uv[1],uv[2],uv[3]])
  }
  for(const s of [-1,1]){
    const d=s>0?9.19:-12.548
    tile(p(-5.408,10.418,d+s*.277),p(5.408,10.418,d+s*.277),p(8.164,14.93,5.051*s),p(-8.164,14.93,5.051*s))
    const x=9*s
    strip(B,p(x,16.454,-9.318),p(x,16.454,9.318),.125,red)
    const gable=side(s*18.531,0,s,0)
    const ridge=s>0?9.725:9.416
    B.tri(stucco,0xecd3b1,[gable.at(-6.51,ridge,-.217),gable.at(6.51,ridge,-.217),gable.at(0,15.232,-.217)])
    fan(B,gable,0,ridge+.052,2.88,true)
    B.block(gable,0,ridge-.054,.04,12.988,.145,.326,wood)
    tile(p(s*24.776,6.58,-12.814),p(s*24.776,6.58,12.814),
      p(s*18.531,ridge,6.51),p(s*18.531,ridge,-6.51))
    for(const t of [-1,1]){
      const edge=(i,j)=>{
        const a=i/5,b=4.217*(1-a)
        return p(x+j*b,10.428+6.032*(a-.17*a*(1-a)),t*(9.318+b))
      }
      for(let i=0;i<5;i++){
        tile(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1))
        for(const k of [-1,1]){
          const center=(i,i2)=>p(x+i2*4.217*(1-i/5),edge(i,i2)[1],0)
          tile(center(i,k),edge(i,k),edge(i+1,k),center(i+1,k))
          strip(B,edge(i,k),edge(i+1,k),.095,red)
        }
      }
      strip(B,edge(5,1),p(x,16.911,t*9.318),.121,wood)
      // The two broad, low wings meet the cross-axis gables under the fans.
      tile(p(s*12.626,6.58,t*12.814),p(s*24.776,6.58,t*12.814),p(s*18.531,ridge,t*6.51),p(s*12.626,ridge,t*6.51))
      tile(p(s*11.913,ridge,t*6.51),p(s*18.61,ridge,t*6.51),p(s*18.61,15.232,0),p(s*9.152,15.232,0))
      strip(B,gable.at(6.487*t,ridge,-.018),gable.at(0,15.21,-.018),.214,stone)
      strip(B,gable.at(6.47*t,ridge+.128,.06),gable.at(0,15.347,.06),.099,red)
      strip(B,p(s*18.56,ridge,t*6.51),p(s*24.806,6.592,t*12.829),.084,red)
      const u=(t>0?6.337:5.957)*s,v=t>0?5.479:-8.381,w=t>0?.826:.713,h=t>0?2.871:2.192
      B.block(base,u,10.324,v,w,7.472,h,0xd3b991)
      for(let j=0;j<3;j++)B.block(base,u,17.796+j*.179,v,w+.101+j*.06,.188,h+.121+j*.061,j===2?red:wood)
      B.block(base,u,18.341,v,w+.21,.071,h+.238,pale)
    }
    strip(B,p(s*18.661,15.264,0),p(s*9.121,15.264,0),.13,red)
    for(const x of s>0?[-4.06,0,4.06]:[-3.86,3.86]){
      const f=side(x,s>0?8.741:-12.133,0,s)
      B.block(f,0,10.885,-1.534,1.567,1.875,2.558,copper)
      windowBay(B,f,0,11.189,1.103,1.441)
      B.block(f,0,10.942,.072,1.539,.178,.231,copper)
      const a=(j,d)=>f.at(.976*Math.cos(tau*j/24),12.738+.665*Math.sin(tau*j/24),d)
      for(let j=0;j<12;j++){
        B.quad('solid',copper,a(j,.22),a(j+1,.22),a(j+1,-3.227),a(j,-3.227))
        B.tri('solid',0x99ad94,[a(j,.215),a(j+1,.215),f.at(0,12.718,.215)])
        strip(B,a(j,.218),a(j+1,.218),.061,0xaac1a4)
      }
      for(const k of [-1,1])B.block(f,k*.767,10.87,-1.382,.172,1.911,3.146,copper)
    }
  }
  // Copper monitor with a shallow hipped cap above the attic.
  B.block(base,0,14.537,0,16.431,.411,10.301,0x897f72)
  B.block(base,.082,14.89,-1.721,9.325,.423,3.352,0x365b54)
  for(const s of [-1,1]){
    B.quad('solid',copper,p(-4.63,15.273,-1.72+s*1.679),p(4.795,15.273,-1.72+s*1.679),p(3.146,16.04,-1.72),p(-2.981,16.04,-1.72))
    B.tri('solid',copper,[p(.082+s*4.71,15.273,-3.402),p(.082+s*4.71,15.273,-.041),p(.082+s*3.062,16.04,-1.72)])
    for(let i=-5;i<=5;i++)strip(B,p(i*.584,15.301,-1.72+s*1.679),p(i*.584,16.061,-1.72),.069,0x43645c)
  }
}

// Sloping timber aprons to the floating dock. Keep the planking separate
// from the broad continuous walking surface below the seam lines.
function slips(B){
  const ramp=(x,t)=>p(x,1.831-1.364*t,12.557+t*15.63)
  for(const s of [-1,1]){
    const a=6.04*s,b=22.179*s
    B.quad('solid',0xb59d80,ramp(a,0),ramp(b,0),ramp(b,1),ramp(a,1))
    for(const x of [a,b]){
      B.quad('solid',0x75644f,ramp(x,0),ramp(x,1),p(x,.207,28.187),p(x,1.571,12.557))
      for(let j=0;j<4;j++)B.block(base,x,.04,13.117+j*4.182,.177,1.696-j*.368,.234,iron)
    }
    B.fine(()=>{
      for(let j=1;j<57;j++){
        const t=j/76,x=(a+b)/2
        B.block(base,x,1.818-1.364*t,12.557+t*15.63,16.11,.019,.017,0x655445)
      }
    })
    B.quad('solid',0xcebfab,p(a,.842,24.202),p(b,.842,24.202),p(b,.548,28.187),p(a,.548,28.187))
    for(let j=0;j<=4;j++)B.block(base,s*6.051,1.78-.204*j,13.187+2.341*j,.047,.94,.047,iron)
    strip(B,p(a,2.71,13.187),p(a,1.899,22.551),.046,iron)
    B.block(base,s*6.263,.031,13.297,.31,1.806,1.385,stone)
  }
  B.block(base,0,.031,13.882,12.376,1.779,2.157,stone)
  for(let j=-2;j<=2;j++){
    B.block(base,j*2.574,.114,14.987,.237,1.547,.218,stone)
    for(const sign of [-1,1])strip(B,p(j*2.574,.842,15.039),p(j*2.574+sign*.361,1.53,15.039),.177,stone)
  }
  B.block(base,0,1.57,14.923,12.494,.259,.392,pale)
  B.block(base,0,1.808,14.715,12.327,.748,.351,stone)
  B.block(base,0,2.547,14.715,12.461,.136,.508,pale)
  for(const x of [-5.135,0,5.135])B.panel(base,'lamp-masonry',x,1.871,14.898,1.88,.587,0xe1d6c6,[.484,.162])
  B.block(base,0,.117,29.454,50.39,.287,2.83,0x8e7963)
  B.block(base,0,.196,30.91,50.413,.128,.089,pale)
  for(let j=-6;j<=6;j++)B.block(base,j*4,.169,29.45,.044,.241,2.89,iron)
  // Two practice shells alongside the float with pointed ends and paired
  // outriggers. The exact boats present vary from one season to another.
  for(const [i,x] of [-2.35,2.541].entries()){
    const hull=(j,s)=>p(x+s*.273*Math.sin(j*tau/24)**.55,.359,18.567+j*.744)
    for(let j=0;j<12;j++){
      B.quad('solid',0x332820,hull(j,-1),hull(j,1),hull(j+1,1),hull(j+1,-1))
      for(const s of [-1,1]){
        B.quad('solid',i?0xb13b3a:0xf4e9d3,hull(j,s),hull(j+1,s),p(x,.07,18.567+(j+1)*.744),p(x,.07,18.567+j*.744))
        strip(B,hull(j,s),hull(j+1,s),.034,pale)
      }
    }
    for(const z of [21.729,23.541]){
      B.block(base,x,.357,z,.359,.074,.291,iron)
      for(const s of [-1,1])for(const t of [-1,1])strip(B,p(x+s*.235,.368,z+t*.36),p(x+s*.849,.47,z),.042,stone)
    }
  }
}

export function addSquareRiver(T,scene,world){
  if(!world.buildings.some(b=>b.id==='437-11'))return
  const name='Weld Boat House · Charles River'
  const B=createElevationBatch(T,scene,new URL('../assets/textures/',import.meta.url),name,['lamp-masonry',stucco])
  B.setHouse('weld-boat-house')
  elevations(B)
  roof(B)
  slips(B)
  B.finish()
  const group=scene.getObjectByName(name)
  group.userData.webAnchor=true
  return group
}
