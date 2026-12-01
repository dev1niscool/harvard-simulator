// Fictional students follow short, checked stretches of Cambridge's pedestrian survey.
const gatheringAreas=[
  [48,-352,54,7],[-51,-395,63,7],[26,-291,32,2],[-130,-302,50,3],
  [-244,-260,65,5],[-287,-152,40,3],[-50,-57,55,3],[-297,-2,37,3],
  [-146,-12,45,3],[-379,100,55,2],[-165,86,50,2],[20,156,55,2],
  [145,270,46,2],[-544,-1190,108,4],[165,-518,93,3]
];
const hash=n=>{let v=Math.imul(n+73,0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);return (v>>>0)/4294967296};

export function pedestrianPaths(world,clear){
  const paths=[];
  for(const [cx,cz,radius,count] of gatheringAreas){
    const candidates=[];
    for(const [index,r] of world.roads.entries()){
      if(r.kind!=='path')continue;
      for(let i=1;i<r.line.length;i++){
        const a=r.line[i-1],b=r.line[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        if(length<10)continue;
        const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
        if(Math.hypot(x-cx,z-cz)>radius)continue;
        const step=Math.min(20,length*.42)/length,seed=index*31+i*3;
        candidates.push({x,z,a:[x-dx*step,z-dz*step],b:[x+dx*step,z+dz*step],seed,weight:hash(seed)});
      }
    }
    candidates.sort((a,b)=>a.weight-b.weight);
    let n=0;
    for(const c of candidates){
      if(paths.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<9))continue;
      const length=Math.hypot(c.b[0]-c.a[0],c.b[1]-c.a[1]),samples=Math.ceil(length/.8);
      let open=true;
      for(let j=0;j<=samples&&open;j++)open=clear(c.a[0]+(c.b[0]-c.a[0])*j/samples,c.a[1]+(c.b[1]-c.a[1])*j/samples);
      if(!open)continue;
      paths.push({...c,length,pace:.82+hash(c.seed+14)*.58,delay:2.4+hash(c.seed+11)*5.6});
      if(++n===count)break;
    }
  }
  return paths;
}
export function samplePath(p,seconds){
  const dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],duration=p.length/p.pace,half=duration+p.delay;
  const time=(seconds+hash(p.seed+8)*half*2)%(2*half),reverse=time>=half;
  const leg=reverse?time-half:time,progress=Math.min(1,leg/duration);
  const turn=Math.max(0,Math.min(1,(leg-duration-p.delay*.28)/1.25));
  const t=reverse?1-progress:progress;
  return {x:p.a[0]+dx*t,z:p.a[1]+dz*t,heading:Math.atan2(-dx,-dz)+(reverse?Math.PI:0)+turn*Math.PI,
    speed:leg<duration?p.pace:0,phase:(leg*p.pace)*5.45};
}

