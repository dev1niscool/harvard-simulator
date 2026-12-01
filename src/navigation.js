import {gundArcadeOpen,gundPostFootprints} from './gund-arcade.js';
import {carpenterRampBuilding,carpenterRampHeight} from './carpenter-ramp.js';
export function localPoint(place) {
  return [(place.lon + 71.117) * 82100, (42.371 - place.lat) * 111132];
}

export function inside(x,z,ring) {
  let result = false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[i], [bx,bz]=ring[j];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) result=!result;
  }
  return result;
}

// The roof survey includes the wings above these three documented vaulted passages.
const passageAxes=new Map([
  ['437-1',[[-294.5,16,-274,29.4],[-327.8,-5.3,-344.1,-15.7]]],
  ['424-3',[[-104.3,-4,-96.9,-22.7]]]
]);
function inPassage(x,z,building) {
  if(building.id==='299-6')return gundArcadeOpen(x,z);
  if(building.id==='333-2'||carpenterRampBuilding(building.id))return carpenterRampHeight(x,z)!==null;
  const axes=passageAxes.get(building.id);
  return !!axes?.some(([ax,az,bx,bz])=>{
    const dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    return (x-ax-t*dx)**2+(z-az-t*dz)**2<1.5**2;
  });
}
export function makeNavigator(world) {
  const grid=new Map(), cell=32;
  const key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
  function index(polygon,type) {
    const xs=polygon.ring.map(p=>p[0]), zs=polygon.ring.map(p=>p[1]);
    const item={polygon,type};
    for(let i=Math.floor(Math.min(...xs)/cell);i<=Math.floor(Math.max(...xs)/cell);i++) {
      for(let j=Math.floor(Math.min(...zs)/cell);j<=Math.floor(Math.max(...zs)/cell);j++) {
        const k=i+','+j;
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(item);
      }
    }
  }
  world.buildings.filter(b=>b.height>1.7&&!/Pusey Library/i.test(b.name)).forEach(b=>index(b,'building'));
  if(world.buildings.some(b=>b.id==='299-6'))gundPostFootprints.forEach(post=>index(post,'building'));
  world.water.forEach(ring=>index({ring},'water'));
  world.surfaces.filter(s=>/bridge/i.test(s.type)).forEach(s=>index(s,'bridge'));
  const [west,north,east,south]=world.meta.bounds;
  function open(x,z) {
    if(x<west+1||x>east-1||z<north+1||z>south-1)return false;
    let wet=false, bridge=false;
    for(const {polygon:p,type} of grid.get(key(x,z))||[]) {
      if(!inside(x,z,p.ring)||p.holes?.some(h=>inside(x,z,h)))continue;
      if(type==='building'&&!inPassage(x,z,p))return false;
      if(type==='water')wet=true;
      if(type==='bridge')bridge=true;
    }
    return !wet||bridge;
  }
  function spawn(place) {
    const [x,z]=localPoint(place);
    if(open(x,z))return [x,z];
    for(let r=1;r<100;r+=1.5)for(let a=0;a<Math.PI*2;a+=Math.PI/12) {
      const xx=x+r*Math.cos(a),zz=z+r*Math.sin(a);
      if(open(xx,zz))return [xx,zz];
    }
    throw Error('No reachable starting point near '+place.name);
  }
  return {open,spawn};
}
