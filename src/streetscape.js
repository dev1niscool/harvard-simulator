// Meters east and south of the scene origin. Facade endpoints follow the
// municipal footprints; texture attributions are in assets/street/credits.json.
const asset = name => new URL('../assets/street/' + name, import.meta.url).href;

const facades = [
  ['book', [59.0,-173.8], [48.5,-177.3], 4.8, .14],
  ['crimson', [37.4,-136.4], [32.4,-121.7], 8.6, .4],
  ['coop', [-196.4,-287.5], [-191.1,-299.3], 13.5, .2],
  ['garage-south', [-246.3,-176.3], [-194.3,-149.1], 15.9, .48],
  ['garage-east', [-194.3,-149.1], [-178.6,-186.8], 15.9, .4],
];

// The two angles follow the road centerlines. Each pole is set into an
// adjoining mapped sidewalk. Its precise position is interpretive.
const signs = [
  [-261.27,-181.38,8,2.124,13,-2.678], [-284.28,-122.77,8,2.122,15,.551],
  [-186.75,-141.31,5,-1.102,13,-2.659], [-123.45,-112.55,7,-1.155,13,-2.773],
  [-55.78,-84.04,9,-1.263,2,.322], [4.1,-73.07,14,-1.107,2,-2.82],
  [65.87,-5.32,4,-1.167,13,-2.691], [-17.15,185.05,4,-1.17,3,.561],
  [197.79,188.44,1,-1.462,6,-2.796], [-58.57,88.92,14,1.987,12,-2.816],
  [-151.03,-50.44,7,1.98,15,-2.615], [104.09,-67.93,2,2.344,0,.566],
  [-452.29,122.78,8,-.995,11,-2.809], [-126.06,-264.58,5,2.561,10,-2.267],
];

function panel(T, mat, positions, uvs, indices) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function streetSigns(T, group, material) {
  const pos = [], uv = [], indices = [];
  const poles = new T.InstancedMesh(new T.CylinderGeometry(.042,.055,2.95,8),
    new T.MeshLambertMaterial({color:0x586565}), signs.length);
  signs.forEach(([x,z,first,azimuth,second,crossAngle], i) => {
    poles.setMatrixAt(i,new T.Matrix4().makeTranslation(x,1.47,z));
    for (const [row,angle,height] of [[first,azimuth,2.82],[second,crossAngle,2.58]]) {
      const lowerV = 1 - (row + 1) / 16, upperV = 1 - row / 16;
      for (const side of [1,-1]) {
        const dx=Math.cos(angle)*.73*side, dz=Math.sin(angle)*.73*side;
        const cx=x-dz*.025, cz=z+dx*.025, start=pos.length/3;
        pos.push(cx-dx,height-.105,cz-dz, cx+dx,height-.105,cz+dz,
                 cx+dx,height+.105,cz+dz, cx-dx,height+.105,cz-dz);
        uv.push(0,lowerV,1,lowerV,1,upperV,0,upperV);
        indices.push(start,start+1,start+2,start,start+2,start+3);
      }
    }
  });
  poles.name='Street sign poles';
  group.add(poles,panel(T,material,pos,uv,indices));
}

function lampoon(T,group,photo) {
  // The rounded west end is visible in both the footprint and street images.
  const x=-29.11, z=-69.59, front=-2.74, radius=2.77;
  const brick=new T.MeshLambertMaterial({color:0x9c5435});
  const stone=new T.MeshLambertMaterial({color:0xc3ac85});
  const tile=new T.MeshLambertMaterial({color:0x944c2c});
  const copper=new T.MeshLambertMaterial({color:0x537a68});
  function solid(geometry,material,y) {
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  solid(new T.CylinderGeometry(radius,radius,7.6,32),brick,5.25);
  for (let i=0;i<7;i++) {
    const stepRadius=radius+.92-i*.13;
    const step=new T.Mesh(new T.CylinderGeometry(stepRadius,stepRadius,.21,32),stone);
    step.position.set(x,(i+.5)*.21,z); group.add(step);
  }
  solid(new T.CylinderGeometry(radius+.11,radius+.11,.14,32),stone,8.98);
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=24;i++) {
    const u=i/24, a=front+(.5-u)*2.72, r=radius+.035;
    const px=x+r*Math.cos(a), pz=z+r*Math.sin(a);
    pos.push(px,1.42,pz,px,9.01,pz);
    uv.push(u,0,u,1);
    if(i) {const j=2*i; idx.push(j-2,j-1,j,j,j-1,j+1);}
  }
  group.add(panel(T,photo,pos,uv,idx));
  // The 2025 historical submission shows terracotta tiles and a metal finial.
  const profile=[[0,3.24],[.22,3.27],[.65,3.12],[1.13,2.89],[1.59,2.53],
    [1.97,2.05],[2.3,1.55],[2.53,.94],[2.62,.6]];
  solid(new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),36),tile,9);
  for(let i=1;i<profile.length-1;i++) {
    const [y,r]=profile[i];const band=new T.Mesh(new T.TorusGeometry(r,.038,5,36),stone);
    band.rotation.x=Math.PI/2; band.position.set(x,9+y,z); group.add(band);
  }
  solid(new T.CylinderGeometry(.43,.63,.28,16),copper,11.73);
  solid(new T.OctahedronGeometry(.63),copper,12.3);
  solid(new T.CylinderGeometry(.035,.07,1.15,8),copper,13.02);
}

async function addPaint(T,group) {
  const response=await fetch(asset('markings.bin'));
  if (!response.ok) return;
  const packed=new Int16Array(await response.arrayBuffer());
  const positions=new Float32Array(packed.length/2*3);
  for(let i=0,j=0;i<packed.length;i+=2,j+=3) {
    positions[j]=packed[i]/20;
    positions[j+1]=.109;
    positions[j+2]=packed[i+1]/20;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const material=new T.MeshBasicMaterial({color:0xbebbb1,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Cambridge surveyed crosswalks, stop bars and turn arrows';
  group.add(mesh);
}

export async function addStreetscape(T, scene, world) {
  const group=new T.Group();
  group.name='Harvard Square street details';
  scene.add(group);
  const loader=new T.TextureLoader();
  const material=(file,side=T.DoubleSide)=>{
    const texture=loader.load(asset(file+'.webp'));
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    return new T.MeshLambertMaterial({map:texture,side});
  };
  for(const [name,a,b,height,offset] of facades) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const x=-(b[1]-a[1])/length*offset, z=(b[0]-a[0])/length*offset;
    const points=[a[0]+x,.12,a[1]+z,b[0]+x,.12,b[1]+z,
      b[0]+x,height,b[1]+z,a[0]+x,height,a[1]+z];
    const mesh=panel(T,material(name),points,[0,0,1,0,1,1,0,1],[0,1,2,0,2,3]);
    mesh.name=name+' photograph facade';
    group.add(mesh);
  }
  streetSigns(T,group,material('signs',T.FrontSide));
  lampoon(T,group,material('lampoon'));
  await addPaint(T,group);
  return group;
}
