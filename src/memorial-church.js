// Memorial Church, south portico and steeple. See assets/references/yard-closeup/
// church-entry (Finegold Alexander), yard-monuments/church-{front,winter,yard}
// and yard-facade-depth/church-current-west for the orders and window patterns.
const ivory=0xf6f3e9, shadow=0xc6bcaa, stone=0xe0d6c2, gold=0xd4a449;
const summit=[74.731,-421.567];

function turned(T,profile,sides){
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides);
}

function portico(B,f){
  // The four Greek Doric shafts meet the paving directly. A shallow entasis
  // narrows to a ringed neck, curved echinus and square abacus.
  const shaft=turned(B.T,[[.77,1.45],[.745,5],[.69,8.8],[.63,11.37],[.655,11.39],
    [.655,11.43],[.63,11.45],[.63,11.56],[.67,11.58],[.67,11.62],[.73,11.66],
    [.79,11.73],[.815,11.84]],28);
  for(const u of [-6.38,-2.15,2.15,6.38]){
    B.item(f,u,0,-.42,1,1,1,stone,shaft);
    B.item(f,u,11.942,-.42,1.82,.22,1.82,stone);
    B.item(f,u,12.057,-.42,1.87,.10,1.87,0xf0e6d0);
  }
  // The recessed field has shallow clapboard joints. The deep cornice and
  // projecting blocks cast their own shadow under each rake.
  for(let j=0;j<15;j++){
    const y=13.50+j*.24;
    B.item(f,0,y,.397,(17.12-y)*3.96,.026,.01,0xbfb6a7);
  }
  B.item(f,0,12.165,.32,17.22,.09,.23,shadow);
  B.item(f,0,12.76,.35,17.32,.095,.30,stone);
  B.item(f,0,13.10,.57,17.61,.17,.80,stone);
  B.item(f,0,13.22,.57,17.75,.09,.88,ivory);
  B.item(f,0,13.35,.47,15.98,.12,.22,stone);
  for(let i=-6;i<=6;i++){
    const x=i*1.354;
    // Triglyphs, their recessed grooves and the projecting mutules above.
    B.item(f,x,12.47,.337,.63,.53,.17,shadow);
    for(const dx of [-.194,0,.194])B.item(f,x+dx,12.47,.420,.141,.51,.10,stone);
    B.item(f,x,12.212,.44,.66,.066,.18,stone);
    B.item(f,x,12.91,.66,.57,.23,.50,shadow);
    B.item(f,x,12.83,.66,.49,.105,.42,stone);
    if(i===0){
      B.item(f,0,17.48,.66,.45,.24,.53,stone);
    }else{
      const y=17.48-Math.abs(x)*.505,dy=.13*Math.sign(i);
      B.line(f,x-.25,y+dy,.68,x+.25,y-dy,.68,.235,.5,stone);
    }
  }
  for(const side of [-1,1]){
    // Carry the Doric frieze back to the nave, across the measured returns.
    // Its east wall is inset further beneath the projecting pediment.
    const inset=side<0?.20:1.17;
    B.item(f,side*(8.81-inset/2),12.48,-5.66,inset,.78,12.0,0xd4c9b4);
    B.item(f,side*(8.94-inset/2),12.93,-5.60,inset+.28,.29,12.10,stone);
    B.item(f,side*(8.85-inset/2),13.21,-5.48,inset+.13,.32,12.34,ivory);
    for(let i=0;i<9;i++){
      const v=-.46-i*1.34;
      B.item(f,side*8.82,12.47,v,.15,.53,.61,shadow);
      for(const dv of [-.19,0,.19])B.item(f,side*8.93,12.47,v+dv,.086,.51,.14,stone);
    }
    B.line(f,side*8.82,13.25,.69,0,17.75,.69,.24,.55,stone);
    B.line(f,side*8.86,13.38,.87,0,17.88,.87,.085,.19,0x625b56);
    B.line(f,side*8.10,13.33,.52,0,17.39,.52,.16,.24,0xeee0c8);
  }
}

