import {createElevationBatch,elevationFrame} from './house-upgrades.js'

const root=new URL('../assets/square-shops/',import.meta.url)
const red=0xbb292e,iron=0x383a37,cream=0xd7cfb9
const tau=2*Math.PI
function wall(a,b) {return elevationFrame(a[0],a[1],a[1]-b[1],b[0]-a[0])}
function surface(B,f,mat,l,r,y1,y2,d1,d2,col=0xffffff) {
  B.quad(mat,col,f.at(l,y1,d1),f.at(r,y1,d1),f.at(r,y2,d2),f.at(l,y2,d2))
}
function roundPost(B,f,u,y,d,radius,height,color,segments=12) {
  for(let i=0;i<segments;i++){
    const a=tau*i/segments,b=tau*(i+1)/segments
    const point=(angle,h)=>f.at(u+radius*Math.cos(angle),h,d+radius*Math.sin(angle))
    B.quad('solid',color,point(b,y),point(a,y),point(a,y+height),point(b,y+height))
  }
}
function sign(B,f,u,y,size,mat,round=false) {
  const d0=.39,d1=d0+size,high=round?size:size*1.48,thick=.048
  B.block(f,u,y+high+.075,(d1+.15)/2,.058,.055,d1-.15,iron)
  for(const d of [d0+.10,d1-.10])B.block(f,u,y+high-.025,d,.032,.15,.032,iron)
  if(!round)B.block(f,u,y,(d0+d1)/2,thick*1.85,high,size,0x434338)
  for(const side of [-1,1]){
    const from=side>0?d1:d0,to=side>0?d0:d1
    B.quad(mat,0xffffff,f.at(u+side*thick,y,from),f.at(u+side*thick,y,to),
      f.at(u+side*thick,y+high,to),f.at(u+side*thick,y+high,from))
  }
}
function bistroTable(B,f,u,d) {
  roundPost(B,f,u,.1,d,.045,.61,iron,8)
  const y=.74,r=.39
  for(let j=0;j<16;j++){
    const p=a=>f.at(u+r*Math.cos(a),y,d+r*Math.sin(a))
    B.tri('solid',0x64665c,[f.at(u,y,d),p(tau*j/16),p(tau*(j+1)/16)])
  }
  for(const side of [-1,1]) {
    const v=u+side*.66
    for(const du of [-.14,.14])for(const dz of [-.14,.14])
      B.block(f,v+du,.09,d+dz,.022,.35,.022,iron)
    B.block(f,v,.43,d,.35,.045,.35,0x69675b)
    B.block(f,v+side*.17,.44,d,.023,.34,.34,iron)
  }
}

