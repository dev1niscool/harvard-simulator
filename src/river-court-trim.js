// Local elevation coordinates are in metres. Keep all the close joinery in the
// existing House geometry batches so it can drop out at the normal LOD threshold.
const ivory=0xe8e4d7, cream=0xddd5c2, stone=0xb9ad9a, iron=0x292d2d;

function band(B,f,points,d,w,c){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[a,b]=points[i];
    const t=w/(2*Math.hypot(a-x,b-y)), du=(b-y)*t, dv=(x-a)*t;
    B.quad('solid',c,f.at(x+du,y+dv,d),f.at(a+du,b+dv,d),f.at(a-du,b-dv,d),f.at(x-du,y-dv,d));
  }
}

function arc(B,f,u,y,d,rx,ry,width,c,start=0,end=Math.PI,n=20){
  const point=(i,w)=>{const a=start+(end-start)*i/n;return f.at(u+(rx+w)*Math.cos(a),y+(ry+w)*Math.sin(a),d)};
  for(let i=0;i<n;i++)B.quad('solid',c,point(i,0),point(i,width),point(i+1,width),point(i+1,0));
}

export function courtSash(B,f,u,y,d,w,h,cols,rows,color=ivory){
  B.fine(()=>{
    for(const side of [-1,1])B.block(f,u+side*(w/2-.032),y,d+.045,.064,h,.086,color);
    for(const base of [y,y+h*.5-.035,y+h-.06])B.block(f,u,base,d+.047,w,.067,.085,color);
    for(let i=1;i<cols;i++)B.panel(f,'solid',u+w*(i/cols-.5),y,d+.043,.025,h,color);
    for(let i=1;i<rows;i++)if(i*2!==rows)B.panel(f,'solid',u,y+h*i/rows-.013,d+.046,w,.026,color);
  });
}

// Radial brick courses, recessed concentric fanlights and glazed door leaves,
// from the eight bays in river-west-fronts/eliot-court.webp.
export function eliotBay(B,f,u,door){
  const spring=4.39,glass=7.38;
  B.fine(()=>{
    for(let i=0;i<23;i++){
      const pt=(j,r)=>f.at(u+Math.cos(j*Math.PI/23)*r,spring+Math.sin(j*Math.PI/23)*r,7.607);
      B.quad('solid',[0x995b48,0x9f6351,0x945343][i%3],pt(i,1.195),pt(i,1.45),pt(i+.93,1.45),pt(i+.93,1.195));
    }
    for(const r of [.29,.58,.85,1.066])arc(B,f,u,spring,glass+.058,r,r,.033,ivory);
    for(let j=1;j<8;j++){
      const a=j*Math.PI/8,at=r=>[u+Math.cos(a)*r,spring+Math.sin(a)*r];
      band(B,f,[at(.29),at(1.09)],glass+.061,.03,ivory);
    }
    if(door){
      for(const sign of [-1,1]){
        const x=u+sign*.43;
        for(const dx of [-.40,.40])B.block(f,x+dx,.70,glass+.085,.062,2.06,.121,ivory);
        B.block(f,x,2.68,glass+.085,.83,.085,.12,ivory);
        B.block(f,x,.71,glass+.087,.84,.10,.12,ivory);
        B.block(f,u+sign*.09,1.54,glass+.166,.027,.27,.032,0x9f8145);
      }
    }
  });
  courtSash(B,f,u,.69,glass,2.22,3.70,8,10);
  B.quad('solid',cream,f.at(u-.105,5.57,7.68),f.at(u+.105,5.57,7.68),
    f.at(u+.164,5.97,7.68),f.at(u-.164,5.97,7.68));
}

