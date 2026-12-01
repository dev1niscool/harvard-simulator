// Coordinates are Cambridge survey metres. Material crops, observed details and
// dated viewpoints are listed in assets/references/yard-arrival/sources.json.
const oldYardWays=new Set([
  1159727330,1159727331,1226981882,1226981883,1226981884,1226981885,
  1226981886,1226981887,1226981888,1226981889,1226981890,1226981891,
  1226981892,1226981893,1226981894,1226981895,1226981896,1228009033,
  1228009034,1228009035,1229539697,1229539699,1229539700,1229539701,
  1229539702,1229539703,1229539704,1229539714,1229906196,1231115483,
  1231115484,1255040574
]);
export const isOldYardLawn=patch=>oldYardWays.has(patch.way);
export const isTheatreLawn=patch=>patch.way>=1228009002&&patch.way<=1228009028;

function inside(x,z,ring) {
  let covered=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))covered=!covered;
  }
  return covered;
}

function surfaceBuilder(T) {
  const positions=[],colors=[],uvs=[], indices=[];
  const color=new T.Color();
  function quad(a,b,c,d,tint=0xffffff,uv=[[0,0],[1,0],[1,1],[0,1]]){
    const n=positions.length/3;color.setHex(tint);
    for(const [i,p] of [a,b,c,d].entries()){
      positions.push(...p);colors.push(color.r,color.g,color.b);uvs.push(...uv[i]);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function finish(name,group,texture,options={}){
    if(!indices.length)return;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:texture||null});
    const mesh=new T.Mesh(geometry,mat);mesh.name=name;mesh.receiveShadow=true;
    mesh.castShadow=!!options.shadow;mesh.userData.playerSolid=!!options.solid;
    group.add(mesh);return mesh;
  }
  return {quad,finish};
}

function outlineLawns(T,group,patches,texture) {
  const strip=surfaceBuilder(T);
  for(const {ring} of patches){
    const signed=ring.reduce((area,a,i)=>{const b=ring[(i+1)%ring.length];return area+a[0]*b[1]-b[0]*a[1]},0);
    // Miter adjacent segments to keep the continuous border closed at junctions.
    const offsets=ring.map((p,i)=>{
      const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];
      const edge=(a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],len=Math.hypot(x,z)||1;return [z/len,-x/len]};
      const n=edge(a,p),m=edge(p,b),den=Math.max(.50,1+n[0]*m[0]+n[1]*m[1]);
      const width=.104*(signed>0?1:-1);
      return [p[0]+width*(n[0]+m[0])/den,p[1]+width*(n[1]+m[1])/den];
    });
    let u=0;
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length,a=ring[i],b=ring[j],c=offsets[j],d=offsets[i];
      const u1=u+Math.hypot(b[0]-a[0],b[1]-a[1])/1.63;
      const at=(p,y)=>[p[0],y,p[1]];
      strip.quad(at(d,.131),at(c,.131),at(b,.131),at(a,.131),0xffffff,[[u,0],[u1,0],[u1,1],[u,1]]);
      strip.quad(at(d,.101),at(c,.101),at(c,.131),at(d,.131),0xb2a6a2,[[u,.07],[u1,.07],[u1,.32],[u,.32]]);
      u=u1;
    }
  }
  strip.finish('Yard path brick edging',group,texture('yard-brick-edge',true));
}

