import {squareWestIds as westWalls} from './square-west.js'
import {configureJefesRoomMaterial} from './el-jefes-light.js'
import {addJefesRoom,carveJefesShell,jefesMeasuredMesh} from './jefes-room-shell.js'
import {memorialHallTriangle, addMemorialHall} from './memorial-hall.js'
import { replacesEastRiverWall } from './river-east-audit.js'
import {addRosovskyHall} from './rosovsky-hall.js'
import {addNorthwest} from './northwest.js'
import {addBerenHall,berenWall,berenEdge} from './beren-hall.js'
import {drawScienceCenterMesh} from './science-center.js'
import {cutMatherFacade} from './mather-entry.js'
import {matherAccessories,matherShell,matherStairFootprints} from './mather-complex.js'
import {smithCourtInset,kirklandDormers} from './smith-court.js'
import {addLowellTerrace,lowellCourtLanding} from './lowell-terrace.js'
import {measuredRoofVertices} from './lidar-ridges.js'
import {makeYardBatch,createYardDetailDistance} from './yard-detail-distance.js'
import {iconYardFace} from './yard-icon-refinements.js'
import {westernYardFace} from './yard-west-refinements.js'
import {easternYardFace} from './eastern-yard.js'
import {prepareYardWalls} from './yard-survey-walls.js'
import {isBlythPorchWall} from './house-west-refinements.js'
import {yardPaneKey,configureStreetPane} from './street-glass.js'
import {roofPhotograph,contextRoof,dressRoofs} from './architectural-roofs.js'
import {widenerRoofRemainder} from './widener-roof.js'
import {johnHarvardMesh} from './john-harvard-statue.js'
import {createWindowDepth} from './window-depth.js'
import {dressFacade} from './facade-bays.js'
import {squareReplacement,squareLandmarkStyle} from './square-landmarks.js'
import {addYardClassic,addJohnstonGate,isYardClassic,classicSurface} from './yard-classics.js'
import {passages,passageOpen,dunsterSteps,dunsterLanding,leverettLanding} from './passages.js'
import {addKirklandLampoon,isKirkland} from './kirkland-lampoon.js'
import {corridorStyle} from './corridor-surfaces.js'
import {rebuiltStreetWall} from './rebuilt-street-walls.js'
import {isFoggWestWall} from './fogg-front.js'
import {drawStreetPhotoWall,drawStreetShopWall,streetFace,streetStyle,streetWallUV} from './street-architecture.js'
import {loadAsset} from './load-asset.js'
import {isDorm,dormWallProfile,drawDormWall,addDormDetails} from './yard-upgrades.js'
import {isYardInstitution} from './yard-institutions.js'

// Cambridge geometry supplies the building dimensions. Distinctive architectural
// details sit in the same metre-based coordinate system as the street network.
const textureRoot = new URL('../assets/textures/', import.meta.url)
const assetRoot = new URL('../assets/', import.meta.url)
const TAU = Math.PI * 2
const average = a => a.reduce((total, item) => total + item, 0) / a.length
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

function hash(value) {
  let h = 2166136261
  for (const char of String(value)) h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  return h >>> 0
}

