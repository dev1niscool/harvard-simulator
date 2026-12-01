import {addPorticoBell} from './portico-bell.js';
import {addYardCloseup,addHoldenSculpture} from './yard-closeup.js';
// Principal elevations of Widener Library and Memorial Church, in the simulator's
// unchanged Cambridge meter grid. Photo sources and adaptations are recorded
// in assets/references/yard-monuments/sources.json.
const northEast = [.97355,.22845];
const southEast = [-.22845,.97355];
const churchPeak = [74.731,-421.567];
const stone = 0xd2c7b4, lightStone = 0xe6dbca, ivory = 0xe8e4d7;

function frame(center,normal) {
  const length=Math.hypot(...normal),nx=normal[0]/length,nz=normal[1]/length;
  return {nx,nz,yaw:Math.atan2(nx,nz),p:(u,y,v)=>[center[0]+nz*u+nx*v,y,center[1]-nx*u+nz*v]};
}

function builder(T) {
  const root=new T.Group(),batches=new Map(),maps=new Map(),loader=new T.TextureLoader();
  const box=new T.BoxGeometry(),flat=new T.PlaneGeometry(),round=new T.CylinderGeometry(1,1,1,14);
  const spike=new T.ConeGeometry(1,1,4),ornament=new T.SphereGeometry(1,8,6);
  const obj=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0);
  function batch(geometry,texture,wrap=false) {
    const key=geometry.uuid+(texture||'');
    if(!batches.has(key)) {
      let map=null;
      if(texture) {
        if(!maps.has(texture)) {
          const path=texture.includes('/') ? '../assets/'+texture+'.webp' : '../assets/monuments/'+texture+'.webp';
          const loaded=loader.load(new URL(path,import.meta.url).href);
          loaded.colorSpace=T.SRGBColorSpace;loaded.anisotropy=4;
          if(wrap){loaded.wrapS=loaded.wrapT=T.RepeatWrapping;loaded.repeat.set(3,1);}
          maps.set(texture,loaded);
        }
        map=maps.get(texture);
      }
      const material=new T.MeshLambertMaterial({map,side:T.DoubleSide});
      batches.set(key,{geometry,material,matrices:[],colors:[]});
    }
    return batches.get(key);
  }
  function emit(geometry,texture,tint,wrap) {
    obj.updateMatrix();const b=batch(geometry,texture,wrap);b.matrices.push(obj.matrix.clone());b.colors.push(color.setHex(tint).clone());
  }
  function item(f,u,y,v,w,h,d,tint,geo=box,texture,wrap) {
    obj.position.fromArray(f.p(u,y,v));obj.rotation.set(0,f.yaw,0);
    obj.scale.set(w,h,d);emit(geo,texture,tint,wrap);
  }
  function line(f,u1,y1,v1,u2,y2,v2,w,d,tint) {
    const a=new T.Vector3(...f.p(u1,y1,v1)), b=new T.Vector3(...f.p(u2,y2,v2));
    obj.position.addVectors(a,b).multiplyScalar(.5);
    const direction=b.sub(a),length=direction.length();if(length<.001)return;
    obj.quaternion.setFromUnitVectors(up,direction.divideScalar(length));obj.scale.set(w,length,d);emit(box,null,tint);
  }
  function picture(f,u,y,v,w,h,texture,tint=0xffffff) {item(f,u,y,v,w,h,1,tint,flat,texture);}
  function finish() {
    for(const {geometry,material,matrices,colors} of batches.values()) {
      const m=new T.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((mat,i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,colors[i]);});
      m.computeBoundingSphere();m.castShadow=true;m.receiveShadow=true;root.add(m);
    }
    return root;
  }
  return {item,line,picture,round,spike,ornament,flat,box,root,finish};
}

function sash(B,f,u,y,v,w,h) {
  B.item(f,u,y,v,w+.19,h+.19,.14,stone);
  B.picture(f,u,y,v+.082,w,h,'widener-sash',0xf6fcfa);
  B.item(f,u,y-h/2-.08,v+.06,w+.35,.14,.25,lightStone);
}

