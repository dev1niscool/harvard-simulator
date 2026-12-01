// Elevation origins are centers of measured vertical faces in Cambridge's 3-D mesh.
// u runs along the face and d runs out towards the viewer, in metres.
import {createElevationBatch, elevationFrame as frame} from './house-upgrades.js';

import {blythCenter,blythNormal} from './blyth-porch.js';
export {isBlythPorchWall,isBlythPorchOpen} from './blyth-porch.js';

const materialRoot = new URL('../assets/house-west-refinements/', import.meta.url);
const masonry = '../houses/eliot-brick', boards = '../textures/kirk-clapboard';
const cream = 0xe2dfcf, limestone = 0xbfb6a3, iron = 0x323634;
const white = 0xffffff, reveal = 0x8b8073;

function photo(B,f,slot,u,y,d,w,h) {
  const uv=(a,b)=>[(slot%4+.007+a*.986)/4,1-(Math.floor(slot/4)+.009+(1-b)*.982)/2];
  const corner=(a,b)=>f.at(u+(a-.5)*w,y+b*h,d);
  for(const tr of [[[0,0],[1,0],[1,1]],[[0,0],[1,1],[0,1]]]){
    B.tri('residential-joinery',white,tr.map(p=>corner(...p)),tr.map(p=>uv(...p)));
  }
}

function skin(B,f,l,b,r,t,d,mat,tint) {
  if(r-l<.004 || t-b<.004)return;
  const p=[[l,b],[r,b],[r,t],[l,t]];
  const repeat=mat===boards?[2.4,1.65]:[1.06,.82];
  for(const tr of [[0,1,2],[0,2,3]]){
    B.tri(mat,tint,tr.map(k=>f.at(...p[k],d)),tr.map(k=>[p[k][0]/repeat[0],p[k][1]/repeat[1]]));
  }
}

function paintedDoor(B,f,u,y,d,w,h) {
  const darkWood=0x384642, raised=0x40504b, height=h*.79;
  B.block(f,u,y,d-.03,w,h,.06,darkWood);
  for(const side of [-1,1]){
    for(const [base,span] of [[.10,.18],[.36,.34]]){
      B.block(f,u+side*w*.215,y+h*base,d+.012,w*.34,h*span,.038,0x28342f);
      B.block(f,u+side*w*.215,y+h*base+.039,d+.035,w*.29,h*span-.08,.041,raised);
    }
  }
  B.panel(f,'solid',u,y+height,d+.012,w-.11,h-height-.06,0x596568);
  for(const side of [-1,0,1])B.block(f,u+side*w*.23,y+height,d+.042,.031,h-height-.04,.047,cream);
  B.block(f,u,y+height-.03,d+.039,w,.069,.077,cream);
  B.block(f,u+w*.39,y+h*.39,d+.071,.05,.14,.062,0xb09a65);
}

function opening(B,f,u,y,d,w,h,slot,inset=.19,trim=cream) {
  const l=u-w/2,r=u+w/2,t=y+h,glass=d-inset;
  if(slot===null)paintedDoor(B,f,u,y,glass,w,h);
  else photo(B,f,slot,u,y,glass,w,h);
  for(const x of [l,r]){
    B.quad('solid',reveal,f.at(x,y,d),f.at(x,y,glass),f.at(x,t,glass),f.at(x,t,d));
    B.block(f,x,y,d+.014,.071,h,.10,trim);
  }
  B.quad('solid',reveal,f.at(l,t,d),f.at(r,t,d),f.at(r,t,glass),f.at(l,t,glass));
  B.block(f,u,t,d+.026,w+.14,.076,.16,trim);
  B.block(f,u,y-.073,d-.015,w+.25,.096,.34,trim);
}

// Set the glass behind brick or clapboards. All three materials end at the
// opening so a sideways view exposes the jamb and the projecting sill.
function row(B,f,{l,r,b,t,d,mat=masonry,tint=white},windows) {
  let x=l;
  for(const win of windows){
    const {u,y,w,h,slot,inset,trim}=win,left=u-w/2,right=u+w/2;
    skin(B,f,x,b,left,t,d,mat,tint);
    skin(B,f,left,b,right,y,d,mat,tint);
    skin(B,f,left,y+h,right,t,d,mat,tint);
    opening(B,f,u,y,d,w,h,slot,inset,trim);
    x=right;
  }
  skin(B,f,x,b,r,t,d,mat,tint);
}

