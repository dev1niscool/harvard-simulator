// Cambridge meshes 333-7 and 405-20, with rectified original exterior photos.
import {loadAsset} from './load-asset.js';
import {groundWalls,entranceFrame,clipHeight,box,gable,shaft,masonryBands} from './yard-upgrades.js';

const cream=0xd4cbb6,stone=0xb6aa92,brick=0x986751,iron=0x454740;
const ids=new Set(['333-7','405-20']);
function batch(T) {
  const buckets=new Map(),loader=new T.TextureLoader(),colors=new Map();
  function tri(key,tint,a,b,c,uvA=[0,0],uvB=[1,0],uvC=[0,1]) {
    if(!buckets.has(key))buckets.set(key,{pos:[],color:[],uv:[]});
    if(!colors.has(tint))colors.set(tint,new T.Color(tint));
    const bucket=buckets.get(key),col=colors.get(tint);
    bucket.pos.push(...a,...b,...c);bucket.uv.push(...uvA,...uvB,...uvC);
    for(let i=0;i<3;i++)bucket.color.push(col.r,col.g,col.b);
  }
  function quad(key,tint,a,b,c,d) {tri(key,tint,a,b,c);tri(key,tint,a,c,d);}
  function finish(){
    const root=new T.Group();root.name='Barker Center and Malkin Athletic Center';
    for(const [key,data] of buckets){
      const standard={vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1};
      if(key!=='solid'){
        const tex=loader.load(new URL('../assets/barker-malkin/'+key+'.webp',import.meta.url).href);
        tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=4;
        standard.map=tex;
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(data.color,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));g.computeVertexNormals();
      const mesh=new T.Mesh(g,new T.MeshLambertMaterial(standard));mesh.name=key;mesh.receiveShadow=true;root.add(mesh);
    }
    return root;
  }
  return {tri,quad,finish};
}
function axes(angle){const r=angle*Math.PI/180;return {nx:Math.sin(r),nz:-Math.cos(r),ux:Math.cos(r),uz:Math.sin(r)};}
function facing(n,a){return n[0]*a.nx+n[1]*a.nz;}
function along(p,a){return p[0]*a.ux+p[2]*a.uz;}
function outward(p,a){return p[0]*a.nx+p[2]*a.nz;}
function project(builder,raw,b,isRotunda) {
  const athletic=b.id==='405-20',axis=axes(athletic?114:192);
  for(let i=0;i<raw.length;i+=9){
    const pts=[[raw[i],raw[i+1],raw[i+2]],[raw[i+3],raw[i+4],raw[i+5]],[raw[i+6],raw[i+7],raw[i+8]]];
    const [a,b,c]=pts,u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
    const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],m=Math.hypot(nx,nz);
    if(m<.04||Math.abs(ny)>.12*m)continue;
    const n=[nx/m,nz/m],h=athletic?22.84:isRotunda?7.62:12.23,low=Math.min(...pts.map(p=>p[1]));
    if(low>=h-.07)continue;
    const front=facing(n,axis)>.95&&(athletic||outward(a,axis)>-202.10),z=isRotunda?'barker-rotunda':athletic?(front?'malkin-front':'malkin-bay'):(front?'barker-street':'barker-bay');
    let poly=clipHeight(pts,h,false);if(poly.length<3)continue;
    if(isRotunda) {
      const base=clipHeight(poly,1.94,false).map(p=>[p[0]+n[0]*.063,p[1],p[2]+n[1]*.063]);
      for(let k=1;k<base.length-1;k++)builder.tri('solid',brick,base[0],base[k],base[k+1]);
      poly=clipHeight(poly,1.94,true);
    }
    const org=Math.atan2(pts[0][0]-194.11,pts[0][2]+155.72);
    const uv=p=>{
      if(isRotunda){
        let d=Math.atan2(p[0]-194.11,p[2]+155.72)-org;
        if(d>Math.PI)d-=Math.PI*2;if(d< -Math.PI)d+=Math.PI*2;
        return [(org+d)*15/(Math.PI*2),(p[1]-1.94)/5.69];
      }
      if(front)return [Math.max(.001,Math.min(.999,athletic?(67.22-along(p,axis))/46.35:(-130.82-along(p,axis))/53.35)),p[1]/h];
      return [(-n[1]*p[0]+n[0]*p[2])/(athletic?4.60:3.6),p[1]/h];
    };
    // Offset after UV calculation so the textured skin sits on the measured face.
    for(let k=1;k<poly.length-1;k++){
      const tri=[poly[0],poly[k],poly[k+1]],raised=tri.map(p=>[p[0]+n[0]*.060,p[1],p[2]+n[1]*.060]);
      builder.tri(z,0xffffff,...raised,...tri.map(uv));
    }
  }
}
function ledge(B,F,u,y,w,depth,color) {
  box(B,F,u,y,depth*.5,w,.17,depth,color);box(B,F,u,y+.16,depth*.67,w+.07,.14,depth*1.32,cream);
}
function malkin(B,b,raw) {
  const walls=groundWalls(raw),front=entranceFrame(walls,b.ring,114,.5);if(!front)return;
  for(const dir of [24,114,204,294]){
    const f=entranceFrame(walls,b.ring,dir,.5);if(!f)continue;
    const w=(dir===24||dir===204)?47.23:46.15;
    ledge(B,f,0,21.97,w,.45,stone);
    for(let j=-w/2+.32;j<w/2;j+=.61)box(B,f,j,21.76,.25,.19,.25,.32,cream);
  }
  for(let i=0;i<6;i++)box(B,front,0,.015,1.80-i*.31,22.9,.15*(i+1),.80,stone);
  // These five entrances occupy the center openings in the assessor photograph.
  for(const offset of [-10.28,-5.14,0,5.14,10.28]){
    const width=2.11,top=3.90;
    for(const side of [-1,1])box(B,front,offset+side*(width+.10)/2,.93,.18,.15,top-.93,.24,cream);
    ledge(B,front,offset,top,width+.50,.34,stone);
    gable(B,front,offset,top+.28,.18,width+.58,.68,.39,cream);
  }
  for(const u of [-13.1,0,13.1]){
    for(const v of [.25,1.18,2.15])box(B,front,u,1.06-v*.30,v,.054,1.02,.054,iron);
    const a=front(u,2.065,.22),c=front(u,1.49,2.16);
    for(const side of [-.029,.029]){const b=front(u+side,2.065,.22),d=front(u+side,1.49,2.16);B.quad('solid',iron,a,b,d,c);}
  }
  for(const sign of [-1,1]) {
    const u=sign*14.45;
    box(B,front,u,4.84,.20,.25,.46,.4,iron);box(B,front,u,5.10,.43,.12,.19,.50,iron);
    box(B,front,u,5.16,.63,.34,.54,.30,0xc5b69a);box(B,front,u,5.66,.63,.45,.12,.43,iron);
    for(const edge of [-1,1])box(B,front,u+.16*edge,5.13,.76,.036,.55,.04,iron);
  }
  masonryBands(B,raw,[1.30,9.70,14.22],0xb8a589);
}
function barker(B,b,raw,porch) {
  const walls=groundWalls(raw),front=entranceFrame(walls,b.ring,12,.45);
  if(front){
    // Courtyard entrance steps and the paired pale supports beneath the balcony.
    for(let i=0;i<4;i++)box(B,front,0,.02,1.30-i*.32,3.62,.15*(i+1),.75,stone);
    box(B,front,0,.62,.18,1.88,2.73,.32,0x56432f);
    for(const s of [-1,1]){
      box(B,front,s*1.23,.62,.69,.36,.27,.38,stone);shaft(B,front,s*1.23,.69,.88,2.88,.151,cream);
      box(B,front,s*1.23,3.71,.69,.43,.21,.41,cream);
    }
    box(B,front,0,3.92,.51,3.23,.31,1.21,cream);
    for(let i=0;i<13;i++)box(B,front,-1.43+i*.238,4.21,1.03,.05,.60,.055,iron);
    box(B,front,0,4.79,1.04,3.11,.10,.10,iron);
  }
  const south=axes(192),extent=b.ring.map(([x,z])=>x*south.ux+z*south.uz);
  const min=Math.min(...extent),width=Math.max(...extent)-min;
  for(const along of [-177.78,-137.40]) {
    const F=entranceFrame(walls,b.ring,192,(along-min)/width);if(!F)continue;
    B.tri('barker-pediment',0xffffff,F(-6.32,12.21,.073),F(6.32,12.21,.073),F(0,16.23,.073),[1,.004],[0,.004],[.50,.995]);
    for(const sign of [-1,1]){
      const p=F(sign*6.32,12.22,.10),q=F(0,16.27,.10);
      B.quad('solid',cream,p,q,[q[0],q[1]+.13,q[2]],[p[0],p[1]+.13,p[2]]);
    }
    ledge(B,F,0,12.02,12.9,.20,stone);
  }
  const f=(ux,uy,d)=>[194.11+south.ux*ux+south.nx*d,uy,-155.72+south.uz*ux+south.nz*d];
  // The visible rotunda columns follow the independently surveyed circular annex.
  for(let j=0;j<15;j++){
    const a=2*Math.PI*j/15,co=Math.cos(a),si=Math.sin(a);if(si<-.86)continue;
    const F=(u,y,v)=>f(co*(6.82+v)-si*u,y,si*(6.82+v)+co*u);
    box(B,F,0,1.82,.0,.51,.23,.48,stone);shaft(B,F,0,.04,2,5.21,.19,cream);box(B,F,0,7.17,.035,.57,.26,.49,cream);
  }
  // The ring at the rotunda is visibly lighter than the brick plinth.
  masonryBands(B,porch,[1.84,2.13,7.26,7.48],cream);
}
export async function addBarkerMalkin(T,scene,world){
  const data=new Float32Array(await loadAsset(new URL('../assets/structures.bin',import.meta.url),'arrayBuffer'));
  const B=batch(T);
  for(const b of world.buildings.filter(b=>ids.has(b.id))){
    const parts=b.meshes.map(i=>{const r=world.meshes[i];return data.subarray(r.start*3,(r.start+r.count)*3);});
    parts.forEach((raw,i)=>project(B,raw,b,i===1&&b.id==='333-7'));
    if(b.id==='333-7'&&parts.length>1)barker(B,b,parts[0],parts[1]);
    if(b.id==='405-20'&&parts[0])malkin(B,b,parts[0]);
  }
  const root=B.finish();scene.add(root);return root;
}
