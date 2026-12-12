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
    const front=facing(n,axis)>.95&&(athletic||outward(a,axis)>-202.10),z=isRotunda?'barker-rotunda':athletic?(front?'malkin-tour-front':'malkin-bay'):(front?'barker-street':'barker-bay');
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
  // The Holyoke Street panorama shows a broad lower flight and a narrower
  // upper flight, with an intermediate landing across the full lower stair.
  const upper=29.9,lower=40.6,step=.34,rise=.16,landing=.85;
  for(let i=0;i<8;i++)box(B,front,0,.025,1.0+(i+.5)*step,upper,(12-i)*rise,step+.018,stone);
  box(B,front,0,.025,.49,upper,12*rise,1.02,stone);
  const middle=1+step*8;
  box(B,front,0,.025,middle+landing/2,lower,4*rise,landing+.025,stone);
  for(let i=0;i<4;i++)box(B,front,0,.025,middle+landing+(i+.5)*step,lower,(4-i)*rise,step+.018,stone);
  for(const sign of [-1,1]) {
    box(B,front,sign*(upper+lower)*.25,.025,middle/2,(lower-upper)/2,4*rise,middle+.02,stone);
    for(const [u,from,to,top,base] of [[sign*11.3,.8,middle-.12,2.90,1.76],[sign*13.5,middle+.45,middle+landing+4*step-.09,1.68,.96]]){
      const a=front(u,top,from),b=front(u,base,to);
      for(const sd of [-.032,.032]){
        const c=front(u+sd,top,from),d=front(u+sd,base,to);
        B.quad('solid',iron,c,d,[d[0],d[1]+.065,d[2]],[c[0],c[1]+.065,c[2]]);
      }
      for(const [v,y] of [[from,top],[to,base]])box(B,front,u,y-.94,v,.062,.98,.065,iron);
      B.quad('solid',iron,a,b,front(u+.06,base,to),front(u+.06,top,from));
    }
  }
  for(const offset of [-9.45,-5.13,-.81,3.51,7.83]){
    const width=2.11,top=5.76,base=1.94;
    for(const side of [-1,1])box(B,front,offset+side*(width+.14)/2,base,.16,.16,top-base,.23,cream);
    ledge(B,front,offset,top,width+.53,.34,stone);
    for(const sign of [-1,1]){
      const u=offset+sign*(width+.66)/2;
      const lower=front(u,top+.29,.37),upper=front(offset,top+.98,.37);
      B.quad('solid',cream,lower,upper,front(offset,top+1.05,.37),front(u,top+.36,.37));
      B.quad('solid',stone,lower,upper,front(offset,top+.98,.075),front(u,top+.29,.075));
    }
  }
  for(const sign of [-1,1]) {
    const u=sign*12.55-.70;
    box(B,front,u,6.84,.20,.25,.46,.4,iron);box(B,front,u,7.10,.43,.12,.19,.50,iron);
    box(B,front,u,7.16,.63,.34,.54,.30,0xb8ac99);box(B,front,u,7.66,.63,.45,.12,.43,iron);
    for(const edge of [-1,1])box(B,front,u+.16*edge,7.13,.76,.036,.55,.04,iron);
  }
  masonryBands(B,raw,[1.30,9.70,14.22],0xb8a589);
}
// Project the sash surrounds back onto the same wall plane and image axes
// as Harvard Planning's 627 × 245 working view of the Harvard Union.
function barkerSashes(B,walls,b,min,width){
  for(const [x,top,mid,base] of [[40,38,86,184],[81,38,88,185],[122,39,89,186],
      [512,49,96,195],[552,50,98,197],[591,51,100,199]]){
    const along=-130.82-x*53.35/627;
    const face=entranceFrame(walls,b.ring,192,(along-min)/width);
    if(!face)continue;
    for(const [l,r] of [[top,mid],[base-55,base]]){
      const y=(245-r)*12.23/245,h=(r-l)*12.23/245;
      for(const sign of [-1,1])box(B,face,sign*.757,y,.109,.092,h,.142,cream);
      box(B,face,0,y,.114,.047,h,.141,stone);
      box(B,face,0,y+h*.51,.125,1.49,.07,.155,cream);
      box(B,face,0,y-.113,.103,1.77,.116,.272,stone);
      box(B,face,0,y+h,.102,1.77,.223,.186,cream);
      box(B,face,0,y+h+.04,.16,.23,.29,.16,stone);
    }
    box(B,face,0,(245-mid-25)*12.23/245,.116,1.44,.29,.151,cream);
  }
  // Each gabled end has contrasting stone quoins at both corners.
  for(const along of [-177.78,-137.40]){
    const face=entranceFrame(walls,b.ring,192,(along-min)/width);
    if(!face)continue;
    for(const s of [-1,1])for(let i=0;i<12;i++){
      const w=i%2?.70:.91;
      box(B,face,s*(6.33-w/2),2.04+i*.815,.082,w,.44,.207,cream);
    }
    ledge(B,face,0,1.65,12.76,.20,stone);
    for(let i=-8;i<=8;i++){
      const x=i*.732;
      box(B,face,x,15.81-Math.abs(x)*.631,.15,.19,.163,.21,cream);
    }
  }
}