function turned(B,f,u,d,profile,color,n=12) {
  for(let k=1;k<profile.length;k++){
    const [y,r]=profile[k-1],[y2,r2]=profile[k];
    const point=(i,y,r)=>f.at(u+r*Math.cos(i*2*Math.PI/n),y,d+r*Math.sin(i*2*Math.PI/n));
    for(let i=0;i<n;i++)B.quad('solid',color,point(i,y,r),point(i+1,y,r),point(i+1,y2,r2),point(i,y2,r2));
  }
}

function courtyardCornice(B,f,w,y,d) {
  B.block(f,0,y,d-.08,w+.12,.115,.42,limestone);
  B.block(f,0,y+.13,d+.045,w+.27,.14,.54,cream);
  const n=Math.round(w/.40);
  for(let i=0;i<n;i++)B.block(f,w*((i+.5)/n-.5),y-.13,d+.09,.118,.14,.21,cream);
}

function eliot(B) {
  const street=frame(-283.081,118.311,.1646,.9864);
  const east=frame(-275.727,111.654,.988,-.1544);
  const garden=frame(-281.621,92.398,.9874,-.1579);
  // The faculty residence turns a three-window face towards the side garden.
  // The longer range steps back 2.65 m from that corner.
  for(const [f,w,bays,isEast] of [[street,16.59,5,false],[east,10.71,3,true],[garden,29.17,8,false]]){
    const us=Array.from({length:bays},(_,i)=>(i-(bays-1)/2)*w/bays);
    const d=.34,tint=0xa88c83;
    for(const [b,t,y,h] of [[.44,3.81,.81,2.36],[3.81,7.45,4.40,2.30],[7.45,10.98,8.04,1.78]]){
      row(B,f,{l:-w/2,r:w/2,b,t,d,tint},us.map((u,i)=>isEast&&b<1&&i===1?
        {u,y:.32,w:1.65,h:2.94,slot:null}:{u,y,w:1.38,h,slot:(i+Math.round(y))%4===0?7:6}));
    }
    B.block(f,0,.035,d-.055,w,.42,.31,0xab9c89);
    for(const y of [3.74,7.39]){
      B.block(f,0,y,d+.015,w,.095,.15,0x864f43);
      B.block(f,0,y+.09,d+.015,w,.052,.183,0x885649);
    }
    courtyardCornice(B,f,w,10.92,d);
  }
  // The four small dormers are individually present in the survey roof.
  for(const [u,face] of [[-3.78,-.40],[-1.11,-.41],[1.51,-.36],[4,-.36]]){
    const d=face+.19;
    B.block(street,u,11.48,d-.32,1.37,1.90,.66,0xd2c9b5);
    photo(B,street,6,u,11.56,d+.014,1.04,1.61);
    for(const side of [-1,1])B.block(street,u+side*.56,11.55,d+.025,.099,1.66,.11,cream);
    // Curved cheeks and hood, with the front lip carried over the sash.
    for(let j=0;j<10;j++){
      const pt=(i,back)=>{const a=Math.PI*i/10;return street.at(u+.77*Math.cos(a),13.16+.40*Math.sin(a),d-back)};
      B.quad('solid',0x696d69,pt(j,-.09),pt(j+1,-.09),pt(j+1,.72),pt(j,.72));
      const v=pt(j,-.095),w=pt(j+1,-.095);
      B.quad('solid',cream,v,w,[w[0],w[1]-.08,w[2]],[v[0],v[1]-.08,v[2]]);
    }
  }
}

function wrapFrame(f,u,d,nu,nd) {
  const p=f.at(u,0,d);
  return frame(p[0],p[2],nu*f.nz+nd*f.nx,-nu*f.nx+nd*f.nz);
}

