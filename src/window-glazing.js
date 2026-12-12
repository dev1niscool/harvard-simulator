import {streetPaneDistrict,configureStreetPane} from './street-glass.js'
import {interiorAtlas,roomLighting} from './window-interiors.js'
import {glazingLayout} from './glazing-layouts.js'

// The label raster costs one byte per texel. The rectangle table carries the
// original floating-point bounds, so angled façades share precise room centres.
const side=192,columns=8,maxOpenings=128
export function createApertureAtlas(T){
  let rows=10
  let labels=new Uint8Array(side*columns*side*rows)
  let roomBounds=new Float32Array(maxOpenings*rows*columns*4)
  const ids=new Map()
  function texture(array,width,height,format,type){
    const tex=new T.DataTexture(array,width,height,format,type)
    tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false
    tex.needsUpdate=true;return tex
  }
  const mask=texture(labels,side*columns,side*rows,T.RedFormat,T.UnsignedByteType)
  const rooms=texture(roomBounds,maxOpenings,columns*rows,T.RGBAFormat,T.FloatType)
  const register=layout=>{
    const signature=JSON.stringify([layout.windows,layout.rooms])
    if(ids.has(signature))return ids.get(signature)
    const slot=ids.size
    if(layout.windows.length>=maxOpenings)return null
    if(slot===columns*rows){
      rows+=2
      const nextLabels=new Uint8Array(side*columns*side*rows)
      const nextBounds=new Float32Array(maxOpenings*rows*columns*4)
      nextLabels.set(labels);nextBounds.set(roomBounds);labels=nextLabels;roomBounds=nextBounds
      mask.dispose();rooms.dispose()
      mask.image={data:labels,width:side*columns,height:side*rows}
      rooms.image={data:roomBounds,width:maxOpenings,height:columns*rows}
    }
    ids.set(signature,slot)
    const x=(slot%columns)*side,y=Math.floor(slot/columns)*side
    layout.windows.forEach(([l,b,r,t],i)=>{
      roomBounds.set(layout.rooms[i],(slot*maxOpenings+i)*4)
      for(let j=Math.max(0,Math.ceil(b*side-.5));j<Math.min(side,Math.ceil(t*side-.5));j++){
        const start=(y+j)*side*columns+x
        labels.fill(i+1,start+Math.max(0,Math.ceil(l*side-.5)),start+Math.min(side,Math.ceil(r*side-.5)))
      }
    })
    mask.needsUpdate=true;rooms.needsUpdate=true
    return slot
  }
  return {mask,rooms,register,get size(){return ids.size}}
}
// Shared with the near-field physical room. Crossing the detail radius should
// leave the same occupant's light on in the same photographed window.
export function paneSeed(x,y,z){
  const quantize=value=>Math.floor(value*1.45+.371)
  let n=Math.imul(quantize(x),73856093)^Math.imul(quantize(y),19349663)^Math.imul(quantize(z),83492791)
  n=Math.imul(n^(n>>>16),2246822519)
  return (n^(n>>>13))>>>0
}
const scenes=new WeakMap()
export function windowOptics(T,scene){
  if(scenes.has(scene))return scenes.get(scene)
  const atlas=createApertureAtlas(T),loader=new T.TextureLoader()
  const surroundings=loader.load(new URL('../assets/environment/glass-surroundings.webp',import.meta.url).href)
  surroundings.wrapS=T.RepeatWrapping;surroundings.colorSpace=T.SRGBColorSpace
  const rooms=interiorAtlas(T,scene)
  const optics={atlas,surroundings,rooms,dusk:{value:scene.userData.dusk?1:0}}
  scenes.set(scene,optics)
  return optics
}

