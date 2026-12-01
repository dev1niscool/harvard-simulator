// Directional outdoor sky visibility baked through the simulator's architecture.
// RGB stores mean sky exposure and the east/west and south/north differences.
// Each of the eight height slices has its own texel centers and clamp bounds.
const declarations = `
  varying vec3 probeWorld;
  uniform sampler2D campusSkyField;
  vec3 skySlice(vec2 p, float layer) {
    vec2 cell=vec2(mod(layer,4.),floor(layer*.25));
    return texture2D(campusSkyField,(p+cell)/vec2(4.,2.)).rgb;
  }
  float skyAccess(vec3 n) {
    vec3 p=probeWorld+n*vec3(1.35,.35,1.35);
    vec2 uv=(p.xz-vec2(-536.,-720.))/vec2(960.,1170.);
    float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    if(border<=0. || p.y>=68.)return 1.;
    uv=clamp(uv,vec2(.5/384.,.5/468.),vec2(1.-.5/384.,1.-.5/468.));
    float h=p.y;
    float layer=clamp((h-.35)/2.15,0.,1.)+clamp((h-2.5)/2.5,0.,1.)
               +clamp((h-5.)/4.,0.,1.)+clamp((h-9.)/6.,0.,1.)
               +clamp((h-15.)/9.,0.,1.)+clamp((h-24.)/14.,0.,1.)+clamp((h-38.)/22.,0.,1.);
    vec3 field=mix(skySlice(uv,floor(layer)),skySlice(uv,min(floor(layer)+1.,7.)),fract(layer));
    float sky=clamp(field.r+.53*dot(field.gb-vec2(.5),2.*n.xz),0.,1.);
    return mix(1.,.20+.80*sky,smoothstep(0.,.018,border)*(1.-smoothstep(60.,68.,h)));
  }`;
export function applyArchitecturalLight(T,scene) {
  const field=new T.TextureLoader().load(new URL('../assets/environment/campus-skylight.webp',import.meta.url).href);
  // Data atlas is stored north-up in the first image row. It is linear data.
  field.flipY=false;
  field.generateMipmaps=false;
  field.minFilter=field.magFilter=T.LinearFilter;
  const seen=new Set();
  function wrap(m) {
    if(!m||seen.has(m)||m.transparent||(!m.isMeshLambertMaterial&&!m.isMeshStandardMaterial))return;
    seen.add(m);
    const previous=m.onBeforeCompile;
    const inheritedKey=m.customProgramCacheKey();
    m.onBeforeCompile=function(shader,renderer) {
      previous.call(this,shader,renderer);
      shader.uniforms.campusSkyField={value:field};
      shader.vertexShader='varying vec3 probeWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        vec4 probePosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          probePosition=instanceMatrix*probePosition;
        #endif
        probeWorld=(modelMatrix*probePosition).xyz;`);
      shader.fragmentShader=declarations+'\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        vec3 skyNormal=inverseTransformDirection(normal,viewMatrix);
        float access=skyAccess(skyNormal);
        reflectedLight.indirectDiffuse *= vec3(access*.98+.02,access*.94+.06,access*.88+.12);`);
    };
    m.customProgramCacheKey=()=>inheritedKey+'-campus-skylight-v1';
    m.needsUpdate=true;
  }
  for(const group of scene.children){
    const ground=group.name==='Cambridge landscape';
    if(!ground&&!group.userData.webAnchor)continue;
    group.traverse(object=>{
      if(!object.isMesh||!object.visible||object.userData.colliderOnly)return;
      if(ground&&!/^(Ground ·|MassGIS terrain imagery)/.test(object.name))return;
      for(const m of Array.isArray(object.material)?object.material:[object.material])wrap(m);
    });
  }
}
