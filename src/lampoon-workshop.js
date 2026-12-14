// Castle interiors are modeled in metres, along the spine of the street
// elevations. Each room has a single vertex-coloured batch and a short list of
// practical lights. They do not add lights or shadows to the outdoor renderer.
const finishes=['plain','wood','stone','brick','rug','tile','metal','emit','glass','plaster']
const vertexShader=`
  attribute vec4 surface;
  varying vec4 pigment;
  varying vec3 pos;
  void main(){
    pigment=surface;
    pos=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const fragmentShader=`
  varying vec4 pigment;
  varying vec3 pos;
  uniform vec4 source[LIGHTS];
  uniform vec3 tint[LIGHTS];
  uniform float warmth;
  uniform sampler2D fibre;
  void main(){
    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 a=abs(n);
    vec2 uv=a.y>.66?pos.xz:(a.z>a.x?pos.xy:pos.zy);
    float finish=floor(pigment.a+.5);
    vec3 c=pigment.rgb;
    float dust=texture2D(fibre,uv*.62).r;
    float grain=texture2D(fibre,uv*vec2(.28,2.7)).r;
    vec2 brick=uv*vec2(4.,12.);
    brick.x+=.5*mod(floor(brick.y),2.);
    vec2 tile=uv*5.;
    vec2 stagger=finish==3.?brick:tile;
    vec2 edge=abs(fract(stagger)-.5);
    float jointDistance=min(.5-edge.x,.5-edge.y);
    float mortar=1.-smoothstep(.01,.024+fwidth(jointDistance),jointDistance);
    if(finish==1.) c*=.69+.36*grain+.26*dust;
    else if(finish==2.||finish==9.) c*=.78+.44*dust;
    else if(finish==3.||finish==5.){
      float alternate=mod(floor(stagger.x)+floor(stagger.y),2.);
      c=mix(c*(.68+.38*dust+.18*alternate),finish==3.?vec3(.28,.18,.105):vec3(.055,.038,.026),mortar);
    }
    else if(finish==4.) c*=.57+.86*dust;
    vec3 lit=vec3(.112,.114,.146)*(.86+.16*n.y);
    vec3 sheen=vec3(0.);
    vec3 eye=normalize((cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-pos);
    for(int i=0;i<LIGHTS;i++){
      vec3 delta=source[i].xyz-pos;
      float d2=dot(delta,delta);
      vec3 dir=delta*inversesqrt(max(.001,d2));
      float f=d2*source[i].w;
      float fall=pow(max(0.,1.-f),2.)/(1.+4.2*f);
      vec3 lamp=tint[i]*fall*warmth;
      lit+=lamp*(.36+.82*max(0.,dot(n,dir)));
      if(finish==6.||finish==1.||finish==5.){
        float spec=pow(max(0.,dot(normalize(dir+eye),n)),finish==6.?29.:13.);
        sheen+=lamp*spec*(finish==6.? .65:.038);
      }
    }
    vec3 rgb=c*lit+sheen;
    if(finish==7.)rgb=c*warmth*1.45;
    if(finish==8.)rgb=c*(.64+.35*dust)+.1*rgb;
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
  }`

function grainMap(T){
  const data=new Uint8Array(128*128)
  let n=137
  for(let i=0;i<data.length;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;data[i]=n>>>24}
  const tex=new T.DataTexture(data,128,128,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

export function castleWorkshop(T,root,model,name){
  const positions=[],surface=[],faces=[],solid=[],lights=[],tints=[],halos=[],haloColors=[]
  const cache=new Map(),v=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,8,5)
  const rgb=new T.Color(),axis=new T.Vector3(),center=new T.Vector3(),size=new T.Vector3()
  function tint(color,style='plain'){
    if(!Number.isFinite(color))throw Error('Missing pigment in '+name)
    const id=finishes.indexOf(style)
    if(id===-1)throw Error('Unrecognized finish '+style+' in '+name)
    rgb.setHex(color)
    return [rgb.r,rgb.g,rgb.b,id]
  }
  function draw(shape,color,style,wall=false){
    const p=shape.attributes.position,idx=shape.index.array,first=positions.length/3
    if(wall){
      for(const k of idx)solid.push(...v.fromBufferAttribute(p,k).applyMatrix4(m).toArray())
      return
    }
    const t=tint(color,style)
    for(let k=0;k<p.count;k++){
      v.fromBufferAttribute(p,k).applyMatrix4(m)
      positions.push(v.x,v.y,v.z)
      surface.push(...t)
    }
    for(const k of idx)faces.push(first+k)
  }
  function rect(x,y,z,w,h,d,yaw=0){
    m.compose(center.set(x,y,z),q.setFromAxisAngle(up,yaw),size.set(w,h,d))
  }
  function along(a,b,w,d){
    center.fromArray(a)
    axis.fromArray(b).sub(center)
    const len=axis.length()
    if(len<1e-6)return false
    center.addScaledVector(axis,.5)
    m.compose(center,q.setFromUnitVectors(up,axis.divideScalar(len)),size.set(w,len,d))
    return true
  }
  function facet(points,c,f,farColor){
    const i=positions.length/3,t=tint(c,f)
    const far=farColor===undefined?t:tint(farColor,f)
    for(let k=0;k<points.length;k++){
      positions.push(...points[k]);surface.push(...(k<2?t:far))
    }
    faces.push(i,i+1,i+2)
    if(points.length===4)faces.push(i,i+2,i+3)
  }
  const B={
    // A lit panel can fade from its first edge to its opposite edge
    // using the same vertex buffer as the surrounding room.
    wash(a,b,c,d,near,far){facet([a,b,c,d],near,'emit',far)},
    textureMesh(build){build(T,root)},
    text(x,y,z,w,h,yaw,str,ink,bg=null){
      if(typeof document==='undefined'||!document.createElement)return
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(256,Math.min(1024,Math.round(w/h*160)))
      canvas.height=Math.max(72,Math.min(512,Math.round(canvas.width*h/w)))
      const ctx=canvas.getContext('2d'),css=c=>typeof c==='string'?c:'#'+rgb.set(c).getHexString()
      if(bg!=null){ctx.fillStyle=css(bg);ctx.fillRect(0,0,canvas.width,canvas.height)}
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=css(ink)
      const lines=String(str).split('\n')
      const pitch=canvas.height/lines.length
      ctx.font='600 '+Math.floor(.78*pitch)+'px Arial, sans-serif'
      lines.forEach((s,i)=>ctx.fillText(s,canvas.width/2,pitch*(i+.53),.976*canvas.width))
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.24}))
      mesh.position.set(x,y,z);mesh.rotation.y=yaw;mesh.name=name+' · '+str;mesh.userData.noPlayerCollision=true;root.add(mesh)
    },
    box(x,y,z,w,h,d,c,f,yaw=0){rect(x,y,z,w,h,d,yaw);draw(cube,c,f)},
    solid(x,y,z,w,h,d,yaw=0){rect(x,y,z,w,h,d,yaw);draw(cube,0,'plain',true)},
    ball(x,y,z,w,h,d,c,f){rect(x,y,z,w,h,d);draw(sphere,c,f)},
    rod(a,b,r,c,f,end=r,sides=8){
      if(!along(a,b,r,r))return
      const key=end/r+':'+sides
      if(!cache.has(key))cache.set(key,new T.CylinderGeometry(end/r,1,1,sides))
      draw(cache.get(key),c,f)
    },
    beam(a,b,w,d,c,f='wood'){if(along(a,b,w,d))draw(cube,c,f)},
    quad(a,b,c,d,color,f){facet([a,b,c,d],color,f)},
    tri(a,b,c,color,f){facet([a,b,c],color,f)},
    barrier(a,b,c,d){solid.push(...a,...b,...c,...a,...c,...d)},
    light(x,y,z,r,p=1,c=0xffc885){
      lights.push(new T.Vector4(x,y,z,1/(r*r)))
      tints.push(new T.Color(c).multiplyScalar(p))
    },
    glow(x,y,z,d=.26,c=0xffba57){halos.push(x,y,z);rgb.setHex(c);haloColors.push(rgb.r,rgb.g,rgb.b,d)}
  }
  model(B)
  const buffers=(positions,attribute,values)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    if(attribute)g.setAttribute(attribute,new T.Float32BufferAttribute(values,4))
    g.computeBoundingSphere()
    return g
  }
  const warmth={value:1}
  if(!lights.length)B.light(0,0,0,1,0)
  const mesh=new T.Mesh(buffers(positions,'surface',surface),new T.ShaderMaterial({
    uniforms:{source:{value:lights},tint:{value:tints},warmth,fibre:{value:grainMap(T)}},
    defines:{LIGHTS:lights.length},vertexShader,
    fragmentShader:'uniform mat4 modelMatrix;\n'+fragmentShader,side:T.DoubleSide
  }))
  mesh.geometry.setIndex(faces)
  mesh.name=name
  mesh.userData.noPlayerCollision=true
  root.add(mesh)
  if(halos.length){
    const glow=new T.Points(buffers(halos,'hue',haloColors),new T.ShaderMaterial({
      uniforms:{warmth},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`attribute vec4 hue;varying vec3 col;
        void main(){col=hue.rgb;vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;gl_PointSize=clamp(600.*hue.a/max(.05,-p.z),1.,160.);}`,
      fragmentShader:`varying vec3 col; uniform float warmth;
        void main(){float d=length(gl_PointCoord-.5);float a=exp(-d*8.)*.57*(1.-smoothstep(.36,.50,d));
          gl_FragColor=vec4(col,a*warmth);}`
    }))
    glow.name=name+' · candlelight'
    root.add(glow)
  }
  if(solid.length){
    const shell=new T.Mesh(buffers(solid),new T.MeshBasicMaterial())
    shell.userData.playerSolid=true
    shell.visible=false
    shell.name=name+' · walkable geometry'
    root.add(shell)
  }
  return warmth
}
