import {windowLayout} from './window-layouts.js'
import {clubhouses} from './club-places.js'

// These buildings already have an independently positioned exterior over the surveyed wall.
const customExteriors=new Set([...clubhouses.map(place=>place.building),'333-7','405-20'])
const explicitWalls=new Set(['kirk-masonry','kirk-clapboard','stone','brick'])
const explicitBuildings=new Set(['437-1','437-3','437-9','318-14','318-16','318-29'])
const epsilon=1e-6
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const bound=(n,a,b)=>Math.min(b,Math.max(a,n))
const distanceBox=(a,b,v)=>Math.max(a-v,0,v-b)
const repeatHash=(x,z,y)=>Math.abs(Math.imul(Math.round(x*7),73856093)^Math.imul(Math.round(z*7),19349663)^Math.imul(Math.round(y*7),83492791))>>>0
function area(poly){let sum=0;for(let i=1;i+1<poly.length;i++)sum+=cross(poly[0],poly[i],poly[i+1]);return sum}
function split(poly,axis,value,positive){
  const inside=n=>positive?n>=value-epsilon:n<=value+epsilon
  const result=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],ain=inside(a[axis]),bin=inside(b[axis])
    if(ain)result.push(a)
    if(ain!==bin){
      const k=(value-a[axis])/(b[axis]-a[axis])
      result.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])
    }
  }
  return result
}
function subtract(poly,w){
  const [l,b,r,t]=w
  if(poly.every(p=>p[0]<=l+epsilon)||poly.every(p=>p[0]>=r-epsilon)||poly.every(p=>p[1]<=b+epsilon)||poly.every(p=>p[1]>=t-epsilon))return [poly]
  const outside=[]
  for(const [axis,v,positive] of [[0,l,true],[0,r,false],[1,b,true],[1,t,false]]){
    const out=split(poly,axis,v,!positive)
    if(out.length>=3&&Math.abs(area(out))>epsilon*epsilon)outside.push(out)
    poly=split(poly,axis,v,positive)
    if(poly.length<3)break
  }
  return outside
}
function insideFace(face,p){
  return face.tris.some(tri=>{
    const [a,b,c]=tri.uv,sign=Math.sign(cross(a,b,c))
    return sign*cross(a,b,p)>-epsilon&&sign*cross(b,c,p)>-epsilon&&sign*cross(c,a,p)>-epsilon
  })
}
function affine(p,uv){
  const [a,b,c]=p,[ta,tb,tc]=uv,du=tb[0]-ta[0],dv=tb[1]-ta[1],eu=tc[0]-ta[0],ev=tc[1]-ta[1],det=du*ev-eu*dv
  if(Math.abs(det)<1e-9)return null
  const U=a.map((v,i)=>((b[i]-v)*ev-(c[i]-v)*dv)/det),V=a.map((v,i)=>((c[i]-v)*du-(b[i]-v)*eu)/det)
  const origin=a.map((v,i)=>v-ta[0]*U[i]-ta[1]*V[i])
  return {U,V,origin}
}
function point(F,u,v,d=0){
  const {origin:p,U,V,n}=F
  return [p[0]+U[0]*u+V[0]*v+n[0]*d,p[1]+U[1]*u+V[1]*v+n[1]*d,p[2]+U[2]*u+V[2]*v+n[2]*d]
}
function toUV(F,p){
  const a=p.map((x,i)=>x-F.origin[i])
  const D=(m,v)=>m[0]*v[0]+m[1]*v[1]+m[2]*v[2]
  const uu=D(F.U,F.U),vv=D(F.V,F.V),uv=D(F.U,F.V),au=D(a,F.U),av=D(a,F.V),det=uu*vv-uv*uv
  return [(au*vv-av*uv)/det,(av*uu-au*uv)/det]
}