// White lantern above the four clock faces. The square stage is existing
// geometry. The trim here projects beyond its photographic infill.
export function eliotLantern(B,frame,turned){
  const f=frame(-331.074,70.655,-.850,.527);
  for(let i=0;i<4;i++){
    const a=Math.atan2(f.nz,f.nx)+i*Math.PI/2;
    const face=frame(f.x,f.z,Math.cos(a),Math.sin(a));
    for(const sign of [-1,1]){
      const u=2.76*sign;
      turned(B,face,u,3.67,[[29.71,.32],[30.03,.32],[30.13,.25],[35.03,.20],[35.17,.29],[35.26,.34]],ivory,10);
      B.block(face,u,35.26,3.69,.79,.26,.77,cream);
      B.block(face,sign*1.43,30.99,3.78,.21,2.91,.18,ivory);
      B.block(face,sign*1.43,33.80,3.79,.43,.14,.32,cream);
    }
    B.block(face,0,30.95,3.78,3.54,.15,.34,cream);
    arc(B,face,0,33.84,3.84,1.35,1.29,.18,ivory);
    arc(B,face,0,33.84,3.86,1.57,1.49,.06,cream);
    for(let j=0;j<20;j++){
      const p=(k,d)=>face.at(1.35*Math.cos(k*Math.PI/20),33.84+1.29*Math.sin(k*Math.PI/20),d);
      B.quad('solid',stone,p(j,3.71),p(j+1,3.71),p(j+1,3.84),p(j,3.84));
    }
    B.block(face,0,35.04,3.8,.31,.46,.18,cream);
    B.block(face,0,28.64,5.04,10.10,.19,.44,cream);
    B.fine(()=>{
      for(let j=-9;j<=9;j++)B.block(face,j*.515,28.37,5.06,.23,.27,.22,ivory);
      for(let j=-3;j<=3;j++)B.block(face,j*.34,30.45,3.79,.11,.51,.11,cream);
      for(const sign of [-1,1])for(let j=0;j<9;j++){
        B.block(face,sign*4.5,18.8+j*1.07,4.98,.83,.87,.17,ivory);
      }
    });
  }
  // Gilded ball and the weather vane's open tail.
  const gold=0xd9ac46;
  turned(B,f,0,0,[[39.1,.045],[39.27,.16],[39.53,.086],[39.67,.205],[39.89,.255],[40.08,.155],[40.18,.064]],gold,12);
  B.block(f,0,40.82,0,2.39,.082,.074,gold);
  B.tri('solid',gold,[f.at(-1.43,40.86),f.at(-.89,40.65),f.at(-.89,41.07)]);
  for(let i=0;i<3;i++){
    const x=.46+i*.25;
    band(B,f,[[x+.23,41.06],[x,40.86],[x+.23,40.66]],.03,.06,gold);
  }
}

