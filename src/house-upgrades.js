import { loadAsset } from './load-asset.js'
import { addRiverStreets } from './river-streets.js'

// All survey coordinates are in metres east and south of the Cambridge model origin.
// Frame coordinates are horizontal distance along the elevation, height, and depth.
const photoRoot = new URL('../assets/houses/', import.meta.url)
const TAU = Math.PI * 2
const stone = 0xd9cfbb
const ivory = 0xece5d3
const brick = 0x955847

function frame(x, z, nx, nz) {
  const length = Math.hypot(nx, nz)
  nx /= length
  nz /= length
  return { x, z, nx, nz, at: (u, y, d = 0) => [x + u * nz + d * nx, y, z - u * nx + d * nz] }
}

function makeGeometry(THREE, scene, materialRoot = photoRoot, groupName = 'Photographically documented House elevations') {
  const groups = new Map()
  const meshes = new THREE.Group()
  const loader = new THREE.TextureLoader()
  const materials = new Map()
  const colors = new Map()
  let house = ''
  meshes.name = groupName
  function tri(material, color, points, uv = [[0, 0], [1, 0], [0, 1]]) {
    const key = house + '/' + material
    if (!groups.has(key)) groups.set(key, { material, position: [], color: [], uv: [] })
    const group = groups.get(key)
    if (!colors.has(color)) colors.set(color, new THREE.Color(color))
    const c = colors.get(color)
    for (let i = 0; i < 3; i++) {
      group.position.push(...points[i])
      group.color.push(c.r, c.g, c.b)
      group.uv.push(...uv[i])
    }
  }
  function quad(mat, color, a, b, c, d, repeat = [1, 1]) {
    const [u, v] = repeat
    tri(mat, color, [a, b, d], [[0, 0], [u, 0], [0, v]])
    tri(mat, color, [b, c, d], [[u, 0], [u, v], [0, v]])
  }
  function panel(f, mat, u, bottom, depth, width, height, color = 0xffffff, repeat) {
    const l = u - width / 2, r = u + width / 2
    quad(mat, color, f.at(l, bottom, depth), f.at(r, bottom, depth),
      f.at(r, bottom + height, depth), f.at(l, bottom + height, depth), repeat)
  }
  function block(f, u, y, d, width, height, depth, color) {
    const l = u - width / 2, r = u + width / 2, back = d - depth / 2, front = d + depth / 2
    const a = f.at(l, y, front), b = f.at(r, y, front), c = f.at(r, y + height, front), e = f.at(l, y + height, front)
    const aa = f.at(l, y, back), bb = f.at(r, y, back), cc = f.at(r, y + height, back), ee = f.at(l, y + height, back)
    quad('solid', color, a, b, c, e)
    quad('solid', color, bb, aa, ee, cc)
    quad('solid', color, b, bb, cc, c)
    quad('solid', color, aa, a, e, ee)
    quad('solid', color, e, c, cc, ee)
  }
  function finish() {
    for (const [key, data] of groups) {
      if (!materials.has(data.material)) {
        const options = { side: THREE.DoubleSide, vertexColors: true }
        if (data.material !== 'solid') {
          const map = loader.load(new URL(data.material + '.webp', materialRoot).href)
          map.colorSpace = THREE.SRGBColorSpace
          map.wrapS = map.wrapT = THREE.RepeatWrapping
          map.anisotropy = 4
          options.map = map
          options.alphaTest = .10
        }
        materials.set(data.material, new THREE.MeshLambertMaterial(options))
      }
      const geometry = new THREE.BufferGeometry()
      for (const [attr, n] of [['position', 3], ['color', 3], ['uv', 2]]) {
        geometry.setAttribute(attr, new THREE.Float32BufferAttribute(data[attr], n))
      }
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      const mesh = new THREE.Mesh(geometry, materials.get(data.material))
      mesh.name = key
      mesh.receiveShadow = true
      mesh.castShadow = data.material === 'solid'
      meshes.add(mesh)
    }
    scene.add(meshes)
  }
  return { tri, quad, panel, block, setHouse: id => { house = id }, finish }
}

function trimLine(B, f, a, b, thickness, depth, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy)
  const ux = -dy / len * thickness / 2, uy = dx / len * thickness / 2
  B.quad('solid', color, f.at(a[0] - ux, a[1] - uy, depth), f.at(b[0] - ux, b[1] - uy, depth),
    f.at(b[0] + ux, b[1] + uy, depth), f.at(a[0] + ux, a[1] + uy, depth))
}

function relief(B, f, u, y, d, radius, height, color, segments = 16) {
  const center = f.at(u, y, d)
  for (let i = 0; i < segments; i++) {
    const a = TAU * i / segments, b = TAU * (i + 1) / segments
    B.tri('solid', color, [center, f.at(u + radius * Math.cos(a), y + height * Math.sin(a), d),
      f.at(u + radius * Math.cos(b), y + height * Math.sin(b), d)])
  }
}

