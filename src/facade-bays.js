import {windowLayout} from './window-layouts.js'

// Only the unregistered repeat textures are eligible. A block-centred texture
// phase frequently put half a window at the corner. Fit complete bays to each
// planar run already grouped by the near-window builder, keeping the original
// vertical coordinates and material. Update the inverse mapping too, so physical
// window cuts still land exactly on the texture when the visitor approaches.
export function fitFacadeBays(face,uvs){
  const {range,tris,U,origin}=face
  const span=range[2]-range[0],width=span*face.scaleU
  if(width<1.55||span<.001)return
  const bays=Math.max(1,Math.round(span*4)),scale=bays/(4*span)
  if(scale>1.65||scale<.69)return
  // Avoid treating disconnected walls or very narrow gables as one elevation.
  let area=0
  for(const {uv:[a,b,c]} of tris)area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
  if(area<1.72*span*(range[3]-range[1]))return
  const start=range[0],phase=Math.round(start*4)*.25
  for(const {uv,off} of tris)for(let i=0;i<3;i++){
    uv[i][0]=phase+(uv[i][0]-start)*scale
    uvs.setX(off+i,uv[i][0])
  }
  for(let i=0;i<3;i++){
    origin[i]+=U[i]*(start-phase/scale)
    U[i]/=scale
  }
  face.scaleU/=scale
  range[0]=phase;range[2]=phase+bays*.25
}

// The full 3D windows replace the closest survey faces. The rest use a
// single analytic intersection with the reveal at the *same* depth. Reuse
// the existing glass ray, aperture atlas and derivatives. No extra texture
// lookups, passes, scene objects or updates in the animation loop.
const reveal=`
  vec2 shift=clamp(insideDir*bayFinish.w,vec2(-.8),vec2(.8));
  vec2 framePoint=pane+shift;
  vec2 revealGap=.5-abs(framePoint-.5);
  vec2 pxWidth=max(panePixel,vec2(.0001));
  float rimDistance=min(revealGap.x/pxWidth.x,revealGap.y/pxWidth.y);
  float revealAmount=1.-smoothstep(-.65,.65,rimDistance);
  float soffit=step(revealGap.y,revealGap.x);
  float planeLight=mix(.66,mix(1.12,.38,step(.5,framePoint.y)),soffit);
  // Occlusion strengthens where the return meets the inner frame.
  vec2 intoReveal=(.5-abs(pane-.5))/max(abs(shift),vec2(.001));
  float falloff=clamp(mix(intoReveal.x,intoReveal.y,soffit),.0,1.);
  planeLight*=1.13-.55*falloff;
  vec3 illumination=clamp((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)
    /max(diffuseColor.rgb,vec3(.006)),vec3(.04),vec3(1.65));
  vec3 returnLight=bayFinish.rgb*illumination*planeLight;
  float occlusion=.54+.46*smoothstep(.0,.093,min(revealGap.x,1.-framePoint.y));
  vec3 bayLight=mix(outgoingLight*occlusion,returnLight,revealAmount);
  // The thin bead is at the glass plane and moves against the outer casing.
  float bead=(1.-smoothstep(.5,1.3,abs(rimDistance)))*min(1.,.05/max(pxWidth.x,pxWidth.y));
  bayLight=mix(bayLight,illumination*bayTrim.rgb,bead);
  outgoingLight=mix(outgoingLight,bayLight,lensWeight);
`

// Repeated stone sills cast a short, graded shadow. The drip edge and
// vertical trim follow each texture's actual masonry, sash or ribbon grid.
const surrounds=`
  if(label==0 && lensWeight>.001){
    vec2 bayScale=vec2(4.,bayTrim.w);
    vec2 local=fract(vMapUv*bayScale);
    local.x=min(local.x,1.-local.x);
    vec2 widthUV=max((abs(duvX)+abs(duvY))*bayScale,vec2(.001));
    float span=smoothstep(bayOpening.x-.065-widthUV.x,bayOpening.x+widthUV.x,local.x)
      *(1.-smoothstep(bayOpening.z+ .01-widthUV.x,bayOpening.z+.06+widthUV.x,local.x));
    float sill=bayOpening.y-local.y;
    float drip=1.-smoothstep(.0,.064,abs(sill-.052));
    float lintel=1.-smoothstep(.0,.035,abs(local.y-bayOpening.w-.018));
    float fade=1.-smoothstep(.035,.13,widthUV.y);
    float shadow=span*(.43*drip+.21*lintel);
    outgoingLight*=1.-shadow*fade*lensWeight;
  }
`

export function dressFacade(T,key,material){
  if(!key.startsWith('facade-')&&key!=='street-shopfront')return
  const layout=windowLayout(key)
  if(!layout||!material.userData.photoGlazing)return
  const {type,rows}=layout,[l,b,r,t]=layout.windows[0]
  const modern=type==='modern',wood=type==='wood',shop=type==='shop'
  const depth=modern?.22:wood?.155:shop?.38:.245
  const finish=new T.Color(modern?0x898b87:wood?0xaca899:shop?0x716a5b:type==='stone'?0xa19885:0x986e58)
  const trim=new T.Color(modern?0x8d9390:shop?0x4e504a:wood?0xddd8c7:0xd5ccb4)
  const old=material.onBeforeCompile,cacheKey=material.customProgramCacheKey()
  material.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer)
    shader.uniforms.bayOpening={value:new T.Vector4(l*4,b*rows,r*4,t*rows)}
    shader.uniforms.bayFinish={value:new T.Vector4(finish.r,finish.g,finish.b,depth)}
    shader.uniforms.bayTrim={value:new T.Vector4(trim.r,trim.g,trim.b,rows)}
    shader.fragmentShader='uniform vec4 bayOpening, bayFinish, bayTrim;\n'+shader.fragmentShader
      .replace('/* CAMPUS_REVEAL */',reveal)
      .replace('#include <opaque_fragment>',surrounds+'\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey=()=>cacheKey+'-facade-bays-v1'
}
