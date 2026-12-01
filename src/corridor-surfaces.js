// Additional university and street-level photo records share the renderer's
// material library. The reviewed profiles supply the building-specific finish
// and floor count alongside the city's eave and roof geometry.
import {corridorFinishes} from './corridor-finishes.js';
export function corridorStyle(b,style){
  const p=corridorFinishes[b.id];
  if(!p)return style;
  const [facade,family,floors]=p;
  const color=0xffffff;
  return {...style,facade,wall:family==='wood'?'street-base-wood':family==='brick'?'street-base-brick':'street-base-stone',
    wallColor:color,bay:family==='wood'?2.65:family==='glass'?3.2:3.35,
    floor:floors?Math.max(2.45,Math.min(5.8,(b.eave||b.height)/floors)):style.floor,
    classic:false,slate:family==='wood'};
}