export function createWindowDepth(T,scene){
  const grid=new Map(),explicit=[],faces=[],active=new Map(),cache=new Map()
  const underlay=new T.Group();underlay.name='Near architectural window depth';scene.add(underlay)
  const colors=new Map()
  const plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const duskLevel={value:scene.userData.dusk?1:0}
  const cutShadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  function material(key,m){
    const pattern=windowLayout(key),layout=pattern?.custom?null:pattern
    m.defaultAttributeValues={...m.defaultAttributeValues,campusCover:[0]}
    m.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float campusCover;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nif(campusCover>.5)gl_Position=vec4(2.,2.,2.,1.);')
      if(!layout)return
      const sample=layout.windows[0],rows=layout.rows||4
      const perTile=rows
      const bounds=[sample[0]*4,sample[1]*perTile,sample[2]*4,sample[3]*perTile].map(v=>v.toFixed(4)).join(',')
      shader.uniforms.campusDusk=duskLevel
      shader.vertexShader='varying vec3 campusWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ncampusWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
      shader.fragmentShader='varying vec3 campusWorld; uniform float campusDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(campusDusk>.01) {
          vec2 cells=vMapUv*vec2(4.,${Number(perTile).toFixed(1)}), normalized=fract(cells);
          vec4 opening=vec4(${bounds});
          float m=step(opening.x,normalized.x)*step(opening.y,normalized.y)*step(normalized.x,opening.z)*step(normalized.y,opening.w);
          float seed=fract(sin(dot(floor(cells),vec2(17.13,93.7))+floor((campusWorld.x+campusWorld.z)*.012)*3.117)*4375.18);
          float glazing=1.-smoothstep(.19,.53,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
          outgoingLight+=vec3(.35,.185,.071)*campusDusk*step(.71,seed)*glazing*m;
        }
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey=()=>layout?'campus-window-'+layout.windows[0].map(v=>v.toFixed(3)).join(',')+'-'+(layout.rows||4):'campus-window-coverage'
    return m
  }
  material('shadow',cutShadow)
  const glints=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.50,depthWrite:false})
  const reflection=new T.TextureLoader().load(new URL('../assets/textures/window-reflection.webp',import.meta.url).href)
  reflection.colorSpace=T.SRGBColorSpace;reflection.wrapS=T.RepeatWrapping
  glints.onBeforeCompile=shader=>{
    shader.uniforms.campusReflection={value:reflection};shader.uniforms.campusDusk=duskLevel
    shader.vertexShader='varying vec3 paneWorld; varying vec3 paneNormal;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\npaneWorld=(modelMatrix*vec4(transformed,1.)).xyz; paneNormal=normalize(mat3(modelMatrix)*normal);')
    shader.fragmentShader='uniform sampler2D campusReflection; uniform float campusDusk; varying vec3 paneWorld; varying vec3 paneNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 incident=normalize(paneWorld-cameraPosition),normalWorld=normalize(paneNormal);
      vec3 r=reflect(incident,normalWorld);
      vec2 sampleUv=vec2(.5+atan(r.z,r.x)/6.2831853,clamp(.48+asin(clamp(r.y,-1.,1.))/2.65,.03,.97));
      vec3 outside=texture2D(campusReflection,sampleUv).rgb;
      float fresnel=pow(1.-abs(dot(normalWorld,incident)),2.);
      outgoingLight=mix(vec3(.08,.13,.15),outside*vec3(.80,.92,1.04),.87)*mix(1.,.42,campusDusk);
      diffuseColor.a=clamp(.18+fresnel*.60+outside.r*.18,.12,.81)*mix(1.,.52,campusDusk);
      #include <opaque_fragment>`)
  }
  const interiorMap=new T.TextureLoader().load(new URL('../assets/textures/window-rooms.webp',import.meta.url).href)
  interiorMap.colorSpace=T.SRGBColorSpace;interiorMap.anisotropy=2
  const rooms=new T.MeshLambertMaterial({map:interiorMap,side:T.DoubleSide,vertexColors:true})
  const litRooms=new T.MeshBasicMaterial({map:interiorMap,side:T.DoubleSide,vertexColors:true})
  const warm=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  let dusk=!!scene.userData.dusk,last=[Infinity,Infinity,Infinity],tick=0,installed=false
  const mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
  const radius=mobile?21:35,reach=mobile?4:8,windowBudget=mobile?36:65,regionSize=36
  const supports=(mat,id)=>id&&!customExteriors.has(id)&&(windowLayout(mat)||(explicitBuildings.has(id)&&explicitWalls.has(mat)))
  function source(mesh,mat,runs){
    if(!runs?.length)return
    const pos=mesh.geometry.attributes.position,norm=mesh.geometry.attributes.normal,uvs=mesh.geometry.attributes.uv,color=mesh.geometry.attributes.color, grouped=new Map(),layout=windowLayout(mat)
    for(const [id,start,end] of runs){
      for(let off=start;off<end;off+=3){
        const nx=norm.getX(off),ny=norm.getY(off),nz=norm.getZ(off)
        if(Math.abs(ny)>.045||Math.hypot(nx,nz)<.97)continue
        const p=[0,1,2].map(k=>[pos.getX(off+k),pos.getY(off+k),pos.getZ(off+k)])
        if(Math.max(...p.map(v=>v[1]))<1.4)continue
        const uv=[0,1,2].map(k=>[uvs.getX(off+k),uvs.getY(off+k)])
        const mapping=affine(p,uv);if(!mapping)continue
        const {U,V,origin}=mapping
        if(Math.abs(U[1])>.09||Math.hypot(V[0],V[2])>.08||Math.abs(V[1])<.2)continue
        const scaleU=Math.hypot(...U),scaleV=Math.abs(V[1])
        if(scaleU<1.0||scaleU>140||scaleV<1.0||scaleV>65)continue
        // An origin and both UV scales distinguish adjacent planes and different UV phases on one plane.
        const key=[id,...origin.map(v=>Math.round(v*12)),Math.round(nx*65),Math.round(nz*65),Math.round(scaleU*12),Math.round(scaleV*12)].join(',')
        let face=grouped.get(key)
        if(!face){
          face={...mapping,n:[nx,ny,nz],scaleU,scaleV,mesh,mat,layout,id,tris:[],explicit:[],range:[Infinity,Infinity,-Infinity,-Infinity],bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],tint:[color.getX(off),color.getY(off),color.getZ(off)]}
          grouped.set(key,face)
        }
        face.tris.push({off,uv})
        for(let i=0;i<3;i++){
          for(let c=0;c<3;c++){face.bounds[c]=Math.min(face.bounds[c],p[i][c]);face.bounds[c+3]=Math.max(face.bounds[c+3],p[i][c])}
          for(let c=0;c<2;c++){face.range[c]=Math.min(face.range[c],uv[i][c]);face.range[c+2]=Math.max(face.range[c+2],uv[i][c])}
        }
      }
    }
    for(const face of grouped.values()){
      if(face.scaleU*(face.range[2]-face.range[0])<.8||face.scaleV*(face.range[3]-face.range[1])<1.2)continue
      faces.push(face)
    }
  }
  function attachExplicit(){
    const byId=new Map()
    for(const face of faces)if(!face.layout){
      if(!byId.has(face.id))byId.set(face.id,[])
      byId.get(face.id).push(face)
    }
    for(const item of explicit){
      const {f,u,y,w,h}=item,P=f.p(u,y+h*.5,0)
      let chosen=null,min=.85,bestRect=null
      for(const face of byId.get(item.id)||[]){
        const n=face.n
        if(n[0]*f.nx+n[2]*f.nz<.985)continue
        const d=Math.abs(n[0]*(P[0]-face.origin[0])+n[2]*(P[2]-face.origin[2]))
        if(d>=min)continue
        const a=toUV(face,f.p(u-w/2,y,0)),b=toUV(face,f.p(u+w/2,y+h,0))
        const r=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]
        if(!contained(face,r))continue
        min=d;chosen=face;bestRect=r
      }
      if(chosen)chosen.explicit.push({rect:bestRect,item})
    }
    explicit.length=0
  }
  function contained(face,r){
    return [[r[0],r[1]],[r[2],r[1]],[r[0],r[3]],[r[2],r[3]],[(r[0]+r[2])/2,(r[1]+r[3])/2]].every(p=>insideFace(face,p))
  }
  function ready(){
    attachExplicit()
    for(const f of faces){
      if(!f.layout&&!f.explicit.length)continue
      const b=f.bounds
      for(let x=Math.floor(b[0]/regionSize);x<=Math.floor(b[3]/regionSize);x++)
        for(let z=Math.floor(b[2]/regionSize);z<=Math.floor(b[5]/regionSize);z++){
          const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(f)
        }
    }
    installed=true
  }
  function candidates(face,x,y,z){
    const {range:r,layout}=face, found=[]
    function add(rect,item){
      const mid=point(face,(rect[0]+rect[2])/2,(rect[1]+rect[3])/2)
      const distance=(mid[0]-x)**2+(mid[2]-z)**2+(mid[1]-y)**2
      if(distance>(radius+12)**2||mid[1]<.7)return
      const w=(rect[2]-rect[0])*face.scaleU,h=(rect[3]-rect[1])*face.scaleV
      if(w<.38||w>5.6||h<.56||h>5.9)return
      if(!item&&!contained(face,rect))return
      found.push({rect,item,w,h,seed:repeatHash(mid[0],mid[2],mid[1]),distance})
    }
    if(layout){
      for(let v=Math.floor(r[1]);v<r[3];v++)for(let u=Math.floor(r[0]);u<r[2];u++)for(const k of layout.windows){
        const rect=[u+k[0],v+k[1],u+k[2],v+k[3]]
        if(rect[0]<r[0]-epsilon||rect[1]<r[1]-epsilon||rect[2]>r[2]+epsilon||rect[3]>r[3]+epsilon)continue
        add(rect,null)
      }
    }else for(const p of face.explicit)add(p.rect,p.item)
    return found.sort((a,b)=>a.distance-b.distance).slice(0,windowBudget)
  }
  function buffer(){return {p:[],c:[],uv:[]}}
  function rgb(css){if(!colors.has(css)){const c=new T.Color(css);colors.set(css,[c.r,c.g,c.b])}return colors.get(css)}
  function triangle(out,p,q,r,tone,uv=[[0,0],[1,0],[0,1]]){
    out.p.push(...p,...q,...r);out.uv.push(...uv[0],...uv[1],...uv[2]);out.c.push(...tone,...tone,...tone)
  }
  function makeMesh(b,material){
    if(!b.p.length)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeVertexNormals();g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;return mesh
  }
  function build(face,wins){
    const wall=buffer(),inside=buffer(),glass=buffer(),light=buffer(),roomSkin=buffer(),litRoomSkin=buffer(),group=new T.Group()
    const L=(p)=>point(face,p[0],p[1])
    for(const tri of face.tris){
      let polygons=[tri.uv]
      for(const {rect} of wins)polygons=polygons.flatMap(p=>subtract(p,rect))
      for(const poly of polygons)for(let i=1;i+1<poly.length;i++){
        const uv=[poly[0],poly[i],poly[i+1]]
        triangle(wall,...uv.map(L),face.tint,uv)
      }
    }
    for(const win of wins){
      const {rect:[left,bottom,right,top],w,h,seed,item}=win,type=item?.type||face.layout?.type||'sash'
      const depth=type==='shop'?.38:type==='modern'?.22:type==='wood'?.155:.245
      const back=-depth-(type==='shop'?1.75:.82+seed%6*.14)
      // Local X and Y are in metres, and depth is outward from the source survey wall.
      const P=(x,y,d)=>point(face,left+x/face.scaleU,bottom+y/face.scaleV,d)
      const quad=(out,color,a,b,c,d)=>{const tone=rgb(color);triangle(out,P(...a),P(...b),P(...c),tone);triangle(out,P(...a),P(...c),P(...d),tone)}
      const flat=(out,col,x1,y1,x2,y2,z)=>quad(out,col,[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z])
      const trim=type==='modern'?0x8d9390:type==='shop'?0x4e504a:type==='wood'?0xddd8c7:0xd5ccb4
      const jamb=type==='wood'?0xaca899:type==='modern'?0x898b87:type==='shop'?0x716a5b:type==='stone'?0xa19885:0x986e58
      const sill=type==='modern'?0x929690:0xb8ae97
      quad(inside,jamb,[0,0,.012],[0,h,.012],[0,h,-depth],[0,0,-depth])
      quad(inside,jamb,[w,h,.012],[w,0,.012],[w,0,-depth],[w,h,-depth])
      quad(inside,0x8d8273,[0,h,.012],[w,h,.012],[w,h,-depth],[0,h,-depth])
      quad(inside,sill,[0,0,-depth],[w,0,-depth],[w,0,.105],[0,0,.105])
      flat(inside,sill,-.055,-.085,w+.055,.012,.105)
      const surround=type==='wood'?.10:type==='modern'||type==='shop'?.045:.069
      // Separate raised outside casing, reveal and inset sash read at grazing angles.
      const casing=type==='wood'?0xdbd7c7:type==='stone'?0xa6a291:type==='modern'?0x8a908d:type==='shop'?0x595a51:0xb5aa91
      const nose=type==='wood'?.052:.034
      for(const side of [0,w]){
        const outer=side===0?-surround:w+surround
        flat(inside,casing,Math.min(side,outer),0,Math.max(side,outer),h+.045,nose)
        quad(inside,jamb,[outer,0,0],[outer,h+.045,0],[outer,h+.045,nose],[outer,0,nose])
      }
      flat(inside,casing,-surround,h,w+surround,h+surround,nose)
      quad(inside,trim,[-surround,h+surround,0],[w+surround,h+surround,0],[w+surround,h+surround,nose],[-surround,h+surround,nose])
      const rim=type==='modern'||type==='shop'?.043:.072
      // The front bead and sash occupy different depth planes; masonry is absent behind them.
      for(const [a,b,c,d] of [[0,0,rim,h],[w-rim,0,w,h],[rim,0,w-rim,rim],[rim,h-rim,w-rim,h]])flat(inside,trim,a,b,c,d,-depth+.015)
      const reflective=seed%17<5,luminous=seed%13<3
      const room=reflective?0x4e5e5c:luminous?0xafa087:[0x665e50,0x676d69,0x786e5e,0x616965,0x72665c][seed%5]
      // Photographic furnishing planes occupy the actual back of the reveal box.
      // Close foreground furnishings and the reflective glass use their own depths.
      if(type==='shop')flat(luminous?light:inside,room,0,0,w,h,back)
      else{
        const which=type==='modern'?(seed%3===0?7:seed%2===0?3:2):seed%7
        const x=(which%4)/4,y=(1-Math.floor(which/4))/2,inset=.0025
        const tex=[[x+inset,y+inset],[x+.25-inset,y+inset],[x+.25-inset,y+.5-inset],[x+inset,y+.5-inset]]
        const p=[P(0,0,back),P(w,0,back),P(w,h,back),P(0,h,back)]
        const tint=rgb(luminous?0xe1ccaa:reflective?0x9da191:0xb5b3a6),dest=luminous?litRoomSkin:roomSkin
        triangle(dest,p[0],p[1],p[2],tint,[tex[0],tex[1],tex[2]])
        triangle(dest,p[0],p[2],p[3],tint,[tex[0],tex[2],tex[3]])
      }
      for(const side of [0,w])quad(inside,reflective?0x52615d:0x776f60,[side,0,-depth],[side,h,-depth],[side,h,back],[side,0,back])
      quad(inside,0x555348,[0,0,-depth],[w,0,-depth],[w,0,back],[0,0,back])
      quad(inside,luminous?0xb9b1a1:0x7a7a70,[0,h,-depth],[w,h,-depth],[w,h,back],[0,h,back])
      if(luminous){
        flat(light,0xe8c583,w*.12,h*.81,w*.58,h*.85,back+.05)
        flat(light,0xd5af72,w*.23,h*.53,w*.41,h*.56,back+.06)
      }
      if(type==='shop'||seed%4===0){
        // Rear shelving at a different depth from the foreground rail and window glass.
        const retail=type==='shop',n=retail?2:1
        for(let shelf=0;shelf<n;shelf++){
          const y=h*(.31+shelf*.30)
          flat(inside,0x79644e,w*.055,y-.041,w*.92,y+.03,back+.16)
          for(let i=0;i<(retail?12:7);i++){
            const a=w*(.09+i*(retail?.067:.105)),hh=h*(.065+((seed>>>i)%5)*.015)
            flat(inside,[0x985f4e,0x747f72,0x9b885f,0x666a70,0x916e5a][(seed+i)%5],a,y+.025,a+w*.042,y+hh,back+.12)
          }
        }
      }else if(seed%4===1){
        const yy=h*.36,dd=back+.30
        flat(inside,0x7a6049,w*.10,yy,w*.88,yy+.055,dd)
        for(const s of [.17,.76])flat(inside,0x645545,w*s,.01,w*s+.045,yy,dd)
        flat(inside,0x4e5352,w*.38,yy+.07,w*.68,yy+h*.24,back+.14)
      }else if(seed%4===2) {
        const width=w*(.18+seed%3*.045)
        for(const rightSide of [false,true])for(let j=0;j<7;j++){
          const x=rightSide?w-width:0
          flat(inside,[0xbeb399,0xb0a58e,0xc9bfa7][j%3],x+width*j/7,h*.10,x+width*(j+1)/7,h-.04,-depth-.16-(j%2)*.029)
        }
      }else{
        const drop=h*(.17+.065*(seed%5))
        flat(inside,0xc5bd9f,rim,h-drop,w-rim,h-rim,-depth-.115)
        for(let k=1;k<Math.floor(drop/.11);k++)flat(inside,0x9a9781,rim,h-k*.11,w-rim,h-k*.11+.018,-depth-.096)
      }
      // Sash profiles retain the measured grid's local trim language.
      const cols=type==='modern'||type==='shop'?Math.max(1,Math.round(w/1.05)):w<.81?2:3
      const rows=type==='modern'?1:type==='shop'?2:6
      for(let k=1;k<cols;k++){const x=w*k/cols,bar=type==='shop'?.04:.021;flat(inside,trim,x-bar/2,rim,x+bar/2,h-rim,-depth+.023)}
      for(let k=1;k<rows;k++){const y=rows===2?h*.75:h*k/rows,bar=rows===6&&k===3?.056:.020;flat(inside,trim,rim,y-bar/2,w-rim,y+bar/2,-depth+.026)}
      flat(glass,reflective?0x9ebbc1:0x849c9e,rim,rim,w-rim,h-rim,-depth+.003)
    }
    for(const mesh of [makeMesh(wall,face.mesh.material),makeMesh(inside,plain),makeMesh(light,warm),makeMesh(roomSkin,rooms),makeMesh(litRoomSkin,litRooms),makeMesh(glass,glints)])if(mesh)group.add(mesh)
    return {group,wins,used:++tick}
  }
  function write(mesh,vertex,hide){
    const g=mesh.geometry
    let mask=g.getAttribute('campusCover')
    if(!mask){
      mask=new T.Uint8BufferAttribute(new Uint8Array(g.getAttribute('position').count),1)
      mask.setUsage(T.DynamicDrawUsage);g.setAttribute('campusCover',mask)
      mesh.customDepthMaterial=cutShadow
    }
    for(let j=0;j<3;j++)mask.setX(vertex+j,hide?1:0)
    mask.addUpdateRange(vertex,3);mask.needsUpdate=true
  }
  function show(face,entry){
    for(const t of face.tris)write(face.mesh,t.off,true)
    for(const w of entry.wins)for(const r of w.item?.backup||[])write(r.bucket.finalMesh,r.off,true)
    underlay.add(entry.group);active.set(face,entry);entry.used=++tick
  }
  function hide(face,entry){
    for(const t of face.tris)write(face.mesh,t.off,false)
    for(const w of entry.wins)for(const r of w.item?.backup||[])write(r.bucket.finalMesh,r.off,false)
    underlay.remove(entry.group);active.delete(face)
  }
  function update(x,y,z){
    if(!installed||Math.hypot(x-last[0],z-last[2])<5&&Math.abs(y-last[1])<3)return
    last=[x,y,z]
    const cx=Math.floor(x/regionSize),cz=Math.floor(z/regionSize),near=new Set()
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const f of grid.get((cx+i)+','+(cz+j))||[])near.add(f)
    const options=[]
    for(const f of near){
      const b=f.bounds,dx=distanceBox(b[0],b[3],x),dz=distanceBox(b[2],b[5],z),dy=distanceBox(b[1],b[4],y)
      const d=Math.hypot(dx,dy,dz)
      if(d>radius||f.n[0]*(x-f.origin[0])+f.n[2]*(z-f.origin[2])<-.24)continue
      options.push([d,f])
    }
    options.sort((a,b)=>a[0]-b[0])
    const chosen=new Map()
    for(const [,f] of options){
      if(chosen.size>=reach)break
      let entry=cache.get(f)
      const span=(f.range[2]-f.range[0])*f.scaleU
      if(entry&&(span>radius||f.bounds[4]-f.bounds[1]>radius*.75)&&
         Math.hypot(x-entry.x,y-entry.y,z-entry.z)>(mobile?14:21)){
        if(active.has(f))hide(f,entry)
        cache.delete(f);for(const m of entry.group.children)m.geometry.dispose();entry=null
      }
      if(!entry){
        const wins=candidates(f,x,y,z)
        if(!wins.length)continue
        entry=build(f,wins);entry.x=x;entry.y=y;entry.z=z;cache.set(f,entry)
      }
      chosen.set(f,entry)
    }
    for(const [f,v] of active)if(!chosen.has(f))hide(f,v)
    for(const [f,v] of chosen)if(!active.has(f))show(f,v)
    if(cache.size>reach*3){
      const old=[...cache].filter(([f])=>!active.has(f)).sort((a,b)=>a[1].used-b[1].used)
      while(old.length&&cache.size>reach*2){const [f,entry]=old.shift();cache.delete(f);for(const m of entry.group.children)m.geometry.dispose()}
    }
    underlay.userData.activeFaces=active.size
    underlay.userData.activeWindows=[...active.values()].reduce((n,e)=>n+e.wins.length,0)
  }
  function setDusk(value){
    dusk=!!value;duskLevel.value=dusk?1:0
    warm.color.setRGB(...(dusk?[1.38,1.09,.78]:[.78,.78,.73]))
    litRooms.color.setRGB(...(dusk?[1.58,1.21,.88]:[.71,.72,.68]))
    glints.opacity=dusk?.095:.19
  }
  setDusk(dusk)
  scene.userData.updateWindowDetail=update
  scene.userData.setWindowDusk=setDusk
  return {supports,source,ready,explicit,material}
}
