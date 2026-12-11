import {sightseeingOutline, sightseeingEdgeStyles} from './sightseeing-outline.js';

// Each model spans two metres in local X. Scaling only that axis lets the end
// of every run meet its traced corner while keeping real handrail heights.
function metalwork(T) {
  const positions=[], normals=[], colors=[], indices=[];
  const unitBox=new T.BoxGeometry(), rotation=new T.Quaternion(), up=new T.Vector3(0,1,0);
  function add(geometry, paint) {
    const pos=geometry.getAttribute('position'), normal=geometry.getAttribute('normal');
    const color=new T.Color(paint), first=positions.length/3;
    positions.push(...pos.array); normals.push(...normal.array);
    for(let i=0;i<pos.count;i++) colors.push(color.r,color.g,color.b);
    for(const index of geometry.index.array) indices.push(first+index);
    geometry.dispose();
  }
  function box(x,y,z,width,height,depth,color) {
    add(unitBox.clone().scale(width,height,depth).translate(x,y,z),color);
  }
  function tube(a,b,r,color,topRadius=r,sides=8) {
    const direction=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const g=new T.CylinderGeometry(topRadius,r,direction.length(),sides);
    g.applyQuaternion(rotation.setFromUnitVectors(up,direction.normalize()));
    g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    add(g,color);
  }
  function face(points,z,side,paint) {
    const c=new T.Color(paint), base=positions.length/3;
    for(const [x,y] of points) {positions.push(x,y,z); normals.push(0,0,side); colors.push(c.r,c.g,c.b);}
    for(let i=2;i<points.length;i++) {
      if(side>0) indices.push(base,base+i-1,base+i);
      else indices.push(base,base+i,base+i-1);
    }
  }
  function finish() {
    unitBox.dispose();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices); g.computeBoundingSphere(); return g;
  }
  return {box,tube,face,finish};
}

// Trim the diagonals at the edges of the reflector board. Each face has its
// own paint so visitors can read the boundary from either direction.
function reflector(M) {
  const half=.79, low=.68, high=.865, height=high-low;
  M.box(0,(low+high)/2,0,half*2,height,.064,0xe8e4d5);
  function clip(points,edge,keepLeft) {
    const clipped=[];
    for(let i=0;i<points.length;i++) {
      const a=points[(i+points.length-1)%points.length], b=points[i];
      const insideA=keepLeft?a[0]<=edge:a[0]>=edge, insideB=keepLeft?b[0]<=edge:b[0]>=edge;
      if(insideA!==insideB) clipped.push([edge,a[1]+(b[1]-a[1])*(edge-a[0])/(b[0]-a[0])]);
      if(insideB) clipped.push(b);
    }
    return clipped;
  }
  for(let x=-1.02;x<half;x+=.39) {
    const clipped=clip(clip([[x,low],[x+.19,low],[x+.19+height,high],[x+height,high]],-half,false),half,true);
    if(clipped.length>=3) for(const side of [-1,1]) M.face(clipped,side*.033,side,0xce6029);
  }
}

function streetBay(M) {
  const zinc=0xa9b2b0, edge=0x7f8987, rubber=0x3e4544;
  for(const side of [-1,1]) {
    const x=.937*side;
    M.tube([x,.09,0],[x,1.045,0],.024,zinc);
    // Form a bent top tube and a pair of angled, capped bridge feet.
    let previous=[x,1.045,0];
    for(let s=1;s<=4;s++) {
      const a=s*Math.PI/8, next=[side*(.875+.062*Math.cos(a)),1.045+.062*Math.sin(a),0];
      M.tube(previous,next,.024,zinc); previous=next;
    }
    for(const direction of [-1,1]) {
      M.tube([x,.25,0],[x,.091,.265*direction],.021,edge);
      M.box(x,.068,.253*direction,.105,.117,.105,rubber);
    }
  }
  M.tube([-.875,1.107,0],[.875,1.107,0],.024,zinc);
  M.tube([-.936,.345,0],[.936,.345,0],.018,edge);
  const bars=13;
  for(let i=1;i<=bars;i++) {
    const x=(i/(bars+1)-.5)*1.86;
    M.tube([x,.345,0],[x,1.101,0],.0095,zinc,.0095,6);
  }
  for(const y of [.44,.95]) {
    M.box(.965,y,.015,.104,.036,.04,edge);
    M.box(.998,y-.017,.015,.026,.054,.04,zinc);
  }
  reflector(M);
}