function blyth(B) {
  const f=frame(...blythCenter,...blythNormal);
  const wood=0xf0f1eb;
  // Fit the clapboards to the two surveyed bows. Continuous local units keep
  // the board courses at the same height across their individual facets.
  for(const center of [-3.42,3.53]){
    const contour=[[-2.36,-.10],[-1.69,.25],[-.96,.68],[-.34,.84],[.36,.84],[1.05,.69],[1.65,.39],[2.00,-.025]];
    for(let j=1;j<contour.length;j++){
      const [x,z]=contour[j-1],[x2,z2]=contour[j];
      const w=Math.hypot(x2-x,z2-z),side=wrapFrame(f,center+(x+x2)/2,(z+z2)/2,-(z2-z)/w,(x2-x)/w);
      skin(B,side,-w/2-.094,.07,w/2+.094,7.27,.19,boards,wood);
      B.block(side,0,7.04,.20,w+.18,.19,.33,cream);
    }
    for(const u of [-.88,.82]){
      const side=wrapFrame(f,center+u,.80,-.30*Math.sign(-u),.954);
      for(const y of [1.15,4.65]){
        B.block(side,0,y-.11,.23,1.22,2.02,.10,cream);
        photo(B,side,0,0,y,.292,1.02,1.78);
        B.block(side,0,y+.84,.31,1.07,.071,.11,0xede9db);
        B.block(side,0,y-.12,.32,1.25,.105,.28,cream);
      }
    }
  }
  for(const [side,w,cols] of [[frame(-98.924,117.224,-.9431,-.3324),10.18,3],[frame(-88.276,123.518,.9431,.3324),5.45,2]]){
    const width=w-.03;
    for(const [b,t,y] of [[.08,4.05,1.10],[4.05,7.23,4.64]]){
      const positions=Array.from({length:cols},(_,i)=>({u:((i+.5)/cols-.5)*width,y,w:.94,h:1.79,slot:0}));
      row(B,side,{l:-width/2,r:width/2,b,t,d:.29,mat:boards,tint:wood},positions);
    }
    courtyardCornice(B,side,w,7.08,.19);
  }
  skin(B,f,-1.58,.04,1.58,7.26,.17,boards,wood);
  paintedDoor(B,f,.04,.49,.23,1.43,2.60);
  for(const u of [-.80,.88])B.block(f,u,.48,.26,.14,2.69,.16,cream);
  for(const u of [-.72,.78])opening(B,f,u,4.58,.26,1.08,1.78,0,.055);
  B.block(f,.07,.025,1.25,3.95,.42,2.53,0xbcbab0);
  for(let i=0;i<3;i++)B.block(f,.07,.011,3.17-i*.27,2.55,(i+1)*.135,.29,limestone);
  for(const u of [-1.72,1.86]){
    const d=2.23;
    B.block(f,u,.43,d,.42,.17,.42,cream);
    turned(B,f,u,d,[[.58,.21],[.67,.22],[.75,.16],[3.52,.135],[3.60,.21],[3.70,.22]],cream);
    B.block(f,u,3.66,d,.46,.15,.46,cream);
  }
  B.block(f,.07,3.75,1.25,4.13,.26,2.70,cream);
  B.block(f,.07,4.02,1.27,4.24,.17,2.75,0xaaa99d);
  for(const side of [-1,1]){
    const rail=wrapFrame(f,.07+side*2.01,1.38,side,0);
    B.block(rail,0,4.87,.006,2.13,.11,.16,cream);
    for(let i=0;i<11;i++)B.block(rail,(i-5)*.195,4.19,0,.045,.70,.065,cream);
  }
  B.block(f,.07,4.86,2.54,4.11,.11,.19,cream);
  B.block(f,.07,4.20,2.54,4.11,.10,.15,cream);
  for(let i=0;i<24;i++)B.block(f,-1.89+i*.17,4.25,2.54,.048,.65,.067,cream);
  for(const u of [-1.96,.07,2.10])B.block(f,u,4.17,2.53,.13,.84,.15,cream);
  for(const u of [-1.15,1.25]){
    const d=-.85;
    B.block(f,u,8.19,d-.20,1.58,2.43,.45,0xd2d2c8);
    photo(B,f,0,u,8.39,d+.032,1.21,1.85);
    for(const sign of [-1,1]){
      B.quad('solid',0x87877f,f.at(u+sign*.93,10.44,d+.17),f.at(u,11.03,d+.17),f.at(u,11.03,d-1.23),f.at(u+sign*.93,10.44,d-1.23));
    }
    B.tri('solid',cream,[f.at(u-.93,10.44,d+.17),f.at(u+.93,10.44,d+.17),f.at(u,11.03,d+.17)]);
  }
}