function cardullos(B) {
  B.setHouse('Cardullo’s Gourmet Shoppe • 6 Brattle Street')
  const f=wall([-237.35,-275.66],[-197.86,-284.32])
  // The 8.9 m awning projection is separately delineated in the city plan.
  B.panel(f,'cardullo-upper',20.21,4.35,.27,40.43,7.96,0xffffff,[3.4,1])
  B.block(f,20.21,3.65,.26,40.43,.73,.34,0xd2cdc0)
  B.block(f,20.21,4.22,.39,40.43,.15,.43,0xe3ded2)
  B.panel(f,'topdrawer',16.60,.13,.29,4.75,3.42)
  B.panel(f,'joe-window',27.35,.24,.22,9.70,2.96)
  B.panel(f,'joe-door',33.06,.12,.23,1.73,3.04)
  B.panel(f,'joe-sign',31.40,3.01,.33,4.82,.68)
  for(const u of [19.16,22.49,30.87,34.07,39.96])B.block(f,u,.12,.33,.28,3.63,.28,0xd4cfbf)
  const l=5.12,r=14.15,m=(l+r)/2
  B.block(f,m,.12,.13,r-l,3.69,.20,0xd2c9b4)
  for(const u of [7.26,11.94]) {
    B.panel(f,'cardullo-display',u,.47,.245,3.80,2.26)
    B.block(f,u,.40,.27,3.80,.11,.13,0x77776c)
    for(const pos of [-1.6,0,1.6])B.block(f,u+pos,.48,.29,.045,2.25,.07,0xd0c9b8)
  }
  for(const u of [8.57,10.34]){
    B.panel(f,'cardullo-door',u,.12,.33,.95,2.58)
    for(const side of [-1,1])B.block(f,u+side*.49,.12,.40,.06,2.58,.18,0xc8c5b8)
  }
  B.block(f,m,.1,.42,.56,2.72,.32,0xcdc6b6)
  B.panel(f,'cardullo-number',m,.94,.60,.47,1.56)
  // Sloping red fabric, black message valance, and stitched side panels.
  surface(B,f,'cardullo-canopy',l,r,2.78,3.72,1.54,.22)
  B.panel(f,'cardullo-valance',m,2.50,1.54,r-l,.29)
  for(const u of [l,r]) B.tri('solid',0x842737,[f.at(u,2.54,.25),f.at(u,2.78,1.54),f.at(u,3.72,.22)])
  for(const u of [6.53,12.88])bistroTable(B,f,u,1.21)
}

function felipes(B) {
  B.setHouse('Felipe’s Taqueria • 21 Brattle Street')
  // The field survey records the metal canopy separately from its backing wall.
  const f=wall([-290.58,-270.57],[-284.70,-269.42])
  const w=5.99,m=w/2
  B.block(f,m,.09,.17,w,.54,.32,0x555654)
  B.panel(f,'felipe-glass',2.14,.57,.16,4.12,2.45)
  for(const u of [.10,1.10,2.18,3.28,4.23]) B.block(f,u,.52,.27,.135,2.55,.18,0x775e43)
  B.panel(f,'felipe-door',5.00,.12,.13,1.25,2.93)
  for(const u of [4.32,5.68])B.block(f,u,.11,.38,.12,2.96,.57,0x564736)
  B.panel(f,'felipe-sign',m,3.26,-.02,w,.96)
  B.panel(f,'felipe-cornice',m,4.22,.12,w,1.36,0xffffff,[4,1])
  surface(B,f,'felipe-metal',-.04,w+.04,2.89,3.30,1.11,-.02)
  for(let i=0;i<8;i++){
    const u=i*w/7
    surface(B,f,'solid',u-.018,u+.018,2.92,3.32,1.12,-.015,0x4c4e4c)
  }
  // Continuous low retail frontage on both sides of the restaurant.
  const left=wall([-299.58,-273.88],[-291.09,-272.23])
  const right=wall([-283.30,-270.25],[-274.63,-269.57])
  for(const [side,length] of [[left,8.65],[right,8.69]]) {
    B.panel(side,'felipe-cornice',length/2,3.68,.14,length,1.91,0xffffff,[6,1])
    B.panel(side,'solid',length/2,.11,.19,length,3.60,0x645c50)
    for(const u of [.20,length/2,length-.20])B.block(side,u,.1,.33,.36,5.48,.33,0xb1ab9e)
  }
  for(const [a,b] of [[[-291.09,-272.23],[-290.58,-270.57]],[[-284.70,-269.42],[-283.30,-270.25]]]){
    const join=wall(a,b),length=Math.hypot(b[0]-a[0],b[1]-a[1])
    B.panel(join,'solid',length/2,.10,.27,length+.05,5.48,0xb1ab9e)
  }
  B.panel(left,'solid',4.32,.25,.24,8.24,2.52,0x596669)
  for(const u of [.47,2.14,4.31,6.46,8.15])B.block(left,u,.25,.29,.075,2.61,.10,0x3c3e3a)
  B.panel(left,'solid',4.32,3.01,.24,8.15,.56,0x393e40)
  B.panel(right,'rayban',2.12,2.90,.25,3.76,.78)
  B.panel(right,'rebekah-glass',2.12,.19,.25,3.74,2.69)
  B.panel(right,'rebekah-sign',6.49,2.90,.25,3.87,.78)
  B.panel(right,'rebekah-glass',6.49,.19,.25,3.87,2.66)
  surface(B,right,'solid',4.56,8.42,2.54,2.90,.86,.24,0x282927)
  for(const [u,d] of [[.13,2.07],[5.92,2.05]]) {
    bistroTable(B,f,u,d)
    roundPost(B,f,u,.67,d,.023,1.82,0x686359,8)
    for(let j=0;j<8;j++){
      const pt=(a,y)=>f.at(u+1.02*Math.cos(a),y,d+1.02*Math.sin(a))
      B.tri('solid',j%2?0xe8c552:0xefce62,[f.at(u,2.65,d),pt(tau*j/8,2.38),pt(tau*(j+1)/8,2.38)])
      B.quad('solid',0xdab94c,pt(tau*j/8,2.24),pt(tau*(j+1)/8,2.24),pt(tau*(j+1)/8,2.38),pt(tau*j/8,2.38))
    }
  }
  for(const u of [1.56,3.06,4.55]) {
    B.block(f,u,4.42,.17,.045,.07,.55,iron)
    B.block(f,u,4.22,.42,.045,.23,.045,iron)
    B.block(f,u,4.19,.42,.19,.06,.17,iron)
  }
}

