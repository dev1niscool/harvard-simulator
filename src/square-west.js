import {configureGlazing} from './window-glazing.js'

// Wall runs from the city's triangulated models 1347, 375 and 454.
// x1,z1,x2,z2,base,head in simulator metres. Only one run is retained
// for each coplanar set of faces. The original shells supply the brick,
// angled setback returns, roofs, parapets, bridges and all collisions.
const elevations={
  '398-2':{
    0:[-561.48,-136.898,-551.652,-152.241,0.0,30.92],
    1:[-539.075,-123.421,-561.48,-136.898,24.75,30.92],
    2:[-529.561,-138.446,-539.075,-123.421,24.75,30.92],
    3:[-537.245,-143.317,-529.561,-138.446,24.75,30.92],
    4:[-551.652,-152.241,-543.803,-147.419,24.75,30.92],
    20:[-538.319,-123.752,-531.256,-119.38,0.0,9.12],
    21:[-531.256,-119.38,-535.775,-111.942,0.0,9.12],
    22:[-535.775,-111.942,-528.303,-107.452,0.0,9.12],
    24:[-529.773,-105.031,-524.626,-101.938,0.0,7.37],
    27:[-524.508,-97.818,-520.371,-104.627,0.0,9.12],
    30:[-517.893,-191.138,-502.578,-181.797,0.0,24.75],
    31:[-526.767,-176.619,-517.893,-191.138,0.0,24.75],
    33:[-538.015,-163.537,-529.148,-178.169,0.0,24.75],
    35:[-549.176,-150.72,-540.511,-165.092,0.0,24.75],
    37:[-553.986,-132.391,-561.48,-136.898,0.0,24.75],
    38:[-562.679,-117.87,-553.986,-132.391,0.0,24.75],
    39:[-547.656,-108.589,-562.679,-117.87,0.0,24.75],
    40:[-502.578,-181.797,-547.656,-108.589,9.12,24.75],
    48:[-502.578,-181.797,-474.171,-164.128,0.0,14.21],
    49:[-533.082,-99.585,-547.656,-108.589,0.0,9.12],
    50:[-528.303,-107.452,-533.082,-99.585,0.0,9.12],
    52:[-503.002,-150.228,-510.324,-154.855,26.45,32.05],
    55:[-478.173,-125.564,-504.905,-142.386,0.0,32.05],
    58:[-482.24,-118.894,-478.173,-125.564,0.0,32.05],
    60:[-495.931,-96.44,-478.173,-125.564,9.12,32.05],
    68:[-462.69,-116.825,-485.42,-80.109,14.98,32.05],
    73:[-469.734,-121.496,-462.69,-116.825,26.45,32.05],
    74:[-465.338,-128.877,-469.734,-121.496,26.45,32.05],
    75:[-472.643,-133.28,-465.338,-128.877,26.45,32.05],
    76:[-468.284,-140.384,-472.643,-133.28,26.45,32.05],
    78:[-505.042,-163.141,-483.236,-149.641,14.21,20.64],
    79:[-505.042,-163.141,-468.284,-140.384,20.64,32.05],
    90:[-479.855,-137.662,-472.511,-133.2,32.05,37.71],
    92:[-483.236,-149.641,-475.396,-144.787,32.05,37.71],
    93:[-514.446,-148.39,-510.324,-154.855,14.21,26.45],
    94:[-506.961,-143.68,-514.446,-148.39,9.12,26.45],
    96:[-483.236,-149.641,-474.074,-164.283,14.21,20.64],
    97:[-459.291,-155.036,-468.224,-140.48,0.0,20.64],
    98:[-474.074,-164.283,-459.291,-155.036,0.0,20.64],
    103:[-458.26,-123.994,-462.69,-116.825,0.0,26.45],
    104:[-465.419,-128.741,-458.26,-123.994,20.48,26.45],
    105:[-461.121,-135.958,-465.338,-128.877,20.48,26.45],
    106:[-468.224,-140.48,-461.121,-135.958,0.0,26.45],
    107:[-462.69,-116.825,-448.186,-107.935,0.0,14.98],
    109:[-448.186,-107.935,-457.598,-92.731,0.0,14.98],
    110:[-457.598,-92.731,-466.105,-78.99,0.0,9.33],
    113:[-500.431,-89.057,-495.931,-96.44,9.12,26.3],
    114:[-494.016,-85.233,-500.431,-89.057,20.64,26.3],
    115:[-498.368,-78.091,-494.016,-85.233,20.64,26.3],
    116:[-489.969,-72.763,-498.368,-78.091,0.0,26.3],
    118:[-485.42,-80.109,-489.944,-72.803,14.98,26.3],
    119:[-504.669,-82.099,-500.431,-89.057,9.12,20.64],
    120:[-498.363,-78.099,-504.669,-82.099,0.0,20.64],
    123:[-517.415,-137.985,-522.133,-130.578,0.0,7.53],
    124:[-510.273,-133.549,-517.415,-137.985,0.0,7.53],
    125:[-504.907,-142.382,-510.273,-133.549,0.0,7.53],
    126:[-461.121,-135.958,-453.763,-131.272,0.0,20.48],
    127:[-453.763,-131.272,-458.26,-123.994,0.0,20.48],
    129:[-475.415,-63.587,-489.944,-72.803,0.0,14.98],
    130:[-466.005,-78.927,-475.415,-63.587,0.0,14.98],
    132:[-504.669,-82.099,-519.192,-91.312,0.0,9.12],
    133:[-495.691,-100.211,-491.206,-107.565,0.0,7.53],
    134:[-503.098,-104.527,-495.691,-100.211,0.0,7.53],
    135:[-507.872,-97.118,-503.098,-104.527,0.0,7.53],
    136:[-520.371,-104.627,-507.872,-97.118,0.0,7.53],
  },
  '356-26':{
    12:[-563.419,-224.937,-541.102,-269.976,0.0,23.01],
    16:[-538.465,-211.429,-542.295,-213.336,0.0,23.01],
    18:[-538.465,-211.43,-563.85,-224.066,20.49,23.01],
    19:[-534.279,-219.644,-538.465,-211.429,0.0,23.01],
    20:[-526.007,-215.307,-534.279,-219.644,0.0,23.01],
    21:[-503.265,-251.205,-520.123,-217.291,0.0,23.01],
    22:[-513.558,-261.481,-505.163,-257.188,0.0,23.01],
    24:[-525.735,-270.16,-512.584,-263.504,0.0,27.26],
    26:[-535.008,-272.173,-526.817,-267.964,0.0,23.01],
    27:[-538.996,-274.222,-535.008,-272.173,0.0,23.01],
    28:[-541.102,-269.976,-538.996,-274.222,0.0,23.01],
    29:[-501.279,-255.201,-503.265,-251.205,0.0,23.01],
    30:[-505.163,-257.188,-501.279,-255.201,0.0,23.01],
    31:[-522.122,-213.27,-526.007,-215.307,0.0,23.01],
    32:[-520.123,-217.291,-522.122,-213.27,0.0,23.01],
    33:[-533.869,-253.652,-525.735,-270.16,23.01,27.26],
    40:[-538.465,-211.429,-551.592,-217.964,23.01,27.26],
    45:[-512.584,-263.504,-520.522,-247.014,23.01,27.26],
    47:[-583.744,-194.279,-569.486,-222.952,0.0,19.39],
    48:[-598.596,-174.513,-589.753,-192.22,0.0,19.39],
    49:[-578.852,-159.901,-596.513,-168.54,0.0,19.39],
    50:[-562.74,-182.465,-572.966,-161.91,0.0,19.39],
    51:[-552.072,-193.733,-556.748,-184.6,0.0,19.39],
    53:[-542.295,-213.336,-550.535,-196.867,0.0,19.39],
    54:[-567.521,-226.9,-563.419,-224.937,0.0,19.39],
    55:[-569.486,-222.952,-567.521,-226.9,0.0,19.39],
    58:[-587.691,-196.212,-583.744,-194.279,0.0,19.39],
    59:[-589.753,-192.22,-587.691,-196.212,0.0,19.39],
    60:[-558.635,-180.439,-562.74,-182.465,0.0,19.39],
    61:[-556.748,-184.6,-558.635,-180.439,0.0,19.39],
    62:[-574.922,-157.979,-578.852,-159.901,0.0,19.39],
    63:[-572.966,-161.91,-574.922,-157.979,0.0,19.39],
    64:[-600.583,-170.53,-598.596,-174.513,0.0,15.39],
    65:[-596.513,-168.539,-600.583,-170.53,0.0,15.39],
  },
  '380-6':{
    0:[-420.766,-163.33,-432.923,-169.394,0.0,15.46],
    1:[-399.362,-207.064,-420.766,-163.33,0.0,6.5],
    2:[-402.384,-176.642,-414.351,-160.283,0.0,3.02],
    3:[-414.351,-160.283,-420.766,-163.33,0.0,3.02],
    5:[-395.386,-202.257,-401.033,-190.837,0.0,3.02],
    6:[-396.526,-188.523,-402.384,-176.642,0.0,3.02],
    7:[-441.442,-173.783,-422.05,-213.22,0.0,3.16],
    8:[-432.923,-169.394,-441.442,-173.783,0.0,3.16],
    10:[-420.217,-217.793,-411.283,-213.258,0.0,3.16],
    11:[-411.458,-209.866,-410.077,-212.49,3.16,20.53],
    12:[-432.923,-169.394,-412.642,-210.504,0.1,15.46],
    13:[-410.077,-212.49,-399.362,-207.064,0.1,6.5],
    15:[-410.078,-212.49,-404.187,-209.505,6.5,20.53],
    16:[-423.956,-185.765,-411.805,-210.05,15.46,18.11],
    17:[-432.071,-169.155,-428.049,-177.167,15.46,18.11],
    18:[-421.48,-163.869,-432.071,-169.155,15.46,18.11],
    19:[-401.359,-204.606,-421.48,-163.869,15.46,18.11],
    20:[-400.594,-204.546,-420.766,-163.33,6.5,15.46],
    21:[-405.441,-207.125,-400.594,-204.546,6.5,15.46],
  },
}
export const squareWestIds=new Set(Object.keys(elevations))
const dark=0x332f2e,silver=0xd2d3cc,buff=0xdac4a8,brick=0x8c5142,cream=0xf3eadd,navy=0x172641

