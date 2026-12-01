// The photographs, HABS drawing and measured facade origins used here are
// identified in assets/references/yard-facade-depth/sources.json. Units are metres.
const timber=0xe4ddc8, pale=0xdcd5bf, limestone=0xc9bfab, stoneShade=0xa69c88;
const iron=0x31372f, tile='yard-architecture/';

// Sweep a turned stone or metal profile over an arch. Keeping the entire arc
// in one mesh preserves the continuous highlights around Sever's mouldings.
function archMoulding(T,radius,profile,steps=48){
  const position=[],index=[];
  for(let i=0;i<=steps;i++){
    const t=i*Math.PI/steps;
    for(const [dr,z] of profile)position.push((radius+dr)*Math.cos(t),(radius+dr)*Math.sin(t),z);
    if(i)for(let j=1;j<profile.length;j++){
      const b=i*profile.length+j;index.push(b-profile.length-1,b-1,b,b-profile.length-1,b,b-profile.length);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(position,3));geo.setIndex(index);geo.computeVertexNormals();return geo;
}
function archFace(T,r,bottom,spring){
  const s=new T.Shape();s.moveTo(-r,bottom);s.lineTo(r,bottom);s.lineTo(r,spring);s.absarc(0,spring,r,0,Math.PI,false);s.closePath();
  const g=new T.ShapeGeometry(s,30),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+r)/(2*r),(p.getY(i)-bottom)/(spring+r-bottom));return g;
}
function prism(T,points,depth){
  const s=new T.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();
  return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:4});
}
function tube(T,points,radius){
  const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return new T.TubeGeometry(c,Math.max(7,points.length*3),radius,6,false);
}
function widener(B,frame){
  const f=frame([51.05,-312.60],[.22845,-.97355]),lo=21.39,hi=24.83;
  // The broad centre panel of the brick attic spans three ordinary bays.
  B.item(f,0,(lo+hi)/2,-2.02,40.98,hi-lo,.35,0xece4d9,B.box,tile+'widener-attic-brick',true);
  const axes=[0,3.10,6.79,10.22,13.77,26.96,30.61,34.14,37.71,40.74];
  for(const off of axes){const u=off-20.38;
    B.item(f,u,(lo+hi)/2,-1.78,.57,hi-lo-.04,.31,0xc69880);
    B.item(f,u,(lo+hi)/2,-1.612,.38,hi-lo-.12,.034,0xdda892,B.box,tile+'widener-attic-brick');
  }
  B.item(f,0,lo+.10,-1.79,41.08,.20,.48,0xc8957c);
  B.item(f,0,hi-.04,-1.78,41.08,.18,.56,0xba8e74);
  B.item(f,0,hi+.20,-1.81,41.28,.32,.76,0xc6a489);
  B.item(f,0,hi+.42,-1.80,41.37,.11,.83,0xd5b798);
  B.item(f,0,hi+.55,-1.89,12.65,.19,.72,0xcaa78a);
}
function nave(B,frame){
  const T=B.T,r=1.02,bottom=2.02,spring=5.78;
  const face=archFace(T,r,bottom,spring);const curved=archMoulding(T,r,[[0,.0],[0,.15],[.056,.19],[.16,.17],[.20,.0]]);
  const fan=archMoulding(T,.27,[[0,.015],[.025,.045],[.059,.03]]);
  for(const [x,z] of [[59.9205,-427.305],[90.333,-420.16]]){
    const f=frame([x,z],[-.229,.9734]);
    for(const u of [-4.94,0,4.94]){
      B.item(f,u,0,.10,1,1,1,0xf3efea,face,tile+'church-nave-glass');
      B.item(f,u,spring,.124,1,1,1,pale,curved);
      for(const sign of [-1,1]){
        B.item(f,u+sign*(r+.1),(bottom+spring)/2,.202,.19,spring-bottom,.23,pale);
        B.item(f,u+sign*(r-.014),(bottom+spring)/2,.151,.05,spring-bottom,.093,0xaaa58f);
      }
      B.item(f,u,bottom-.08,.21,r*2+.49,.16,.41,limestone);
      for(const fx of [-.50,0,.50])B.item(f,u+fx*r,(bottom+spring)/2,.20,.047,spring-bottom,.083,timber);
      for(let j=1;j<=6;j++)B.item(f,u,bottom+(spring-bottom)*j/6,.205,2*r,j===3?.082:.041,.071,timber);
      for(let i=1;i<6;i++){
        const a=Math.PI*i/6;B.line(f,u+.31*Math.cos(a),spring+.31*Math.sin(a),.197,u+r*Math.cos(a),spring+r*Math.sin(a),.197,.036,.054,timber);
      }
      B.item(f,u,spring,.176,1,1,1,timber,fan);
    }
    // The alternating full-width triglyph and metope frieze continues out of
    // the pediment across both nave wings, as visible in the leaf-off view.
    B.item(f,0,11.56,.15,15.02,.49,.38,0xcfc1a9);B.item(f,0,11.26,.14,15.05,.11,.38,pale);
    for(let i=0;i<13;i++){
      const u=(i-6)*1.17;B.item(f,u,11.55,.37,.34,.45,.12,0xc3bba8);
      for(const du of [-.081,.081])B.item(f,u+du,11.55,.440,.026,.40,.035,0x9b927e);
    }
    B.item(f,0,11.88,.24,15.17,.17,.60,pale);B.item(f,0,12.07,.19,15.22,.15,.77,limestone);
  }
  // The east end of the south front has two small round-headed sidelights,
  // a recessed door and a shallow columned stone front on the same south walk.
  const end=frame([103.24,-419.50],[-.229,.9734]);
  for(const u of [-2.26,2.26]){
    B.item(end,u,0,.114,1,1,1,0x514f41,archFace(T,.41,1.27,3.06));
    B.item(end,u,3.06,.143,1,1,1,timber,archMoulding(T,.41,[[0,0],[0,.077],[.083,.10],[.105,0]],22));
    for(const dx of [-.452,.452])B.item(end,u+dx,2.17,.155,.087,1.82,.16,timber);
    for(const dx of [-.153,.153])B.item(end,u+dx,2.16,.164,.029,1.75,.057,timber);
    for(let i=0;i<5;i++)B.item(end,u,1.32+i*.351,.172,.83,.036,.057,timber);
    B.item(end,u,1.22,.18,1.04,.11,.26,limestone);
  }
  B.item(end,0,2.02,.13,1.37,3.13,.17,0x40443a);
  B.item(end,0,3.39,.195,1.27,.36,.10,0x53615a);
  for(const y of [1.20,2.17])B.item(end,0,y,.245,.93,.74,.09,0x353a31);
  for(const side of [-1,1]){
    B.item(end,side*.94,2.38,.41,.29,3.69,.43,timber);
    B.item(end,side*.94,.55,.43,.41,.27,.52,limestone);
    B.item(end,side*.94,4.11,.42,.45,.24,.54,limestone);
  }
  for(let i=0;i<3;i++)B.item(end,0,(i+1)*.075,.82+(2-i)*.31,2.56,.15*(i+1),.42,limestone);
  B.item(end,0,4.33,.40,2.50,.27,.71,timber);
  B.item(end,0,4.54,.43,2.66,.18,.83,limestone);
  B.item(end,0,4.68,.41,2.74,.11,.92,timber);
  B.item(end,0,0,.192,1,1,1,0x404941,archFace(T,.63,3.10,3.46));
  B.item(end,0,3.46,.21,1,1,1,timber,archMoulding(T,.63,[[0,0],[0,.064],[.081,.10],[.12,.04]],26));
  B.item(end,0,3.40,.293,1.41,.103,.13,timber);
  for(let i=1;i<6;i++){
    const a=i*Math.PI/6;B.line(end,0,3.46,.246,.63*Math.cos(a),3.46+.63*Math.sin(a),.246,.037,.048,timber);
  }
  B.item(end,0,6.48,.102,1.61,.83,.15,limestone);
  const bush=new T.IcosahedronGeometry(1,2),leaves=bush.attributes.position;
  for(let i=0;i<leaves.count;i++){
    const x=leaves.getX(i),y=leaves.getY(i),z=leaves.getZ(i),noise=1+.08*Math.sin(19*x+10*y)*Math.cos(15*z-8*y);
    leaves.setXYZ(i,x*noise,y*noise,z*noise);
  }
  bush.computeVertexNormals();
  for(const [x,y,v,w,h,d] of [[-4.18,.70,1.10,1.08,.89,1.02],[-3.33,.86,1.12,1.42,1.07,1.08],[-2.34,.72,.90,1.01,.97,.82],[-2.15,.51,1.53,.85,.65,.76],[2.55,.69,.86,1.05,.92,.85],[3.54,.81,1.10,1.32,1.08,.96],[4.53,.64,.96,.89,.76,.80]]){
    B.item(end,x,y,v,w,h,d,x<-3?0xd3dfb6:0xdce6c4,bush,tile+'church-evergreen');
  }

}
function sever(B,frame){
  const T=B.T,f=frame([111.74,-377.04],[-.973,-.230]);
  const spring=2.50,threshold=.91,leaf=1.23;
  for(let i=0;i<7;i++){
    const h=(i+1)*threshold/7,depth=(7-i)*.315,span=6.3-i*.48;
    B.item(f,0,h/2,depth+.25,span,h,.47,i%2?0xb7ae9c:0xc6bdad);
    B.item(f,0,h-.025,depth+.492,span+.025,.057,.04,0xa8a398);
  }
  // Completed leaves, open in Daderot's photograph and shut in Zirkel's. The
  // tongue-and-groove boards follow a chevron below two pairs of branched hinges.
  const inside={...f,p:(u,y,d)=>f.p(u,y,d-.75)};
  // Carry the inner brick soffit and reveals through the survey wall to the door.
  B.item(f,0,spring,0,1,1,1,0x765340,archMoulding(T,leaf,[[0,-.49],[0,.29]]));
  for(const side of [-1,1])B.item(f,side*(leaf+.022),(threshold+spring)/2,-.095,.046,spring-threshold,.78,0x765340);
  B.item(f,0,threshold/2,-.09,2*leaf,threshold,1.11,0xb5a997);
  const door=archFace(T,leaf,threshold,spring);
  B.item(inside,0,0,.263,1,1,1,0x4b5545,door);
  const hinge=tube(T,[[1.16,0,.33],[.89,.105,.341],[.58,.255,.345],[.30,.284,.345],[.21,.216,.346],[.239,.144,.348]],.026);
  for(const sign of [-1,1]){
    for(let k=0;k<26;k++){
      const u=leaf*k/25,top=spring+Math.sqrt(leaf*leaf-u*u);
      B.line(inside,sign*u,threshold,.280,sign*u,Math.max(threshold+.04,top-.035),.280,.014,.013,0x383f34);
    }
    for(const y of [1.40,2.06]){
      B.line(inside,sign*.18,y,.331,sign*1.17,y,.331,.068,.070,iron);
      for(const dir of [-1,1])B.item(inside,0,y,0,sign,dir,1,iron,hinge);
      B.item(inside,sign*1.12,y,.348,.14,.14,.11,iron,B.ornament);
    }
    B.item(inside,sign*.049,2.01,.327,.047,2.16,.082,iron);
  }
  const profiles=[
    [1.26,[[0,.27],[.075,.31],[.13,.43],[.25,.43],[.28,.46]],0x694e3f],
    [1.53,[[0,.44],[.11,.55],[.20,.59],[.36,.73]],0x8b5a46],
    [1.89,[[0,.70],[.08,.81],[.19,.89],[.30,.86],[.37,.78]],0x9a6957],
    [2.26,[[0,.77],[.07,.88],[.15,.91],[.22,.88],[.27,.82]],0xa3715c],
    [2.53,[[0,.81],[.09,.84],[.21,.89],[.28,.90]],0x9e705c]
  ];
  for(const [r,p,tint] of profiles){
    B.item(f,0,spring,0,1,1,1,tint,archMoulding(T,r,p));
    for(const sign of [-1,1])for(let j=1;j<p.length;j++){
      const [dr,z]=p[j],[prev,zz]=p[j-1];
      B.item(f,sign*(r+(prev+dr)/2),(threshold+spring)/2,(z+zz)/2,(dr-prev)+.012,spring-threshold,Math.abs(z-zz)+.052,tint);
    }
  }
  // Fine radial mortar joints articulate the brick archivolts. The groove
  // crosses the curved face of each moulding and continues down both jambs.
  for(const [r,z,span] of [[1.445,.46,.16],[1.78,.70,.13],[2.095,.91,.18],[2.42,.915,.13],[2.69,.914,.18]]){
    for(let i=0;i<=68;i++){
      const a=i*Math.PI/68,c=Math.cos(a),d=Math.sin(a);
      B.line(f,(r-span/2)*c,spring+(r-span/2)*d,z,(r+span/2)*c,spring+(r+span/2)*d,z,.013,.013,0x865c4c);
    }
    for(const sign of [-1,1])for(let y=threshold+.11;y<spring;y+=.116)B.item(f,sign*r,y,z,span,.009,.012,0x865f50);
  }
  B.item(f,0,5.465,.39,7.61,.14,.58,0x9c6851);B.item(f,0,5.35,.35,7.45,.12,.47,0x8b5b49);
  const brickTooth=prism(T,[[-.029,0],[.041,.035],[.020,.117],[-.039,.077]],.055);
  for(let i=0;i<=76;i++){
    const a=i*Math.PI/76,u=2.84*Math.cos(a),y=spring+2.84*Math.sin(a);
    B.item(f,u,y,.875,1,1,1,i%3?0xb88368:0x9c705c,brickTooth);
  }
  for(const side of [-1,1]){
    const u=side*2.70;B.item(f,u,spring-.1,.70,.64,.31,.66,0xc3987e);
    B.item(f,u,spring-.28,.77,.47,.16,.63,0xaa7961);
    for(const dx of [-.14,0,.14])B.item(f,u+dx,spring-.18,1.045,.123,.16,.09,0xd3ad91,B.ornament);
  }
}

