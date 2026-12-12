// Stone Hall, 438-6. U runs across Old Quincy toward the north end from
// the courtyard. The two returns and gable ends have different survey angles.
// See Gazette Quincy_02, Crimson "Quincy Stone Hall", and the two-sided
// court and Plympton photographs in assets/references.
import {measuredSide,masonry,revealBox,room} from './quincy-details.js'
const trim=0xede7d7,stone=0xcfc3ab,brick=0x905345,pipe=0x433631
const sides=[-1,1]

function sash(B,f,x,b,w,h,d,dormer=false){
  const back=d-(dormer?.11:.19),wide=w>1.70
  revealBox(B,f,x,b,w,h,d,back,dormer?stone:0x745a4e)
  room(B,f,x,b,w,h,back)
  for(const side of sides){
    B.panel(f,'solid',x+side*(w-.071)/2,b,back+.041,.071,h,trim)
    if(wide)B.block(f,x+side*w*.322,b,back+.051,.079,h,.072,trim)
  }
  for(const dy of [0,h-.065])B.panel(f,'solid',x,b+dy,back+.045,w,.065,trim)
  B.block(f,x,b+h*.49,back+.036,w,.055,.054,trim)
  B.block(f,x,b-.065,d-.033,w+.103,.083,.39,stone)
  if(!dormer){
    B.quad('solid',brick,f.at(x-w/2,b+h,d+.013),f.at(x+w/2,b+h,d+.013),
      f.at(x+w/2+.115,b+h+.175,d+.037),f.at(x-w/2-.115,b+h+.175,d+.037))
  }
  B.fine(()=>{
    const count=wide?6:4
    for(let j=1;j<count;j++)B.panel(f,'solid',x+(j/count-.5)*w,b,back+.024,.021,h,trim)
    for(let j=1;j<6;j++)if(j!==3)B.panel(f,'solid',x,b+h*j/6,back+.027,w,.021,trim)
    if(!dormer)for(let j=1;j<9;j++)B.panel(f,'solid',x+(j/9-.5)*w,b+h+.012,d+.044,.012,.151,0xad816f)
  })
}

function openingWall(B,f,l,r,top,d,bays,portal=false){
  // Split each bay into courses, leaving the full aperture out of the masonry.
  const four=top>13,span=four?3.40:top/3
  for(const [j,x] of bays.entries()){
    const a=j===0?l:(x+bays[j-1])/2,c=j===bays.length-1?r:(x+bays[j+1])/2
    for(let k=0;k<(four?4:3);k++){
      const base=k*span,t=k===(four?3:2)?top:(k+1)*span
      if(portal&&j===4&&!k){
        // The barrel vault is open to the sky at both entrances.
        const spring=2.25,radius=1.63
        masonry(B,f,a,-radius,0,4,d);masonry(B,f,radius,c,0,4,d)
        for(let n=0;n<20;n++){
          const angle=n*Math.PI/20,next=(n+1)*Math.PI/20
          const x0=radius*Math.cos(angle),x1=radius*Math.cos(next)
          const p=[[x0,spring+radius*Math.sin(angle)],[x1,spring+radius*Math.sin(next)],[x1,4],[x0,4]]
          for(const idx of [[0,1,2],[0,2,3]])B.tri('../textures/kirk-masonry',0xfff5f0,idx.map(i=>f.at(...p[i],d)),idx.map(i=>[p[i][0]/5.6,p[i][1]/4.9]))
        }
        continue
      }
      const bottom=portal&&j===4&&k===1?4:base
      if(portal&&d===.47&&!k&&(j===1||j===7)){
        const left=x-.71,right=x+.71
        masonry(B,f,a,left,0,t,d);masonry(B,f,right,c,0,t,d)
        masonry(B,f,left,right,3.12,t,d)
        revealBox(B,f,x,0,1.42,3.12,d,.195,stone)
        continue
      }
      const w=portal&&[2,4,6].includes(j)?1.99:1.145,h=k===3?1.53:1.90
      const b=k===3?11.415:base+.91
      masonry(B,f,a,x-w/2,bottom,t,d);masonry(B,f,x+w/2,c,bottom,t,d)
      masonry(B,f,x-w/2,x+w/2,bottom,b,d);masonry(B,f,x-w/2,x+w/2,b+h,t,d)
      sash(B,f,x,b,w,h,d)
    }
  }
}

