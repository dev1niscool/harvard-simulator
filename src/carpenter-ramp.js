// Centerlines of the two 3.0 m-wide survey footprints and the public level
// three passage connecting them. Heights rise gradually from each street.
const west=[[187.3,-259.3],[192.55,-279.55],[193.15,-280.95],[194.4,-282.25],[196.4,-283.55],[209.25,-286.9]];
const east=[[258.4,-317.1],[255.8,-302.7],[255.2,-301.25],[254.35,-300.1],[253.15,-299.2],[251.8,-298.75],[236.4,-294.6]];
const deck=5.10;
const arms=[west,east];
const passage=[west.at(-1),east.at(-1)];
export const carpenterRoutes=[...arms,passage].map((points,route)=>{
  let distance=0;
  const line=points.map(([x,z],i)=>{
    if(i)distance+=Math.hypot(x-points[i-1][0],z-points[i-1][1]);
    return {x,z,distance};
  });
  return line.map(p=>({...p,y:route===2?deck:.06+(deck-.06)*p.distance/distance}));
});
const segments=carpenterRoutes.flatMap(route=>route.slice(1).map((end,i)=>{
  const start=route[i],dx=end.x-start.x,dz=end.z-start.z;
  return {start,dx,dz,rise:end.y-start.y,lengthSquared:dx*dx+dz*dz};
}));
export function carpenterRampBuilding(id){return id==='999-3378'||id==='999-3379';}
export function carpenterRampHeight(x,z) {
  if(x<185||x>261||z< -319||z> -257)return null;
  let nearest=1.5*1.5,level=null;
  for(const {start,dx,dz,rise,lengthSquared} of segments){
    const t=Math.min(1,Math.max(0,((x-start.x)*dx+(z-start.z)*dz)/lengthSquared));
    const dist=(x-start.x-t*dx)**2+(z-start.z-t*dz)**2;
    if(dist<=nearest){nearest=dist;level=start.y+rise*t;}
  }
  return level;
}
