import {carpenterRampBuilding,carpenterRoutes} from './carpenter-ramp.js';

const rootURL=new URL('../assets/square-landmarks/',import.meta.url);
const smithIds=new Set(['357-2','357-3','357-6','357-10','357-11']);
export const squareReplacement=id=>id==='357-1'||id==='333-2'||carpenterRampBuilding(id);
export function squareLandmarkStyle(id) {
  if(!smithIds.has(id))return null;
  const tower=id==='357-2';
  return {facade:new URL(tower?'smith-wall.webp':'smith-glass.webp',rootURL).href,wall:'stone',wallColor:0xffffff,
    classic:false,slate:false,bay:tower?7.25:1.65,floor:tower?3.70:3.04,landmark:'',trim:0xbcbab0};
}
const concrete=0xc1bbac, weathered=0xaaa796, metal=0x797e7c, charcoal=0x3b413d;
const fAt=(x,z,nx,nz)=>({x,z,nx,nz,pos:(u,y,v)=>[x+nz*u+nx*v,y,z-nx*u+nz*v]});
function toolkit(T) {
  const group=new T.Group(),box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),cyl=new T.CylinderGeometry(1,1,1,16);
  const batches=new Map(),sheets=new Map(),cache=new Map(),obj=new T.Object3D(),rgba=new T.Color(),loader=new T.TextureLoader();
  const up=new T.Vector3(0,1,0);
  function material(name) {
    if(cache.has(name))return cache.get(name);
    const glass=name==='clear',map=name&&name!=='clear'?loader.load(new URL(name+'.webp',rootURL).href):null;
    if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping;}
    const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:glass,opacity:glass?.24:1,depthWrite:!glass});
    cache.set(name,mat);return mat;
  }
  function emit(geo,name,tint){
    const key=geo.uuid+name;
    if(!batches.has(key))batches.set(key,{geo,mat:material(name),transforms:[],colors:[]});
    obj.updateMatrix();const b=batches.get(key);b.transforms.push(obj.matrix.clone());b.colors.push(rgba.setHex(tint).clone());
  }
  function part(f,u,y,v,w,h,d,tint,geo=box,name='',turn=0){
    obj.position.fromArray(f.pos(u,y,v));obj.rotation.set(0,Math.atan2(f.nx,f.nz)+turn,0);
    obj.scale.set(w,h,d);emit(geo,name,tint);
  }
  function rod(a,b,w,d,tint,geo=box){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);obj.position.addVectors(p,q).multiplyScalar(.5);
    const axis=q.sub(p),len=axis.length();if(len<.001)return;
    obj.quaternion.setFromUnitVectors(up,axis.divideScalar(len));obj.scale.set(w,len,d);emit(geo,'',tint);
  }
  function tri(a,b,c,tint,name='',uv=[[0,0],[1,0],[1,1]]){
    const key=name+'-'+tint;
    if(!sheets.has(key))sheets.set(key,{p:[],uv:[],name,tint});
    const s=sheets.get(key);s.p.push(...a,...b,...c);s.uv.push(...uv.flat());
  }
  function quad(a,b,c,d,tint,name='',uv=[[0,0],[1,0],[1,1],[0,1]]){
    tri(a,b,c,tint,name,[uv[0],uv[1],uv[2]]);tri(a,c,d,tint,name,[uv[0],uv[2],uv[3]]);
  }
  function finish(){
    for(const {geo,mat,transforms,colors} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,transforms.length);
      transforms.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i]);});
      mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
    }
    for(const s of sheets.values()){
      const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(s.p,3));geom.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));geom.computeVertexNormals();
      const mat=material(s.name).clone();mat.color.setHex(s.tint);
      const mesh=new T.Mesh(geom,mat);mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;group.add(mesh);
    }
    return group;
  }
  return {part,rod,tri,quad,finish,plane,cyl};
}