// The Yard has two canopy/courtyard exposures. South of the Square, the
// river-house profile uses Harvard College's Lowell court panorama. Reflect
// the incident ray in world space; a window never follows the camera's yaw.
export const reflectionFunction=`
  uniform sampler2D campusSurroundings;
  uniform float campusDusk;
  vec3 campusOutside(vec3 world, vec3 ray) {
    float district=world.z > -185. ? 1. : (world.x>28.?2.:0.);
    // The canopy's apparent horizon drops as the observer ascends a building.
    ray.y+=clamp((world.y-3.)*.009,-.025,.22);
    vec2 oct=ray.xz/dot(abs(ray),vec3(1.));
    if(ray.y<0.)oct=(1.-abs(oct.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),oct));
    vec2 uv=clamp(oct*.5+.5,.004,.996);
    vec3 recorded=texture2D(campusSurroundings,vec2(uv.x,(2.-district+uv.y)/3.)).rgb;
    float sky=smoothstep(.015,.65,ray.y);
    // Preserve natural cloud variation in the bright upper hemisphere while
    // bringing a little diffuse sky light into the tree and brick reflections.
    recorded=recorded*mix(vec3(.91,1.,1.08),vec3(.72,.86,1.),sky)+vec3(.012,.022,.036);
    vec3 evening=recorded*vec3(.19,.21,.34)+mix(vec3(.006,.008,.014),vec3(.064,.074,.128),sky);
    return mix(recorded,evening,campusDusk);
  }
`
// Eye-relative interpolation protects aperture centres from loss of precision
// on small, distant windows and near the edges of the surveyed district.
const positionVarying='varying vec3 campusView;\n'
const vertexWorld=`
  vec4 campusPoint=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    campusPoint=instanceMatrix*campusPoint;
  #endif
  campusView=cameraPosition-(modelMatrix*campusPoint).xyz;
`
const uniforms=`
  uniform sampler2D campusMask;
  uniform sampler2D campusBounds;
${roomLighting}
  uniform vec4 campusPanel;
  uniform float smithDining;
  uniform vec2 campusGlassRange;
  uint campusRoom(vec3 centre){
    uvec3 p=uvec3(ivec3(floor(centre*1.45+.371)));
    uint n=(p.x*73856093u)^(p.y*19349663u)^(p.z*83492791u);
    n=(n^(n>>16u))*2246822519u;
    return n^(n>>13u);
  }
`
const projectGlass=`
  vec3 eyeVector=campusView;
  vec3 campusGlassWorld=cameraPosition-eyeVector;
  float distanceSq=dot(eyeVector,eyeVector);
  float lensWeight=1.-smoothstep(campusGlassRange.x,campusGlassRange.y,distanceSq);
  vec2 tile=fract(vMapUv);
  ivec2 labelPixel=ivec2(mod(campusPanel.x,8.),floor(campusPanel.x/8.))*192+ivec2(tile*192.);
  int label=lensWeight>.001?int(texelFetch(campusMask,labelPixel,0).r*255.+.5):0;
  // Evaluate screen-space derivatives together, before branching at the aperture.
  vec2 duvX=dFdx(vMapUv),duvY=dFdy(vMapUv);
  vec3 worldX=-dFdx(campusView),worldY=-dFdy(campusView);
  float det=duvX.x*duvY.y-duvX.y*duvY.x;
  if(label>0 && abs(det)>1.e-13) {
    vec4 rect=texelFetch(campusBounds,ivec2(label-1,int(campusPanel.x)),0);
    vec2 size=max(rect.zw-rect.xy,vec2(.0001));
    vec2 pane=clamp((tile-rect.xy)/size,0.,1.);
    vec3 U=(worldX*duvY.y-worldY*duvX.y)/det;
    vec3 V=(worldY*duvX.x-worldX*duvY.x)/det;
    vec3 N=normalize(cross(U,V));
    vec3 toEye=normalize(eyeVector);
    vec3 worldCenter=campusGlassWorld+(rect.x+.5*size.x-tile.x)*U+(rect.y+.5*size.y-tile.y)*V;
    uint address=campusRoom(worldCenter);
    float seed=float(address&65535u)/65536.;
    float variant=float(address>>16u)/65536.;
    float angle=max(abs(dot(N,toEye)),.165);
    vec2 panePixel=(abs(duvX)+abs(duvY))/size;
    float draw=floor(variant*12.);
    float roomId=mix(draw<8.?floor(draw*.5):draw-4.,8.+floor(variant*4.),campusPanel.w);
    vec2 roomTile=vec2(mod(roomId,4.),2.-floor(roomId/4.));
    float lamp=step(1.-campusPanel.y,seed)*campusDusk;
    #ifdef CAMPUS_COMPACT_GLASS
      vec2 insideDir=-vec2(dot(toEye,U),dot(toEye,V))*inversesqrt(max(vec2(dot(U,U),dot(V,V)),vec2(.01)))/max(angle,.32);
      vec2 back=pane+insideDir*.38;
      vec2 onWall=clamp(back,0.,1.);
      float edgeHit=1.-step(.0,min(min(back.x,1.-back.x),min(back.y,1.-back.y)));
    #else
      // Project the sight ray into the measured basis. A reciprocal squared
      // length gives both the direction and the metres-to-window conversion.
      vec2 insideDir=-vec2(dot(U,toEye),dot(V,toEye))/(angle*max(vec2(dot(U,U),dot(V,V))*size,vec2(.025)));
      float roomDepth=.82+float(address%6u)*.14;
      vec2 travel=mix(pane,1.-pane,step(vec2(0.),insideDir))/max(abs(insideDir),vec2(.00001));
      float depth=min(min(travel.x,travel.y),roomDepth);
      vec2 back=clamp(pane+depth*insideDir,0.,1.);
      float edgeHit=1.-smoothstep(roomDepth-.045,roomDepth,depth);
      vec2 onWall=mix(back,vec2(depth/roomDepth,back.y),step(travel.x,travel.y)*edgeHit);
      onWall=mix(onWall,vec2(back.x,depth/roomDepth),step(travel.y,travel.x)*edgeHit);
    #endif
    vec3 backWall=campusRoomLight(roomTile,onWall,pane+insideDir*.15,panePixel,
      edgeHit,seed,variant,float(address&3u),lamp,campusDusk);
    vec3 reflected=campusOutside(campusGlassWorld,reflect(-toEye,N));
    float fresnel=.32+.085*variant+.44*(1.-angle)*(1.-angle);
    vec3 glass=mix(backWall,reflected*vec3(.76,.88,.99),fresnel*(1.-.41*lamp));
    float border=min(min(pane.x,1.-pane.x),min(pane.y,1.-pane.y));
    float reveal=.70+.30*smoothstep(.0,.09,min(min(pane.x,1.-pane.x),1.-pane.y));
    glass*=reveal;
    // Preserve the photographed casing, muntins, and already-lowered blinds.
    // Especially at Mather, the pale fabric must not turn blue with the glass.
    float bright=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
    float joinery=1.-smoothstep(.24,.56,bright);
    float warmChroma=(diffuseColor.r-diffuseColor.b)/(diffuseColor.r+diffuseColor.b+.044);
    float timber=1.-smoothstep(.19,.48,warmChroma);
    outgoingLight=mix(outgoingLight,glass,lensWeight*(1.-campusPanel.z)*joinery*timber*smoothstep(.012,.043,border));
    /* CAMPUS_REVEAL */
    // The lower Smith Hall fanlights look into a single lit dining room.
    // Use the photographed amber panes to leave their muntins and reveals dark.
    if(smithDining>.5 && campusDusk>.01 && tile.x<.5 && tile.y>.5){
      float amber=smoothstep(.035,.28,diffuseColor.r-diffuseColor.b*.77);
      outgoingLight+=campusDusk*amber*diffuseColor.rgb*vec3(1.68,1.30,.79);
    }
  }
`

