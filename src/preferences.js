const key='harvard-player-v2';
export const palette={coat:['#93384c','#244f59','#526349','#384e7c','#b17b47','#514451'],skin:['#f0c5a4','#dba37d','#b8825e','#986344','#74472f','#523326'],hair:['#37302b','#593a2b','#91623c','#bd965c','#565456','#bfb7ac'],pants:['#394455','#626451','#423f43','#796352']};
export const standard={tag:'Visitor',coat:palette.coat[0],skin:palette.skin[2],hair:palette.hair[0],pants:palette.pants[0],camera:'first',dusk:false,liveTime:false,people:true,sensitivity:1,fov:69,speeds:{walk:1,run:1,fly:1,web:1}};
const numeric=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):fallback;
export function cleanProfile(input={}){
  const p={...standard,speeds:{...standard.speeds}};
  if(typeof input.tag==='string')p.tag=Array.from(input.tag.trim()).filter(c=>c.charCodeAt(0)>=32).slice(0,20).join('')||standard.tag;
  for(const [name,colors] of Object.entries(palette))if(colors.includes(input[name]))p[name]=input[name];
  p.camera=input.camera==='third'?'third':'first';p.dusk=input.dusk===true;p.liveTime=input.liveTime===true;p.people=input.people!==false;
  p.sensitivity=numeric(input.sensitivity,.3,3,1);p.fov=numeric(input.fov,45,105,69);
  for(const mode in p.speeds)p.speeds[mode]=numeric(input.speeds?.[mode],.5,3,1);
  return p;
}
export function readProfile(){try{return cleanProfile(JSON.parse(localStorage.getItem(key))||{})}catch{return cleanProfile()}}
export function saveProfile(p){try{localStorage.setItem(key,JSON.stringify(p))}catch{}}
export function readVisited(places){try{const saved=JSON.parse(localStorage.getItem('harvard-visited-v1'));return new Set(places.filter(p=>Array.isArray(saved)&&saved.includes(p.id)).map(p=>p.id))}catch{return new Set()}}
export function saveVisited(set){try{localStorage.setItem('harvard-visited-v1',JSON.stringify([...set]))}catch{}}
export function readLocation(params){
  const parts=(params.get('spot')||'').split(',');
  if(![4,6].includes(parts.length)||parts.slice(0,4).some(p=>!p.trim()||!Number.isFinite(Number(p))))return null;
  const [x,z,heading,pitch]=parts.map(Number);
  if(Math.abs(x)>3000||Math.abs(z)>3000||Math.abs(heading)>360||Math.abs(pitch)>85)return null;
  const pose={x,z,heading,pitch};
  if(parts.length===6&&Number.isFinite(Number(parts[4]))&&Math.abs(Number(parts[4]))<350&&['walk','run','fly','web'].includes(parts[5]))Object.assign(pose,{y:Number(parts[4]),mode:parts[5]});
  return pose;
}
export function locationLink(location,appearance,tour=false){const url=new URL(window.location.pathname,window.location.origin);const values=[location.x,location.z,location.heading,location.pitch].map((v,i)=>v.toFixed(tour&&i<2?6:1));if(Number.isFinite(location.y)&&location.mode)values.push(location.y.toFixed(1),location.mode);url.searchParams.set('spot',values.join(','));if(tour){url.searchParams.set('tour','freewalk');url.searchParams.set('play','1')}if(appearance){url.searchParams.set('light',appearance.liveTime?'live':appearance.dusk?'dusk':'day');url.searchParams.set('camera',appearance.camera)}return url.href}