function addWidener(B) {
  const north=frame([51.05,-312.60],[.22845,-.97355]);
  // A recessed brick wall stands behind the actual free-standing north columns.
  B.item(north,0,11.92,-2.47,40.68,14.26,.12,0xc2b6ab,B.box,'textures/brick',true);
  B.item(north,0,11.86,-2.35,40.68,.30,.20,stone);
  B.item(north,0,12.05,-2.33,40.66,.09,.28,lightStone);
  for(let i=-5;i<=5;i++) {
    const u=i*3.426;
    sash(B,north,u,15.21,-2.36,1.75,5.22);
    if(Math.abs(i)<2) {
      B.item(north,u,7.415,-2.33,2.93,5.25,.18,lightStone);
      B.picture(north,u,7.415,-2.222,2.80,5.18,'widener-door');
      if(i) B.item(north,u,10.0,-2.17,.50,.55,.11,stone,B.ornament);
    } else sash(B,north,u,7.62,-2.36,1.47,4.16);
  }
  B.item(north,0,10.92,-2.23,3.34,1.17,.24,lightStone);
  B.picture(north,0,10.92,-2.10,3.17,1.06,'widener-relief');
  // The raised attic behind the horizontal inscription has a blank central
  // tablet. Its long flat upper edge is conspicuous from the theatre.
  B.item(north,0,22.04,-2.20,40.8,1.45,.42,0xbdb09b);
  B.item(north,0,22.83,-2.17,41.15,.20,.59,lightStone);
  B.item(north,0,21.35,-2.14,41.03,.16,.48,stone);
  // The two long lateral courts show tall attached columns against brick
  // between the projecting end pavilions in the 1915 photographs.
  for(const side of [
    {p:[12.20,-279.15],n:[-.974,-.227]},
    {p:[70.90,-265.25],n:[.974,.226]},
    {p:[32.50,-233.50],n:southEast},
  ]) {
    const f=frame(side.p,side.n),south=side.p[1]>-240;
    const v=south?-1.44:.86,span=south?43.4:42.6,count=south?11:12;
    B.item(f,0,10.22,v,span,15.03,.32,0xa59788,B.box,'textures/brick',true);
    B.item(f,0,2.12,v+.04,span,.36,.54,stone);
    B.item(f,0,3.16,v+.07,span,1.79,.55,0xbfb6a8);
    B.item(f,0,4.19,v+.12,span+.30,.27,.78,lightStone);
    for(let i=0;i<count;i++) {
      const u=span*((i+.44)/(count-.12)-.5);
      B.item(f,u,4.40,v+.17,1.10,.20,1.05,stone);
      B.item(f,u,4.60,v+.20,.53,.20,.53,lightStone,B.round);
      B.item(f,u,10.94,v+.21,.45,12.48,.45,stone,B.round);
      B.item(f,u,17.26,v+.22,.56,.28,.56,lightStone,B.round);
      B.item(f,u,17.48,v+.24,1.15,.24,.98,lightStone);
      if(i<count-1) {
        const mid=u+span/(count-.12)/2;
        sash(B,f,mid,10.82,v+.21,1.52,11.22);
        for(const y of [7.35,10.65,14.1])B.item(f,mid,y,v+.32,1.62,.105,.1,0x7c7065);
        B.item(f,mid,2.91,v+.35,1.25,1.40,.08,0x423f38);
      }
    }
    B.item(f,0,17.78,v+.09,span+.53,.44,1.01,stone);
    B.item(f,0,18.14,v+.07,span+.88,.30,1.23,lightStone);
    for(let i=0;i<47;i++)B.item(f,span*((i+.5)/47-.5),18.36,v+.50,.23,.19,.27,stone);
    B.item(f,0,18.60,v+.13,span+1.0,.36,1.30,lightStone);
  }
}

function archedOpening(B,f,u,y,v,w,h,trim,face,grille) {
  const r=w/2, spring=y+h-r;
  B.item(f,u,(y+spring)/2,v,w,spring-y,.11,face);
  const segments=14;
  for(let i=0;i<segments;i++){
    const a=Math.PI*i/segments,b=Math.PI*(i+1)/segments;
    const minX=Math.min(Math.cos(a),Math.cos(b))*r, maxX=Math.max(Math.cos(a),Math.cos(b))*r;
    const top=spring+Math.sin((a+b)/2)*r;
    B.item(f,u+(minX+maxX)/2,(spring+top)/2,v,maxX-minX+.015,Math.max(.01,top-spring),.11,face);
    B.line(f,u+Math.cos(a)*r,spring+Math.sin(a)*r,v+.09,u+Math.cos(b)*r,spring+Math.sin(b)*r,v+.09,.115,.12,trim);
  }
  for(const x of [-r,r])B.item(f,u+x,(y+spring)/2,v+.09,.13,spring-y,.14,trim);
  B.item(f,u,y-.07,v+.08,w+.27,.18,.26,trim);
  if(grille) {
    for(const frac of [-.66,-.33,0,.33,.66]){
      const du=r*frac,top=spring+Math.sqrt(r*r-du*du);
      B.item(f,u+du,(y+top)/2,v+.093,.050,top-y,.065,trim);
    }
    for(let yy=y+.41;yy<y+h-.06;yy+=.43){
      const half=yy<=spring?r:Math.sqrt(Math.max(0,r*r-(yy-spring)**2));
      B.item(f,u,yy,v+.099,2*half,.056,.075,trim);
    }
  }
}

