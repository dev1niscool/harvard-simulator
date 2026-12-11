import {readFileSync, writeFileSync} from 'node:fs';
import {starts, landmarkPlaces, corridorPlaces, squarePlaces, quadPlaces, yardPlaces,
  firstYearPlaces, clubPlaces} from '../../../src/app-dependencies.js';
import {makeNavigator} from '../../../src/navigation.js';
import {standingHeight} from '../../../src/ground-motion.js';
import {EYE_HEIGHT} from '../../../src/collision.js';
import {jefesOutline,jefesFronts,jefesPoint} from '../../../src/jefes-layout.js';
import {presentTree,treeSize,trunkPoint} from '../../../src/canopy.js';
import {passages} from '../../../src/passages.js';
const world=JSON.parse(readFileSync(new URL('../../../assets/world.json',import.meta.url)));
const nav=makeNavigator(world);
const round=n=>Math.round(n*1000)/1000;
const addresses=JSON.parse(readFileSync(new URL('../../../research/address-viewpoints.json',import.meta.url)));
const destinations=[...starts,...landmarkPlaces,...corridorPlaces,...squarePlaces,...quadPlaces,...yardPlaces,...firstYearPlaces,...clubPlaces,...addresses].map(p=>{
  const [x,z]=nav.spawn(p);
  return {id:p.id,name:p.name,group:p.group,x:round(x),z:round(z),y:round(standingHeight(x,z)-EYE_HEIGHT),heading:p.heading??0};
});
const specialIds=new Set([...Object.keys(passages),'376-1','513-3','266-18','318-13','437-7','299-6','333-2','333-7']);
const openings={};
for(const b of world.buildings){
  if(!specialIds.has(b.id))continue;
  for(const [i,a] of b.ring.entries()){
    const q=b.ring[(i+1)%b.ring.length],dx=q[0]-a[0],dz=q[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.1)continue;
    const tx=dx/length,tz=dz/length,steps=Math.ceil(length/.16);
    let start=null;const cuts=[];
    for(let j=0;j<=steps;j++){
      const t=(j+.5)/steps,x=a[0]+t*dx,z=a[1]+t*dz;
      const clear=j<steps&&[-.7,-.36,-.12,.12,.36,.7].every(v=>nav.open(x+v*tz,z-v*tx));
      if(clear&&start===null)start=j/steps;
      if(!clear&&start!==null){cuts.push([round(start),round(j/steps)]);start=null;}
    }
    if(cuts.length)(openings[b.id]??={})[i]=cuts;
  }
}
const fronts={};
for(const [id,f] of Object.entries(jefesFronts))
  fronts[id]={origin:f.origin,tangent:f.tangent,inward:f.inward,width:f.width,door:f.door};
const jefes={fronts,outline:jefesOutline.map(([u,v])=>{const [x,,z]=jefesPoint(u,0,v);return [x,z];})};
const trees=world.treeData.flatMap((info,i)=>presentTree(info)?[[...trunkPoint(world.trees[i],info),treeSize(info,i),info.species]]:[]);
writeFileSync(process.argv[2],JSON.stringify({destinations,openings,jefes,trees}));
