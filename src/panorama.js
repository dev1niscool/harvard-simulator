// A viewer owns one canvas. Its GPU resources and input listeners are independent
// of the walking scene, and frames are drawn only when the view changes.
const mounts=new WeakMap()
const degrees=Math.PI/180
const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const wrap=x=>((x+180)%360+360)%360-180
const icons={
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',
  plus:'M5 12h14m-7-7v14',minus:'M5 12h14',reset:'M4.5 10a7.5 7.5 0 1 1 .8 6M4.5 4v6h6'
}
let instanceNumber=0
function element(tag,className,text){
  const node=document.createElement(tag)
  if(className)node.className=className
  if(text)node.textContent=text
  return node
}
function installStyle(){
  if(document.querySelector('link[data-campus-panorama]'))return
  const css=element('link');css.rel='stylesheet';css.href=new URL('./panorama.css',import.meta.url).href
  css.dataset.campusPanorama='';document.head.append(css)
}
function safeLink(value){
  if(!value)return null
  try{const url=new URL(value,document.baseURI);return ['http:','https:'].includes(url.protocol)?url.href:null}catch{return null}
}

const vertexSource='attribute vec2 corner; varying vec2 screen; void main(){ screen=corner; gl_Position=vec4(corner,0.,1.); }'
const fragmentSource=`
  precision highp float;
  varying vec2 screen;
  uniform vec2 lens;
  uniform vec4 orientation;
  uniform sampler2D photograph;
  void main(){
    vec3 d=normalize(vec3(screen*lens,1.));
    float z=d.z*orientation.w-d.y*orientation.z;
    float y=d.y*orientation.w+d.z*orientation.z;
    float x=d.x*orientation.y+z*orientation.x;
    z=z*orientation.y-d.x*orientation.x;
    vec2 uv=vec2(fract(0.5+atan(x,z)/6.28318530718),0.5+asin(clamp(y,-1.,1.))/3.14159265359);
    gl_FragColor=texture2D(photograph,uv);
  }`

function gpuViewer(canvas,image){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'})
  if(!gl)return null
  const shaders=[],program=gl.createProgram(),buffer=gl.createBuffer(),texture=gl.createTexture()
  function dispose(){
    gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program)
    for(const shader of shaders)gl.deleteShader(shader)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  try{
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
      const shader=gl.createShader(kind);shaders.push(shader)
      gl.shaderSource(shader,source);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Panorama shader unavailable')
      gl.attachShader(program,shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Panorama program unavailable')
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    const corner=gl.getAttribLocation(program,'corner')
    gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture)
    let upload=image
    const maximum=gl.getParameter(gl.MAX_TEXTURE_SIZE)
    if(image.naturalWidth>maximum||image.naturalHeight>maximum){
      const factor=maximum/Math.max(image.naturalWidth,image.naturalHeight)
      upload=element('canvas');upload.width=Math.max(1,Math.round(image.naturalWidth*factor));upload.height=Math.max(1,Math.round(image.naturalHeight*factor))
      upload.getContext('2d').drawImage(image,0,0,upload.width,upload.height)
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,upload)
    const w=upload.width||upload.naturalWidth,h=upload.height||upload.naturalHeight
    const powers=w>0&&h>0&&(w&(w-1))===0&&(h&(h-1))===0
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,powers?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,powers?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    if(powers)gl.generateMipmap(gl.TEXTURE_2D)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Panorama texture unavailable')
    gl.uniform1i(gl.getUniformLocation(program,'photograph'),0)
    const lens=gl.getUniformLocation(program,'lens'),orientation=gl.getUniformLocation(program,'orientation')
    return {dispose,draw(view){
      const a=view.yaw*degrees,b=view.pitch*degrees,t=Math.tan(view.fov*degrees*.5)
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform2f(lens,t*canvas.width/canvas.height,t)
      gl.uniform4f(orientation,Math.sin(a),Math.cos(a),Math.sin(b),Math.cos(b))
      gl.drawArrays(gl.TRIANGLES,0,3)
    }}
  }catch{dispose();return null}
}