// A single collection of instanced profiles for each address. Beyond
// street scale keep the casings and glazing but drop the smaller fittings.
function workshop(T,scene,id,parent){
  const group=new T.Group(),part=new T.Object3D()
  group.name={'398-2':'The Charles Hotel','380-6':'Harvard Square Hotel','356-26':'University Place'}[id]
  parent.add(group)
  const batches=[[],[],[],[]],color=new T.Color()
  function wall(index){
    const [x,z,X,Z,base,head]=elevations[id][index]
    const w=Math.hypot(x-X,z-Z),tx=(x-X)/w,tz=(z-Z)/w,a=Math.atan2(-tz,tx)
    const at=(u,y,d)=>[X+u*tx-d*tz,y,Z+u*tz+d*tx]
    function item(layer,u,y,v,l,h,d,c,r=0){
      part.position.set(...at(u,y,v))
      part.rotation.set(0,a,r,'YXZ');part.scale.set(l,h,d);part.updateMatrix()
      batches[layer].push([part.matrix.clone(),c])
    }
    const box=(...args)=>item(0,...args),trim=(...args)=>item(1,...args)
    const glass=(u,y,v,l,h,c=0x57707c)=>item(h>2.92?3:2,u,y,v,l,h,1,c)
    function sign(u,y,v,l,h,lines,fg=cream,bg=navy){
      if(!globalThis.document?.createElement)return
      const can=document.createElement('canvas')
      can.width=1024;can.height=Math.max(96,Math.round(can.width*h/l))
      const ctx=can.getContext('2d')
      if(bg){ctx.fillStyle=color.setHex(bg).getStyle();ctx.fillRect(0,0,can.width,can.height)}
      ctx.fillStyle=color.setHex(fg).getStyle();ctx.textAlign='center';ctx.textBaseline='middle'
      const pitch=can.height/lines.length
      lines.forEach((line,j)=>{
        ctx.font='bold '+Math.round(pitch*.91)+'px Georgia, serif'
        ctx.fillText(line,512,pitch*(j+.515),965)
      })
      const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      const label=new T.Mesh(new T.PlaneGeometry(l,h),new T.MeshBasicMaterial({map,alphaTest:.38}))
      label.position.set(...at(u,y,v));label.rotation.y=a;group.add(label)
    }
    return {w,base,head,box,trim,glass,sign}
  }
  function finish(){
    const solid=new T.MeshLambertMaterial()
    let detail
    for(const [i,items] of batches.entries()){
      const mesh=new T.InstancedMesh(i>=2?new T.PlaneGeometry():new T.BoxGeometry(),
        i>=2?configureGlazing(T,scene,i===3?'solid-glass':'solid-beren-room',new T.MeshLambertMaterial()):solid,items.length)
      for(const [k,[matrix,col]] of items.entries()){
        mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,color.setHex(col))
      }
      group.add(mesh)
      if(i===1)detail=mesh
    }
    return {group,detail,bounds:new T.Box3().setFromObject(group)}
  }
  return {wall,finish}
}

