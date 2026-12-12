// Rasterize the static contribution of each lamp once, before furniture is
// culled. Red is the irradiance incident on the pavement. Green and blue
// encode the horizontal light vector at window height. The two moving lights
// in lamps.js are retained for speculars and people in the immediate vicinity.
export function lampField(T,globes) {
  const cell=1.5, margin=15, point=new T.Vector3(), matrix=new T.Matrix4();
  const lamps=[],bounds=new T.Box3();
  for(let i=0;i<(globes?.count||0);i++){
    globes.getMatrixAt(i,matrix);
    point.setFromMatrixPosition(matrix);
    if(point.y>5)continue; // Elevated bridge decks do not illuminate the river bed.
    lamps.push(point.clone());
    bounds.expandByPoint(point);
  }
  if(!lamps.length)bounds.expandByPoint(new T.Vector3());
  bounds.expandByScalar(margin);
  const {x:x0,z:z0}=bounds.min;
  const w=Math.ceil((bounds.max.x-x0)/cell),h=Math.ceil((bounds.max.z-z0)/cell);
  const pixels=new Uint8Array(w*h*4);
  for(let i=0;i<pixels.length;i+=4)pixels[i+1]=pixels[i+2]=128;
  for(const light of lamps) {
    const ix=Math.floor((light.x-x0)/cell),iz=Math.floor((light.z-z0)/cell);
    for(let row=iz-9;row<=iz+9;row++)for(let col=ix-9;col<=ix+9;col++){
      const dx=light.x-x0-(col+.5)*cell,dz=light.z-z0-(row+.5)*cell;
      const r2=dx*dx+dz*dz;
      if(r2>144)continue;
      const k=(row*w+col)*4;
      const fade=(1-r2/144)**2;
      const pavement=fade*light.y/Math.pow(r2+light.y*light.y,1.5);
      const facade=fade/Math.pow(r2+5,1.5);
      pixels[k]=Math.min(255,pixels[k]+Math.round(3000*pavement));
      pixels[k+1]=T.MathUtils.clamp(pixels[k+1]+Math.round(1450*dx*facade),0,255);
      pixels[k+2]=T.MathUtils.clamp(pixels[k+2]+Math.round(1450*dz*facade),0,255);
    }
  }
  const texture=new T.DataTexture(pixels,w,h);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return {texture,extent:new T.Vector4(x0,z0,cell*w,cell*h)};
}

// Directional outdoor sky visibility baked through the simulator's architecture.
// RGB stores mean sky exposure and the east/west and south/north differences.
// Each of the eight height slices has its own texel centers and clamp bounds.
const declarations = `
  varying vec3 probeWorld;
  uniform sampler2D campusSkyField;
  uniform sampler2D lampMap;
  uniform vec4 lampBounds;
  uniform bool lampsOn;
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
  const lamps=lampField(T,scene.getObjectByName('Opal lamp globes'));
  const lampsOn={value:false};
  scene.userData.setLampField=value=>{lampsOn.value=value};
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
      shader.uniforms.lampMap={value:lamps.texture};
      shader.uniforms.lampBounds={value:lamps.extent};
      shader.uniforms.lampsOn=lampsOn;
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
        reflectedLight.indirectDiffuse *= vec3(access*.98+.02,access*.94+.06,access*.88+.12);
        if(lampsOn && probeWorld.y<8. && probeWorld.y>-.25) {
          vec3 lightField=texture2D(lampMap,(probeWorld.xz-lampBounds.xy)/lampBounds.zw).rgb;
          vec2 lampVector=2.*(lightField.gb-vec2(128./255.));
          float floorLight=lightField.r*max(skyNormal.y,0.)*(1.-smoothstep(1.,3.6,probeWorld.y));
          float wallLight=max(0.,dot(lampVector,skyNormal.xz))*(1.-smoothstep(3.,8.,probeWorld.y));
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.63,.32)*(.72*floorLight+.54*wallLight);
        }`);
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