function archRing(B,f,u,spring,d,rx,ry,thick,color,start=0,end=Math.PI){
  const segments=Math.ceil((end-start)*8);
  for(let i=0;i<segments;i++){
    const a=start+(end-start)*i/segments,b=start+(end-start)*(i+1)/segments;
    const point=(angle,rise,depth)=>f.at(u+(rx+rise)*Math.cos(angle),spring+(ry+rise)*Math.sin(angle),depth);
    B.quad('solid',color,point(a,0,d),point(b,0,d),point(b,thick,d),point(a,thick,d));
    B.quad('solid',0x94877a,point(a,0,d),point(a,0,d-.13),point(b,0,d-.13),point(b,0,d));
  }
}

function whitman(B) {
  // Three returns along the Quad lawn are displaced relative to one another.
  // The southern end elevation continues the same arch and basement profile.
  const faces=[
    [-539.304,-1149.983,-.8534,.5212,12.95,false],
    [-546.65,-1159.793,-.8535,.5212,11.46,true],
    [-552.228,-1170.636,-.8534,.5212,12.86,false],
    [-530.637,-1147.709,.5239,.8518,12.42,false],
    [-528.722,-1156.491,.8535,-.5212,12.95,false]
  ];
  for(const [x,z,nx,nz,w,entrance] of faces){
    const f=frame(x,z,nx,nz),us=[-w/3,0,w/3],d=.34,tint=0xc1a897;
    B.block(f,0,.025,.105,w+.65,1.45,.45,0xb8b1a1);
    for(const u of us){
      if(entrance&&u===0)continue;
      B.panel(f,'solid',u,.31,.345,.89,.79,0x525953);
      for(const offset of [-.26,-.09,.09,.26])B.block(f,u+offset,.32,.37,.025,.76,.045,0x969b91);
      B.block(f,u,1.09,.36,1.03,.08,.18,limestone);
    }
    B.block(f,0,1.46,.22,w+.73,.15,.43,limestone);
    // Offset jambs meet at the mitred brick corner rather than exposing a strip
    // of the original survey's flat sash texture between two perpendicular faces.
    for(const sign of [-1,1])skin(B,f,sign*w/2+(sign<0?-.35:0),1.61,sign*w/2+(sign>0?.35:0),14.31,d,masonry,tint);
    for(const [b,t,y,h] of [[1.61,5.46,1.98,2.37],[5.46,8.74,6.07,1.78],[8.74,11.85,9.22,1.77],[11.85,14.30,12.34,1.47]]){
      row(B,f,{l:-w/2,r:w/2,b,t,d,tint},us.map(u=>entrance&&b<2&&u===0?
        {u,y:1.64,w:1.44,h:2.80,slot:null}:{u,y,w:b<2?1.42:1.24,h,slot:b<2?1:0}));
      for(const u of us){
        if(b<2){
          if(entrance&&u===0){
            B.block(f,0,4.42,.40,1.97,.19,.43,limestone);
            B.block(f,0,4.60,.41,2.12,.16,.52,cream);
            continue;
          }
          archRing(B,f,u,4.45,d+.066,.93,.62,.105,0x925f50);
          B.block(f,u,4.39,d+.065,1.58,.14,.26,cream);
          B.block(f,u,4.44,d+.125,.23,.20,.18,limestone);
          for(const s of [-1,1])B.block(f,u+s*.96,4.38,d+.066,.20,.12,.15,limestone);
        }else if(b<11){
          // Flared limestone lintels above the two middle tiers.
          B.quad('solid',cream,f.at(u-.69,y+h+.035,.407),f.at(u+.69,y+h+.035,.407),f.at(u+.83,y+h+.24,.407),f.at(u-.83,y+h+.24,.407));
        }
      }
    }
    B.block(f,0,11.79,.345,w+.74,.091,.13,cream);
    courtyardCornice(B,f,w+.59,14.29,d);
    B.block(f,0,14.56,d-.10,w+.19,.21,.68,0xc4bbab);
  }
}