const kioskLength=7.10,kioskWidth=4.36;
const kioskCanopy=(u,v)=>3.07+Math.max(0,.96*(1-(v/kioskWidth)**2),.95*(1-(u/2.15)**2));
export function kioskRoofHeight(x,z){
  const dx=x+161.37,dz=z+285.48,u=.346*dx-.938*dz,v=.938*dx+.346*dz;
  return Math.abs(u)<=kioskLength&&Math.abs(v)<=kioskWidth?kioskCanopy(u,v):0;
}

function kiosk(B) {
  // Long axis follows the 1912 headhouse. The two intersecting shallow
  // barrel vaults and rounded horizontal fascia follow the restoration section.
  const f=fAt(-161.37,-285.48,.938,.346),bronze=0x474a42,black=0x303430,soffit=0xc4b797;
  const L=kioskLength,W=kioskWidth,height=kioskCanopy;
  function roofPoint(u,v,underside=false){
    const corner=Math.max(0,(Math.abs(v)-W+.56)/.56),inset=.56*(1-Math.sqrt(Math.max(0,1-corner*corner)));
    const u2=u*(1-inset/L);return f.pos(u2,height(u2,v)-(underside?.17:0),v);
  }
  const nu=36,nv=24;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const a=-L+2*L*i/nu,b=-L+2*L*(i+1)/nu,c=-W+2*W*j/nv,d=-W+2*W*(j+1)/nv;
    B.quad(roofPoint(a,c),roofPoint(b,c),roofPoint(b,d),roofPoint(a,d),0x768176);
    B.quad(roofPoint(a,c,true),roofPoint(a,d,true),roofPoint(b,d,true),roofPoint(b,c,true),soffit);
    if(i===0||i===nu-1){const edge=i===0?a:b;B.quad(roofPoint(edge,c),roofPoint(edge,d),roofPoint(edge,d,true),roofPoint(edge,c,true),bronze);}
    if(j===0||j===nv-1){const edge=j===0?c:d;B.quad(roofPoint(a,edge),roofPoint(b,edge),roofPoint(b,edge,true),roofPoint(a,edge,true),bronze);}
  }
  for(let i=-14;i<=14;i++){
    const u=i*.48;if(Math.abs(u)>L-.2)continue;
    for(let j=0;j<10;j++){
      const a=-W+2*W*j/10,b=-W+2*W*(j+1)/10,p=roofPoint(u,a),q=roofPoint(u,b);
      p[1]+=.012;q[1]+=.012;B.rod(p,q,.025,.028,0x68766d);
    }
  }
  B.part(f,0,.09,0,11.88,.18,5.77,0x8f8c7d);
  function pier(u,v){
    B.part(f,u,.30,v,.43,.56,.43,0x948d7e);
    for(let k=0;k<16;k++){
      const y=.59+k*.164,stone=k===4||k===5||k===10||k===11;
      B.part(f,u,y,v,.44,.154,.44,stone?0xb8ad95:(k%2?0x795344:0x896353));
      if(!stone){const offset=k%2?.105:-.105;B.part(f,u+offset,y,v+.222,.012,.153,.016,0xb3a797);B.part(f,u+offset,y,v-.222,.012,.153,.016,0xb3a797);}
    }
    B.part(f,u,3.20,v,.57,.19,.55,0xc0b399);
  }
  for(const u of [-5.62,-1.84,1.84,5.62])for(const v of [-2.72,2.72])pier(u,v);
  for(const v of [-2.74,2.74]){
    B.part(f,0,1.56,v,11.2,2.80,.018,0x77959a,B.box,'clear');
    for(const u of [-5.63,-4.3,-3.14,-1.86,-.73,.72,1.85,3.1,4.32,5.63]){
      B.part(f,u,1.55,v,.062,2.82,.09,black);
    }
    for(const y of [.19,2.65,2.99])B.part(f,0,y,v,11.57,.074,.13,bronze);
    for(const u of [-.74,.71])B.part(f,u,1.12,v+Math.sign(v)*.09,.035,.44,.09,0x938c71);
  }
  for(const sign of [-1,1]){
    const u=sign*5.63;
    B.part(f,u,1.44,0,.04,2.58,5.32,0x819da0,undefined,'clear');
    for(let j=-2;j<=2;j++)B.part(f,u,1.56,j*.91,.10,2.8,.065,black);
    B.part(f,u,2.85,0,.11,.1,5.45,bronze);
    for(let j=-4;j<4;j++){const a=j*.68,b=(j+1)*.68;B.rod(f.pos(u,height(u,a)-.25,a),f.pos(u,height(u,b)-.25,b),.075,.075,bronze);}
  }
  for(const u of [-5.62,-3.73,-1.84,0,1.84,3.73,5.62])for(const v of [-3.39,3.39]){
    B.part(f,u,3.09,v,.115,.21,1.72,bronze);
    B.part(f,u,2.91,v,.18,.08,.18,0xc7b99a,B.cyl);
  }
  B.part(f,-2.83,.75,-.55,2.65,1.17,.71,0x9c8264);B.part(f,-2.83,1.35,-.55,2.82,.09,.83,0xc4ab87);
  for(const u of [2.18,3.24])B.part(f,u,.86,-1.05,.72,1.56,.09,0x57646a);
}

