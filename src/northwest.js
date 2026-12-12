// Northwest Building, PIRC site 04560, Cambridge object 340. The 2008
// building is glass on the lawn and in the two courts, brick along the
// services and stepped mechanical screens. The rest of the campus builder
// keeps the city's roof geometry and the registered aerial photography.
// https://harvardplanning.emuseum.com/sites/04560/northwest-building
// https://commons.wikimedia.org/wiki/Category:Northwest_Science_Building
// Harvard Magazine, September 2008, crg_page_25_0002 and crg_page_25_0003.
import {makeYardBatch} from './yard-detail-distance.js'
import {windowOptics,reflectionFunction} from './window-glazing.js'

const silver=0x999e9e,pewter=0x737e82,bronze=0x5a5046,alloy=0xbbc0c1,steel=0x465055
const shadow=0x252927,glass=0x447083,timber=0xaa7952
const nightLights=[0xbcc4b8,0xccbb95,0x7d827b,0x939288]
const inside=[0x413933,0x34413d,0x344146,0x424042,0x384248]

// Left end to right end, as seen from outside. Endpoints select faces in
// the survey rather than relying on triangle order or a rectangular hull.
const elevations=[
  ['atrium',82.53,-934.79,94.49,-933.94,18.49],
  ['return',83.13,-945.11,82.53,-934.79,18.49],
  ['lawn',94.58,-934.70,129.01,-932.83,18.49],
  ['corner',129.01,-932.83,129.47,-941.94,18.49],
  ['north',119.17,-968.17,86.78,-969.98,18.49],
  ['reveal',119.71,-978.72,119.17,-968.17,18.49],
  ['end',109.52,-979.45,117.72,-978.83,18.49],
  ['oxford',113.92,-1055.31,109.52,-979.45,18.49],
  ['east',143.95,-965.84,149.0,-1059.54,18.49],
  ['hammond',158.32,-1029.98,198.16,-1038.19,9.90],
  ['link',149.6,-1027.0,158.57,-1028.89,9.90],
  ['lowEnd',198.16,-1038.19,185.34,-1057.41,9.90],
  ['rear',181.23,-1056.57,148.93,-1058.36,9.90],
]

function plane([name,x,z,bx,bz,top]){
  const width=Math.hypot(bx-x,bz-z),tx=(bx-x)/width,tz=(bz-z)/width
  const pos=(u,y,v)=>[x+tx*u-tz*v,y,z+tz*u+tx*v]
  const contains=([xx,yy,zz])=>{
    const d=(xx-x)*tx+(zz-z)*tz
    return d>-.045 && d<width+.045 && yy<top+.055 && Math.abs((xx-x)*tz-(zz-z)*tx)<.025
  }
  return {name,width,top,pos,contains}
}

// Samples of the campus panorama move on the outside of the glass.
// The stair, floor plates, light strips, tables and partition walls
// behind the glass keep their own depth, including after dark.
function laboratoryGlass(T,scene){
  const optics=windowOptics(T,scene)
  // Rebuild with tools/capture-street-reflections.cjs --northwest.
  const lawn=new T.TextureLoader().load(new URL('../assets/environment/northwest-window-surroundings.webp',import.meta.url).href)
  lawn.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.62,depthWrite:false})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.campusSurroundings={value:optics.surroundings}
    shader.uniforms.campusDusk=optics.dusk
    shader.uniforms.lawnPanorama={value:lawn}
    const vary='varying vec3 laboratoryEye;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      laboratoryEye=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;`)
    shader.fragmentShader='uniform sampler2D lawnPanorama;\n'+vary+reflectionFunction+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 V=normalize(laboratoryEye);
      vec3 world=cameraPosition-laboratoryEye;
      vec3 ray=reflect(-V,N);
      vec3 sky=campusOutside(world,ray);
      if(N.z>.90 && world.z>-948.){
        ray+=(world-vec3(94.,5.4,-931.8))/47.;
        vec2 q=ray.xz/dot(abs(ray),vec3(1.));
        if(ray.y<0.)q=(1.-abs(q.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),q));
        vec2 uv=((q*.5+.5)*767.+2.5)/772.;
        uv.y=(1.-campusDusk+uv.y)*.5;
        sky=texture2D(lawnPanorama,uv).rgb*vec3(.73,.90,1.05)+vec3(.015,.026,.035);
      }
      float angle=1.-abs(dot(N,V));
      outgoingLight=mix(outgoingLight*.64,sky*vec3(.75,.92,1.),.57+.39*angle);
      diffuseColor.a=clamp(.68+angle*angle*.25-campusDusk*.29,.32,.96);
      float bay=floor(dot(world.xz,abs(N.zx))*.29);
      float lit=step(.68,fract((bay+floor(world.y/4.45)*3.)*.382));
      // Only offices pick up warm artificial light. Keep the stair and
      // entrance glass continuous from the ground to the roof.
      float office=step(4.63,world.y)*(1.-step(-944.,world.z)*(1.-step(94.6,world.x)));
      outgoingLight+=campusDusk*vec3(.36,.20,.07)*lit*office*(1.-angle);
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'northwest-reflective-lab-v1'
  return mat
}