function gable(B, f, u, y, d, width, rise, material, color = 0xffffff) {
  B.tri(material, color, [f.at(u - width / 2, y, d), f.at(u + width / 2, y, d), f.at(u, y + rise, d)], [[0, 0], [1, 0], [.5, 1]])
  trimLine(B, f, [u - width / 2, y], [u, y + rise], .18, d + .045, ivory)
  trimLine(B, f, [u, y + rise], [u + width / 2, y], .18, d + .045, ivory)
}

function turned(B, f, u, d, profile, color, sides = 12) {
  for (let k = 1; k < profile.length; k++) {
    const [low, r1] = profile[k - 1], [high, r2] = profile[k]
    for (let j = 0; j < sides; j++) {
      const a = TAU * j / sides, b = TAU * (j + 1) / sides
      B.quad('solid', color, f.at(u + r1 * Math.cos(b), low, d + r1 * Math.sin(b)),
        f.at(u + r1 * Math.cos(a), low, d + r1 * Math.sin(a)),
        f.at(u + r2 * Math.cos(a), high, d + r2 * Math.sin(a)),
        f.at(u + r2 * Math.cos(b), high, d + r2 * Math.sin(b)))
    }
  }
}

// Apply a rectified window family to the measured wall triangles, retaining real corners,
// setbacks, wall heights, roof slopes and the path between adjoining House components.
function surveyWall(B, data, model, texture, bay, floor, minHeight, maxHeight, tint = 0xffffff) {
  const start = model.start * 3, end = (model.start + model.count) * 3
  for (let i = start; i < end; i += 9) {
    const points = [[data[i], data[i+1], data[i+2]], [data[i+3], data[i+4], data[i+5]], [data[i+6], data[i+7], data[i+8]]]
    const [a,b,c] = points
    const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2], bx=c[0]-a[0], by=c[1]-a[1], bz=c[2]-a[2]
    const nx=ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx, horizontal=Math.hypot(nx,nz)
    const y = points.map(p => p[1]), hi = Math.max(...y), lo = Math.min(...y)
    if (horizontal < .001 || Math.abs(ny) > horizontal*.1 || hi < minHeight || lo > maxHeight || hi-lo < .85) continue
    const px=nx/horizontal, pz=nz/horizontal
    const u = p => (p[0]-model.center[0])*pz - (p[2]-model.center[1])*px
    const faceWidth = Math.max(...points.map(u)) - Math.min(...points.map(u))
    if (faceWidth < 1.15) continue
    const uv = points.map(p=>[u(p)/bay+.5,(p[1]-.18)/floor])
    B.tri(texture, tint, points.map(p=>[p[0]+px*.095,p[1],p[2]+pz*.095]), uv)
  }
}

function stage(B, f, y, height, radius, sides, mat, tint=0xffffff) {
  const width=2*radius*Math.tan(Math.PI/sides)
  for(let i=0;i<sides;i++){
    const a=Math.atan2(f.nz,f.nx)+TAU*i/sides
    const side=frame(f.x,f.z,Math.cos(a),Math.sin(a))
    B.panel(side,mat,0,y,radius,width+.015,height,tint)
    B.tri('solid',tint,[f.at(0,y+height,0),side.at(-width/2,y+height,radius),side.at(width/2,y+height,radius)])
  }
}

function lowellTower(B,f) {
  stage(B,f,24.82,.68,5.58,4,'solid',ivory)
  stage(B,f,25.48,.35,5.32,4,'solid',stone)
  stage(B,f,25.81,1.06,4.85,4,'solid',ivory)
  stage(B,f,26.84,8.08,4.25,4,'lowell-triple')
  stage(B,f,34.90,.45,4.55,4,'solid',ivory)
  stage(B,f,35.34,.27,4.07,4,'solid',stone)
  stage(B,f,35.58,1.32,3.46,4,'solid',ivory)
  stage(B,f,36.84,5.70,2.66,8,'lowell-lantern')
  stage(B,f,42.52,.3,2.94,8,'solid',ivory)
  turned(B,f,0,0,[[42.8,3.08],[43.17,3.06],[43.42,2.65],[44.0,2.37],[44.59,1.75],[45.14,1.10]],0x3c6876,24)
  stage(B,f,45.14,1.65,.96,8,'lowell-lantern')
  turned(B,f,0,0,[[46.71,1.24],[47.02,1.14],[47.33,.68],[47.61,.53],[48.55,.39],[50.4,.21],[52.70,.06]],ivory,12)
  turned(B,f,0,0,[[51.75,.15],[51.94,.22],[52.13,.11],[53.29,.03]],0xc3a152,10)
  B.block(f,.40,52.75,0,1.04,.095,.10,0xc7ab5b)
  for(const sign of [-1,1])for(const u of [-4.8,4.8]){
    turned(B,f,u,sign*4.83,[[25.65,.19],[25.91,.26],[26.26,.12],[26.43,.23],[26.68,.07]],ivory,8)
  }
}

