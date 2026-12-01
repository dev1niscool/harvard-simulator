// Facade coordinates are metres to the right, up, and toward the street.
// Cut the actual survey triangles, including the individual facets of bay windows.
import {streetOpenings} from './street-opening-data.js'
import {profiles} from './street-profiles.js'
import {streetOrnament} from './street-facade-ornament.js'

const tolerance = .00002
const entrances = new WeakMap()
const layouts = new Map()
const low = (array, i) => Math.min(...array.map(p => p[i]))
const high = (array, i) => Math.max(...array.map(p => p[i]))
const cross = (a, b, p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
const rect = (l, b, r, t) => [[l,b],[r,b],[r,t],[l,t]]

function getLayout(id) {
  if (!streetOpenings[id]) return null
  if (layouts.has(id)) return layouts.get(id)
  const detail=streetOpenings[id], profile=profiles[id]
  const [x,z,tx,tz,nx,nz,start,width,height]=detail.frame || [...profile.frame.slice(0,6),profile.start,profile.width,profile.eave]
  const unit=Math.hypot(tx,tz)
  const layout={...detail,id,x,z,tx:tx/unit,tz:tz/unit,nx:nx/unit,nz:nz/unit,start,width,height,openings:[]}
  for(const [kind,top,bottom,...ranges] of detail.rows){
    for(let i=0;i<ranges.length;i+=3){
      const left=width*ranges[i]/100,right=width*ranges[i+1]/100
      const door=kind==='d'||kind==='e', arch=kind==='a'||kind==='e'
      const base=door&&bottom>=94?.055:height*(1-bottom/100), head=height*(1-top/100)
      let outline=rect(left,base,right,head),rise=0
      if(arch){
        const r=(right-left)*.5,centre=(left+right)*.5
        rise=Math.min(r,(head-base)*(id==='389-9'?.51:.34))
        outline=outline.slice(0,2)
        for(let j=0;j<=8;j++){
          const angle=Math.PI*j/8
          outline.push([centre+Math.cos(angle)*r,head-rise+Math.sin(angle)*rise])
        }
      }
      layout.openings.push({kind,door,arch,rise,left,right,base,head,outline,tile:ranges[i+2]})
    }
  }
  layouts.set(id,layout)
  return layout
}

function local(f,[x,y,z]) {
  return [(x-f.x)*f.tx+(z-f.z)*f.tz-f.start,y,(x-f.x)*f.nx+(z-f.z)*f.nz]
}
function world(f,[u,y,d],offset=0) {
  return [f.x+(u+f.start)*f.tx+(d+offset)*f.nx,y,f.z+(u+f.start)*f.tz+(d+offset)*f.nz]
}
function split(polygon, a, b) {
  const inside=[],outside=[]
  let prev=polygon.at(-1),before=cross(a,b,prev)
  for(const cur of polygon){
    const after=cross(a,b,cur)
    if((before>0&&after<0)||(before<0&&after>0)){
      const t=before/(before-after),intersection=prev.map((v,i)=>v+(cur[i]-v)*t)
      inside.push(intersection);outside.push(intersection)
    }
    if(after>=0)inside.push(cur)
    if(after<=0)outside.push(cur)
    prev=cur;before=after
  }
  return [inside,outside]
}
function carve(polygon, outline, remainder) {
  let core=polygon
  for(let i=0;i<outline.length&&core.length>=3;i++){
    const [inside,outside]=split(core,outline[i],outline[(i+1)%outline.length])
    if(remainder&&outside.length>=3)remainder.push(outside)
    core=inside
  }
  return core
}
function paint(B,f,polygon,material,color,depth,uv) {
  if(polygon.length<3)return
  for(let i=1;i+1<polygon.length;i++){
    const tri=[polygon[0],polygon[i],polygon[i+1]]
    if(Math.abs(cross(...tri))<1e-7)continue
    B.tri(material,color,...tri.map(p=>world(f,p,depth)),...tri.map(uv))
  }
}
const wallUV=p=>[p[0]/6,p[1]/6]
const unitUV=()=>[0,0]
function partUV(tile,x,y) {
  if(tile>=128)return [((tile-128)*400+3.5+x*393)/2048,1-(1020.5-y*121)/1024]
  return [((tile%16)*128+3.5+x*121)/2048,1-(Math.floor(tile/16)*128+124.5-y*121)/1024]
}
function boundary(poly,outline,visit) {
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length]
    if(Math.hypot(p[0]-q[0],p[1]-q[1])<.0005)continue
    for(let k=0;k<outline.length;k++){
      const a=outline[k],b=outline[(k+1)%outline.length]
      if(Math.abs(cross(a,b,p))<tolerance&&Math.abs(cross(a,b,q))<tolerance){visit(p,q,k);break}
    }
  }
}
function band(B,f,poly,outline,col,depth,tile) {
  const cut=carve(poly,outline)
  if(cut.length<3)return
  const [l,b]=outline[0],[r,t]=outline[2]
  paint(B,f,cut,tile===undefined?'solid':'street-opening-parts',col,depth,
    tile===undefined?unitUV:p=>partUV(tile,(p[0]-l)/(r-l),(p[1]-b)/(t-b)))
  boundary(cut,outline,(a,c)=>B.quad('solid',0x83796e,world(f,a),world(f,c),world(f,c,depth),world(f,a,depth)))
}
function writtenEntrance(B,f,o,cut) {
  // A wall is usually split by a survey diagonal. Keep the outermost facet that
  // actually contains this threshold, so one door or shared stoop is built once.
  const mid=(o.left+o.right)*.5
  if(low(cut,1)>o.base+.002||low(cut,0)>mid+.03||high(cut,0)<mid-.03)return
  let doorMap=entrances.get(B)
  if(!doorMap){doorMap=new Map();entrances.set(B,doorMap)}
  let observed=doorMap.get(f)
  if(!observed){observed=new Map();doorMap.set(f,observed)}
  const depth=cut.reduce((value,p)=>value+p[2],0)/cut.length
  if(!observed.has(o)||observed.get(o)<depth)observed.set(o,depth)
}
function opening(B,f,o,cut) {
  const {left,right,base,head,tile,door}=o,w=right-left,h=head-base
  const jamb=Math.min(.068,w*.09,h*.06),sill=door?.025:Math.min(.07,h*.065)
  const depth=door?.30:o.kind==='s'?.23:.17
  const inset=p=>[left+jamb+(p[0]-left)*(w-2*jamb)/w,base+sill+(p[1]-base)*(h-jamb-sill)/h,p[2]]
  const pane=cut.map(inset), frameColor=f.trim
  const uv=p=>{
    const x=(p[0]-left-jamb)/(w-2*jamb),y=(p[1]-base-sill)/(h-jamb-sill)
    return tile>=0?partUV(tile,x,y):[x,y]
  }
  paint(B,f,pane,tile>=0?'street-opening-parts':door?'door':'street-retail-glass',tile>=0?0xffffff:door?0xb8aaa0:0xc7d0cc,-depth,uv)
  boundary(cut,o.outline,(a,b,edge)=>{
    const ai=inset(a),bi=inset(b),front=edge===0&&!door?.12:.047
    B.quad('solid',frameColor,world(f,a),world(f,b),world(f,b,front),world(f,a,front))
    B.quad('solid',frameColor,world(f,a,front),world(f,b,front),world(f,bi,front),world(f,ai,front))
    B.quad('solid',edge===0?frameColor:0x8c8780,world(f,ai,front),world(f,bi,front),world(f,bi,-depth),world(f,ai,-depth))
  })
  if(!door){
    const rail=(l,b,r,t)=>paint(B,f,carve(pane,rect(l,b,r,t)),'solid',frameColor,-depth+.028,unitUV)
    if(o.kind==='w'&&h>.67)rail(left,base+h*.49-.018,right,base+h*.49+.018)
    if((o.kind==='s'||o.kind==='g')&&w>2.35){
      const lights=Math.max(2,Math.round(w/1.28))
      for(let i=1;i<lights;i++){const x=left+w*i/lights;rail(x-.021,base,x+.021,head)}
    }
    if(f.id==='389-9'&&o.arch){
      const spring=head-o.rise
      for(let j=1;j<9;j++){
        const x=left+w*j/9
        rail(x-.012,spring,x+.012,head)
      }
      for(let j=1;j<=2;j++){
        const y=spring+(head-spring)*j/3
        rail(left,y-.013,right,y+.013)
        const x=left+w*j/3
        rail(x-.067,base,x+.067,spring)
      }
      rail(left,spring-.07,right,spring+.07)
    }
    if(f.id==='389-9'&&o.kind==='w'){
      for(const u of [.33,.67])rail(left+w*u-.013,base,left+w*u+.013,head)
      rail(left,base+h*.75-.014,right,base+h*.75+.014)
    }
    if(f.id==='376-4'&&o.kind==='g'){
      rail(left+w*.50-.025,base,left+w*.50+.025,head)
      rail(left,base+h*.50-.023,right,base+h*.50+.023)
    }
    if(o.arch&&h>2)rail(left,head-o.rise-.025,right,head-o.rise+.025)
  }else writtenEntrance(B,f,o,cut)
}