function look(building) {
  const name = (building.name || '').toLowerCase()
  const seed = hash(building.id || name || building.ring[0].join(','))
  const style = {
    facade: 'facade-brick', wall: 'brick', wallColor: 0xffffff, roofColor: 0xf5f0e8,
    slate: true, bay: 3.12, floor: 3.5, trim: 0xd1c7af, base: 0xb1a69a, seed,
    classic: !!name, high: false, landmark: '', name
  }
  if (/university hall/.test(name)) Object.assign(style, {facade:'facade-granite',wall:'stone',bay:3.7,floor:4.25,landmark:'university'})
  else if (/widener/.test(name)) Object.assign(style, {facade:'facade-wide',bay:4.4,floor:4.9,landmark:'widener',slate:false})
  else if (/memorial church/.test(name)) Object.assign(style, {facade:'brick',bay:4.4,floor:6,landmark:'church'})
  else if (/sever hall/.test(name)) Object.assign(style, {facade:'facade-roman',bay:4.65,floor:4.05,landmark:'sever',roofColor:0xeb9579,trim:0x9b6e5b})
  else if (/memorial hall|sanders theat|annenberg/.test(name)) Object.assign(style, {facade:'facade-roman',bay:4.6,floor:4.6,roofColor:0xe8b69e,trim:0xa57863,landmark:'memorialHall'})
  else if (/lowell house|eliot house|dunster house/.test(name)) Object.assign(style, {landmark:name.includes('lowell')?'lowell':name.includes('dunster')?'dunster':'eliot'})
  else if (/apthorp|hicks house|blyth|wadsworth/.test(name)) Object.assign(style,{facade:'facade-clapboard',wall:'stone',trim:0xf1ead6,bay:2.95,floor:3.25})
  else if (building.id==='513-4') Object.assign(style, {facade:'facade-concrete',wall:'stone',slate:false,classic:false,bay:3.65,floor:3.05,landmark:'mather',trim:0xa6a08e})
  else if (building.id==='513-3'||/mather hall, quincy/.test(name)) Object.assign(style,{facade:'facade-ribbon',slate:false,classic:false,bay:3.6,floor:3.2})
  else if (/leverett.*tower|tower.*leverett|f-?tower|g-?tower/.test(name)) Object.assign(style,{facade:'facade-grid',wall:'stone',slate:false,classic:false,bay:3.45,floor:3.05,landmark:'leverettTower'})
  else if (building.id==='266-18') Object.assign(style,{facade:'concrete',wall:'concrete',slate:false,classic:false})
  else if (/currier house/.test(name)) Object.assign(style,{facade:'brick',wall:'brick',slate:false,classic:false})
  else if (/cabot house/.test(name)) Object.assign(style,{facade:'facade-brick',wall:'brick',bay:3.1,floor:3.32})
  else if (/new quincy|quincy.*new|dewolfe|de wolfe|smith campus|holyoke center|holyoke centre|pusey|lamont|cabot science|science center|science centre|carpenter|fogg|art museum|canaday|crimson apartments|leverett.*library|quincy.*(library|commons)|littauer/.test(name)) Object.assign(style,{facade:/quincy|dewolfe|de wolfe|lamont|canaday/.test(name)?'facade-ribbon':'facade-grid',slate:false,classic:false,bay:3.8,floor:3.4,trim:0xbdb4a3})
  else if (/gore hall|gore.*winthrop|winthrop|standish/.test(name)) Object.assign(style,{landmark:/gore/.test(name)?'gore':'winthrop',bay:3.4})
  else if (/adams|randolph|westmorly|claverly/.test(name)) Object.assign(style,{facade:'facade-wide',base:0xc7b9a5,bay:3.9,landmark:'adams'})
  else if (/harvard hall|massachusetts hall|weld hall|matthews hall/.test(name)) Object.assign(style,{facade:'facade-dark',landmark:name.includes('massachusetts')?'massHall':'oldYard',floor:3.25})
  else if (/boylston hall/.test(name)) Object.assign(style,{facade:'facade-granite',wall:'stone',bay:3.4,landmark:'boylston',trim:0xb9b9aa})
  else if (/grays hall/.test(name)) Object.assign(style,{facade:'facade-wide',wallColor:0xffe1d5,landmark:'adams',bay:3.55})
  else if (/houghton|grays hall|grays'|grays’|thayer|hollis|stoughton|hollis|wigglesworth|holworthy|lionel|mower|straus|kirkland|mc.?kinlock|leverett|stone hall|quincy/.test(name)) Object.assign(style,{facade:seed%2?'facade-dark':'facade-brick',landmark:'georgian'})
  if(matherAccessories.has(building.id)){
    const material='../east-house-details/board-concrete'
    return {...style,facade:material,wall:material,wallColor:0xe2ddd0,slate:false,classic:false}
  }
  if (!name) {
    style.facade = ['facade-brick','facade-wide','facade-dark','facade-brick','facade-granite'][seed%5]
    style.bay = 3+(seed%24)/32
    if ((building.eave || building.height) > 25) Object.assign(style,{facade:'facade-grid',slate:false,classic:false})
  }
  return style
}

// Canvas-free material loading also lets low-powered clients use the same
// pregenerated, mipmapped textures as the desktop renderer.
function makeBuilder(T, scene, repeatBlocks) {
  const loader = new T.TextureLoader()
  const windowDepth=createWindowDepth(T,scene)
  const registerYardDetail=createYardDetailDistance(T,scene),yardBatches=new Map()
  let yardTrimZone='',yardSurfaceZone='',yardLayer='always'
  let measuredId=null,windowPanel=null
  const materials = new Map()
  const batches = new Map()
  const colors = new Map()
  const group = new T.Group()
  group.name = 'Campus architecture'
  let zone = ''
  function getMaterial(key) {
    if (materials.has(key)) return materials.get(key)
    const yardGlass=key.startsWith('yard-pane|')?key.split('|'):null
    const surface=key==='science-clear'||key==='jefes-room'?'solid':yardGlass?yardGlass[3]:key
    const data = {vertexColors:true, side:T.DoubleSide}
    if (key==='science-sunshade')data.alphaTest=.46
    if (key === 'street-fronts') Object.assign(data, {transparent:true, depthWrite:false})
    if (surface !== 'solid') {
      const roof=key.match(/^roof-photo-(\d+)$/)
      const texture = loader.load(roof?new URL('roofs/campus-'+roof[1]+'.webp',assetRoot).href:key==='aerial'?new URL('roofs/context.webp',assetRoot).href:surface.endsWith('.webp')?surface:new URL(surface + '.webp',textureRoot).href)
      texture.wrapS = texture.wrapT = key==='aerial'?T.ClampToEdgeWrapping:T.RepeatWrapping
      texture.colorSpace = T.SRGBColorSpace
      texture.anisotropy = 4
      data.map = texture
    }
    const material = windowDepth.material(key,new T.MeshLambertMaterial(data))
    dressFacade(T,key,material)
    if(key==='aerial'||key.startsWith('roof-photo-'))dressRoofs(material,getMaterial('slate').map)
    if(key==='jefes-room')configureJefesRoomMaterial(material)
    if(key==='science-clear')configureStreetPane(T,scene,material,'new-yard',true)
    if(yardGlass)configureStreetPane(T,scene,material,yardGlass[1],false,yardGlass[2]==='lit',yardGlass[3])
    materials.set(key,material)
    return material
  }
  function select(point) { zone = Math.floor(point[0] / 210) + ',' + Math.floor(point[1] / 210) }
  function tint(color){
    let rgb=colors.get(color)
    if(!rgb){rgb=new T.Color(color);colors.set(color,rgb)}
    return rgb
  }
  function yardGeometry(mat,col,points,coords){
    // Localize the dense solid trim. A pane or inscription is typically only
    // two triangles. Batching those sparse materials across a wider area
    // avoids a draw call for every texture on every little group of walls.
    const id=(mat==='solid'?yardTrimZone:yardSurfaceZone)+'/'+mat
    let group=yardBatches.get(id)
    if(!group){group={mat,batch:makeYardBatch(mat)};yardBatches.set(id,group)}
    group.batch.add(yardLayer,tint(col),points,coords)
  }
  function yardFace(_face,paint){
    // Only the new detail changes batches. Legacy compensated wall UV and
    // window-depth vertex runs retain their original buffer indices.
    // A building's own bounding box lets the renderer discard its entire
    // hidden courtyard or distant gable while an opposite neighbor is in view.
    yardTrimZone='yard/trim/'+measuredId
    yardSurfaceZone='yard/surfaces/'+zone
    try{paint()}finally{yardTrimZone=''}
  }
  function yardTrim(level,paint){
    const previous=yardLayer;yardLayer=level
    try{paint()}finally{yardLayer=previous}
  }
  function tri(mat, color, a,b,c, uvA=[0,0],uvB=[1,0],uvC=[0,1]) {
    if(measuredId==='513-3'){
      const pieces=cutMatherFacade([a,b,c],[uvA,uvB,uvC])
      if(pieces){for(const [pts,uv] of pieces)storeTriangle(mat,color,...pts,...uv);return}
    }
    storeTriangle(mat,color,a,b,c,uvA,uvB,uvC)
  }
  function storeTriangle(mat,color,a,b,c,uvA,uvB,uvC){
    if(yardTrimZone){yardGeometry(mat,color,[a,b,c],[uvA,uvB,uvC]);return}
    const id=zone+'/'+mat
    let bucket=batches.get(id)
    if (!bucket) {
      bucket={position:[],color:[],uv:[],mat}
      batches.set(id,bucket)
    }
    const vertex=bucket.position.length/3
    if(measuredId && windowDepth.supports(mat,measuredId)){
      const runs=bucket.windowRuns??=[],last=runs[runs.length-1]
      if(last&&last[0]===measuredId&&last[2]===vertex)last[2]+=3
      else runs.push([measuredId,vertex,vertex+3])
    }
    if(windowPanel)windowPanel.backup.push({bucket,off:vertex})
    const rgb=tint(color)
    bucket.position.push(...a,...b,...c)
    bucket.uv.push(...uvA,...uvB,...uvC)
    for(let i=0;i<3;i++) bucket.color.push(rgb.r,rgb.g,rgb.b)
  }
  function quad(mat,color,a,b,c,d,u0=[0,0],u1=[1,0],u2=[1,1],u3=[0,1]) {
    if(yardTrimZone){yardGeometry(mat,color,[a,b,c,d],[u0,u1,u2,u3]);return}
    tri(mat,color,a,b,d,u0,u1,u3)
    tri(mat,color,b,c,d,u1,u2,u3)
  }
  function finish() {
    for (const [id,b] of batches) {
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(b.position,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
      geometry.setAttribute('color',new T.Float32BufferAttribute(b.color,3))
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      const mesh=new T.Mesh(geometry,getMaterial(b.mat))
      b.finalMesh=mesh
      windowDepth.source(mesh,b.mat,b.windowRuns,repeatBlocks)
      mesh.name=id
      mesh.castShadow=true
      mesh.receiveShadow=true
      group.add(mesh)
      // Release boxed arrays as soon as the GPU buffer has been prepared.
      b.position=b.color=b.uv=null
    }
    for(const [id,{mat,batch}] of yardBatches){
      const result=batch.finish(T),mesh=new T.Mesh(result.geometry,getMaterial(mat))
      mesh.name=id;mesh.castShadow=mesh.receiveShadow=true
      registerYardDetail(mesh,result);group.add(mesh)
    }
    yardBatches.clear()
    windowDepth.ready()
    scene.add(group)
    return group
  }
  function opening(id,f,u,y,w,h,type,paint){
    const record={id,f,u,y,w,h,type,backup:[]}
    windowPanel=record
    try{paint()}finally{windowPanel=null}
    windowDepth.explicit.push(record)
  }
  return {select,tri,quad,finish,opening,registerYardDetail,yardFace,yardTrim,yardPane:yardPaneKey,measure:id=>{measuredId=id}}
}

function frameAt(x,z,tx,tz,nx,nz) {
  return {x,z,tx,tz,nx,nz,p:(u,y,v=0)=>[x+tx*u+nx*v,y,z+tz*u+nz*v]}
}

function outwardEdges(ring,hole=false) {
  let area=0
  for (let i=0;i<ring.length;i++) {
    const a=ring[i], b=ring[(i+1)%ring.length]
    area+=a[0]*b[1]-b[0]*a[1]
  }
  const sign=(area>0?1:-1)*(hole?-1:1)
  return ring.flatMap((a,i)=>{
    const b=ring[(i+1)%ring.length],len=length(a,b)
    if(len<.05)return []
    const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len
    return [{...frameAt((a[0]+b[0])/2,(a[1]+b[1])/2,tx,tz,tz*sign,-tx*sign),len}]
  })
}

function box(B,f,u,y,v,w,h,d,color,mat='solid') {
  const l=u-w/2,r=u+w/2,back=v-d/2,front=v+d/2
  const corners=(az)=>[f.p(l,y,az),f.p(r,y,az),f.p(r,y+h,az),f.p(l,y+h,az)]
  const a=corners(front),b=corners(back)
  const paint=(q,W,H)=>B.quad(mat,color,...q,[0,0],[W/10,0],[W/10,H/10],[0,H/10])
  paint(a,w,h);paint([b[1],b[0],b[3],b[2]],w,h)
  paint([b[0],a[0],a[3],b[3]],d,h);paint([a[1],b[1],b[2],a[2]],d,h)
  paint([a[3],a[2],b[2],b[3]],w,d)
  if(y>.01) paint([b[0],b[1],a[1],a[0]],w,d)
}

function round(B,f,u,y,v,bottom,top,height,color,sides=16) {
  const points=(r,h)=>Array.from({length:sides},(_,i)=>f.p(u+Math.cos(i*TAU/sides)*r,y+h,v+Math.sin(i*TAU/sides)*r))
  const lo=points(bottom,0),hi=points(top,height)
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    B.quad('solid',color,lo[i],lo[j],hi[j],hi[i])
    if(top>.015)B.tri('solid',color,hi[i],hi[j],f.p(u,y+height,v))
  }
}

function panel(B,f,u,y,v,w,h,texture,color=0xffffff) {
  B.quad(texture,color,f.p(u-w/2,y,v),f.p(u+w/2,y,v),f.p(u+w/2,y+h,v),f.p(u-w/2,y+h,v))
}

function roofFace(B,f,u,y,v,width,rise,depth,color) {
  for (const vFace of [v-depth/2, v+depth/2])
    B.tri('solid',color,f.p(u-width/2,y,vFace),f.p(u+width/2,y,vFace),f.p(u,y+rise,vFace))
  for(const side of [-1,1])
    B.quad('solid',color,f.p(u+side*width/2,y,v-depth/2),f.p(u+side*width/2,y,v+depth/2),f.p(u,y+rise,v+depth/2),f.p(u,y+rise,v-depth/2))
}

function entry(B,f,shift,ground,v,scale=1,ornate=true) {
  const w=2.1*scale,h=3.25*scale
  box(B,f,shift,ground,v,w+.48*scale,h+.09,.33*scale,0xc5b99e)
  panel(B,f,shift,ground+.02,v+.2*scale,w,h,'door')
  if(ornate){
    box(B,f,shift,ground+h+.09,v,w+.78*scale,.18*scale,.52*scale,0xd6ccb9)
    roofFace(B,f,shift,ground+h+.26*scale,v,w+1.05*scale,.54*scale,.61*scale,0xd6ccb9)
  }
  box(B,f,shift,ground+.01,v+.4*scale,w+.42*scale,.13*scale,.82*scale,0xb4aea2)
}

function column(B,f,u,v,y,height,r,corinthian=false) {
  const cream=0xdcd4c1,shadow=0xc3b9a6
  box(B,f,u,y,v,r*2.55,.19,r*2.55,shadow)
  round(B,f,u,y+.17,v,r*1.24,r*1.26,.18,cream)
  round(B,f,u,y+.33,v,r*1.24,r*1.03,.23,cream)
  round(B,f,u,y+.54,v,r,r*.82,height-1.08,cream,20)
  round(B,f,u,y+height-.58,v,r*.87,r*1.19,.36,cream)
  if(corinthian){
    for(let i=0;i<8;i++){
      const a=TAU*i/8
      round(B,f,u+Math.cos(a)*r*.94,y+height-.4,v+Math.sin(a)*r*.94,r*.26,r*.20,.23,shadow,6)
    }
  }
  box(B,f,u,y+height-.20,v,r*2.52,.20,r*2.52,cream)
}

function terrace(B,f,width,depth,height,steps,inner,sideCheeks=false) {
  const tread=depth/steps
  for(let i=0;i<steps;i++){
    const l=inner+(steps-i-1)*tread
    box(B,f,0,0,l+tread/2,width,height*(i+1)/steps,tread+.018,i%3===0?0xcbc5b9:0xd1c9bc)
  }
  if(sideCheeks){
    for(const x of [-width/2-.52,width/2+.52]){
      for(let i=0;i<steps;i+=2){
        const l=inner+(steps-i-2)*tread
        box(B,f,x,0,l+tread,1.1,height*(i+2)/steps+.53,tread*2+.03,0xc5baaa)
      }
    }
  }
}

function facadeDirection(building,nx,nz) {
  const e=outwardEdges(building.ring)
  const candidates=e.filter(v=>v.nx*nx+v.nz*nz>.76)
  const winner=(candidates.length?candidates:e).sort((a,b)=>b.len-a.len)[0]
  if(!winner)return null
  return frameAt(winner.x,winner.z,winner.tx,winner.tz,winner.nx,winner.nz)
}

function findFront(building, nx,nz) {
  const f=facadeDirection(building,nx,nz)
  if(!f)return null
  const along=building.ring.map(p=>p[0]*f.tx+p[1]*f.tz)
  const out=building.ring.map(p=>p[0]*f.nx+p[1]*f.nz)
  const min=Math.min(...along),max=Math.max(...along),v=Math.max(...out)
  const u=(min+max)/2
  return {...frameAt(u*f.tx+v*f.nx,u*f.tz+v*f.nz,f.tx,f.tz,f.nx,f.nz),width:max-min}
}

function readMesh(data, record) {
  return data.subarray(record.start*3,(record.start+record.count)*3)
}

function summit(mesh) {
  let top=-Infinity
  for(let j=1;j<mesh.length;j+=3)top=Math.max(top,mesh[j])
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
  for(let j=0;j<mesh.length;j+=3)if(mesh[j+1]>top-.45){
    west=Math.min(west,mesh[j]);east=Math.max(east,mesh[j])
    north=Math.min(north,mesh[j+2]);south=Math.max(south,mesh[j+2])
  }
  return Number.isFinite(west)?[(west+east)/2,(north+south)/2,top]:null
}

function passageFor(id) {
  const route=passages[id]
  if(!route)return null
  const {court:a,street:b,len,nx,nz,radius,spring,ceiling}=route
  const f=frameAt((a[0]+b[0])/2,(a[1]+b[1])/2,-nz,nx,nx,nz)
  const local=p=>[(p[0]-f.x)*f.tx+(p[2]-f.z)*f.tz,p[1],(p[0]-f.x)*nx+(p[2]-f.z)*nz]
  const planes=[[0,0,1,len/2+2.0],[0,0,-1,len/2+2.0],[1,0,0,radius],[-1,0,0,radius]]
  if(ceiling)planes.push([0,1,0,ceiling])
  else for(let i=0;i<10;i++) {
    const angle=(i+.5)*Math.PI/10, c=Math.cos(angle),s=Math.sin(angle)
    planes.push([c,s,0,radius*Math.cos(Math.PI/20)+spring*s])
  }
  return {id,f,len,radius,spring,ceiling,local,planes}
}

// Subtract an arched prism from the original wall triangles, preserving all
// exterior wall surfaces outside the opening. Input and output retain winding.
function carvePassage(points,passage) {
  if(points.every(p=>p[1]>4.0))return [points]
  const local=points.map(passage.local)
  if(passage.planes.some(([a,b,c,d])=>local.every(p=>a*p[0]+b*p[1]+c*p[2]>d)))return [points]
  let remaining=points
  const exterior=[]
  for(const [a,b,c,d] of passage.planes){
    const retained=[],removed=[]
    for(let i=0;i<remaining.length;i++){
      const p=remaining[i],q=remaining[(i+1)%remaining.length],lp=passage.local(p),lq=passage.local(q)
      const n=a*lp[0]+b*lp[1]+c*lp[2]-d,m=a*lq[0]+b*lq[1]+c*lq[2]-d
      ;(n>0?removed:retained).push(p)
      if((n>0)!==(m>0)){
        const t=n/(n-m),v=p.map((x,k)=>x+t*(q[k]-x))
        retained.push(v);removed.push(v)
      }
    }
    if(removed.length>=3)exterior.push(removed)
    remaining=retained
    if(remaining.length<3)break
  }
  return exterior
}

function vault(B,pass) {
  const {f,len,radius:r,spring}=pass, depth=len/2+.12
  // The Smith Court navigation endpoints are out on the walk. Stop the
  // lining at the actual brickwork, preserving the walking floor below.
  const court=-depth+(smithCourtInset[pass.id]||0)
  const side=(u,h,v)=>f.p(u,h,v)
  const shape=[[-r,0]]
  if(pass.ceiling)shape.push([-r,pass.ceiling],[r,pass.ceiling])
  else{
    shape.push([-r,spring])
    for(let i=1;i<=10;i++){const a=Math.PI*(1-i/10);shape.push([Math.cos(a)*r,spring+Math.sin(a)*r])}
  }
  shape.push([r,0])
  for(let j=1;j<shape.length;j++){
    const [u,y]=shape[j-1],[u2,y2]=shape[j]
    B.quad(pass.ceiling?'stone':'brick',pass.ceiling?0xbcb6a6:0xaaa39a,side(u,y,court),side(u2,y2,court),side(u2,y2,depth),side(u,y,depth),[0,0],[.22,0],[.22,len/9],[0,len/9])
  }
  if(pass.id==='437-1'){
    // The passage comes up gently from Smith Court to the head of the
    // Dunster steps. Their highest tread reaches 0.375 m above the street.
    const landing=dunsterLanding, street=len/2, tread=street+dunsterSteps.topCenter
    B.quad('stone',0xaaa49c,side(-r,0,-depth),side(r,0,-depth),side(r,landing,street),side(-r,landing,street))
    B.quad('stone',0xaaa49c,side(-r,landing,street),side(r,landing,street),side(r,landing,tread),side(-r,landing,tread))
  }else if(pass.id==='424-3'){
    addLowellTerrace(B)
    // The under-arch space has no airborne ground returns. Join its measured
    // courtyard height to the existing play surface at the opposite mouth.
    B.quad('stone',0xb6b09f,side(-r,lowellCourtLanding,-depth),side(r,lowellCourtLanding,-depth),side(r,.035,depth),side(-r,.035,depth))
  }else if(pass.id==='498-3'){
    // The raised library's east landing meets the five exterior treads.
    // A walkable deck under the bookstacks joins it to the lower west court.
    B.quad('stone',0xb6b09f,side(-r,0,-depth),side(r,0,-depth),side(r,leverettLanding,len/2),side(-r,leverettLanding,len/2))
  }else{
    B.quad('stone',0xaaa49c,side(-r,.035,-depth),side(r,.035,-depth),side(r,.035,depth),side(-r,.035,depth))
  }
}

// Photographed rooftop stages replace the coarse survey tower shells on these three Houses.
const houseBelfries = {
  '206-10': [-632.90, -1218.90, 17.14, 4.6],
  '424-3': [-100.59, -14.31, 24.92, 8.1],
  '513-1': [86.91, 254.68, 22.31, 8.8]
}

// Keep the measured roofs and wall planes underneath the individually
// built bays, columns and shopfronts. Suppress the old window atlas here.
const churchWalls=new Set(['408-5','439-6','439-5','439-1'])
const modeledFronts=new Set([...churchWalls,...westWalls,'357-5'])
function pushMeasured(B,values,s,model,center,bounds) {
  const yardWall=model.id.startsWith('318-')?prepareYardWalls(model,values,(b,f)=>easternYardFace(b,f)||westernYardFace(b,f)||iconYardFace(b,f)):null
  const eave=model.eave||model.height||15
  const belfry=houseBelfries[model.id]
  const dormerFaces=(model.id==='437-1'||model.id==='437-3')?kirklandDormers(B,{box,panel},values):null
  const harvardCupola=model.id==='318-14'
  const residence=yardWall?null:dormWallProfile(model)
  const floors=Math.max(1,Math.round((eave-.7)/s.floor))
  const floor=s.streetFloor || clamp((eave-.7)/floors,s.floor*.88,s.floor*1.15)
  const windowShift=(s.seed%4)*.25
  const cuts=[passageFor(model.id),model.id==='437-1'?passageFor('437-jfk'):null].filter(Boolean)
  const special=s.landmark==='widener'?significantFront(model,0,-1,32,50):
    s.landmark==='church'?significantFront(model,0,1,14,18):null
  for(let j=0;j<values.length;j+=9){
    const a=[values[j],values[j+1],values[j+2]]
    const b=[values[j+3],values[j+4],values[j+5]]
    const c=[values[j+6],values[j+7],values[j+8]]
    if(s.smithWallCut?.(a,b,c))continue
    if(model.id==='266-20'){memorialHallTriangle(B,a,b,c);continue}
    if(model.id==='318-24'){
      const remainder=widenerRoofRemainder(a,b,c)
      if(remainder){
        for(const triangle of remainder){
          const photo=roofPhotograph(model,...triangle)
          B.tri(photo.material,0xffffff,...triangle,...photo.uv)
        }
        continue
      }
    }
    // Fly Club's four-column portico is open below its entablature.
    if(model.id==='424-5' && Math.min(a[1],b[1],c[1])<1 && [a,b,c].every(p=>{
      const x=p[0]+75,z=p[2]+59.988,u=x*-.428+z*.904,v=x*-.904-z*.428
      return Math.abs(u)<2.82&&v>=-2.52&&v<=.15
    }))continue
    // The survey closes Gund Hall's column-supported overhang with two wall faces.
    // Its recessed glass wall, concrete bands and columns are drawn separately.
    if(model.id==='299-6' && [a,b,c].every(p=>Math.abs((p[0]-234.2)*-.98792+(p[2]+547.5)*-.15491-.59)<.17))continue
    // Piano's Prescott Street envelope sets the glazed ground floor behind the cedar screen.
    if(model.id==='333-1' && [a,b,c].every(p=>p[1]<20.15 &&
      Math.abs((p[0]-210.1)*-.981+(p[2]+354.1)*-.192+56.45)<.36))continue
    if(harvardCupola && [a,b,c].every(p=>p[1]>14.20 && Math.hypot(p[0]+98.02,p[2]+430.28)<2.6))continue
    if(belfry && [a,b,c].every(p=>p[1]>=belfry[2] &&
      Math.hypot(p[0]-belfry[0],p[2]-belfry[1])<belfry[3]))continue
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
    const horizontal=Math.hypot(nx,nz),mag=Math.hypot(horizontal,ny)
    if(mag<.0001 || Math.max(a[1],b[1],c[1])<.16)continue
    const slope=Math.abs(ny)/mag
    // The city's LOD mesh closes the otherwise open porticoes with wall
    // polygons. Their columns, recessed entrance walls and stairs are modeled below.
    if(special && slope<.1){
      const q=[a,b,c].map(p=>(p[0]-special.x)*special.nx+(p[2]-special.z)*special.nz)
      const front=s.landmark==='widener'
      if(Math.min(...q)>(front?-.28:-1.65) && Math.max(...q)<.75)continue
      if(!front && Math.max(...q)>-1.5 && Math.min(...q)>-11.6 && Math.max(a[1],b[1],c[1])<=13.7)continue
    }
    // The square stages are modeled with open arches in memorial-church.js.
    // Keep the city's 16 actual spire facets intact above the belfry roof.
    if(s.landmark==='church' && Math.min(a[1],b[1],c[1])>29.1){
      if(Math.max(a[1],b[1],c[1])>56)B.tri('solid',0xf7f6ed,a,b,c)
      continue
    }
    if(slope>.34){
      const surveyed=roofPhotograph(model,a,b,c)
      if(surveyed){
        B.tri(surveyed.material,0xffffff,a,b,c,...surveyed.uv)
        continue
      }
      if(!s.landmark && Math.max(a[1],b[1],c[1])>2.4) {
        contextRoof(B,bounds,a,b,c)
        continue
      }
      const slate=s.slate && (slope<.997 || /sever|georgian|oldYard|massHall/.test(s.landmark))
      const roof=v=>[(v[0]-center[0])*.18,(v[2]-center[1])*.18+v[1]*.095]
      B.tri(slate?'slate':'solid',slate?s.roofColor:(s.slate?0x666766:0x797873),a,b,c,roof(a),roof(b),roof(c))
      continue
    }
    // Northwest retains the registered roof triangles. Its new curtain wall
    // replaces only the municipal wall planes, including the recessed atrium.
    if(model.id==='241-65')continue
    if(churchWalls.has(model.id)||westWalls.has(model.id)){
      const west=westWalls.has(model.id),gothic=model.id==='408-5'
      const uv=p=>[(p[0]*nz-p[2]*nx)/((west?4:5.25)*horizontal),p[1]/(west?4:4.4)]
      B.tri(west?'brick':gothic?'stone':'kirk-masonry',west?0xffefe4:gothic?0x938f8a:0xe0bbab,a,b,c,uv(a),uv(b),uv(c))
      continue
    }
    const matherSurface=matherShell(model.id,a,b,c)
    if(matherSurface){
      const [w,h]=matherSurface.repeat
      const uv=p=>[(p[0]*nz-p[2]*nx)/(horizontal*w),p[1]/h]
      B.tri(matherSurface.material,matherSurface.tint,a,b,c,uv(a),uv(b),uv(c))
      continue
    }
    if(model.id==='395-5'&&Math.min(a[1],b[1],c[1])>12&&Math.max(a[1],b[1],c[1])>15){
      const along=p=>(p[0]*nz-p[2]*nx)/horizontal
      B.tri('kirk-masonry',0xe2c6b3,a,b,c,...[a,b,c].map(p=>[along(p)/5.6,p[1]/4.9]))
      continue
    }
    if(model.id==='437-10'&&berenWall(a,b,c))continue
    const streetTriangle=[a,b,c]
    if(model.id==='437-7'&&isBlythPorchWall(a,b,c))continue
    const gateCut=cuts.length&&(model.id==='318-32'||model.id==='318-36')?carvePassage(streetTriangle,cuts[0]):null
    if(yardWall?.(B,j,gateCut))continue
    if(rebuiltStreetWall(model.id,streetTriangle)||(model.id==='333-1'&&isFoggWestWall(streetTriangle)))continue
    if(drawStreetPhotoWall(B,model.id,streetTriangle,s))continue
    if ((model.id==='438-1'||model.id==='438-6'||model.id==='498-2'||model.id==='498-6') && replacesEastRiverWall(model.id,streetTriangle)) continue
    if(model.id==='438-1'||model.id==='438-6'){
      // Small gable returns, flues, dormer cheeks and equipment housings
      // retain the survey shell. Repeating a window photograph here puts
      // phantom dormitory floors on the penthouse and Qube connections.
      const modern=model.id==='438-1'
      const uv=p=>[(p[0]*nz-p[2]*nx)/(5.6*horizontal),p[1]/4.9]
      B.tri(modern?'stone':'kirk-masonry',modern?0xe0d7cb:0xfff5f0,a,b,c,uv(a),uv(b),uv(c))
      continue
    }
    // Leverett's serrated rooftop screens enclose mechanical fans. The pale
    // folded faces have no apartment sash above the occupied floors.
    if((model.id==='498-2'||model.id==='498-6')&&Math.min(a[1],b[1],c[1])>=31){
      B.tri('solid',0xbcbab2,a,b,c)
      continue
    }
    // Opposing triangle windings must agree on a common along-wall axis.
    let tx=-nz/horizontal,tz=nx/horizontal
    if((Math.abs(tx)>.72 && tx<0)||(Math.abs(tx)<=.72 && tz<0)){tx=-tx;tz=-tz}
    const upper=Math.min(a[1],b[1],c[1])>eave+.55
    const span=Math.max(Math.abs(dx*tx+dz*tz),Math.abs(ex*tx+ez*tz),Math.abs((dx-ex)*tx+(dz-ez)*tz))
    const tiny=span<1.15
    const smallRooftop=s.classic && Math.min(a[1],b[1],c[1])>eave*.72 && span<3.0
    const highY=Math.max(a[1],b[1],c[1]),lowY=Math.min(a[1],b[1],c[1])
    if(dormerFaces?.has(j)){
      B.tri('solid',dormerFaces.get(j),a,b,c)
      continue
    }
    if(smallRooftop && span>1.12 && span<2.55 && highY-lowY>1.25 && highY-lowY<2.48 && highY<eave+2.6){
      const along=p=>p[0]*tx+p[2]*tz,min=Math.min(along(a),along(b),along(c))
      const uv=p=>[(along(p)-min)/span,(p[1]-lowY)/(highY-lowY)]
      B.tri('dormer',0xffffff,a,b,c,uv(a),uv(b),uv(c))
      continue
    }
    const low=Math.min(a[1],b[1],c[1])
    // Tiny returns and chimney shafts outside the authored elevations use plain
    // masonry. Projecting a whole elevation across one side of a stack creates
    // a miniature row of windows that appears to slide around the roof.
    if(yardWall){
      const stone=model.id==='318-16'||model.id==='318-29'
      const uv=p=>[(p[0]*tx+p[2]*tz)/(stone?4.1:5.6),p[1]/(stone?2.7:4.9)]
      B.tri(stone?'stone':'kirk-masonry',stone?s.wallColor:0xefe3dc,a,b,c,uv(a),uv(b),uv(c))
      continue
    }
    if(residence && span>1.38 && low<residence.height-.22 && !smallRooftop) {
      for(const poly of gateCut||[streetTriangle])for(let k=1;k+1<poly.length;k++)drawDormWall(B,residence,[poly[0],poly[k],poly[k+1]],tx,tz)
      continue
    }
    const textured=!upper&&!tiny&&!smallRooftop&&s.facade.startsWith('facade-')
    const frontageUV=textured && streetWallUV(s,a,tx,tz)
    if (frontageUV && drawStreetShopWall(B,s,[a,b,c],frontageUV))continue
    const uv=frontageUV || (textured?p=>[((p[0]-center[0])*tx+(p[2]-center[1])*tz)/(s.bay*4)+windowShift,(p[1]-.57)/(floor*4)]:
      p=>[((p[0]-center[0])*tx+(p[2]-center[1])*tz)/(s.landmark==='kirkland'?5.6:11),p[1]/(s.landmark==='kirkland'?4.9:9)])
    const bottom=Math.min(a[1],b[1],c[1])
    const paintedRoof=(model.id==='424-3'&&bottom>33.4)||(model.id==='513-1'&&bottom>27.9)
    const material=paintedRoof?'solid':textured?s.facade:s.wall
    const color=paintedRoof?0xe0d8cb:!textured&&s.plainColor?s.plainColor:s.wallColor
    if(cuts.length){
      let polygons=[[a,b,c]]
      for(const cut of cuts)polygons=polygons.flatMap(p=>carvePassage(p,cut))
      for(const polygon of polygons) for(let k=1;k<polygon.length-1;k++){
        const p=polygon[0],q=polygon[k],r=polygon[k+1]
        B.tri(material,color,p,q,r,uv(p),uv(q),uv(r))
      }
    } else B.tri(material,color,a,b,c,uv(a),uv(b),uv(c))
  }
}

function simpleWalls(T,B,b,s,bounds) {
  const rings=[b.ring,...(b.holes||[])]
  const wallHeight=b.eave || b.height || 12
  for(const [index,ring] of rings.entries()) for(const f of outwardEdges(ring,index>0)){
    const bays=Math.max(1,Math.round(f.len/s.bay))
    const floors=Math.max(1,Math.round((wallHeight-.55)/s.floor))
    const tiling=s.facade.startsWith('facade-')
    const U=tiling?bays/4:f.len/11,V=tiling?floors/4:wallHeight/9
    const phase=tiling?(s.seed%4)*.25:0
    const wall=[f.p(-f.len/2,0),f.p(f.len/2,0),f.p(f.len/2,wallHeight),f.p(-f.len/2,wallHeight)]
    if(rebuiltStreetWall(b.id,wall)||(b.id==='333-1'&&isFoggWestWall(wall)))continue
    if(b.id==='376-1'){
      const uv=p=>[phase+((p[0]-wall[0][0])*f.tx+(p[2]-wall[0][2])*f.tz)*U/f.len,p[1]*V/wallHeight]
      for(const part of carveJefesShell(T,wall,true))for(let k=1;k+1<part.length;k++){
        const tri=[part[0],part[k],part[k+1]]
        B.tri(s.facade,s.wallColor,...tri,...tri.map(uv))
      }
      continue
    }
    B.quad(s.facade,s.wallColor,...wall,[phase,0],[phase+U,0],[phase+U,V],[phase,V])
  }
  const shape=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
  const triangles=T.ShapeUtils.triangulateShape(shape[0],shape.slice(1))
  const verts=shape.flat()
  for(const [a,b,c] of triangles){
    const points=[a,b,c].reverse().map(i=>[verts[i].x,wallHeight,verts[i].y])
    if(bounds && !s.landmark)contextRoof(B,bounds,...points)
    else B.tri(s.slate?'slate':'solid',s.slate?s.roofColor:0x77766f,...points,...points.map(p=>[p[0]/7,p[2]/7]))
  }
}

function significantFront(b,north,south,minLength,maxLength) {
  const edges=outwardEdges(b.ring).filter(e=>e.nx*north+e.nz*south>.86 && e.len>minLength && e.len<maxLength)
  if(!edges.length)return findFront(b,north,south)
  edges.sort((a,b)=>(b.x*north+b.z*south)-(a.x*north+a.z*south))
  return edges[0]
}

function widener(B,b) {
  const f=significantFront(b,0,-1,32,50)
  if(!f)return
  const width=40.8, level=4.78, capital=19.1
  terrace(B,f,width,10.65,level,26,1.6,true)
  box(B,f,0,0,.3,width,level,3.25,0xb9ac98)
  box(B,f,0,.01,-1.7,width,level,2.8,0xb9ac98)
  for(let i=0;i<12;i++)column(B,f,-18.85+i*37.7/11,.42,level,capital-level,.65,true)
  // Backstop behind the cut openings and bronze doors in widener-portico.js.
  box(B,f,0,level,-3.14,width,capital-level,0.28,0xd2c4b7,'brick')
  box(B,f,0,capital,-1.34,width+.6,.44,5.1,0xc7bba7)
  box(B,f,0,capital+.44,-1.29,width+.85,.97,5.25,0xcfc3ac)
  // The survey edge runs leftwards when viewed from the Yard. Start the
  // inscription at its positive end so the lettering reads left to right.
  const inscription=frameAt(f.x,f.z,-f.tx,-f.tz,f.nx,f.nz)
  panel(B,inscription,0,capital+.48,1.36,width+.49,.84,'widener-frieze')
  box(B,f,0,capital+1.4,-1.35,width+1.12,.25,5.62,0xe0d4bc)
  for(let j=0;j<66;j++)box(B,f,-20.4+j*.63,capital+1.65,1.35,.23,.22,.35,0xbdb5a3)
  box(B,f,0,capital+1.86,-1.3,width+1.65,.44,5.85,0xd3c9b6)
}

function church(B,b) {
  const f=significantFront(b,0,1,14,18)
  if(!f)return
  const width=16.55,level=1.46
  terrace(B,f,width+.9,4.0,level,9,.52)
  box(B,f,0,0,-2,width+.20,level,5.6,0xc8c0b1)
  // The unfluted shafts and their capitals are part of the modeled Doric order.
  box(B,f,0,12.1,-2.5,width+.65,.7,5.55,0xd6d0bf)
  box(B,f,0,12.8,-2.48,width+.95,.42,5.9,0xe2dccc)
  roofFace(B,f,0,13.22,-2.55,width+.95,4.42,5.9,0xd0c9b9)
}

function cupolaFace(B,f,u,y,v,width,height,bays=1) {
  box(B,f,u,y,v,width,height,.14,0xded9c9)
  const step=width/bays
  for(let i=0;i<bays;i++){
    const cx=u-width/2+step*(i+.5),radius=step*.30,base=y+.28,archY=y+height-radius-.53
    box(B,f,cx,base,v+.11,radius*2,archY-base,.12,0x494c47)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/12,c=(j+1)*Math.PI/12
      B.tri('solid',0x494c47,f.p(cx,archY,v+.183),f.p(cx+Math.cos(a)*radius,archY+Math.sin(a)*radius,v+.183),f.p(cx+Math.cos(c)*radius,archY+Math.sin(c)*radius,v+.183))
    }
    for(let y2=base+.18;y2<archY-.1;y2+=.32)
      box(B,f,cx,y2,v+.19,radius*1.95,.055,.06,0x73746b)
  }
}

