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

export function configureStreetPane(T,sceneOrGroup,material,district,clear=district==='garage',lit=false){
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
  material.userData.streetPane=district
  if(clear){
    material.transparent=true
    material.depthWrite=false
  }
  const previous=material.onBeforeCompile,cacheKey=material.customProgramCacheKey()
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer)
    shader.uniforms.streetReflectionMap={value:atlas}
    shader.uniforms.streetColumn={value:column}
    shader.uniforms.streetDusk={get value(){return root.userData.dusk?1:0}}
    shader.vertexShader='varying vec3 streetWorld;\n'+shader.vertexShader.replace(
      '#include <worldpos_vertex>','#include <worldpos_vertex>\n streetWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader='uniform sampler2D streetReflectionMap; uniform float streetColumn,streetDusk; varying vec3 streetWorld;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 eye=normalize(cameraPosition-streetWorld);
      vec3 glassNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 direction=reflect(-eye,glassNormal);
      float angle=1.-clamp(abs(dot(glassNormal,eye)),0.,1.);
      vec2 oct=direction.xz/dot(abs(direction),vec3(1.));
      if(direction.y<0.)oct=(1.-abs(oct.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),oct));
      // Keep bilinear filtering inside each probe's two-pixel gutter.
      vec2 paneUV=(vec2(2.5)+(oct*.5+.5)*191.)/196.;
      vec2 atlasUV=(vec2(streetColumn,1.-streetDusk)+paneUV)/vec2(${names.length}.,2.);
      vec3 streetLight=texture2D(streetReflectionMap,atlasUV).rgb*vec3(.88,.94,.98);
      float fresnel=angle*angle*angle;
      ${clear?`outgoingLight=mix(outgoingLight,streetLight,.76+.22*fresnel);
      diffuseColor.a*=.30+.59*fresnel;`:`outgoingLight=mix(outgoingLight,streetLight,.17+.63*fresnel);`}
      ${lit?`float apertureLight=.11+.40*dot(diffuseColor.rgb,vec3(.22,.60,.18));
      outgoingLight+=vec3(1.,.61,.29)*apertureLight*(1.-.72*fresnel)*streetDusk;`:''}
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>cacheKey+'-street-glass-'+(clear?'clear':'backed')+'-'+region+(lit?'-lit':'')
  return material
}