function gardenBay(M) {
  const iron=0x353a36, sunlitIron=0x4d534a, granite=0x9c9a8e;
  M.box(-1,.09,0,.19,.18,.19,granite);
  M.box(-1,.67,0,.068,1.1,.068,iron);
  M.box(-1,1.221,0,.094,.052,.094,sunlitIron);
  M.tube([-1,1.242,0],[-1,1.32,0],.055,iron,.012,4);
  M.box(-1,.205,0,.092,.09,.092,sunlitIron);
  M.box(0,.275,0,2,.042,.042,iron);
  M.box(0,.995,0,2,.047,.052,iron);
  const bars=13;
  for(let i=1;i<=bars;i++) {
    const x=2*i/(bars+1)-1;
    M.box(x,.703,0,.021,.91,.021,iron);
    // The short collars and diamond tips echo the iron pickets at the Yard.
    M.box(x,1.118,0,.037,.028,.037,sunlitIron);
    M.tube([x,1.136,0],[x,1.214,0],.024,iron,.003,4);
  }
}

function riverBay(M) {
  const enamel=0x3e504b, lip=0x5c6d60;
  M.box(-1,.092,0,.25,.184,.25,0xa7a496);
  M.tube([-1,.145,0],[-1,1.195,0],.052,enamel,.044,10);
  M.tube([-1,1.185,0],[-1,1.225,0],.065,lip,.06);
  M.tube([-1,1.222,0],[-1,1.267,0],.058,enamel,.022);
  M.tube([-1,.15,0],[-1,.275,0],.081,enamel,.062);
  for(const [y,r] of [[.44,.018],[.72,.022],[1.065,.037]]) {
    M.tube([-1,y,0],[1,y,0],r,enamel,r,9);
    M.tube([-.975,y,0],[-.898,y,0],r+.01,lip);
  }
}

// The shared atlas contains front and end projections baked from the same
// three models above. Four triangles per bay preserve the openings and shape
// at a distance, including an end-on view down a long run of railings.
function distantGeometry(T,row) {
  const geometry=new T.BufferGeometry(), extent=1.14, half=.32, top=1.38;
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -extent,0,0, extent,0,0, extent,top,0, -extent,top,0,
    -1,0,-half, -1,0,half, -1,top,half, -1,top,-half
  ],3));
  const low=row/4, high=(row+1)/4;
  geometry.setAttribute('uv',new T.Float32BufferAttribute([0,low,.75,low,.75,high,0,high, .75,low,1,low,1,high,.75,high],2));
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);geometry.computeVertexNormals();
  return geometry;
}

function plaqueGeometry(T) {
  const geometry=new T.BoxGeometry(.53,.18,.081), uv=geometry.getAttribute('uv');
  // On the four thin edges sample only the enamel border. The wide faces
  // keep independent, correctly oriented sign UVs supplied by BoxGeometry.
  for(let i=0;i<16;i++) uv.setXY(i,.005,.5);
  return geometry.translate(0,.78,0);
}

function plaqueMaterial(T) {
  // The reverse face gets its own UVs so the lettering reads correctly from
  // both sides. One small sign texture is shared by the entire perimeter.
  if(typeof document==='undefined') return new T.MeshLambertMaterial({color:0x673e39});
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=176;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#683b38'; ctx.fillRect(0,0,512,176);
  ctx.strokeStyle='#d7c5a2'; ctx.lineWidth=3; ctx.strokeRect(10,10,492,156);
  ctx.fillStyle='#fff4da'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font='bold 48px Georgia, serif'; ctx.fillText('Tour boundary',256,90);
  for(const x of [24,488]) {
    ctx.fillStyle='#cbc4af'; ctx.beginPath(); ctx.arc(x,88,4.4,0,2*Math.PI); ctx.fill();
    ctx.fillStyle='#655b4b'; ctx.fillRect(x-2.2,87.4,4.4,1.2);
  }
  const map=new T.CanvasTexture(canvas); map.name='Tour boundary enamel'; map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
  return new T.MeshLambertMaterial({map});
}

const bayBuilders={barricade:streetBay, fence:gardenBay, railing:riverBay};
const bayWidths={barricade:2.05, fence:2.15, railing:2.45};
const bayLabels={barricade:'Striped street barricades',fence:'Garden ironwork',railing:'River promenade rails'};

