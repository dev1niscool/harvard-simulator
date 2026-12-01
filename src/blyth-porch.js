export const blythCenter=[-95.184,123.954], blythNormal=[-.3346,.94235];

export function isBlythPorchOpen(x,z) {
  const dx=x-blythCenter[0],dz=z-blythCenter[1];
  const u=dx*blythNormal[1]-dz*blythNormal[0],d=dx*blythNormal[0]+dz*blythNormal[1];
  return Math.abs(u-.07)<1.48 && d>.57 && d<2.70;
}

// Only the upright sides of the projecting porch box are replaced. Its top,
// the two bows, the room behind it and all the other survey triangles survive.
export function isBlythPorchWall(...points) {
  const depth=p=>(p[0]-blythCenter[0])*blythNormal[0]+(p[2]-blythCenter[1])*blythNormal[1];
  return points.some(p=>p[1]<.10) && points.some(p=>p[1]>4.15) && points.some(p=>depth(p)>2.30) &&
    points.every(p=>p[1]<=4.20 && depth(p)>.30 && Math.abs((p[0]-blythCenter[0])*blythNormal[1]-(p[2]-blythCenter[1])*blythNormal[0])<2.10);
}