// Bronze or painted aluminium frames. Bars sit proud of the recessed
// reflective pane. The hotel sashes have an off-centre operable panel.
function light(f,u,y,w,h,col,style=0){
  const {box,glass,trim}=f
  box(u,y,.054,w+.12,h+.12,.102,col)
  glass(u,y,.117,w,h,style===2?0x45607c:0x597580)
  trim(u,y-h/2-.043,.123,w+.18,.078,.181,col)
  trim(u+(style===1?w*.203:0),y,.142,.04,h,.046,col)
  if(style===1)trim(u,y-h*.24,.144,w,.041,.047,col)
}

function lobby(f,y,h,count){
  const {box,glass,w,trim}=f,step=w/count
  box(w/2,y,.061,w-.16,h,.11,dark)
  for(let k=0;k<count;k++){
    const u=step*(k+.5)
    glass(u,y,.13,step-.11,h-.16,0x3e5d69)
    trim(u,y+.24*h,.167,step-.076,.06,.096,silver)
    trim(u-step/2+.04,y,.155,.08,h,.119,silver)
  }
  box(w/2,y-h/2+.039,.14,w,.115,.18,silver)
}

function doorway({box,glass,trim},u,frame){
  box(u,1.417,.245,2.542,2.834,.242,frame)
  for(const s of [-1,1]){
    glass(u+s*.591,1.413,.376,1.108,2.448,0x29404e)
    trim(u+s*.146,1.343,.465,.043,.889,.057,0xc9b796)
    for(const y of [.99,1.68])trim(u+s*.146,y,.42,.047,.05,.134,0xd3c29f)
    trim(u+s*.585,.135,.382,1.164,.151,.034,silver)
    trim(u+s*.585,2.401,.392,1.172,.048,.048,frame)
  }
  box(u,2.825,.337,2.687,.119,.144,frame)
}

