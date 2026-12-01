import {clubhouses} from './club-places.js';

// Elevations are registered against the actual vertical triangles in Cambridge's
// city model. Directions face out from the walls, and horizontal offsets run
// from left to right as seen from the public street.
const ivory=0xe4dfce, shade=0xbbb6a9, limestone=0xb9ac98, iron=0x353b3a;
const brick=0x825148, slate=0x55585b, dark=0x464340;
export function addClubhouses(T,scene) {
  const root=new T.Group();
  root.name='Final club and historic clubhouse exteriors';
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),column=new T.CylinderGeometry(.90,1,1,12);
  const circle=new T.CylinderGeometry(1,1,1,20);
  const gable=new T.BufferGeometry();
  // Triangular prism, including the roof returns visible in oblique views.
  gable.setAttribute('position',new T.Float32BufferAttribute([
    -.5,0,.5, .5,0,.5, 0,1,.5, .5,0,-.5,-.5,0,-.5,0,1,-.5,
    -.5,0,-.5,-.5,0,.5,0,1,.5, -.5,0,-.5,0,1,.5,0,1,-.5,
    .5,0,.5,.5,0,-.5,0,1,-.5,.5,0,.5,0,1,-.5,0,1,.5,
    -.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,-.5,.5,0,.5,-.5,0,.5,
  ],3));gable.computeVertexNormals();
  const batches=new Map(),textureLoader=new T.TextureLoader(),obj=new T.Object3D(),color=new T.Color();
  function put(f,geo,u,y,v,w,h,d,tint,picture,tilt=0) {
    const key=geo.uuid+(picture||'');
    if(!batches.has(key)){
      let map=null;
      if(picture){map=textureLoader.load(new URL('../assets/clubhouses/'+picture+'.webp',import.meta.url).href);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;}
      batches.set(key,{geo,mat:new T.MeshLambertMaterial({map,side:geo===gable?T.DoubleSide:T.FrontSide}),m:[],c:[]});
    }
    const [x,z,nx,nz]=f;
    obj.position.set(x+nz*u+nx*v,y,z-nx*u+nz*v);
    obj.rotation.set(0,Math.atan2(nx,nz),tilt,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix();
    const batch=batches.get(key);batch.m.push(obj.matrix.clone());batch.c.push(color.setHex(tint).clone());
  }
  const block=(f,u,y,v,w,h,d,tint)=>put(f,box,u,y,v,w,h,d,tint);
  const photo=(f,u,y,v,w,h,name)=>put(f,plane,u,y,v,w,h,1,0xffffff,name);
  function band(f,u,y,v,width,height,depth,tint) {
    block(f,u,y,v,width,height,depth,tint);
  }
  function pediment(f,u,y,v,w,h,d,tint) {
    put(f,gable,u,y,v,w,h,d,tint);
    band(f,u,y+.02,v+.03,w+.12,.13,d+.16,tint);
    const length=Math.hypot(w*.5,h);
    for(const side of [-1,1])put(f,box,u+side*w*.25,y+h*.5,v+d*.49,length+.08,.115,.14,ivory,null,-side*Math.atan2(h,w*.5));
  }
  function classicalColumn(f,u,base,v,height,r,tint) {
    block(f,u,base+.09,v,r*2.65,.18,r*2.65,shade);
    put(f,circle,u,base+.22,v,r*1.20,.14,r*1.2,ivory);
    put(f,column,u,base+height*.50,v,r,height-.48,r,tint);
    put(f,circle,u,base+height-.24,v,r*1.27,.17,r*1.27,ivory);
    block(f,u,base+height-.10,v,r*2.9,.20,r*2.8,tint);
  }
  function stairs(f,u,w,v,steps,top) {
    for(let i=0;i<steps;i++)block(f,u,(i+1)*top/steps*.5,v+(steps-i)*.26,w,(i+1)*top/steps,(steps-i)*.52,shade);
  }
  function rail(f,u,y,v,w,height) {
    band(f,u,y+.04,v,w,.08,.1,iron);band(f,u,y+height,v,w,.055,.075,iron);
    for(let i=0,n=Math.round(w/.19);i<=n;i++)block(f,u+w*(i/n-.5),y+height*.5,v,.032,height,.038,iron);
  }
  function dentils(f,u,y,v,w,spacing,tint) {
    const count=Math.floor(w/spacing);
    for(let i=0;i<count;i++)block(f,u+w*((i+.5)/count-.5),y,v,.11,.17,.18,tint);
  }
  function dormer(f,u,y,v,width,height) {
    block(f,u,y+height*.41,v,width,height*.82,.82,ivory);
    block(f,u,y+height*.42,v+.417,width*.7,height*.68,.05,0x667278);
    for(const dx of [-.17,.17])block(f,u+width*dx,y+height*.42,v+.46,.042,height*.68,.054,ivory);
    band(f,u,y+height*.48,v+.46,width*.7,.055,.048,ivory);
    pediment(f,u,y+height*.83,v,width+.29,height*.25,1.02,ivory);
  }
  function hood(f,u,y,v,width,tint=ivory) {
    for(const j of [-1,1])block(f,u+j*width*.43,y*.5,v,.16,y,.24,tint);
    pediment(f,u,y,v+.05,width,.41,.46,tint);
  }
  for(const {key,front:f} of clubhouses){
    const w=f[4],h=f[5],v=.22;
    if(key==='fly'){
      photo(f,-5.51,3.36,-2.08,5.55,6.72,'fly-left');photo(f,10.62,3.38,-2.1,15.82,6.76,'fly-right');
      photo(f,0,h*.5,v,w,h,'fly-portico');
      stairs(f,0,w+.22,.07,5,.69);
      for(const u of [-2.39,-.92,.98,2.39])classicalColumn(f,u,.66,.54,6.00,.255,ivory);
      band(f,0,6.96,.29,w+.37,.58,1.04,ivory);dentils(f,0,7.25,.81,w+.40,.30,shade);
      pediment(f,0,7.28,.25,w+.82,1.18,1.28,ivory);
      band(f,-5.51,6.73,-1.91,5.68,.20,.56,ivory);band(f,10.62,6.77,-1.94,15.95,.20,.56,ivory);
      continue;
    }
    photo(f,0,h*.5,v,w,h,key);
    if(key==='owl'){
      for(const u of [-2.34,-1.79,1.49,2.04])classicalColumn(f,u,.26,.58,3.87,.235,ivory);
      stairs(f,-.15,4.9,.10,2,.28);band(f,-.15,4.40,.41,5.26,.36,1.26,ivory);
      pediment(f,-.53,h-.07,-.10,5.26,1.44,.82,ivory);
      band(f,0,h-.04,.13,w+.23,.25,.61,ivory);dentils(f,0,h-.23,.40,w,.45,shade);
    } else if(key==='fox'){
      for(const u of [-w*.47,-w*.292,w*.26,w*.474])block(f,u,h*.49,.16,.39,h*.98,.40,ivory);
      hood(f,w*.112,4.35,.33,3.42);band(f,0,h-.01,.17,w+.31,.22,.62,ivory);dentils(f,0,h-.22,.47,w,.42,shade);
      for(const u of [-w*.18,w*.045,w*.23])dormer(f,u,h+.05,-.64,1.42,1.03);
    } else if(key==='delphic'){
      // Two brick end pavilions and a separate classical entrance with a railed balcony.
      for(const u of [-w*.345,w*.345])pediment(f,u,h-.05,-.13,5.93,1.18,.95,brick);
      for(const u of [-2.96,-2.24,2.24,2.96])classicalColumn(f,u,.16,.65,3.74,.20,limestone);
      band(f,0,4.03,.42,6.83,.31,1.15,limestone);rail(f,0,4.18,.92,6.36,.73);
      for(const dy of [2.84,4.50,7.74])band(f,0,dy,.17,w+.07,.12,.45,limestone);
    } else if(key==='ad'){
      for(const u of [-w*.47,-w*.192,w*.181,w*.471]){
        block(f,u,h*.62,.17,.69,h*.56,.41,limestone);
        for(let y=h*.34;y<h*.88;y+=.82)block(f,u,y,.28,.85,.29,.32,limestone);
      }
      const ground=h*.335;
      for(const u of [-2.14,2.14])classicalColumn(f,u,.15,.50,ground-.33,.29,limestone);
      band(f,0,ground,.36,5.22,.37,1.07,limestone);rail(f,0,ground+.21,.84,4.64,.70);
      for(const y of [ground,ground+.48,h-.85,h-.40])band(f,0,y,.24,w+.23,.23,.69,limestone);
      dentils(f,0,h-.66,.53,w,.35,shade);
      // Carved A.D. cartouche above the Plympton Street side entry.
      const [x,z]=f, right=[x-f[3]*(w*.5+.13)-f[2]*14.9,z+f[2]*(w*.5+.13)-f[3]*14.9,-f[3],f[2]];
      photo(right,0,4.47,.08,2.30,.95,'ad-carving');
    } else if(key==='porcellian'){
      for(const y of [h*.333,h*.94,h*.984])band(f,0,y,.17,w+.17,.16,.47,limestone);
      dentils(f,0,h*.91,.34,w,.29,dark);
      const door=w*.395;
      for(const sign of [-1,1])block(f,door+sign*.73,1.56,.25,.13,3.12,.30,limestone);
      band(f,door,3.13,.24,1.82,.15,.37,limestone);
      band(f,-w*.104,4.59,.32,w*.72,.17,.52,ivory);
    } else if(key==='phoenix'){
      const centers=[-.350,-.123,.092,.319].map(a=>a*w);
      for(const u of centers.slice(1)){block(f,u,4.47,.30,2.05,.12,.60,dark);rail(f,u,4.51,.61,1.98,.47);}
      for(let i=0;i<4;i++)dormer(f,centers[i],h+.10,-.59,1.01,1.22);
      stairs(f,centers[0],2.8,.15,3,.46);band(f,centers[0],3.84,.36,2.77,.19,.69,ivory);
      band(f,0,h,.21,w+.26,.22,.68,shade);dentils(f,0,h-.24,.43,w,.38,shade);
    } else if(key==='spee'){
      for(const u of [-w*.106,w*.135])hood(f,u,h*.39,.33,1.91);
      stairs(f,.30,6.4,.12,3,.44);rail(f,-1.5,.46,.86,2,.55);rail(f,2.28,.46,.86,1.83,.55);
      for(const y of [h*.442,h*.83,h-.05])band(f,0,y,.17,w+.20,.13,.44,limestone);
      for(const u of [-.36,-.13,.13,.37])block(f,u*w,h*.93,.25,.67,.34,.12,ivory);
    } else if(key==='hasty'){
      const sideWidth=10.75, sx=f[0]+f[3]*w*.5-f[2]*sideWidth*.5, sz=f[1]-f[2]*w*.5-f[3]*sideWidth*.5;
      const side=[sx,sz,f[3],-f[2]];
      photo(side,0,3.83,.29,sideWidth,7.66,'hasty-side');
      put(side,gable,0,7.6,-.02,sideWidth,4.60,.36,brick);
      const door=-w*.105;
      for(const side of [-1,1])block(f,door+side*.92,1.79,.25,.20,3.58,.40,ivory);
      stairs(f,door,2.17,.18,2,.28);band(f,door,3.60,.33,2.29,.19,.57,ivory);
      band(f,0,h-.02,.20,w+.18,.26,.61,shade);dentils(f,0,h-.21,.47,w,.44,shade);
      for(const frac of [-.36,-.15,.06,.28])dormer(f,frac*w,h+.04,-.64,1.37,1.42);
    } else if(key==='bee'){
      const attic=3.18;
      put(f,gable,0,h,.08,w,attic,.44,0x823e41);
      pediment(f,0,h,.10,w+.14,attic,.43,0x823e41);
      for(const u of [-1.23,1.23]){
        block(f,u,h+1.12,.37,1.04,1.28,.14,ivory);block(f,u,h+1.12,.45,.72,1.08,.046,0x626c76);
        for(const side of [-1,1])block(f,u+side*.68,h+1.12,.44,.30,1.17,.068,ivory);
      }
      for(const u of [-w*.493,w*.493])block(f,u,h*.50,.28,.12,h,.19,ivory);
      for(const u of [-3.02,0,3.02])band(f,u,2.70,.27,1.74,.10,.30,ivory);
      stairs(f,0,1.72,.09,4,.61);rail(f,.90,.59,.48,.35,.58);
    } else if(key==='sab'){
      // Brownstone bay faces and horizontal timber cornices stand proud of
      // the brick party wall and continue through the two main stories.
      photo(f,w*.98,h*.5,-.46,w*.96,h,'sab-neighbor');
      for(const [center,width,name,depth] of [[0,w,'sab-mansard',0],[w*.98,w*.96,'sab-neighbor-roof',-.58]]){
        // A steep slate mansard returns from the top of the measured bay wall.
        // Its upper and lower edges register to the dormer rows in the city photograph.
        const geo=new T.PlaneGeometry(width,2.62);
        geo.rotateX(-.31);
        put(f,geo,center,h+1.22,-.06+depth,1,1,1,0xffffff,name);
        band(f,center,h-.04,.15+depth,width+.12,.17,.48,dark);
      }
      const bay=-w*.172;
      for(const y of [.38,4.06,7.90])band(f,bay,y,.44,w*.40,.19,.75,dark);
      for(const u of [bay-w*.176,bay+w*.176])block(f,u,4.03,.39,.15,7.75,.47,dark);
      stairs(f,w*.29,1.70,.10,3,.45);band(f,w*.30,4.04,.34,1.91,.17,.54,dark);
      band(f,0,h-.08,.23,w+.13,.22,.47,dark);
    }
  }
  for(const {geo,mat,m,c} of batches.values()){
    const instanced=new T.InstancedMesh(geo,mat,m.length);
    for(let i=0;i<m.length;i++){instanced.setMatrixAt(i,m[i]);instanced.setColorAt(i,c[i]);}
    instanced.castShadow=true;instanced.receiveShadow=true;instanced.computeBoundingSphere();root.add(instanced);
  }
  scene.add(root);return root;
}
