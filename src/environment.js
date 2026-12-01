import {addYardRopes} from './yard-lawns.js';
import {smithCourt,addSmithGarden} from './court-garden.js';

// Surface coordinates, vegetation and furniture use local east/south meters.
const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function randomSequence(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function cleanRing(ring) {
  const points = [];
  for (const point of ring || []) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    const last = points[points.length - 1];
    if (!last || point[0] !== last[0] || point[1] !== last[1]) points.push(point);
  }
  const first = points[0], last = points[points.length - 1];
  if (points.length > 1 && first[0] === last[0] && first[1] === last[1]) points.pop();
  return points;
}

function newBatch() {
  return { positions: [], uv: [], indices: [] };
}

function vertex(batch, point, y, tile) {
  const i = batch.positions.length / 3;
  batch.positions.push(point[0], y, point[1]);
  batch.uv.push(point[0] / tile, -point[1] / tile);
  return i;
}

function polygon(THREE, batch, outer, holes, y, tile) {
  const rings = [cleanRing(outer), ...(holes || []).map(cleanRing).filter(ring => ring.length >= 3)];
  if (rings[0].length < 3) return;
  const shape = rings.map(ring => ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  const faces = THREE.ShapeUtils.triangulateShape(shape[0], shape.slice(1));
  const base = batch.positions.length / 3;
  for (const ring of rings) for (const point of ring) vertex(batch, point, y, tile);
  for (const [a, b, c] of faces) batch.indices.push(base + a, base + b, base + c);
}

function edge(batch, ring, top) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if (a[0] === b[0] && a[1] === b[1]) continue;
    const n = vertex(batch, a, 0.005, 2);
    vertex(batch, b, 0.005, 2);
    vertex(batch, b, top, 2);
    vertex(batch, a, top, 2);
    batch.indices.push(n, n+2, n+1, n, n+3, n+2);
  }
}

function ribbon(batch, line, width, y, tile) {
  let lastPair = null;
  for (let i = 0; i < line.length; i++) {
    const next = line[Math.min(line.length - 1, i + 1)], prev = line[Math.max(0, i - 1)];
    const dx = next[0] - prev[0], dz = next[1] - prev[1], scale = width * 0.5 / (Math.hypot(dx, dz) || 1);
    const [x,z] = line[i];
    const a = vertex(batch, [x - dz * scale, z + dx * scale], y, tile);
    vertex(batch, [x + dz * scale, z - dx * scale], y, tile);
    if (lastPair !== null) batch.indices.push(lastPair, a, lastPair+1, lastPair+1, a, a+1);
    lastPair = a;
  }
}