// The Crimson's March 2014 courtyard photograph shows the dial spanning
// 62 px of a 175 px tower face. Its pale enamel and narrow gilt rim end at
// the circular bezel; continuous brick surrounds the clock on all four sides.
function eliotClock(B,f,size,cy) {
  const radius=size*.178,segments=48;
  const point=(angle,r,d)=>f.p(Math.cos(angle)*r,cy+Math.sin(angle)*r,d);
  const faceUV=a=>[.5-Math.cos(a)*.494,.5+Math.sin(a)*.494];
  for(let i=0;i<segments;i++){
    const a=TAU*i/segments,b=TAU*(i+1)/segments;
    B.quad('solid',0x9c8050,point(a,radius,.036),point(b,radius,.036),point(b,radius,.128),point(a,radius,.128));
    B.quad('solid',0xd2bd89,point(a,radius,.128),point(b,radius,.128),point(b,radius*.971,.145),point(a,radius*.971,.145));
    B.tri('eliot-clock-face',0xffffff,f.p(0,cy,.12),point(a,radius*.972,.12),point(b,radius*.972,.12),[.5,.5],faceUV(a),faceUV(b));
  }
}

function squareStage(B,center,axis,size,y,h,kind,bays=1) {
  const [x,z]=center
  for(let i=0;i<4;i++){
    const a=axis+i*Math.PI/2,nx=Math.cos(a),nz=Math.sin(a)
    const f=frameAt(x+nx*size/2,z+nz*size/2,-nz,nx,nx,nz)
    if(kind==='arcade')cupolaFace(B,f,0,y,0,size,h,bays)
    if(kind==='clock')eliotClock(B,f,size,y+h*.58)
  }
}