function dormers(B,frame,origin,strip){
  for(const [u,d,bottom,head,w,nu,nd] of dormerSurvey){
    const [x,,z]=origin.at(u,0,d)
    const f=frame(x,z,origin.nz*nu+origin.nx*nd,-origin.nx*nu+origin.nz*nd)
    const h=head-bottom
    B.panel(f,'solid',0,bottom,.025,w,h,stone)
    sash(B,f,0,bottom+.09,w-.205,h-.18,.16,true)
    const rise=head>16?.49:.45
    B.tri('solid',trim,[f.at(-w/2,head,.111),f.at(w/2,head,.111),f.at(0,head+rise,.114)])
    for(const side of sides)strip(B,f,[side*(w/2+.048),head-.02],[0,head+rise],.092,.16,stone)
    B.block(f,0,head-.061,.10,w+.105,.12,.21,trim)
  }
}

export function stoneFacades(B,frame,origin,street,strip,arch,cornice){
  // The door bays meet the stair entrances on the court side. Plympton has
  // an uninterrupted nine-bay wall above a low iron fence and the open arch.
  const courtBays=[-11.10,-9.23,-6.73,-3.62,0,3.47,6.39,9.23,11.94]
  // The inset leaves, casings and independent transoms go in stoneHall.
  openingWall(B,origin,-12.04,13.63,13.60,.47,courtBays,true)
  openingWall(B,street,-13.64,12.10,13.60,.70,courtBays.map(x=>-x).reverse(),true)
  for(const [a,b,c,d,h,count] of [
    [-12,-11.93,-34.82,-11.94,11.11,8],[-35.04,-11.31,-34.86,-1.72,11.11,3],
    [-34.30,-1.18,-32.72,16.47,11.11,6],[-32.72,16.47,-21.41,16.11,11.11,4],
    [-21.41,16.11,-22.96,-1.16,11.11,6],[-22.96,-1.16,-12.04,-1.16,11.11,4],
    [13.63,-.86,24.86,-.87,10.68,4],[24.86,-.87,24.82,16.265,10.68,6],
    [24.82,16.265,35.87,16.36,10.68,4],[35.87,16.36,35.92,-.885,10.68,6],
    [36.65,-1.64,36.67,-11.35,10.68,3],[36.35,-11.83,13.66,-11.83,10.68,8]
  ]){
    const f=measuredSide(frame,origin,a,b,c,d),w=f.span
    const bays=Array.from({length:count},(_,j)=>w*((j+.5)/count-.5))
    openingWall(B,f,-w/2,w/2,h,.02,bays)
    for(const y of [h/3,2*h/3])B.block(f,0,y,.031,w,.094,.14,0x784335)
    B.block(f,0,.014,.018,w,.29,.17,0x704534)
    B.block(f,0,h-.205,.025,w+.18,.27,.41,stone)
    B.block(f,0,h+.055,.039,w+.22,.089,.56,trim)
    B.fine(()=>{
      for(let k=0;k<Math.floor(w/.37);k++)B.panel(f,'solid',-w/2+.2+k*.37,h-.17,.241,.135,.12,trim)
    })
  }
  // All short offsets in the municipal outline are real masonry returns.
  for(const [a,b,c,d,h] of [
    [-34.82,-11.94,-35.04,-11.31,11.11],[-34.86,-1.72,-34.30,-1.18,11.11],
    [-12.04,-1.16,-12.04,.48,13.60],[13.63,.48,13.63,-.86,13.60],
    [35.92,-.885,36.65,-1.64,10.68],[36.67,-11.35,36.35,-11.83,10.68],
    [13.66,-11.83,13.66,-12.50,13.60],[-12,-12.50,-12,-11.93,13.60]
  ]){
    const f=measuredSide(frame,origin,a,b,c,d)
    masonry(B,f,-f.span/2-.045,f.span/2+.045,.01,h,0)
  }
  B.block(origin,.79,13.55,-.24,25.78,.16,1.67,stone)
  cornice(B,street,25.85,10.54,.73,[stone,trim]);cornice(B,street,25.85,13.31,.72,[trim,stone])
  for(const y of [3.63,6.96])for(const s of sides)B.block(street,s*7.2,y,.72,10.33,.097,.143,0x75402f)
  // The Plympton gateway is brick, with a fine radial header course.
  arch(B,street,0,2.25,1.63,.175,.075,.696,brick)
  for(const s of sides){
    B.block(street,s*1.714,.02,.405,.167,2.23,.756,brick)
    B.block(street,s*12.04,.015,.79,.098,13.21,.09,pipe)
    B.block(street,s*7.17,.019,.744,10.40,.31,.196,0x714031)
    for(let i=0;i<7;i++)B.block(street,s*1.715,.02+.317*i,.758,.16,.019,.073,0xaa7460)
  }
  for(const s of sides){
    const x=s*2.04
    B.block(street,x,7.96,.841,.22,.29,.23,pipe)
    const flag=(i,j)=>street.at(x+s*(i*.11+j*(.34+.13*Math.sin(i*5))),8.15+i*.29-j*1.83,.80+i*.71+.095*j)
    for(let k=0;k<14;k++){
      const a=.53+2.74*k/14,b=.53+2.74*(k+1)/14
      B.quad('solid',0x9b2636,flag(a,0),flag(b,0),flag(b,1),flag(a,1))
    }
    const p=(i,x)=>street.at(x+s*i*.11,8.15+i*.29,.80+i*.71)
    B.quad('solid',pipe,p(0,x-.031),p(0,x+.031),p(3.47,x+.031),p(3.47,x-.031))
  }
  dormers(B,frame,origin,strip)
}