function planter({trim},u){
  trim(u,.211,.572,2.617,.424,.812,0x585452)
  trim(u,.397,.572,2.719,.087,.915,0x948678)
  for(let j=0;j<10;j++){
    trim(u-1.107+j*.244,.495,.569,.317,.322+.107*Math.cos(j),.54,j%2?0x40592e:0x5a672e,j%2?.15:-.19)
    trim(u-1.107+j*.244,.723+.055*Math.cos(j),.779,.121,.112,.116,j%2?0xe1a52d:0xba384a,j)
  }
}

function charles(wall){
  for(const key of Object.keys(elevations['398-2'])){
    const i=Number(key),f=wall(i),{base,head,w,box,trim,sign}=f
    const office=i<=50
    const n=Math.max(1,Math.round(w/(office?4.26:3.5))),step=w/n
    if(base>31){
      box(w/2,head,.052,w,.145,.193,0x99948c)
      if(i===92)sign(w/2,head-2.75,.165,6.8,4.62,['❖','THE','CHARLES'],cream,null)
      continue
    }
    if(base<1&&head>3){
      lobby(f,2.14,3.71,Math.ceil(w/1.78))
      box(w/2,4.033,.103,w,.46,.232,silver)
      if(head>7.4){
        lobby(f,5.802,3.02,Math.ceil(w/1.74))
        box(w/2,4.49,.13,w,.715,.326,silver)
        for(let k=0;k<=Math.ceil(w/8.8);k++){
          const u=.343+(w-.686)*k/Math.ceil(w/8.8)
          box(u,3.785,.25,.671,7.57,.599,brick)
        }
      }
    }
    if(i===97){
      // Deep canvas canopy, brass lamp brackets, twin entrance pulls.
      const u=w*.36
      doorway(f,u,0xb0a696)
      for(const delta of [-4.539,4.541])planter(f,u+delta)
      box(u,3.15,1.27,7.1,.43,2.55,navy)
      box(u,3.368,.87,7.13,.238,1.76,0x1e3450)
      sign(u,3.15,2.56,6.87,.415,['THE CHARLES HOTEL'])
      for(const s of [-1,1]){
        trim(u+s*3.341,1.47,2.178,.072,2.94,.072,0x93836b)

      }
    }
    if(i===106||i===126){
      planter(f,1.985)
      // Freestanding slatted timber benches on the brick court.
      for(let j=0;j<5;j++){
        trim(w-2.093,.45,.485+j*.093,2.21,.062,.078,0xb39976)
        trim(w-2.093,.59+j*.087,.434,2.21,.066,.059,0xc7b397)
      }
      for(const side of [-1,1]){
        trim(w-2.093+side*.928,.47,.43,.077,.936,.076,0xb89571)
        trim(w-2.093+side*.928,.214,.832,.074,.427,.074,0xb89571)
      }
    }
    if(i===126||i===127){
      // Twin freestanding brick piers at the notch above the arrival court.
      box(w-.533,4.016,.397,1.02,8.03,.977,brick)
      box(w/2,7.03,.292,w,.838,.49,cream)
    }
    if(head>14&&head-base>2.5){
      const lower=Math.max(base,7.5)
      const rows=Math.max(1,Math.round((Math.min(head,32.05)-lower)/3.07))
      const dy=(Math.min(head,32.05)-lower)/rows
      for(let j=0;j<rows;j++)for(let k=0;k<n;k++){
        const u=(k+.5)*step
        // The tall stair block rising above the corner has blind returns.
        if(i===103&&j>=5)continue
        const broad=office||i===105
        light(f,u,lower+(j+.52)*dy,step*(broad?.73:.56),Math.min(1.85,dy*.56),silver,broad?0:1)
      }
    }
    if(head>=14&&i!==78){
      box(w/2,head-.024,.06,w,.113,.169,0xb7b1a6)
      if(head<27&&head>19)for(let k=0;k<=n;k++){
        trim(k*step,head+.27,.035,.044,.58,.046,silver)
        if(k<n)trim((k+.5)*step,head+.532,.035,step,.038,.05,silver)
      }
    }
  }
}

