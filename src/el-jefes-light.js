import {jefesBase,jefesFloor,jefesFronts,jefesRise,jefesStairEdge,jefesTreadStart,jefesTreadEnd} from './jefes-layout.js';

// The plan has two different street bearings and two floor levels. Express
// the lamps in the same stations as the furniture. Only the tenant finishes
// and their furniture use this shader, even when viewed from the street.
const {brattle,jfk}=jefesFronts;
const contact={value:null};
const density=16,width=256,height=512;

// Project the low furniture onto the floor once. A short, sharp shadow at
// a chair leg becomes a softer patch beneath the top of a table. Work with
// the final triangles so the seats, bases and service equipment can move
// without maintaining another list of rectangles or extra shadow cameras.
function footprint(root){
  const floor=new Uint8Array(width*height);
  const [ax,az]=brattle.tangent,[bx,bz]=brattle.inward;
  for(const mesh of root.children){
    if(!mesh.isMesh||mesh.material.transparent)continue;
    const p=mesh.geometry.attributes.position;
    if(!p)continue;
    // The shop's createElevationBatch writes unindexed world-space vertices.
    const x=[0,0,0],z=[0,0,0],y=[0,0,0];
    for(let i=0;i<p.count;i+=3){
      for(let k=0;k<3;k++){
        const dx=p.getX(i+k)-brattle.origin[0],dz=p.getZ(i+k)-brattle.origin[1];
        x[k]=dx*ax+dz*az; z[k]=dx*bx+dz*bz; y[k]=p.getY(i+k);
      }
      if(Math.min(y[0],y[1],y[2])>jefesRise+1.46)continue;
      const u=(x[0]+x[1]+x[2])/3,v=(z[0]+z[1]+z[2])/3,level=jefesFloor(u,v);
      const high=Math.max(y[0],y[1],y[2])-level,low=Math.min(y[0],y[1],y[2])-level;
      if(low>1.29||high<-.04)continue;
      const shadow=Math.round(246/(1+.91*Math.max(low,0)));
      for(let k=0;k<3;k++){
        const h=Math.min(1.1,Math.max(0,y[k]-level));
        x[k]=(x[k]+5+.089*h)*density;
        z[k]=(z[k]+1+(v>15?-.18:.15)*h)*density;
      }
      const first=Math.max(0,Math.floor(Math.min(z[0],z[1],z[2])));
      const last=Math.min(height-1,Math.floor(Math.max(z[0],z[1],z[2])));
      for(let row=first;row<=last;row++){
        let left=width,right=-1;
        for(let k=0;k<3;k++){
          const next=(k+1)%3;
          if((z[k]>row+.5)===(z[next]>row+.5))continue;
          const at=x[k]+(x[next]-x[k])*(row+.5-z[k])/(z[next]-z[k]);
          left=Math.min(left,at);right=Math.max(right,at);
        }
        const end=Math.min(width-1,Math.floor(right));
        for(let j=Math.max(0,Math.floor(left));j<=end;j++){
          const index=row*width+j;
          if(shadow>floor[index])floor[index]=shadow;
        }
      }
    }
  }
  return floor;
}

// Separable blur with a sliding sum. A single R8 texture handles contact
// darkening at both grades and takes less than 180 KB including mipmaps.
function blur(channel,buffer,w,h,r){
  for(let row=0;row<h;row++){
    let sum=0;
    for(let i=-r;i<w;i++){
      const p=i+r,q=i-r-1;
      if(p<w)sum+=channel[row*w+p];
      if(q>=0)sum-=channel[row*w+q];
      if(i>=0)buffer[i*h+row]=sum/(2*r+1);
    }
  }
}
export function finishJefesLighting(T,root){
  if(contact.value)return;
  const mask=footprint(root);
  const work=new Uint8Array(mask.length),soft=new Uint8Array(mask.length);
  blur(mask,work,width,height,1);blur(work,soft,height,width,1);
  for(let i=0;i<mask.length;i++)mask[i]=mask[i]*.26+soft[i]*.74;
  blur(soft,work,width,height,4);blur(work,soft,height,width,4);
  for(let i=0;i<mask.length;i++)mask[i]=Math.min(255,mask[i]*.72+soft[i]*.83);
  const map=new T.DataTexture(mask,width,height,T.RedFormat);
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  contact.value=map;
}