function meshFromBatch(THREE, group, batch, material, name) {
  if (!batch.indices.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
  geometry.setIndex(batch.indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.name = name;
  group.add(mesh);
}

const pathKind = kind => /walk|path|pedestrian|cycle|steps|trail|bridle|stair/i.test(kind || '');
function roadWidth(road) {
  const size = Number(road.width);
  return size > 0 ? size : pathKind(road.kind) ? 2.2 : /primary|secondary|arterial/i.test(road.kind) ? 11 : 6.5;
}

function isInside(point, ring) {
  const [x,z] = point;
  let inside = false;
  for (let i = 0, j = ring.length-1; i < ring.length; j=i++) {
    const a=ring[i], b=ring[j];
    if ((a[1]>z) !== (b[1]>z) && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}

// The spatial index lets us place route markings and street furniture without
// putting them on the grass or inside a footprint. It is built only at startup.
function polygonIndex(entries) {
  const grid = new Map(), cell = 40;
  for (const entry of entries) {
    const ring = entry.ring;
    if (!ring || ring.length < 3) continue;
    let minX=Infinity, minZ=Infinity, maxX=-Infinity, maxZ=-Infinity;
    for (const [x,z] of ring) {
      minX=Math.min(minX,x); maxX=Math.max(maxX,x); minZ=Math.min(minZ,z); maxZ=Math.max(maxZ,z);
    }
    for (let x=Math.floor(minX/cell); x<=Math.floor(maxX/cell); x++) {
      for (let z=Math.floor(minZ/cell); z<=Math.floor(maxZ/cell); z++) {
        const key=x+','+z;
        if (!grid.has(key)) grid.set(key,[]);
        grid.get(key).push(entry);
      }
    }
  }
  return (point, test = () => true) => {
    const list = grid.get(Math.floor(point[0]/cell)+','+Math.floor(point[1]/cell)) || [];
    return list.some(entry=>test(entry) && isInside(point,entry.ring) && !(entry.holes||[]).some(hole=>isInside(point,hole)));
  };
}

function paintKey(surface) {
  if (surface.type === 'TREE-WELL' || surface.type === 'RD-TRAF-ISLAND') return 'soil';
  if (surface.type === 'SW-BITMINOUS') return 'asphaltPath';
  const kind = String(surface.kind||'').toLowerCase(), material = String(surface.material||'').toLowerCase();
  if (/grass|lawn|park|green/.test(kind)) return 'lawn';
  if (/brick|paver|unit pav|cobble/.test(material)) return 'pavers';
  if (/gravel|dirt|earth|sand|unpaved|stone dust/.test(material)) return 'gravel';
  if (/road|street|bridge|drive|parking/.test(kind)) return 'asphalt';
  if (/asphalt|bitumin/.test(material)) return 'asphaltPath';
  if (/sidewalk|plaza|median/.test(kind)) return 'sidewalk';
  return material==='paved' ? 'asphaltPath' : 'path';
}

function addSurfaces(THREE, group, world, texture, geography, landscape) {
  const palette = {
    lawn: ['lawn',5.5,0.013], asphalt: ['asphalt',5.0,0.032],
    sidewalk: ['sidewalk',3.4,0.085], gravel: ['gravel',3.6,0.091],
    pavers: ['pavers',2.5,0.094], path: ['gravel',3.9,0.089],
    asphaltPath: ['walk',4.4,0.086], soil: ['soil',2.9,0.098], river: ['river',21,0.018],
  };
  const batches = Object.fromEntries(Object.keys(palette).map(key=>[key,newBatch()]));
  const curbs = newBatch(), roadLines = newBatch();
  // Preserve a textured horizon outside the surveyed area. An enormous, nearly
  // coplanar grass triangle under the street network can win the GPU depth test
  // against the pavement at pedestrian camera angles, even several meters away.
  const horizon=4600;
  function grassExtent(left,top,right,bottom) {
    polygon(THREE,batches.lawn,[[left,top],[right,top],[right,bottom],[left,bottom]],[],-.12,5.5);
  }
  if (world.meta?.bounds) {
    const [west,north,east,south]=world.meta.bounds;
    grassExtent(-horizon,-horizon,horizon,north);
    grassExtent(-horizon,south,horizon,horizon);
    grassExtent(-horizon,north,west,south);
    grassExtent(east,north,horizon,south);
    const w=east-west, h=south-north;
    const material=new THREE.MeshLambertMaterial({map:texture('terrain',false)});
    // The north-up MassGIS raster supplies parcel-scale color, while repeating
    // grass grain gives the terrain a useful resolution at walking height.
    material.onBeforeCompile=shader=>{
      shader.uniforms.detailGrain={value:texture('lawn',true)};
      shader.uniforms.detailRepeat={value:new THREE.Vector2(w/5.5,h/5.5)};
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nuniform sampler2D detailGrain; uniform vec2 detailRepeat;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\nvec3 detail=texture2D(detailGrain,vMapUv*detailRepeat).rgb; diffuseColor.rgb*=clamp(dot(detail,vec3(.19,.78,.03))/.232,.63,1.37);');
    };
    const terrain=new THREE.Mesh(new THREE.PlaneGeometry(w,h,Math.ceil(w/50),Math.ceil(h/50)),material);
    terrain.name='MassGIS terrain imagery';terrain.rotation.x=-Math.PI/2;
    terrain.position.set((west+east)/2,-.018,(north+south)/2);terrain.receiveShadow=true;group.add(terrain);
  } else {
    grassExtent(-horizon,-horizon,horizon,horizon);
  }
  for (const item of world.water||[]) {
    const ring = item.ring || item;
    polygon(THREE,batches.river,ring,item.holes,0.018,21);
  }
  for (const surface of world.surfaces||[]) {
    if (surface.type==='TUNNEL') continue;
    const key=paintKey(surface), [,tile,y]=palette[key];
    polygon(THREE,batches[key],surface.ring,surface.holes,y,tile);
    if (key==='sidewalk' || key==='pavers') edge(curbs,surface.ring,y);
  }
  for (const patch of landscape.lawns) polygon(THREE,batches.lawn,patch.ring,patch.holes,.103,5.5);
  for (const patch of landscape.theatrePaths) polygon(THREE,batches.asphaltPath,patch.ring,patch.holes,.104,4.4);
  const measured = Boolean(world.surfaces?.length);
  for (const road of world.roads||[]) {
    const line=road.line;
    if (!line || line.length<2) continue;
    const width=roadWidth(road), foot=pathKind(road.kind), kind=foot?'path':'asphalt';
    if (!measured) {
      if (!foot) ribbon(batches.sidewalk,line,width+2.9,0.023,3.4);
      ribbon(batches[kind],line,width,palette[kind][2],palette[kind][1]);
    }
    if (foot || width<8.5 || !/massachusetts|mount auburn|john f kennedy|memorial|cambridge st|broadway|garden st|quincy st|anderson bridge/i.test(road.name||'')) continue;
    for (let i=1; i<line.length; i++) {
      const a=line[i-1], b=line[i], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
      if (len<10) continue;
      const tx=dx/len, tz=dz/len;
      for(let d=3;d+3<len-3;d+=10) {
        const start=[a[0]+d*tx,a[1]+d*tz], end=[start[0]+2.8*tx,start[1]+2.8*tz];
        if (!measured || geography.paved(start, s=>paintKey(s)==='asphalt')) ribbon(roadLines,[start,end],.105,.041,1);
      }
    }
  }
  for (const [key, [file]] of Object.entries(palette)) {
    const material=new THREE.MeshStandardMaterial({map:texture(file,true), color:key==='lawn'?0x9bd7af:key==='asphaltPath'?0xc7d0d9:0xffffff, roughness:key==='river'?.48:.96, metalness:0,side:THREE.DoubleSide});
    meshFromBatch(THREE,group,batches[key],material,'Ground · '+key);
  }
  meshFromBatch(THREE,group,curbs,new THREE.MeshLambertMaterial({color:0x8e877c,side:THREE.DoubleSide}),'Pavement curbs');
  meshFromBatch(THREE,group,roadLines,new THREE.MeshLambertMaterial({color:0xc4aa69,side:THREE.DoubleSide}),'Street markings');
}

function instanceGroup(THREE, group, geometry, material, instances, name, cast = false) {
  if (!instances.length) return;
  const mesh=new THREE.InstancedMesh(geometry,material,instances.length);
  mesh.name=name;
  instances.forEach((instance,i)=>{
    mesh.setMatrixAt(i,instance.matrix);
    if (instance.color) mesh.setColorAt(i,instance.color);
  });
  mesh.instanceMatrix.needsUpdate=true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();
  mesh.castShadow=cast;
  mesh.receiveShadow=true;
  group.add(mesh);
}

// Photographic-style, alpha-tested trees keep the holes between branches visible.
// Both the visible material and its depth pass turn around the trunk's vertical axis.
function faceTreeCamera(shader) {
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', `
    vec3 horizontalRight = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
    vec4 treeCenter = modelMatrix * instanceMatrix[3];
    vec3 offset = horizontalRight * position.x * instanceMatrix[0][0]
                + vec3(0.0, position.y * instanceMatrix[1][1], 0.0);
    vec4 mvPosition = viewMatrix * vec4(treeCenter.xyz + offset, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  `);
}

function addPlanting(THREE,group,world,texture) {
  const random=randomSequence(1891), tiles=new Map(), shadows=[], object=new THREE.Object3D();
  const geometry=new THREE.PlaneGeometry();
  const names=['tree-green','tree-elm','tree-amber'];
  const materials=names.map(name=>{
    const map=texture(name,false);
    const material=new THREE.MeshBasicMaterial({map,alphaTest:.38,side:THREE.DoubleSide});
    material.onBeforeCompile=faceTreeCamera;
    const depth=new THREE.MeshDepthMaterial({map,alphaTest:.4,depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
    depth.onBeforeCompile=faceTreeCamera;
    return {material,depth};
  });
  for(let i=0;i<(world.trees||[]).length;i++) {
    const [x,z]=world.trees[i], info=world.treeData?.[i]||{};
    const diameter=clamp(Number(info.diameter)||9+19*random(),2,60);
    const byTrunkHeight=4.2+.43*diameter, byTrunkWidth=2.25+.33*diameter;
    const height=info.height ? .62*byTrunkHeight+.38*info.height : byTrunkHeight;
    const width=info.radius ? .62*byTrunkWidth+.38*info.radius*2 : byTrunkWidth;
    const h=clamp(height,4.5,17.8)*(.91+random()*.18);
    const w=clamp(width,2.9,12.8)*(.88+random()*.18);
    const tileX=Math.floor(x/210)*210+105, tileZ=Math.floor(z/210)*210+105;
    const key=tileX+','+tileZ;
    if(!tiles.has(key))tiles.set(key,{x:tileX,z:tileZ,sets:[[],[],[]]});
    const roll=random(), amber=/maple|sweetgum|cherry|oak/i.test(info.species||'')?.15:.055;
    const variant=roll<amber?2:roll<.50?1:0;
    const brightness=.82+random()*.28, mirrored=random()<.5?-1:1;
    const color=new THREE.Color().setRGB(brightness*(.95+.10*random()),brightness,brightness*(.89+.13*random()));
    object.position.set(x-tileX,h*.481+.07,z-tileZ);object.rotation.set(0,0,0);object.scale.set(mirrored*w,h,1);object.updateMatrix();
    tiles.get(key).sets[variant].push({matrix:object.matrix.clone(),color});
    object.position.set(x,.112,z);object.rotation.set(-Math.PI/2,0,0);object.scale.set(w*.49,w*.38,1);object.updateMatrix();
    shadows.push({matrix:object.matrix.clone()});
  }
  for(const tile of tiles.values()) {
    tile.sets.forEach((items,id)=>{
      if(!items.length)return;
      const {material,depth}=materials[id];
      const mesh=new THREE.InstancedMesh(geometry,material,items.length);
      mesh.position.set(tile.x,0,tile.z);mesh.name='Tree crowns and trunks · '+names[id];
      items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.computeBoundingSphere();mesh.boundingSphere.radius+=14;mesh.customDepthMaterial=depth;mesh.castShadow=true;
      let ready=false;
      mesh.onBeforeRender=renderer=>{
        if(!ready && material.map.image) {ready=true;renderer.shadowMap.needsUpdate=true;}
      };
      group.add(mesh);
    });
  }
  if(!shadows.length)return;
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const context=canvas.getContext('2d'), gradient=context.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(27,32,25,.51)');gradient.addColorStop(.31,'rgba(31,40,30,.30)');gradient.addColorStop(1,'rgba(29,38,29,0)');
  context.fillStyle=gradient;context.fillRect(0,0,64,64);
  const shadow=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  instanceGroup(THREE,group,geometry,shadow,shadows,'Tree contact shadows');
}

function addFurniture(THREE, group, world, geography) {
  const random=randomSequence(1636), stems=[], feet=[], caps=[], globes=[], seats=[], supports=[];
  const bridgeStone=[], bridgeBrick=[], balusters=[];
  const object=new THREE.Object3D(), occupied=new Map();
  function occupiedNear(x,z,spacing) {
    const cell=12, gx=Math.floor(x/cell), gz=Math.floor(z/cell), steps=Math.ceil(spacing/cell);
    for(let a=gx-steps;a<=gx+steps;a++) for(let b=gz-steps;b<=gz+steps;b++) {
      for(const item of occupied.get(a+','+b)||[]) if (Math.hypot(item[0]-x,item[1]-z)<spacing) return true;
    }
    const key=gx+','+gz;
    if (!occupied.has(key)) occupied.set(key,[]);
    occupied.get(key).push([x,z]);
    return false;
  }
  function piece(bucket,x,y,z,sx,sy,sz,ry=0,rx=0) {
    object.position.set(x,y,z);
    object.rotation.set(rx,ry,0,'YXZ');
    object.scale.set(sx,sy,sz);
    object.updateMatrix();
    bucket.push({matrix:object.matrix.clone()});
  }
  function lamp(x,z) {
    piece(feet,x,.19,z,.16,.25,.16);
    piece(feet,x,.52,z,.115,.40,.115);
    piece(stems,x,1.96,z,.06,2.86,.06);
    piece(caps,x,3.42,z,.17,.14,.17);
    piece(globes,x,3.67,z,.21,.28,.21);
    piece(caps,x,3.93,z,.15,.11,.15);
    piece(stems,x,4.02,z,.035,.13,.035);
  }
  function bench(x,z,angle) {
    function local(bucket,lx,y,lz,sx,sy,sz,tilt=0) {
      piece(bucket,x+Math.cos(angle)*lx+Math.sin(angle)*lz,y,z-Math.sin(angle)*lx+Math.cos(angle)*lz,sx,sy,sz,angle,tilt);
    }
    for(let i=0;i<4;i++) local(seats,0,.54,-.22+i*.145,1.68,.055,.12);
    for(let i=0;i<3;i++) local(seats,0,.69+i*.108,-.31-i*.012,1.68,.085,.044,-.11);
    for(const side of [-.63,.63]) {
      local(supports,side,.32,0,.055,.44,.45);
      local(supports,side,.75,-.29,.045,.52,.047,-.11);
      local(supports,side,.68,.08,.041,.045,.40);
    }
  }
  for (const road of world.roads||[]) {
    const foot=pathKind(road.kind), line=road.line||[], width=roadWidth(road);
    if(line.length<2) continue;
    let next=foot?7+random()*14:13+random()*18;
    for(let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
      if(!len) continue;
      const tx=dx/len, tz=dz/len;
      for(;next<len;next+=foot?32:44) {
        const side=random()<.5?-1:1, offset=width*.5+(foot?.90:1.05);
        const x=a[0]+next*tx-tz*side*offset, z=a[1]+next*tz+tx*side*offset;
        const yard=x>-265 && x<240 && z< -190 && z> -635;
        const river=z>20 && z<300 && x<180;
        if(foot && !yard && !river) continue;
        if(geography.blocked([x,z]) || geography.paved([x,z],s=>s.kind==='road' && s.type!=='RD-TRAF-ISLAND')) continue;
        if(occupiedNear(x,z,foot?17:23)) continue;
        if (foot && random()<.48) {
          const facing=Math.atan2(-tz*side,tx*side)+Math.PI;
          bench(x,z,facing);
        } else lamp(x,z);
      }
      next-=len;
    }
  }
  // Straight sections between the surveyed abutments. The Weeks pedestrian
  // crossing has open limestone balusters. The neighboring Anderson road bridge
  // has solid brick parapets capped with light stone.
  const bridges=[
    {ends:[[-58.9,237.7],[-126.6,323.4]],halfWidth:4.0,open:true},
    {ends:[[-472.0,173.4],[-528.1,262.8]],halfWidth:9.35,open:false},
  ];
  for(const bridge of bridges) {
    const [a,b]=bridge.ends, dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz), tx=dx/length,tz=dz/length;
    const heading=Math.atan2(tx,tz);
    for(const side of [-1,1]) {
      const x=(a[0]+b[0])*.5+tz*side*bridge.halfWidth,z=(a[1]+b[1])*.5-tx*side*bridge.halfWidth;
      piece(bridgeStone,x,.205,z,.43,.29,length,heading);
      piece(bridgeStone,x,1.11,z,.48,.16,length,heading);
      if(bridge.open) {
        const count=Math.floor(length/.54);
        for(let j=0;j<count;j++){
          const distance=length*((j+.5)/count-.5);
          piece(balusters,x+tx*distance,.69,z+tz*distance,.16,.74,.16);
        }
      } else piece(bridgeBrick,x,.71,z,.37,.76,length,heading);
      const bays=6;
      for(let j=0;j<=bays;j++){
        const distance=length*(j/bays-.5), px=x+tx*distance, pz=z+tz*distance;
        piece(bridgeStone,px,.69,pz,.64,1.22,.72,heading);
        piece(bridgeStone,px,1.33,pz,.76,.12,.85,heading);
        if(j%2===0)lamp(px,pz);
      }
    }
  }
  const iron=new THREE.MeshStandardMaterial({color:0x354039,metalness:.32,roughness:.7});
  const timber=new THREE.MeshStandardMaterial({color:0x967053,roughness:.85});
  const glass=new THREE.MeshStandardMaterial({color:0xfff1ca,emissive:0xa19265,emissiveIntensity:.25,roughness:.5});
  const cylinder=new THREE.CylinderGeometry(.76,1,1,8);
  instanceGroup(THREE,group,cylinder,iron,stems,'Lamp shafts');
  instanceGroup(THREE,group,cylinder,iron,feet,'Cast iron lamp bases');
  instanceGroup(THREE,group,new THREE.CylinderGeometry(.73,1,1,8),iron,caps,'Lamp finials');
  instanceGroup(THREE,group,new THREE.SphereGeometry(1,9,6),glass,globes,'Opal lamp globes');
  const box=new THREE.BoxGeometry();
  const paleStone=new THREE.MeshStandardMaterial({color:0xcac4ae,roughness:.9});
  instanceGroup(THREE,group,box,paleStone,bridgeStone,'River bridge limestone rails');
  instanceGroup(THREE,group,box,new THREE.MeshLambertMaterial({color:0x855f52}),bridgeBrick,'Anderson brick parapets');
  const profile=[[.68,-.5],[.66,-.44],[.39,-.37],[.37,-.24],[.65,-.08],[.74,.06],[.59,.23],[.39,.34],[.51,.41],[.68,.45],[.68,.5]];
  const baluster=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),8);
  instanceGroup(THREE,group,baluster,paleStone,balusters,'Weeks footbridge balustrades');
  instanceGroup(THREE,group,box,timber,seats,'Wooden bench slats');
  instanceGroup(THREE,group,box,iron,supports,'Bench frames');
}

export async function addEnvironment(THREE,scene,world) {
  const group=new THREE.Group();
  group.name='Cambridge landscape';
  const textures=new Map(), loader=new THREE.TextureLoader();
  function texture(file,repeat) {
    if (!textures.has(file)) {
      const map=loader.load(new URL(`../assets/environment/${file}.webp`,import.meta.url).href);
      map.colorSpace=THREE.SRGBColorSpace;
      if (repeat) {map.wrapS=THREE.RepeatWrapping;map.wrapT=THREE.RepeatWrapping;}
      map.anisotropy=4;
      textures.set(file,map);
    }
    return textures.get(file);
  }
  const geography={
    paved:polygonIndex(world.surfaces||[]),
    blocked:polygonIndex([...(world.buildings||[]),...(world.water||[]).map(item=>item.ring?item:{ring:item})]),
  };
  const response=await fetch(new URL('../assets/environment/lawns.json',import.meta.url));
  if(!response.ok)throw Error('Could not load the campus lawn geometry');
  const landscape=await response.json();
  const smith=smithCourt(world);
  if(smith){
    landscape.lawns.push(...smith.holes.map(ring=>({ring})));
    addSmithGarden(THREE,group,smith);
  }
  addSurfaces(THREE,group,world,texture,geography,landscape);
  addYardRopes(THREE,group,landscape.lawns);
  addPlanting(THREE,group,world,texture);
  addFurniture(THREE,group,world,geography);
  scene.add(group);
  return group;
}
