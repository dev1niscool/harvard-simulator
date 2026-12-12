// Survey elevations use a 1024² texture with 22 × 8 px running bond. The
// separate Kirkland tile has 25 stretchers and 64 courses. Keep these pitches
// in image space so UV scale, rotation and compact texture size cannot shift
// the mortar away from the photographed or procedurally drawn joints.
function family(path){
  if(/\/(brick|facade-(brick|dark|wide|roman|street-brick-[^/]+))\.webp$/.test(path))return 'survey';
  if(/\/kirk-masonry\.webp$/.test(path))return 'kirkland';
  if(/\/(concrete|board-concrete|concrete-(end|bands)|science-ribs|leverett-grid|facade-(concrete|grid))\.webp$/.test(path))return 'concrete';
  if(/\/(stone|facade-granite|facade-street-stone-[^/]+)\.webp$/.test(path))return 'ashlar';
  if(/\/(widener-stone-cheek|street-base-stone|facade-street-ribbon-stone)\.webp$/.test(path))return 'granite';
  if(/\/(eliot-brick|loeb-brick|lamont-brick|sever-brick|pressed-brick|club-brick|street-base-brick|lamp-masonry|new-quincy-brick|mather-brick|memorial-diaper|facade-ribbon|facade-street-ribbon-(brown|red))\.webp$/.test(path))return 'brick';
  if(/(\/dorms\/|\/yard-architecture\/|westmorly-|\/quincy-windows|\/claverly-front)/.test(path)&&
     !/(tablet|door|glass|pane|evergreen|lamont|canaday|wadsworth|holden-front)/.test(path))return 'brick';
  return null;
}

// Pack three independent spatial scales into a single mipmapped sample.
// Large variations in firing/stone colour, narrow rain streaks and smaller
// irregular patches should cross the UV seams between repeating facade bays.
function weatherField(T){
  const size=256,bytes=new Uint8Array(size*size*4),noise=new Float32Array(size*size);
  let seed=839853;
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    noise[i]=seed/4294967296;
  }
  function sample(x,y,w,h){
    const px=x*w/size,py=y*h/size,ix=Math.floor(px),iy=Math.floor(py);
    const j=(ix+1)%w,k=(iy+1)%h,dx=px-ix,dy=py-iy;
    const a=noise[iy*size+ix]*(1-dx)+noise[iy*size+j]*dx;
    const b=noise[k*size+ix]*(1-dx)+noise[k*size+j]*dx;
    return a*(1-dy)+b*dy;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const p=(y*size+x)*4;
    bytes[p]=175*sample(x,y,9,7)+80*sample(x,y,24,19);
    bytes[p+1]=150*sample(x,y,72,13)+105*sample(x,y,256,22);
    bytes[p+2]=152*sample(x,y,51,59)+103*noise[p/4];
    bytes[p+3]=255;
  }
  const field=new T.DataTexture(bytes,size,size);
  field.wrapS=field.wrapT=T.RepeatWrapping;
  field.generateMipmaps=true;
  field.minFilter=T.LinearMipmapLinearFilter;
  field.magFilter=T.LinearFilter;
  field.needsUpdate=true;
  return field;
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
  return {grain:texture,registered,weather:weatherField(T)};
}
// Height slopes and colour variation use the same UVs as the wall. The
// unwrapped tile index keeps a repeated texture from repeating its tint too.
// Fade the bond before an individual course reaches pixel size.
function bond(type){
  const kirk=type==='kirkland',ashlar=type==='ashlar';
  return `
    vec2 pitch=${kirk?'vec2(25.,64.)':ashlar?'vec2(1024./72.,32.)':'vec2(1024./22.,128.)'};
    vec2 st=vec2(vMapUv.x,-vMapUv.y);
    vec2 course=fract(st)*pitch;
    course.x+=fract(.5*floor(course.y));
    vec2 id=floor(course)+floor(st)*vec2(51.,129.);
    vec3 hash=fract(id.xyx*vec3(.1031,.1030,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float fired=fract((hash.x+hash.y)*hash.z)-.5;
    vec2 edge=fract(course+.5)-.5;
    edge*=vec2(${ashlar?'2.25':'2.76'},1.);
    edge+=${kirk?'vec2(0.)':ashlar?'vec2(.0156,.0469)':'vec2(.0625)'};
    vec2 filterWidth=abs(wallDx*pitch)+abs(wallDy*pitch);
    float bondWeight=1.-smoothstep(.09,.50,max(filterWidth.x,filterWidth.y));
    vec2 face=smoothstep(vec2(.023),vec2(${ashlar?'.073':'.155'}),abs(edge));
    float body=face.x*face.y;
    vec2 slope=-sign(edge)*face*(1.-face);
    // Match both UV directions even when neighbouring triangles have
    // opposite winding or the photograph faces north instead of south.
    vec2 tangentScreen=vec2(dot(wallX,sideways),dot(wallY,sideways));
    vec2 verticalScreen=vec2(wallX.y,wallY.y);
    float det=sign(tangentScreen.x*verticalScreen.y-tangentScreen.y*verticalScreen.x);
    slope.x*=det*sign(wallDx.x*verticalScreen.y-wallDy.x*verticalScreen.x);
    slope.y*=det*sign(wallDx.y*tangentScreen.y-wallDy.y*tangentScreen.x);
    tilt+=slope*(.78*bondWeight);
    shade+=bondWeight*(fired*${ashlar?'.115':'.28'}*body-.12*(1.-body))*closeUp;
  `;
}