// Davis Court's center three bays alternate curved and triangular hoods.
// The iron balconettes sit in the space behind the four stone columns.
export function goreBays(B,f){
  const dark=0x253b38;
  for(const u of [-3.11,0,3.11]){
    B.block(f,u,7.22,.675,2.04,.12,.37,cream);
    if(u===0)band(B,f,[[-1.04,7.35],[0,7.72],[1.04,7.35]],.88,.13,ivory);
    else arc(B,f,u,7.33,.86,.995,.37,.103,ivory);
    B.block(f,u,4.38,.74,1.88,.12,.53,stone);
    B.block(f,u,5.11,.96,1.83,.055,.067,iron);
    B.fine(()=>{
      for(let k=-6;k<=6;k++)B.block(f,u+k*.145,4.49,.96,.022,.625,.026,iron);
    });
  }
  for(const u of [-4.66,-1.55,1.55,4.66]){
    B.block(f,u,12.51,.70,.74,2.71,.27,cream);
    B.block(f,u,12.77,.84,.51,2.27,.032,stone);
    for(const y of [12.48,15.11])B.block(f,u,y,.73,.94,.18,.38,ivory);
    B.fine(()=>{
      for(let j=0;j<6;j++){
        const x=u+(j-2.5)*.125;
        band(B,f,[[x,11.56],[x+.065,11.79],[x,11.96]],1.335,.062,ivory);
      }
    });
  }
  // Engraved garlands surround an oval sash, rather than a full rectangular
  // window. Clip the new muntins to the photographed opening.
  B.fine(()=>{
    for(const u of [-3.11,0,3.11]){
      arc(B,f,u,13.80,.834,.57,.938,.057,cream,0,Math.PI*2,36);
      for(let k=-1;k<=1;k++){
        const x=k*.25,h=.93*Math.sqrt(1-(x/.56)**2);
        B.block(f,u+x,13.8-h,.61,.032,h*2,.048,ivory);
        const y=k*.40,w=.56*Math.sqrt(1-(y/.93)**2);
        B.block(f,u,13.8+y,.625,w*2,.031,.047,ivory);
      }
    }
  });
  for(const sign of [-1,1]){
    const u=sign*.426;
    B.block(f,u,1.05,.39,.84,1.84,.046,dark);
    for(const y of [1.18,1.94]){
      B.block(f,u,y,.417,.68,.62,.042,0x132c2a);
      B.block(f,u,y+.05,.45,.59,.52,.041,0x2e4845);
    }
    B.block(f,sign*.105,1.78,.495,.042,.21,.065,0xc4a057);
    // Davis Court's steps are divided by a low planter. Broad masonry
    // cheeks enclose the two flights and turn into the terrace railings.
    const x=sign*5.08, foot=6.05, top=3.78;
    const side=(du,y,d)=>f.at(x+du,y,d);
    for(const dx of [-.15,.15]){
      B.quad('solid',stone,side(dx,.05,foot),side(dx,.05,top),side(dx,1.82,top),side(dx,.83,foot));
    }
    B.quad('solid',cream,side(-.15,.05,foot),side(.15,.05,foot),side(.15,.83,foot),side(-.15,.83,foot));
    B.quad('solid',ivory,side(-.17,.83,foot),side(.17,.83,foot),side(.17,1.82,top),side(-.17,1.82,top));
    B.fine(()=>{
      for(let j=0;j<3;j++)B.block(f,sign*1.79,1-j*.45,3.93+j*.986,.044,.88,.045,iron);
      for(const du of [-.034,.034]){
        const p=(d,y)=>f.at(sign*1.79+du,y,d);
        B.quad('solid',iron,p(3.88,1.84),p(6,.89),p(6,.96),p(3.88,1.91));
      }
      const r=(du,d,y)=>f.at(sign*1.79+du,y,d);
      B.quad('solid',iron,r(-.034,3.88,1.91),r(-.034,6,.96),r(.034,6,.96),r(.034,3.88,1.91));
    });
  }
  B.block(f,0,.50,4.74,3.45,.09,1.96,cream);
  B.block(f,0,.585,4.74,3.14,.045,1.63,0x625242);
  B.block(f,0,.60,4.74,2.94,.073,1.40,0x454d2d);
  B.fine(()=>{
    const greens=[0x77874a,0x636f3c,0x526437,0x616e35];
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      const u=(i-3.5)*.369+(j%2)*.043, d=4.74+(j-1.5)*.35;
      const phase=i*2.38+j*1.71, height=.835+.056*Math.sin(phase*2);
      const p=k=>f.at(u+.267*Math.cos(k*Math.PI/3+phase),.645,d+.258*Math.sin(k*Math.PI/3+phase));
      for(let k=0;k<6;k++)B.tri('solid',greens[(k+i+j)%4],[p(k),p(k+1),f.at(u,height,d)]);
    }
  });
  B.block(f,0,2.85,.43,1.73,.11,.12,dark);
  for(let i=-2;i<=2;i++)B.block(f,i*.284,2.95,.438,.037,.37,.057,dark);
  B.fine(()=>{
    for(let i=1;i<8;i++)for(const sign of [-1,1]){
      const y=.075+i*.45;
      B.panel(f,'solid',sign*1.49,y,.573,1.01,.015,0x938a7d);
      for(const center of [4.665,7.775,10.885])B.panel(f,'solid',sign*center,y,.575,1.73,.016,0x938a7d);
    }
  });
}