function dunsterTower(B,f) {
  stage(B,f,22.23,.33,5.83,4,'solid',stone)
  stage(B,f,22.53,.32,5.56,4,'solid',ivory)
  stage(B,f,22.83,4.90,4.12,4,'solid',0xd6c5ac)
  stage(B,f,27.69,.35,4.35,4,'solid',ivory)
  stage(B,f,28.02,.43,3.79,8,'solid',ivory)
  stage(B,f,28.43,8.76,3.07,8,'dunster-lantern')
  stage(B,f,37.17,.45,3.38,8,'solid',ivory)
  turned(B,f,0,0,[[37.59,3.66],[38.08,3.59],[38.57,3.37],[39.08,2.92],[39.62,2.13],[40.20,1.26],[40.87,.66],[41.36,.24]],0x923b41,16)
  turned(B,f,0,0,[[41.32,.23],[41.64,.30],[41.86,.17],[42.15,.06],[43.21,.045]],0xbd914c,8)
  B.block(f,.08,42.80,0,1.13,.075,.075,0xbf9e50)
  for(let i=0;i<4;i++){
    const a=Math.atan2(f.nz,f.nx)+i*Math.PI/2
    const side=frame(f.x,f.z,Math.cos(a),Math.sin(a))
    B.panel(side,'dunster-clock',0,22.84,4.15,4.67,4.88)
    for(const u of [-3.78,3.78])B.block(side,u,22.85,4.20,.36,4.77,.25,ivory)
    B.block(side,0,23.47,5.48,10.91,.14,.24,ivory)
    for(let j=0;j<23;j++)B.block(side,(j-11)*.468,22.80,5.48,.080,.66,.12,ivory)
  }
}

function moors(B,world) {
  const f = frame(-632.9,-1218.9,.525,.851)
  B.panel(f,'moors-front',0,3.15,8.32,12.12,12.15)
  gable(B,f,0,15.36,8.42,12.60,3.18,'moors-gable')
  for (const u of [-5.58,-4.9,-1.84,1.84,4.9,5.58]) {
    B.block(f,u,6.01,8.42,.25,9.12,.24,ivory)
    B.block(f,u,5.86,8.44,.4,.16,.32,stone)
    B.block(f,u,15.01,8.45,.43,.24,.36,ivory)
  }
  B.block(f,0,15.2,8.35,12.53,.22,.55,ivory)
  stage(B,f,17.15,2.52,2.93,4,'solid',ivory)
  stage(B,f,19.66,.34,3.15,4,'solid',stone)
  stage(B,f,19.98,.72,2.48,4,'solid',ivory)
  stage(B,f,20.68,5.44,1.96,4,'moors-lantern')
  stage(B,f,26.10,.40,2.20,4,'solid',ivory)
  stage(B,f,26.49,.78,1.74,4,'solid',ivory)
  turned(B,f,0,0,[[27.22,1.82],[27.47,1.94],[27.69,1.65],[28.00,1.20],[28.44,.86],[29.14,.41],[29.49,.20]],0x4f8183,16)
  turned(B,f,0,0,[[29.45,.14],[29.73,.18],[29.90,.07],[31.15,.035]],0x8e814f,8)
  // The ground-floor sunroom follows the city's measured arcs along the foot of the lawn.
  const footprint=world.buildings.find(b=>b.id==='206-10')
  if(footprint){
    for(let i=1;i<=25;i++){
      const a=footprint.ring[i],b=footprint.ring[i+1],dx=b[0]-a[0],dz=b[1]-a[1]
      const width=Math.hypot(dx,dz)
      if(width<.1)continue
      const wf=frame((a[0]+b[0])/2,(a[1]+b[1])/2,dz,-dx)
      B.panel(wf,'moors-sunroom',0,.05,.65,width+.025,2.66,0xffffff,[Math.max(1,Math.round(width/3)),1])
      B.block(wf,0,2.70,.55,width+.07,.30,.43,stone)
    }
  }
  const holmes=frame(-695.1,-1237.9,-.85,.53)
  B.panel(holmes,'holmes-door',0,0,.40,9.60,4.96)
}

