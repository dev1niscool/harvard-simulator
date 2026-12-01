import {lidarRidges} from './lidar-ridge-data.js';

// Vertices are identified in the historic municipal mesh, in centimetres.
// All triangles sharing an endpoint receive the same displacement, keeping
// both roof pitches closed. Door positions and eaves retain their survey Y.
const key=(x,y,z)=>Math.round(x*100)+','+Math.round(y*100)+','+Math.round(z*100);
const byBuilding=new Map(),seams=new Map();
for(const [id,rows] of Object.entries(lidarRidges)){
  const points=new Map();
  for(const row of rows){
    for(const [x,y,z] of row.vertices){
      const tag=key(x,y,z);
      points.set(tag,row.delta);
      seams.set(tag,row.delta);
    }
  }
  byBuilding.set(id,points);
}
export function measuredRoofVertices(id,source){
  const changes=byBuilding.get(id);
  if(!changes)return source;
  const result=source.slice();
  for(let i=0;i<result.length;i+=3){
    const shift=changes.get(key(source[i],source[i+1],source[i+2]));
    if(shift!==undefined)result[i+1]+=shift;
  }
  return result;
}
export function measuredSeamY(x,y,z){return y+(seams.get(key(x,y,z))||0)}
