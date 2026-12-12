// Cambridge 3D objects 17389 and 17395, projected along the two surveyed
// crossings. Stations are metres from the Cambridge end, toward Boston.
// The six springing stations and three crowns are taken from structures.bin.
// Deck profiles grade down to the simulator's flat ground at each approach.
function crossing(origin, end, halfWidth, profile, spans, posts, pedestrian) {
  const dx=end[0]-origin[0], dz=end[1]-origin[1], length=Math.hypot(dx,dz);
  const tx=dx/length, tz=dz/length, heading=Math.atan2(tx,tz);
  const point=(s,y,offset)=>[origin[0]+tx*s+tz*offset,y,origin[1]+tz*s-tx*offset];
  function level(s) {
    for(let i=1;i<profile.length;i++){
      const [l,a]=profile[i-1], [r,b]=profile[i];
      if(s<=r)return a+(b-a)*(s-l)/(r-l);
    }
    return profile.at(-1)[1];
  }
  return {origin,tx,tz,heading,point,level,halfWidth,profile,spans,posts,pedestrian};
}

function vault([start,end,spring,crown],s) {
  const half=(end-start)*.5,rise=crown-spring;
  const radius=(half*half+rise*rise)/(2*rise);
  return crown-radius+Math.sqrt(radius*radius-(s-(start+end)*.5)**2);
}

const sidewalkEdge=6.42, curb=.09;
const crossings=[
  crossing([-58.9,237.7],[-126.6,323.4],4.0,
    [[-3,.11],[5,2.1],[13.4,3.9],[24.5,5.52],[38,6.26],[52.5,6.55],[68,6.26],[82,5.52],[94,3.9],[103,2.15],[111,.11]],
    [[13.4,36,1.18,4.51],[39.7,66.1,1.25,5.11],[69.8,94,1.19,4.47]],
    [-2,13.4,24.7,37.9,52.9,67.9,81.9,94,110],true),
  crossing([-472,173.4],[-528.1,262.8],9.35,
    [[-1,.11],[6,1.82],[16,3.9],[26,5.65],[38.5,6.41],[50.9,6.76],[64,6.91],[77.7,6.76],[89,6.41],[99,5.65],[110,3.82],[120,1.9],[128,.11]],
    [[29.2,48.7,1.58,5.19],[52.8,75.4,1.6,5.49],[79.6,98.5,1.53,5.21]],
    [.15,13,26,38.9,50.75,64.1,77.5,89.05,99,113,127],false)
];

export function bridgeHeight(x,z) {
  if(z<162||z>335||x< -552||x> -50)return null;
  for(const bridge of crossings){
    const {tx,tz,origin,profile,halfWidth}=bridge;
    const dx=x-origin[0],dz=z-origin[1],s=dx*tx+dz*tz;
    const lateral=Math.abs(dx*tz-dz*tx);
    if(s<profile[0][0]||s>profile.at(-1)[0]||lateral>halfWidth)continue;
    return bridge.level(s)+(!bridge.pedestrian&&lateral>=sidewalkEdge?curb:0);
  }
  return null;
}

// Encode parapet and soffit heights along each bridge. The river can then
// reflect the actual openings without re-rendering the scene under the water.
export function bridgeProfiles(T) {
  const size=512, data=new Uint8Array(size*crossings.length*2);
  const axes=[], ranges=[];
  for(const [row,bridge] of crossings.entries()){
    const {origin,tx,tz,profile,spans,halfWidth,level}=bridge;
    const start=profile[0][0],length=profile.at(-1)[0]-start;
    axes.push(new T.Vector4(...origin,tx,tz));
    ranges.push(new T.Vector4(start,length,halfWidth,(row+.5)/crossings.length));
    for(let i=0;i<size;i++){
      const s=start+length*(i+.5)/size, base=(row*size+i)*2;
      const arch=spans.find(([l,r])=>s>=l&&s<=r);
      data[base]=Math.round((level(s)+1.12)*25.5);
      data[base+1]=arch?Math.round(vault(arch,s)*25.5):0;
    }
  }
  const map=new T.DataTexture(data,size,crossings.length,T.RGFormat);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return {map,axes,ranges};
}