function cabot(B) {
  const f=frame(-570,-1204,-.851,.525)
  // The painted sash bow and dormer share a centreline on the survey's curved projection.
  B.panel(f,'cabot-bow',-6.70,.69,3.65,4.98,14.57)
  B.panel(f,'cabot-attic',-6.70,15.27,3.67,4.96,2.36)
  gable(B,f,-6.70,17.63,3.73,5.53,1.61,'solid',brick)
  B.panel(f,'solid',-6.70,16.08,3.75,1.54,1.86,ivory)
  relief(B,f,-6.70,17.83,3.77,.77,.70,ivory)
  B.panel(f,'solid',-6.70,16.28,3.79,1.02,1.31,0x77898c)
  for(const depth of [2.74]){
    for(const [u,w] of [[-19.0,18.5],[4.13,19.4]]){
      B.block(f,u,14.87,depth,w,.2,.36,ivory)
      B.block(f,u,15.72,depth,w,.15,.31,stone)
      for(let i=0;i<Math.floor(w/.44);i++)B.block(f,u-w/2+.24+i*.44,15.05,depth,.09,.60,.12,stone)
    }
  }
}

function currier(B) {
  const f=frame(-693.6,-1203.9,.85,-.53)
  B.panel(f,'currier-glass',1.1,4.60,.43,13.32,4.46,0xffffff,[2.8,1])
  B.panel(f,'currier-doors',.79,.12,.55,8.48,4.28)
  for(const u of [-4.93,6.46]){
    B.panel(f,'solid',u,.10,.42,2.23,4.34,0x45616a)
    B.block(f,u,1.02,.46,2.23,.12,.12,0xa8a399)
  }
  B.block(f,.80,4.37,.57,14.15,.45,.63,0xb0a795)
  B.block(f,.80,9.02,.50,14.18,.20,.36,0xaaa28e)
  for(const u of [-3.51,5.10])B.block(f,u,.1,.54,.36,4.28,.67,0xb1a894)
  B.panel(f,'currier-sign',.76,3.64,.64,2.18,.40)
  for(let i=0;i<3;i++)B.block(f,.80,i*.11,.95-i*.26,9.26,.11,1.32-i*.33,0xaaa69e)
}

// The rectified river elevation is a 450 × 265 photograph with seven bays and
// four rows. Fold its photographed jambs, blinds, sills and concrete fins
// onto their own surfaces so the deep returns remain visible from the side.
function matherWindows(B, f, span, bottom, height, count) {
  const openings=[[5,58],[72,125],[138,191],[204,257],[269,321],[333,384],[396,447]]
  const step=265/4, floor=height/count
  const front=.94, glass=.51
  for(let row=0;row<count;row++){
    const py=(row%4)*step, ceiling=bottom+height-row*floor
    const corner=([x,y,depth])=>f.at((x/450-.5)*span,ceiling-(y-py)/step*floor,depth)
    const uv=([x,y])=>[x/450,1-y/265]
    function patch(a,b,c,d){
      for(const triangle of [[a,b,d],[b,c,d]]){
        B.tri('concrete-bands',0xffffff,triangle.map(corner),triangle.map(uv))
      }
    }
    function strip(x0,x1,top,base,depth){
      patch([x0,top,depth],[x1,top,depth],[x1,base,depth],[x0,base,depth])
    }
    openings.forEach(([start,end],i)=>{
      const x0=i?(openings[i-1][1]+start)/2:0
      const x1=i===6?450:(end+openings[i+1][0])/2
      const head=py+6.3+i*1.55, sill=py+60+i*.72
      strip(x0,start,py,py+step,front)
      strip(end,x1,py,py+step,front)
      strip(start,end,py,head,front)
      strip(start,end,sill,py+step,front)

      const left=start+2.6,right=end-5.2,top=head+2.8,base=sill-9.5
      patch([start,head,front],[end,head,front],[right,top,glass],[left,top,glass])
      patch([end,head,front],[end,sill,front],[right,base,glass],[right,top,glass])
      patch([end,sill,front],[start,sill,front],[left,base,glass],[right,base,glass])
      patch([start,sill,front],[start,head,front],[left,top,glass],[left,base,glass])

      // Every other bay has a broad concrete fin between two narrow lights.
      // In the others a slender divider moves to the opposite side of the sash.
      const fin=i%2===1,division=fin ? .48 : (i%4===0 ? .26 : .70)
      const mid=left+(right-left)*division
      const half=fin?9.2:1.8,bevel=fin?2.2:.65,projection=fin?front+.015:.77
      strip(left,mid-half,top,base,glass)
      strip(mid+half,right,top,base,glass)
      patch([mid-half,top,glass],[mid-half+bevel,top,projection],[mid-half+bevel,base,projection],[mid-half,base,glass])
      strip(mid-half+bevel,mid+half-bevel,top,base,projection)
      patch([mid+half-bevel,top,projection],[mid+half,top,glass],[mid+half,base,glass],[mid+half-bevel,base,projection])
      for(const y of [top,base]){
        B.quad('solid',0x9d856b,...[[mid-half,y,glass],[mid+half,y,glass],
          [mid+half-bevel,y,projection],[mid-half+bevel,y,projection]].map(corner))
      }
    })
  }
}

