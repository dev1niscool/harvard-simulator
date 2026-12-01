// The three Quincy Street wall faces are parallel, but run 0.43° off the
// landmark frame. Their six survey triangles end at the underside of the cornice.
const tilt = .00749
const centerPlane = .582, pavilionPlane = 2.337
const stone = 0xd8cbb1, stoneEdge = 0xb7a88e, paintedWood = 0xe2d9bd
const brickMap = 'fogg-flemish-brick'

export function isFoggWestWall(points) {
  if (!points.every(p => p[1] <= 14.52)) return false
  const length = Math.hypot(.981, .192)
  const offsets = points.map(([x,,z]) => {
    const u = ((x-210.1)*-.192 + (z+354.1)*.981) / length
    return ((x-210.1)*-.981 - (z+354.1)*.192) / length + tilt*u
  })
  return [centerPlane, pavilionPlane].some(d => offsets.every(offset => Math.abs(d-offset) < .035))
}

function layingFrame(f, plane) {
  return {at: (u, y, d = 0) => f.at(u, y, plane - tilt*u + d)}
}

// Emit only the masonry or wood between openings. All adjoining rectangles
// share a texture coordinate system so the mortar courses continue past the jambs.
function cutWall([left,bottom,right,top], holes, draw) {
  const levels = [...new Set([bottom, top, ...holes.flatMap(h => [h[1], h[3]])])].sort((a,b) => a-b)
  for (let i=1; i<levels.length; i++) {
    const low=levels[i-1], high=levels[i]
    const openings=holes.filter(h => h[1]<high && h[3]>low).sort((a,b) => a[0]-b[0])
    let start=left
    for (const [l,,r] of openings) {
      if (l>start) draw(start,low,l,high)
      start=r
    }
    if (right>start) draw(start,low,right,high)
  }
}

function brick(B,f,l,b,r,t,d=0) {
  const face=[[l,b],[r,b],[r,t],[l,t]]
  for (const indices of [[0,1,3],[1,2,3]]) {
    B.tri(brickMap,0xffffff,indices.map(i=>f.at(...face[i],d)),indices.map(i=>[face[i][0]/5.26,face[i][1]/1.94]))
  }
}

function returns(B,f,[l,b,r,t],front,back,color) {
  const corners=[[l,b],[r,b],[r,t],[l,t]]
  for(let i=0;i<4;i++){
    const a=corners[i], c=corners[(i+1)%4]
    B.quad('solid',color,f.at(...a,back),f.at(...c,back),f.at(...c,front),f.at(...a,front))
  }
}

function sash(B,f,{bounds:[l,b,r,t],pediment}) {
  const u=(l+r)/2, w=r-l, h=t-b, glass=-.34, jamb=pediment ? .19 : .13
  returns(B,f,[l,b,r,t],.09,glass,stoneEdge)
  B.panel(f,'fogg-glass-sash',u,b,glass,w,h)
  for (const side of [-1,1]) {
    B.block(f,u+side*(w+jamb)/2,b-.06,.058,jamb,h+.13,.20,stone)
    B.block(f,u+side*(w-.046)/2,b,glass+.047,.092,h,.10,paintedWood)
  }
  B.block(f,u,t-.05,glass+.047,w,.09,.10,paintedWood)
  B.block(f,u,b,glass+.047,w,.08,.10,paintedWood)
  const cols=pediment?5:4, rows=pediment?8:5
  for (let i=1;i<cols;i++) B.block(f,l+w*i/cols,b,glass+.025,.028,h,.045,paintedWood)
  for (let i=1;i<rows;i++) {
    const meeting=i*2===rows
    B.block(f,u,b+h*i/rows-(meeting ? .034 : .014),glass+(meeting ? .065 : .029),w,meeting ? .068 : .028,meeting ? .10 : .048,paintedWood)
  }
  B.block(f,u,b-.15,.035,w+jamb*2+.09,.15,.43,stone)
  B.block(f,u,t,.055,w+2*jamb+.055,pediment ? .30 : .15,.24,stone)
  if (!pediment) return
  const y=t+.30, half=w/2+jamb+.22, rise=.67, depth=.285
  B.block(f,u,y,.09,2*half,.13,.45,stoneEdge)
  const pts=[[u-half,y+.12],[u+half,y+.12],[u,y+.12+rise]]
  B.tri('fogg-window-pediment',0xffffff,pts.map(p=>f.at(...p,depth)),[[.035,.275],[.96,.275],[.489,.913]])
  for(let i=0;i<3;i++){
    const a=pts[i],c=pts[(i+1)%3]
    B.quad('solid',stone,f.at(...a,depth),f.at(...c,depth),f.at(...c,0),f.at(...a,0))
  }
}