function daniels(B){
  // Floor heights include the change in level at the service drive. The
  // brick infill stands ahead of narrow vertical lights and clerestory strips.
  const elevations=[
    [-681.339,-1140.485,.5288,.8487,12.67,0,2],
    [-674.537,-1152.696,.5268,.8500,12.38,2.83,2],
    [-684.697,-1168.960,-.5288,-.8487,12.64,0,2],
    [-691.553,-1156.695,-.5300,-.8480,12.36,0,2],
    [-694.659,-1143.417,-.8504,.5261,6.35,0,1],
    [-671.284,-1165.967,.8504,-.5261,6.27,2.83,1],
    [-695.779,-1150.133,-.8504,.5261,4.33,0,1],
    [-677.010,-1147.116,.8504,-.5261,4.27,2.83,1],
    [-689.032,-1162.284,-.8504,.5261,4.27,0,1],
    [-676.795,-1169.908,.8504,-.5261,4.27,2.83,1],
    [-689.207,-1139.509,-.8504,.5261,4.26,0,1],
    [-670.230,-1159.295,.8504,-.5261,4.26,2.83,1],
    [-669.825,-1164.904,.8451,-.5345,20.13,0,4,2.83],
    [-669.212,-1148.096,.5338,.8456,15.96,0,3,2.83],
    [-661.906,-1154.435,.8479,-.5302,6.03,0,1,2.83]
  ];
  // The narrow faces between broad room bays turn through several right
  // angles in plan. Each gets its own corner light or uninterrupted brick pier.
  const returns=[
    [-670.222,-1162.94,0.529,0.849,1.383,2.833],
    [-673.48,-1168.27,-0.556,-0.831,1.318,2.833],
    [-679.455,-1148.88,0.85,-0.526,1.304,2.833],
    [-695.189,-1147.95,-0.529,-0.849,1.294,0],
    [-690.88,-1140.98,0.518,0.855,1.293,0],
    [-692.447,-1141.07,0.544,0.839,1.288,0],
    [-695.784,-1146.46,-0.529,-0.849,1.288,0],
    [-686.648,-1160.51,-0.85,0.526,1.269,0],
    [-689.735,-1165.09,-0.85,0.526,1.241,0],
    [-679.005,-1171.78,0.85,-0.526,1.241,0],
    [-675.151,-1168.42,-0.529,-0.849,1.231,2.833],
    [-670.827,-1161.43,0.529,0.849,1.231,2.833],
    [-687.033,-1137.65,-0.85,0.526,1.204,0],
    [-676.274,-1144.35,0.854,-0.52,1.204,2.833],
    [-669.583,-1156.45,0.85,-0.526,1.169,2.833],
    [-696.47,-1152.94,-0.832,0.555,1.162,0],
    [-678.623,-1148.63,-0.527,-0.85,1.15,2.833],
    [-687.446,-1160.76,0.529,0.849,1.094,0],
    [-674.328,-1168.32,0.815,-0.579,1.037,2.833],
    [-670.557,-1162.16,0.85,-0.526,0.958,2.833],
    [-695.488,-1147.2,-0.85,0.526,0.95,0],
    [-669.5,-1157.22,0.565,0.825,0.947,2.833],
    [-696.533,-1152.21,-0.529,-0.849,0.907,0],
    [-691.67,-1141.03,-0.85,0.526,0.901,0],
    [-678.298,-1171.48,-0.529,-0.849,0.897,0],
    [-689.781,-1164.33,-0.529,-0.849,0.878,0],
    [-687.718,-1137.93,0.529,0.849,0.868,0],
    [-676.237,-1145.08,0.529,0.849,0.825,2.833]
  ];
  for(const [x,z,nx,nz,w,b] of returns){
    const f=frame(x,z,nx,nz);
    skin(B,f,-w/2-.11,b+.01,w/2+.11,14.03,.21,masonry,0xb48d80);
    if(w<1.09)for(const y of [.12,3.51,7.01,10.51]){
      if(y<b-.05)continue;
      B.block(f,0,y,.24,w+.04,3.40,.14,0xa9aba5);
      photo(B,f,5,0,y+.36,.317,w-.17,2.54);
      B.block(f,0,y+3.12,.30,w+.10,.29,.22,0x827e76);
    }
  }
  const metal=0xafb1ab,band=0x89867f;
  function materialFace(f,u,y,d,w,h,isBand) {
    const bottom=isBand?.014:.265, top=isBand?.236:.986;
    const l=u-w/2,r=u+w/2;
    B.tri('daniels-spandrels',white,[f.at(l,y,d),f.at(r,y,d),f.at(r,y+h,d)],[[.012,bottom],[.988,bottom],[.988,top]]);
    B.tri('daniels-spandrels',white,[f.at(l,y,d),f.at(r,y+h,d),f.at(l,y+h,d)],[[.012,bottom],[.988,top],[.012,top]]);
  }
  for(const [x,z,nx,nz,w,base,bays,roof=14] of elevations){
    const f=frame(x,z,nx,nz),bay=w/bays;
    const levels=roof===14?[[.07,3.50],[3.50,7.00],[7,10.50],[10.50,14.00]]:[[.07,roof]];
    for(const [lo,hi] of levels){
      if(hi<=base+.80)continue;
      const b=Math.max(lo,base);
      B.block(f,0,b,.23,w,hi-b,.10,metal);
      for(let j=0;j<bays;j++){
        const u=(j+.5-bays/2)*bay,span=bay-.35,side=.16*span,brickW=span-2*side;
        const glassTop=hi-.38,glassBase=b+.30;
        for(const sign of [-1,1]){
          const col=u+sign*(brickW+side)/2;
          photo(B,f,5,col,glassBase+.19,.293,side-.13,glassTop-glassBase-.19);
          B.block(f,col,glassBase,.305,side-.13,.22,.06,metal);
        }
        const head=glassTop-.35;
        photo(B,f,5,u,head,.293,brickW+.01,.34);
        for(const sign of [-1,1])B.block(f,u+sign*brickW*.24,head,.314,.047,.35,.05,metal);
        B.block(f,u,b+.06,.357,brickW+.08,head-b-.07,.24,0x945e50);
        materialFace(f,u,b+.065,.487,brickW,head-b-.088,false);
        B.block(f,u,head-.055,.481,brickW+.10,.046,.12,0x9e9890);
      }
      B.block(f,0,hi-.35,.30,w,.35,.31,band);
      materialFace(f,0,hi-.34,.46,w,.33,true);
    }
    B.block(f,0,roof-.03,.26,w+.055,.115,.40,0x726f69);
  }
}