function banners(B,portico) {
  for(let i=0;i<3;i++){
    const u=(i-1)*4.24;
    // Cloth hangs between the column axes. A shallow wave catches light on
    // each fold while preserving the photographed fabric and shield patterns.
    const cloth=new B.T.PlaneGeometry(2.76,5.14,14,8);
    const pos=cloth.attributes.position;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j);
      const drop=(2.57-y)/5.14;
      pos.setZ(j,(.46+.54*drop)*(.11*Math.sin(x*6+i*.7)+.06*Math.sin(y*.72+x*2)));
    }
    cloth.computeVertexNormals();
    B.item(portico,u,9.17,-.59,1,1,1,0xffffff,cloth,'church-banner-'+i);
    B.item(portico,u,11.75,-.59,3.07,.075,.14,0x695c42);
    for(const side of [-1,1]){
      B.item(portico,u+side*1.47,11.92,-.59,.036,.39,.05,0x695c42);
      B.item(portico,u+side*1.54,11.75,-.59,.069,.069,.069,gold,B.ornament);
    }
  }
}

// Use the same intrados for the two glazed stages and the open belfry.
// Only the glazed ones have a backing and radial fanlight muntins.
function archedFrames(T){
  const glass=new T.Shape();
  glass.absarc(0,0,1,0,Math.PI);
  const rim=new T.Shape();
  rim.absarc(0,0,1.115,0,Math.PI);
  rim.absarc(0,0,1,Math.PI,0,true);
  const opening=new T.Shape();
  opening.moveTo(-2.16,-3.02);
  opening.lineTo(-.97,-3.02);
  opening.absarc(0,0,.97,Math.PI,0,true);
  opening.lineTo(.97,-3.02);
  opening.lineTo(2.16,-3.02);
  opening.lineTo(2.16,1.75);
  opening.lineTo(-2.16,1.75);
  const extrude=shape=>new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:1,curveSegments:9});
  return {glass:new T.ShapeGeometry(glass,9),rim:extrude(rim),belfry:extrude(opening)};
}

function sash(B,f,arch,v,bottom,spring,r){
  const center=(spring+bottom)/2,height=spring-bottom;
  B.item(f,0,center,v,2*r,height,1,0x34404a,B.flat);
  B.item(f,0,spring,v,r,r,1,0x39454c,arch.glass);
  B.item(f,0,spring,v-.025,r,r,.17,ivory,arch.rim);
  B.item(f,0,spring,v+.015,r*.51,r*.51,.06,ivory,arch.rim);
  B.item(f,0,bottom-.08,v,2*r+.43,.165,.38,ivory);
  for(const side of [-1,1])B.item(f,side*r*1.057,center,v+.05,.115*r,height,.185,ivory);
  for(let i=1;i<6;i++){
    const angle=i*Math.PI/6,x=r*Math.cos(angle),y=r*Math.sin(angle);
    B.line(f,x*.57,spring+y*.57,v+.07,x,spring+y,v+.07,.05,.07,ivory);
    B.item(f,(i-3)*r/3,center,v+.06,.053,height,.07,ivory);
  }
  for(let j=1;j<=8;j++)B.item(f,0,bottom+height*j/8,v+.054,2*r,j%4===0?.102:.052,.07,ivory);
}

function cornice(B,f,top,halfWidth,blocks){
  B.item(f,0,top-.54,halfWidth-.29,halfWidth*2,.16,.58,shadow);
  B.item(f,0,top-.39,halfWidth-.22,halfWidth*2+.19,.18,.63,ivory);
  for(let k=0;k<blocks;k++){
    const u=halfWidth*2*((k+.5)/blocks-.5);
    B.item(f,u,top-.255,halfWidth+.14,.185,.19,.44,stone);
  }
}

function belfry(B,f,arch){
  // A hollow lantern, with the bronze bell visible through all four arches.
  B.item(f,0,42.62,1.81,1,1,.35,ivory,arch.belfry);
  B.item(f,0,42.62,2.14,.97,.97,.20,stone,arch.rim);
  for(const sign of [-1,1]){
    B.item(f,1.025*sign,41.11,2.23,.112,3.02,.21,stone);
    B.item(f,sign*1.70,41.82,2.23,.36,4.44,.23,0xfffcef);
    B.item(f,sign*1.70,43.92,2.25,.57,.20,.34,stone);
    B.item(f,sign*1.70,39.72,2.25,.54,.25,.33,stone);
    B.item(f,sign*1.53,42.62,2.26,1.21,.13,.22,stone);
  }
  B.item(f,0,39.61,2.21,4.56,.16,.37,stone);
  B.item(f,0,40.46,2.07,2.00,.10,.16,ivory);
  for(let j=-3;j<=3;j++)B.item(f,j*.245,40.02,2.07,.066,.82,.074,ivory);
  B.item(f,1.97,45.48,1.97,.14,.49,.14,ivory,B.round);
  B.item(f,1.97,45.81,1.97,.17,.22,.17,ivory,B.ornament);
}