// Lowell's blue-and-gold escutcheon and the pale carved flourishes stand
// proud of the brick tympanum, above the public through-arch.
export function lowellCrest(B,f){
  const gold=0xc6a24f;
  const outline=[[-.54,16.69],[.54,16.69],[.47,15.90],[.31,15.63],[0,15.46],[-.31,15.63],[-.47,15.90]];
  for(const [scale,d,c] of [[1.18,.778,cream],[1.07,.806,gold]]){
    const p=([x,y])=>f.at(x*scale,16.14+(y-16.14)*scale,d);
    for(let i=0;i<outline.length;i++)B.tri('solid',c,[f.at(0,16.11,d),p(outline[i]),p(outline[(i+1)%outline.length])]);
  }
  // Keep the actual armorial device at the center of the carved shield.
  for(let i=0;i<outline.length;i++){
    const corners=[[0,16.14],outline[i],outline[(i+1)%outline.length]];
    B.tri('lowell-arms',0xd6e6ff,corners.map(([x,y])=>f.at(x,y,.834)),corners.map(([x,y])=>[.52+x*.059,.355+(y-16.14)*.206]));
  }
  for(const sign of [-1,1]){
    const scroll=[[.44,15.62],[.95,15.36],[1.45,15.35],[1.91,15.63],[2.29,15.64],[2.52,15.51]];
    band(B,f,scroll.map(([x,y])=>[x*sign,y]),.80,.146,cream);
    arc(B,f,sign*1.23,15.89,.82,.47,.48,.115,ivory,0,Math.PI*2,22);
    for(let k=0;k<4;k++){
      const x=sign*(1.72+k*.30),y=15.71-k*.104;
      B.tri('solid',ivory,[f.at(x,y,.814),f.at(x+.28*sign,y+.22,.814),f.at(x+.51*sign,y-.10,.814)]);
    }
  }
  B.block(f,0,16.77,.82,.81,.12,.15,gold);
  B.block(f,0,16.89,.82,.38,.24,.16,gold);
}

export function lowellTowerTrim(B,frame){
  // Cambridge object 465 places the north brick wall at local depth
  // 5.2–5.3 m. The blind arched opening is visible in houses/lowell20.
  const north=frame(-100.588,-14.311,.382,-.924);
  B.block(north,0,18.39,5.33,1.91,3.04,.13,stone);
  B.block(north,0,18.30,5.39,2.13,.14,.26,cream);
  for(let j=0;j<18;j++){
    const p=k=>north.at(.95*Math.cos(k*Math.PI/18),21.43+.95*Math.sin(k*Math.PI/18),5.395);
    B.tri('solid',stone,[north.at(0,21.43,5.395),p(j),p(j+1)]);
  }
  arc(B,north,0,21.43,5.46,.88,.88,.155,ivory);
  for(const sign of [-1,1])B.block(north,sign*.95,18.39,5.39,.16,3.06,.15,ivory);
  B.fine(()=>{
    for(let j=0;j<20;j++)B.panel(north,'solid',0,18.51+j*.14,5.42,1.78,.027,0x8f8d83);
  });
  // Open terrace railings on both square stages. All openings of the
  // belfry itself remain clear, including views of the bell from below.
  for(let k=0;k<4;k++){
    const a=Math.atan2(north.nz,north.nx)+k*Math.PI/2;
    const f=frame(north.x,north.z,Math.cos(a),Math.sin(a));
    for(const [d,base] of [[5.12,25.78],[4.04,35.58]]){
      B.block(f,0,base+.77,d,d*2+.22,.125,.22,ivory);
      for(const sign of [-1,1])B.block(f,sign*d,base-.09,d,.30,1.19,.30,cream);
      B.fine(()=>{
        for(let j=-11;j<=11;j++)B.block(f,j*d/12,base,d,.072,.82,.094,ivory);
      });
    }
  }
}
