// Harvard College's Yard panoramas show a darker, speckled walk in the Old
// Yard, clipped fescue and windblown leaves caught along the exposed brick.
// See assets/references/yard-arrival/{old-yard-surface,theatre-edging}.webp.
import {isOldYardLawn,isTheatreLawn} from './yard-arrival.js';

function shade(material,variant,uniforms,body) {
  if(!material)return;
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  const declarations=Object.keys(uniforms).map(name=>'uniform sampler2D '+name+';').join('\n');
  material.customProgramCacheKey=()=>key+'-yard-'+variant;
  material.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=declarations+'\n'+shader.fragmentShader.replace(
      '#include <map_fragment>','#include <map_fragment>\n'+body);
  };
  material.needsUpdate=true;
}

// The City's "unpaved" polygon continues well beyond the Yard. Fade the
// correction out on the approaches, according to distance from the OSM lawns.
// A narrow matching underlay bridges slivers where the two surveys disagree.
function oldWalks(T,group,edges,gravel,aggregate) {
  if(!gravel||!aggregate)return;
  // The largest sliver is about three metres across near the north lawns.
  // Keep it half a millimetre below the walk to avoid a contact-shadow seam.
  const apron=3.2;
  const size=256,field=new Uint8Array(size*size),positions=[],uv=[],indices=[];
  for(const {x,z,dx,dz,length,nx,nz,old} of edges) {
    if(!old)continue;
    const n=positions.length/3;
    for(const [along,width] of [[-apron,0],[length+apron,0],[length+apron,apron],[-apron,apron]]) {
      const px=x+dx*along-nx*width,pz=z+dz*along-nz*width;
      positions.push(px,.0905,pz);uv.push(px/3.6,-pz/3.6);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
    for(let s=0;s<=Math.ceil(length);s++) {
      const cx=Math.round(x+dx*s)+136,cz=Math.round(z+dz*s)+495;
      for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
        const k=(cz+j)*size+cx+i;
        field[k]=Math.max(field[k],255-4*(i*i+j*j));
      }
    }
  }
  if(!indices.length)return;
  const mask=new T.DataTexture(field,size,size,T.RedFormat);
  mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  // Share the existing material so the Pusey and skylight hooks installed
  // on Ground · gravel also apply to these strips exactly once.
  const mesh=new T.Mesh(geometry,gravel);
  mesh.name='Old Yard path margins';mesh.receiveShadow=true;group.add(mesh);
  shade(gravel,'old-walks',{oldYard:{value:mask},yardStone:{value:aggregate}},`
    vec2 yardMetres=vMapUv*vec2(3.6,-3.6);
    float paved=smoothstep(.04,.68,texture2D(oldYard,(yardMetres+vec2(136.5,495.5))/256.).r);
    if(paved>0.){
      vec3 chips=texture2D(yardStone,vMapUv*(3.6/1.36)).rgb;
      vec3 stone=vec3(.154,.151,.148)+1.7*(chips-vec3(.26,.244,.232));
      diffuseColor.rgb=mix(diffuseColor.rgb,max(vec3(.035),stone)*(.57+1.13*diffuseColor.g),paved);
    }`);
}

function lawnEdges(lawns) {
  const edges=[];
  for(const patch of lawns) {
    const old=isOldYardLawn(patch);
    if(!old&&!isTheatreLawn(patch))continue;
    const ring=patch.ring;
    const sign=Math.sign(ring.reduce((a,[x,z],i)=>{
      const [xx,zz]=ring[(i+1)%ring.length];return a+x*zz-z*xx;
    },0));
    for(let i=0;i<ring.length;i++) {
      const [x,z]=ring[i],[xx,zz]=ring[(i+1)%ring.length];
      const length=Math.hypot(xx-x,zz-z);
      if(length<.01)continue;
      const dx=(xx-x)/length,dz=(zz-z)/length;
      edges.push({x,z,dx,dz,length,nx:-sign*dz,nz:sign*dx,old});
    }
  }
  return edges;
}