function holmes(B){
  const f=frame(-695.437,-1239.034,-.8468,.5319),d=.49,brickTint=0xb99b8d;
  // The blue door, the carved stone name band, and the two oculi face west.
  // Keep a continuous masonry course behind the independent stonework.
  row(B,f,{l:-5.48,r:5.48,b:.06,t:4.88,d,tint:brickTint},[{u:0,y:1.04,w:1.67,h:2.93,slot:2,inset:.24,trim:limestone}]);
  const portal=2.46;
  for(const sign of [-1,1]){
    const u=sign*.99;
    B.block(f,u,1.03,.53,.23,3.06,.26,limestone);
    for(const y of [1.17,1.91,2.66,3.42])B.block(f,sign*1.09,y,.60,.46,.24,.33,cream);
    B.block(f,sign*1.06,3.96,.60,.53,.20,.35,cream);
    const cx=sign*3.55,cy=3.12;
    // Both oculi have four projecting compass blocks. Crop round glass from
    // the photograph and keep the egg-shaped moulding independent of it.
    const at=(a,rx,ry,depth)=>f.at(cx+rx*Math.cos(a),cy+ry*Math.sin(a),depth);
    const uv=a=>[(3+.50+.335*Math.cos(a))/4,1-(.50-.335*Math.sin(a))/2];
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
      B.tri('residential-joinery',white,[f.at(cx,cy,d+.018),at(a,.40,.47,d+.018),at(b,.40,.47,d+.018)],[[.875,.75],uv(a),uv(b)]);
    }
    archRing(B,f,cx,cy,d+.21,.40,.47,.105,cream,0,Math.PI*2);
    archRing(B,f,cx,cy,d+.12,.51,.58,.08,limestone,0,Math.PI*2);
    for(const s of [-1,1]){
      B.block(f,cx+s*.578,cy-.087,d+.175,.22,.174,.28,cream);
      B.block(f,cx-.005,cy+s*.64-.102,d+.171,.16,.205,.28,cream);
    }
  }
  B.block(f,0,4.04,.53,portal,.18,.36,cream);
  for(const u of [-.77,0,.77]){
    B.quad('solid',cream,f.at(u-.12,4.08,.742),f.at(u+.12,4.08,.742),f.at(u+.20,4.57,.742),f.at(u-.20,4.57,.742));
  }
  photo(B,f,4,0,4.68,.57,10.90,.35);
  B.block(f,0,4.63,.50,10.99,.067,.28,limestone);
  // Seven granite treads flare toward the brick walk, with curved iron returns.
  B.block(f,0,.014,.97,3.81,1.024,1.01,limestone);
  for(let i=0;i<7;i++){
    const depth=1.55+i*.30,h=1.03-i*.145,w=3.82+i*i*.027;
    B.block(f,0,.013,depth,w,h,.32,0xb3b1a6);
    B.block(f,0,h-.023,depth+.024,w+.04,.047,.333,0xd3cec0);
  }
  for(const sign of [-1,1]){
    let previous;
    for(let i=0;i<=16;i++){
      const t=i/16,u=sign*(1.93+.59*t*t),z=1.17+2.42*t,y=2.04-1.16*t;
      B.block(f,u,y-.85,z,.035,.85,.045,iron);
      if(previous){
        const [a,b,c]=previous;
        for(const dy of [0,-.69])B.quad('solid',iron,f.at(a,b+dy,c),f.at(u,y+dy,z),f.at(u,y+dy+.060,z),f.at(a,b+dy+.060,c));
      }
      previous=[u,y,z];
    }
    const x=sign*1.57;
    turned(B,f,x,1.22,[[1.04,.19],[1.11,.31],[1.38,.43],[1.48,.41]],0x8d9281);
    turned(B,f,x,1.22,[[1.46,.35],[1.62,.30],[1.70,.12]],0x55643b);
  }
  for(const [b,t,y,h] of [[5.02,9.31,5.58,2.17],[9.31,13.52,9.92,1.96]]){
    row(B,f,{l:-5.47,r:5.47,b,t,d,tint:brickTint},[-3.55,0,3.55].map(u=>({u,y,w:1.46,h,slot:6})));
  }
  for(const u of [-5.14,-1.71,1.71,5.14]){
    B.block(f,u,5.07,.50,.38,8.31,.27,cream);
    B.block(f,u,5.03,.56,.55,.17,.36,limestone);
    B.block(f,u,13.23,.56,.54,.20,.36,cream);
  }
  courtyardCornice(B,f,10.99,13.45,.50);
}

export function addHouseWestRefinements(T,scene) {
  const B=createElevationBatch(T,scene,materialRoot,'Residential exteriors at the river and Quad',[masonry,boards]);
  for(const [id,model] of [['eliot',eliot],['winthrop',blyth],['cabot',whitman],['currier',daniels],['pforzheimer',holmes]]){
    B.setHouse(id);
    model(B);
  }
  B.finish();
  scene.getObjectByName('Residential exteriors at the river and Quad').userData.webAnchor=true;
}