function treeBeds(T,group,world,patches,texture) {
  const soil=surfaceBuilder(T),border=surfaceBuilder(T);
  for(const [index,[x,z]] of world.trees.entries()){
    if(x< -115||x>126||z< -492||z> -285)continue;
    const diameter=world.treeData?.[index]?.diameter||0;
    if(diameter>16||!patches.some(p=>inside(x,z,p.ring)))continue;
    const r=Math.min(1.02,.69+.012*diameter);
    const circle=[];
    for(let i=0;i<14;i++){
      const a=i*2*Math.PI/14,noise=.96+.055*Math.sin(a*3+index)+.042*Math.cos(a*5+index);
      circle.push([x+Math.cos(a)*r*noise,z+Math.sin(a)*r*noise*.86]);
    }
    const at=(v,y)=>[v[0],y,v[1]];
    const uv=p=>[(p[0]-x)/.9+.5,(p[1]-z)/.9+.5];
    for(let i=0;i<circle.length;i++){
      const a=circle[i],b=circle[(i+1)%circle.length],m=[x,z];
      // Leave room for the real turf lip around the little tree pit.
      soil.quad(at(m,.108),at(a,.109),at(b,.109),at(m,.108),0xc3ad8e,[uv(m),uv(a),uv(b),uv(m)]);
      const narrow=p=>[x+(p[0]-x)*.96,z+(p[1]-z)*.96];
      border.quad(at(narrow(a),.110),at(narrow(b),.110),at(b,.123),at(a,.123),0x615843);
    }
  }
  soil.finish('Old and New Yard tree beds',group,texture('soil',true));border.finish('Tree bed turf margins',group);
}