function dome(B,f,y,r,height,color) {
  let lastY=y, lastR=r
  for(let k=1;k<=8;k++){
    const a=k*Math.PI/16,radius=Math.cos(a)*r,nextY=y+Math.sin(a)*height
    round(B,f,0,lastY,0,lastR,radius,nextY-lastY,color,20)
    lastR=radius;lastY=nextY
  }
}

function pediment(B,f,width,y,rise,shield) {
  const cream=0xd7d0bb
  roofFace(B,f,0,y,.17,width,rise,.50,cream)
  B.tri('brick',0xffffff,f.p(-width*.425,y+.25,.45),f.p(width*.425,y+.25,.45),f.p(0,y+rise-.49,.45),[0,0],[width*.08,0],[width*.04,rise*.08])
  box(B,f,0,y-.13,.2,width+.38,.30,.66,cream)
  box(B,f,0,y-.48,.13,width,.21,.53,0xc2b59b)
  for(let j=0;j<Math.round(width/.45);j++)box(B,f,-width/2+.2+j*.45,y-.26,.43,.15,.14,.12,cream)
  if(shield){
    const h=rise*.46,w=h*.73,b=y+rise*.17
    const corners=[[-w*.5,b+h],[w*.5,b+h],[w*.42,b+h*.34],[0,b],[-w*.42,b+h*.34]]
    for(let i=1;i<4;i++)B.tri('solid',shield,f.p(...corners[0],.52),f.p(...corners[i],.52),f.p(...corners[i+1],.52))
    box(B,f,0,b+h*.7,.54,w*.67,h*.1,.05,0xd7b77a)
  }
}

