import {jefesPoint,jefesFronts} from './jefes-layout.js';

// Soft white reflectors and the warmer lights under the counter canopy are
// specific to the photographed shop. This approximation runs only on its
// material batches, without adding lights to the rest of Harvard Square.
const centers=[
  jefesPoint(4.05,3.55,2.12),jefesPoint(6.98,3.32,6.51),jefesPoint(6.70,3.32,10.63),
  jefesPoint(1.52,3.11,10.13),jefesPoint(4.20,4.43,16.58),
  jefesFronts.jfk.at(6.41,3.11,1.18),jefesFronts.jfk.at(6.62,3.15,4.82)
];
const lightCoords=centers.map(p=>'vec3('+p.map(n=>n.toFixed(3)).join(',')+')');

export function configureJefesRoomMaterial(material,shell=true){
  const original=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer);
    shader.vertexShader='varying highp vec3 vJefesWorld;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nvJefesWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    const functions=`
      varying highp vec3 vJefesWorld;
      float jefesLamp(vec3 lamp,vec3 n){
        vec3 ray=lamp-vJefesWorld;
        float distanceSquared=max(0.14,dot(ray,ray));
        vec3 direction=mat3(viewMatrix)*ray*inversesqrt(distanceSquared);
        return (0.30+0.70*max(dot(n,direction),0.0))/(1.0+0.32*distanceSquared);
      }
      float jefesNoise(vec2 p){
        vec2 cell=floor(p),w=fract(p);
        w=w*w*(3.0-2.0*w);
        vec4 joints=vec4(0.0,1.0,19.0,20.0)+dot(cell,vec2(1.,19.));
        vec4 rand=fract(sin(joints)*4375.457);
        return mix(mix(rand.x,rand.y,w.x),mix(rand.z,rand.w,w.x),w.y);
      }
    `;
    const textured=shell?`
      float shopContact=1.0;
      float up=abs(dot(normal,mat3(viewMatrix)*vec3(0.0,1.0,0.0)));
      vec2 offset=vJefesWorld.xz-vec2(-240.52,-257.66);
      vec2 plan=vec2(dot(offset,vec2(-.978646,.205555)),dot(offset,vec2(.205555,.978646)));
      if(up>.70 && vJefesWorld.y<3.1){
        vec2 joint=abs(fract(plan/2.04+.5)-.5)*2.04;
        float seam=1.0-smoothstep(.003,.012,min(joint.x,joint.y));
        float finish=.89+.09*jefesNoise(plan*2.3)+.05*jefesNoise(plan*105.0)-.13*seam;
        diffuseColor.rgb*=finish;
        vec2 lineFoot=max(abs(plan-vec2(7.84,8.67))-vec2(.55,3.58),0.0);
        vec2 boothFoot=max(abs(plan-vec2(-.58,9.25))-vec2(.48,3.38),0.0);
        shopContact=.72+.28*smoothstep(0.0,.85,min(length(lineFoot),length(boothFoot)));
      }else if(up>.70){
        diffuseColor.rgb*=.94+.05*jefesNoise(plan*4.0);
      }else{
        diffuseColor.rgb*=.95+.05*jefesNoise(vec2(plan.x+plan.y,vJefesWorld.y)*6.0);
      }
    `:'';
    shader.fragmentShader=functions+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        ${textured}
        float lighting=${lightCoords.map(p=>'jefesLamp('+p+',normal)').join('+')};
        outgoingLight+=diffuseColor.rgb*(vec3(.52,.455,.375)+vec3(.81,.715,.565)*lighting);
        ${shell?'outgoingLight*=shopContact;':''}
        #include <opaque_fragment>
      `);
  };
  material.customProgramCacheKey=()=>shell?'jefes-interior-surface-1':'jefes-interior-furniture-1';
  return material;
}