function pinocchios(B) {
  B.setHouse('Pinocchio’s Pizza & Subs • 74 Winthrop Street')
  const street=wall([-266.65,-112.03],[-280.25,-120.58])
  const entry=wall([-267.96,-110.13],[-266.65,-112.03])
  const side=wall([-265.39,-108.58],[-268.27,-110.40])
  B.panel(street,'pino-white',8.03,.06,.12,16.06,4.36,0xffffff,[20,1.6])
  B.panel(street,'pino-upper',8.03,4.42,.16,16.06,7.15,0xffffff,[3.15,1])
  B.panel(street,'pino-window',2.81,1.02,.22,3.85,2.52)
  B.block(street,2.81,.96,.28,4.00,.12,.22,red)
  B.panel(street,'pino-second',6.41,.14,.24,.95,2.69)
  sign(B,street,4.60,3.48,.65,'pino-sign')
  B.panel(entry,'pino-white',1.15,.08,.15,2.31,4.39,0xffffff,[2.1,4])
  B.panel(entry,'pino-door',1.24,.31,.18,1.07,2.10)
  B.panel(entry,'pino-upper',1.16,4.47,.12,2.32,5.91)
  B.panel(side,'pino-white',1.67,.08,.21,3.40,4.38,0xffffff,[3,4])
  B.panel(side,'pino-side-door',.96,.34,.25,1.12,2.91)
  B.panel(side,'pino-upper',1.69,4.46,.20,3.41,8.12)
  for(const [u,width,y,depth] of [[1.15,1.73,.08,.65],[1.18,1.55,.19,.39]])
    B.block(entry,u,y,depth,width,.13,depth*1.7,0x989187)
  // Quarter-ellipsoid canopy over the east-facing doorway. The pole sign and
  // the red neon display occupy the separate Winthrop Street wall.
  const rx=.91,rz=.72,height=.89,base=2.58,mid=1.24,rows=6,cols=16
  function hood(s,t) {
    const angle=s*Math.PI/2,az=t*Math.PI
    const ux=Math.sin(angle)*Math.cos(az),vy=Math.cos(angle)
    return [entry.at(mid+rx*ux,base+height*vy,.17+rz*Math.sin(angle)*Math.sin(az)),[(ux+1)/2,vy]]
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=hood(i/rows,j/cols),b=hood((i+1)/rows,j/cols)
    const c=hood((i+1)/rows,(j+1)/cols),d=hood(i/rows,(j+1)/cols)
    for(const tri of [[a,b,c],[a,c,d]])B.tri('pino-hood',0xffffff,tri.map(p=>p[0]),tri.map(p=>p[1]))
  }
}