function kit(T){
  const paint=new Map(),batches=new Map()
  function emit(kind,col,points,fine=false,uv=[]){
    if(!batches.has(kind))batches.set(kind,makeYardBatch(kind==='brick'?kind:'solid'))
    if(!paint.has(col))paint.set(col,new T.Color(col))
    batches.get(kind).add(fine?'near':'always',paint.get(col),points,uv)
  }
  function frame(f){
    const p=f.pos
    function pane(a,b,y,h,v,col=glass,kind='glass',fine=false){
      if(b<=a||h<=0)return
      emit(kind,col,[p(a,y,v),p(b,y,v),p(b,y+h,v),p(a,y+h,v)],fine,
        kind==='brick'?[[a/4,y/4],[b/4,y/4],[b/4,(y+h)/4],[a/4,(y+h)/4]]:[])
    }
    function block(x,y,z,w,h,d,c,fine=false){
      const a=x-w*.5,b=x+w*.5,l=y-h*.5,t=y+h*.5,u=z+d*.5,v=z-d*.5
      const p0=p(a,l,u),p1=p(b,l,u),p2=p(b,t,u),p3=p(a,t,u)
      const q0=p(a,l,v),q1=p(b,l,v),q2=p(b,t,v),q3=p(a,t,v)
      for(const face of [[p0,p1,p2,p3],[q1,q0,q3,q2],[p3,p2,q2,q3],[p1,p0,q0,q1],[p0,p3,q3,q0],[p1,q1,q2,p2]]){
        emit('solid',c,face,fine)
      }
    }
    return {...f,block,pane,emit}
  }
  return {frame,batches,emit}
}

function vestibule(F,u,v,w){
  const {block,pane}=F
  for(const side of [-1,1]){
    block(u+side*(w/2+.10),1.6,v,.2,3.2,1.1,pewter)
    block(u+side*(w/2+.12),1.62,v+.565,.15,3.16,.03,alloy,true)
  }
  block(u,3.14,v,w+.42,.25,1.16,alloy)
  block(u,2.875,v,w,.24,.94,steel)
  block(u,2.72,v+.37,w,.05,.065,shadow,true)
  block(u,.036,v,w,.072,1.26,pewter)
  const spacing=w/6
  for(let i=0;i<6;i++){
    const x=u+spacing*(i-2.5)
    pane(x-spacing*.5,x+spacing*.5,.07,2.67,v+.18,0x3f5c65)
    block(x,.156,v+.19,spacing,.166,.11,steel)
    block(x,2.68,v+.19,spacing,.12,.11,steel,true)
    if(i===0||i===5){
      block(x,1.52,v+.22,.25,.38,.03,0xdddcd9,true)
      for(let j=0;j<4;j++)block(x,1.62-j*.045,v+.242,.16,.014,.012,pewter,true)
    }else{
      const handle=x+(i%2?1:-1)*(spacing/2-.14)
      block(handle,1.18,v+.342,.035,.64,.04,alloy,true)
      for(const y of [.895,1.465])block(handle,y,v+.29,.036,.044,.125,alloy,true)
    }
  }
  for(let i=-3;i<=3;i++)block(u+i*spacing,1.4,v+.195,.079,2.67,.12,steel)
}