function arch(f,u,bottom,width,height,spring,col){
  const {box,trim}=f
  const half=width*.5,rise=height-spring
  for(let i=0;i<10;i++){
    const pt=j=>[(j/5-1)*half,bottom+spring+rise*(1-(j/5-1)**2)]
    const [a,b]=pt(i),[c,d]=pt(i+1)
    box(u+(a+c)/2,(b+d)/2,.273,Math.hypot(a-c,b-d)+.04,.247,.469,col,Math.atan2(d-b,c-a))
  }
  box(u-half,bottom+.5*spring,.252,.398,spring+.258,.435,col)
  for(let j=1;j<6;j++)trim(u-half,bottom+spring*j/6,.479,.408,.023,.02,0x937b6b)
}

function university(wall){
  for(const key of Object.keys(elevations['356-26'])){
    const i=Number(key),f=wall(i),{base,head,w,box,trim}=f
    const n=Math.max(1,Math.round(w/4.62)),step=w/n
    if(base<1){
      lobby(f,2.172,4.12,n*2)
      for(let k=0;k<n;k++){
        const u=(k+.5)*step
        arch(f,u,.085,step,4.323,3.416,i>=19&&i<=32?buff:brick)
        if(i===24&&k===1){
          doorway(f,u,0x4f4337)
          f.sign(u,3.407,.289,step-.17,.399,['UNIVERSITY PLACE'],cream,0x3f392e)
          for(const s of [-1,1])trim(u+s*.186,1.358,.247,.057,1.188,.134,0xc1af88)
        }else{
          trim(u,.991,.313,step,.068,.076,dark)
          for(let j=1;j<13;j++)trim(u-step/2+step*j/13,.52,.308,.029,.926,.034,0x6c3d33)
        }
      }
      box(w-.124,1.793,.246,.303,3.469,.433,buff)
      box(w/2,4.456,.186,w,.414,.457,buff)
      box(w/2,4.718,.112,w,.132,.318,0x733b2c)
    }
    const low=base||4.756,rows=Math.max(1,Math.round((head-low)/3.72)),dy=(head-low)/rows
    if(head-low>2.1)for(let j=0;j<rows;j++){
      for(let k=0;k<n;k++){
        const u=(k+.5)*step,y=low+(j+.503)*dy
        if(head>26&&j===rows-1){
          light(f,u,y,step*.772,2.36,silver,2)
          arch(f,u,y-1.23,step-.176,2.723,2.031,brick)
          box(u,y+1.607,.139,step,.315,.247,buff)
        }else if(k%3===1||i===24){
          for(const s of [-1,1])light(f,u+step*.21*s,y,step*.327,dy*.59,0x9c9990,2)
        }else light(f,u,y,step*.687,dy*.569,0x989482,2)
      }
      box(w/2,low+j*dy+.135,.046,w,.088,.128,0x713f35)
    }
    box(w/2,head-.107,.058,w,.239,.154,buff)
  }
}