function towerFront(B,type,peak) {
  const front={
    dunster:[-.914,.406,6.70,22.7,16.74,3.40],
    lowell:[-.382,.924,6.25,11.45,14.75,3.84],
    eliot:[-.850,.527,6.92,25.1,15.8,0]
  }[type]
  if(!front)return
  const [nx,nz,dist,width,h,rise]=front
  const f=frameAt(peak[0]+nx*dist,peak[1]+nz*dist,-nz,nx,nx,nz)
  if(type==='eliot'){
    box(B,f,0,h,.16,width,.25,.55,0xdcd3bd)
    box(B,f,0,h+.92,.15,width,.19,.48,0xdbd1bb)
    const count=Math.round(width/.52)
    for(let k=0;k<=count;k++)box(B,f,width*(k/count-.5),h+.2,.16,k%7===0?.30:.12,.75,.23,0xd4cbb5)
    return
  }
  pediment(B,f,width,h,rise,type==='dunster'?0xa44843:0x43566b)
  if(type==='dunster'){
    B.quad('facade-granite',0xf5e8d2,f.p(-width/2,.05,.18),f.p(width/2,.05,.18),f.p(width/2,4.12,.18),f.p(-width/2,4.12,.18),[0,0],[1.75,0],[1.75,.25],[0,.25])
    box(B,f,0,4.12,.20,width,.25,.54,0xcac0a7)
    for(let i=0;i<5;i++)panel(B,f,(i-2)*3.25,6.15,.27,1.68,3.63,'arched-window')
  }
}