function modernTowers(B, building, house) {
  const ring=building.ring
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],width=Math.hypot(dx,dz)
    if(width<8)continue
    const area=ring.reduce((s,p,j)=>s+p[0]*ring[(j+1)%ring.length][1]-p[1]*ring[(j+1)%ring.length][0],0)
    const sign=area>0?1:-1
    const f=frame((a[0]+b[0])/2,(a[1]+b[1])/2,sign*dz,-sign*dx)
    if(house==='leverett'){
      B.panel(f,'leverett-grid',0,.22,.24,width,31.34,0xffffff,[width>22?1.02:.55,5.25])
      for(let j=1;j<=10;j++) B.block(f,0,.29+j*3.12,.28,width,.12,.21,0xaaa596)
      B.block(f,0,31.39,.24,width+.18,.24,.33,stone)
      continue
    }
    if(width<20){
      B.panel(f,'concrete-end',0,.06,.76,width,56.24,0xffffff,[1,2.05])
      continue
    }
    const span=width-2.85
    for(const side of [-1,1])B.panel(f,'solid',side*(width+span)/4,.06,.82,(width-span)/2,56.31,0xc7bda0)
    let previous=.06
    for(const [bottom,height,rows] of [[.65,14.15,5],[16.95,14.88,5],[34.02,11.24,4],[47.22,7.43,3]]){
      B.panel(f,'solid',0,previous,.82,span,bottom-previous,0xc7bda0)
      if(bottom>.7)B.panel(f,'concrete-vent',0,bottom-1.85,.84,span,1.65)
      matherWindows(B,f,span,bottom,height,rows)
      previous=bottom+height
    }
    B.panel(f,'solid',0,previous,.82,span,56.37-previous,0xc7bda0)
    for(const u of [-width/2+.16,width/2-.16])B.block(f,u,.07,.75,.30,56.22,.31,0xb3aa92)
    B.block(f,0,55.63,.76,width,.64,.28,0xc7bda4)
  }
}

function archedSash(B, f, u, base, depth, width, height) {
  const r=width/2, spring=base+height-r
  B.panel(f,'solid',u,base,depth,width,height-r,0x3f5355)
  const fan=f.at(u,spring,depth)
  for(let i=0;i<18;i++){
    const a=Math.PI*i/18,b=Math.PI*(i+1)/18
    const point=(t,radius,d)=>f.at(u+radius*Math.cos(t),spring+radius*Math.sin(t),d)
    B.tri('solid',0x4c6267,[fan,point(a,r,depth),point(b,r,depth)])
    B.quad('solid',ivory,point(a,r,depth+.04),point(a,r+.10,depth+.04),point(b,r+.10,depth+.04),point(b,r,depth+.04))
  }
  for(const side of [-1,1])B.block(f,u+side*(r+.04),base,depth+.05,.11,spring-base,.13,ivory)
  B.block(f,u,base-.09,depth+.06,width+.35,.13,.25,stone)
  for(let row=0;row<7;row++) B.block(f,u,base+(spring-base)*row/6,depth+.05,width,.045,.05,ivory)
  for(let col=1;col<6;col++) B.block(f,u-r+col*width/6,base,depth+.052,.039,spring-base,.047,ivory)
  for(let j=1;j<8;j++){
    const a=j*Math.PI/8
    trimLine(B,f,[u,spring],[u+r*Math.cos(a),spring+r*Math.sin(a)],.041,depth+.06,ivory)
  }
  B.block(f,u,spring+r-.04,depth+.08,.20,.23,.12,ivory)
}

