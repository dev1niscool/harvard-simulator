// The 1926 bell displayed on the west landing. The sounding bell is in the tower.
export function addPorticoBell(T,group,portico) {
  const display=new T.Group();
  display.name='Original Memorial Church bell · west portico';
  // The survey closes the brick return at u −8.7. Both bearings sit outside it.
  display.position.fromArray(portico.p(-9.83,1.46,-1.47));display.rotation.y=portico.yaw;
  const loader=new T.TextureLoader();
  function photograph(name) {
    const map=loader.load(new URL('../assets/references/portico-bell/'+name+'.webp',import.meta.url).href);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  const bronze=new T.MeshStandardMaterial({map:photograph('cast-bronze'),roughness:.52,metalness:.16,side:T.DoubleSide});
  // Interior return, rolled lip, waist, alternating raised bead lines, crown.
  const profile=[[.17,.12],[.48,.12],[.65,.14],[.695,.052],[.738,.045],[.758,.069],
    [.755,.093],[.731,.101],[.727,.117],[.711,.134],[.681,.163],[.645,.215],[.610,.274],
    [.615,.283],[.608,.295],[.597,.305],[.594,.315],[.597,.322],[.585,.338],[.554,.414],
    [.507,.578],[.465,.792],[.455,.921],[.457,.934],[.453,.946],[.447,.950],
    [.445,1.023],[.450,1.031],[.449,1.042],[.441,1.054],[.424,1.089],
    [.397,1.116],[.355,1.141],[.307,1.156],[.273,1.172],[.224,1.183],[0,1.188]];
  const form=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),56,-Math.PI);
  const pos=form.attributes.position,uv=form.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setY(i,pos.getY(i)/1.188);
  const shell=new T.Mesh(form,bronze);shell.name='Cast bronze shell and molded inscription';
  shell.castShadow=true;shell.receiveShadow=true;display.add(shell);

  // All dark iron pieces share one batch, including the tapered axle pedestals.
  const coordinates=[],normals=[],matrix=new T.Matrix4(),rotation=new T.Euler(),q=new T.Quaternion();
  function iron(geom,x=0,y=0,z=0,rotateZ=0) {
    rotation.set(0,0,rotateZ);q.setFromEuler(rotation);
    matrix.compose(new T.Vector3(x,y,z),q,new T.Vector3(1,1,1));
    const g=geom.index?geom.toNonIndexed():geom;g.applyMatrix4(matrix);
    coordinates.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
    if(g!==geom)g.dispose();geom.dispose();
  }
  function block(x,y,z,w,h,d) {iron(new T.BoxGeometry(w,h,d),x,y,z)}
  function extruded(shape,depth,x=0) {
    const g=new T.ExtrudeGeometry(shape,{depth,curveSegments:16,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2});
    iron(g,x,0,-depth/2);
  }
  const yoke=new T.Shape();
  yoke.moveTo(-.73,.67);yoke.lineTo(-.73,1.12);
  yoke.bezierCurveTo(-.73,1.50,-.46,1.72,0,1.72);
  yoke.bezierCurveTo(.47,1.72,.73,1.49,.73,1.12);yoke.lineTo(.73,.67);
  yoke.lineTo(.54,.67);yoke.lineTo(.54,.985);
  yoke.bezierCurveTo(.54,1.145,.30,1.235,0,1.241);
  yoke.bezierCurveTo(-.30,1.235,-.54,1.145,-.54,.985);
  yoke.lineTo(-.54,.67);yoke.closePath();
  for(const x of [-.077,.077]){
    const pocket=new T.Path();pocket.moveTo(x-.020,1.26);pocket.lineTo(x-.020,1.32);
    pocket.lineTo(x+.020,1.32);pocket.lineTo(x+.020,1.26);pocket.closePath();yoke.holes.push(pocket);
  }
  extruded(yoke,.175);
  for(const side of [-1,1]){
    const x=side*.90;
    block(x,.031,0,.31,.052,.56);
    const bearing=new T.Shape();
    bearing.moveTo(-.13,.06);bearing.lineTo(.13,.06);bearing.lineTo(.082,.58);
    bearing.quadraticCurveTo(0,.73,-.082,.58);bearing.closePath();extruded(bearing,.33,x);
    iron(new T.CylinderGeometry(.098,.098,.38,18),side*.773,.687,0,Math.PI/2);
    iron(new T.CylinderGeometry(.13,.13,.12,24),x,.687,0,Math.PI/2);
    for(const u of [-.105,.105])for(const v of [-.218,.218])iron(new T.CylinderGeometry(.019,.019,.022,6),x+u,.064,v);
  }
  iron(new T.CylinderGeometry(.142,.170,.055,30),0,1.213,0);
  for(const u of [-.079,.079])iron(new T.CylinderGeometry(.019,.019,.086,8),u,1.266,0);
  const frame=new T.BufferGeometry();frame.setAttribute('position',new T.Float32BufferAttribute(coordinates,3));frame.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  frame.computeBoundingSphere();
  const castIron=new T.Mesh(frame,new T.MeshStandardMaterial({color:0x302e2e,roughness:.61,metalness:.21}));
  castIron.name='Cast iron yoke, axles and twin bearing pedestals';castIron.castShadow=true;castIron.receiveShadow=true;display.add(castIron);
  // Plaque faces west on the brick return, beside the bell in the 2025 oblique.
  const plaque=new T.Mesh(new T.PlaneGeometry(.63,.405),new T.MeshLambertMaterial({map:photograph('marker-face')}));
  plaque.name='Original Memorial Church Bell marker';plaque.position.set(1.090,1.42,-1.27);plaque.rotation.y=-Math.PI/2;display.add(plaque);
  group.add(display);
  return display;
}