const coats=[0x7c3545,0x485952,0x253849,0x8e794f,0x635b67,0x415c77,0x505b42,0x947963,0x343b43];
const skins=[0xd6aa88,0x9e6d53,0xb58161,0x704c3b,0xebc6a6,0xab8066];
const denim=[0x414854,0x5c6152,0x544841,0x304552,0x594f4c];
const hair=[0x332d29,0x46372c,0xa28760,0x695547,0x302b29];
export function campusLife(T,scene,world,navigation,collision){
  const probe=new T.Vector3();
  const paths=pedestrianPaths(world,(x,z)=>navigation.open(x,z)&&collision.clear(probe.set(x,1.91,z)));
  const max=matchMedia('(pointer:coarse)').matches?12:18;
  const people=new T.InstancedMesh(new T.SphereGeometry(1,9,7),new T.MeshLambertMaterial(),max*32);
  people.count=0;people.frustumCulled=false;people.receiveShadow=true;
  people.name='People on the surveyed campus paths';people.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(people);
  const shadowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 t;void main(){t=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 t;void main(){float a=max(0.,1.-dot(t,t));gl_FragColor=vec4(.13,.11,.09,.30*a*a);}'});
  const patches=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadowMaterial,max);
  patches.name='Pedestrian contact shadows';patches.frustumCulled=false;patches.count=0;scene.add(patches);
  const tr=new T.Object3D(),footprint=new T.Object3D(),shade=new T.Color();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let last=-Infinity,count=0,n=0,wasEnabled=true,wasStill=false,walkClock=0;
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity;
  function update(t,x,y,z,enabled,interval=100){
    if(!enabled&&!wasEnabled)return false;
    const still=reduced.matches||!Number.isFinite(interval);
    const relocated=Math.abs(x-lastX)>7||Math.abs(z-lastZ)>7||Math.abs(y-lastY)>7;
    if(enabled===wasEnabled&&still===wasStill&&!relocated&&(still||t-last<interval))return false;
    if(enabled&&!still&&!wasStill&&Number.isFinite(last))walkClock+=Math.min(1.25,Math.max(0,(t-last)/1000));
    last=t;lastX=x;lastY=y;lastZ=z;wasStill=still;wasEnabled=enabled;
    const previous=people.count;count=0;n=0;
    if(enabled&&y<100){
      const visible=paths.filter(p=>Math.hypot(p.x-x,p.z-z)<105).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
      for(const p of visible){
        const pose=samplePath(p,walkClock);
        if(Math.hypot(pose.x-x,pose.z-z)<1.45)continue;
        const ground=.10,cos=Math.cos(pose.heading),sin=Math.sin(pose.heading);
        const scale=.91+hash(p.seed+23)*.16,pick=(arr,k)=>arr[Math.floor(hash(p.seed+k)*arr.length)];
        const coat=pick(coats,10),face=pick(skins,31),pants=pick(denim,22),locks=pick(hair,54);
        const stride=pose.speed&&!still?Math.sin(pose.phase):0,bob=Math.abs(stride)*.026;
        const part=(lx,ly,lz,w,h,d,color,angle=0)=>{
          tr.position.set(pose.x+(lx*cos+lz*sin)*scale,ground+(ly+bob)*scale,pose.z+(-lx*sin+lz*cos)*scale);
          tr.rotation.order='YXZ';tr.rotation.set(angle,pose.heading,0);tr.scale.set(w*scale,h*scale,d*scale);
          tr.updateMatrix();people.setMatrixAt(count,tr.matrix);people.setColorAt(count++,shade.setHex(color));
        };
        // A tapered jacket, trousers, neck and face, with separate sleeves, shoes and bag.
        part(0,1.12,0,.221,.308,.139,coat);part(0,.957,0,.202,.177,.143,coat);
        part(0,1.425,0,.082,.12,.078,face);part(0,1.585,-.014,.119,.156,.113,face);
        part(0,1.677,.004,.126,.086,.121,locks);part(0,1.58,-.125,.028,.042,.026,face);
        if(hash(p.seed+68)>.52)part(0,1.57,.076,.125,.14,.075,locks);
        if(hash(p.seed+49)>.31){
          const bag=pick(denim,18);part(0,1.18,.142,.154,.21,.095,bag);
          part(0,1.05,.203,.125,.091,.047,bag);
          for(const side of [-1,1])part(side*.129,1.25,-.102,.025,.16,.028,bag);
        }
        for(const side of [-1,1]){
          const sw=side*stride,hip=side*.095;
          part(hip,.666,-sw*.082,.093,.226,.092,pants,sw*.39);
          part(hip,.295,-sw*.205,.071,.199,.082,pants,sw*.27+.04);
          part(hip,.078,-.037-sw*.264,.082,.057,.132,0xc3bbae,sw*.10);
          part(side*.222,1.212,sw*.046,.071,.188,.076,coat,-sw*.30);
          part(side*.241,.984,sw*.107-.027,.057,.13,.06,coat,-sw*.28-.20);
          part(side*.242,.845,sw*.14-.059,.048,.077,.052,face);
        }
        footprint.position.set(pose.x,.095,pose.z);footprint.rotation.set(-Math.PI/2,0,-pose.heading);
        footprint.scale.set(.74,.54,1);footprint.updateMatrix();patches.setMatrixAt(n++,footprint.matrix);
        if(n===max)break;
      }
    }
    people.count=count;patches.count=n;people.instanceMatrix.needsUpdate=true;
    if(people.instanceColor)people.instanceColor.needsUpdate=true;patches.instanceMatrix.needsUpdate=true;
    return previous>0||count>0;
  }
  return {update};
}
