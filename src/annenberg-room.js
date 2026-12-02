// Dining room coordinates are local metres. The west window is at negative Z.
// The nineteenth-century description gives 164 × 60 × 80 ft; the ten-bay
// section and present-day furniture and finishes are documented in the study.
const halfWidth=9.144, halfLength=24.9936, pitch=4.9987;
const art=new URL('../assets/references/annenberg-interior/',import.meta.url);

export function buildAnnenberg(T,scene){
  const root=new T.Group();root.name='Annenberg dining room';scene.add(root);
  const loader=new T.TextureLoader(), batches=new Map();
  const cube=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(1,1,1,12);
  const ball=new T.SphereGeometry(1,12,8), ring=new T.TorusGeometry(1,.042,7,48);
  const unit=new T.Object3D(), up=new T.Vector3(0,1,0);
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.75,...extra});
  const tex=(file)=>{
    const image=loader.load(new URL(file+'.webp',art).href);image.colorSpace=T.SRGBColorSpace;
    image.anisotropy=4;return image;
  };
  const walnut=mat(0x67401e),deep=mat(0x382215),oak=mat(0xb4763e),honey=mat(0xc4965b);
  const timber=mat(0xcbab84,{map:tex('beam-grain')}),cladding=mat(0xe3d1be,{map:tex('panelling')});
  const plaster=mat(0xc59668,{side:T.DoubleSide}),slate=mat(0xc3b9bd,{map:tex('ceiling-field'),side:T.DoubleSide});
  const stencil=mat(0xc9b58c,{map:tex('stencil')});
  const brass=mat(0xcba956,{metalness:.50,roughness:.31}),lightBrass=mat(0xf4db97,{metalness:.26,roughness:.24});
  const bulb=new T.MeshBasicMaterial({color:0xfff0ce}),porcelain=mat(0xe4dabf);
  const roomFloor=mat(0xd6a163),floorLine=mat(0xa77b4e),chair=mat(0x87532b);
  const plasterDots=mat(0xa46336), gold=mat(0xd2a363);
  // A tiled timber grain and a soft patch beneath each furniture bank ground
  // the chairs in the wide illuminated room without per-chair shadow geometry.
  const boardMap=tex('wood-grain');boardMap.wrapS=boardMap.wrapT=T.RepeatWrapping;boardMap.repeat.set(26,13);
  roomFloor.map=boardMap;roomFloor.color.set(0xf7c383);
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=96;
  const ctx=shadeCanvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,6,48,48,47);
  gradient.addColorStop(0,'rgba(52,27,15,.75)');gradient.addColorStop(.58,'rgba(60,31,15,.55)');gradient.addColorStop(1,'rgba(64,34,16,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const shadeMap=new T.CanvasTexture(shadeCanvas);shadeMap.colorSpace=T.SRGBColorSpace;
  const occlusion=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false});
  const floorPatch=new T.PlaneGeometry(1,1),seatArch=new T.TorusGeometry(1,.085,6,20,Math.PI);
  const lightMat=(file)=>{const map=tex(file);return new T.MeshBasicMaterial({map,color:0xfff1df,side:T.DoubleSide})};
  const glass=Array.from({length:5},(_,i)=>lightMat('north-glass-'+(i+1)));
  const headGlass=lightMat('west-glass');
  const portraits=Array.from({length:4},(_,i)=>mat(0xf3e4d5,{map:tex('portrait-'+(i+1))}));
  const flags=[0x943d50,0x766796,0x536f83,0xac733c,0x3c695a].map(c=>mat(c));
  function instance(g,m,x,y,z,sx=1,sy=1,sz=1,rot=null){
    unit.position.set(x,y,z);unit.quaternion.identity();
    if(rot?.isQuaternion)unit.quaternion.copy(rot);else if(rot)unit.rotation.set(...rot);
    unit.scale.set(sx,sy,sz);unit.updateMatrix();
    let byMaterial=batches.get(g);if(!byMaterial)batches.set(g,byMaterial=new Map());
    let list=byMaterial.get(m);if(!list)byMaterial.set(m,list=[]);list.push(unit.matrix.clone());
  }
  const box=(m,x,y,z,w,h,d,rot)=>instance(cube,m,x,y,z,w,h,d,rot);
  const post=(m,x,y,z,r,h)=>instance(cylinder,m,x,y,z,r,h,r);
  function rod(m,a,b,w,d=w,round=false){
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),length=dir.length();
    const q=new T.Quaternion().setFromUnitVectors(up,dir.normalize());
    instance(round?cylinder:cube,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,length,d,q);
  }
  // Thick oak arch braces have an actual curved profile. Extruding a single
  // reusable section leaves the open spandrels visible when the camera moves.
  function archCurve(points,width,depth){
    const curve=new T.CubicBezierCurve(...points.map(p=>new T.Vector2(...p)));
    const left=[],right=[];
    for(let i=0;i<=20;i++){
      const t=i/20,p=curve.getPoint(t),v=curve.getTangent(t),n=new T.Vector2(-v.y,v.x).multiplyScalar(width/2);
      left.push(p.clone().add(n));right.push(p.clone().sub(n));
    }
    const shape=new T.Shape([...left,...right.reverse()]);
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.022,bevelSegments:1,steps:1});
  }
  function panel(points,uv,indices,material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);root.add(mesh);
  }
  // Photographic glass alone fills the aperture. Jambs, the sill and central
  // mullion are separate solids. The lancet profile crops away the source wall.
  function lancet(width,height){
    const half=width/2,spring=height*.68;
    const pts=[[0,height],[-half*.48,height*.89],[-half*.84,height*.8],[-half,spring],[-half,0],[half,0],[half,spring],[half*.84,height*.8],[half*.48,height*.89]];
    const poly=pts.map(([x,y])=>new T.Vector2(x,y));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(([x,y])=>[x,y,0]),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(pts.flatMap(([x,y])=>[x/width+.5,y/height]),2));
    g.setIndex(T.ShapeUtils.triangulateShape(poly,[]).flat());g.computeVertexNormals();return g;
  }
  const sideLight=lancet(3.12,4.85),westLight=lancet(7.62,9.144);
  box(roomFloor,0,-.12,0,18.34,.24,50);
  for(let i=-40;i<=40;i++){
    const x=i*.224;box(floorLine,x,.002,0,.012,.006,49.97);
    for(let k=-5;k<5;k++)box(floorLine,x+.11,.003,k*5.12+(i%4)*1.13,.214,.006,.014);
  }
  const roofRise=11.5,eave=12.89,ridge=eave+roofRise;
  for(const side of [-1,1]){
    const x=side*halfWidth,inside=x-side*.09;
    box(plaster,x,8.56,0,.32,8.82,50);
    for(const [y,h,depth] of [[.31,.58,.25],[1.11,.17,.30],[5.22,.16,.27],[6.17,.36,.36],[6.49,.15,.48],[11.84,.14,.21],[12.35,.25,.37]]){
      box(y>6.2?oak:deep,x-side*.20,y,0,depth,h,50);
    }
    for(let bay=0;bay<10;bay++){
      const z=-halfLength+(bay+.5)*pitch;
      box(cladding,inside-side*.12,3.15,z,.16,5.82,pitch-.06);
      for(let p=0;p<6;p++)box(walnut,inside-side*.206,3.12,z-pitch/2+(p+.5)*pitch/6,.018,5.65,.027);
      if(bay<9){
        const angle=-side*Math.PI/2;
        instance(sideLight,deep,x-side*.202,6.51,z,1.08,1.035,1,[0,angle,0]);
        instance(sideLight,glass[(bay+(side>0?2:0))%5],x-side*.230,6.6,z,1,1,1,[0,angle,0]);
        box(oak,x-side*.27,6.57,z,.39,.19,3.47);
        // Radial alternating voussoirs and the small dark diaper pattern
        // follow the actual polychrome masonry around each pointed arch.
        for(const end of [-1,1]){
          const arc=[[1.65,3.28],[1.47,3.88],[1.12,4.25],[.63,4.60],[0,4.99]];
          for(let j=1;j<arc.length;j++){
            const [a,b]=arc[j-1],[c,d]=arc[j];
            const point=t=>[x-side*.26,6.60+b+(d-b)*t,z+end*(a+(c-a)*t)];
            rod(oak,point(0),point(1),.15,.14);
            for(const t of [.20,.68])rod(walnut,point(t),point(t+.15),.16,.145);
          }
          box(oak,x-side*.245,8.24,z+end*1.64,.16,3.3,.14);
        }
        for(let col=0;col<9;col++)for(let row=0;row<4;row++){
          const dz=(col-4)*.49+(row%2)*.16;
          const yy=11.94-row*.37;
          if(yy<11.52&&Math.abs(dz)<1.65)continue;
          box(plasterDots,x-side*.177,yy,z+dz,.05,.061,.061,[Math.PI/4,0,0]);
        }
        box(walnut,x-side*.27,8.42,z,.095,3.64,.070);
      }
      if(bay%3===1){
        box(deep,x-side*.28,1.52,z,.13,3,1.84);box(oak,x-side*.36,1.41,z,.08,2.76,1.60);
        box(walnut,x-side*.4,1.41,z,.08,2.65,.04);box(deep,x-side*.42,3.10,z,.30,.2,2.02);
      }else{
        const w=bay%2===0?1.14:.76,h=w*1.46;
        box(brass,x-side*.295,3.20,z,.16,h+.16,w+.17);
        // The visible box face is UV-mapped on its broad side.
        box(portraits[(bay+(side>0?1:0))%4],x-side*.39,3.20,z,w,h,.055,[0,-side*Math.PI/2,0]);
      }
      if(bay%2===0){ // Busts sit on brackets along the walnut wainscot.
        box(deep,x-side*.43,2.48,z+1.50,.62,.13,.48);post(porcelain,x-side*.55,2.65,z+1.50,.16,.22);
        instance(ball,porcelain,x-side*.57,2.83,z+1.50,.19,.18,.27);
        instance(ball,porcelain,x-side*.57,3.09,z+1.50,.133,.178,.127);
        instance(ball,porcelain,x-side*.68,3.07,z+1.50,.055,.048,.044);
        post(porcelain,x-side*.56,2.92,z+1.50,.077,.13);
      }
    }
    // Ceiling fields and stenciled bands run up each slope between the purlins.
    const a=side*halfWidth;
    panel([[a,eave,-25],[0,ridge,-25],[0,ridge,25],[a,eave,25]],[[0,0],[1,0],[1,1],[0,1]],side<0?[0,1,2,0,2,3]:[2,1,0,3,2,0],slate);
    for(let j=0;j<5;j++){
      const u=(j+.2)/5;
      box(timber,a*(1-u),eave+roofRise*u-.095,0,.18,.20,50);
    }
    for(let k=0;k<=10;k++){
      const z=-25+k*pitch;
      for(const dz of [-.37,.37])rod(stencil,[a,eave-.05,z+dz],[0,ridge-.05,z+dz],.16,.20);
    }
  }
  box(deep,0,ridge-.08,0,.34,.30,50);
  const braces=[-1,1].map(s=>{
    const mirror=pts=>pts.map(([x,y])=>[s*x,y]);
    const inner=mirror([[5.68,14.51],[5.60,17.25],[3.65,19.42],[0,20.65]]);
    const outer=mirror([[9.01,6.79],[8.87,9.85],[7.97,12.95],[5.46,14.54]]);
    return [archCurve(outer,.48,.49),archCurve(inner,.47,.42),archCurve(outer,.12,.025),archCurve(inner,.11,.025)];
  });
  const quatre=new T.TorusGeometry(.48,.095,6,30);
  for(let j=0;j<=10;j++){
    const z=-halfLength+pitch*j;
    box(timber,0,19.24,z,7.6,.34,.47);
    box(oak,0,19.05,z,7.6,.075,.53);
    rod(timber,[0,20.54,z],[0,ridge-.19,z],.22,.37);
    for(const s of [-1,1]){
      const [outer,inner,outerFillet,innerFillet]=braces[s<0?0:1];
      instance(outer,timber,0,0,z-.245);
      instance(inner,timber,0,0,z-.21);
      for(const face of [-1,1]){
        instance(outerFillet,oak,0,0,z+face*.257);
        instance(innerFillet,oak,0,0,z+face*.223);
      }
      box(timber,s*8.98,7.60,z,.39,2.15,.54);
      box(oak,s*8.72,6.58,z,.50,.25,.78);
      // An octagonal drop marks the end of each horizontal hammer beam.
      post(oak,s*5.60,14.15,z,.25,.27);
      instance(ball,timber,s*5.60,13.91,z,.19,.29,.19);
      box(timber,s*7.25,14.51,z,3.64,.50,.56);box(oak,s*7.25,14.22,z,3.74,.10,.65);
      box(timber,s*5.65,16.19,z,.36,3.5,.51);
      rod(timber,[s*9.0,12.85,z],[0,ridge-.22,z],.46,.47);
      rod(timber,[s*5.65,14.58,z],[s*3.83,19.08,z],.32,.36);
      rod(timber,[s*3.73,19.28,z],[0,22.78,z],.265,.35);
      box(oak,s*8.91,6.91,z,.50,.26,.72);box(walnut,s*8.91,6.67,z,.32,.26,.46);
      // Paired lobes flank the open, trefoil-like spandrel beneath each rafter.
      for(const [u,y] of [[6.45,15.33],[6.83,15.76],[7.20,15.33]])instance(quatre,walnut,s*u,y,z,.90,.90,1);
    }
  }
  // Windowed west gallery and the facing carved east screen are different.
  for(const s of [-1,1]){
    const z=s*halfLength,front=z-s*.24;
    box(plaster,0,eave/2,z,18.29,eave,.37);box(cladding,0,3.05,front,18.2,6.1,.22);
    const shape=[[ -halfWidth,eave,z],[0,ridge,z],[halfWidth,eave,z]];
    panel(shape,[[0,0],[.5,1],[1,0]],[0,1,2],plaster);
    box(timber,0,5.62,z-s*1.70,18.12,.55,3.5);
    box(oak,0,5.41,z-s*3.37,18.13,.24,.28);
    box(timber,0,6.69,z-s*3.35,18.03,.14,.19);
    for(let i=-33;i<=33;i++)box(oak,i*.261,6.19,z-s*3.35,.067,.99,.09);
    for(let j=-3;j<=3;j++){
      const x=j*2.25;
      box(timber,x,2.62,front-s*.34,.22,5.24,.45);
      box(oak,x,4.97,front-s*.35,.51,.23,.56);
      if(j<3){
        const dx=x+1.13;
        for(const [u,v] of [[-1,-.35],[1,.35]])rod(timber,[dx+u,3.72,front-s*.36],[dx+v,4.83,front-s*.36],.18,.22);
        if(Math.abs(dx)>1.2){
          const flag=flags[(j+3+(s>0?2:0))%5];
          box(flag,dx,5.75,z-s*3.48,.66,.92,.035);box(brass,dx,6.21,z-s*3.49,.74,.045,.05);
        }
      }
    }
    if(s<0){
      instance(westLight,headGlass,0,6.66,front+.13);
      for(let i=-2;i<=2;i++)box(deep,i*1.255,9.95,front+.20,.075,6.55,.12);
      for(const side of [-1,1]){
        const curve=[[3.93,6.71],[3.93,12.67],[3.32,13.96],[2.13,15.12],[0,16.14]];
        for(let j=1;j<curve.length;j++){
          const [u,h]=curve[j-1],[uu,hh]=curve[j];
          const point=t=>[side*(u+(uu-u)*t),h+(hh-h)*t,front+.11];
          rod(oak,point(0),point(1),.22,.16);
          if(j>1)for(let k=0;k<5;k++)rod(walnut,point(k/5),point((k+.40)/5),.24,.18);
        }
      }
      for(let i=-3;i<=3;i++){
        const u=i*2.34;box(oak,u,2.44,front+.17,1.90,3.04,.16);
        box(walnut,u,2.50,front+.27,1.64,2.80,.12);
        for(const side of [-1,1]){
          rod(honey,[u+side*.82,3.46,front+.35],[u,4.01,front+.35],.075,.08);
          box(oak,u+side*.43,2.34,front+.34,.70,1.91,.08);
        }
        if(i%2===0)instance(ball,brass,u,3.10,front+.43,.18,.22,.043);
      }
    }else{
      box(cladding,0,9.01,front-.16,7.9,4.45,.30);
      for(const sign of [-1,1])rod(timber,[sign*3.88,7.0,front-.37],[sign*1.45,8.79,front-.37],.22,.25);
      box(deep,0,1.60,front-.33,2.56,3.22,.26);
      box(oak,0,1.53,front-.52,2.28,2.91,.11);
      box(timber,0,1.53,front-.60,.055,2.9,.09);
    }
  }
  // Three banks of crosswise dining tables leave two walkable longitudinal aisles.
  const obstacles=[];
  function seat(x,z,face){
    box(chair,x,.46,z,.46,.075,.43);
    for(const dx of [-.17,.17]){
      for(const dz of [-.15,.15])rod(chair,[x+dx*1.08,.02,z+dz*1.08],[x+dx,.44,z+dz],.023,.023,true);
      rod(chair,[x+dx,.46,z+face*.17],[x+dx*.96,.91,z+face*.23],.026,.026,true);
    }
    for(const dx of [-.10,0,.10])rod(chair,[x+dx,.54,z+face*.185],[x+dx,.87,z+face*.222],.012,.012,true);
    instance(seatArch,chair,x,.77,z+face*.225,.209,.165,.18);
    box(chair,x,.65,z+face*.21,.365,.044,.044);
  }
  for(let row=-7;row<=7;row++)for(const x of [-6.12,0,6.12]){
    const z=row*2.68,width=4.52;
    instance(floorPatch,occlusion,x,.011,z,width*1.33,2.95,1,[-Math.PI/2,0,0]);
    for(const side of [-1,1])instance(floorPatch,occlusion,x,.014,z+side*.49,width*1.14,1.30,1,[-Math.PI/2,0,0]);
    box(honey,x,.778,z,width,.103,.92);box(oak,x,.686,z,width-.17,.12,.73);
    for(const xx of [-1.72,1.72])for(const zz of [-.32,.32])box(walnut,x+xx,.35,z+zz,.10,.70,.10);
    for(let i=-2;i<=2;i++)for(const side of [-1,1])seat(x+i*.785,z+side*.68,side);
    obstacles.push([x,z,width/2+.12,1.00]);
  }
  // Photograph shows two parallel files of brass hoop chandeliers; the lamps
  // hang at human-readable height under very long suspension rods.
  for(let i=0;i<8;i++)for(const s of [-1,1]){
    const x=s*5.40,z=(i-3.5)*5.16,y=5.15;
    post(brass,x,12.36,z,.027,8.70);
    instance(ball,brass,x,8.05,z,.15,.24,.15);
    instance(ring,brass,x,y,z,1.15,1.15,2.6,[Math.PI/2,0,0]);
    instance(ring,lightBrass,x,y-.08,z,1.12,1.12,1.5,[Math.PI/2,0,0]);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,xx=x+Math.cos(a)*1.12,zz=z+Math.sin(a)*1.12;
      if(j%2===0)rod(brass,[x,8.04,z],[xx,y+.04,zz],.018,.018,true);
      rod(lightBrass,[xx,y+.01,zz],[xx,y+.19,zz],.038,.038,true);
      instance(ball,brass,xx,y+.22,zz,.104,.060,.104);
      instance(ball,bulb,xx,y+.27,zz,.093,.060,.093);
    }
  }
  for(const [geometry,materials] of batches)for(const [material,matrices] of materials){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length);
    for(let i=0;i<matrices.length;i++)mesh.setMatrixAt(i,matrices[i]);
    mesh.computeBoundingSphere();root.add(mesh);
  }
  scene.add(new T.HemisphereLight(0xffeee0,0x9c6c4c,1.62));
  const key=new T.DirectionalLight(0xffe9c0,1.66);key.position.set(-8,19,-12);scene.add(key);
  const fill=new T.DirectionalLight(0xc5d7fa,.85);fill.position.set(7,11,7);scene.add(fill);
  return {canStand(x,z){
    if(Math.abs(x)>halfWidth-.48||Math.abs(z)>halfLength-.68)return false;
    return !obstacles.some(([cx,cz,hw,hd])=>Math.abs(x-cx)<hw+.18 && Math.abs(z-cz)<hd+.18);
  }};
}