function houseTower(B,b,mesh) {
  const ids={'437-13':'eliot','424-3':'lowell','513-1':'dunster'}
  const type=ids[b.id]
  if(!type||!mesh)return
  const peak=summit(mesh)
  if(!peak || peak[2]<23)return
  const side=outwardEdges(b.ring).sort((a,b)=>b.len-a.len)[0]
  const axis=type==='eliot'?-.555:Math.atan2(side.nz,side.nx)
  const nx=Math.cos(axis),nz=Math.sin(axis)
  const x=peak[0],z=peak[1],f=frameAt(x,z,-nz,nx,nx,nz)
  const ivory=0xe1dbcb,gray=0xc4bba6
  towerFront(B,type,peak)
  if(type==='eliot'){
    box(B,f,0,18.35,0,9.85,10.65,9.85,0xffffff,'brick')
    for(const v of [-4.78,4.78])for(const u of [-4.78,4.78])box(B,f,u,18.35,v,.48,10.65,.48,ivory)
    squareStage(B,peak,axis,9.91,20.2,7.7,'clock')
    box(B,f,0,28.8,0,10.36,.52,10.36,ivory)
    box(B,f,0,29.32,0,7.4,.42,7.4,gray)
    squareStage(B,peak,axis,6.9,29.73,5.82,'arcade',1)
    box(B,f,0,35.54,0,7.56,.51,7.56,ivory)
    round(B,f,0,36,0,3.4,3.08,.67,ivory)
    dome(B,f,36.65,3.1,2.58,0x52685b)
    round(B,f,0,39.15,0,.14,.045,2.4,0xa78b4e)
  }
}