function atrium(F){
  const {pane,block,pos:p,width:w,emit}=F
  // The tall stair end sits under a warm timber soffit behind a thin
  // folded-metal edge. Its curtain wall turns the corner without a pier.
  block(w/2,18.36,.18,w+.18,.29,2.39,silver)
  block(w-.12,11.28,.55,.33,14.16,1.61,alloy)
  block(.12,9.19,-.52,.24,18.38,1.03,timber)
  const wood=[0x986d49,0xb48355,0xaa7952,0xb68253,0xa46f49]
  for(let i=0;i<18;i++){
    block(w*.5,18.18,-1+(i+.5)*.128,w-.25,.085,.123,wood[(3*i)%5],true)
    block(w-.305,11.17,-1+(i+.5)*.128,.07,13.94,.123,wood[(i+2)%5],true)
  }
  block(w/2,9,-6.2,w,18,.15,0x59544a)
  block(w-.16,9.02,-3.51,.26,18.04,5.2,timber)
  block(w/2,9.01,-.82,w,.075,.47,pewter)
  block(w/2,17.98,-.44,w,.22,1.26,bronze)
  // Four active doors between two fixed sidelights.
  vestibule(F,7.4,-.03,6.7)
  pane(.2,3.84,0,3.28,-.34)
  pane(10.95,w-.17,0,3.28,-.34)
  block(5.97,.176,-.35,w-.13,.35,.20,pewter)
  for(let j=0;j<11;j++)block(w/2,3.33+j*1.45,-.31,w-.23,.068,.22,j%3?pewter:alloy)
  for(let i=0;i<3;i++){
    const a=.14+i*(w-.37)/3,b=.14+(i+1)*(w-.37)/3
    pane(a,b,3.22,14.93,-.40,i===1?0x527889:glass)
    block(a,10.69,-.44,.052,14.93,.145,steel)
    block(a+.13,10.69,-.705,.067,14.86,.32,pewter,true)
  }
  // Independent stringers, clear balustrade and landings visible through
  // both glazed faces. Switchback flights step away from the front wall.
  for(let j=0;j<4;j++){
    const y=j*4.46
    block(1.58,y+.12,-3.18,2.8,.24,5.33,0xb0aa9a)
    block(w-1.57,y+2.35,-3.18,2.65,.22,5.33,0xada490)
    for(let k=0;k<2;k++){
      const left=k?y+4.58:y+.12,right=y+2.35,z=k?-3.25:-1.38
      for(const [dy,h,c] of [[-.10,.22,0xd6d1bc],[.21,.32,0x778284],[.73,.065,alloy]]){
        emit('solid',c,[p(2.9,left+dy,z),p(w-2.87,right+dy,z),p(w-2.87,right+dy+h,z),p(2.9,left+dy+h,z)],k===1)
      }
      for(let i=0;i<12;i++){
        const r=(i+.5)/12
        block(2.9+(w-5.77)*r,left+(right-left)*r+.05,z-.71,.54,.11,1.41,0xa79884,true)
      }
    }
    for(const u of [1.7,w-1.8])block(u,y+4.18,-3.1,1.7,.052,.34,nightLights[j],true)
  }
}

function officeFloor(F,a,b,y,top,n,row){
  const {block,pane}=F
  const w=(b-a)/n,h=top-y
  block((a+b)/2,y+.19,-1.22,b-a,.38,2.55,0x4f5757)
  block((a+b)/2,top-.31,-1.22,b-a,.11,2.55,0x736957,true)
  for(let i=0;i<n;i++){
    const l=a+i*w,x=l+w/2,seed=(i*7+row*3+Math.round(a*3))%13
    const tint=[0x405e6c,0x446270,0x496778,0x516d7c,0x40606c][seed%5]
    pane(l,l+w,y+.26,h-.49,-.13,tint)
    pane(l,l+w,y,h,-2.39,inside[seed%5],'solid')
    // A fixed narrow light, opening vent and wide plate form each bay.
    block(l,y+h/2,-.04,.067,h-.21,.21,silver)
    const u=l+w*(i%2?.71:.29)
    block(u,y+h/2,-.042,.07,h-.38,.19,pewter,true)
    block(u,y+h/2,-.145,.11,h-.41,.18,steel,true)
    block(l,y+h*.5,-1.25,.145,h-.44,2.14,0x65635d,true)
    if(seed===4||seed===6||seed===2){
      const shade=h*(seed===6?.64:.37)
      pane(l+.04,l+w-.04,top-shade-.28,shade,-.31,0x9b9e92,'solid',true)
      block(x,top-shade-.28,-.32,w-.08,.035,.062,bronze,true)
    }
    if(seed%3!==2){
      pane(x-w*.31,x+w*.31,top-.78,.10,-1.56,nightLights[seed%4],'lamp',true)
      block(x,y+1.11,-1.23,w*.81,.14,.92,0x7c6956,true)
      block(x+.22,y+1.47,-1.38,.65,.48,.084,shadow,true)
    }
  }
  block((a+b)/2,y+.18,.004,b-a,.49,.285,row===1?bronze:silver)
  block((a+b)/2,top-.165,.012,b-a,.33,.294,silver)
  block((a+b)/2,y+.438,.073,b-a,.045,.28,alloy,true)
  block((a+b)/2,top-.338,.078,b-a,.05,.25,steel,true)
}