function severWindowBays(B,frame){
  // The adjacent flat sections differ from Sever's east bays, whose long brick
  // aprons have carved panels below the sash. Each west bay is a single deep recess.
  for(const [x,z] of [[113.89,-384.42],[110.35,-369.48]]){
    const f=frame([x,z],[-.973,-.230]);
    for(const [y,h,count] of [[1.87,3.19,3],[6.70,2.78,3],[11.25,2.33,4]]){
      const width=4.83,spacing=width/count;
      for(let j=0;j<count;j++){
        const u=(j+.5-count/2)*spacing,w=spacing-.20;
        for(const sign of [-1,1])B.item(f,u+w*sign/2,y+h/2,.165,.105,h,.245,0x9b6b57);
      }
      for(let j=1;j<count;j++){
        const u=(j-count/2)*spacing;
        B.item(f,u,y+h*.49,.21,.145,h,.29,0xa06e59);
        B.item(f,u,y+h-.08,.24,.245,.17,.36,0xba876b);
      }
      B.item(f,0,y-.080,.15,width+.26,.16,.40,0xa5735c);
      B.item(f,0,y+h+.10,.15,width+.23,.18,.37,0x9b6a56);
      for(let j=0;j<42;j++)B.item(f,(j+.5-21)*width/42,y+h+.21,.22,.049,.064,.081,0xb78265);
    }
  }
}
function university(B,frame){
  const T=B.T,west=frame([-14.18,-386.20],[-.974,-.228]),east=frame([1.84,-382.42],[.974,.228]);
  const rail=0x30342e;
  const curl=tube(T,[[0,0,0],[0,-.055,.105],[0,-.16,.17],[0,-.255,.12],[0,-.296,.015],[0,-.27,-.04]],.039);
  const voussoirs=Array.from({length:11},(_,j)=>{
    const a=j*Math.PI/11+.015,b=(j+1)*Math.PI/11-.015,r=.89,R=1.24;
    return prism(T,[[r*Math.cos(a),r*Math.sin(a)],[R*Math.cos(a),R*Math.sin(a)],[R*Math.cos(b),R*Math.sin(b)],[r*Math.cos(b),r*Math.sin(b)]],.076);
  });
  for(const [face,axes] of [[west,[-12,12]],[east,[0]]])for(const x of axes){
    // Distinct radiating granite voussoirs carry through the rusticated wall.
    for(const [j,wedge] of voussoirs.entries())B.item(face,x,4.34,.174,1,1,1,j%3?0xc2beb0:0xcfccbe,wedge);
    for(const side of [-1,1]){
      const u=x+side*1.51;
      B.line(face,u,2.30,.32,u,.825,2.96,.078,.078,rail);
      B.item(face,u,.825,2.96,1,1,1,rail,curl);
      for(let i=0;i<8;i++){
        const v=.47+i*.323,g=1.37-i*.174;
        const top=2.30-(v-.32)*1.475/2.64;
        B.item(face,u,g+.105,v,.135,.21,.15,rail);B.item(face,u,g+.217,v,.145,.032,.16,rail);
        // Each cast standard has two slim upright ribs and a pierced shoulder.
        for(const dv of [-.045,.045])B.item(face,u,(top+g)/2,v+dv,.042,top-g-.08,.026,rail);
        B.item(face,u,top-.16,v,.122,.089,.147,rail);
        for(const dv of [-.055,.055])B.line(face,u,top-.118,v+dv,u,top-.034,v+dv*.3,.027,.029,rail);
      }
    }
  }
  // A United States ensign hangs from an inclined staff over the statue.
  // World geometry and folds are fixed to the photographed wall bracket.
  const flagAxis=1.68;
  B.item(west,flagAxis,7.09,.24,.28,.44,.38,rail);
  B.line(west,flagAxis,7.10,.28,flagAxis,11.07,3.35,.077,.072,rail);
  B.item(west,flagAxis,11.08,3.35,.077,.077,.077,0xba9a54,B.ornament);
  const positions=[],colors=[],indices=[],color=new T.Color();
  const pt=(s,t)=>{const fold=Math.sqrt(t)*(.25*Math.sin(9*t+3*s)+.70*t+.71*s*t+.31*s);return west.p(flagAxis+fold,11.01-1.23*s-t*(3.49+.30*s),3.29-1.00*s-.40*t+.22*Math.sin(7*t+s));};
  function quad(s,t,ss,tt,c){const i=positions.length/3;color.setHex(c);for(const p of [pt(s,t),pt(ss,t),pt(ss,tt),pt(s,tt)]){positions.push(...p);colors.push(color.r,color.g,color.b)}indices.push(i,i+1,i+2,i,i+2,i+3)}
  // The hoist runs diagonally down the pole. The stripes descend along the fly.
  for(let j=0;j<20;j++)for(let i=0;i<26;i++)quad(i/26,j/20,(i+1)/26,(j+1)/20,(j<8&&i<14)?0x344565:(Math.floor(i/2)%2?0xe7e2d4:0xa74648));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.name='University Hall flag above John Harvard';mesh.castShadow=true;B.root.add(mesh);
  const dots=[];for(let row=0;row<9;row++)for(let j=0;j<(row%2?5:6);j++){
    const s=.047+((j+(row%2?.48:0))/5.95)*.47,t=.024+row*.040;
    const a=pt(s,t),b=pt(s+.009,t+.009),c=pt(s-.009,t+.009);for(const off of [-.007,.007])for(const p of [a,b,c])dots.push(p[0]+off,p[1],p[2]);
  }
  const stars=new T.BufferGeometry();stars.setAttribute('position',new T.Float32BufferAttribute(dots,3));const points=new T.Mesh(stars,new T.MeshBasicMaterial({color:0xeae4d0,side:T.DoubleSide}));points.name='University Hall flag stars';B.root.add(points);
}
function thayer(B,frame){
  const T=B.T,f=frame([13.3888,-450.0011],[-.9746,-.2238]),h=.62;
  for(let i=0;i<5;i++){
    const y=h*(i+1)/5,v=(4-i)*.277+.73;
    B.item(f,0,y/2,v,2.92,y,.31,0xb6ac9a);B.item(f,0,y-.019,v+.155,2.92,.036,.027,pale);
  }
  B.item(f,0,h/2,.38,3.00,h,.69,limestone);
  B.item(f,0,h+1.48,.12,1.83,2.98,.18,0x655f4e);
  B.item(f,0,h+1.19,.248,1.13,2.32,.10,0x26372e);
  for(const [cy,ch] of [[1.13,.47],[1.69,.44],[2.55,.89]]){
    B.item(f,0,cy,.308,.86,ch,.06,0x435046);B.item(f,0,cy,.347,.66,ch-.15,.024,0x29372f);
  }
  B.picture(f,0,1.815,.366,.99,2.2,tile+'thayer-green-door');
  B.item(f,-.36,1.82,.377,.046,.14,.08,0x9c8757);
  for(const s of [-1,1]){
    B.item(f,s*.72,2.1,.27,.14,2.94,.26,stoneShade);
    for(let j=0;j<7;j++){
      const y=.64+(j+.5)*.45;
      B.item(f,s*1.15,y,.246,.73,.398,.49,j%3===1?0xc3b399:0xd2c2a4);
      B.item(f,s*1.15,y+.18,.278,.77,.045,.52,0xb8a78f);
    }
    B.item(f,s*1.18,.46,.33,.84,.65,.69,limestone);
    B.item(f,s*.54,3.20,.33,.039,.45,.04,timber);
  }
  B.item(f,0,3.15,.278,1.10,.36,.09,0x3b463c);
  B.item(f,0,3.15,.336,.052,.36,.05,timber);B.item(f,0,2.953,.325,1.21,.08,.11,pale);
  for(let j=0;j<7;j++){
    const x=(j-3)*.37,dd=.143*Math.cos((j-3)*Math.PI/8);
    const g=prism(T,[[-.163,.0],[.163,.0],[.19,.39+dd],[-.19,.39+dd]],.20);
    B.item(f,x,3.23+dd,.358,1,1,1,j%3?0xc7b698:0xd9c5a7,g);
  }
  for(const [y,w,height,depth,c] of [[3.98,3.14,.17,.72,limestone],[4.13,3.42,.14,.83,stoneShade],[4.24,3.53,.11,.93,pale]])B.item(f,0,y,.23,w,height,depth,c);
  B.item(f,.78,1.91,.545,.15,.33,.087,0x383d36);B.item(f,.78,1.95,.599,.105,.13,.027,0x84958e);
  for(const s of [-1,1]){
    const x=s*1.38;
    B.line(f,x,1.58,.52,x,.89,2.03,.052,.056,iron);
    B.item(f,x,1.04,.78,.046,.74,.046,iron);B.item(f,x,.50,2.05,.046,.77,.046,iron);
    const curve=tube(T,[[0,.905,1.96],[0,.86,2.10],[0,.67,2.15],[0,.54,2.07],[0,.53,2.00]],.024);
    B.item(f,x,0,0,1,1,1,iron,curve);
  }
}
function hollis(B,frame){
  const f=frame([-63.1096,-445.5092],[.973,.2309]),T=B.T;
  B.item(f,0,.12,.42,1.98,.24,.93,limestone);B.item(f,0,.27,.28,1.59,.10,.61,pale);
  B.item(f,0,1.56,.115,1.53,2.56,.14,stoneShade);
  B.item(f,0,1.54,.204,1.35,2.41,.12,0xe4decc);
  for(const sign of [-1,1]){
    const u=sign*.32;B.item(f,u,1.9,.275,.37,1.48,.045,0x5c6861);
    for(const y of [1.40,1.94,2.49])B.item(f,u,y,.307,.37,.040,.051,timber);
    B.item(f,sign*.048,1.58,.302,.053,2.4,.053,0xb39b80);
    B.item(f,sign*.875,1.67,.25,.28,2.80,.37,timber);
    B.item(f,sign*.875,.44,.29,.32,.27,.41,limestone);
    for(const offset of [-.079,-.039,0,.039,.079])B.item(f,sign*.875+offset,1.65,.444,.016,2.05,.020,0xb6ad99);
    B.item(f,sign*.875,2.90,.273,.35,.21,.44,limestone);
    for(const offset of [-.085,.085])B.item(f,sign*.875+offset,2.91,.50,.088,.078,.065,pale,B.ornament);
  }
  B.item(f,0,3.067,.23,2.20,.14,.45,timber);B.item(f,0,3.197,.27,2.34,.14,.54,pale);
  for(let i=0;i<16;i++)B.item(f,(i-7.5)*.143,3.292,.471,.081,.082,.116,stoneShade);
  B.item(f,0,3.392,.247,2.53,.118,.66,timber);
  // The photographed lantern hangs above the cornice on a curved wall bracket.
  B.item(f,0,3.64,.103,.158,.38,.11,iron);
  const bracket=tube(T,[[0,3.77,.14],[0,3.86,.33],[0,3.86,.58],[0,3.78,.67]],.025);B.item(f,0,0,0,1,1,1,iron,bracket);
  B.item(f,0,3.65,.655,.18,.25,.18,0xada47d,B.round);
  B.item(f,0,3.81,.655,.18,.17,.18,iron,B.spike);
  B.item(f,0,3.48,.655,.20,.075,.20,iron,B.spike);
  for(const dx of [-.122,.122])for(const dz of [-.122,.122])B.line(f,dx*.74,3.51,.655+dz*.74,dx,3.76,.655+dz,.019,.019,iron);
}
function grays(B,frame){
  // Separate measured faces stop the ornamental brick corbel table at each
  // projection. The side wings have three storeys and a mansard above them.
  const T=B.T,corbel=prism(T,[[-.14,0],[.14,0],[.14,.095],[.101,.116],[.10,.22],[.05,.245],[.05,.334],[-.05,.334],[-.05,.245],[-.10,.22],[-.101,.116],[-.14,.095]],.18);
  const faces=[
    [-65.1,-303.45,.2377,-.9713,13.81,15.68],[-52.07,-299.65,.2377,-.9713,13.28,12.05],[-78.4,-305.80,.2377,-.9713,13.19,12.17],
    [-71.90,-304.65,-.9713,-.2377,.93,15.68],[-58.45,-301.50,.9713,.2377,.66,15.68],
    [-86.55,-300.05,-.9713,-.2377,15.04,12.17],[-47.38,-290.80,.9713,.2377,15.03,12.05]
  ];
  for(const [x,z,nx,nz,width,top] of faces){
    const f=frame([x,z],[nx,nz]);
    B.item(f,0,top-.15,.15,width,.18,.38,0x825640);B.item(f,0,top+.001,.20,width+.15,.12,.53,0x6c5140);
    const n=Math.round(width/.41);for(let j=0;j<n;j++)B.item(f,(j+.5-n/2)*width/n,top-.44,.152,1,1,1,0x95654e,corbel);
  }
}
export function addYardFacadeDepth(builder,frame,world){
  const ids=new Set(world.buildings.map(b=>b.id));
  for(const [id,add] of [['318-24',widener],['318-13',nave],['318-17',sever],['318-17',severWindowBays],['318-16',university],['318-2',thayer],['318-12',hollis],['318-26',grays]])if(ids.has(id))add(builder,frame);
}