// A perspective-correct Canvas fallback also accepts remote photos whose hosts
// allow images to be displayed without granting WebGL access to their pixels.
function canvasViewer(canvas,image){
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)return null
  // Downsample once before tessellating. Drawing an opaque cross-origin image
  // into this intermediate canvas is permitted because no pixels are read back.
  const downscale=Math.min(1,1536/image.naturalWidth)
  const texture=element('canvas');texture.width=Math.max(1,Math.round(image.naturalWidth*downscale))
  texture.height=Math.max(1,Math.round(image.naturalHeight*downscale))
  const buffer=texture.getContext('2d',{alpha:false});if(!buffer)return null
  buffer.drawImage(image,0,0,texture.width,texture.height)
  const iw=texture.width,ih=texture.height
  function paint(a,b,c){
    let u1=b.u,u2=c.u
    if(u1-a.u>iw*.5)u1-=iw;else if(a.u-u1>iw*.5)u1+=iw
    if(u2-a.u>iw*.5)u2-=iw;else if(a.u-u2>iw*.5)u2+=iw
    const s1=u1-a.u,t1=b.v-a.v,s2=u2-a.u,t2=c.v-a.v,det=s1*t2-s2*t1
    if(Math.abs(det)<1e-5)return
    const x1=b.x-a.x,y1=b.y-a.y,x2=c.x-a.x,y2=c.y-a.y
    const xx=(x1*t2-x2*t1)/det,xy=(x2*s1-x1*s2)/det,yx=(y1*t2-y2*t1)/det,yy=(y2*s1-y1*s2)/det
    ctx.save();ctx.beginPath()
    // A subpixel overlap avoids hairline seams between adjacent rasterized clips.
    const mx=(a.x+b.x+c.x)/3,my=(a.y+b.y+c.y)/3
    for(const [i,p] of [a,b,c].entries()){
      const ox=p.x-mx,oy=p.y-my,l=Math.hypot(ox,oy)||1
      ctx[i?'lineTo':'moveTo'](p.x+.68*ox/l,p.y+.68*oy/l)
    }
    ctx.closePath();ctx.clip()
    ctx.setTransform(xx,yx,xy,yy,a.x-xx*a.u-xy*a.v,a.y-yx*a.u-yy*a.v)
    ctx.drawImage(texture,0,0)
    if(Math.min(a.u,u1,u2)<0)ctx.drawImage(texture,-iw,0)
    if(Math.max(a.u,u1,u2)>iw)ctx.drawImage(texture,iw,0)
    ctx.restore()
  }
  return {dispose(){texture.width=texture.height=1},draw(view){
    const w=canvas.width,h=canvas.height,t=Math.tan(view.fov*degrees*.5)
    const a=view.yaw*degrees,b=view.pitch*degrees,sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b)
    const columns=16,rows=10
    let above
    for(let row=0;row<=rows;row++){
      const line=[]
      for(let col=0;col<=columns;col++){
        const x=w*col/columns,y=h*row/rows,dx=(2*x/w-1)*w/h*t,dy=(1-2*y/h)*t
        const dz=cb-dy*sb,worldY=dy*cb+sb,worldX=dx*ca+dz*sa,worldZ=dz*ca-dx*sa
        line.push({x,y,u:(.5+Math.atan2(worldX,worldZ)/(2*Math.PI))*iw,v:(.5-Math.asin(limit(worldY/Math.hypot(dx,dy,1),-1,1))/Math.PI)*ih})
      }
      if(above)for(let col=0;col<columns;col++){
        paint(above[col],above[col+1],line[col]);paint(above[col+1],line[col+1],line[col])
      }
      above=line
    }
  }}
}

/**
 * Mount an equirectangular photograph and return its idempotent cleanup function.
 * Heading is horizontal rotation in degrees relative to the photo's centre.
 * Pitch is positive upward, and fov is the vertical field of view in degrees.
 */