// Pixel coordinates refer to the credited frontal close-up of the carved
// doorway. Each moulding, lamp and leaf carries just its own photographed face.
const portalX = px => -.43+(px-257)*.01305
const portalY = py => 2.47+(640-py)*.01478
const doorcaseUV = ([x,y]) => [(x-18)/478, (641-y)/623]
const doorGlassUV = ([x,y]) => [(x-198)/121, (638-y)/268]

function portal(B,f) {
  const position=([x,y],d) => f.at(portalX(x),portalY(y),d)
  const photo=(pts,d,material='fogg-portal-parts',uv=doorcaseUV) => {
    for (let i=1;i<pts.length-1;i++){
      const tri=[pts[0],pts[i],pts[i+1]]
      B.tri(material,0xffffff,tri.map(p=>position(p,d)),tri.map(uv))
    }
  }
  const edge=(a,c,back,front,color=stoneEdge) => B.quad('solid',color,position(a,back),position(c,back),position(c,front),position(a,front))
  const relief=(pts,back,front,color) => {
    photo(pts,front)
    for(let i=0;i<pts.length;i++) edge(pts[i],pts[(i+1)%pts.length],back,front,color)
  }
  const corners=(l,t,r,b) => [[l,t],[l,b],[r,b],[r,t]]
  const part=(l,t,r,b,back,front) => relief(corners(l,t,r,b),back,front)
  const opening=[portalX(176),portalY(640),portalX(339),portalY(344)]
  returns(B,f,opening,.22,-.67,0xad9d83)
  B.block(f,-.43,2.38,-.21,portalX(339)-portalX(176),.11,.96,stone)
  for (const [l,r] of [[100,161],[359,410]]) {
    part(l,313,r,637,0,.25)
    part(l-2,554,r+2,637,.23,.34)
    part(l-1,311,r+1,351,.25,.34)
  }
  part(160,312,176,637,0,.17)
  part(339,312,359,637,0,.17)
  part(160,312,359,344,.17,.22)
  part(100,268,410,314,0,.28)
  part(82,238,434,268,.07,.43)
  // Trace the crest and scrolling silhouette in narrow vertical strips. Its
  // top and side surfaces show its true thickness under an oblique view.
  const crest=[[81,229],[103,224],[123,212],[141,188],[157,162],[176,148],[198,145],[214,137],
    [218,125],[234,117],[239,110],[237,97],[248,90],[259,87],[272,94],[279,109],[276,119],
    [292,124],[302,141],[323,145],[343,154],[356,167],[374,197],[392,215],[416,225],[438,230]]
  for(let i=1;i<crest.length;i++){
    const a=crest[i-1],c=crest[i]
    photo([a,[a[0],239],[c[0],239],c],.25)
    edge(a,c,0,.25,stone)
  }
  part(99,21,413,71,-.015,.095)
  // The lanterns are cast bronze with a peaked cap and a bracket below.
  for (const x of [46,466]) {
    B.block(f,portalX(x),portalY(559),.18,.13,.31,.44,0x49473d)
    part(x-17,413,x+17,554,.13,.48)
    relief([[x-24,412],[x+24,412],[x+19,394],[x+6,376],[x+3,357],[x-2,353],[x-6,377],[x-19,393]],.15,.47,0x4d4639)
  }
  // The arched fanlight sits in a rectangular stone recess above the two
  // individual leaves. Build the spandrels and curved soffit around its glass.
  const face=-.55,glass=-.72,cx=258,cy=429,rx=59,ry=57
  photo(corners(176,344,339,371),face)
  photo(corners(176,371,cx-rx,430),face)
  photo(corners(cx+rx,371,339,430),face)
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/24, next=(i+1)*Math.PI/24
    const a=[cx-rx*Math.cos(angle),cy-ry*Math.sin(angle)],c=[cx-rx*Math.cos(next),cy-ry*Math.sin(next)]
    photo([a,c,[c[0],371],[a[0],371]],face)
    edge(a,c,glass,face,stoneEdge)
    photo([a,[cx,cy],c],glass,'fogg-glass-entry',doorGlassUV)
  }
  for(let i=0;i<=6;i++){
    const a=Math.PI*i/6, dx=Math.cos(a),dy=-Math.sin(a),normal=[-dy*1.3,dx*1.3]
    const p=[cx+dx*13,cy+dy*13],q=[cx+dx*57,cy+dy*55]
    photo([[p[0]-normal[0],p[1]-normal[1]],[q[0]-normal[0],q[1]-normal[1]],
      [q[0]+normal[0],q[1]+normal[1]],[p[0]+normal[0],p[1]+normal[1]]],glass+.034)
  }
  part(176,429,339,452,-.64,face)
  part(176,452,198,640,-.66,-.54)
  part(318,452,339,640,-.66,-.54)
  for(const [l,r,gl,gr] of [[198,258,204,248],[258,318,267,312]]){
    const apertures=[[gl,461,gr,480],[gl,495,gr,626]], leaf=-.66, pane=-.755
    cutWall([l,452,r,640],apertures,(x,y,x2,y2)=>photo(corners(x,y,x2,y2),leaf))
    for(const [x,y,x2,y2] of apertures){
      const pts=corners(x,y,x2,y2)
      photo(pts,pane,'fogg-glass-entry',doorGlassUV)
      for(let j=0;j<4;j++)edge(pts[j],pts[(j+1)%4],pane,leaf,paintedWood)
      const mid=(x+x2)/2
      photo(corners(mid-1.35,y,mid+1.35,y2),leaf-.015)
    }
    for(const y of [522,548,575,601]) photo(corners(gl,y-1.3,gr,y+1.3),leaf-.012)
    B.block(f,portalX(l===198?251:264),portalY(564),leaf+.048,.035,.19,.095,0x51483c)
  }
}