const passageA=carpenterRoutes[2][0],passageB=carpenterRoutes[2][1];
const pdx=passageB.x-passageA.x,pdz=passageB.z-passageA.z,pl=Math.hypot(pdx,pdz);
function openPassage(points) {
  const across=p=>((p[0]-passageA.x)*pdz-(p[2]-passageA.z)*pdx)/pl;
  const planes=[p=>across(p)-1.67,p=>-across(p)-1.67,p=>4.76-p[1],p=>p[1]-8.32];
  if(planes.some(fn=>points.every(p=>fn(p)>0)))return [points];
  let rest=points;const pieces=[];
  for(const fn of planes){
    const inner=[],outer=[];
    for(let i=0;i<rest.length;i++){
      const a=rest[i],b=rest[(i+1)%rest.length],da=fn(a),db=fn(b);
      (da>0?outer:inner).push(a);
      if((da>0)!==(db>0)){const t=da/(da-db),p=a.map((v,k)=>v+t*(b[k]-v));inner.push(p);outer.push(p);}
    }
    if(outer.length>2)pieces.push(outer);rest=inner;if(rest.length<3)break;
  }
  return pieces;
}
function carpenter(B,data){
  // The Prescott-side rounded studio wing rises on pilotis. The opposite
  // curved volume extends to ground level on Quincy Street.
  for(const row of data.triangles){
    const pts=[row.slice(0,3),row.slice(3,6),row.slice(6,9)],ys=pts.map(p=>p[1]);
    const flat=Math.max(...ys)-Math.min(...ys)<.05,top=Math.max(...ys);
    if(flat&&top>11.7&&top<12.1){const soffit=pts.map(p=>[p[0],4.49,p[2]]);B.tri(...soffit,0xbeb9ab);}
    if(!flat&&top>11.7&&top<12.1)for(const p of pts)if(p[1]<.1)p[1]=4.5;
    const pieces=flat?[pts]:openPassage(pts);
    for(const poly of pieces)for(let i=1;i<poly.length-1;i++){
      const tri=[poly[0],poly[i],poly[i+1]],uv=tri.map(p=>[(p[0]+p[2])*.19,p[1]*.24]);
      B.tri(...tri,flat?0xb2b3a9:0xe1dfd3,flat?'':'concrete',uv);
    }
  }
  const ds=new Set();
  for(const [x,z,nx,nz,w,lo,hi] of data.edges){
    const f=fAt(x,z,nx,nz),marker=[x,z,lo,hi].join(',');if(ds.has(marker))continue;ds.add(marker);
    const eastLobe=lo===0&&hi>11.7&&hi<12.1;
    const upper=lo>=7.8&&lo<15.7&&hi<20.12&&w>5.7;
    const tallFace=lo===0&&hi>15.3&&w>7;
    const blankArc=eastLobe&&nx>.66&&nz<.50;
    const screen=(eastLobe&&!blankArc)||(upper&&(Math.abs(nx)>.64||nz>.64))||(tallFace&&Math.abs(nx)>.6);
    if(!screen){
      if(w>5&&lo===0&&hi<8.2&&Math.abs(nz)<.96){
        B.part(f,0,4.48,.06,Math.min(w*.68,4.8),3.18,.07,0xd4d9d0,undefined,'carpenter-glass');
      }
      continue;
    }
    const bottom=eastLobe?4.49:tallFace?8.00:lo;
    const height=hi-bottom,count=Math.max(1,Math.round(height/3.65)),bays=Math.max(1,Math.round(w/3.10));
    B.part(f,0,(bottom+hi)/2,.07,w-.03,height,.12,0x414b48);
    for(let j=0;j<count;j++){
      const by=bottom+height*j/count,dy=height/count;
      for(let i=0;i<bays;i++){
        const u=w*((i+.5)/bays-.5);
        B.part(f,u,by+dy*.51,.17,w/bays*.54,dy*.74,.075,0xe1e8e5,undefined,'studio-glass');
        B.part(f,u+.35*w/bays,by+dy*.50,.20,w/bays*.25,dy*.71,.075,i%4===1?0x8e5549:0xaaa99a);
        B.part(f,u-w/bays*.48,by+dy*.5,.52,.16,dy,.97,weathered,undefined,'',.34);
      }
      B.part(f,0,by+.08,.35,w+.04,.17,.83,concrete);
    }
    B.part(f,0,hi-.09,.36,w+.06,.22,.87,concrete);
  }
  const base=fAt(224,-291,.967,-.255);
  for(const [u,v,h] of [[-17,9,4.65],[-13,15,4.65],[-7,16,4.65],[-4,22,4.65],[2,24,4.65],[8,22,4.65],[11,15,4.65],[13,10,4.65],[-6,-11,5.25],[1,-12,5.25],[6,-11,5.25]]){
    B.part(base,u,h/2,v,.32,h,.32,concrete,B.cyl);
  }
  // Pairs of frosted glass-block panels on the tall stair and service tower.
  const tower=fAt(234.90,-300.30,.964,-.264);
  for(const [u,y,h] of [[0,7.3,2.50],[0,11.72,2.63],[-1.3,2.00,3.72],[.22,2.00,3.72]])B.part(tower,u,y,.57,h<3?3.28:1.15,h,.12,0xd5ddd9,undefined,'carpenter-glass');
  for(const [routeIndex,route] of carpenterRoutes.entries()) {
    const width=3.02,edge=width/2;
    const offsets=route.map((p,i)=>{
      const prev=route[Math.max(0,i-1)],next=route[Math.min(route.length-1,i+1)],dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz);
      return [dz/len,-dx/len];
    });
    const at=(i,s,dy)=>[route[i].x+offsets[i][0]*s,route[i].y+dy,route[i].z+offsets[i][1]*s];
    for(let i=1;i<route.length;i++){
      B.quad(at(i-1,-edge,0),at(i-1,edge,0),at(i,edge,0),at(i,-edge,0),0xb6b6ae);
      B.quad(at(i-1,-edge,-.30),at(i,-edge,-.30),at(i,edge,-.30),at(i-1,edge,-.30),concrete);
      for(const s of [-edge,edge]){
        B.quad(at(i-1,s,-.31),at(i-1,s,.09),at(i,s,.09),at(i,s,-.31),concrete);
        for(const h of [.40,.65,.91,1.11])B.rod(at(i-1,s,h),at(i,s,h),h>1?.055:.022,h>1?.055:.022,metal);
        const a=at(i-1,s,.04),b=at(i,s,.04),len=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.ceil(len/1.32);
        for(let j=0;j<n;j++){const p=a.map((v,k)=>v+(b[k]-v)*j/n);B.rod(p,[p[0],p[1]+1.07,p[2]],.044,.044,metal);}
      }
      if(routeIndex<2&&i===route.length-1){const a=route[i-1],b=route[i];for(const t of [.24,.80]){
        const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;B.rod([x,0,z],[x,y-.3,z],.27,.27,concrete,B.cyl);
      }}
    }
  }
}