function addChurch(B) {
  const portico=frame([73,-412.25],southEast);
  // Timber field and molded raking cornice of the four-column portico.
  for(let i=0;i<17;i++) {
    const y=13.57+i*.20,half=7.73*(1-(y-13.53)/3.93);
    if(half>.1)B.item(portico,0,y,.453,half*2,.022,.045,0xbcb8ac);
  }
  for(const side of [-1,1]) {
    B.line(portico,side*8.69,13.20,.48,0,17.70,.48,.28,.29,ivory);
    B.line(portico,side*8.2,13.45,.50,0,17.69,.50,.11,.22,0xbab6a9);
  }
  B.item(portico,0,12.91,.54,17.5,.19,.44,ivory);
  for(let i=0;i<15;i++){
    const u=(i-7)*1.12;
    B.item(portico,u,12.50,.36,.35,.45,.22,0xc4c1b4);
    for(const du of [-.09,.09]) B.item(portico,u+du,12.50,.48,.032,.39,.034,0x999284);
  }
  for(let i=0;i<3;i++){
    const u=(i-1)*4.24;
    // Cloth hangs between the column axes. A shallow wave catches light on
    // each fold while preserving the photographed fabric and shield patterns.
    const cloth=new B.T.PlaneGeometry(2.76,5.14,14,8);
    const pos=cloth.attributes.position;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j);
      pos.setZ(j,.11*Math.sin(x*6+i*.7)+.06*Math.sin(y*.72+x*2));
    }
    cloth.computeVertexNormals();
    B.item(portico,u,9.10,-.59,1,1,1,0xffffff,cloth,'church-banner-'+i);
    B.item(portico,u,11.75,-.57,3.07,.075,.09,0x695c42);
  }
  for(let i=0;i<4;i++) {
    const angle=Math.atan2(southEast[0],southEast[1])+Math.PI*i/2;
    const f=frame(churchPeak,[Math.sin(angle),Math.cos(angle)]);
    archedOpening(B,f,0,22.47,4.66,2.21,4.98,ivory,0x414541,true);
    B.item(f,0,29.58,4.28,9.66,.24,.90,0xcac5b9);
    for(let k=0;k<14;k++)B.item(f,(k-6.5)*.655,29.24,4.50,.23,.16,.27,ivory);
    // White balustrade at the shoulder, with tall corner pinnacles.
    B.item(f,0,30.13,4.11,8.95,.14,.24,ivory);
    B.item(f,0,30.95,4.11,8.95,.17,.25,ivory);
    for(let k=0;k<20;k++)B.item(f,(k-9.5)*.399,30.55,4.11,.13,.72,.15,ivory);
    B.item(f,3.91,31.1,3.91,.66,.65,.66,ivory);
    B.item(f,3.91,32.93,3.91,.47,3.21,.47,lightStone,B.spike);
    // Square first stage with a glazed arched sash and tall corner pilasters.
    B.item(f,0,34.13,3.12,6.23,6.55,.22,ivory);
    archedOpening(B,f,0,31.75,3.27,2.08,4.52,lightStone,0x4a4b44,true);
    for(const u of [-2.55,2.55])B.item(f,u,34.13,3.30,.43,6.37,.21,lightStone);
    B.item(f,0,37.55,3.10,6.80,.23,.72,lightStone);
    B.item(f,0,38.44,3.00,6.70,.21,.64,ivory);
    // Upper lantern has square openings and triangular cornices below the spire.
    B.item(f,0,41.78,2.31,4.84,5.64,.21,ivory);
    archedOpening(B,f,0,39.75,2.45,1.55,3.55,lightStone,0x474944,false);
    for(const u of [-1.99,1.99]) B.item(f,u,41.82,2.50,.28,5.57,.19,lightStone);
    B.item(f,0,44.73,2.35,5.05,.26,.48,ivory);
    B.line(f,-2.57,44.80,2.54,0,45.94,2.54,.20,.24,ivory);
    B.line(f,0,45.94,2.54,2.57,44.80,2.54,.20,.24,ivory);
    B.item(f,2.16,45.0,2.16,.16,.54,.16,ivory,B.ornament);
  }
  const pole=frame(churchPeak,southEast);
  B.item(pole,0,57.63,0,.19,.23,.19,0xb69755,B.ornament);
  B.line(pole,-.39,58.01,0,.42,58.22,0,.072,.082,0xb4944d);
}

export function addYardMonuments(THREE,scene,world) {
  const B=builder(THREE);B.T=THREE;
  const ids=new Set((world.buildings||[]).map(building=>building.id));
  if(ids.has('318-24'))addWidener(B);
  if(ids.has('318-13'))addChurch(B);
  addYardCloseup(B,frame,ids);
  const group=B.finish();
  if(ids.has('318-13'))addPorticoBell(THREE,group,frame([73,-412.25],southEast));
  addHoldenSculpture(THREE,group,ids);group.name='Yard landmark architectural details';scene.add(group);return group;
}