function hotel(wall){
  for(const key of Object.keys(elevations['380-6'])){
    const i=Number(key),f=wall(i),{base,head,w,box,trim,sign}=f
    if(head<3.3){
      const n=Math.round(w/5.31),step=w/n
      box(w/2,1.33,.043,w,2.66,.082,0x262423)
      box(w/2,2.837,.12,w,.417,.31,silver)
      for(let k=0;k<n;k++){
        const u=(k+.5)*step
        box(u,1.33,.181,.352,2.66,.365,0x969180)
        box(u,.584,.20,.384,1.168,.375,0xdba430)
        trim(u,3.51,.092,.061,.926,.061,dark)
      }
      for(let j=0;j<5;j++)trim(w/2,3.143+j*.193,.092,w,.043,.052,dark)
      continue
    }
    if(i===13){
      lobby(f,1.93,3.86,7)
      doorway(f,w/2,0x375550)
      for(const delta of [-4,4])planter(f,w/2+delta)
      box(w/2,3.62,.917,w-.5,.427,1.919,0x33504b)
      sign(w/2,3.63,1.892,w-.953,.419,['H A R V A R D    S Q U A R E    H O T E L'])
    }
    if(i===15){
      sign(w*.5,10.41,.123,4.1,2.13,['HARVARD','SQUARE','H O T E L'],0x223432,0xf0eee5)
      continue
    }
    if(i===11){
      for(let j=0;j<5;j++)light(f,w/2,5.115+j*3.004,w*.649,2.713,silver)
      continue
    }
    if(i===0||i===21)continue
    if(i===12||i===20||i===1){
      const n=Math.round(w/3.55)
      for(let k=0;k<n;k++){
        const u=(k+.5)*w/n,h=i===12?8.45:i===1?4.88:11.01
        for(const off of [-.91,.912]){
          trim(u+off,h,.084,.089,.089,.198,0x453f36)
        }
      }
    }
    const n=Math.round(w/3.54),step=w/n
    for(let h=4.903;h<head-.88;h+=3.012){
      if(h<base+.779)continue
      for(let k=0;k<n;k++)light(f,(k+.5)*step,h,step*.585,1.442,0x596057)
    }
    box(w/2,head-.058,.041,w,.128,.092,silver)
  }
}

export function addSquareWest(T,scene,world){
  const districts=[],eye=new T.Vector3()
  for(const [id,build] of [['398-2',charles],['380-6',hotel],['356-26',university]]){
    if(!world.buildings.some(b=>b.id===id&&b.meshes?.length))continue
    const kit=workshop(T,scene,id,scene)
    build(kit.wall)
    districts.push(kit.finish())
  }
  const previous=scene.userData.updateYardDetail
  scene.userData.updateYardDetail=(camera,height)=>{
    previous?.(camera,height)
    camera.getWorldPosition(eye)
    for(const d of districts){
      const distance=d.bounds.distanceToPoint(eye)
      d.detail.visible=distance<112
      d.group.visible=distance<428
    }
  }
  return districts
}
