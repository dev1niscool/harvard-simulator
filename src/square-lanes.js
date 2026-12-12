import {profiles} from './street-profiles.js'
import {configureGlazing} from './window-glazing.js'

// Camera observations and the subset of each wall that actually reaches
// the sidewalk are documented in research/square-lanes.md. No sign or
// window photographs are applied to these meshes.
const lead=0x4a5257,copper=0x618b80,iron=0x252a2e,bone=0xebe8dc,ivory=0xe9dbbf
const brass=0xc4a25b,slate=0x303c47,timber=0x77492c,sand=0xc8b89f,black=0x181b20
const red=0x992938,green=0x295841,blue=0x234985

// Trim, roof or door accent, rail colour and identifying detail.
const homes={
  '476-10':[bone,0x881d24,ivory,'arch'],
  '470-11':[ivory,0x893c2a,ivory,'hood'],
  '470-12':[0xe4e2da,slate,black,'rail'],
  '457-11':[bone,slate,bone,'gallery'],
  '470-2':[iron,0xc68a36,iron,'rail'],
  '457-12':[bone,red,bone,'paired'],
  '470-15':[sand,0x416050,timber,'rail'],
  '457-17':[0xf4da9a,0x716151,timber,'arch'],
  '457-8':[0xefe8d4,lead,iron,'hood'],
  '470-16':[bone,0x8c2e3c,ivory,'paired'],
  '470-19':[bone,0x834132,slate,'rail'],
  '470-10':[bone,0x919896,bone,'gallery'],
  '470-9':[bone,0x812c3b,iron,'arch'],
  '476-8':[bone,slate,ivory,'hood'],
  '470-14':[bone,0x5b636b,bone,'hood'],
  '476-1':[bone,0x7c5745,ivory,'gallery'],
  '476-12':[0xb99766,0x462c25,iron,'rail'],
  '476-4':[bone,slate,ivory,'gallery'],
  '470-21':[0x95aaa1,0x733d24,timber,'rail'],
  '470-24':[bone,red,iron,'bay'],
  '476-18':[ivory,slate,iron,'hood'],
  '476-19':[bone,lead,bone,'hood'],
  '498-12':[bone,slate,bone,'gallery'],
  '476-22':[bone,iron,ivory,'hood'],
  '355-6':[bone,green,bone,'hood'],
  '532-24':[bone,green,iron,'arch'],
  '560-4':[bone,0x31534c,iron,'paired'],
  '498-5':[bone,0x48506a,slate,'rail'],
  '498-4':[0xcebc83,0x682630,0x75482e,'rail'],
  '457-20':[0xc7c4b7,slate,bone,'rail'],
  '457-16':[bone,lead,bone,'rail'],
  '457-19':[bone,0xbd873a,iron,'rail'],
  '457-18':[bone,lead,bone,'rail'],
  '498-8':[bone,lead,bone,'hood'],
  '498-7':[bone,0x384653,ivory,'hood'],
  '405-5':[bone,green,ivory,'hood']
}

// Casing, fascia, canvas bays left to right, and optional upper system.
const stores={
  '345-14':[0xb6a993,sand,[0x225b49,0xb96066,0x24314b]],
  '355-4':[0xb4b4b2,0xb6af9e,[],'ribbon'],
  '355-1':[0xabaea6,0xb9b6ad,[],'ribbon'],
  '345-5':[0x432d2b,0x57332b,[],'vertical'],
  '319-26':[0x966137,iron,[],'lamps'],
  '319-27':[iron,black,[0x26272b]],
  '389-17':[black,bone,[0x22212b],'discs'],
  '357-8':[0x4f5350,0x5c625a,[0x812e31,null,blue],'copper'],
  '376-8':[iron,0x573b34,[],'ribbon'],
  '405-12':[0xd3cdc4,0xf4ede1,[],'dentil'],
  '405-19':[0x975247,0x794c41,[],'banded'],
  '396-1':[0x827663,ivory,[0xe4d4ae,0xe4d4ae,0xe4d4ae],'stripe'],
  '396-2':[iron,ivory,[blue,null,0x9e3031]],
  '396-10':[black,0xb9b7ae,[],'ribbon'],
  '405-8':[0xb2b8b9,0xbec7cd,[],'curtain'],
  '345-2':[ivory,0xd1c3ac,[null,null,0x5a8650],'dentil'],
  '396-11':[0x70282a,0x813637,[0x1e554c],'stripe']
}

