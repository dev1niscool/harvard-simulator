// Massachusetts Avenue forecourt, looking toward the entrance. Photographs
// square-landmarks/smith-additional and corridor-extra/357-6 show the large
// open approach, movable metal chairs, banner poles and curbside bicycle dock.
// u increases towards Dunster Street, v points out towards the crosswalk.
const x0=-130.52,z0=-223.15,c=Math.cos(Math.PI/8),s=Math.sin(Math.PI/8)
const world=(u,v)=>[x0-c*u+s*v,z0-s*u-c*v]
export function onSmithPlaza(x,z){
  const u=-c*(x-x0)-s*(z-z0),v=s*(x-x0)-c*(z-z0)
  return u>-16&&u<18&&v>0&&v<25
}

export function addSmithPlaza(T,landscape,globe){
  const group=new T.Group()
  group.name='Smith Campus Center • Massachusetts Avenue plaza'
  group.position.set(x0,.096,z0)
  group.rotation.y=7*Math.PI/8
  const boxes=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12)
  const wheel=new T.TorusGeometry(.317,.022,6,28)
  wheel.rotateY(Math.PI/2)
  const batches=new Map(),obj=new T.Object3D(),up=new T.Vector3(0,1,0)
  const black=0x283032,iron=0x394039,blue=0x1172a6,metal=0xa4aaa9,chair=0xd6dcd8
  function emit(shape,color){
    if(!batches.has(shape))batches.set(shape,[])
    obj.updateMatrix()
    batches.get(shape).push([obj.matrix.clone(),new T.Color(color)])
  }
  function box(x,y,z,w,h,d,color,angle=0,shape=boxes){
    obj.position.set(x,y,z)
    obj.rotation.set(0,angle,0)
    obj.scale.set(w,h,d)
    emit(shape,color)
  }
  function post(x,y,z,r,h,color){box(x,y,z,r,h,r,color,0,round)}
  function bar(a,b,w,color,d=w){
    const p=new T.Vector3(...a),q=new T.Vector3(...b)
    obj.position.addVectors(p,q).multiplyScalar(.5)
    const axis=q.sub(p)
    obj.scale.set(w,axis.length(),d)
    obj.quaternion.setFromUnitVectors(up,axis.normalize())
    emit(boxes,color)
  }

  // Each setting is rotated independently, keeping the crosswalk axis open.
  const settings=[
    [-12.35,6.2,.28,2],[-10.8,9,.89,3],[-12.25,11.6,.03,3],
    [.9,5.3,.65,3],[4.5,5.8,.30,4],[8.5,6.15,1.08,3],
    [12.5,5.9,.51,2],[1.8,10.2,.88,3],[13.66,10.6,1.78,3],
    [6.8,13.3,.39,3],[10.4,13.4,-.07,3]
  ]
  for(const [x,z,a,n] of settings){
    post(x,.025,z,.24,.043,0x898f91)
    post(x,.38,z,.044,.71,metal)
    post(x,.723,z,.44,.045,metal)
    post(x,.752,z,.428,.014,0xdddcd4)
    for(let i=0;i<n;i++){
      const angle=a+2*Math.PI*i/n+.11*Math.sin(x*i)
      const cs=Math.cos(angle),sn=Math.sin(angle),offset=.686+.049*Math.sin(7*z+i)
      const point=(u,y,v)=>[x+cs*u+sn*(v+offset),y,z-sn*u+cs*(v+offset)]
      for(const side of [-.226,.226]){
        bar(point(side,.008,-.225),point(side,.635,-.171),.027,chair)
        bar(point(side,.008,.18),point(side,.86,.258),.029,chair)
        bar(point(side,.634,-.18),point(side,.634,.236),.034,chair)
      }
      for(let j=-2;j<=2;j++)box(...point(0,.455,j*.083),.46,.025,.072,chair,angle)
      for(let j=0;j<4;j++)box(...point(0,.59+j*.083,.235+j*.008),.45,.068,.018,chair,angle)
    }
  }
  // Tree wells follow the two rows in the municipal inventory. Leave the
  // trunks and canopies to the existing survey geometry.
  for(const [x,z] of [[10.6,10.2],[6.3,10.1],[12.7,16.2],[4.2,16.2],[8.4,16.2]]){
    box(x,.013,z,1.84,.024,1.78,0x42382d)
    for(const side of [-1,1]){
      box(x,.034,z+side*.886,1.92,.07,.095,0x9a9790)
      box(x+side*.91,.034,z,.1,.07,1.69,0x9a9790)
      for(let j=-8;j<=8;j++){
        const long=Math.abs(j)>=4
        box(x+j*.10,.034,z+side*(long?.419:.607),.052,.024,long?.826:.458,iron)
      }
    }
  }
  // Curbside station. Three different rack states and see-through rims.
  const rack=22.11
  box(7.45,.037,rack,12.4,.074,.48,0x5b6266)
  box(.64,.975,rack,.56,1.95,.3,metal)
  box(.64,1.42,rack+.16,.50,.92,.036,blue)
  box(.64,1.32,rack+.192,.395,.306,.03,black)
  box(.64,1.33,rack+.21,.32,.23,.012,0x879aa2)
  for(let i=0;i<16;i++){
    const x=1.52+i*.79
    box(x,.402,rack,.205,.68,.298,i%2?0x9ea5a5:blue)
    box(x,.753,rack,.217,.059,.311,black)
    box(x,.786,rack,.148,.013,.224,metal)
    if(![1,4,5,9,12,14].includes(i))continue
    const y=.343,z=rack-.32,b=z-1.08
    for(const v of [z,b]){
      box(x,y,v,1,1,1,black,0,wheel)
      box(x,y,v,.91,.91,.91,metal,0,wheel)
      for(let j=0;j<6;j++){
        const h=.291*Math.sin(j*Math.PI/6),d=.291*Math.cos(j*Math.PI/6)
        bar([x,y+h,v+d],[x,y-h,v-d],.008,metal)
      }
      post(x,y,v,.051,.084,metal)
    }
    const crank=[x,.289,b+.425],seat=[x,.79,b+.322],fork=[x,.76,z-.12]
    for(const [a,p,r] of [[[x,y,b],crank,.035],[[x,y,b],seat,.032],[crank,seat,.061],
      [crank,fork,.095],[fork,[x,y,z],.048],[fork,[x,1.11,z-.212],.043]]){
      bar(a,p,r,blue)
    }
    box(x,.841,b+.316,.204,.091,.26,black)
    bar([x-.284,1.11,z-.212],[x+.284,1.11,z-.212],.039,black)
    box(x,.811,z+.009,.367,.048,.305,iron)
    for(const sign of [-1,1]){
      box(x+sign*.187,.892,z,.018,.17,.313,iron)
      box(x,.976,z+sign*.149,.378,.026,.026,iron)
      box(x+sign*.043,.492,b,.04,.22,.374,blue)
      box(x+sign*.065,.51,b,.004,.029,.289,0xe1eef1)
    }
  }

  // Paired cast-iron lamps with fluted bases and crimson banner brackets.
  // Feed the opal shades to the campus evening-light pass in survey space.
  for(const [x,z] of [[-11.96,22.86],[-1.32,22.74]]){
    post(x,2.15,z,.079,4.3,iron)
    for(const [y,r,h] of [[.09,.24,.18],[.42,.18,.58],[.72,.205,.10],[.83,.145,.13],
      [1,.097,.08],[3.86,.103,.08],[4.04,.127,.13],[4.3,.105,.17]]){
      post(x,y,z,r,h,iron)
    }
    for(const side of [-1,1]){
      const u=x+.365*side
      bar([x,3.82,z],[u,4.126,z],.048,iron)
      bar([x,4.126,z],[u,4.126,z],.058,iron)
      post(u,4.21,z,.079,.245,iron)
      post(u,4.32,z,.137,.105,iron)
      const [gx,gz]=world(u,z)
      globe(gx,4.69,gz)
      post(u,4.856,z,.068,.085,iron)
      post(u,4.94,z,.024,.128,black)
      const banner=x+.32*side
      for(const y of [2.68,3.59])box(banner,y,z,.64,.029,.028,iron)
      box(banner,3.14,z,.465,.879,.014,side>0?0x9c202e:0xb23836)
      for(let j=0;j<3;j++)box(banner,3.306-j*.078,z,.27-.044*j,.035,.017,0xe8c4aa)
      box(banner,2.83,z,.463,.066,.02,0x7b1c27)
    }
  }
  const material=new T.MeshLambertMaterial()
  for(const [geometry,instances] of batches){
    const mesh=new T.InstancedMesh(geometry,material,instances.length)
    instances.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=mesh.receiveShadow=true
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  // Restrict the fine silhouette of the chairs and wheels to local views.
  const lod=new T.LOD()
  lod.name='Smith plaza detail'
  lod.position.copy(group.position)
  group.position.set(0,0,0)
  lod.addLevel(group,0)
  lod.addLevel(new T.Group(),165,.10)
  landscape.add(lod)
  return group
}
