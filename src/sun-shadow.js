// Reuse the shadow map until the viewer moves far enough to need a fresh
// patch of campus. Discrete levels with a dead band prevent resampling on
// every frame of a flight or when hovering at a transition altitude.
const altitudes = [22,48,93,165,300];
const widths = [96,168,296,504,800,1140];

export function trackSun(T,sun){
  const {shadow,target}=sun, camera=shadow.camera;
  const right=new T.Vector3(),up=new T.Vector3(),direction=new T.Vector3();
  const previous=new T.Vector3();
  let cx=Infinity,cz=Infinity,level=0;
  return function update(x,y,z,light){
    const before=level;
    while(level<altitudes.length && y>altitudes[level])level++;
    while(level>0 && y<altitudes[level-1]*.82)level--;
    const reach=widths[level];
    if(level===before && previous.equals(light) && Math.hypot(cx-x,cz-z)<reach*.31)return false;
    previous.copy(light);
    cx=x;cz=z;
    const texel=2*reach/shadow.mapSize.x;
    const distance=reach*1.5+100;
    Object.assign(camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:2*distance});
    camera.updateProjectionMatrix();
    shadow.normalBias=texel*.39;
    shadow.bias=-texel*.32/camera.far;

    // Align both axes in light space so a re-centred map samples the
    // same points on paving, railings and roof edges.
    direction.copy(light).normalize();
    right.crossVectors(camera.up,direction).normalize();
    up.crossVectors(direction,right);
    target.position.set(x,0,z);
    for(const axis of [right,up]){
      const offset=axis.dot(target.position);
      target.position.addScaledVector(axis,Math.round(offset/texel)*texel-offset);
    }
    sun.position.copy(target.position).addScaledVector(direction,distance);
    return true;
  };
}
