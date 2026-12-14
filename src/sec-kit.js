// Build separate batches for optically clear glass, opaque shells and the
// folded metal screens. No per-window scene objects or draw calls.
const finishes=['plain','stone','wood','metal','rug','emit','window','concrete','glass']
const vertex=`
  attribute vec4 surface;
  varying vec4 pigment;
  varying vec3 point;
  void main(){
    point=position; pigment=surface;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const fragment=`
  varying vec4 pigment;
  varying vec3 point;
  uniform sampler2D grain;
  uniform sampler2D sky;
  uniform float transparentPass;
  vec3 horizon(vec3 dir){
    vec2 uv=vec2(.5+atan(dir.z,dir.x)/6.283185,.5+asin(clamp(dir.y,-.99,.99))/3.14159);
    vec3 clouds=texture2D(sky,vec2(uv.x,.54+abs(uv.y-.5)*.9)).rgb;
    vec3 field=mix(vec3(.086,.138,.086),vec3(.37,.40,.38),clamp(-dir.y*3.,0.,1.));
    return mix(field,clouds,smoothstep(-.06,.07,dir.y));
  }
  void main(){
    float f=floor(pigment.a+.5);
    vec3 n=normalize(cross(dFdx(point),dFdy(point)));
    vec3 a=abs(n);
    vec2 uv=a.y>.68?point.xz:(a.x>a.z?point.zy:point.xy);
    vec3 v=normalize(cameraPosition-point);
    float ndv=clamp(dot(n,v),0.,1.);
    float edge=pow(1.-ndv,3.);
    vec3 sun=normalize(vec3(-.53,.86,-.44));
    float lambert=max(0.,dot(n,sun));
    float outer=max(max((1.-smoothstep(-3.,14.,point.z)),smoothstep(44.,57.,point.z)),smoothstep(13.,18.,point.y));
    // The atrium roof admits broad daylight. Galleries below the slabs
    // receive warmer bounce and less direct sky, especially at the skirting.
    vec2 g1=abs(point.xz-vec2(77.,31.))-vec2(19.,11.);
    vec2 g2=abs(point.xz-vec2(115.,17.))-vec2(11.,10.);
    float skylight=1.-smoothstep(-2.,6.,min(max(g1.x,g1.y),max(g2.x,g2.y)));
    float openSky=max(outer,skylight*.61);
    float light=.49+.216*openSky+n.y*.097+(.20+.38*outer)*lambert;
    float storey=min(abs(mod(point.y+2.7,5.4)-2.7),abs(point.y+4.8));
    light*=1.-.33*(1.-smoothstep(0.,.49,storey))*(1.-a.y);
    float overhang=smoothstep(57.,59.,point.x)*(1.-smoothstep(69.,71.,point.x))
                  *smoothstep(-2.,2.35,point.z)*(1.-smoothstep(4.,6.,point.z));
    light*=1.-.38*overhang;
    float speckle=texture2D(grain,uv*.15).r-.5;
    vec3 c=pigment.rgb*light;
    if(f==1.||f==7.||f==4.){
      vec2 g=uv/(f==1.?vec2(1.2,.6):vec2(2.4,1.2));
      vec2 seam=abs(fract(g)-.5);
      float distance=min(.5-seam.x,.5-seam.y);
      float joint=1.-smoothstep(.001,.004+fwidth(distance),distance);
      c*=1.+speckle*(f==4.?.34:.17)-joint*(f==4.?.04:.125);
      // Polished ground concourse. Restrict the sheen to the main
      // atrium's paving, fading to the dry stone of the corridors.
      if(f==1. && abs(point.y)<.002 && max(g1.x,g1.y)<2.){
        float polish=1.-smoothstep(-.45,2.,max(g1.x,g1.y));
        float shine=.08*edge+.14*pow(max(0.,dot(n,normalize(v+sun))),21.);
        // Soft reflected pools from the three disk lights over the lifts.
        vec2 q=point.xz-vec2(80.08,21.59)-v.xz*(4.59/max(v.y,.075));
        q.x-=4.72*clamp(floor(q.x/4.72+.5),-1.,1.);
        shine+=.11*(1.-smoothstep(.24,.99,length(q)));
        c=mix(c,c*.49+vec3(shine),polish);
      }
    }else if(f==2.){
      c*=.82+.34*texture2D(grain,uv*vec2(.056,1.45)).r+.11*speckle;
    }else if(f==3.){
      c+=vec3(.97,.98,1.)*(.14*edge+.36*pow(max(dot(n,normalize(v+sun)),0.),40.));
    }else if(f==5.)c=pigment.rgb*1.34;
    else if(f==6.||f==8.){
      vec3 r=reflect(-v,n);
      vec3 env=horizon(r);
      c=f==6.?mix(c*vec3(.085,.16,.20),env*vec3(.61,.78,.91),.44+.5*edge):mix(c*vec3(.55,.74,.81),env,.41+.43*edge);
    }
    vec3 delta=point-cameraPosition;
    float farFog=smoothstep(72.,378.,length(delta));
    gl_FragColor=vec4(mix(c,vec3(.66,.774,.87),farFog),transparentPass>.5?.25+edge*.42:1.);
    #include <colorspace_fragment>
  }`
export function secKit(T,scene,skyMap){
  let range=0,section='SEC'
  const batches=new Map(),solid=[],lod=[],shapes=new Map()
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,8,6)
  const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),center=v.clone(),up=new T.Vector3(0,1,0),dims=v.clone(),direction=v.clone()
  const color=new T.Color()
  const bytes=new Uint8Array(256*256)
  let seed=10347
  for(let i=0;i<bytes.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;bytes[i]=seed>>>24}
  const grain=new T.DataTexture(bytes,256,256,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true
  grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true
  const shaders=[0,1].map(alpha=>new T.ShaderMaterial({
    side:T.DoubleSide,transparent:!!alpha,depthWrite:!alpha,forceSinglePass:true,
    vertexShader:vertex,fragmentShader:fragment,uniforms:{sky:{value:skyMap},grain:{value:grain},transparentPass:{value:alpha}}
  }))
  function batch(x,z,c,style){
    color.set(c)
    const kind=Math.max(0,finishes.indexOf(style)),glass=kind===8?1:0
    const tag=section+' '+range+'/'+glass+'/'+[Math.floor(x/24),Math.floor(z/24)].join(':')
    let b=batches.get(tag)
    if(!b){b={tag,points:[],tint:[],index:[],glass,range};batches.set(tag,b)}
    b.kind=kind
    return b
  }
  function put(b,x,y,z){
    b.points.push(x,y,z)
    b.tint.push(color.r,color.g,color.b,b.kind)
  }
  function draw(g,c,style,blocked=false){
    const a=g.attributes.position,idx=g.index.array
    if(blocked){
      for(const i of idx){
        v.fromBufferAttribute(a,i).applyMatrix4(m)
        solid.push(v.x,v.y,v.z)
      }
      return
    }
    const b=batch(center.x,center.z,c,style),at=b.points.length/3
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(m)
      put(b,v.x,v.y,v.z)
    }
    for(const i of idx)b.index.push(i+at)
  }
  function orient(x,y,z,w,h,d,yaw){
    m.compose(center.set(x,y,z),q.setFromAxisAngle(up,yaw),dims.set(w,h,d))
  }
  function along(a,b,w,d){
    center.fromArray(a)
    direction.fromArray(b).sub(center)
    const len=direction.length()
    if(len<.00001)return false
    center.addScaledVector(direction,.5)
    m.compose(center,q.setFromUnitVectors(up,direction.divideScalar(len)),dims.set(w,len,d))
    return true
  }
  function face(a,b,c,d,tint,style){
    const e=batch(a[0],a[2],tint,style),i=e.points.length/3
    put(e,...a);put(e,...b);put(e,...c);e.index.push(i,i+1,i+2)
    if(d){put(e,...d);e.index.push(i,i+2,i+3)}
  }
  const B={
    near(r){range=r},far(r){range=-r},
    box(x,y,z,w,h,d,c,style,yaw=0){orient(x,y,z,w,h,d,yaw);draw(cube,c,style)},
    solid(x,y,z,w,h,d,yaw=0){orient(x,y,z,w,h,d,yaw);draw(cube,0,null,true)},
    ball(x,y,z,w,h,d,c,style){orient(x,y,z,w,h,d,0);draw(ball,c,style)},
    beam(a,b,w,d,c,style){if(along(a,b,w,d))draw(cube,c,style)},
    rod(a,b,r,c,style,r2=r,n=8){
      if(r<=0||!along(a,b,r,r))return
      const key=[r2/r,n].join(':')
      if(!shapes.has(key))shapes.set(key,new T.CylinderGeometry(r2/r,1,1,n))
      draw(shapes.get(key),c,style)
    },
    tri(a,b,c,tint,style){face(a,b,c,null,tint,style)},
    quad(a,b,c,d,tint,style){face(a,b,c,d,tint,style)},
    barrier(a,b,c,d){solid.push(...a,...b,...c);if(d)solid.push(...a,...c,...d)},
    text(x,y,z,w,h,yaw,str,ink,bg=null){
      if(typeof document==='undefined')return
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(256,Math.min(1024,Math.round(w/h*160)))
      canvas.height=Math.max(72,Math.min(512,Math.round(canvas.width*h/w)))
      const ctx=canvas.getContext('2d'),css=c=>typeof c==='string'?c:'#'+color.set(c).getHexString()
      if(bg!=null){ctx.fillStyle=css(bg);ctx.fillRect(0,0,canvas.width,canvas.height)}
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=css(ink)
      const lines=String(str).split('\n')
      const pitch=canvas.height/lines.length
      ctx.font='600 '+Math.floor(.78*pitch)+'px Arial, sans-serif'
      lines.forEach((s,i)=>ctx.fillText(s,canvas.width/2,pitch*(i+.53),.976*canvas.width))
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.24}))
      mesh.position.set(x,y,z);mesh.rotation.y=yaw;mesh.name='SEC · '+str;scene.add(mesh)
    }
  }
  function build(name,drawModel){
    section=name;range=0
    drawModel(B)
    for(const {tag,points,index,tint,glass,range} of batches.values()){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geometry.setAttribute('surface',new T.Float32BufferAttribute(tint,4))
      geometry.setIndex(index);geometry.computeBoundingSphere()
      const mesh=new T.Mesh(geometry,shaders[glass])
      mesh.name=tag;scene.add(mesh)
      if(range)lod.push({mesh,range})
    }
    batches.clear()
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(solid,3))
    const proxy=new T.Mesh(g,new T.MeshBasicMaterial())
    proxy.visible=false;proxy.userData.playerSolid=true;proxy.name='SEC · walkable surfaces'
    scene.add(proxy)
    return eye=>{
      for(const {mesh,range} of lod){
        const near=mesh.geometry.boundingSphere.center.distanceToSquared(eye)<range*range
        mesh.visible=range>0?near:!near
      }
    }
  }
  return {build,finish}
}