// A measured profile's tangent points to camera right. Keep details grouped
// by block so ironwork and small brackets are absent beyond walking range.
function frame(T,items,profile){
  const [x,z,tx,tz,,,w,h]=profile.entryFrame||profile.frame
  const yaw=-Math.atan2(tz,tx),c=Math.cos(yaw),s=Math.sin(yaw)
  const m=new T.Object3D()
  function add(layer,u,y,v,length,height,depth,tint,roll=0,pitch=0){
    m.position.set(x+c*u+s*v,y,z-s*u+c*v)
    m.rotation.set(pitch,yaw,roll,'YXZ')
    m.scale.set(length,height,depth)
    m.updateMatrix()
    items[layer].push([m.matrix.clone(),tint])
  }
  const box=(...dims)=>add(0,...dims)
  const fine=(...dims)=>add(1,...dims)
  const glass=(u,y,v,l,t,col)=>add(2,u,y,v,l,t,1,col)
  return {w,h,box,fine,glass}
}

function weather(f,trim,metal){
  const {w,h,fine,box}=f
  if(h<3.2)return
  // Returned flashings drop into a short swan neck, then the leader.
  box(0,h-.089,.205,w+.022,.089,.12,trim)
  fine(0,h-.032,.264,w+.067,.031,.039,metal)
  const u=w/2-.105
  box(u,(h-.431)/2+.113,.117,.082,h-.431,.094,metal)
  fine(u,h-.235,.179,.082,.209,.094,metal,0,.645)
  fine(u,.146,.179,.082,.193,.091,metal,0,-.705)
  for(let y=.63;y<h-.431;y+=2.34){
    fine(u,y,.105,.141,.055,.091,trim)
    fine(u,y,.159,.101,.062,.037,lead)
  }
}
function arch(f,u,y,v,r,rise,tint){
  for(let j=0;j<16;j++){
    const a=Math.PI*j/16,b=a+Math.PI/16
    const x=r*Math.cos(a),X=r*Math.cos(b),h=rise*Math.sin(a),H=rise*Math.sin(b)
    f.fine(u+(x+X)/2,y+(h+H)/2,v,Math.hypot(X-x,H-h)+.009,.058,.085,tint,Math.atan2(H-h,X-x))
  }
}
function porch(f,p,[trim,accent,rail,style]){
  const {w,h,box,fine}=f
  const twin=p.entry==='twin',rise=p.cladding==='wood'?.27:.13
  const wide=Math.min(w-.25,twin?2.65:p.entry==='arched'?1.94:1.42)
  const hood=Math.min(w-.1,p.entry==='veranda'?w*.88:wide+.62)
  const head=Math.min(h-.32,p.entry==='arched'?2.72:2.39)
  const deep=['veranda','porch','twin'].includes(p.entry),nose=deep?.843:.472
  weather(f,trim,style==='arch'?copper:lead)
  const count=twin?2:1
  for(let i=0;i<count;i++){
    const u=(i-(count-1)*.5)*wide/count,dw=wide/count
    box(u,rise+.037,.183,dw-.119,.067,.258,accent)
    for(const s of [-1,1]){
      const x=u+s*(dw*.5-.048)
      box(x,(head+rise)*.5,.109,.11,head-rise,.089,trim)
      fine(x+s*.042,(head+rise)*.5,.166,.027,head-rise,.036,accent)
    }
    fine(u+.33*dw,1.134,.13,.072,.237,.037,iron)
    fine(u+.33*dw,1.162,.186,.063,.07,.099,brass)
    fine(u,head-.125,.158,dw-.023,.075,.102,trim)
  }
  for(let j=0;j<3;j++){
    const y=rise*(3-j)/3
    box(0,y/2,.511+j*.259,wide+.317+j*.067,y,.279,j===0?trim:0x9f9991)
    fine(0,y-.011,.644+j*.259,wide+.341+j*.067,.031,.052,ivory)
  }
  if(deep){
    box(0,rise*.5,.482,hood,rise,.793,trim)
    fine(0,rise,.488,hood+.065,.042,.858,accent)
  }
  const cap=head+.197
  for(const [y,width,col] of [[cap-.108,.12,trim],[cap-.017,.064,accent],[cap+.052,.078,trim]])
    box(0,y,nose,hood+.137,width,.143,col)
  if(!deep)box(0,cap-.07,nose/2,hood,.088,nose,trim)
  if(style==='hood'){
    for(const s of [-1,1]){
      const phi=Math.atan2(.40,hood*.5)
      box(s*hood*.25,cap+.211,nose*.55,hood*.52/Math.cos(phi),.084,nose+.165,slate,-s*phi)
      fine(s*hood*.25,cap+.161,nose+.082,hood*.52/Math.cos(phi),.072,.071,trim,-s*phi)
    }
  }
  if(style==='arch'){
    arch(f,0,head-.59,nose-.085,hood*.441,.662,trim)
    for(let j=1;j<8;j++)fine(0,head+.03*j,.161,.025,.43,.027,trim,(j-4)*.367)
  }
  if(deep||style==='arch'||style==='hood'){
    for(const s of [-1,1]){
      const x=s*(hood*.5-.12)
      if(deep||style==='arch'){
        box(x,(head+rise)/2,nose-.074,.147,head-rise+.071,.155,trim)
        for(const [level,width] of [[rise+.129,.231],[rise+.259,.209],[head-.139,.182],[head-.024,.234]])
          fine(x,level,nose-.072,width,.064,width,trim)
      }
      fine(x,head-.242,nose*.514,.083,.084,nose*1.103,trim,0,-.686)
      fine(x,head-.063,nose*.36,.118,.13,nose*.588,accent)
    }
  }
  if(style==='rail'||style==='paired'||style==='gallery'||style==='arch'){
    for(const s of [-1,1]){
      const side=s*(wide/2+.189)
      if(style==='gallery'&&hood>4){
        const span=hood*.5-.12-Math.abs(side)
        for(const y of [rise+.112,rise+.799])box(side+s*span/2,y,nose-.069,span,.058,.069,trim)
        const n=Math.ceil(span/.166)
        for(let j=0;j<n;j++)fine(side+s*j*span/n,rise+.451,nose-.069,.036,.67,.046,trim)
        box(side,(head+rise)/2,nose-.069,.116,head-rise+.083,.135,trim)
      }
      for(let k=0;k<5;k++){
        const bar=k===4?.077:.032,H=.886-k*.043
        fine(side,H/2+.19,.41+k*.158,bar,H+.22,bar,rail)
      }
      box(side,.983,.72,.077,.068,.819,rail,0,.29)
      fine(side,.938,1.049,.101,.068,.102,trim)
    }
  }
  if(style==='gallery'&&h>cap+1.14){
    for(const y of [cap+.203,cap+1.025])box(0,y,nose,hood,.083,.085,trim)
    const n=Math.floor(hood/.154)
    for(let i=0;i<=n;i++)fine(hood*(i/n-.5),cap+.62,nose,.039,.801,.042,trim)
  }
  if(style==='bay'||style==='paired'){
    for(let j=1;j<p.stories;j++)box(0,h*j/p.stories,.108,w,.121,.186,accent)
  }
  if(w>3.2&&h>4.8)for(const s of [-1,1]){
    const x=(wide/2+.252)*s
    fine(x,1.958,.135,.189,.337,.126,iron)
    fine(x,1.966,.222,.132,.204,.06,0xf3ca88)
    fine(x,2.105,.211,.222,.057,.202,accent)
  }
}