function laboratory(F){
  const {pane,block,width:w,name}=F
  const east=name==='east',oxford=name==='oxford',low=F.top<10,side=name==='return'
  const brickWall=(a,b)=>{
    pane(a,b,0,4.57,.02,0xead9c7,'brick')
    const n=Math.round((b-a)/3.6)
    for(let k=0;k<n;k++){
      const x=a+(b-a)*(k+.5)/n
      block(x,2.14,.064,1.12,4.28,.12,0x453533)
      pane(x-.45,x+.45,.13,4,.142,glass)
      for(const dir of [-1,1])block(x+dir*.525,2.14,.117,.085,4.26,.23,0x875047,true)
    }
  }
  if(side){
    const br=w-3.7
    pane(0,br,0,F.top,0,0xeacebe,'brick')
    for(let j=1;j<5;j++)block(br*.5,j*4.19,-.04,br,.15,.23,bronze)
    pane(br,w,0,F.top,-.29,glass)
    block(br,9,-3.2,.12,18,6.22,bronze)
    block(br,9.25,-.14,.27,18.5,.58,alloy)
    for(let j=0;j<=12;j++)block(br+1.85,.23+j*1.48,-.23,3.75,.07,.26,silver)
    block(br+1.83,18.34,-.03,3.79,.3,1.2,silver)
    return
  }
  const brickEnd=name==='hammond'?w-14:name==='lowEnd'||name==='rear'||name==='link'?0:w
  if(brickEnd<w)brickWall(brickEnd,w)
  if(brickEnd>0){
    const count=Math.ceil(brickEnd/1.96)
    for(let j=0;j<count;j++){
      const a=brickEnd*j/count,b=brickEnd*(j+1)/count
      pane(a,b,.14,4.47,-.18,0x436466)
      pane(a,b,.12,4.50,-2.57,inside[j%5],'solid')
      block(a,2.26,-.07,.065,4.51,.26,alloy)
      if(j%3===0){
        block(a+.16,2.22,-1.74,.46,4.46,.44,0xb5af9f,true)
        block(a+.83,.45,-1.94,1.06,.78,.8,0x982e2d,true)
      }
      pane(a+.12,b-.11,3.91,.12,-2.5,0xccbc9a,'lamp',true)
    }
    block(brickEnd*.5,3.58,-.087,brickEnd,.083,.236,silver)
    block(brickEnd*.5,.134,-.06,brickEnd,.268,.26,pewter)
  }
  const levels=low?[4.53,9.90]:[4.53,8.93,13.32,17.84]
  const n=Math.round(w/3.52)
  for(let i=1;i<levels.length;i++)officeFloor(F,0,w,levels[i-1],levels[i],n,i)
  for(const x of [.053,w-.053])block(x,F.top*.5,.021,.113,F.top,.27,silver)
  block(w*.5,4.45,.061,w,.29,.48,name==='lawn'||low?timber:pewter)
  block(w*.5,4.31,.10,w,.065,.59,steel)
  if(low){
    block(w*.5,9.7,.148,w,.38,.19,timber)
    block(w*.5,4.74,.158,w,.61,.18,0xb88751)
  }else block(w*.5,18.13,-.014,w,.72,.39,alloy)
  const roof=F.top
  block(w*.5,roof-.01,.018,w+.06,.087,.59,pewter)
  for(let j=1;j<n;j++){
    const x=w*j/n
    if(j%2)block(x,4.49,.326,.04,.34,.046,steel,true)
    block(x,roof-.28,.192,.025,.50,.04,pewter,true)
  }
  if(east||oxford){
    // Double-height timber-lined bays interrupt the glass ribbons.
    for(const [index,y] of [[Math.round(n*.30),4.78],[Math.round(n*.68),9.15]]){
      const span=2*w/n,x=w*index/n
      for(const sign of [-1,1]){
        block(x+sign*span/2,y+4.07,.67,.25,8.45,1.31,bronze)
        block(x+sign*(span/2-.08),y+4.04,.71,.144,8.22,1.32,timber)
        block(x+sign*span/2,y+4.07,1.34,.25,8.45,.08,silver)
      }
      for(const yy of [y,y+8.18]){
        block(x,yy,.68,span,.23,1.32,timber)
        block(x,yy,1.36,span+.23,.14,.074,alloy)
      }
      block(x,y+1.04,1.11,span,.055,.088,pewter,true)
      for(let j=-2;j<=2;j++)block(x+j*span/5,y+.55,1.1,.05,1,.066,silver,true)
      if(y<6)vestibule(F,x,.54,5.88)
    }
  }else if(name==='north')vestibule(F,w*.66,.54,5.54)
}