function smith(B,forms){
  // The municipal model retains the H-shaped tower, its roof machinery and
  // its four individually surveyed low blocks. Give each exposed wall its
  // photographed curtain-wall rhythm and projecting slab edges.
  for(const id of smithIds){
    const tower=id==='357-2',seen=new Set();
    for(const [x,z,nx,nz,w,lo,hi] of forms[id].edges){
      const key=[x,z,nx,nz,lo,hi].join(',');if(seen.has(key))continue;seen.add(key);
      if(w<1.19||lo>28||hi<4.5)continue;
      const f=fAt(x,z,nx,nz),base=tower?Math.max(lo,4.60):lo;
      if(tower&&hi>30){
        const a=f.pos(-w*.5,base,.083),b=f.pos(w*.5,base,.083),c=f.pos(w*.5,hi-.10,.083),d=f.pos(-w*.5,hi-.10,.083);
        const uv=p=>[(p[0]*nz-p[2]*nx)/7.1,p[1]/3.63];
        B.quad(a,b,c,d,0xf6f7f3,'smith-wall',[a,b,c,d].map(uv));
        for(let y=4.67;y<hi-.35;y+=3.63)B.part(f,0,y,.13,w,.13,.32,0xa2a5a1);
        const count=Math.max(1,Math.round(w/1.82));
        for(let i=0;i<=count;i++)B.part(f,w*(i/count-.5),(base+hi)/2,.19,.045,hi-base,.055,0xa4a8a6);
      }
      if(lo>.20||w<2.0)continue;
      const photoPavilion=id==='357-6'&&nz<-.8&&w>23;
      const low=tower?4.59:hi;
      if(photoPavilion){
        B.part(f,0,low*.50,.17,w,low,.035,0xffffff,B.plane,'smith-pavilion');
        // White vertical roof-level sunshades surround the renovated pavilion.
        const count=Math.round(w/1.36);
        for(let i=0;i<=count;i++)B.part(f,w*(i/count-.5),low*.78,.42,.14,low*.40,.65,0xd2d2c7);
        B.part(f,0,low*.57,.32,w+.08,.26,.73,0x9a9b95);
      }else{
        const count=Math.max(1,Math.round(w/2.08));
        for(let i=0;i<count;i++){
          const u=w*((i+.5)/count-.5);
          B.part(f,u,low*.51,.11,w/count-.05,low*.88,.10,i%3?0x96a6a2:0x8d9e9a,undefined,'smith-glass');
          B.part(f,u-w/count*.5,low*.51,.20,.085,low*.93,.20,0xa0a39d);
        }
        B.part(f,0,low*.65,.21,w,.12,.24,metal);B.part(f,0,low*.96,.24,w+.05,.24,.65,0xbbbbb0);
      }
    }
  }
  const plaza=fAt(-130.45,-222.73,.383,-.924);
  // The projecting glass vestibule faces the plaza on Massachusetts Avenue.
  for(const u of [-7.5,-5,-2.5,0,2.5,5,7.5]){
    B.part(plaza,u,2.16,.92,.11,4.16,.14,charcoal);
    if(u<7.5)B.part(plaza,u+1.25,2.11,.90,2.36,3.96,.03,0x819993,undefined,'clear');
  }
  B.part(plaza,0,4.23,.60,15.36,.26,1.45,0xb9bcb5);B.part(plaza,0,2.98,.99,15.16,.11,.15,charcoal);
  for(const [u,v] of [[-8.2,6.5],[6.2,6.4],[-2.5,12.5]]){
    B.part(plaza,u,.29,v,2.08,.58,1.43,0xaaa99d);
    B.part(plaza,u,.59,v,1.90,.10,1.25,0x6a6b50);
  }
}

export async function addSquareLandmarks(T,scene) {
  const response=await fetch(new URL('measured.json',rootURL));
  if(!response.ok)throw Error('Could not load Harvard Square landmark survey');
  const forms=await response.json(),B=toolkit(T);
  kiosk(B);carpenter(B,forms['333-2']);smith(B,forms);
  const group=B.finish();group.name='Harvard Square landmark architecture';
  scene.add(group);return group;
}
