// Close pedestrian details from the Harvard Library and Memorial Church exterior
// photographs listed in assets/references/yard-closeup/sources.json.
const limestone=0xd8cdb8,light=0xe0d5be,shade=0xb9ac96,deepStone=0xa99a84;
const bronze=0x78643f,glass=0x34413d,ivory=0xdad0b9;

function leafCrown(T) {
  const pos=[],index=[];
  function leaf(angle,offset,height,width) {
    const co=Math.cos(angle),si=Math.sin(angle),first=pos.length/3;
    const rows=[[0,.34,0],[.19,.78,.025],[.28,.55,.046],[.38,1,.072],[.47,.64,.10],[.60,.92,.12],[.67,.47,.15],[.81,.61,.18],[.91,.35,.20],[1,.015,.18]];
    for(const [t,spread,lift] of rows){
      for(const edge of [-1,0,1]){
        const radius=.55+offset*.14+lift+(edge===0?.052:0),side=width*spread*edge;
        pos.push(co*radius-si*side,offset+t*height-(edge===0?0:t*.027),si*radius+co*side);
      }
    }
    for(let row=0;row<rows.length-1;row++)for(let col=0;col<2;col++){
      const a=first+row*3+col;index.push(a,a+3,a+1,a+1,a+3,a+4);
    }
  }
  for(let i=0;i<10;i++){
    leaf(i*Math.PI/5,.03,.68,.164);
    leaf((i+.5)*Math.PI/5,.36,.72,.185);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();return geo;
}
function voluteCrown(T) {
  const geometries=[];
  // The corner scrolls project on all four faces of the Corinthian abacus.
  for(let face=0;face<4;face++)for(const sign of [-1,1]) {
    const a=face*Math.PI/2,points=[];
    for(let k=0;k<=35;k++){
      const t=k/35,angle=-Math.PI*.44+t*Math.PI*2.04,r=.125*(1-.66*t),u=sign*(.53+r*Math.cos(angle)),v=.655+.07*(1-t);
      points.push(new T.Vector3(u*Math.cos(a)+v*Math.sin(a),.96+r*Math.sin(angle),v*Math.cos(a)-u*Math.sin(a)));
    }
    const curve=new T.CatmullRomCurve3(points);geometries.push(new T.TubeGeometry(curve,30,.038,6,false));
  }
  const pos=[];for(const g of geometries){const a=g.toNonIndexed();pos.push(...a.attributes.position.array);a.dispose();g.dispose();}
  const combined=new T.BufferGeometry();combined.setAttribute('position',new T.Float32BufferAttribute(pos,3));combined.computeVertexNormals();return combined;
}
function steps(B,F,w,depth,h,levels,inner,jointWidth) {
  const tread=depth/levels;
  for(let i=0;i<levels;i++){
    const y=h*(i+1)/levels,v=inner+(levels-i-.5)*tread;
    B.item(F,0,y-.033,v+tread*.48,w-.04,.045,.033,shade);
    const gap=w/jointWidth;for(let j=0;j<jointWidth;j++){
      const u=-w/2+gap*(j+(i%2?.23:.71));
      B.item(F,u,y+.005,v,.014,.011,tread*.90,deepStone);
    }
  }
}
function capitalDetails(B,F) {
  const T=B.T,leaf=leafCrown(T),spiral=voluteCrown(T),ring=new T.TorusGeometry(1,.072,8,40).rotateX(Math.PI/2);
  const core=new T.LatheGeometry([[.537,0],[.551,.22],[.594,.5],[.676,.77],[.754,1.00]].map(([r,y])=>new T.Vector2(r,y)),40);
  for(let i=0;i<12;i++){
    const u=-18.85+i*37.7/11;
    B.item(F,u,17.93,.42,1,1,1,limestone,core);
    B.item(F,u,17.93,.42,1,1,1,light,leaf);
    B.item(F,u,17.91,.42,1,1,1,limestone,spiral);
    B.item(F,u,17.97,.42,.56,.52,.56,light,ring);
    B.item(F,u,18.06,.42,.566,.29,.566,shade,ring);
    B.item(F,u,5.018,.42,.824,.74,.824,light,ring);
    B.item(F,u,5.159,.42,.787,.47,.787,shade,ring);
    B.item(F,u,5.257,.42,.708,.56,.708,light,ring);
    B.item(F,u,18.99,.42,1.68,.105,1.61,light);
  }
}
function stairCheek(B,f) {
  const T=B.T,p=[],uv=[];
  const quad=(a,b,c,d,uvs)=>{
    p.push(...a,...b,...c,...a,...c,...d);uv.push(...uvs[0],...uvs[1],...uvs[2],...uvs[0],...uvs[2],...uvs[3]);
  };
  const sides=[-1,1],v0=1.57,v1=12.27,top0=5.68,top1=1.00;
  for(const x of sides){
    const xx=x*.57;
    quad([xx,.0,v0],[xx,.0,v1],[xx,top1,v1],[xx,top0,v0],[[0,0],[3.75,0],[3.75,.43],[0,2.4]]);
    quad([x*.62,top0+.08,v0],[x*.62,top1+.08,v1],[x*.62,top1+.23,v1],[x*.62,top0+.23,v0],[[0,0],[3.75,0],[3.75,.08],[0,.08]]);
  }
  quad([-.62,top0+.23,v0],[.62,top0+.23,v0],[.62,top1+.23,v1],[-.62,top1+.23,v1],[[0,0],[.45,0],[.45,3.75],[0,3.75]]);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  for(const x of [-20.94,20.94]) B.item(f,x,0,0,1,1,1,0xf5e8cf,geo,'widener-stone-cheek',true);
}
function widenerDetail(B,frame) {
  const f=frame([51.05,-312.60],[.22850861,-.97354189]);capitalDetails(B,f);stairCheek(B,f);steps(B,f,40.80,10.65,4.78,26,1.60,16);
  // Rectangular panels on the underside sit high behind the capitals.
  for(let i=0;i<11;i++){
    const u=(i-5)*3.426;
    B.item(f,u,19.06,-1.05,3.15,.11,2.02,shade);
    B.item(f,u,18.985,-1.05,2.83,.07,1.68,limestone);
  }
  for(const u of [-3.426,0,3.426]) {
    for(const sign of [-1,1]){
      B.item(f,u+sign*1.28,7.37,-2.153,.135,5.12,.24,limestone);
      B.item(f,u+sign*1.405,7.37,-2.228,.115,5.21,.145,shade);
      B.item(f,u+sign*.17,6.15,-2.085,.049,.39,.095,bronze);
    }
    B.item(f,u,9.94,-2.15,2.93,.17,.31,light);
    B.item(f,u,9.79,-2.10,2.56,.094,.26,shade);
    B.item(f,u,4.82,-2.02,2.53,.12,.52,deepStone);
  }
  for(let i=-5;i<=5;i++){
    const u=i*3.426;
    // The deep vertical sash and meeting rails cast narrow shadows on the
    // rectified glazing in the existing gallery wall.
    B.item(f,u,15.21,-2.217,.052,5.10,.10,0x514b3d);
    for(const y of [13.99,15.10,16.51])B.item(f,u,y,-2.215,1.70,.063,.095,0x514b3d);
  }
}
function archPath(T,x,y,r,spring) {
  const blank=new T.Path();blank.moveTo(x-r,y);blank.lineTo(x-r,spring);
  blank.absarc(x,spring,r,Math.PI,0,true);blank.lineTo(x+r,y);blank.closePath();return blank;
}
function upperArch(T,r,thickness,depth) {
  const s=new T.Shape();s.moveTo(-r-thickness,0);s.absarc(0,0,r+thickness,Math.PI,0,true);
  s.lineTo(r,0);s.absarc(0,0,r,0,Math.PI,false);s.closePath();
  return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:24});
}
function naveScreen(T,openings){
  const s=new T.Shape();s.moveTo(-8.25,1.1);s.lineTo(8.25,1.1);s.lineTo(8.25,12.06);s.lineTo(-8.25,12.06);s.closePath();
  for(const o of openings)s.holes.push(archPath(T,o.u,o.bottom,o.r,o.spring));
  const geo=new T.ExtrudeGeometry(s,{depth:.30,bevelEnabled:false,curveSegments:28});
  const p=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/10,p.getY(i)/10);return geo;
}
function fan(B,f,u,y,r,v,center,door=false) {
  const T=B.T,half=new T.Shape();half.moveTo(-r,0);half.absarc(0,0,r,Math.PI,0,true);half.closePath();
  const geo=new T.ShapeGeometry(half,30),points=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<points.count;i++)uv.setXY(i,.5+points.getX(i)/(2*r),points.getY(i)/r);
  B.item(f,u,y,v,1,1,1,door?0xffffff:glass,geo,door?'church-fan-glass':undefined);
  for(let i=1;i<8;i++){
    const a=i*Math.PI/8;
    B.line(f,u+center*Math.cos(a),y+center*Math.sin(a),v+.041,u+r*Math.cos(a),y+r*Math.sin(a),v+.041,.036,.046,ivory);
  }
  B.item(f,u,y,v+.031,1,1,1,ivory,upperArch(T,center,.034,.047));
}
function churchDetail(B,frame) {
  const f=frame([73,-412.25],[-.22800877,.97365908]),T=B.T;
  const openings=[{u:0,bottom:1.47,spring:5.41,r:1.20},...[-4.55,4.55].map(u=>({u,bottom:2.64,spring:5.78,r:.82}))];
  B.item(f,0,0,-4.017,1,1,1,0xe3c5b7,naveScreen(T,openings),'textures/brick',true);
  for(const {u,bottom,spring,r} of openings){
    const front=-3.674,back=-3.935,isDoor=u===0,trim=isDoor?.19:.095;
    B.item(f,u,spring,front-.19,1,1,1,limestone,upperArch(T,r,trim,.23));
    for(const sign of [-1,1]){
      B.item(f,u+sign*(r+trim/2),(spring+bottom)/2,front-.075,trim,spring-bottom,.25,limestone);
      B.item(f,u+sign*(r-.032),(spring+bottom)/2,front-.12,.064,spring-bottom,.15,shade);
    }
    fan(B,f,u,spring,r,back,isDoor?.25:.15,isDoor);
    if(isDoor){
      B.picture(f,u,(bottom+spring)/2,back,r*2,spring-bottom,'church-blue-door');
      B.item(f,u,spring-.028,front-.033,r*2+.37,.13,.26,ivory);
      for(const sign of [-1,1]){
        const x=u+sign*.60;
        for(const [y,h] of [[2.28,1.11],[3.23,.39],[4.04,1.02],[4.98,.40]])for(const du of [-.365,0,.365]) {
          B.item(f,x+du,y+h/2,back+.014,.274,.022,.022,0x78969a);
          B.item(f,x+du-.137,y,back+.014,.019,h,.022,0x74909a);
        }
        B.item(f,u+sign*.16,2.96,back+.050,.044,.044,.06,bronze,B.ornament);
        B.item(f,u+sign*.20,2.953,back+.087,.107,.019,.026,bronze);
        B.item(f,u+sign*(r+.22),(spring+bottom)/2,front-.013,.39,spring-bottom,.24,limestone);
        B.item(f,u+sign*(r+.22),spring-.013,front+.061,.52,.15,.31,ivory);
      }
      B.item(f,0,spring,front-.06,1,1,1,limestone,upperArch(T,r+.15,.24,.16));
      B.item(f,0,spring,front+.08,1,1,1,ivory,upperArch(T,r+.37,.055,.075));
      B.item(f,0,6.87,front-.012,.34,.31,.29,light);B.item(f,0,7.10,front-.03,.47,.12,.31,ivory);
    }else{
      B.picture(f,u,(bottom+spring)/2,back,r*2,spring-bottom,'church-sash');
      for(const frac of [-.50,0,.50])B.item(f,u+frac*r,(bottom+spring)/2,back+.054,.038,spring-bottom,.079,ivory);
      for(let j=1;j<6;j++)B.item(f,u,bottom+(spring-bottom)*j/6,back+.06,r*2,j===3?.087:.041,.085,ivory);
      B.item(f,u,bottom-.078,front+.026,r*2+.36,.155,.36,ivory);
    }
  }
  B.item(f,0,8.72,-3.640,2.74,1.19,.16,limestone);B.picture(f,0,8.72,-3.546,2.55,1.06,'church-memorial-tablet');
  // Visible in the architect's low-angle view, three square ceiling coffers
  // run across the porch and align with the spaces between the columns.
  for(const u of [-4.25,0,4.25]){
    B.item(f,u,12.065,-2.17,3.47,.17,2.61,shade);
    B.item(f,u,11.965,-2.17,3.12,.085,2.23,ivory);
    B.item(f,u,11.907,-2.17,2.67,.053,1.76,0xbcb098);
    B.item(f,u,11.869,-2.17,2.30,.041,1.43,light);
  }
  steps(B,f,17.40,4.0,1.46,9,.52,9);
}
export function addYardCloseup(builder,frame,ids) {
  if(ids.has('318-24'))widenerDetail(builder,frame);
  if(ids.has('318-13'))churchDetail(builder,frame);
}