export function drawStreetPhotoWall(B,id,vertices,style) {
  const f=getLayout(id)
  if(!f)return false
  const p=vertices.map(v=>local(f,v)),minU=low(p,0),maxU=high(p,0),minY=low(p,1),maxY=high(p,1)
  const depthMin=low(p,2),depthMax=high(p,2)
  // Ignore adjoining elevations and interior courts even when their projected x overlaps.
  const setback=id==='401-4'&&minU>5.65?2.25:id==='470-25'&&minU>7.20?2.9:id==='470-26'&&minU>6.6?3.93:1.95
  if(depthMin < -setback||depthMax>1.76||maxU<-.05||minU>f.width+.05||maxU-minU<.015||depthMax-depthMin>(maxU-minU)*1.35||minY>f.height+.6)return false
  let wall=[p]
  for(const o of f.openings){
    if(o.left>=maxU||o.right<=minU||o.base>=maxY||o.head<=minY)continue
    const outside=[]
    for(const fragment of wall){
      if(low(fragment,0)>=o.right||high(fragment,0)<=o.left||low(fragment,1)>=o.head||high(fragment,1)<=o.base){outside.push(fragment);continue}
      const cut=carve(fragment,o.outline,outside)
      if(cut.length>=3&&Math.abs(cut.reduce((sum,a,i)=>sum+cross([0,0],a,cut[(i+1)%cut.length]),0))>1e-7)opening(B,f,o,cut)
    }
    wall=outside
  }
  const wallMat=f.wall||style.wall,wallColor=f.color||style.plainColor||0xa19a8b
  for(const fragment of wall)paint(B,f,fragment,wallMat,wallColor,0,wallUV)
  if(maxY>=f.height-.2){
    band(B,f,p,rect(0,f.height-.20,f.width,f.height-.095),f.trim,.12)
    band(B,f,p,rect(0,f.height-.095,f.width,f.height-.018),f.trim,.19)
  }
  if(f.id==='389-9'){
    const end=15.055
    for(const [y,thickness,color,depth] of [[.077,.105,0xac8272,.12],[.454,.095,0x946c61,.12],[.892,.15,0xd1c4b0,.09]]){
      band(B,f,p,rect(0,y*f.height,end,y*f.height+thickness),color,depth)
    }
  }
  if(f.id==='376-4'){
    for(const [l,r] of [[0,.074],[.917,1]])band(B,f,p,rect(f.width*l,.035,f.width*r,f.height*.28),0xc4b7a6,.083)
    band(B,f,p,rect(0,f.height*.235,f.width,f.height*.27),0xd5cec0,.10)
  }
  if(f.id==='457-14'){
    for(const [a,b] of [[.035,.328],[.705,.952]]){
      for(const [y,thickness] of [[.084,.095],[.153,.10],[.356,.095],[.650,.10],[.956,.16]]){
        band(B,f,p,rect(a*f.width,y*f.height,b*f.width,y*f.height+thickness),f.trim,.064)
      }
    }
  }
  if(f.shutters){
    for(const o of f.openings){
      if(o.kind!=='w'||o.base>maxY||o.head<minY)continue
      const leaf=Math.min(.34,(o.right-o.left)*.45)
      for(const [l,r] of [[o.left-leaf-.04,o.left-.035],[o.right+.035,o.right+leaf+.04]]){
        if(r<minU||l>maxU)continue
        band(B,f,p,rect(l,o.base,r,o.head),f.id==='498-1'?0x684344:0x525a51,.045)
        for(const y of [o.base+.055,(o.head+o.base)*.50,o.head-.08])band(B,f,p,rect(l,y,r,y+.035),0x65685d,.056)
      }
    }
  }
  if(f.sign){
    const [l,t,r,b]=f.sign
    band(B,f,p,rect(l*f.width/100,(1-b/100)*f.height,r*f.width/100,(1-t/100)*f.height),0xffffff,.13,f.tiles.sign[0])
  }
  return true
}