// These panes occupy their own recessed mesh. They use the same measured
// district panorama as photographic sash without an unnecessary aperture mask.
function configureDeepPane(T,scene,material,furnished=false){
  const optics=windowOptics(T,scene),oldHook=material.onBeforeCompile.bind(material),oldKey=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,renderer)=>{
    oldHook(shader,renderer)
    shader.uniforms.campusSurroundings={value:optics.surroundings}
    shader.uniforms.campusDusk=optics.dusk
    if(furnished)shader.uniforms.campusInteriors={value:optics.rooms}
    const coords=furnished?'varying vec2 roomUV;\n':''
    shader.vertexShader=positionVarying+coords+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>'+vertexWorld+(furnished?'roomUV=uv;':''))
    shader.fragmentShader=positionVarying+coords+reflectionFunction+(furnished?roomLighting:'')+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 campusGlassWorld=cameraPosition-campusView;
      vec3 paneEye=normalize(campusView);
      vec3 paneNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 reflectedRay=reflect(-paneEye,paneNormal);
      vec3 surroundings=campusOutside(campusGlassWorld,reflectedRay);
      float grazing=1.-clamp(abs(dot(paneNormal,paneEye)),0.,1.);
      outgoingLight=mix(outgoingLight,surroundings*vec3(.82,.94,1.),.36+.46*grazing*grazing);
      ${furnished?`
        // Uninterrupted glass, local UV and actual wood or metal sashes.
        // Reconstruct the pane axes once, including on wide modern bays.
        vec2 du=dFdx(roomUV),dv=dFdy(roomUV);
        vec3 dx=-dFdx(campusView),dy=-dFdy(campusView);
        float det=du.x*dv.y-du.y*dv.x;
        float blend=1.-smoothstep(50.*50.,108.*108.,dot(campusView,campusView));
        if(abs(det)>1.e-12 && blend>.001){
          vec3 U=(dx*dv.y-dy*du.y)/det,V=(dy*du.x-dx*dv.x)/det;
          vec3 centre=campusGlassWorld+U*(.5-roomUV.x)+V*(.5-roomUV.y);
          float seed=fract(dot(centre,vec3(.123,.217,.335)));
          float style=fract(dot(centre,vec3(.095,.346,-.173)));
          vec2 dir=-vec2(dot(U,paneEye),dot(V,paneEye))/(max(1.-grazing,.18)*max(vec2(dot(U,U),dot(V,V)),vec2(.04)));
          float depth=.81+style*.65;
          vec2 travel=mix(roomUV,1.-roomUV,step(vec2(0.),dir))/max(abs(dir),vec2(.00001));
          float hit=min(depth,min(travel.x,travel.y));
          vec2 back=roomUV+dir*hit;
          float edge=1.-smoothstep(depth-.05,depth,hit);
          vec2 side=mix(vec2(back.x,hit/depth),vec2(hit/depth,back.y),step(travel.x,travel.y));
          float idx=floor(8.*style),lamp=step(.73,seed)*campusDusk;
          vec3 interior=campusRoomLight(vec2(mod(idx,4.),2.-floor(idx/4.)),mix(back,side,edge),roomUV+dir*.15,
            abs(du)+abs(dv),edge,seed,style,floor(fract(seed+style)*4.),lamp,campusDusk);
          vec3 tint=mix(vec3(.61),vec3(1.),diffuseColor.rgb);
          vec3 glazed=mix(interior*tint,surroundings*vec3(.74,.86,.95),(.31+.52*grazing*grazing)*(1.-.37*lamp));
          outgoingLight=mix(outgoingLight,glazed,blend);
        }`:''}
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>oldKey+'-independent-river-pane-v2'+(furnished?'-rooms':'')
  return material
}
export function configureGlazing(T,scene,key,material){
  const furnished=key==='solid-quincy-room'||key==='solid-beren-room'||key==='solid-hillel-room'
  if(key==='solid-glass'||furnished)return configureDeepPane(T,scene,material,furnished)
  const street=streetPaneDistrict(key)
  if(street)return configureStreetPane(T,scene,material,street,street==='garage'||key.endsWith('-clear'))
  const layout=glazingLayout(key)
  if(!layout||!material.map)return material
  const optics=windowOptics(T,scene),slot=optics.atlas.register(layout)
  if(slot===null)return material
  const oldHook=material.onBeforeCompile.bind(material),oldKey=material.customProgramCacheKey()
  const compact=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
  const range=compact?new T.Vector2(45**2,100**2):new T.Vector2(85**2,170**2)
  material.userData.photoGlazing='registered'
  material.onBeforeCompile=(shader,renderer)=>{
    oldHook(shader,renderer)
    Object.assign(shader.uniforms,{
      campusMask:{value:optics.atlas.mask},campusBounds:{value:optics.atlas.rooms},
      campusInteriors:{value:optics.rooms},campusSurroundings:{value:optics.surroundings},
      campusDusk:optics.dusk,smithDining:{value:key.split('/').at(-1)==='kirkland'?1:0},campusGlassRange:{value:range},campusPanel:{value:new T.Vector4(slot,layout.lightChance,layout.preserve,layout.civic?1:0)}
    })
    shader.vertexShader=positionVarying+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>'+vertexWorld)
    shader.fragmentShader=(compact?'#define CAMPUS_COMPACT_GLASS\n':'')+positionVarying+reflectionFunction+uniforms+shader.fragmentShader.replace('#include <opaque_fragment>',projectGlass+'\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey=()=>oldKey+'-photo-glazing-v2'+(compact?'-compact':'')
  return material
}