function eliot(B) {
  const f=frame(-331.0742,70.6551,-.850,.527)
  B.panel(f,'eliot-brick',0,.32,7.20,25.34,6.19,0xffffff,[14,6])
  B.block(f,0,.12,7.20,25.62,.62,.36,0xb6afa0)
  for(let i=0;i<8;i++) archedSash(B,f,(i-3.5)*3.12,.86,7.31,1.90,4.97)
  B.block(f,0,6.42,7.18,25.47,.18,.32,stone)
  B.panel(f,'eliot-sash',0,6.62,7.20,24.88,8.95,0xffffff,[8,2])
  B.block(f,0,11.0,7.24,25.14,.085,.19,stone)
  // The 2012 courtyard film and the side photograph both show a low stone
  // terrace rail below the arched windows, with urns at the walk openings.
  const railingDepth=12.8, limestone=0xbfb5a2
  for(const sign of [-1,1]){
    const center=sign*7.32
    B.block(f,center,.06,railingDepth,10.30,.20,.40,limestone)
    B.block(f,center,.79,railingDepth,10.38,.15,.43,limestone)
    for(let i=0;i<19;i++) {
      const u=center+(i-9)*.52
      turned(B,f,u,railingDepth,[[.24,.088],[.33,.072],[.44,.115],[.60,.070],[.79,.085]],limestone,7)
    }
    for(const delta of [-5.13,0,5.13]){
      const u=center+delta
      B.block(f,u,.06,railingDepth,.41,.89,.47,limestone)
      B.block(f,u,.90,railingDepth,.52,.10,.56,stone)
    }
    turned(B,f,sign*2.19,railingDepth,[[.99,.19],[1.07,.22],[1.18,.11],[1.26,.16],[1.39,.26],[1.53,.28],[1.55,.34]],limestone,14)
  }
  for(let i=0;i<4;i++){
    const angle=Math.atan2(f.nz,f.nx)+i*Math.PI/2
    const side=frame(f.x,f.z,Math.cos(angle),Math.sin(angle))
    relief(B,side,0,24.05,5.08,1.86,1.86,stone,36)
    relief(B,side,0,24.05,5.10,1.66,1.66,0xeee8cc,36)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      trimLine(B,side,[1.38*Math.sin(a),24.05+1.38*Math.cos(a)],[1.52*Math.sin(a),24.05+1.52*Math.cos(a)],.052,5.115,0x67604d)
    }
    trimLine(B,side,[0,24.05],[-.79,24.48],.083,5.13,0x555344)
    trimLine(B,side,[0,24.05],[.36,25.23],.067,5.14,0x555344)
    B.panel(side,'eliot-lantern',0,29.70,3.62,7.10,5.89)
  }

}

function plymptonGate(B) {
  // The survey leaves a 2.66 m opening between the dining wing and Russell Hall.
  const base=frame(21.25,-95.00,-.950,-.312)
  // One edge is recessed from the neighboring masonry. Align the ironwork to
  // the measured wall faces as well as the two plan corners.
  const f={at:(u,y,d=0)=>base.at(u-.86,y,d+.73+.37*u)}
  const iron=0x272728, gold=0xc99a44, crimson=0xa32232
  function scroll(u,y,r,sign) {
    let last=[u+sign*r*1.55,y-r*1.14]
    for(let k=0;k<=18;k++){
      const angle=-.66+k*.35, radius=r*(1-k/23)
      const end=[u+sign*radius*Math.cos(angle),y+radius*Math.sin(angle)]
      trimLine(B,f,last,end,.025,.035,iron)
      last=end
    }
  }
  function flower(u,y,r) {
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      relief(B,f,u+Math.cos(a)*r*.46,y+Math.sin(a)*r*.46,.060,r*.49,r*.49,crimson,8)
    }
    relief(B,f,u,y,.075,r*.20,r*.20,gold,10)
  }
  for(const side of [-1,1]){
    for(const u of [1.05,1.29])B.block(f,side*u,.04,0,.045,2.75,.19,iron)
    for(let j=0;j<8;j++)scroll(side*1.16,.32+j*.30,.095,side*(j%2?1:-1))
    for(const d of [-.12,-.35,-.58,-.81])B.block(f,side*1.16,.05,d,.044,2.54,.047,iron)
    for(const y of [.22,1.26,2.45])B.block(f,side*1.16,y,-.46,.05,.045,.93,iron)
    for(let i=0;i<3;i++) {
      const u=.29+i*.32,y=3.48-i*.25
      scroll(side*u,y,.18,side)
      flower(side*u,y-.02,.075)
      trimLine(B,f,[side*(u-.08),y+.14],[side*(u+.03),y+.25],.035,.046,gold)
    }
  }
  for(const y of [2.60,2.70,2.86])B.block(f,0,y,0,2.64,.041,.11,iron)
  for(let i=-5;i<=5;i++)scroll(i*.216,2.77,.072,i%2?1:-1)
  for(let i=0;i<36;i++) {
    const a=i*TAU/36,b=(i+1)*TAU/36
    trimLine(B,f,[.26*Math.cos(a),3.55+.28*Math.sin(a)],[.26*Math.cos(b),3.55+.28*Math.sin(b)],.039,.045,iron)
  }
  flower(0,3.55,.17)
  for(const side of [-1,1])scroll(side*.12,3.87,.10,side)
  B.block(f,0,3.94,0,.041,.17,.06,gold)
  for(let row=0;row<6;row++) {
    const stagger=row%2===0?0:.63
    for(let j=-1;j<6;j++){
      const start=Math.max(.39,.39+stagger+j*1.27)
      const end=Math.min(7.45,.39+stagger+(j+1)*1.27)
      if(end>start)B.block(base,(start+end)/2,row*.44+.035,1.27,end-start-.016,.427,.12,
        [0xbdb6a9,0xc1baaf,0xc5beb2][(row+j+1)%3])
    }
  }
  B.block(base,3.92,2.65,1.27,7.09,.13,.23,stone)
  B.panel(base,'adams-address',1.34,1.70,1.35,.85,.22)
  // The photographed red paired door stands at the far end of this narrow passage.
  const back=-9.1
  B.block(f,0,.06,back,2.39,3.34,.25,stone)
  B.block(f,0,.11,back+.16,1.46,2.00,.12,0x762d2a)
  B.block(f,0,.13,back+.24,.028,1.95,.025,0x42312c)
  relief(B,f,0,2.12,back+.17,.73,.73,0x36383a)
  for(const side of [-1,1]){
    B.block(f,side*.93,.11,back+.18,.23,2.60,.20,ivory)
    B.block(f,side*.37,1.53,back+.24,.45,.4,.03,0x292c30)
    trimLine(B,f,[0,2.12],[side*.51,2.63],.032,back+.20,ivory)
  }
  gable(B,f,0,3.25,back+.21,2.66,.59,'solid',ivory)
  B.panel(f,'adams-passage-door',0,.10,back+.28,2.33,3.20)
}

