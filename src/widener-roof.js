// The original mesh contains the glazed light courts, rotunda and roof deck
// beneath a duplicate plane. The two rectangles are the outside edges of the
// six surveyed deck triangles, in campus X/Z metres.
import {carve, cross} from './facade-clipping.js';

const courts=[
  [[26.042082,-279.232391],[57.461094,-271.810913],[51.629951,-246.942093],[20.211044,-254.363525]],
  [[34.862446,-285.067047],[52.170338,-280.978912],[50.411106,-273.476166],[33.103333,-277.564301]]
];

export function widenerRoofRemainder(a,b,c){
  const points=[a,b,c];
  // A second solid surrounds the apex of the existing octagonal rotunda.
  // Its returns coincide with the lower surveyed cap.
  if(points.every(p=>Math.hypot(p[0]-39.84,p[2]+267.16)<1.25) && points.some(p=>p[1]>21.45))return [];
  if(!points.every(p=>Math.abs(p[1]-22.66)<.01))return null;
  const bounds=[Math.min(...points.map(p=>p[0])),Math.max(...points.map(p=>p[0])),
    Math.min(...points.map(p=>p[2])),Math.max(...points.map(p=>p[2]))];
  if(bounds[1]<20.21 || bounds[0]>57.47 || bounds[3]<-285.07 || bounds[2]>-246.94)return null;
  let polygons=[points.map(([x,y,z])=>[x,z,y])],cut=false;
  for(const room of courts){
    const keep=[];
    for(const poly of polygons){
      const fragments=[];
      const inside=carve(poly,room,fragments);
      const area=inside.slice(2).reduce((n,p,i)=>n+Math.abs(cross(inside[0],inside[i+1],p)),0);
      if(area>.00001){cut=true;keep.push(...fragments)}else keep.push(poly);
    }
    polygons=keep;
  }
  if(!cut)return null;
  const triangles=[];
  for(const poly of polygons){
    for(let i=2;i<poly.length;i++){
      if(Math.abs(cross(poly[0],poly[i-1],poly[i]))<.00001)continue;
      triangles.push([poly[0],poly[i-1],poly[i]].map(([x,z,y])=>[x,y,z]));
    }
  }
  return triangles;
}
