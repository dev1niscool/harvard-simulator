// Compute a clear, street-facing camera position for each assessor exterior.
import {readFileSync,writeFileSync} from 'node:fs';
import {connectedGround} from './reachable-ground.mjs';
import {places} from '../src/places.js';
import {localPoint} from '../src/navigation.js';
import {profiles} from '../src/street-profiles.js';
import {makeNavigator,inside} from '../src/navigation.js';
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const world=read('../assets/world.json'),photos=read('../research/street-photo-archive.json');
const nav=makeNavigator(world),reachable=connectedGround(world,nav,localPoint(places[0]));
const parcels=world.surfaces.filter(p=>['sidewalk','road','path','plaza'].includes(p.kind)&&p.type!=='TREE-WELL').map(p=>{
  const xs=p.ring.map(q=>q[0]),zs=p.ring.map(q=>q[1]);return {p,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...zs),b:Math.max(...zs)};
});
function pavement(x,z){
  let value=0;
  for(const a of parcels){
    if(x<a.l||x>a.r||z<a.t||z>a.b)continue;
    if(inside(x,z,a.p.ring)&&!a.p.holes?.some(h=>inside(x,z,h)))value=Math.max(value,a.p.kind==='road'?1:2);
  }
  return value;
}
function camera(profile){
  const [cx,cz,tx,tz,nx,nz]=profile.frame,mid=profile.start+profile.width/2;
  const aimX=cx+tx*mid,aimZ=cz+tz*mid;
  const ideal=Math.max(7,Math.min(28,profile.width*.72+profile.eave*.38));
  let best=null;
  for(const d of [ideal,ideal*.85,ideal*1.15,ideal*.65,ideal*1.4,5,3,2]){
    for(const side of [0,-.2,.2,-.4,.4,-.8,.8]){
      const x=aimX+nx*d+tx*side*d,z=aimZ+nz*d+tz*side*d;
      if(!nav.open(x,z)||!reachable(x,z))continue;
      let blocked=false;
      for(let k=3;k<d-1;k+=1.5){
        if(!nav.open(aimX+(x-aimX)*k/d,aimZ+(z-aimZ)*k/d)){blocked=true;break}
      }
      const score=pavement(x,z)*6-Math.abs(d-ideal)*.55-Math.abs(side)*7-(blocked?80:0);
      if(!best||score>best.score)best={x,z,score};
    }
  }
  if(!best){
    // A recessed court can face an enclosed parcel. Use its nearest reachable
    // street approach, while keeping the camera pointed at the measured front.
    for(let d=3;!best&&d<=100;d+=1.5)for(let j=0;j<36;j++){
      const a=j*Math.PI/18,x=aimX+d*Math.sin(a),z=aimZ+d*Math.cos(a);
      if(nav.open(x,z)&&reachable(x,z)&&pavement(x,z)){best={x,z};break}
    }
  }
  if(!best)throw Error('No connected street viewpoint');
  return {lat:+(42.371-best.z/111132).toFixed(7),lon:+(-71.117+best.x/82100).toFixed(7),
    heading:Math.round((Math.atan2(aimX-best.x,best.z-aimZ)*180/Math.PI+360)%360),
    pitch:Math.max(3,Math.min(30,Math.round(Math.atan2(profile.eave*.39-1.76,Math.hypot(best.x-aimX,best.z-aimZ))*180/Math.PI)))};
}
const views=photos.map(r=>({id:'street-'+r.id,name:r.address,group:'Street exteriors',...camera(profiles[r.id]),
  source:r.source,description:'Street-facing view of '+r.address+'.'}));
function streetName(text){
  return text.toLowerCase().replace(/^[\d½]+(?:\s*[-–]\s*[a-z0-9]+)?\s*/,'')
    .replace(/john f(?:\.|itzgerald)? kennedy|jfk/,'jfk').replace(/mount auburn/,'mt auburn')
    .replace(/street\b/,'st').replace(/avenue\b/,'ave').replace(/square\b/,'sq').replace(/place\b/,'pl');
}
function closest(x,z,lines){
  let best=null;
  for(const road of lines)for(let i=1;i<road.line.length;i++){
    const [ax,az]=road.line[i-1],[bx,bz]=road.line[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
    const vx=ax+t*dx-x,vz=az+t*dz-z,d=Math.hypot(vx,vz);
    if(!best||d<best.d)best={x:vx,z:vz,d};
  }
  return best;
}
function supplementary(b,address){
  let roads=world.roads.filter(r=>r.name&&streetName(r.name)===streetName(address));
  if(!roads.length)roads=world.roads.filter(r=>r.name);
  let result=null;
  for(let i=0;i<b.ring.length;i++){
    const [ax,az]=b.ring[i],[bx,bz]=b.ring[(i+1)%b.ring.length];
    const len=Math.hypot(bx-ax,bz-az);if(len<1)continue;
    const cx=(ax+bx)/2,cz=(az+bz)/2,tx=(bx-ax)/len,tz=(bz-az)/len;
    let nx=-tz,nz=tx;if(inside(cx+nx*.3,cz+nz*.3,b.ring)){nx=-nx;nz=-nz}
    const road=closest(cx,cz,roads);if(!road)continue;
    const score=(nx*road.x+nz*road.z)/Math.max(.001,road.d)*16-road.d+.2*Math.min(35,len);
    if(!result||score>result.score)result={frame:[cx,cz,tx,tz,nx,nz],width:len,start:-len/2,eave:b.eave||b.height,score};
  }
  if(!result)throw Error('Missing front at '+address);
  return result;
}
const extra=read('../research/corridor-extra-photos.json');
for(const r of extra){
  const b=world.buildings.find(b=>b.id===r.id);
  if(!b||views.some(p=>p.id==='street-'+r.id||p.name===r.address))continue;
  views.push({id:'street-'+r.id,name:r.address,group:'Street exteriors',...camera(supplementary(b,r.address)),
    source:r.source,description:r.caption});
}
writeFileSync(new URL('../research/address-viewpoints.json',import.meta.url),JSON.stringify(views)+'\n');
console.log('Computed '+views.length+' street viewpoints.');