function adams(B) {
  const randolph=frame(-25,-85,-.32,.95)
  // Alternating faceted bays and Flemish gables extend along Bow Street.
  for(const u of [-7.0,7.16,21.27]){
    B.panel(randolph,'eliot-brick',u,13.47,.90,4.28,1.48,0xa98b77,[2.7,1.0])
    const outline=[[-2.14,14.92],[-2.14,15.39],[-1.61,15.39],[-1.61,15.88],[-1.24,15.88],[-1.24,16.31],[0,17.41],[1.24,16.31],[1.24,15.88],[1.61,15.88],[1.61,15.39],[2.14,15.39],[2.14,14.92]]
    for(let i=1;i<outline.length;i++){
      const a=outline[i-1],b=outline[i]
      B.tri('solid',brick,[randolph.at(u,14.88,.90),randolph.at(u+a[0],a[1],.90),randolph.at(u+b[0],b[1],.90)])
      trimLine(B,randolph,[u+a[0],a[1]],[u+b[0],b[1]],.12,.95,0xb48b71)
    }
    archedSash(B,randolph,u,13.98,1.02,1.15,1.71)
    for(const dy of [3.88,7.15,10.47,13.70])B.block(randolph,u,dy,.91,4.52,.13,.35,0xb39984)
  }
  const claverly=frame(-45.5,-116.8,.95,.33)
  B.panel(claverly,'claverly-front',0,.38,.39,36.80,18.18)
  B.block(claverly,0,18.29,.43,37.19,.29,.64,0x9c8368)
  const west=frame(24.05,-103.6,-.95,-.31)
  B.panel(west,'westmorly-plympton',0,.10,.40,10.48,8.96)
  B.block(west,0,8.94,.41,10.57,.15,.21,0x715349)
  const wing=frame(22.35,-97.3,-.95,-.31)
  B.panel(wing,'westmorly-wing',-.90,.08,.68,2.58,5.90)
  const bow=frame(40.1,-63.9,-.314,.949)
  B.panel(bow,'westmorly-arches',0,.08,.42,10.97,4.81)
  gable(B,bow,0,4.89,.52,11.13,2.39,'solid',ivory)
  relief(B,bow,0,5.83,.60,.48,.51,stone)
  relief(B,bow,0,5.83,.63,.37,.40,0x586063)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    trimLine(B,bow,[0,5.83],[.37*Math.cos(a),5.83+.4*Math.sin(a)],.038,.65,ivory)
  }
  for(const u of [-4.40,-.39,2.64,5.04])turned(B,bow,u,.48,
    [[.06,.32],[.19,.34],[.25,.28],[4.52,.24],[4.58,.31],[4.76,.32],[4.83,.36]],stone)
  plymptonGate(B)
}

function dunster(B) {
  const f=frame(86.9103,254.6805,-.914,.406)
  gable(B,f,0,16.77,7.36,22.73,3.43,'dunster-pediment')
  for(const u of [-6.50,-3.25,0,3.25,6.50])archedSash(B,f,u,6.17,7.14,1.72,3.60)
  dunsterTower(B,f)
}

function lowell(B){
  const f=frame(-100.588,-14.311,-.382,.924)
  lowellTower(B,f)
  // The upper terrace has a limestone balustrade with turned posts in front of the brick stacks.
  for(const side of [-1,1]){
    const center=side*9.45
    B.block(f,center,14.68,5.98,7.30,.21,.52,stone)
    B.block(f,center,15.81,6.0,7.31,.18,.47,ivory)
    for(let i=0;i<13;i++){
      const u=center-3.36+i*.56
      turned(B,f,u,6.00,[[14.85,.12],[14.97,.10],[15.14,.14],[15.35,.18],[15.53,.085],[15.72,.072],[15.84,.14]],0xd9d1bd,7)
    }
  }
  for(const [x,z,nx,nz] of [[-100.588,-14.311,-.382,.924],[-100.588,-14.311,.382,-.924]]){
    const side=frame(x,z,nx,nz)
    B.panel(side,'lowell-lunette',0,15.20,6.57,2.55,1.24)
  }
}