function box(B,f,l,r,b,t,near,far,color){
  if(r<=l||t<=b)return
  const p=(x,y,z)=>world(f,[x,y,z]),a=p(l,b,near),c=p(r,b,near),d=p(r,t,near),e=p(l,t,near),
    g=p(l,b,far),h=p(r,b,far),j=p(r,t,far),k=p(l,t,far)
  B.quad('solid',color,g,h,j,k);B.quad('solid',color,e,k,j,d);B.quad('solid',color,a,c,h,g)
  B.quad('solid',color,a,g,k,e);B.quad('solid',color,c,d,j,h);B.quad('solid',color,a,e,d,c)
}
export function streetPhotoDetails(B,id) {
  const f=getLayout(id)
  if(!f)return false
  const recorded=entrances.get(B)?.get(f)||new Map()
  const doors=[...recorded].sort(([a],[b])=>a.left-b.left)
  streetOrnament(B,f,world,box)
  for(let i=0;i<doors.length;i++){
    const [first,d]=doors[i];let last=first
    // Paired doors in the assessor photo share one landing, flight and porch roof.
    while(i+1<doors.length&&doors[i+1][0].left-last.right<(f.porch?1.6:.72)&&Math.abs(doors[i+1][1]-d)<.45&&Math.abs(doors[i+1][0].base-first.base)<.25)last=doors[++i][0]
    if(first.base>.12){
      const n=Math.min(14,Math.ceil(first.base/.18)),l=first.left-.20,r=last.right+.20
      const front=d+(f.porch?1.04:.12)
      for(let k=0;k<n;k++)box(B,f,l,r,0,first.base*(n-k)/n,front+k*.27-.025,front+.27+k*.27,0xa59a86)
      if(f.id==='457-14'){
        for(const x of [l+.055,(l+r)*.5,r-.055]){
          const from=world(f,[x,first.base+.74,front]),to=world(f,[x,.70,front+n*.27])
          const normal=[f.tx*.035,0,f.tz*.035]
          const at=(v,side,rise)=>v.map((c,i)=>c+normal[i]*side+(i===1?rise:0))
          for(const side of [-1,1])B.quad('solid',f.trim,at(from,side,0),at(to,side,0),at(to,side,.068),at(from,side,.068))
          B.quad('solid',f.trim,at(from,-1,.068),at(to,-1,.068),at(to,1,.068),at(from,1,.068))
          for(let k=0;k<=n;k++){
            const bottom=first.base*(n-k)/n,loc=front+k*.27
            box(B,f,x-.032,x+.032,bottom,bottom+.76,loc-.035,loc+.035,f.trim)
          }
        }
      }
    }
  }
  if(f.porch&&doors.length){
    const [l,r,y]=f.porch,left=l*f.width/100,right=r*f.width/100,top=y*f.height
    const [door,d]=doors[Math.floor(doors.length/2)],front=d+1.04
    box(B,f,left,right,top-.20,top,d-.04,front,f.trim)
    box(B,f,left-.055,right+.055,top,top+.095,d-.06,front+.07,f.trim)
    box(B,f,left,right,Math.max(.01,door.base-.11),Math.max(.13,door.base),d-.04,front,0xa59e90)
    if(f.id==='457-14'){
      const centre=(left+right)*.5
      box(B,f,centre-.20,centre+.20,door.base+1.13,door.base+1.57,d+.012,d+.095,0xadb0ac)
      box(B,f,centre-.16,centre+.16,door.base+.66,door.base+.99,d+.012,d+.09,0x989b9b)
      for(const x of [left+.10,centre,right-.10]){
        for(let j=0;j<4;j++)box(B,f,x-.052,x+.052,top-.58+j*.095,top-.485+j*.095,d+.01,d+.19+j*.14,f.trim)
      }
    }else for(const x of [left+.12,right-.12]){
      box(B,f,x-.071,x+.071,door.base,top-.19,front-.16,front,f.trim)
      box(B,f,x-.105,x+.105,top-.36,top-.19,front-.195,front+.035,f.trim)
    }
  }
  entrances.get(B)?.delete(f)
  return true
}
