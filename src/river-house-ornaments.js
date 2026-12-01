import { loadAsset } from './load-asset.js';

const meshURL = new URL('../assets/river-house-ornaments.bin', import.meta.url);

// The local positive Z axis faces away from each surveyed facade. Both banners
// are attached above the court entrance, clear of the Stone Hall passage.
export const ornamentSites = [
  {model:'smith',name:'Veritas sundial on Smith Hall',x:-353.55,z:17.57,nx:-.5265,nz:.8502,y:0},
  {model:'mather',name:'Francis von Stade clock and stair bay',x:156.5,z:274.1,nx:-.338,nz:.941,y:0,depth:.90},
  ...[-2.17,1.29].map((u,i)=>({
    model:'stone',name:'Stone Hall court banner '+(i+1),x:-26.45,z:52.65,nx:.9145,nz:.4046,y:8.28,u,depth:.49,
  })),
  ...[-1.97,1.97].map((u,i)=>({
    model:'urn',name:'Fly Club Gate flame urn '+(i+1),x:-192.77,z:95.49,nx:.011,nz:1,y:4.13,u,
  })),
];

export function readOrnamentGeometry(THREE, bytes) {
  const view=new DataView(bytes), decoder=new TextDecoder();
  const nameAt=(offset,length)=>decoder.decode(new Uint8Array(bytes,offset,length)).replace(/\0+$/,'');
  if (nameAt(0,4)!=='RHO1') throw new Error('Unsupported River House ornament asset');
  const geometries=new Map(), palette=new Map();
  for(let offset=4; offset<bytes.byteLength;){
    const model=nameAt(offset,8),count=view.getUint32(offset+8,true),indices=view.getUint32(offset+12,true);
    offset+=16;
    const position=new Float32Array(count*3),normal=new Int8Array(count*3),color=new Uint8Array(count*3);
    for(let i=0;i<count;i++,offset+=12){
      const rgb=(view.getUint8(offset+9)<<16)|(view.getUint8(offset+10)<<8)|view.getUint8(offset+11);
      if(!palette.has(rgb)){
        const tint=new THREE.Color(rgb);
        palette.set(rgb,[tint.r,tint.g,tint.b].map(value=>Math.round(value*255)));
      }
      color.set(palette.get(rgb),i*3);
      for(let j=0;j<3;j++){
        position[i*3+j]=view.getInt16(offset+j*2,true)/1000;
        normal[i*3+j]=view.getInt8(offset+6+j);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
    geometry.setAttribute('normal',new THREE.BufferAttribute(normal,3,true));
    geometry.setAttribute('color',new THREE.BufferAttribute(color,3,true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes,offset,indices),1));
    geometry.computeBoundingSphere();
    geometries.set(model,geometry);
    offset+=indices*2;
  }
  return geometries;
}

// Use the same projection and masonry as the adjacent 437-1 survey triangles
// so the mortar courses run continuously between the paired Smith chimneys.
export function addOrnamentSurfaces(batch, world, frame) {
  const smith=world.meshes.find(mesh=>mesh.id==='437-1');
  if(smith){
    const s=ornamentSites[0],f=frame(s.x,s.z,s.nx,s.nz);
    const [cx,cz]=smith.center;
    batch.setHouse('kirkland');
    const wall=(l,r,y,h,d)=>{
      const points=[f.at(l,y,d),f.at(r,y,d),f.at(r,y+h,d),f.at(l,y+h,d)];
      const uv=p=>[((p[0]-cx)*f.nz-(p[2]-cz)*f.nx)/5.6,p[1]/4.9];
      for(const ids of [[0,1,2],[0,2,3]]){
        const tri=ids.map(i=>points[i]);
        batch.tri('../textures/kirk-masonry',0xffffff,tri,tri.map(uv));
      }
    };
    wall(-2,2,14.76,1.71,.030);
    wall(-2,2,14.76,1.71,-.131);
    for(const [u,w] of [[-2.4,1.165],[2.3,1.27]]){
      wall(u-w/2,u+w/2,15.31,2.88,.110);
      for(const side of [-1,1]){
        const edge=u+side*(w/2-.078);
        wall(edge-.078,edge+.078,15.31,2.88,.166);
      }
      wall(u-w/2-.02,u+w/2+.02,15.30,.075,.13);
      wall(u-w/2-.03,u+w/2+.03,18.15,.065,.16);
      wall(u-w/2-.045,u+w/2+.045,18.215,.060,.19);
    }
  }
  const s=ornamentSites[1],f=frame(s.x,s.z,s.nx,s.nz), d=s.depth;
  batch.setHouse('mather');
  const panel=(x,y,w,h,brightness)=>{
    batch.panel(f,'../river-east-fronts/mather-concrete',x,y,d+.005,w-.018,h-.018,brightness,[w/2.4,h/2.7]);
  };
  for(const [i,y] of [0,2.8,5.65,8.5,11.35,14.2].entries()){
    const h=[2.8,2.85,2.85,2.85,2.85,2.3][i];
    panel(-1.575,y,1.95,h,0xf2debf);
    panel(1.575,y,1.95,h,0xf4e2c3);
    if(i>=4)panel(0,y,1.2,h,0xf5e3c6);
  }
  for(const sign of [-1,1])panel(sign*1.56,16.50,1.98,.58,0xf0ddbf);
  batch.panel(f,'../references/river-house-ornament/mather-stair-glazing',0,2.91,d-.055,1.04,8.32);
}

export async function addRiverHouseOrnaments(THREE, scene) {
  const geometries=readOrnamentGeometry(THREE,await loadAsset(meshURL,'arrayBuffer'));
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const burnished=new THREE.MeshPhongMaterial({
    vertexColors:true,side:THREE.DoubleSide,specular:0x6e5437,shininess:34,
  });
  const group=new THREE.Group();
  group.name='River House architectural ornaments';
  for(const site of ornamentSites){
    const angle=Math.atan2(site.nx,site.nz),u=site.u??0,d=site.depth??0;
    const mesh=new THREE.LOD();
    const distant={smith:'smith-lo',mather:'matherlo',stone:'stone-lo',urn:'urn-lo'}[site.model];
    for(const [model,distance] of [[site.model,0],[distant,site.model==='mather'?105:70]]){
      const solid=new THREE.Mesh(geometries.get(model),site.model==='mather'?burnished:material);
      solid.userData.noPlayerCollision=true;
      solid.castShadow=true;
      solid.receiveShadow=true;
      solid.visible=distance===0;
      mesh.addLevel(solid,distance,.12);
    }
    mesh.name=site.name;
    mesh.rotation.y=angle;
    mesh.position.set(site.x+Math.cos(angle)*u+Math.sin(angle)*d,site.y,
                      site.z-Math.sin(angle)*u+Math.cos(angle)*d);
    mesh.userData.noPlayerCollision=true;
    group.add(mesh);
  }
  scene.add(group);
}