function tower(B,frame,porch){
  // Cambridge 3D object 259. Its square stages end at 29.61, 38.90 and
  // 45.40 m. The summit and 16-sided spire are retained in buildings.js.
  const axis=frame(summit,[porch.nx,porch.nz]);
  const [x,,z]=axis.p(-.145,0,-.11);
  const core=frame([x,z],[axis.nx,axis.nz]);
  const arch=archedFrames(B.T);
  for(const [top,width] of [[29.61,9.98],[38.90,7.04],[45.40,5.38]]){
    B.item(core,0,top-.105,0,width,.21,width,ivory);
    B.item(core,0,top-.012,0,width+.09,.055,width+.09,0xb1afa6);
  }
  B.item(core,0,34.15,0,5.93,9.14,5.93,0xebe7dc);
  B.item(core,0,30.27,0,6.30,1.30,6.30,ivory);
  B.item(core,0,39.24,0,4.32,.76,4.32,0xebe7dc);
  B.item(core,0,44.71,0,4.32,1.00,4.32,ivory);
  for(let i=0;i<4;i++){
    const a=axis.yaw+i*Math.PI/2;
    const f=frame([x,z],[Math.sin(a),Math.cos(a)]);
    // The masonry tower was measured slightly deeper than it is wide.
    const wall=i%2===0?4.47:4.43;
    B.item(f,0,21.16,wall-.025,2*wall,.13,.19,0x8c5141);
    sash(B,f,arch,wall,22.53,26.0,1.12);
    cornice(B,f,29.61,4.53,16);
    B.item(f,0,29.81,4.22,8.80,.28,.38,ivory);
    B.item(f,0,30.76,4.22,8.84,.18,.35,ivory);
    for(let k=0;k<20;k++)B.item(f,(k-9.5)*.38,30.29,4.22,.126,.80,.15,ivory);
    B.item(f,4.16,30.48,4.16,.74,1.68,.74,ivory);
    B.item(f,4.16,31.28,4.16,.84,.19,.84,stone);
    B.item(f,4.16,33.43,4.16,.46,4.16,.46,ivory,B.spike);
    B.item(f,4.16,35.50,4.16,.075,.107,.075,gold,B.ornament);

    sash(B,f,arch,2.99,32.11,35.43,1.10);
    B.item(f,0,30.98,3.10,6.51,.20,.37,stone);
    B.item(f,0,31.19,3.10,6.42,.27,.33,ivory);
    for(const u of [-2.52,2.52]){
      B.item(f,u,34.84,3.01,.52,6.99,.24,ivory);
      B.item(f,u,37.94,3.07,.73,.36,.31,stone);
      B.item(f,u,31.56,3.07,.68,.42,.31,stone);
    }
    B.item(f,0,37.74,3.01,6.03,.11,.21,stone);
    cornice(B,f,38.90,3.11,11);
    B.item(f,2.74,39.24,2.74,.42,.68,.42,ivory);
    B.item(f,2.74,39.67,2.74,.22,.28,.22,stone,B.ornament);
    belfry(B,f,arch);
    cornice(B,f,45.40,2.29,9);
  }
  const bell=turned(B.T,[[.14,41.09],[.81,41.09],[.81,41.21],[.66,41.35],
    [.51,41.96],[.47,42.22],[.35,42.31],[.05,42.37]],16);
  B.item(core,0,0,0,1,1,1,0x6c5842,bell);
  B.item(core,0,42.47,0,4.13,.26,.29,0x473d33);
  B.item(core,0,40.96,0,.13,.21,.13,0x574536,B.ornament);

  // Gilt cap and ball finials over the measured point, linked by the staff.
  B.item(axis,0,56.25,0,.163,.40,.163,gold,B.round);
  B.item(axis,0,57.15,0,.037,1.74,.037,0x967337,B.round);
  B.item(axis,0,56.94,0,.17,.17,.17,gold,B.ornament);
  B.item(axis,0,57.55,0,.106,.106,.106,gold,B.ornament);
  B.line(axis,-.79,57.96,0,.75,57.96,0,.057,.055,gold);
  B.item(axis,.61,57.95,0,.34,.30,.06,gold);
  B.item(axis,0,58.07,0,.055,.19,.055,gold,B.spike);
}

export function addMemorialChurch(B,frame,porch){
  portico(B,porch);
  banners(B,porch);
  tower(B,frame,porch);
}