export function addRiverBridges(T, group, texture, furniture) {
  const {piece,lamp,bridgeStone,bridgeBrick,balusters}=furniture;
  const brick=new T.TextureLoader().load(new URL('../assets/textures/brick.webp',import.meta.url).href);
  brick.wrapS=brick.wrapT=T.RepeatWrapping;
  brick.anisotropy=4;brick.colorSpace=T.SRGBColorSpace;
  const masonry=new T.MeshLambertMaterial({map:brick,side:T.DoubleSide,vertexColors:true});
  const stone=new T.MeshLambertMaterial({map:texture('sidewalk',true),side:T.DoubleSide,vertexColors:true});
  const paving=new T.MeshLambertMaterial({map:texture('asphalt',true),side:T.DoubleSide,vertexColors:true});
  const painted=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});

  for(const bridge of crossings) {
    const {point,level,halfWidth:w,spans,profile,posts,heading,pedestrian}=bridge;
    const name=pedestrian?'John W. Weeks Footbridge':'Larz Anderson Memorial Bridge';
    const batches=new Map(), tint=new T.Color();
    function quad(material,color,vertices,uv) {
      if(!batches.has(material))batches.set(material,{pos:[],uv:[],color:[],index:[]});
      const batch=batches.get(material),base=batch.pos.length/3;
      tint.set(color);
      for(const p of vertices) {
        batch.pos.push(...p);batch.color.push(tint.r,tint.g,tint.b);
      }
      batch.uv.push(...uv);
      batch.index.push(base,base+1,base+2,base,base+2,base+3);
    }
    const panel=(material,color,l,r,bottomL,bottomR,topL,topR,offset,scale=3.1)=>{
      quad(material,color,[point(l,bottomL,offset),point(r,bottomR,offset),point(r,topR,offset),point(l,topL,offset)],
        [l/scale,bottomL/scale,r/scale,bottomR/scale,r/scale,topR/scale,l/scale,topL/scale]);
    };
    function slab(material,color,l,r,a,b,leftY,rightY) {
      quad(material,color,[point(l,leftY,a),point(r,rightY,a),point(r,rightY,b),point(l,leftY,b)],
        [l/4,a/4,r/4,a/4,r/4,b/4,l/4,b/4]);
    }
    const concrete=0xeee6d6, mortar=0xd6cebd;
    for(let i=1;i<profile.length;i++){
      const [l,yl]=profile[i-1],[r,yr]=profile[i];
      slab(pedestrian?stone:paving,pedestrian?0xe0cdbc:0xeeeae4,l,r,-w,w,yl,yr);
      if(!pedestrian){
        for(const side of [-1,1]){
          slab(stone,concrete,l,r,side*sidewalkEdge,side*w,yl+curb,yr+curb);
          panel(stone,mortar,l,r,yl,yr,yl+curb,yr+curb,side*sidewalkEdge);
          slab(painted,0xc3b078,l,r,side*.065,side*.165,yl+.012,yr+.012);
          slab(painted,0xd8d3bf,l,r,side*5.27,side*5.38,yl+.012,yr+.012);
        }
      }
      const pitch=-Math.atan2(yr-yl,r-l), length=Math.hypot(yr-yl,r-l);
      for(const side of [-1,1]){
        const [x,y,z]=point((l+r)*.5,(yl+yr)*.5,w*side);
        piece(bridgeStone,x,y+.18,z,.44,.35,length+.02,heading,pitch);
        piece(bridgeStone,x,y+1.13,z,.50,.16,length+.02,heading,pitch);
        piece(bridgeStone,x,y-.22,z,.45,.46,length+.02,heading,pitch);
        if(pedestrian){
          const count=Math.ceil((r-l)/.48);
          for(let j=0;j<count;j++){
            const s=l+(r-l)*(j+.5)/count;
            piece(balusters,...point(s,level(s)+.7,w*side),.16,.78,.16);
          }
        }else{
          piece(bridgeBrick,x,y+.70,z,.37,.77,length+.02,heading,pitch);
          const count=Math.ceil((r-l)/2.9);
          for(let j=0;j<count;j++){
            const s=l+(r-l)*(j+.5)/count;
            piece(bridgeStone,...point(s,level(s)+.7,w*side),.41,.76,.17,heading);
          }
        }
      }
    }
    for(const side of [-1,1]){
      for(const [index,s] of posts.entries()){
        const [x,y,z]=point(s,level(s),w*side);
        piece(bridgeStone,x,y+.69,z,.64,1.24,.72,heading);
        piece(bridgeStone,x,y+1.36,z,.76,.13,.85,heading);
        if(pedestrian?index%2===0:index!==0&&index!==posts.length-1){
          const [px,,pz]=point(s,0,(pedestrian?w:6.78)*side);
          lamp(px,pz,y+(pedestrian?1.34:.02),!pedestrian);
        }
      }
    }

    // Each soffit follows a segmental arch, with articulated limestone trim
    // over the red-brick spandrels and darker concrete inside the vault.
    function support(from,to){
      const cuts=[from,...profile.filter(([s])=>s>from&&s<to).map(([s])=>s),to];
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1], b=cuts[i];
        for(const side of [-1,1]){
          panel(masonry,0xceb29e,a,b,-.08,-.08,level(a)-.2,level(b)-.2,w*side);
          panel(stone,0x988a75,a,b,-.08,-.08,Math.min(level(a),.88),Math.min(level(b),.88),(w+.022)*side);
        }
      }
    }
    let previous=profile[0][0];
    for(const [span,shape] of spans.entries()){
      const [start,end,spring]=shape;
      support(previous,start);
      const count=34;
      for(let i=0;i<count;i++){
        const a=start+i*(end-start)/count,b=start+(i+1)*(end-start)/count;
        const ya=vault(shape,a),yb=vault(shape,b);
        slab(stone,0x655951,a,b,-w,w,ya,yb);
        for(const side of [-1,1]){
          panel(masonry,0xd5b7a8,a,b,ya,yb,level(a)-.19,level(b)-.19,w*side);
          panel(stone,i%2===0?0xe6dccc:0xddd0c0,a,b,ya-.04,yb-.04,ya+.45,yb+.45,(w+.045)*side);
          panel(painted,0x958673,a,b,ya+.45,yb+.45,ya+.52,yb+.52,(w+.046)*side);
        }
      }
      for(const s of [start,end]){
        const [x,,z]=point(s,0,0);
        piece(bridgeStone,x,spring*.5,z,w*2+.4,spring+.05,.5,heading);
        piece(bridgeStone,x,spring+.02,z,w*2+.65,.19,.73,heading);
      }
      if(pedestrian){
        const s=(start+end)*.5, y=vault(shape,s);
        for(const side of [-1,1]){
          const x=(w+.09)*side;
          quad(painted,concrete,[point(s-.29,y-.11,x),point(s+.29,y-.11,x),
            point(s+.41,y+.65,x),point(s-.41,y+.65,x)],[0,0,0,0,0,0,0,0]);
        }
      }
      previous=end;
      if(span===spans.length-1)continue;
      for(const side of [-1,1]){
        const s=(end+spans[span+1][0])*.5;
        const [x,,z]=point(s,0,(w+.26)*side);
        piece(bridgeStone,x,.57,z,1.04,.91,spans[span+1][0]-end+.42,heading);
        piece(bridgeStone,x,1.16,z,1.19,.27,spans[span+1][0]-end+.68,heading);
        for(const [r,offset,tone] of [[.97,.032,0xefe6d4],[.80,.055,0x72675d],[.70,.07,0xd6cbb6]]){
          const circle=t=>point(s+r*Math.cos(t),3.74+r*Math.sin(t),(w+offset)*side);
          for(let j=0;j<12;j++){
            const a=j*Math.PI/6;
            quad(painted,tone,[circle(a),circle(a+Math.PI/12),circle(a+Math.PI/6),point(s,3.74,(w+offset)*side)],
              [0,0,0,0,0,0,0,0]);
          }
        }
        if(pedestrian){
          // Shallow shield relief inside the Weeks pier roundels.
          for(const [size,offset,tone] of [[.43,.092,0xf6ead2],[.33,.11,0x998d7f]]){
            const p=(u,v)=>point(s+u*size,3.74+v*size,(w+offset)*side);
            for(const sign of [-1,1]){
              quad(painted,tone,[p(0,-1.15),p(sign,-.35),p(sign,.9),p(0,.9)],[0,0,0,0,0,0,0,0]);
            }
          }
        }
      }
    }
    support(previous,profile.at(-1)[0]);
    for(const [material,b] of batches) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.color,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.setIndex(b.index);g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);
      mesh.name=name+' · '+(material===paving?'street':material===stone?'deck and arch trim':material===masonry?'brick spandrels':'details');
      mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.userData.playerSolid=material!==painted;
      group.add(mesh);
    }
  }
}
