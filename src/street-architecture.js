// Per-address observations and measured wall registrations are built from the
// corresponding city assessor photograph. Coordinates are metres east and south.
import { profiles, supplementalFronts } from './street-profiles.js'
import {streetPhotoDetails} from './street-openings.js'
export {drawStreetPhotoWall} from './street-openings.js'

const clamp = (number, low, high) => Math.max(low, Math.min(high, number))
const molded = new Set(['porch', 'veranda', 'twin', 'pediment', 'hood', 'bay'])
const campusModels = new Set(['349-2', '349-1', '389-13', '349-18', '266-20', '357-2'])

export function streetStyle(building, style) {
  const p = profiles[building.id]
  if (!p || campusModels.has(building.id)) return style
  const siding = p.cladding === 'wood'
  const plain = siding ? 'wood' : p.cladding === 'brick' ? 'brick' : 'stone'
  const eave = p.eave > 2.3 * p.stories ? p.eave : building.eave || p.eave
  return {
    ...style,
    facade: p.material,
    wall: 'street-base-' + plain,
    wallColor: parseInt(p.tint,16),
    streetProfile: p,
    streetFloor: clamp(p.eave / p.stories, 2.4, 6.4),
    plainColor: parseInt(p.color, 16),
    bay: clamp(p.width / p.bays, siding ? 1.9 : 1.55, siding ? 3.8 : 5.2),
    floor: clamp((eave - 0.45) / p.stories, 2.65, 5.4),
    classic: false,
    slate: siding || (p.stories <= 3 && molded.has(p.entry)),
  }
}

export function streetWallUV(style, vertex, wallX, wallZ) {
  const p = style.streetProfile
  if (!p) return null
  const [x,z,tx,tz,nx,nz] = p.frame
  if (Math.abs(tx*wallX+tz*wallZ)<.75 || Math.abs((vertex[0]-x)*nx+(vertex[2]-z)*nz)>1.9) return null
  const bays = Math.min(p.bays,Math.max(1,Math.round(p.width/1.55)))
  return v => [((v[0]-x)*tx+(v[2]-z)*tz-p.start)*bays/(4*p.width), v[1]/(4*style.streetFloor)]
}

// The retail ground floor occupies one full measured storey. Split actual city
// triangles at its ceiling so residential sash windows never peek over display glass.
export function drawStreetShopWall(builder, style, vertices, uv) {
  if (!uv || style.streetProfile?.entry !== 'shop' || style.streetProfile.dedicated) return false
  const ceiling = style.streetFloor
  if (vertices.every(p => p[1] >= ceiling)) return false
  const stripUV = p => [uv(p)[0], p[1] / ceiling]
  function clip(keepAbove) {
    const polygon = []
    let previous = vertices[2]
    for (const current of vertices) {
      const prevInside = keepAbove ? previous[1] >= ceiling : previous[1] <= ceiling
      const inside = keepAbove ? current[1] >= ceiling : current[1] <= ceiling
      if (inside !== prevInside) {
        const fraction = (ceiling - previous[1]) / (current[1] - previous[1])
        polygon.push(previous.map((n, i) => n + (current[i] - n) * fraction))
      }
      if (inside) polygon.push(current)
      previous = current
    }
    const material = keepAbove ? style.facade : 'street-shopfront'
    const color = keepAbove ? style.wallColor : 0xf1efea
    const coords = keepAbove ? uv : stripUV
    for (let i = 1; i + 1 < polygon.length; i++) {
      const a = polygon[0], b = polygon[i], c = polygon[i + 1]
      builder.tri(material, color, a, b, c, coords(a), coords(b), coords(c))
    }
  }
  clip(false)
  if (vertices.some(p => p[1] > ceiling)) clip(true)
  return true
}

// Place the picked piece of photograph directly on clipped, measured wall
// triangles. UVs follow the neighboring facet over projecting or recessed bays.
function photo(B, profile) {
  const slot = profile.patch[0]
  const left = ((slot % 8) * 256 + 6.5) / 2048
  const bottom = 1 - (Math.floor(slot / 8) * 256 + 249.5) / 2048
  const scale = 243 / 2048
  const vertices = profile.triangles
  for (let i = 0; i < vertices.length; i += 3) {
    const triangle = vertices.slice(i, i + 3)
    B.tri('street-fronts', 0xffffff,
      ...triangle.map(v => v.slice(0, 3)),
      ...triangle.map(v => [left + v[3] * scale, bottom + v[4] * scale]))
  }
}