// Continuous projecting stone courses span the joints between the survey
// facets. Narrow vertical basement lights sit below the curved reading room.
function rotunda(B,f){
  const pt=(i,y,r)=>f(r*Math.cos(i*Math.PI/24),y,r*Math.sin(i*Math.PI/24));
  for(const [y,h,r,c] of [[.17,.17,6.86,stone],[1.88,.26,6.97,cream],[2.14,.14,7.04,stone],
      [7.29,.12,6.98,stone],[7.41,.31,7.10,cream],[7.72,.135,7.22,stone],[7.85,.06,7.25,iron]]){
    for(let j=0;j<48;j++){
      const a=pt(j,y,r),b=pt(j+1,y,r),c1=pt(j+1,y+h,r),d=pt(j,y+h,r);
      B.quad('solid',c,a,b,c1,d);
      B.quad('solid',c,c1,d,pt(j,y+h,6.47),pt(j+1,y+h,6.47));
      B.quad('solid',stone,a,b,pt(j+1,y,6.56),pt(j,y,6.56));
    }
  }
  for(const a of [.41,1.24,2.08,2.92]){
    const F=(u,y,v)=>f(Math.cos(a)*(6.82+v)-Math.sin(a)*u,y,Math.sin(a)*(6.82+v)+Math.cos(a)*u);
    box(B,F,0,.37,.00,.81,1.37,.13,0x3a3931);
    for(const s of [-1,1])box(B,F,s*.424,.35,.015,.061,1.43,.23,stone);
    for(const y of [.30,1.73])box(B,F,0,y,.036,.97,.09,.28,cream);
    for(let k=-2;k<=2;k++)box(B,F,k*.143,.39,.085,.021,1.33,.054,iron);
  }
}

function barker(B,b,raw) {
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
  barkerSashes(B,walls,b,min,width);
  for(const along of [-177.78,-137.40]) {
    const F=entranceFrame(walls,b.ring,192,(along-min)/width);if(!F)continue;
    // Model the pair of oculi and the four ashlar keys directly. The
    // registration photograph has a tree across one side of the pediment.
    B.tri('../eastern-yard/loeb-brick',0xd8b49f,F(-6.32,12.21,.073),F(6.32,12.21,.073),F(0,16.23,.073),[-2,.006],[2,.006],[0,.88]);
    for(const sign of [-1,1]){
      const p=(x,y,d)=>F(x*sign,12.22+(6.32-x)*.638+y,d);
      for(const [y,h,d,c] of [[-.30,.28,.258,cream],[-.02,.155,.332,stone]]){
        B.quad('solid',c,p(6.32,y,d),p(0,y,d),p(0,y+h,d),p(6.32,y+h,d));
        B.quad('solid',stone,p(6.32,y,d),p(0,y,d),p(0,y,.045),p(6.32,y,.045));
      }
    }
    const point=(a,r,d)=>F(Math.cos(a)*r,13.72+Math.sin(a)*r,d);
    for(let i=0;i<24;i++){
      const a=(i-.5)*Math.PI/12,b=a+Math.PI/12,key=i%6===0;
      B.tri('solid',0x454b4a,F(0,13.72,.10),point(a,.52,.10),point(b,.52,.10));
      B.quad('solid',stone,point(a,.52,.10),point(b,.52,.10),point(b,.52,.20),point(a,.52,.20));
      B.quad('solid',key?cream:brick,point(a,.52,.20),point(b,.52,.20),point(b,key?.89:.71,.20),point(a,key?.89:.71,.20));
    }
    box(B,F,0,13.695,.135,1.03,.044,.05,iron);
    box(B,F,0,13.20,.135,.044,1.03,.05,iron);
    ledge(B,F,0,12.02,12.9,.20,stone);
  }
  const f=(ux,uy,d)=>[194.11+south.ux*ux+south.nx*d,uy,-155.72+south.uz*ux+south.nz*d];
  // The visible rotunda columns follow the independently surveyed circular annex.
  for(let j=0;j<15;j++){
    const a=2*Math.PI*j/15,co=Math.cos(a),si=Math.sin(a);if(si<-.86)continue;
    const F=(u,y,v)=>f(co*(6.82+v)-si*u,y,si*(6.82+v)+co*u);
    box(B,F,0,1.82,.0,.51,.23,.48,stone);shaft(B,F,0,.04,2,5.21,.19,cream);box(B,F,0,7.17,.035,.57,.26,.49,cream);
  }
  rotunda(B,f);
}
export async function addBarkerMalkin(T,scene,world){
  const data=new Float32Array(await loadAsset(new URL('../assets/structures.bin',import.meta.url),'arrayBuffer'));
  const B=batch(T);
  for(const b of world.buildings.filter(b=>ids.has(b.id))){
    const parts=b.meshes.map(i=>{const r=world.meshes[i];return data.subarray(r.start*3,(r.start+r.count)*3);});
    parts.forEach((raw,i)=>project(B,raw,b,i===1&&b.id==='333-7'));
    if(b.id==='333-7'&&parts.length>1)barker(B,b,parts[0]);
    if(b.id==='405-20'&&parts[0])malkin(B,b,parts[0]);
  }
  const root=B.finish();scene.add(root);return root;
}