function grendels(B) {
  B.setHouse('Grendel’s Den • 89 Winthrop Street')
  const f=wall([-314.49,-152.45],[-306.21,-165.45])
  const w=15.41
  const upper=wall([-316.82,-153.18],[-307.89,-167.18])
  B.panel(upper,'grendel-brick',8.30,5.65,.16,16.6,6.48,0xdfb5a0,[11,5])
  const returnWall=wall([-316.47,-153.72],[-314.49,-152.45])
  B.panel(returnWall,'grendel-brick',1.18,.07,.17,2.36,2.06,0xffffff,[2,2])
  B.panel(returnWall,'grendel-glass',1.17,2.14,.17,2.33,3.42)
  B.panel(returnWall,'grendel-rail',1.17,5.68,.27,2.36,.95)
  const side=wall([-323.70,-157.6],[-319.30,-153.99])
  B.panel(side,'grendel-side',2.84,.11,.20,5.69,12.0,0xffffff,[2,1])
  for(const u of [1.73,5.02,8.32,11.63,14.91]){
    B.panel(upper,'grendel-window-upper',u,7.12,.22,1.48,2.08)
    B.block(upper,u,6.99,.27,1.65,.15,.17,cream)
  }
  B.quad('../environment/pavers',0xffffff,f.at(0,.151,.35),f.at(w,.151,.35),
    f.at(w,.151,2.68),f.at(0,.151,2.68),[6.4,.97])
  B.panel(f,'grendel-brick',w/2,.08,.18,w,1.98,0xffffff,[13,1.8])
  B.block(f,w/2,2.01,.29,w,.16,.30,cream)
  B.block(f,w/2,2.17,.18,w,3.53,.18,cream)
  for(const u of [2.20,5.90,9.58,13.18]) {
    B.panel(f,'grendel-glass',u,2.45,.28,2.91,2.91)
    B.block(f,u,2.38,.36,3.02,.09,.23,0xb7b2a2)
  }
  for(const u of [.34,3.97,7.72,11.36,15.04]) {
    for(const offset of [-.15,.15])roundPost(B,f,u+offset,2.16,.48,.115,3.46,cream)
    B.block(f,u,5.45,.45,.57,.18,.49,cream)
  }
  B.block(f,w/2,5.58,.49,w,.24,.69,cream)
  B.panel(f,'grendel-rail',w/2,5.85,.40,w,.91,0xffffff,[6.8,1])
  for(const u of [.22,3.97,7.72,11.37,15.20])B.block(f,u,5.81,.44,.38,1.00,.25,cream)
  const d=4.04
  B.panel(f,'grendel-entry',d,.10,.24,1.75,1.64)
  B.block(f,d,.10,.33,1.85,.067,.40,0x66665a)
  for(const u of [d-1.02,d+1.02]){
    for(const dep of [.41,1.01,1.63])B.block(f,u,.08,dep,.044,.96,.044,iron)
    B.block(f,u,.98,.99,.05,.052,1.33,iron)
    B.block(f,u,.52,.99,.028,.031,1.33,iron)
  }
  sign(B,f,.52,3.61,.80,'grendel-sign',true)
  B.panel(f,'grendel-sign',2.00,.74,.26,.90,.90)
  B.panel(f,'grendel-board',.19,.11,.82,.55,1.02)
  for(const u of [7.67,10.29,12.94])bistroTable(B,f,u,1.37)
}

export function addSquareShops(THREE,scene) {
  const batch=createElevationBatch(THREE,scene,root,'Winthrop and Brattle storefronts')
  for(const shop of [cardullos,felipes,pinocchios,grendels])shop(batch)
  batch.finish()
}