function winthrop(B) {
  const f=frame(-136.56,79.24,-.32,.948)
  B.panel(f,'solid',0,12.59,1.65,16.39,2.59,0xcac3ae)
  for(const u of [-5.44,-2.72,0,2.72,5.44]){
    B.panel(f,'solid',u,12.61,1.69,2.16,2.42,0xc1b8a5)
    relief(B,f,u,13.84,1.72,.88,1.18,ivory,32)
    relief(B,f,u,13.84,1.73,.60,.92,0x4d5351,32)
    for(const col of [-.23,.20])B.block(f,u+col,13.05,1.76,.046,1.60,.055,ivory)
    for(const row of [-.39,.09,.52])B.block(f,u,13.84+row,1.76,1.01,.042,.05,ivory)
    for(let i=0;i<26;i++){
      const t=i*TAU/26, rx=(.73+.04*Math.cos(t*4)),ry=1.03
      relief(B,f,u+rx*Math.cos(t),13.84+ry*Math.sin(t),1.78,.077,.115, i%2?0xc6bba1:0xe0d7bf,8)
    }
    for(const sign of [-1,1]){
      trimLine(B,f,[u+sign*.57,14.64],[u+sign*.99,14.40],.09,1.80,ivory)
      trimLine(B,f,[u+sign*.99,14.40],[u+sign*.89,14.16],.08,1.80,ivory)
    }
  }
  B.block(f,0,12.35,1.61,16.76,.23,.58,stone)
  B.block(f,0,15.19,1.62,16.77,.28,.62,ivory)
}

function quincy(B) {
  // The New Quincy court has deep horizontal galleries while the street elevation
  // uses the asymmetric sequence of red infill and sash visible in its reference.
  const stoneHall=frame(-37.20,47.8,-.92,-.40)
  B.panel(stoneHall,'stone-portal',0,.06,.51,4.85,5.20)
  const f=frame(22.40,47.00,-.92,-.40)
  for(let j=0;j<6;j++){
    const y=2.6+j*3.02
    B.block(f,0,y,.40,46.89,.20,.83,0xc4bbab)
    for(let i=0;i<8;i++){
      const u=(i-3.5)*5.71
      B.panel(f,'solid',u,y+.25,.13,4.21,1.45,0x515752)
      B.block(f,u,y+.58,.73,4.31,.10,.13,0x807a70)
      B.block(f,u,y+.87,.73,4.31,.07,.11,0x8c8276)
      for(const offset of [-1.68,0,1.68])B.block(f,u+offset,y+.21,.72,.05,.68,.09,0x867a6b)
    }
  }
  for(let i=0;i<9;i++)B.block(f,(i-4)*5.71,2.45,.48,.26,18.27,.67,0xaca494)
}

export async function addHouseUpgrades(THREE, scene, world) {
  const B=makeGeometry(THREE,scene)
  const data=new Float32Array(await loadAsset(new URL('../assets/structures.bin',import.meta.url),'arrayBuffer'))
  for(const model of world.meshes){
    if(/^206-(6|8|12|14|17|18)$/.test(model.id)){
      B.setHouse('cabot')
      surveyWall(B,data,model,'cabot-sash',3.10,3.32,2.4,15.1)
    } else if(/^206-(1|2|4|9|10)$/.test(model.id)){
      B.setHouse('pforzheimer')
      surveyWall(B,data,model,'moors-sash',3.36,3.31,2.5,15.0)
    } else if(/^206-(3|7|11|15)$/.test(model.id)){
      B.setHouse('currier')
      surveyWall(B,data,model,'currier-bay',5.58,3.33,2.0,18.15)
    } else if(model.id==='438-1'){
      B.setHouse('quincy')
      surveyWall(B,data,model,'quincy-windows',9.27,8.92,2.2,20.7)
    }
  }
  for(const b of world.buildings){
    if(b.id==='498-2'||b.id==='498-6'){
      B.setHouse('leverett')
      modernTowers(B,b,'leverett')
    }
    if(b.id==='513-4'){
      B.setHouse('mather')
      modernTowers(B,b,'mather')
    }
  }
  for(const [id,model] of Object.entries({adams,cabot,currier,dunster,eliot,lowell,pforzheimer:moors,quincy,winthrop})){
    B.setHouse(id)
    model(B,world)
  }
  B.finish()
  addRiverStreets(THREE, scene, makeGeometry)
}

export { frame as elevationFrame, makeGeometry as createElevationBatch }