// A quarter-metre mask follows the surveyed brick edge and the actual seat
// transforms. Grass blades break up the soft transition to worn soil.
function wornTurf(T,group,edges) {
  const width=1024,height=768,data=new Uint8Array(width*height);
  function dab(x,z,r) {
    const u=(x+128)*4-.5,v=(z+474)*4-.5;
    for(let j=Math.ceil(v-r);j<=v+r;j++)for(let i=Math.ceil(u-r);i<=u+r;i++){
      const index=j*width+i;
      const falloff=1-((i-u)**2+(j-v)**2)/(r*r);
      data[index]=Math.max(data[index],255*falloff);
    }
  }
  for(const {x,z,dx,dz,length} of edges){
    for(let s=0;s<=length;s+=.18)dab(x+dx*s,z+dz*s,1.37);
  }
  const matrix=new T.Matrix4();
  for(const name of ['Old Yard slatted side chairs','Old Yard low armchairs']){
    const chairs=group.getObjectByName(name);
    if(!chairs)continue;
    for(let i=0;i<chairs.count;i++){
      chairs.getMatrixAt(i,matrix);
      dab(matrix.elements[12],matrix.elements[14],4.8);
    }
  }
  const map=new T.DataTexture(data,width,height,T.RedFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

export function addYardGroundDetail(T,group,lawns) {
  const material=key=>group.getObjectByName('Ground · '+key)?.material;
  const grass=material('yardTurf'),theatre=material('theatrePath'),gravel=material('gravel');
  const edges=lawnEdges(lawns);
  oldWalks(T,group,edges,gravel,theatre?.map);
  // A second, rotated scale of the existing local texture breaks up repeated
  // rows. A low-frequency value field gives patches of richer and drier turf.
  const broad={yardGrain:{value:gravel?.map}};
  if(gravel?.map){
    shade(grass,'fescue',{...broad,yardFootfall:{value:wornTurf(T,group,edges)}},`
      vec2 turned=mat2(.8,.6,-.6,.8)*vMapUv;
      float growth=texture2D(yardGrain,turned*.142).g-.379;
      float blades=texture2D(map,turned*.57).g-.159;
      vec3 tint=vec3(.96,1.03,.92)+vec3(7.4,4.9,2.8)*clamp(growth,-.062,.062);
      diffuseColor.rgb*=tint*clamp(1.+4.2*blades,.63,1.46);
      vec2 turf=vMapUv*vec2(1.85,-1.85);
      float wear=texture2D(yardFootfall,(turf+vec2(128.,474.))/vec2(256.,192.)).r;
      float exposed=wear*smoothstep(.19,1.04,wear+growth*6.-blades*7.);
      vec3 earth=vec3(.138,.097,.057)*clamp(1.+blades*8.,.45,1.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,earth,exposed*.78);`);
    shade(theatre,'aggregate',broad,`
      float grit=texture2D(yardGrain,mat2(.8,.6,-.6,.8)*vMapUv*.25).g-.379;
      vec3 stone=vec3(.211,.205,.202)+1.85*(diffuseColor.rgb-vec3(.26,.244,.232));
      diffuseColor.rgb=max(vec3(.04),stone)*(1.+1.9*grit);`);
  }
  addVerge(T,group,edges);
}

// Both shapes are built at their real size in metres. The folded fan catches
// light on one side, so leaves read as curled rather than flat decals.
function vergeGeometry(T,leaf) {
  const positions=[],colors=[],indices=[];
  function vertex(x,y,z,v){
    positions.push(x,y,z);colors.push(v,v,v);
  }
  if(leaf) {
    const rim=[[-.001,-.056],[-.003,-.022],[-.023,-.021],[-.018,-.01],
      [-.041,.006],[-.022,.009],[-.026,.028],[-.012,.019],[.001,.048],
      [.012,.022],[.024,.028],[.021,.011],[.039,.005],[.017,-.008],
      [.025,-.02],[.003,-.022],[.001,-.056]];
    vertex(0,.006,0,.94);
    rim.forEach(([x,z],i)=>{
      vertex(x,Math.abs(x)*.25+.04*Math.abs(z),z,.66+.25*Math.sin(i*9));
      indices.push(0,i+1,(i+1)%rim.length+1);
    });
  }else{
    for(let i=0;i<5;i++) {
      const a=i*2.4,s=Math.sin(a),c=Math.cos(a);
      vertex(c*.022-s*.005,0,s*.022+c*.005,.39);
      vertex(c*.022+s*.005,0,s*.022-c*.005,.39);
      vertex(c*.044,.036+.016*s,s*.044,1);
      indices.push(3*i,3*i+1,3*i+2);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function addVerge(T,group,edges) {
  const tiles=new Map(),span=36;
  let state=4127;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const leaves=[0xc48342,0x965f33,0xe6af54,0xbf9656,0xd9a566,0xbb9237];
  const stems=[0x89a747,0x638532,0x90a644,0x7b8d3f];
  function place(kind,x,y,z,tint) {
    const col=Math.floor(x/span),row=Math.floor(z/span),key=col+','+row;
    if(!tiles.has(key))tiles.set(key,{x:(col+.5)*span,z:(row+.5)*span,grass:[],leaf:[]});
    const tile=tiles.get(key);
    tile[kind].push([x-tile.x,y,z-tile.z,random()*6.283,.68+.63*random(),tint]);
  }
  for(const {x,z,dx,dz,nx,nz,length,old} of edges) {
    for(let s=random()*.17;s<length;s+=.06+random()*.25) {
      const d=.022+random()**3*.21;
      place('grass',x+dx*s+nx*d,.103,z+dz*s+nz*d,stems[Math.floor(random()*stems.length)]);
    }
    for(let s=random()*1.7;s<length;s+=.36+random()*2.48) {
      const path=random()<.58,d=path?-.18-random()**2*1.12:.11+random()**3*3.25;
      place('leaf',x+dx*s+nx*d,(path&&old) ? .094 : .106,z+dz*s+nz*d,leaves[Math.floor(random()*leaves.length)]);
    }
  }
  // Only draw the nearby groups at walking distance. Each visible tile costs
  // two instanced draws regardless of the number of grass tufts or leaves.
  const geometry={leaf:vergeGeometry(T,true),grass:vergeGeometry(T,false)};
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const matrix=new T.Matrix4(),color=new T.Color(),scale=new T.Vector3();
  for(const tile of tiles.values()) {
    const lod=new T.LOD(),detail=new T.Group();
    lod.name='Yard verge';lod.position.set(tile.x,0,tile.z);
    for(const kind of ['grass','leaf']) {
      if(!tile[kind].length)continue;
      const mesh=new T.InstancedMesh(geometry[kind],material,tile[kind].length);
      tile[kind].forEach(([x,y,z,angle,size,tint],i)=>{
        matrix.makeRotationY(angle).scale(scale.setScalar(size)).setPosition(x,y,z);
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));
      });
      mesh.name=kind==='grass'?'Yard fescue tufts':'Yard fallen leaves';
      mesh.receiveShadow=true;mesh.userData.noPlayerCollision=true;detail.add(mesh);
    }
    lod.addLevel(detail,0);lod.addLevel(new T.Group(),43,.12);group.add(lod);
  }
}
