import {jefesSurfaceHeight} from './jefes-layout.js';
import {matherPavementHeight} from './mather-entry.js';
import {lowellTerraceHeight,lowellCourtLanding} from './lowell-terrace.js';
// Street and courtyard mouths measured on the Cambridge buildings. The same
// axes drive the holes in the survey mesh, the vaulted lining, and map drops.
const ends={
  '437-1':[[-291.64,17.87],[-279.19,25.98]],
  '437-jfk':[[-330.1,-6.75],[-341.1,-13.77]],
  '424-3':[[-102.80,-7.81],[-98.35,-19.08]],
  '498-3':[[10.100,172.130],[22.830,176.730]],
  '318-32':[[-3.78,-232.81],[-7.40,-222.99]],  // Class of 1889, Wigglesworth E–I
  '318-36':[[63.31,-208.09],[59.67,-198.24]], // Dexter, Wigglesworth C–D
  '438-6':[[-26.45,52.65],[-37.20,47.80]],
};
export const passages=Object.fromEntries(Object.entries(ends).map(([id,[court,street]])=>{
  const dx=street[0]-court[0],dz=street[1]-court[1],len=Math.hypot(dx,dz);
  const section=id==='498-3'?{radius:1.875,ceiling:3.05}:{radius:1.62,spring:2.25};
  return [id,{id,court,street,len,nx:dx/len,nz:dz/len,...section}];
}));
const allPassages=Object.values(passages);
const byBuilding=new Map(allPassages.map(p=>[p.id,[p]]));
byBuilding.set('437-1',[passages['437-1'],passages['437-jfk']]);

export const dunsterSteps={count:4,run:.38,rise:.09,base:.015,topCenter:1.54,depth:.39};
export const dunsterLanding=dunsterSteps.base+dunsterSteps.count*dunsterSteps.rise;
export const leverettSteps={count:5,run:.388,rise:.13,landingEnd:1.68};
export const leverettLanding=leverettSteps.count*leverettSteps.rise;

export function passageOpen(x,z,id){
  return !!byBuilding.get(id)?.some(({court,len,nx,nz,radius})=>{
    const dx=x-court[0],dz=z-court[1],along=dx*nx+dz*nz;
    return along>=-2&&along<=len+2&&Math.abs(dz*nx-dx*nz)<radius-.10;
  });
}

// Floors inside the covered arches sit above the flat street datum. Map and
// shared-link arrivals use their actual tops for headroom and clearance.
export function passageFloorHeight(x,z){
  const dining=jefesSurfaceHeight(x,z);
  if(dining!==null)return dining;
  const mather=matherPavementHeight(x,z);
  if(mather!==null)return mather;
  const terrace=lowellTerraceHeight(x,z);
  if(terrace!==null)return terrace;
  for(const {id,street,nx,nz,len,radius} of allPassages){
    const dx=x-street[0],dz=z-street[1],d=dx*nx+dz*nz,lateral=Math.abs(dz*nx-dx*nz);
    if(d< -len-.12||d>4)continue;
    if(id==='424-3'&&d<=.12&&lateral<=radius){
      return .035+(lowellCourtLanding-.035)*Math.min(1,Math.max(0,(.12-d)/(len+.24)));
    }
    if(id==='498-3'){
      const {count,run,rise,landingEnd}=leverettSteps;
      if(d>=-.05&&d<=landingEnd+count*run+.018&&lateral<=2.25){
        // A small projecting nosing keeps the higher tread under the toes.
        const tread=Math.max(0,Math.floor((d-landingEnd-.018)/run));
        return rise*(count-Math.min(count-1,tread));
      }
      if(lateral<=radius&&d<=0)return leverettLanding*Math.min(1,(d+len+.12)/(len+.12));
      continue;
    }
    if(id==='437-1'){
      const {run,depth,count,topCenter,base,rise}=dunsterSteps;
      if(d>=topCenter-depth/2&&lateral<3.75){
        // Where treads overlap, the higher tread supplies the upper face.
        const step=Math.max(0,Math.ceil((d-topCenter-depth/2)/run));
        if(step<count)return base+(count-step)*rise;
      }
      if(lateral<=radius&&d<=topCenter)return dunsterLanding*Math.min(1,(d+len+.12)/(len+.12));
    }else if(d<=.12&&lateral<=radius)return .035;
  }
  return null;
}
