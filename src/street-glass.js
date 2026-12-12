import {interiorAtlas,roomLighting} from './window-interiors.js'

// Each column records the street seen from the corresponding building. The two
// atlas rows were captured from the daytime and evening versions of the game.
const columns=['crimson','book','coop','garage','fogg']
const yardColumns=['old-yard','tercentenary','library-court','new-yard']
const atlasByScene=new WeakMap()

export function yardPaneKey(f,o,glass){
  const district=f.x<18?'old-yard':f.z> -305?'library-court':f.x>106||f.z< -449?'new-yard':'tercentenary'
  const pos=f.at(o.u,o.y),seed=Math.abs(Math.round(pos[0]*7)+Math.round(pos[1]*11)*3+Math.round(pos[2]*5)*13)
  return ['yard-pane',district,seed%7<2?'lit':'unlit',glass].join('|')
}

export function streetPaneDistrict(key){
  const [district,part]=key.split('/')
    .at(-1).split('-')
  return part==='glass'&&columns.includes(district)?district:null
}

// Sash bars and the stone/wood reveal are actual geometry on the surveyed
// Yard openings. Their 0..1 UV is continuous even on faces clipped across
// multiple wall triangles. Recover both opening axes to shift the view by
// metres rather than stretching the same room across windows of every size.
const yardRoom=lit=>`
  vec2 screenX=dFdx(vMapUv),screenY=dFdy(vMapUv);
  vec3 posX=-dFdx(streetView),posY=-dFdy(streetView);
  float det=screenX.x*screenY.y-screenX.y*screenY.x;
  float roomFade=1.-smoothstep(42.*42.,98.*98.,dot(streetView,streetView));
  float lamp=${lit?'streetDusk':'0.'};
  vec3 backing=outgoingLight+vec3(.22,.13,.064)*lamp;
  if(roomFade>.005 && abs(det)>1.e-12){
    vec3 U=(posX*screenY.y-posY*screenX.y)/det;
    vec3 V=(posY*screenX.x-posX*screenY.x)/det;
    vec3 centre=streetWorld+(.5-vMapUv.x)*U+(.5-vMapUv.y)*V;
    vec2 pattern=fract(vec2(dot(centre,vec3(.107,.246,.329)),dot(centre,vec3(.293,.151,-.073))));
    float seed=pattern.x,style=pattern.y;
    vec2 shift=-vec2(dot(U,eye),dot(V,eye))/(max(1.-angle,.16)*max(vec2(dot(U,U),dot(V,V)),vec2(.05)));
    vec2 travel=mix(vMapUv,1.-vMapUv,step(vec2(0.),shift))/max(abs(shift),vec2(.00001));
    float depth=.84+.60*seed;
    float hit=min(depth,min(travel.x,travel.y));
    vec2 back=vMapUv+hit*shift;
    float edge=1.-smoothstep(depth-.05,depth,hit);
    vec2 side=mix(vec2(back.x,hit/depth),vec2(hit/depth,back.y),step(travel.x,travel.y));
    float civic=step(.5,streetColumn)*step(streetColumn,2.5);
    float index=floor(style*8.)+civic*4.;
    vec2 tile=vec2(mod(index,4.),2.-floor(index/4.));
    vec3 interior=campusRoomLight(tile,mix(back,side,edge),vMapUv+.15*shift,abs(screenX)+abs(screenY),
      edge,seed,style,floor(fract(seed+style)*4.)*(1.-civic),lamp,streetDusk);
    float rim=min(min(vMapUv.x,1.-vMapUv.x),1.-vMapUv.y);
    backing=mix(backing,interior*(.61+.39*smoothstep(0.,.095,rim)),.83*roomFade);
  }
  outgoingLight=mix(backing,streetLight,(.37+.47*fresnel)*(1.-.36*lamp));`

export function configureStreetPane(T,sceneOrGroup,material,district,clear=district==='garage',lit=false,surface=''){
  let root=sceneOrGroup
  while(root.parent)root=root.parent
  const yard=yardColumns.includes(district), names=yard?yardColumns:columns, column=names.indexOf(district)
  if(column<0||material.userData.streetPane)return material
  let maps=atlasByScene.get(root)
  if(!maps){maps=new Map();atlasByScene.set(root,maps)}
  const region=yard?'yard':'street'
  if(!maps.has(region)){
    const map=new T.TextureLoader().load(new URL('../assets/environment/'+region+'-window-surroundings.webp',import.meta.url).href)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false
    map.minFilter=map.magFilter=T.LinearFilter
    maps.set(region,map)
  }
  const atlas=maps.get(region)
  const furnished=yard&&!clear&&material.map&&/(?:^|\/)(?:yard-pane|sash-glass-[012])$/.test(surface)
  const furnishings=furnished?interiorAtlas(T,root):null
  material.userData.streetPane=district
  if(clear){
    material.transparent=true
    material.depthWrite=false
  }
  const previous=material.onBeforeCompile,cacheKey=material.customProgramCacheKey()
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer)
    if(furnished)shader.uniforms.campusInteriors={value:furnishings}
    shader.uniforms.streetReflectionMap={value:atlas}
    shader.uniforms.streetColumn={value:column}
    shader.uniforms.streetDusk={get value(){return root.userData.dusk?1:0}}
    shader.vertexShader='varying vec3 streetView;\n'+shader.vertexShader.replace(
      '#include <worldpos_vertex>','#include <worldpos_vertex>\n streetView=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=(furnished?roomLighting:'')+'uniform sampler2D streetReflectionMap; uniform float streetColumn,streetDusk; varying vec3 streetView;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 streetWorld=cameraPosition-streetView;
      vec3 eye=normalize(streetView);
      vec3 glassNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 direction=reflect(-eye,glassNormal);
      direction.y+=clamp((streetWorld.y-3.)*.009,-.025,.22);
      float angle=1.-clamp(abs(dot(glassNormal,eye)),0.,1.);
      vec2 oct=direction.xz/dot(abs(direction),vec3(1.));
      if(direction.y<0.)oct=(1.-abs(oct.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),oct));
      // Keep bilinear filtering inside each probe's two-pixel gutter.
      vec2 paneUV=(vec2(2.5)+(oct*.5+.5)*191.)/196.;
      vec2 atlasUV=(vec2(streetColumn,1.-streetDusk)+paneUV)/vec2(${names.length}.,2.);
      vec3 streetLight=texture2D(streetReflectionMap,atlasUV).rgb*vec3(.91,1.,1.08)+vec3(.009,.017,.026)*(1.-.82*streetDusk);
      float fresnel=angle*angle;
      ${furnished?yardRoom(lit):clear?`outgoingLight=mix(outgoingLight,streetLight,.76+.22*fresnel);
      diffuseColor.a*=.30+.59*fresnel;`:`outgoingLight=mix(outgoingLight,streetLight,.29+.53*fresnel);`}
      ${lit&&!furnished?`float apertureLight=.11+.40*dot(diffuseColor.rgb,vec3(.22,.60,.18));
      outgoingLight+=vec3(1.,.61,.29)*apertureLight*(1.-.72*fresnel)*streetDusk;`:''}
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>cacheKey+'-street-glass-'+(clear?'clear':'backed')+'-'+region+(lit?'-lit':'')+(furnished?'-room-v2':'-v2')
  return material
}
