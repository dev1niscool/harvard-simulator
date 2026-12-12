import {bridgeProfiles} from './river-bridges.js';

// A metre-space field for the edge of the surveyed river and the adjacent
// trees. Its second channel supplies a low-cost reflection of the two banks.
function shores(T, world) {
  const size=512, span=1820, west=-1180, north=-720, step=span/size;
  const data=new Uint8Array(size*size*2);
  function stamp(x,z,radius,channel,amount) {
    const col=(x-west)/step-.5, row=(z-north)/step-.5, r=radius/step;
    for(let j=Math.max(0,Math.ceil(row-r));j<=Math.min(size-1,row+r);j++){
      for(let i=Math.max(0,Math.ceil(col-r));i<=Math.min(size-1,col+r);i++){
        const offset=2*(j*size+i)+channel;
        const falloff=1-Math.hypot(i-col,j-row)/r;
        if(falloff>0)data[offset]=Math.max(data[offset],amount*falloff);
      }
    }
  }
  for(const item of world.water||[]) {
    const ring=item.ring||item;
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i], [xx,zz]=ring[(i+1)%ring.length];
      const count=Math.ceil(Math.hypot(xx-x,zz-z)/step);
      // The clipping boundary of the municipal data isn't a shoreline.
      if(Math.abs(xx-x)<.01&&x< -920 || Math.abs(zz-z)<.01&&z>730)continue;
      for(let j=0;j<count;j++)stamp(x+(xx-x)*j/count,z+(zz-z)*j/count,38,0,255);
    }
  }
  for(const [i,[x,z]] of (world.trees||[]).entries()) {
    if(z< -450||x>180)continue;
    const {radius=4,height=9}=world.treeData?.[i]||{};
    stamp(x,z,5+radius*1.6,1,Math.min(255,height*23));
  }
  const map=new T.DataTexture(data,size,size,T.RGFormat);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return {map,projection:new T.Vector3(west,north,span)};
}