// Narrow shade slots on the service return, a head-height entry light
// and the tapered metal light standard at the south lawn approach.
function courtDetails(B){
  for(const f of [
    ['service',85.85,-960.69,85.03,-946.57,18.49],
    ['end',86.78,-969.98,86.36,-962.26,18.49]
  ]){
    const {width:w,block,pane}=B.frame(plane(f))
    for(let i=0;i<4;i++){
      const h=1.04+4.34*i
      block(w*.5,h+1.18,.05,w-.84,2.42,.12,0x392d29)
      pane(.52,w-.52,h+.05,2.24,.124,0x3f5765)
      for(let u=.56;u<w-.5;u+=1.98)block(u,h+1.19,.165,.063,2.25,.185,pewter)
      block(w*.5,h+2.39,.22,w-.6,.113,.52,bronze)
      block(w*.5,h,.105,w-.77,.115,.245,steel)
    }
  }
  const {block,pane}=B.frame(plane(elevations[0]))
  block(3.14,2.18,1.62,.096,4.36,.096,shadow)
  block(3.14,.24,1.62,.172,.48,.172,steel)
  block(3.14,4.38,1.62,.59,.092,.47,shadow)
  block(3.14,4.26,1.62,.35,.16,.25,steel,true)
  pane(2.99,3.29,4.22,.075,1.754,0xd5c7a8,'lamp',true)
}

function plantScreens(B){
  for(const face of [
    ['lawn screen',92.01,-943.92,125.60,-942.05,25.90],
    ['west plant',118.04,-1044.53,114.39,-983.57,22.56],
    ['east plant',132.15,-950.52,137.86,-1046.70,22.56],
    ['south plant',114.39,-983.57,129.88,-982.63,22.56]
  ]){
    const {width:w,top,block}=B.frame(plane(face))
    const height=top-18.49,modules=Math.round(height/.86)
    block(w/2,top+.017,.03,w+.12,.105,.26,pewter)
    for(let j=0;j<modules;j++){
      const y=18.49+j*height/modules
      block(w/2,y+.037,.079,w,.092,.17,steel)
      block(w/2,y+.104,.096,w,.042,.204,alloy,true)
      for(let i=1;i<5;i++)block(w/2,y+.09+i*.125,.05,w,.038,.11,pewter,true)
    }
    for(let i=1;i<w/3.3;i++)block(i*3.3,18.49+height*.5,.078,.036,height,.09,pewter,true)
  }
}

export function northwestModel(T,values){
  const walls=elevations.map(plane),B=kit(T),physical=[]
  for(let i=0;i<values.length;i+=9){
    const tri=[0,3,6].map(j=>[values[i+j],values[i+j+1],values[i+j+2]])
    const [a,b,c]=tri
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,len=Math.hypot(nx,ny,nz)
    if(len<.0001||Math.abs(ny)/len>.34||Math.max(a[1],b[1],c[1])<.16)continue
    // Keep the survey wall as one stable collision surface at both LODs.
    physical.push(...a,...b,...c)
    if(walls.some(f=>tri.every(f.contains)))continue
    const top=Math.max(a[1],b[1],c[1])
    if(top>18.5&&top<28.8)B.emit('solid',top>24?0x989d9d:0x818582,tri)
    else B.emit('brick',0xeedccb,tri,false,tri.map(([x,y,z])=>[(x*nz-z*nx)/(len*4),y/4]))
  }
  for(const f of walls){
    const face=B.frame(f)
    if(f.name==='atrium')atrium(face)
    else laboratory(face)
  }
  plantScreens(B)
  courtDetails(B)
  const collision=new T.BufferGeometry()
  collision.setAttribute('position',new T.Float32BufferAttribute(physical,3))
  const sections=new Map()
  for(const [key,batch] of B.batches)sections.set(key,batch.finish(T))
  return {collision,sections}
}

export function addNorthwest(T,scene,values,registerDetail){
  const {sections,collision}=northwestModel(T,values)
  const group=new T.Group()
  group.name='Northwest Building · 52 Oxford Street'
  group.userData.webAnchor=true
  const map=new T.TextureLoader().load(new URL('../assets/textures/brick.webp',import.meta.url).href)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  for(const [name,section] of sections){
    const material=name==='glass'?laboratoryGlass(T,scene):name==='lamp'?
      new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
      new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:name==='brick'?map:null})
    const mesh=new T.Mesh(section.geometry,material)
    mesh.name='Northwest · '+name
    mesh.receiveShadow=true
    mesh.castShadow=name==='solid'||name==='brick'
    if(name==='solid')mesh.userData.collisionGeometry=collision
    else mesh.userData.noPlayerCollision=true
    registerDetail?.(mesh,section)
    group.add(mesh)
  }
  scene.add(group)
  return group
}