// A shallow relief over each of Holden's two blue pediments follows the actual
// pale armorial carving. The blue field stays on the measured gable surface.
export function addHoldenSculpture(T,group,ids) {
  if(!ids.has('318-3'))return;
  const loader=new T.TextureLoader(),tex=name=>loader.load(new URL('../assets/monuments/holden-heraldry'+name+'.webp',import.meta.url).href);
  const map=tex('');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const relief=tex('-relief'),mask=tex('-mask');
  const material=new T.MeshStandardMaterial({map,alphaMap:mask,alphaTest:.32,displacementMap:relief,displacementScale:.143,roughness:.90,side:T.DoubleSide});
  const height=10.8*(.934-.707),width=11.28*(.777-.245);
  const mesh=new T.PlaneGeometry(width,height,106,43);
  for(const [x,z,nx,nz] of [[-84.8845,-473.2619,.975944,.218022],[-100.4182,-476.5637,-.975945,-.218017]]) {
    const plaque=new T.Mesh(mesh,material);plaque.name='Holden Chapel armorial relief';
    plaque.position.set(x+nx*.091,10.8*(.934+.707)*.5,z+nz*.091);plaque.rotation.y=Math.atan2(nx,nz);
    plaque.castShadow=true;plaque.receiveShadow=true;group.add(plaque);
  }
}