// The traced line can go through a wall, a bridge or an open courtyard. Query
// the same ground-level solids used for walking, including the exceptions for
// archways. Each transition is refined before the last bay meets the façade.
function visibleSpans(a,dx,dz,length,style,groundOpen) {
  const tx=dx/length, tz=dz/length;
  const halfDepth=style==='barricade'?.30:style==='railing'?.125:.095;
  function open(s) {
    const x=a[0]+tx*s, z=a[1]+tz*s;
    return groundOpen(x,z)&&groundOpen(x-tz*halfDepth,z+tx*halfDepth)
        &&groundOpen(x+tz*halfDepth,z-tx*halfDepth);
  }
  const spans=[], samples=Math.ceil(length/.15);
  let previous=0, wasOpen=open(0), start=0;
  function addSpan(end) {
    if(end-start>.38) spans.push([start,end]);
  }
  for(let j=1;j<=samples;j++) {
    const s=j*length/samples, isOpen=open(s);
    if(isOpen!==wasOpen) {
      let lo=previous, hi=s;
      for(let k=0;k<8;k++) {
        const mid=(lo+hi)/2;
        if(open(mid)===wasOpen) lo=mid; else hi=mid;
      }
      // The end posts are wider than the exact centreline.
      if(wasOpen) addSpan(lo-.125); else start=hi+.125;
      wasOpen=isOpen;
    }
    previous=s;
  }
  if(wasOpen) addSpan(length);
  return spans;
}

export function buildSightseeingBarriers(T,groundOpen=()=>true,outline=sightseeingOutline,styles=sightseeingEdgeStyles) {
  const root=new T.Group(); root.name='Sightseeing perimeter';
  const bins=new Map(), cellSize=80, matrix=new T.Object3D();
  let station=0, nextSign=14;
  for(let i=0;i<outline.length-1;i++) {
    const a=outline[i], b=outline[i+1], style=styles[i];
    const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
    if(length<.01) continue;
    for(const [start,end] of visibleSpans(a,dx,dz,length,style,groundOpen)) {
      const span=end-start, count=Math.max(1,Math.round(span/bayWidths[style])), width=span/count;
      for(let j=0;j<count;j++) {
        const t=(start+(j+.5)*width)/length, x=a[0]+t*dx, z=a[1]+t*dz;
        const cx=Math.floor(x/cellSize), cz=Math.floor(z/cellSize), key=cx+','+cz+','+style;
        if(!bins.has(key)) bins.set(key,{style,x:(cx+.5)*cellSize,z:(cz+.5)*cellSize,bays:[],signs:[]});
        const bin=bins.get(key);
        matrix.position.set(x-bin.x,0,z-bin.z); matrix.rotation.y=-Math.atan2(dz,dx); matrix.scale.set(width/2,1,1);
        matrix.updateMatrix(); bin.bays.push(matrix.matrix.clone());
        if(station+width/2>=nextSign && width>1.3) {bin.signs.push(matrix.matrix.clone()); nextSign+=54;}
        station+=width;
      }
    }
  }
  const prototypes={}, finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.20});
  finish.name='Painted and galvanized perimeter metal';
  const atlas=typeof document==='undefined'?null:new T.TextureLoader().load(
    new URL('../assets/environment/sightseeing-rails.png',import.meta.url).href);
  if(atlas) {atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;}
  const farFinish=new T.MeshLambertMaterial({map:atlas,alphaTest:.14,side:T.DoubleSide,alphaToCoverage:true});
  for(const [row,style] of Object.keys(bayBuilders).entries()) {
    const model=metalwork(T);bayBuilders[style](model);
    prototypes[style]=[{geometry:model.finish(),material:finish},{geometry:distantGeometry(T,row),material:farFinish}];
  }
  const sign=plaqueGeometry(T), enamel=plaqueMaterial(T);
  function instances(g,mat,transforms,name) {
    const mesh=new T.InstancedMesh(g,mat,transforms.length);
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.name=name; mesh.receiveShadow=true; mesh.computeBoundingSphere(); return mesh;
  }
  for(const bin of bins.values()) {
    const cluster=new T.LOD(); cluster.position.set(bin.x,0,bin.z); cluster.name=bayLabels[bin.style];
    for(const [detail,{geometry,material}] of prototypes[bin.style].entries()) {
      const mesh=instances(geometry,material,bin.bays,detail===0?'Posts, rails and fittings':'Distant rails');
      mesh.castShadow=detail===0; cluster.addLevel(mesh,detail===0?0:155,.08);
    }
    root.add(cluster);
    if(bin.signs.length) {
      const signs=instances(sign,enamel,bin.signs,'Two-sided tour boundary signs');
      signs.position.copy(cluster.position); root.add(signs);
    }
  }
  return root;
}