const vec=p=>'vec2('+p.map(x=>x.toFixed(7)).join(',')+')';
const header=`
  uniform sampler2D jefesContact;
  varying highp vec3 vJefesWorld;
  vec3 jefesFrame(vec3 p){
    return vec3(dot(p.xz,${vec(brattle.tangent)}),p.y,dot(p.xz,${vec(brattle.inward)}));
  }
  float jefesNoise(vec2 p){
    vec2 cell=floor(p),w=fract(p);
    w=w*w*(3.-2.*w);
    vec4 a=fract((dot(cell,vec2(.1173,.3311))+vec4(0.,.1173,.3311,.4484)));
    a=fract(a*(a+23.71)*(a+13.31));
    return mix(mix(a.x,a.y,w.x),mix(a.z,a.w,w.x),w.y);
  }
  // x is diffuse irradiance, y is the broad highlight of a metal shade.
  vec2 jefesLamp(vec3 ray,vec3 n,vec3 v,float shade){
    float range2=max(.025,dot(ray,ray));
    vec3 l=ray*inversesqrt(range2);
    float facing=max(0.,dot(n,l));
    float cone=mix(1.,.045+.955*smoothstep(.13,.71,l.y),shade);
    float sheen=max(0.,dot(reflect(-v,n),l));
    float diffuse=.061+(.079+.86*facing)*cone;
    return vec2(diffuse,.56*pow(sheen,24.)*cone*facing)/(1.+.87*range2);
  }
`;