function measuredEdges(ring,mesh) {
  const edges=outwardEdges(ring)
  if(!mesh)return edges
  const walls=[]
  for(let i=0;i<mesh.length;i+=9){
    const vertices=[[mesh[i],mesh[i+1],mesh[i+2]],[mesh[i+3],mesh[i+4],mesh[i+5]],[mesh[i+6],mesh[i+7],mesh[i+8]]]
    if(Math.min(...vertices.map(p=>p[1]))>1.35 || Math.max(...vertices.map(p=>p[1]))<3)continue
    const [a,b,c]=vertices,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
    const mag=Math.hypot(nx,nz)
    if(mag>.01 && Math.abs(ny)/mag<.08)walls.push({vertices,nx:nx/mag,nz:nz/mag,height:Math.max(a[1],b[1],c[1])})
  }
  return edges.flatMap(f=>{
    let best=null,score=0
    for(const wall of walls){
      if(wall.nx*f.nx+wall.nz*f.nz<.98)continue
      const local=wall.vertices.map(p=>[(p[0]-f.x)*f.tx+(p[2]-f.z)*f.tz,(p[0]-f.x)*f.nx+(p[2]-f.z)*f.nz])
      const offset=average(local.map(p=>p[1]))
      if(Math.abs(offset)>2.2)continue
      const left=Math.max(-f.len/2,Math.min(...local.map(p=>p[0]))),right=Math.min(f.len/2,Math.max(...local.map(p=>p[0])))
      const coverage=(right-left)/f.len
      if(coverage<.7)continue
      const rank=coverage+1-Math.abs(offset)/2.2
      if(rank>score){
        score=rank
        const p=f.p((left+right)/2,0,offset)
        const tops=wall.vertices.filter(v=>v[1]>2)
        const supported=tops.length===2 && Math.abs(tops[0][1]-tops[1][1])<.30 &&
          length([tops[0][0],tops[0][2]],[tops[1][0],tops[1][2]])>(right-left)*.94
        best={...frameAt(p[0],p[2],f.tx,f.tz,f.nx,f.nz),len:right-left,wallHeight:wall.height,levelEave:supported}
      }
    }
    return best?[best]:[]
  })
}