function canopy(f,l,r,h,cloth,stripes,line){
  const {box,fine}=f,m=(l+r)/2,w=r-l
  const d=Math.min(1.23,.389*w),dy=Math.min(.593,d*.594)
  const theta=Math.atan2(dy,d),size=Math.hypot(d,dy)
  box(m,h+dy*.5,d/2+.109,w,.051,size,cloth,0,theta)
  box(m,h-.121,d+.097,w,.24,.071,cloth)
  fine(m,h-.245,d+.104,w,.027,.078,line)
  const n=Math.max(2,Math.round(w/(stripes?.217:1.574)))
  for(let i=0;i<n;i++){
    const u=l+(i+.5)*w/n
    fine(u,h+dy*.5+.037,d*.5+.119,stripes?w/n*.421:.017,.015,size,stripes?bone:lead,0,theta)
    if(stripes)fine(u,h-.119,d+.143,w/n*.424,.225,.019,bone)
  }
  for(const edge of [l+.049,r-.049]){
    fine(edge,h-.076,d*.5+.08,.052,.054,d,iron)
    fine(edge,h-.237,d*.5+.064,.046,.044,d*1.072,iron,0,-.326)
  }
}

function storefront(f,p,[frameColor,band,awnings,style]){
  const {box,fine,glass,w,h}=f
  const count=Math.max(1,Math.min(14,Math.round(w/2.85)))
  const width=(w-.30)/count
  const top=Math.min(h-.1,Math.max(2.7,Math.min(4.6,p.eave/p.stories))*.85)
  const archway=p.entry==='arched'
  const frameTop=archway?3.98:top
  for(let k=0;k<=count;k++){
    const u=-w*.5+.15+k*width
    if(!(archway&&Math.abs(u)<1.41)){
      box(u,frameTop*.5,.137,.214,frameTop,.26,frameColor)
      fine(u,frameTop*.5,.285,.056,frameTop,.056,band)
      fine(u,.231,.144,.316,.398,.289,band)
    }
    if(k===count||archway)continue
    const m=u+width*.5
    if(k!==Math.floor(count/2)){
      box(m,.245,.093,width-.178,.472,.196,frameColor)
      fine(m,.491,.161,width-.113,.071,.208,band)
    }else{
      for(const s of [-1,1])fine(m+s*.102,1.174,.146,.043,.565,.063,brass)
    }
    fine(m,top-.526,.073,width-.145,.054,.084,frameColor)
    if(style==='lamps'||style==='dentil'||style==='copper'){
      fine(m,top+.66,.341,.051,.051,.597,iron,0,.135)
      fine(m,top+.597,.596,.28,.116,.163,iron)
      fine(m,top+.536,.605,.23,.018,.126,0xf4d889)
    }
  }
  box(0,frameTop+.169,.166,w,.366,.35,band)
  fine(0,frameTop+.384,.23,w+.092,.078,.422,frameColor)
  if(awnings.length){
    const span=(w-.196)/awnings.length
    awnings.forEach((shade,i)=>{
      if(shade)canopy(f,-w/2+.148+i*span,-w/2+.053+(i+1)*span,
        Math.max(2.69,archway?3.144:top-.312),shade,style==='stripe',style==='copper'?brass:shade)
    })
  }
  if(archway)arch(f,0,2.389,.276,1.232,1.164,frameColor)
  if(style==='ribbon'||style==='curtain'){
    const rows=Math.max(1,p.stories-1),height=(h-top-.632)/rows
    const n=Math.round(w/(style==='curtain'?1.84:2.12)),step=(w-.332)/n
    for(let j=0;j<rows;j++){
      const y=top+.433+j*height,side=style==='curtain'?.11:height*.221
      box(0,y+.5*height,.093,w,height,.162,band)
      for(let k=0;k<n;k++){
        const u=(k+.5-n/2)*step
        glass(u,y+height*.535,.192,step-.097,height-side*2,0x4b6478)
        fine(u-step/2,y+height*.535,.204,.067,height-side*2,.123,frameColor)
      }
      box(0,y+side,.184,w,.104,.213,frameColor)
      fine(0,y+height*.924,.181,w,.071,.198,bone)
    }
  }
  if(style==='discs')for(let j=-2;j<=2;j++){
    const u=j*w/5.47
    box(u,h*.655,.132,.88,h*.37,.122,0x151b26)
    for(let q=0;q<12;q++){
      const a=q*Math.PI/6
      fine(u+.272*Math.cos(a),h*.581+.272*Math.sin(a),.211,.036,.151,.029,ivory,a)
    }
  }
  if(style==='vertical')for(let k=-1;k<=1;k++)box(k*w*.354,h*.597,.141,.225,h*.79,.254,frameColor)
  if(style==='banded')for(let j=0;j<8;j++)for(const s of [-1,1])box(s*(w/2-.295),top+.824+.928*j,.137,.58,.196,.238,0x8e9191)
  if(style==='dentil'||style==='copper'){
    for(let u=-w*.5+.189;u<w/2;u+=.391)fine(u,h-.347,.172,.128,.213,.299,frameColor)
    box(0,h-.17,.139,w,.133,.416,style==='dentil'?sand:copper)
  }
  weather(f,frameColor,style==='copper'?copper:lead)
}