// Melissa Ostrow's studioTYAK views show the lower kitchen lit by a long
// yellow-edged canopy, with much darker polished concrete below it. The
// bench lamps are lower and more directional than the diffuse house lights.
const illumination=`
  vec3 p=jefesFrame(vJefesWorld-vec3(${brattle.origin[0]},${jefesBase},${brattle.origin[1]}));
  vec3 n=jefesFrame(inverseTransformDirection(normal,viewMatrix));
  vec3 eye=jefesFrame(normalize(cameraPosition-vJefesWorld));
  vec2 deltaJFK=vJefesWorld.xz-${vec(jfk.origin)};
  vec2 front=vec2(dot(deltaJFK,${vec(jfk.tangent)}),dot(deltaJFK,${vec(jfk.inward)}));
  float upper=p.y-${jefesRise.toFixed(3)};
  float stairStart=${jefesTreadStart.toFixed(2)},stairEnd=${jefesTreadEnd.toFixed(2)};
  float threshold=clamp((p.z-stairStart)/(stairEnd-stairStart),0.,1.);
  float above=p.y-${jefesRise.toFixed(3)}*threshold;
  float ceilingGap=4.36+${jefesRise.toFixed(3)}*clamp((p.z-13.4)/5.2,0.,1.)-vJefesWorld.y;
  vec2 jfkLight=vec2(0.);
  vec2 warmLamp=vec2(0.);
  vec2 kitchen=vec2(0.);
  float signLight=0.;
  if(p.z<17.6){
    // The pendant rims are just over the first two booths at Picante.
    warmLamp+=2.56*jefesLamp(vec3(-.05,2.22,6.54)-p,n,eye,1.);
    warmLamp+=2.42*jefesLamp(vec3(-.25,2.22,8.24)-p,n,eye,1.);
    warmLamp+=1.85*jefesLamp(vec3(-.48,2.69,11.33)-p,n,eye,.94);
    vec3 track=vec3(2.74,3.32,clamp(p.z,4.26,12.22));
    warmLamp+=1.39*jefesLamp(track-p,n,eye,.83);
    if(p.z<6.){
      float bulbX=(p.x<5.77?3.81:7.73)+.74*sign(p.x-(p.x<5.77?3.81:7.73));
      warmLamp+=1.69*jefesLamp(vec3(bulbX,2.41,.64)-p,n,eye,.65);
      warmLamp+=1.68*jefesLamp(vec3(clamp(p.x,3.43,8.93),3.15,1.59)-p,n,eye,.51);
    }
    float station=clamp(p.z,5.09,12.19);
    // Normal to the tapered kitchen wall, measured from the Brattle datum.
    float line=8.47-.0744*station;
    kitchen+=2.12*jefesLamp(vec3(line-.28,2.09,station)-p,n,eye,.88);
    kitchen+=1.09*jefesLamp(vec3(line+.59,2.5,station)-p,n,eye,.85);
    vec2 fascia=vec2(p.x-line+.35,p.z-station);
    signLight=(1.-smoothstep(.04,.48,length(fascia)))*smoothstep(2.,2.19,p.y)*(1.-smoothstep(2.69,2.93,p.y));
  }
  if(p.z>9.8){
    warmLamp+=1.97*jefesLamp(vec3(3.91,4.47,15.93)-p,n,eye,.63);
    float header=smoothstep(3.29,3.47,p.y)*(1.-smoothstep(4.15,4.35,p.y));
    signLight+=header*(1.-smoothstep(.06,.39,abs(p.z-13.69)))*(1.-smoothstep(2.1,2.46,abs(p.x-3.6)));
    warmLamp+=1.73*jefesLamp(vec3(clamp(p.x,.72,2.65),4.357,19.39)-p,n,eye,.77);
    // Interpolate only the two adjacent shades of the five over the JFK bench.
    float bulb=clamp((front.y-1.23)/.99,0.,4.);
    vec2 lampA=${vec(jfk.tangent)}*(7.748-front.x)+${vec(jfk.inward)}*(1.23+.99*floor(bulb)-front.y);
    vec2 lampB=lampA+.99*${vec(jfk.inward)};
    vec2 a=jefesLamp(jefesFrame(vec3(lampA.x,2.52-upper,lampA.y)),n,eye,.90);
    vec2 b=jefesLamp(jefesFrame(vec3(lampB.x,2.52-upper,lampB.y)),n,eye,.90);
    jfkLight+=1.55*mix(a,b,fract(bulb));
    jfkLight+=1.24*jefesLamp(vec3(.18,4.93,22.26)-p,n,eye,.68);
    warmLamp+=1.58*jefesLamp(vec3(2.11,4.19,21.71)-p,n,eye,.74);
  }
  float sky=0.;
  #if NUM_HEMI_LIGHTS > 0
    sky=smoothstep(.11,1.48,hemisphereLights[0].skyColor.g);
  #endif
  float entry=max(0.,mix(p.z,front.y,smoothstep(12.,17.,p.z)));
  float opening=exp(-.32*entry)*(.42+.58*sky);
  vec3 warm=vec3(1.,.728,.442);
  vec3 white=vec3(1.,.875,.723);
  vec3 pool=warm*warmLamp.x+white*(kitchen.x+jfkLight.x)+signLight*vec3(.59,.417,.231);
  vec3 ambient=mix(vec3(.269,.224,.173),vec3(.206,.238,.226),smoothstep(2.31,4.19,above));
  ambient+=opening*vec3(.32,.373,.452);
  ambient*=.67+.33*smoothstep(-.04,.36,above);
  float lit=(warmLamp.y+kitchen.y+jfkLight.y);
  float sheen=mix(.082,.35,1.-smoothstep(.032,.184,abs(diffuseColor.r-diffuseColor.b)));
  vec3 bounce=outgoingLight*(.32+.52*opening)+totalEmissiveRadiance*.59;
  outgoingLight=bounce+diffuseColor.rgb*(ambient+pool)+lit*sheen*white;
`;
const finish=`
  float horizontal=abs(n.y);
  vec2 pixel=fwidth(p.xz);
  if(horizontal>.70&&above<.41){
    float ao=texture2D(jefesContact,(p.xz+vec2(5.,1.))/vec2(16.,32.)).r;
    // Uneven sealed concrete, with narrow saw cuts and specular patches.
    float coarse=jefesNoise(p.xz*1.86);
    float fine=mix(jefesNoise(p.xz*31.),.5,smoothstep(.017,.049,length(pixel)));
    vec2 joint=abs(fract(p.xz/2.04+.5)-.5)*2.04;
    float seam=1.-smoothstep(.002,.013,min(joint.x,joint.y));
    float finish=.478+.129*coarse+.068*fine-.081*seam;
    float edge=min(abs(p.x+.126*p.z),abs(p.x-(9.7-.0744*p.z)));
    float rim=mix(.69,1.,smoothstep(.045,.56,edge));
    float floorShade=mix(rim,1.,smoothstep(12.85,14.,p.z));
    float polish=pow(max(0.,1.-abs(dot(eye,n))),3.)*(.026+.072*opening);
    vec3 ground=outgoingLight*finish*floorShade*vec3(.83,.94,1.11);
    if((p.x>=${jefesStairEdge}&&p.z>=stairStart&&p.z<stairEnd)||(p.x>=.87&&p.x<5.33&&p.z>=stairEnd&&p.z<stairEnd+1.12)){
      // Raised alternating lozenges of the steel landing and treads. Fade
      // the short pitch when distant or seen from a grazing angle.
      vec2 cell=p.xz*17.;
      vec2 tile=floor(cell);
      vec2 q=fract(cell)-.5;
      q.x*=mod(tile.x+tile.y,2.)*2.-1.;
      vec2 ridge=vec2(q.x+q.y,q.x-q.y);
      float lip=1.-smoothstep(.69,1.04,abs(ridge.x)*1.21+abs(ridge.y)*6.12);
      float gleam=lip*(1.-smoothstep(.005,.023,length(pixel)))*(.046+.053*sign(ridge.y));
      ground+=vec3(.013+gleam)*white;
    }else if(entry<8.){
      // Soft, view-dependent reflection of the real door and display bays.
      // Project the eye ray into each street plane without a mirror pass.
      vec3 viewRay=normalize(cameraPosition-vJefesWorld);
      vec2 jfkEye=vec2(dot(viewRay.xz,${vec(jfk.tangent)}),dot(viewRay.xz,${vec(jfk.inward)}));
      vec2 dir=mix(eye.xz,jfkEye,threshold);
      float reach=entry/max(.12,dir.y);
      float t=mix(p.x,front.x,threshold)-dir.x*reach;
      float h=reach*abs(eye.y);
      float lower=min(abs(t-3.835)-1.605,min(abs(t-7.765)-1.605,abs(t-1.10)-.58));
      float higher=min(abs(t-6.24)-1.66,abs(t-2.095)-.945);
      float width=.14+.095*reach;
      float window=1.-smoothstep(-width,width,mix(lower,higher,threshold));
      window*=smoothstep(.06,.18,dir.y)*smoothstep(.04,.61,h)*(1.-smoothstep(2.07,3.73,h));
      ground+=window*sky*vec3(.105,.145,.173)*(.68+.58*coarse)*exp(-.21*reach);
    }
    outgoingLight=(ground+polish*white*(.62+.5*coarse))*(1.-.71*ao);
  }else if(horizontal>.70){
    outgoingLight*=vec3(.764,.881,.926)*(.92+.076*jefesNoise(p.xz*3.71));
  }else{
    float surface=.91+.082*jefesNoise(vec2(p.x+p.z,p.y)*7.36);
    float cove=.68+.32*smoothstep(.02,.51,min(ceilingGap,above));
    outgoingLight*=surface*cove;
  }
`;

export function configureJefesRoomMaterial(material,shell=true){
  const original=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer);
    shader.uniforms.jefesContact=contact;
    shader.vertexShader='varying highp vec3 vJefesWorld;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nvJefesWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=header+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        {
          ${illumination}
          ${shell?finish:''}
        }
        #include <opaque_fragment>
      `);
  };
  material.customProgramCacheKey=()=>shell?'jefes-interior-surface-2':'jefes-interior-furniture-2';
  return material;
}