function finish(type,glazed){
  const concrete=type==='concrete',granite=type==='granite'||type==='ashlar';
  const coursed=type==='survey'||type==='kirkland'||type==='ashlar';
  const tile=concrete?2:granite?1:0;
  // Where the joints are visible in the source, the Eliot brick sample
  // supplies fine clay grain without overlaying a second large bond.
  const scale=concrete?'vec2(1.2,1.)':granite?'vec2(.65,.56)':coursed?'vec2(.53,.59)':'vec2(2.15,2.36)';
  return `
    #include <normal_fragment_maps>
    {
      vec3 wallN=inverseTransformDirection(normal,viewMatrix);
      vec3 toWall=masonryPosition-cameraPosition;
      float dist2=dot(toWall,toWall);
      vec3 wallX=dFdx(masonryPosition),wallY=dFdy(masonryPosition);
      vec2 wallDx=dFdx(vMapUv),wallDy=dFdy(vMapUv);
      if(abs(wallN.y)<.62 && dist2<19600.){
        vec3 sideways=normalize(vec3(wallN.z,0.,-wallN.x));
        vec2 pos=vec2(dot(masonryPosition,sideways),masonryPosition.y);
        vec2 px=vec2(dot(wallX,sideways),wallX.y);
        vec2 py=vec2(dot(wallY,sideways),wallY.y);
        // Keep the windows, painted casings and signage out of the material pass.
        vec3 pigment=diffuseColor.rgb;
        float mask=${tile===0?`smoothstep(.012,.065,pigment.r-pigment.g)
                 *(1.-smoothstep(.32,.58,pigment.r))`:
                 `smoothstep(.048,.18,pigment.r)*(1.-smoothstep(.035,.14,pigment.b-pigment.r))`};
        ${glazed?`
          ivec2 sheet=ivec2(mod(campusPanel.x,8.),floor(campusPanel.x/8.));
          ivec2 aperture=sheet*192+ivec2(fract(vMapUv)*192.);
          if(texelFetch(campusMask,aperture,0).r>0.)mask=0.;
        `:''}
        if(mask>.001){
          // Shift the field between parallel walls while keeping the surface
          // continuous across separately batched survey faces and LOD changes.
          vec2 offset=dot(wallN,masonryPosition)*vec2(.72,.31);
          vec3 age=textureGrad(wallWeather,(pos+offset)/38.,px/38.,py/38.).rgb-.5;
          float damp=1.-smoothstep(.09,.85+age.b*.48,pos.y);
          float shade=dot(age,vec3(.40,.19,.13))-.165*damp;
          vec2 tilt=vec2(0.);
          float closeUp=1.-smoothstep(64.,1296.,dist2);
          if(closeUp>.001){
            vec2 freq=1./${scale};
            vec2 coord=(fract(pos*freq)+vec2(${tile.toFixed(1)},0.))/vec2(3.,1.);
            vec2 footprint=freq/vec2(3.,1.);
            vec3 relief=textureGrad(reliefStudy,coord,px*footprint,py*footprint).rgb-.5;
            tilt=relief.rg*${coursed?'.22':'.50'};
            shade+=relief.b*closeUp*${coursed?'.35':'.60'};
            ${coursed?bond(type):''}
            vec3 wallSlope=sideways*tilt.x+vec3(0.,tilt.y,0.);
            normal=normalize(normal+mat3(viewMatrix)*wallSlope*mask*closeUp);
          }
          vec3 tintShift=age.r*vec3(.04,0.,-.06);
          diffuseColor.rgb*=1.+(vec3(shade)+tintShift)*mask*(1.-smoothstep(2304.,19600.,dist2));
        }
      }
    }`;
}

export function setMasonryRelief(scene,{grain,registered,weather}){
  const seen=new Set();
  for(const root of scene.children){
    if(!root.userData.webAnchor)continue;
    root.traverse(object=>{
      if(!object.isMesh)return;
      for(const m of Array.isArray(object.material)?object.material:[object.material]){
        if(!m?.isMeshLambertMaterial||seen.has(m)||m.transparent||m.userData.streetPane)continue;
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
        const glazed=m.userData.photoGlazing==='registered';
        const previous=m.onBeforeCompile,previousKey=m.customProgramCacheKey();
        m.onBeforeCompile=function(shader,renderer){
          previous.call(this,shader,renderer);
          shader.uniforms.reliefStudy={value:grain};
          shader.uniforms.wallWeather={value:weather};
          shader.vertexShader='varying vec3 masonryPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
            #include <worldpos_vertex>
            vec4 masonryPoint=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              masonryPoint=instanceMatrix*masonryPoint;
            #endif
            masonryPosition=(modelMatrix*masonryPoint).xyz;`);
          shader.fragmentShader='varying vec3 masonryPosition; uniform sampler2D reliefStudy,wallWeather;\n'+
            shader.fragmentShader.replace('#include <normal_fragment_maps>',finish(type,glazed));
        };
        m.customProgramCacheKey=()=>previousKey+'-masonry-v2-'+type+(glazed?'-glazed':'');
        m.needsUpdate=true;
      }
    });
  }
}