// Wind-aligned directional wave spectrum. Integer frequencies make the
// derivatives periodic. Mip levels average out sub-pixel wave slopes in flight.
function slopes(T) {
  const size=128, data=new Uint8Array(size*size*2);
  const waves=[[2,4],[4,9],[-3,8],[7,15],[2,17],[6,25],[-7,21],[11,23],[3,33],[-13,37]];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let x=0,z=0;
    for(const [u,v] of waves) {
      const gradient=Math.sin((i*u+j*v)*Math.PI*2/size+u*v)/Math.hypot(u,v);
      x+=u*gradient; z+=v*gradient;
    }
    const offset=2*(j*size+i);
    data[offset]=T.MathUtils.clamp(128+45*x,0,255);
    data[offset+1]=T.MathUtils.clamp(128+20*z,0,255);
  }
  const map=new T.DataTexture(data,size,size,T.RGFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const declarations=`
  uniform sampler2D waterSky, waterWave, waterBank, bridgeMap;
  uniform vec4 bridgeAxes[2], bridgeRanges[2];
  uniform vec3 waterProjection;
  uniform float waterTime, waterAzimuth, waterElevation, waterDusk, waterNight;
  vec2 bankAt(vec2 positionXZ) {
    return texture2D(waterBank,(positionXZ-waterProjection.xy)/waterProjection.z).rg;
  }
  vec3 skyLight(vec3 r){
    float bearing=atan(r.x,-r.z)-waterAzimuth;
    float sun=clamp(waterElevation,.18,1.32);
    float h=asin(clamp(r.y,.0,.99999));
    float angle=h<sun?h*1.02/sun:1.02+(h-sun)*.550796/(1.570796-sun);
    // The explicit LOD avoids a dark mip seam as the azimuth wraps.
    vec3 day=textureLod(waterSky,vec2(fract(.185+bearing/6.283185),angle/1.570796),2.).rgb;
    vec3 haze=mix(vec3(.748,.812,.863),vec3(.38,.61,.85),smoothstep(0.,.40,angle/1.570796));
    day=mix(haze,day,smoothstep(.30,.46,angle/1.570796));
    vec3 twilight=mix(vec3(.79,.51,.36),vec3(.15,.19,.34),smoothstep(0.,.54,h));
    vec3 sky=mix(mix(day,twilight,waterDusk),vec3(.115,.165,.26),waterNight);
    return pow(sky,vec3(2.2));
  }
  vec2 bridgeShade(vec2 p,vec3 ray,vec4 axis,vec4 range){
    vec2 side=vec2(axis.w,-axis.z);
    float d=dot(side,p-axis.xy);
    float distanceToEdge=abs(d)-range.z;
    if(distanceToEdge>140.)return vec2(0.);
    float along=dot(axis.zw,p-axis.xy)-range.x;
    float under=(1.-smoothstep(-1.,5.,distanceToEdge))*step(0.,along)*step(along,range.y);
    float toward=-sign(d)*dot(side,ray.xz);
    float t=distanceToEdge/max(.001,toward);
    float u=(along+t*dot(axis.zw,ray.xz))/range.y;
    if(t<0.||t>145.||toward<=0.||u<0.||u>1.)return vec2(0.,under);
    vec2 profile=10.*textureLod(bridgeMap,vec2(u,range.w),0.).rg;
    float y=t*ray.y+.10;
    float softness=.13+t*.009;
    float cover=smoothstep(-softness,softness,min(y-profile.y,profile.x-y));
    return vec2(cover*(1.-smoothstep(55.,145.,t)),under);
  }
`;

const reflection=`
  vec2 xz=vMapUv*vec2(21.,-21.);
  vec3 eye=normalize(cameraPosition-vec3(xz.x,.10,xz.y));
  vec2 wind=vec2(.065,.145)*waterTime;
  vec2 waves=texture2D(waterWave,(xz+wind)/6.3).rg-.502;
  waves+=.86*(texture2D(waterWave,(xz.yx-.72*wind)/3.8).gr-.502);
  waves+=.7*(texture2D(waterWave,(xz-.39*wind)/24.).rg-.502);
  vec3 ripple=normalize(vec3(waves.x*.15,1.,waves.y*.21));
  vec3 r=reflect(-eye,ripple);
  vec3 ray=reflect(-eye,normalize(mix(vec3(0.,1.,0.),ripple,.38)));
  vec2 bridge=max(bridgeShade(xz,ray,bridgeAxes[0],bridgeRanges[0]),
                  bridgeShade(xz,ray,bridgeAxes[1],bridgeRanges[1]));
  float fresnel=.13+.69*pow(1.-clamp(dot(eye,ripple),.0,1.),4.);
  float shore=bankAt(xz).r;
  float tree=bankAt(xz+r.xz*(7.5/max(.095,r.y))).g;
  float shadow=smoothstep(.3,.96,shore);
  float glint=max(dot(r,vec3(sin(waterAzimuth)*cos(waterElevation),sin(waterElevation),
                              -cos(waterAzimuth)*cos(waterElevation))),0.);
  vec3 reflected=skyLight(r);
  reflected*=mix(vec3(.74,.84,.94),vec3(.13,.20,.10),smoothstep(.04,.73,tree));
  reflected*=mix(.16,1.,smoothstep(-.08,.065,r.y));
  reflected=mix(reflected,vec3(.058,.039,.035)*(1.-.86*waterNight),.88*bridge.x);
  // Distinctive blue-gray water and rippled highlights around the treeline.
  vec3 body=totalDiffuse*vec3(.45,.42,.57);
  outgoingLight=mix(body,reflected,fresnel)*(1.-.36*shadow);
  outgoingLight+=(1.-waterNight)*vec3(1.,.84,.62)*pow(glint,620.)*1.85;
  outgoingLight*=1.-.51*bridge.y;
`;

export function shadeCharles(T,scene,world,material) {
  const bank=shores(T,world), bridges=bridgeProfiles(T);
  const uniforms={
    bridgeMap:{value:bridges.map}, bridgeAxes:{value:bridges.axes}, bridgeRanges:{value:bridges.ranges},
    waterBank:{value:bank.map},waterProjection:{value:bank.projection},
    waterWave:{value:slopes(T)},waterSky:{value:null},waterTime:{value:0},
    waterAzimuth:{value:0},waterElevation:{value:1},waterDusk:{value:0},waterNight:{value:0}
  };
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <opaque_fragment>',
      reflection+'\n#include <opaque_fragment>');
  };
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const edgeSamples=[];
  for(const item of world.water||[]) {
    const ring=item.ring||item;
    for(let i=0;i<ring.length;i++) {
      const [x,z]=ring[i], [xx,zz]=ring[(i+1)%ring.length];
      const count=Math.ceil(Math.hypot(xx-x,zz-z)/25);
      for(let j=0;j<count;j++)edgeSamples.push([x+(xx-x)*j/count,z+(zz-z)*j/count]);
    }
  }
  let last=-Infinity;
  const forward=new T.Vector3();
  scene.userData.updateRiver=(time,camera,sky,interval=100)=>{
    uniforms.waterSky.value=sky.clouds.value;
    uniforms.waterAzimuth.value=sky.azimuth.value;
    uniforms.waterElevation.value=sky.sunHeight.value;
    uniforms.waterDusk.value=sky.dusk.value;
    uniforms.waterNight.value=sky.night.value;
    if(reduced?.matches)return false;
    uniforms.waterTime.value=time*.001;
    if(!Number.isFinite(interval)||time-last<interval)return false;
    last=time;
    camera.getWorldDirection(forward);
    const {x,y,z}=camera.position;
    if(y>90||forward.y>.66)return false;
    return edgeSamples.some(([a,b])=>{
      const dx=a-x,dz=b-z;
      return dx*dx+dz*dz<115*115&&dx*forward.x+dz*forward.z> -10;
    });
  };
}
