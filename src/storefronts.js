import {createElevationBatch,elevationFrame} from './house-upgrades.js'

const textureRoot = new URL('../assets/storefronts/', import.meta.url)

// Left and right are defined from the sidewalk. The endpoints and eaves are
// Cambridge survey coordinates. Window widths and reveals follow the photographs.
function wall(left, right) {
  const [x,z] = left, dx=right[0]-x, dz=right[1]-z
  return elevationFrame(x,z,-dz,dx)
}

const dark = 0x272a29, bronze=0xb79d71, ivory=0xd3bf9b, brown=0x9a765a
function casing(B,f,u,y,w,h,d,color,thick=.10) {
  for (const side of [-1,1]) B.block(f,u+side*(w/2-thick/2),y,d,thick,h,.22,color)
  B.block(f,u,y+h-thick,d,w,thick,.22,color)
}

function blade(B,f,u,y,diameter,mat,round,near=.48) {
  const far=near+diameter
  if (round) {
    B.block(f,u,y+diameter+.075,.15+far/2,.065,.05,far,dark)
    for(const t of [.22,.78])
      B.block(f,u,y+diameter-.09,near+diameter*t,.045,.19,.045,dark)
  } else {
    for (const h of [y+.10,y+diameter-.10])
      B.block(f,u,h,(near+.16)/2,.075,.045,near-.12,dark)
  }
  // Each face has its own outward-facing lettering. Neither side reads backwards.
  if(!round) B.block(f,u,y,(near+far)/2,.11,diameter,diameter,dark)
  const face=(a,b,thickness)=>B.quad(mat,0xffffff,
    f.at(u+thickness,y,a),f.at(u+thickness,y,b),
    f.at(u+thickness,y+diameter,b),f.at(u+thickness,y+diameter,a))
  face(far,near,.058)
  face(near,far,-.058)
}

function mountAuburn(B) {
  B.setHouse('71–67 Mount Auburn Street')
  const f=wall([-120.70,-117.10],[-98.13,-109.62])
  const width=23.78
  B.panel(f,'mount-upper',width/2,3.93,.14,width,6.37,0xffffff,[2.5,1])
  for(const [u,depth,w,low] of [[3.13,-.42,2.20,10.94],[7.47,-.52,2.2,11.08],
    [12.08,-.49,2.24,11.03],[16.76,-.56,2.16,11.14],[21.14,-.42,2.27,10.94]]) {
    B.panel(f,'mount-dormer',u,low,depth+.07,w,12.26-low)
  }
  B.block(f,width/2,3.84,.23,width,.13,.22,0xb4a28c)
  B.block(f,width/2,3.95,.27,width,.09,.34,0xe2cdb2)
  // The sheet of photographed brick behind the shops remains between each bay.
  B.panel(f,'mount-brick',width/2,.06,.13,width,3.82,0xffffff,[11.4,1.8])
  function bay(u,w,texture) {
    B.block(f,u,.12,.20,w,.57,.18,brown)
    B.panel(f,texture,u,.68,.23,w-.13,2.98)
    casing(B,f,u,.12,w,3.59,.33,ivory,.085)
    B.block(f,u,.63,.32,w,.085,.22,ivory)
    B.block(f,u,3.66,.41,w+.15,.10,.39,brown)
    B.block(f,u,3.76,.39,w+.23,.09,.40,ivory)
  }
  // From Holyoke the photographed sequence is paired arched doors, the
  // single recessed shop at 71, and paired arched doors again at the cleaners.
  bay(1.51,2.42,'holyoke-display')
  for(const u of [3.44,4.57]) {
    B.panel(f,'hsa-entry',u,.12,.17,1.05,3.5)
    casing(B,f,u,.12,1.13,3.54,.34,ivory,.07)
  }
  bay(6.36,2.41,'holyoke-display')
  const playa=10.93
  bay(playa-1.90,2.05,'playa-display')
  bay(playa+1.90,2.05,'playa-display')
  B.panel(f,'playa-door',playa,.11,.17,1.46,3.5)
  casing(B,f,playa,.12,1.65,3.54,.37,ivory,.105)
  B.block(f,playa,.08,.32,1.58,.085,.47,0x8c8275)
  B.block(f,playa,3.66,.40,1.85,.12,.38,brown)
  B.block(f,playa,3.78,.39,1.91,.08,.4,ivory)
  B.panel(f,'playa-feather',playa-1.50,.12,.76,.90,2.83)
  blade(B,f,7.77,3.05,.9144,'playa-round',true,.1524)
  // Harvard Student Agencies' storefront and the adjacent Burke-McCoy Hall.
  bay(16.09,3.14,'playa-hsa-display')
  for (const u of [18.61,19.78]) {
    B.panel(f,'hsa-entry',u,.11,.18,1.08,3.51)
    casing(B,f,u,.13,1.16,3.55,.32,ivory,.065)
  }
  blade(B,f,19.30,2.92,.68,'hsa-round',true,.19)
  B.panel(f,'burke-door',22.56,.12,.19,1.14,2.60)
  casing(B,f,22.56,.09,1.38,2.8,.36,ivory,.12)
  B.panel(f,'burke-plaque',21.36,1.59,.24,.69,.44)
  B.panel(f,'hsa-plaque',21.36,1.02,.24,.69,.44)
  const side=wall([-116.45,-126.68],[-120.70,-117.10])
  B.panel(side,'holyoke-upper',5.24,3.96,.13,10.48,6.34,0xffffff,[3,1])
  B.panel(side,'mount-brick',5.24,.1,.13,10.48,3.84,0xffffff,[5,1.7])
  for (const u of [2.00,5.15,8.35]) {
    B.panel(side,'holyoke-display',u,.38,.18,2.50,3.19)
    casing(B,side,u,.27,2.72,3.36,.30,ivory)
  }
  B.block(side,5.24,3.81,.28,10.48,.16,.32,ivory)
}