export function addSquareLanes(T,scene,world){
  const ids=new Set(world.buildings.map(b=>b.id)),zones=new Map()
  for(const [collection,draw] of [[homes,porch],[stores,storefront]]){
    for(const [id,observations] of Object.entries(collection)){
      const p=profiles[id]
      if(!ids.has(id)||!p||p.patch||p.dedicated||p.entryUnplaced)continue
      const [x,z]=p.entryFrame||p.frame,key=Math.floor(x/58)+','+Math.floor(z/58)
      if(!zones.has(key))zones.set(key,[[],[],[]])
      draw(frame(T,zones.get(key),p),p,observations)
    }
  }
  const groups=[],eye=new T.Vector3(),color=new T.Color()
  const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry()
  const solid=new T.MeshLambertMaterial(),glass=configureGlazing(T,scene,'solid-glass',new T.MeshLambertMaterial())
  for(const [key,batches] of zones)for(const [level,items] of batches.entries()){
    if(!items.length)continue
    const mesh=new T.InstancedMesh(level===2?pane:cube,level===2?glass:solid,items.length)
    mesh.name='Street fittings · '+key+' / '+level
    for(const [i,[matrix,tint]] of items.entries()){
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint))
    }
    mesh.computeBoundingBox()
    groups.push({mesh,range:level===1?48:142})
    scene.add(mesh)
  }
  const prior=scene.userData.updateYardDetail
  scene.userData.updateYardDetail=(camera,height)=>{
    prior?.(camera,height)
    camera.getWorldPosition(eye)
    for(const {mesh,range} of groups)
      mesh.visible=mesh.boundingBox.distanceToPoint(eye)<range*(mesh.visible?1.09:1)
  }
  return groups
}
