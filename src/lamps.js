// Reuse the street furniture's physical globe positions for the evening light pass.
export function createEveningLights(T,scene){
  const globes=scene.getObjectByName('Opal lamp globes');
  if(!globes)return {set(){},update(){}};
  const group=new T.Group(),matrix=new T.Matrix4(),centers=[],xyz=[];
  group.name='Evening street lighting';group.visible=false;scene.add(group);
  for(let i=0;i<globes.count;i++){
    globes.getMatrixAt(i,matrix);const p=new T.Vector3().setFromMatrixPosition(matrix);centers.push(p);xyz.push(p.x,p.y,p.z);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{pixels:{value:600}},
    vertexShader:`uniform float pixels;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(pixels/max(1.,-p.z),1.,55.);}`,
    fragmentShader:`void main(){float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard;float a=.48*exp(-5.*r)+.09*(1.-r)*(1.-r);gl_FragColor=vec4(1.,.72,.39,a);}`});
  group.add(new T.Points(geometry,glow));
  const lights=Array.from({length:2},()=>{const lamp=new T.PointLight(0xffd69d,0,13,2);group.add(lamp);return lamp});
  let lastX=Infinity,lastZ=Infinity,lastY=Infinity;
  function set(dusk){group.visible=dusk;scene.userData.setLampField?.(dusk);globes.material.emissive.set(dusk?0xffcf8c:0xa19265);globes.material.emissiveIntensity=dusk?1.15:.25;lastX=Infinity}
  function update(x,y,z,pixels){
    if(!group.visible)return;glow.uniforms.pixels.value=pixels*1.55;
    if(Math.hypot(lastX-x,lastZ-z,lastY-y)<4)return;
    lastX=x;lastY=y;lastZ=z;let first=null,second=null,d1=24**2,d2=24**2;
    for(const p of centers){const d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;if(d<d1){d2=d1;second=first;d1=d;first=p}else if(d<d2){d2=d;second=p}}
    for(const [i,p] of [first,second].entries()){lights[i].intensity=p?(p.y>5?25:10):0;if(p)lights[i].position.copy(p)}
  }
  return {set,update};
}