function brattle(B) {
  B.setHouse('The Abbot • Brattle Street')
  const east=wall([-223.60,-261.79],[-238.93,-258.26])
  const center=wall([-240.52,-257.66],[-257.85,-254.02])
  const west=wall([-259.42,-253.25],[-274.15,-250.10])
  B.panel(east,'brattle-east',7.86,4.34,.15,15.73,11.76,0xffffff,[2,1])
  B.panel(east,'abbot-street-glass',7.86,.15,.15,15.73,4.21,0xffffff,[3,1])
  for(const u of [.13,5.25,10.49,15.58]) B.block(east,u,.12,.29,.32,4.26,.38,0xaa9e88)
  B.block(east,7.86,4.28,.34,15.73,.17,.36,0xc4bbaa)
  B.panel(center,'brattle-center',8.86,4.32,.17,17.72,11.28)
  B.panel(center,'jefe-granite',8.86,.08,.21,17.72,4.30,0xffffff,[15,4])
  B.block(center,8.86,4.26,.30,17.72,.11,.39,0x504f4b)
  for(const [a,b] of [[[-238.93,-258.26],[-240.52,-257.66]],[[-257.85,-254.02],[-259.42,-253.25]]]) {
    const reveal=wall(a,b),width=Math.hypot(b[0]-a[0],b[1]-a[1])
    B.panel(reveal,'mount-brick',width/2,.09,.22,width,15.55,0x805856,[.8,6])
  }
  const puerta=1.10
  B.panel(center,'jefe-door',puerta,.10,.225,1.00,3.48)
  casing(B,center,puerta,.12,1.21,3.53,.40,dark,.08)
  // The 14 Brattle door is separate from the pair of brass-framed windows.
  for (const [u,tex] of [[3.85,'jefe-left-display'],[7.74,'jefe-right-display']]) {
    B.panel(center,tex,u,.28,.238,3.23,3.31)
    casing(B,center,u,.21,3.36,3.47,.37,bronze,.058)
    B.block(center,u,.20,.36,3.37,.09,.20,0x645d50)
  }
  B.panel(center,'jefe-letters',5.79,3.64,.355,5.74,.57)
  blade(B,center,1.95,2.26,.73,'jefe-blade',false)
  B.panel(center,'brattle-chase',13.58,3.65,.34,6.80,.58)
  B.panel(center,'jefe-bank-entry',11.59,.13,.23,3.15,3.42)
  casing(B,center,11.59,.12,3.22,3.46,.45,dark)
  B.panel(center,'abbot-street-glass',15.55,.14,.24,3.12,3.41)
  casing(B,center,15.55,.12,3.25,3.46,.37,dark)
  B.panel(west,'brattle-cava',7.54,4.35,.17,15.07,11.25)
  B.panel(west,'cava-fascia',7.54,3.52,.38,15.07,.88)
  B.block(west,7.54,3.48,.32,15.06,.075,.36,0x9f9c94)
  // The restaurant's gold cylindrical columns separate the broad glass displays.
  B.panel(west,'cava-counter',3.07,.28,.15,6.14,3.22)
  B.panel(west,'cava-right',10.60,.27,.15,8.92,3.23)
  for (const u of [1.10,6.06,12.10]) {
    const radius=.24
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6
      const point=(ang,h)=>west.at(u+radius*Math.cos(ang),h,.25+radius*Math.sin(ang))
      B.quad('solid',0xb79569,point(b,.09),point(a,.09),point(a,3.51),point(b,3.51))
    }
  }
  B.block(west,7.54,.12,.23,15.06,.11,.25,0x746f68)
  // The licensed second dining-room entrance is on JFK. A location photo
  // has not been registered there; the address is documented in the guide.
}

export function addStorefronts(THREE,scene) {
  const batch=createElevationBatch(THREE,scene,textureRoot,'Harvard Square storefronts')
  mountAuburn(batch)
  brattle(batch)
  batch.finish()
  const storefronts=scene.getObjectByName('Harvard Square storefronts')
  for(const mesh of storefronts.children) {
    if (!mesh.name.endsWith('/playa-round')) continue
    mesh.material.emissive.set(0xffffff)
    mesh.material.emissiveMap=mesh.material.map
    mesh.material.emissiveIntensity=.32
  }
}