function entrance(B, p) {
  const [cx, cz, tx, tz, nx, nz, width, height] = p.entryFrame || p.frame
  if (width < 1.6 || height < 2.4) return
  const point = (u, y, out) => [cx + tx * u + nx * out, y, cz + tz * u + nz * out]
  function panel(mat, col, left, right, low, high, out) {
    B.quad(mat, col, point(left,low,out), point(right,low,out), point(right,high,out), point(left,high,out))
  }
  function ledge(col, left, right, low, high, back, front) {
    const a=point(left,low,back), b=point(right,low,back), c=point(right,high,back), d=point(left,high,back)
    const e=point(left,low,front), f=point(right,low,front), g=point(right,high,front), h=point(left,high,front)
    B.quad('solid',col,e,f,g,h)
    B.quad('solid',col,d,h,g,c)
    B.quad('solid',col,a,b,f,e)
    B.quad('solid',col,a,e,h,d)
    B.quad('solid',col,f,b,c,g)
  }
  const col = parseInt(p.color,16)
  const trim = p.cladding === 'wood' ? 0xe8e3d4 : p.cladding === 'brick' ? 0xb9a188 : 0xaaa89d
  const hasLowPhoto = p.patch && p.patch[3] * p.eave < 3.15
  const commercial = p.entry === 'shop' || p.entry === 'garage'
  const floor = clamp(p.eave / p.stories, 2.7, 4.6)
  // A photo from the first storey often includes the entire entrance surround.
  if (commercial || !hasLowPhoto) {
    if (commercial) {
      const garage = p.entry === 'garage'
      const bays = clamp(Math.round(width / (garage ? 4.1 : 2.85)), 1, 14)
      const cell = (width - .30) / bays, doorBay = Math.floor(bays / 2)
      const top = Math.min(height-.1, floor*.85)
      for (let i=0;i<bays;i++) {
        const left=-width*.5+.15+i*cell, right=left+cell
        const base = garage ? .14 : i === doorBay ? .12 : .46
        panel('solid', garage?0x756962:0x474f50,left+.09,right-.09,base,top,.011)
        panel(garage?'solid':'street-retail-glass', garage?0x71594c:0xffffff,left+.16,right-.16,base+.08,top-.1,.016)
        if (garage) {
          for(let y=.56;y<top;y+=.32) panel('solid',0x61534a,left+.16,right-.16,y,y+.032,.019)
        } else {
          panel('solid',0x918f82,(left+right)*.5-.024,(left+right)*.5+.024,base,top,.022)
          panel('solid',0x878478,left+.09,right-.09,top-.54,top-.49,.022)
          if (i===doorBay)panel('solid',0xd3cab1,(left+right)*.5+.12,(left+right)*.5+.16,1.12,1.48,.025)
        }
      }
      if (!p.patch || p.patch[3]*p.eave>top+.5) ledge(trim,-width*.5+.1,width*.5-.1,top,top+.12,.05,.21)
    } else {
      const twin=p.entry==='twin'
      const wide=Math.min(width-.25,twin?2.65:p.entry==='arched'?1.94:1.42)
      const rise=p.cladding==='wood' ? .27 : .13
      const doorH=Math.min(height-.32,p.entry==='arched'?2.72:2.39)
      for (let i=0;i<(twin?2:1);i++) {
        const left=-wide*.5 + (twin?i*wide*.5:0),right=left+wide/(twin?2:1)
        panel('solid',trim,left,right,rise,doorH,.084)
        panel('door',p.cladding==='wood'?0xd8bfb0:0xdfd6c3,left+.11,right-.11,rise+.06,doorH-.13,.09)
      }
      ledge(0x9d9689,-wide*.56,wide*.56,.05,rise,.06,.42)
      if (molded.has(p.entry)) {
        const porch=['porch','veranda','twin'].includes(p.entry), deep=porch ? .82 : .42
        const spread=Math.min(width-.1,p.entry==='veranda'?width*.88:wide+.62)
        const top=doorH+.22
        ledge(trim,-spread*.5,spread*.5,top-.14,top,.04,deep)
        if (porch) {
          for (const side of [-1,1]) {
            const post=side*(spread*.5-.12)
            ledge(trim,post-.065,post+.065,rise,top-.08,deep-.13,deep)
          }
        }
        if (p.entry==='pediment'||p.entry==='hood') {
          B.tri('solid',trim,point(-spread*.505,top,.4),point(spread*.505,top,.4),point(0,top+.30,.4))
        }
      }
    }
  }
  // Avoid placing opaque geometry over a photographed cornice or projecting into a gable.
  if (p.stories>1 && height>floor*1.6 && !p.patch && width>3.5 && p.cladding!=='glass') {
    ledge(p.cladding==='wood'?trim:col,-width*.5+.06,width*.5-.06,height-.23,height-.09,.035,.21)
  }
}

export function streetFace(builder, building) {
  if (streetPhotoDetails(builder,building.id)) {
    // The restored Art Deco lighting at 23 Church Street is the only transparent wall graphic in this set.
    if (building.id === '319-24') photo(builder,supplementalFronts[building.id])
    return
  }
  const extra = supplementalFronts[building.id]
  if (extra) {
    photo(builder, extra)
    return
  }
  const profile = profiles[building.id]
  if (!profile || profile.dedicated || campusModels.has(building.id)) return
  if (!profile.entryUnplaced) entrance(builder, profile)
  if (profile.patch) photo(builder, profile)
}