function classicalDetails(B,b,s,mesh) {
  const edges=measuredEdges(b.ring,mesh).filter(f=>b.id!=='437-10'||!berenEdge(f))
  if(!edges.length)return
  const passage=passageFor(b.id)
  for(const edge of edges){
    const height=edge.wallHeight||b.eave||b.height||12
    if(edge.len<2.2)continue
    const name=s.landmark
    const ornate=/university|georgian|oldYard|massHall|lowell|eliot|dunster|gore|winthrop|adams/.test(name)
    const exposed=0.095
    if(ornate){
      const nearPassage=passage && Math.abs((edge.x-passage.f.x)*passage.f.nx+(edge.z-passage.f.z)*passage.f.nz)<passage.len/2+2.0 &&
        Math.abs((edge.x-passage.f.x)*passage.f.tx+(edge.z-passage.f.z)*passage.f.tz)<edge.len/2+2
      if(!nearPassage)box(B,edge,0,.04,exposed,edge.len,.57,.35,s.base)
      if(edge.len>7){
        if(edge.levelEave)box(B,edge,0,height-.14,exposed,edge.len,.20,.54,s.trim)
        if(name==='adams'||name==='gore')box(B,edge,0,3.73,exposed,edge.len,.16,.51,s.trim)
      }
    }
  }
  if(!s.classic || !s.landmark || ['widener','church','sever','memorialHall'].includes(s.landmark))return
  const faces=edges.filter(f=>f.len>=10).sort((a,b)=>b.len-a.len)
  const important=['georgian','oldYard','massHall','university','gore','adams','winthrop','lowell','dunster','eliot'].includes(s.landmark)
  if(!important)return
  const first=faces[0]
  if(!first)return
  const opposite=faces.find(e=>e.nx*first.nx+e.nz*first.nz<-.8)
  for(const f of [first,opposite].filter(Boolean)){
    // A generic front door would close a documented arch a second time,
    // even though its opening has already been cut from the survey mesh.
    if([-1.3,0,1.3].some(u=>passageOpen(f.x+u*f.tx,f.z+u*f.tz,b.id)))continue
    entry(B,f,0,.13,.53,1.0,true)
  }
}

export async function addBuildings(THREE,scene,world) {
  const repeatBlocks=new Set(),builder=makeBuilder(THREE,scene,repeatBlocks)
  const [structures,statue]=await Promise.all([
    world.meshes?.length ? loadAsset(new URL('structures.bin',assetRoot),'arrayBuffer') : null,
    world.buildings.some(b=>b.id==='318-16') ? loadAsset(johnHarvardMesh,'arrayBuffer') : null
  ])
  const geometry=structures ? new Float32Array(structures) : null
  const drawn=new Set()
  const hasMatherSurvey=!!geometry && world.buildings.some(b=>b.id==='513-3'&&b.meshes?.length)
  for(const b of world.buildings){
    // Cambridge object 461 already includes both the west stair tower and
    // its short elevated link; the footprint inventory records them again.
    if(hasMatherSurvey&&matherStairFootprints.has(b.id))continue
    if(!b.ring||b.ring.length<3||b.id==='424-2'||b.id==='318-8'||b.id==='438-8'||b.id==='999-559'||squareReplacement(b.id))continue
    const center=[average(b.ring.map(p=>p[0])),average(b.ring.map(p=>p[1]))]
    builder.select(center)
    if(b.id==='437-11')continue
    if(b.id==='424-7'&&geometry&&b.meshes?.length){
      addRosovskyHall(THREE,scene,readMesh(geometry,world.meshes[b.meshes[0]]),b.height)
      continue
    }
    const s=westWalls.has(b.id)?{...look(b),wall:'brick',facade:'brick',wallColor:0xffefe4,plainColor:null,streetProfile:null,classic:false}:streetStyle(b,corridorStyle(b,look(b)))
    if(b.id==='401-10'||b.id==='401-11')s.classic=false
    Object.assign(s,squareLandmarkStyle(b.id))
    if(isKirkland(b.id)){
      const surface=b.id==='437-9'?'kirk-clapboard':'kirk-masonry'
      Object.assign(s,{facade:surface,wall:surface,landmark:'kirkland',classic:false,slate:true,roofColor:0xecf0ee})
    }
    if(b.id==='395-5')Object.assign(s,{facade:'kirk-clapboard',wall:'kirk-clapboard',wallColor:0xffdfa3,classic:false})
    if(isYardClassic(b.id))Object.assign(s,classicSurface(b.id))
    // Never re-phase an authored front, a named landmark or a registered
    // street/corridor profile. Only anonymous fallback blocks need fitting.
    if(!b.name&&!s.streetProfile&&!s.landmark&&s.wall==='brick'&&s.facade.startsWith('facade-'))repeatBlocks.add(b.id)
    let main=null
    for(const i of b.meshes||[]){
      if(!geometry || drawn.has(i))continue
      drawn.add(i)
      const record=world.meshes[i], values=measuredRoofVertices(b.id,readMesh(geometry,record))
      if(b.id==='241-65')addNorthwest(THREE,scene,values,builder.registerYardDetail)
      builder.measure(b.id)
      const shell=b.id==='266-18'?drawScienceCenterMesh(builder,values,record.objectId):values
      pushMeasured(builder,b.id==='376-1'?jefesMeasuredMesh(THREE,shell):shell,s,b,record.center||center,world.meta.bounds)
      builder.measure(null)
      if(!main||main.length<values.length)main=values
    }
    if(!main && (!geometry || !b.meshes?.length)){
      if(b.id==='513-3')builder.measure(b.id)
      simpleWalls(THREE,builder,b,s,world.meta?.bounds)
      builder.measure(null)
    }
    if(main&&b.id==='437-10')addBerenHall(THREE,scene)
    if(main&&b.id==='266-20'){
      builder.measure(b.id);addMemorialHall(builder);builder.measure(null)
    }
    if(b.id==='376-1')addJefesRoom(THREE,builder)
    if(!modeledFronts.has(b.id))streetFace(builder,b)
    if(s.landmark==='widener')widener(builder,b)
    if(s.landmark==='church')church(builder,b)
    if(isYardClassic(b.id))addYardClassic(builder,b,{box,panel,round,roofFace,statue})
    if(isDorm(b.id)){if(!['318-1','318-9','318-10'].includes(b.id))addDormDetails(builder,b,main)}
    else if(b.id!=='438-6' && s.classic && s.landmark && !isYardInstitution(b.id)&&!isYardClassic(b.id))classicalDetails(builder,b,s,main)
    if(main)houseTower(builder,b,main)
    const passage=passageFor(b.id)
    if(passage)vault(builder,passage)
    if(b.id==='437-1')vault(builder,passageFor('437-jfk'))
  }
  addJohnstonGate(builder,{box,panel,round})
  await addKirklandLampoon(builder,{box,panel,round,roofFace})
  return builder.finish()
}
