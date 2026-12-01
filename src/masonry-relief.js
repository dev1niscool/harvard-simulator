// Metre-scaled surface relief on materials that actually depict exposed masonry.
// Painted surrounds, glass and stone dressings on a brick photo keep their own finish.
function family(path){
  if(/(kirk-masonry|eliot-brick|street-base-brick|\/brick)\.webp$/.test(path))return 'brick';
  if(/(concrete-(end|bands)|leverett-grid|facade-concrete)\.webp$/.test(path))return 'concrete';
  if(/(widener-stone-cheek|facade-granite|\/stone)\.webp$/.test(path))return 'granite';
  if(/(\/dorms\/|\/yard-architecture\/|facade-(brick|wide|dark|roman)|facade-street-brick|westmorly-|\/quincy-windows|\/claverly-front)/.test(path)&&
     !/(tablet|door|glass|lamont|canaday|wadsworth|holden-front)/.test(path))return 'brick-wall';
  return null;
}
export function loadMasonryRelief(T){
  const loader=new T.TextureLoader();
  const texture=loader.load(new URL('../assets/environment/masonry-relief.webp',import.meta.url).href);
  texture.anisotropy=4;
  const registered=new Map();
  for(const path of ['crimson-office/crimson-bond','bookshop-fronts/coop-brick','garage-fronts/brickwork','corridor-landmarks/fogg-flemish-brick']){
    const height=loader.load(new URL('../assets/'+path+'-relief.webp',import.meta.url).href);
    height.wrapS=height.wrapT=T.RepeatWrapping;
    height.anisotropy=4;
    registered.set(path.split('/').at(-1)+'.webp',height);
  }
  return {grain:texture,registered};
}
export function setMasonryRelief(scene,{grain,registered}){
  const seen=new Set();
  for(const root of scene.children){
    if(!root.userData.webAnchor)continue;
    root.traverse(object=>{
      if(!object.isMesh)return;
      for(const m of Array.isArray(object.material)?object.material:[object.material]){
        if(!m?.isMeshLambertMaterial||seen.has(m)||m.transparent)continue;
        seen.add(m);
        const path=m.map?.image?.currentSrc||m.map?.source?.data?.src||'';
        const joints=registered.get(path.split('/').at(-1));
        if(joints){
          m.bumpMap=joints;
          m.bumpScale=.008;
          m.needsUpdate=true;
          continue;
        }
        const type=family(path);
        if(!type)continue;
        const tile=type==='concrete'?2:type==='granite'?1:0;
        const scale=tile===0?'vec2(2.15,2.36)':tile===1?'vec2(.65,.56)':'vec2(1.2,1.0)';
        const previous=m.onBeforeCompile,previousKey=m.customProgramCacheKey();
        m.onBeforeCompile=function(shader,renderer){
          previous.call(this,shader,renderer);
          shader.uniforms.reliefStudy={value:grain};
          shader.vertexShader='varying vec3 masonryPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
            #include <worldpos_vertex>
            vec4 masonryPoint=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              masonryPoint=instanceMatrix*masonryPoint;
            #endif
            masonryPosition=(modelMatrix*masonryPoint).xyz;`);
          shader.fragmentShader='varying vec3 masonryPosition; uniform sampler2D reliefStudy;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
            #include <normal_fragment_maps>
            float reliefNear=1.-smoothstep(4.,32.,length(cameraPosition-masonryPosition));
            vec3 N=inverseTransformDirection(normal,viewMatrix);
            if(reliefNear>.005 && abs(N.y)<.70) {
              vec3 T=normalize(vec3(N.z,0.,-N.x));
              vec2 uv=vec2(dot(masonryPosition,T),masonryPosition.y)/${scale};
              vec2 coord=vec2((${tile.toFixed(1)}+fract(uv.x))/3.,fract(uv.y));
              vec3 relief=textureGrad(reliefStudy,coord,dFdx(uv)/vec2(3.,1.),dFdy(uv)/vec2(3.,1.)).rgb;
              float mask=${type==='brick-wall'?'smoothstep(.025,.115,diffuseColor.r-diffuseColor.g)*smoothstep(.007,.045,diffuseColor.r-diffuseColor.b)':
                            type==='concrete'?'smoothstep(.12,.29,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b))':'1.'};
              vec3 bump=T*(relief.r-.5)+cross(N,T)*(relief.g-.5);
              normal=normalize(normal+mat3(viewMatrix)*bump*(.50*mask*reliefNear));
              diffuseColor.rgb*=1.+(relief.b-.5)*.50*mask*reliefNear;
            }`);
        };
        m.customProgramCacheKey=()=>previousKey+'-masonry-'+type;
        m.needsUpdate=true;
      }
    });
  }
}