// Paired cheek triangles of 438-6: local U/D at the sill midpoint, sill,
// eave, width and outward normal projected onto the long/cross wall axes.
const dormerSurvey=[
  [3.717, -11.3, 14.435, 16.178, 1.628, 0.003, -1.0],
  [6.404, -11.506, 14.279, 16.178, 1.628, 0.003, -1.0],
  [9.099, -11.276, 14.452, 16.178, 1.628, 0.003, -1.0],
  [0.702, -11.322, 14.418, 16.178, 1.628, 0.003, -1.0],
  [-2.202, -11.196, 14.514, 16.178, 1.628, 0.003, -1.0],
  [-4.944, -11.298, 14.437, 16.178, 1.628, 0.003, -1.0],
  [-7.697, -11.369, 14.384, 16.178, 1.628, 0.003, -1.0],
  [9.061, -1.878, 14.416, 16.178, 1.628, -0.003, 1.0],
  [6.419, -1.8, 14.354, 16.178, 1.628, -0.003, 1.0],
  [3.621, -1.743, 14.309, 16.178, 1.628, -0.003, 1.0],
  [0.568, -1.887, 14.422, 16.178, 1.628, -0.003, 1.0],
  [-2.387, -1.851, 14.394, 16.178, 1.628, -0.003, 1.0],
  [-5.007, -1.837, 14.382, 16.178, 1.628, -0.003, 1.0],
  [-7.761, -1.908, 14.438, 16.178, 1.628, -0.003, 1.0],
  [30.14, -11.31, 11.125, 12.927, 1.57, 0.003, -1.0],
  [32.345, -11.299, 11.136, 12.927, 1.57, 0.003, -1.0],
  [27.946, -11.355, 11.088, 12.927, 1.57, 0.003, -1.0],
  [25.706, -11.271, 11.16, 12.927, 1.57, 0.003, -1.0],
  [23.55, -11.152, 11.262, 12.927, 1.57, 0.003, -1.0],
  [18.864, -11.137, 11.276, 12.927, 1.57, 0.003, -1.0],
  [16.73, -11.123, 11.288, 12.927, 1.57, 0.003, -1.0],
  [-12.833, -11.18, 11.689, 12.927, 1.57, 0.003, -1.0],
  [-15.011, -11.146, 11.715, 12.927, 1.57, 0.003, -1.0],
  [-17.181, -11.036, 11.799, 12.927, 1.57, 0.003, -1.0],
  [-21.933, -11.275, 11.617, 12.927, 1.57, 0.003, -1.0],
  [-24.214, -11.315, 11.586, 12.927, 1.57, 0.003, -1.0],
  [-26.317, -11.397, 11.523, 12.927, 1.57, 0.003, -1.0],
  [-28.465, -11.352, 11.558, 12.927, 1.57, 0.003, -1.0],
  [-30.624, -11.275, 11.618, 12.927, 1.57, 0.003, -1.0],
  [-33.127, 4.18, 11.62, 13.252, 0.998, -0.996, 0.091],
  [-33.026, 5.391, 11.61, 13.252, 1.433, -0.996, 0.091],
  [-32.896, 7.787, 11.548, 13.252, 1.433, -0.996, 0.092],
  [-32.487, 11.243, 11.652, 13.252, 0.973, -0.996, 0.091],
  [-32.338, 12.436, 11.652, 13.252, 1.433, -0.996, 0.092],
  [-23.585, -0.316, 11.612, 13.252, 1.499, 0.996, -0.091],
  [-23.455, 2.081, 11.672, 13.252, 1.499, 0.996, -0.091],
  [-23.313, 4.445, 11.722, 13.252, 1.499, 0.996, -0.091],
  [-23.076, 6.772, 11.702, 13.252, 1.499, 0.996, -0.091],
  [-22.861, 9.163, 11.701, 13.252, 1.499, 0.996, -0.091],
  [-22.635, 11.522, 11.69, 13.252, 1.499, 0.996, -0.091],
  [-28.56, 15.624, 11.627, 13.171, 1.515, 0.029, 1.0],
  [-25.834, 15.574, 11.602, 13.171, 1.515, 0.029, 1.0],
  [-22.514, -1.949, 11.705, 13.13, 1.5, -0.003, 1.0],
  [-17.245, -1.943, 11.7, 13.13, 1.5, -0.003, 1.0],
  [-15.02, -1.81, 11.6, 13.13, 1.5, -0.003, 1.0],
  [35.153, -0.295, 11.287, 13.212, 1.498, 1.0, -0.0],
  [35.136, 0.909, 11.309, 13.212, 0.911, 1.0, -0.0],
  [35.12, 2.113, 11.309, 13.212, 1.498, 1.0, -0.0],
  [35.087, 4.522, 11.33, 13.212, 1.498, 1.0, -0.0],
  [35.137, 6.925, 11.284, 13.212, 1.498, 1.0, -0.0],
  [34.996, 10.449, 11.433, 13.212, 0.923, 1.0, -0.0],
  [35.055, 9.242, 11.345, 13.212, 1.498, 1.0, -0.0],
  [31.436, 15.659, 11.219, 13.13, 1.443, -0.011, 1.0],
  [30.034, 15.688, 11.219, 13.13, 1.364, -0.011, 1.0],
  [28.631, 15.717, 11.152, 13.13, 1.443, -0.011, 1.0],
  [25.385, 6.747, 11.133, 13.293, 1.375, -1.0, 0.0],
  [25.255, 10.24, 11.046, 13.293, 1.092, -1.0, 0.0],
  [25.269, 11.473, 11.046, 13.293, 1.375, -1.0, 0.0],
  [25.251, 4.35, 11.015, 13.293, 1.375, -1.0, 0.0],
  [25.441, 1.963, 11.169, 13.293, 1.375, -1.0, 0.0],
  [25.422, 0.746, 11.169, 13.293, 1.06, -1.0, 0.0],
  [25.402, -0.472, 11.131, 13.293, 1.375, -1.0, 0.0],
  [23.752, -2.318, 11.827, 13.171, 1.548, -0.003, 1.0],
  [-33.404, 0.701, 11.641, 13.252, 1.433, -0.996, 0.091],
  [19.071, -2.046, 11.612, 13.171, 1.548, -0.003, 1.0],
  [16.847, -2.119, 11.669, 13.171, 1.548, -0.003, 1.0],
  [15.601, -2.166, 11.743, 13.171, 0.948, -0.003, 1.0],
  [14.405, -2.212, 11.743, 13.171, 1.451, -0.003, 1.0]
]