export function addFoggWest(B,frame) {
  const center=layingFrame(frame,centerPlane)
  const rows=[
    {f:center, l:-19.328, r:17.339, axes:[-14.99,-11.76,-8.53,-5.28,4.39,7.63,10.86,14.09]},
    {f:layingFrame(frame,pavilionPlane),l:-36.971,r:-19.317},
    {f:layingFrame(frame,pavilionPlane),l:17.35,r:34.964}
  ]
  for(const row of rows){
    const {f,l,r}=row, middle=(l+r)/2
    const mainAxes=row.axes || [-5.63,0,5.63].map(v=>middle+v)
    const windows=mainAxes.map(u=>({bounds:[u-.815,3.49,u+.815,7.42],pediment:true}))
    const blind=row.axes?mainAxes.map(u=>[u-.75,10.47,u+.75,12.06]):[]
    if(!row.axes){
      for(const offset of [-5.83,-1.94,1.94,5.83]){
        const u=middle+offset
        windows.push({bounds:[u-.66,10.17,u+.66,12.44],pediment:false})
      }
    }
    const holes=[...windows.map(w=>w.bounds),...blind]
    if(row.axes) holes.push([portalX(176),portalY(640),portalX(339),portalY(344)])
    cutWall([l,0,r,14.517],holes,(...args)=>brick(B,f,...args))
    for(const window of windows) sash(B,f,window)
    for(const rect of blind){ brick(B,f,...rect,-.09); returns(B,f,rect,0,-.09,0x986f5c) }
  }
  portal(B,center)
  // The low photographed name board stands on two posts in the planting bed.
  for(const u of [-9.37,-7.12]) B.block(center,u,.85,1.68,.073,1.00,.08,0x64625b)
  B.block(center,-8.25,1.73,1.69,2.96,.76,.11,0x99998e)
  B.panel(center,'fogg-garden-sign',-8.25,1.73,1.75,2.96,.76)
}