// Merge parts once per seat type. Three instancing batches carry every paint
// colour and orientation, including a few small round tables between chairs.
function makeSeat(T,low) {
  const positions=[],normals=[];
  function add(geometry){
    const src=geometry.index?geometry.toNonIndexed():geometry;
    positions.push(...src.attributes.position.array);normals.push(...src.attributes.normal.array);
    if(src!==geometry)src.dispose();geometry.dispose();
  }
  function tube(points,radius=.014) {
    const vectors=points.map(p=>new T.Vector3(...p));
    const path=new T.CatmullRomCurve3(vectors,false,'centripetal');
    add(new T.TubeGeometry(path,Math.max(2,(points.length-1)*3),radius,6,false));
  }
  function slat(path,thickness=.014){
    const geo=surfaceBuilder(T),steps=8;
    for(let i=0;i<steps;i++){
      const a=i/steps,b=(i+1)/steps,p=path(a),q=path(b);
      const lower=v=>[v[0],v[1]-thickness,v[2]];
      geo.quad(p[0],p[1],q[1],q[0]);geo.quad(lower(p[0]),lower(q[0]),lower(q[1]),lower(p[1]));
      geo.quad(p[0],q[0],lower(q[0]),lower(p[0]));geo.quad(q[1],p[1],lower(p[1]),lower(q[1]));
    }
    const temp=new T.Group();const part=geo.finish('slat',temp);add(part.geometry);part.material.dispose();
  }
  const w=low?.285:.226,front=low?.32:.218,back=low?-.238:-.176;
  const frontY=low?.365:.456,rearY=low?.292:.434,topY=low?.706:.864,topZ=low?-.445:-.248;
  for(const side of [-1,1]){
    const x=side*w;
    tube([[x+side*.032,.113,front+.041],[x,.103+frontY-.043,front],[x,.103+frontY,front-.032],
          [x,.103+rearY,back+.034],[x,.103+rearY-.039,back],[x+side*.027,.112,back-.042]]);
    tube([[x,.103+rearY,back+.015],[x,.103+rearY+.075,back-.022],[x,.103+topY,topZ]]);
    if(low){
      tube([[x,.103+frontY,front-.09],[x+side*.016,.103+.53,front-.080],[x+side*.016,.103+.555,front-.115],
        [x+side*.015,.103+.565,back-.025],[x,.103+.55,back-.093]],.0135);
      slat(t=>{const z=back-.024+(front-.115-back+.024)*t,y=.665-.012*t;return [[x-.026,y,z],[x+.026,y,z]]},.009);
    }
  }
  for(let i=0,count=low?5:4;i<count;i++){
    const t=i/(count-1),z=back+.064+(front-back-.122)*t,y=.103+rearY+(frontY-rearY)*t+.010;
    const dz=low?.044:.045;
    slat(t=>{const k=2*t-1,sag=.013*(1-k*k);return [[k*w,y-sag,z-dz],[k*w,y-sag,z+dz]]});
  }
  const rowCount=low?3:2;
  for(let i=0;i<rowCount;i++){
    const t=low?.45+i*.21:.69+i*.226,z=back+(topZ-back)*t,y=.103+rearY+(topY-rearY)*t;
    const dy=low?.042:.041,dz=(topZ-back)/(topY-rearY)*dy;
    slat(t=>{const k=2*t-1,curve=.037*k*k;return [[k*w,y+dy,z+dz+curve],[k*w,y-dy,z-dz+curve]]},.011);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.computeBoundingSphere();return geometry;
}

function paintSeats(T,group,world,patches){
  const palette=[0xdc486a,0xadc229,0xf6ba36,0xd45630,0x477ba8,0xa5ba96,0x627f64,0xc43642,0xcfcfba];
  const chairs=[[],[]],tables=[],centres=[];
  // Each group lies on the lawn framed by Matthews, Grays and Weld in the
  // project photograph. Portable seating has no permanent surveyed coordinates.
  const clusters=[[-47,-350,6,2.0,55],[-55,-351,5,1.6,138],[-49,-356,5,1.8,21],
    [-60,-348,4,1.7,17],[-62,-340,4,1.9,88],[-68,-338,5,1.65,50],
    [-51,-366,5,1.85,9],[-40,-334,4,1.58,167],[-36,-326,5,1.66,15],[-48,-373,3,1.75,71]];
  const pose=new T.Object3D();
  for(const [idx,[cx,cz,n,r,angle]] of clusters.entries()){
    const valid=(x,z)=>patches.some(p=>inside(x,z,p.ring)&&[[.35,.35],[-.35,-.35]].every(([dx,dz])=>inside(x+dx,z+dz,p.ring)));
    if(!valid(cx,cz))continue;
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n+angle*.0174533+Math.sin(idx*5+i*2.1)*.13;
      const dist=r+.29*Math.cos(idx*33+i*1.7),x=cx+dist*Math.sin(a),z=cz+dist*Math.cos(a);
      if(!valid(x,z)||world.trees.some(([tx,tz])=>(x-tx)**2+(z-tz)**2<.95**2))continue;
      if(centres.some(([ox,oz])=>Math.hypot(ox-x,oz-z)<.85))continue;
      centres.push([x,z]);
      const kind=(idx+i)%3===0?1:0;
      pose.position.set(x,0,z);pose.rotation.set(0,a+Math.PI+Math.sin(i*7+idx)*.40,0);
      pose.scale.set(1,1,1);pose.updateMatrix();
      chairs[kind].push([pose.matrix.clone(),palette[(i*3+idx*2+i%2)%palette.length]]);
    }
    if(idx===0||idx===3||idx===7)tables.push([cx,cz]);
  }
  const paint=new T.MeshStandardMaterial({roughness:.55,metalness:.30,side:T.DoubleSide});
  for(const [i,items] of chairs.entries()){
    const mesh=new T.InstancedMesh(makeSeat(T,i===1),paint,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
    mesh.name=i?'Old Yard low armchairs':'Old Yard slatted side chairs';mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  const blocks=[];
  const proxy=new T.Object3D();
  for(const [kind,items] of chairs.entries()){
    const low=kind===1,w=low?.56:.45,y=low?.43:.55;
    for(const [matrix] of items){
      proxy.position.set(0,y,low?.026:.01);proxy.rotation.set(0,0,0);proxy.scale.set(w,.041,low?.52:.40);proxy.updateMatrix();
      blocks.push(matrix.clone().multiply(proxy.matrix));
      proxy.position.set(0,low?.63:.756,low?-.32:-.22);proxy.rotation.set(low?-.38:-.10,0,0);
      proxy.scale.set(w,low?.27:.37,.031);proxy.updateMatrix();blocks.push(matrix.clone().multiply(proxy.matrix));
    }
  }
  const bodies=new T.InstancedMesh(new T.BoxGeometry(),paint,blocks.length);
  blocks.forEach((m,i)=>bodies.setMatrixAt(i,m));bodies.name='Old Yard chair seats and backs';
  bodies.visible=false;bodies.userData.playerSolid=true;group.add(bodies);
  const bucket=surfaceBuilder(T);
  for(const [x,z] of tables){
    const point=(a,r,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10,b=(j+1)*Math.PI/10;
      for(const [lo,hi,r1,r2,color] of [[.115,.134,.163,.163,0x737976],[.134,.749,.033,.033,0x9ba39b],[.749,.775,.34,.34,0xb0b9ae]])
        bucket.quad(point(a,r1,lo),point(b,r1,lo),point(b,r2,hi),point(a,r2,hi),color);
      bucket.quad([x,.775,z],point(a,.34,.775),point(b,.34,.775),[x,.775,z],0xd0d4c8);
      bucket.quad([x,.134,z],point(a,.163,.134),point(b,.163,.134),[x,.134,z],0x868379);
    }
  }
  bucket.finish('Old Yard cafe tables',group,null,{shadow:true});
}

const churchPoint=(u,y,v)=>[73+.97365908*u-.22800877*v,y,-412.25+.22800877*u+.97365908*v];
function churchPorch(T,group,texture){
  const stone=surfaceBuilder(T),walls=surfaceBuilder(T),metal=surfaceBuilder(T),notice=surfaceBuilder(T);
  const p=churchPoint;
  const iron=0x303532,cap=0xb9b4a6;
  function top(u1,u2,v1,v2,y1,y2){
    stone.quad(p(u1,y1,v1),p(u1,y2,v2),p(u2,y2,v2),p(u2,y1,v1),0xcac4b5);
  }
  function side(u1,v1,y1,u2,v2,y2){
    const len=Math.hypot(u2-u1,v2-v1),lo=.084;
    walls.quad(p(u1,lo,v1),p(u2,lo,v2),p(u2,y2-.078,v2),p(u1,y1-.078,v1),0xe3c6aa,
      [[0,0],[len/2,0],[len/2,(y2-.078)/2],[0,(y1-.078)/2]]);
    stone.quad(p(u1,y1-.08,v1),p(u2,y2-.08,v2),p(u2,y2,v2),p(u1,y1,v1),cap);
  }
  // Lower run rises away from the Theatre. The upper run returns to the
  // portico. All five deck segments join at full width for a continuous turn.
  const outer=-14.15,divider=-12.05,inner=-9.9,turn=-7.85,back=-9.40,front=.12,upperEnd=-.59,landingFront=.62;
  top(outer,divider,1.55,front,.10,.205);top(outer,divider,front,turn,.205,.86);
  top(outer,inner,turn,back,.86,.86);top(divider,inner,turn,upperEnd,.86,1.46);
  top(divider,-7.45,upperEnd,landingFront,1.46,1.46);
  top(inner,-7.45,-2.55,upperEnd,1.46,1.46);
  top(-10.92,inner,-2.15,-.80,1.46,1.46);
  side(outer,1.55,.10,outer,turn,.86);side(outer,turn,.86,outer,back,.86);
  side(outer,back,.86,inner,back,.86);side(inner,back,.86,inner,turn,.86);
  side(inner,turn,.86,inner,upperEnd,1.46);side(inner,-2.55,1.46,-7.45,-2.55,1.46);
  side(divider,landingFront,1.46,-7.45,landingFront,1.46);side(divider,turn,.86,divider,upperEnd,1.46);
  side(divider,upperEnd,1.46,divider,landingFront,1.46);
  // A semicircular iron tube and slender square pickets retain an open view
  // through the rail. Join vertices are computed in 3D so the handrail slopes.
  function rod(a,b,r,tint=iron){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),axis=B.clone().sub(A).normalize();
    const side=new T.Vector3(0,1,0);if(Math.abs(axis.y)>.97)side.set(1,0,0);
    side.cross(axis).normalize();const up=axis.clone().cross(side).normalize();
    const ring=(base,i)=>base.clone().addScaledVector(side,r*Math.cos(i*Math.PI/3)).addScaledVector(up,r*Math.sin(i*Math.PI/3)).toArray();
    for(let i=0;i<6;i++)metal.quad(ring(A,i),ring(A,i+1),ring(B,i+1),ring(B,i),tint);
  }
  function rail(u1,v1,y1,u2,v2,y2,pickets){
    const len=Math.hypot(u2-u1,v2-v1);
    const loc=(t,h)=>p(u1+(u2-u1)*t,y1+(y2-y1)*t+h,v1+(v2-v1)*t);
    const top=pickets?.93:.87;
    rod(loc(0,top),loc(1,top),.026);
    if(pickets){rod(loc(0,.34),loc(1,.34),.018);rod(loc(0,.11),loc(1,.11),.014)}
    const n=Math.max(1,Math.round(len/(pickets?1.35:1.45)));
    for(let i=0;i<=n;i++)rod(loc(i/n,.018),loc(i/n,top),.023);
    if(pickets)for(let i=1,num=Math.round(len/.145);i<num;i++)rod(loc(i/num,.115),loc(i/num,top-.025),.008);
  }
  rail(outer+.055,1.42,.112,outer+.055,turn,.86,false);
  rail(outer+.055,turn,.86,outer+.055,back+.045,.86,false);
  rail(outer+.055,back+.045,.86,inner-.05,back+.045,.86,true);
  rail(inner-.05,back+.045,.86,inner-.05,turn,.86,true);
  const railEnd=-2.58,railEndHeight=.86+(1.46-.86)*(railEnd-turn)/(upperEnd-turn);
  rail(inner-.05,turn,.86,inner-.05,railEnd,railEndHeight,true);
  rail(divider+.036,turn+.10,.868,divider+.036,upperEnd,1.46,true);
  rail(divider+.036,upperEnd,1.46,divider+.036,landingFront-.05,1.46,true);
  rail(divider+.036,landingFront-.05,1.46,-8.30,landingFront-.05,1.46,true);
  // Narrow handrails on the two outside stair runs and one near the centre.
  for(const u of [-8.52,.34,8.52]){
    rail(u,.48,1.46,u,4.48,.18,false);
    if(u> -8)rod(p(u,1.46+.87,.48),p(u,1.46+.87,.16),.026);
    rod(p(u,.18+.87,4.48),p(u,.18+.87,4.75),.026);
  }
  // West column's black, glass-fronted weekly service notice. The photograph
  // supplies the layout of the posted sheet; the lettering cannot be read at
  // its native resolution.
  const center=-6.36;
  function flat(b,u,y,v,w,h,tint){
    b.quad(p(u-w/2,y-h/2,v),p(u+w/2,y-h/2,v),p(u+w/2,y+h/2,v),p(u-w/2,y+h/2,v),tint);
  }
  flat(metal,center,2.99,.340,.575,.91,0x282824);
  flat(notice,center,2.99,.352,.555,.885,0xffffff);
  stone.finish('Memorial Church switchback deck',group,null,{solid:true,shadow:true});
  walls.finish('Memorial Church ramp brickwork',group,texture('../textures/brick',true),{solid:true,shadow:true});
  metal.finish('Memorial Church ramp and stair ironwork',group,null,{solid:true,shadow:true});
  notice.finish('Memorial Church glass-fronted service board',group,texture('church-porch-board',false));
}

export function addYardArrival(T,group,world,lawns,texture){
  const old=lawns.filter(isOldYardLawn),patches=[...old,...lawns.filter(isTheatreLawn)];
  outlineLawns(T,group,patches,texture);
  treeBeds(T,group,world,patches,texture);
  paintSeats(T,group,world,old);
  churchPorch(T,group,texture);
}