export function mountPanorama(host,{url,title='360° photograph',source,credit,heading=0,pitch=0,fov=72}={}){
  if(!(host instanceof Element)||!url)throw TypeError('A panorama needs a host element and an image URL')
  mounts.get(host)?.();installStyle()
  const events=new AbortController(),options={signal:events.signal},id='campus-photo-'+(++instanceNumber)
  const figure=element('figure','campus-photo'),stage=element('div','campus-photo-stage')
  const surface=element('div','campus-photo-surface')
  surface.tabIndex=0;surface.setAttribute('role','group');surface.setAttribute('aria-label',title)
  surface.setAttribute('aria-roledescription','interactive panoramic photograph');surface.setAttribute('aria-describedby',id)
  const instructions=element('span','campus-photo-sr','Drag or swipe to look around. Use the arrow keys to turn and tilt, plus and minus to zoom, and Home to reset the view.')
  instructions.id=id
  const status=element('div','campus-photo-status');status.setAttribute('role','status')
  const buttons=element('div','campus-photo-controls');buttons.setAttribute('role','group');buttons.setAttribute('aria-label','Panorama controls')
  const caption=element('figcaption','campus-photo-caption'),hint=element('span','campus-photo-hint','Drag to look around. Pinch or scroll to zoom.')
  caption.append(hint)
  const creditLink=safeLink(source)
  if(credit||creditLink){
    const attribution=element('span','campus-photo-credit')
    if(credit)attribution.append(document.createTextNode(credit))
    if(creditLink){
      if(credit)attribution.append(document.createTextNode(' · '))
      const a=element('a','', 'Photo source ↗');a.href=creditLink;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Photo source for '+title+' (opens in a new tab)');attribution.append(a)
    }
    caption.append(attribution)
  }
  stage.append(surface,status,buttons);figure.append(stage,instructions,caption);host.append(figure)
  const numeric=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback
  const initial={yaw:wrap(numeric(heading,0)),pitch:limit(numeric(pitch,0),-89.9,89.9),fov:limit(numeric(fov,72),30,100)}
  const view={...initial},points=new Map()
  let frame=0,disposed=false,image=null,renderer=null,canvas=null,mode='',networkAttempt=0,observer
  function request(){
    if(!disposed&&renderer&&!frame)frame=requestAnimationFrame(()=>{
      frame=0
      const width=stage.clientWidth,height=stage.clientHeight
      if(!width||!height)return
      const scale=Math.min(devicePixelRatio||1,mode==='gpu'?1.65:1,mode==='gpu'?1600/width:768/width)
      const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale))
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      renderer.draw(view)
    })
  }
  const actions={
    left(){view.yaw=wrap(view.yaw-12)},right(){view.yaw=wrap(view.yaw+12)},
    up(){view.pitch=limit(view.pitch+9,-89.9,89.9)},down(){view.pitch=limit(view.pitch-9,-89.9,89.9)},
    plus(){view.fov=limit(view.fov/1.2,30,100)},minus(){view.fov=limit(view.fov*1.2,30,100)},reset(){Object.assign(view,initial)}
  }
  const groups=[['left','up','down','right'],['minus','reset','plus']]
  const names={left:'Look left',right:'Look right',up:'Look up',down:'Look down',minus:'Zoom out',plus:'Zoom in',reset:'Reset view'}
  const controls={}
  function changed(){
    controls.plus.disabled=view.fov<=30.001;controls.minus.disabled=view.fov>=99.999
    request()
  }
  for(const keys of groups){
    const cluster=element('div','campus-photo-cluster')
    for(const key of keys){
      const b=element('button','campus-photo-button');b.type='button';b.title=names[key];b.setAttribute('aria-label',names[key]);b.disabled=true
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
      const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[key]);svg.append(path);b.append(svg)
      b.addEventListener('click',()=>{actions[key]();changed()},options);controls[key]=b;cluster.append(b)
    }
    buttons.append(cluster)
  }
  function gesture(){
    const p=[...points.values()]
    if(!p.length)return null
    if(p.length===1)return {x:p[0].x,y:p[0].y,distance:0}
    return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}
  }
  surface.addEventListener('pointerdown',e=>{
    if(!renderer||e.button!==0||points.size>=2)return
    e.preventDefault();surface.focus({preventScroll:true});points.set(e.pointerId,{x:e.clientX,y:e.clientY});surface.setPointerCapture(e.pointerId);surface.classList.add('is-dragging')
  },options)
  surface.addEventListener('pointermove',e=>{
    if(!points.has(e.pointerId))return
    const old=gesture();points.set(e.pointerId,{x:e.clientX,y:e.clientY});const next=gesture()
    const scale=2*Math.tan(view.fov*degrees*.5)/Math.max(1,surface.clientHeight)/degrees
    view.yaw=wrap(view.yaw-(next.x-old.x)*scale);view.pitch=limit(view.pitch+(next.y-old.y)*scale,-89.9,89.9)
    if(next.distance>1&&old.distance>1)view.fov=limit(2*Math.atan(Math.tan(view.fov*degrees*.5)*old.distance/next.distance)/degrees,30,100)
    changed()
  },options)
  function end(e){points.delete(e.pointerId);if(!points.size)surface.classList.remove('is-dragging')}
  for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,end,options)
  surface.addEventListener('wheel',e=>{
    if(!renderer)return
    e.preventDefault()
    const multiplier=e.deltaMode===1?16:e.deltaMode===2?surface.clientHeight:1
    view.fov=limit(view.fov*Math.exp(limit(e.deltaY*multiplier*.00145,-.45,.45)),30,100);changed()
  },{...options,passive:false})
  surface.addEventListener('keydown',e=>{
    if(!renderer||e.altKey||e.ctrlKey||e.metaKey)return
    const key={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'plus','=':'plus','-':'minus','_':'minus',Home:'reset','0':'reset'}[e.key]
    if(key){e.preventDefault();e.stopPropagation();actions[key]();changed()}
  },options)
  function newCanvas(){
    canvas=element('canvas','campus-photo-canvas');canvas.setAttribute('aria-hidden','true')
    surface.replaceChildren(canvas);return canvas
  }
  function usePhoto(forceCanvas=false){
    renderer?.dispose();renderer=null
    newCanvas()
    if(!forceCanvas)renderer=gpuViewer(canvas,image)
    if(renderer){
      mode='gpu'
      canvas.addEventListener('webglcontextlost',()=>{
        if(!disposed&&mode==='gpu')usePhoto(true)
      },{once:true,signal:events.signal})
    }else{
      mode='canvas';renderer=canvasViewer(newCanvas(),image)
    }
    if(!renderer){failed();return}
    figure.dataset.renderer=mode;stage.setAttribute('aria-busy','false');status.hidden=true
    for(const control of Object.values(controls))control.disabled=false
    changed()
  }
  function failed(){
    stage.setAttribute('aria-busy','false');status.hidden=false;status.textContent='The photograph could not load. '
    const retry=element('button','campus-photo-retry','Try again');retry.type='button';retry.addEventListener('click',load,{once:true,signal:events.signal});status.append(retry)
  }
  function load(){
    const attempt=++networkAttempt
    status.hidden=false;status.textContent='Loading 360° photograph…';stage.setAttribute('aria-busy','true')
    function retrieve(cors){
      image=new Image();if(cors)image.crossOrigin='anonymous';image.decoding='async'
      image.onload=()=>{if(!disposed&&attempt===networkAttempt)usePhoto(!cors)}
      image.onerror=()=>{
        if(disposed||attempt!==networkAttempt)return
        let remote=false
        try{remote=new URL(url,document.baseURI).origin!==location.origin}catch{}
        if(cors&&remote)retrieve(false);else failed()
      }
      image.src=url
    }
    retrieve(true)
  }
  if(typeof ResizeObserver==='function'){observer=new ResizeObserver(request);observer.observe(stage)}
  else window.addEventListener('resize',request,options)
  function dispose(){
    if(disposed)return;disposed=true
    ++networkAttempt;events.abort();observer?.disconnect();points.clear()
    if(frame)cancelAnimationFrame(frame)
    if(image){image.onload=null;image.onerror=null;image.removeAttribute('src');image=null}
    renderer?.dispose();renderer=null;canvas=null;figure.remove()
    if(mounts.get(host)===dispose)mounts.delete(host)
  }
  mounts.set(host,dispose);load();return dispose
}
