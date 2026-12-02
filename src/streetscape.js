import {addElJefesExterior} from './el-jefes-exterior.js';
import {addElJefesSidewalk} from './el-jefes-sidewalk.js';
import {addJefesInterior} from './el-jefes-interior.js';
import {addCrimsonFront} from './crimson-front.js';
import {addBookshopFronts} from './bookshop-fronts.js';
import {addGarageFronts} from './garage-fronts.js';
import {addFoodStorefronts} from './food-storefronts.js';
import {addSquareShops} from './square-shops.js';
import {addStorefronts} from './storefronts.js';
// Meters east and south of the scene origin. Facade endpoints follow the
// municipal footprints; texture attributions are in assets/street/credits.json.
const asset = name => new URL('../assets/street/' + name, import.meta.url).href;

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
  addCrimsonFront(T,group,world);
  addBookshopFronts(T,group,world);
  addGarageFronts(T,group,world);
  addStorefronts(T,group);
  addElJefesSidewalk(T,group);
  addJefesInterior(T,group);
  scene.userData.updateElJefesDoors=addElJefesExterior(T,group);
  addSquareShops(T,group);
  addFoodStorefronts(T,group,world);
  streetSigns(T,group,material('signs',T.FrontSide));
  await addPaint(T,group);
  return group;
}
