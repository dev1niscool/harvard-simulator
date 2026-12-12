// Portal joinery at the two actual openings in the Cambridge elevations.
// The old dining-door photo sits behind the new leaves at d=.33. Preserve
// the survey stairs, original pillars, lantern cages and principal pediment.
import {createElevationBatch,elevationFrame} from './house-upgrades.js'

const signs=[-1,1],ivory=0xeee9da,shade=0xc6bfaa,brass=0xbd9055,iron=0x2d2e2a
const tau=Math.PI*2
const dining=elevationFrame(-321.438,23.465,.526,-.851)
const [x,,z]=dining.at(-3*42.793/11,0)
const hall=elevationFrame(x,z,dining.nx,dining.nz)
const hicks=elevationFrame(-315.563,-53.397,-.856,-.517)
const garden=elevationFrame(-312.262,-39.909,.857,.516)

function joinery(B,f){
  const panel=(...args)=>B.block(f,...args)
  // Extruded strips for both the iron lattice and the leaded glass.
  function strip(a,b,width,d,color,depth=.018){
    const dx=b[0]-a[0],dy=b[1]-a[1],k=.5*width/Math.hypot(dx,dy)
    const corners=sign=>[a,b].map(([x,y])=>[x+dy*k*sign,y-dx*k*sign])
    const pts=[...corners(-1),...corners(1).reverse()]
    const plane=v=>pts.map(p=>f.at(...p,v))
    const front=plane(d+depth/2),rear=plane(d-depth/2)
    B.quad('solid',color,...front)
    for(let j=0;j<4;j++)B.quad('solid',color,front[j],rear[j],rear[(j+1)%4],front[(j+1)%4])
  }
  // A stepped raised field with four bevels and a shadow groove.
  function field(u,y,d,w,h,rim,paint,shadow){
    const face=(pad,reach)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
      f.at(u+a*(w/2-pad),y+h/2+b*(h/2-pad),d+reach))
    const profiles=[[0,.002],[.016,.019],[.033,.008],[.047,.008],[.067,.026]]
    const colors=[rim,rim,shadow,paint]
    let previous=face(...profiles[0])
    for(let j=1;j<profiles.length;j++){
      const pts=face(...profiles[j])
      for(let k=0;k<4;k++)B.quad('solid',colors[j-1],pts[k],previous[k],previous[(k+1)%4],pts[(k+1)%4])
      previous=pts
    }
    B.quad('solid',paint,...previous)
  }
  return {panel,strip,field}
}

// The Crimson's November 2021 evening photograph shows the lettering,
// planted urns, fluted capitals, transom pattern and paired brass pulls.
// https://www.thecrimson.com/article/2023/10/31/williams-coming-out-harvard/
function commonDoor(B){
  const {panel,strip,field}=joinery(B,hall)
  panel(0,.46,.364,1.605,3.22,.048,0x321d1b)
  panel(0,.438,.602,1.74,.053,.466,shade)
  panel(0,.478,.49,1.56,.015,.178,brass)
  panel(0,3.19,.403,1.50,.39,.036,0xffe9b9,'solid-light')
  panel(0,3.07,.431,1.61,.12,.163,ivory)
  panel(0,3.585,.612,1.65,.122,.498,ivory)
  panel(0,3.656,.872,1.83,.103,.228,shade)
  panel(0,3.70,.734,2.325,.201,.557,ivory)
  panel(0,3.794,.803,2.574,.055,.58,shade)
  panel(0,3.834,.84,2.694,.063,.57,ivory)
  // A narrow painted fascia in front of the entablature carries the two lines.
  panel(0,3.901,1.031,1.26,.219,.053,shade)
  panel(0,3.912,1.052,1.226,.197,.031,ivory)
  for(const s of signs){
    const u=s*.384
    panel(u,.489,.401,.752,2.591,.052,0x7d252a)
    panel(u,.518,.431,.731,.142,.029,0x97713e)
    panel(u,.634,.449,.707,.012,.013,brass)
    for(const [bottom,height] of [[.733,.719],[1.578,.305],[1.973,.71],[2.778,.21]])
      field(u,bottom,.427,.54,height,0x9b3a36,0x741d23,0x390f15)
    panel(s*.027,.48,.448,.028,2.595,.046,brass)
    panel(s*.091,1.395,.447,.078,.432,.031,0x9e753f)
    for(const y of [1.47,1.747]){
      panel(s*.091,y-.028,.47,.064,.056,.066,brass)
      panel(s*.091,y-.019,.51,.037,.038,.079,0xe1ba77)
    }
    panel(s*.091,1.463,.556,.037,.307,.034,brass)
    panel(s*.091-.01,1.483,.577,.008,.257,.007,0xffdb85)
    // Door returns meet the inset leaves at the rear and the flutes at the front.
    panel(s*.782,.468,.603,.076,3.18,.446,ivory)
    for(const [y,h] of [[.60,.71],[1.45,.38],[1.97,.78],[2.87,.565]]){
      panel(s*.741,y,.62,.015,h,.279,shade)
      panel(s*.734,y+.029,.62,.019,h-.058,.226,ivory)
    }
    panel(s*.854,.48,.864,.17,3.215,.113,ivory)
    panel(s*.853,.71,.93,.114,2.91,.015,shade)
    panel(s*.853,.731,.945,.071,2.86,.02,ivory)
    const post=s*1.119
    for(let j=-3;j<=3;j++)panel(post+.049*j,.73,1.004,.026,2.75,.029,0xf8f4e5)
    panel(post,.634,1.027,.473,.083,.09,ivory)
    for(const [y,w] of [[3.443,.398],[3.507,.447],[3.685,.529],[3.755,.58]])
      panel(post,y,1.047,w,.05,.111,ivory)
    for(let j=-2;j<=2;j++){
      const a=post+j*.079
      strip([a,3.55],[a+j*.028,3.703],.052,1.118,ivory,.062)
    }
    // Repeat the iron stair balusters on each side of the existing rails.
    for(let j=0;j<=6;j++){
      const t=j/6,d=1+t*.8,y=t<.25?.45:t<.65?.30:.15
      const top=1.33-.47*t
      panel(s*1.09,y,d,.025,top-y,.029,iron)
      for(const offset of [.12,.193])panel(s*1.09,top-offset,d,.045,.032,.049,iron)
    }
    // Follow the six-sided lantern profile. Keep the black corner ribs visible.
    const point=(k,y,r)=>hall.at(s*1.71+r*Math.cos(tau*k/6),y,1.00755+r*Math.sin(tau*k/6))
    for(let j=0;j<6;j++){
      const corner=(k,y,r)=>point(k,y,r*1.43/8)
      B.quad('solid-light',0xffe7b9,corner(j+.047,3.168,.70),corner(j+.953,3.168,.70),
        corner(j+.953,3.604,1.026),corner(j+.047,3.604,1.026))
    }
  }
  // Three elliptical lozenges within the transom. Lead strips meet the rails
  // and are modelled in front of the glass rather than drawn into the doorway.
  for(const [u,w] of [[-.538,.199],[0,.333],[.538,.199]]){
    let last
    for(let j=0;j<=24;j++){
      const a=tau*j/24,p=[u+w*Math.cos(a),3.388+.175*Math.sin(a)]
      if(last)strip(last,p,.013,.446,0x61503c)
      last=p
    }
    for(const s of signs)for(const t of signs)strip([u+s*w,3.388],[u,3.388+.175*t],.012,.451,0x755a39)
  }
  panel(0,3.19,.461,.018,.392,.014,0x674824)
}

function plaque(T,B){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=128
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  ctx.fillStyle='#ebe3cd';ctx.fillRect(0,0,768,128)
  ctx.font='bold 49px Georgia, serif';ctx.textAlign='center';ctx.fillStyle='#38261d'
  ctx.fillText('DINING HALL',384,53)
  ctx.fillText('JUNIOR COMMON ROOM',384,107,714)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map})
  const mesh=new T.Mesh(new T.PlaneGeometry(1.218,.193),mat)
  mesh.name='Kirkland · Dining Hall and Junior Common Room'
  mesh.position.set(...hall.at(0,4.01,1.074))
  mesh.rotation.y=Math.atan2(hall.nx,hall.nz)
  mesh.userData.noPlayerCollision=true
  B.add(mesh)
}

// The Harvard Planning 930B street photograph and the House library banner
// show a timber trellis with crossed braces framing the central green door.
// https://harvardplanning.emuseum.com/sites/details/930B/kirkland-house--hicks-house
// https://kirkland.harvard.edu/hicks-house-library
function libraryDoor(B){
  const {panel,strip,field}=joinery(B,hicks)
  const green=0x30433c,trellis=0x34322d
  panel(0,.017,.948,1.563,.121,.495,0xaea69a)
  panel(0,.031,.516,1.49,.232,.528,0xc3bcb0)
  panel(0,.235,.517,1.523,.052,.59,0xd0cbbd)
  panel(0,.261,.368,1.228,2.248,.095,ivory)
  panel(0,.282,.421,1.037,2.147,.037,0x191f1a)
  panel(0,.286,.448,.962,2.085,.035,green)
  panel(0,.245,.533,1.246,.083,.18,shade)
  for(const s of signs){
    for(const [base,height] of [[.431,.69],[1.326,.563],[1.991,.237]])
      field(s*.227,base,.466,.335,height,0x43574b,0x334740,0x1c2d29)
    panel(s*.592,.286,.48,.178,2.15,.142,ivory)
    panel(s*.518,.347,.572,.029,2.029,.045,shade)
    panel(s*.667,.297,.567,.048,2.129,.069,0xfffaea)
    const post=s*.99
    for(const side of signs){
      const u=post+side*.133
      panel(u,.029,.658,.055,3.36,.074,trellis)
      for(let j=0;j<4;j++){
        const y=.166+j*.686
        strip([u,y],[post-side*.133,y+.679],.033,.66+side*.016,trellis,.03)
      }
    }
    for(let j=0;j<=4;j++)panel(post,.12+j*.686,.655,.349,.072,.1,trellis)
  }
  for(const [y,w,d,h] of [[2.423,1.42,.515,.096],[2.52,1.538,.519,.053],[2.575,1.61,.562,.057]])
    panel(0,y,d,w,h,.29,ivory)
  panel(-.365,1.124,.482,.055,.175,.042,0x8f804f)
  panel(-.365,1.175,.534,.076,.078,.092,brass)
  for(const y of [2.858,3.118,3.263])panel(0,y,.685,2.81,.056,.074,trellis)
  for(let j=-3;j<=3;j++){
    panel(j*.388,3.115,.501,.057,.068,.879,trellis)
    if(j!==3)for(const s of signs)
      strip([j*.388,3.006-.11*s],[(j+1)*.388,3.006+.11*s],.036,.663+s*.019,trellis,.033)
  }
  // Brick path stops short of the active JFK sidewalk. The player walks at
  // ground height all the way through the opening in the white picket fence.
  const corner=(u,d)=>hicks.at(u,.046,d)
  B.quad('../environment/pavers',0xeee4dd,corner(-.601,1.185),corner(.601,1.185),
    corner(.601,4.18),corner(-.601,4.18),[.523,1.302])
  // Two climbing vines. The light catches the folds on either side of each
  // leaf midrib. Vary the leaf angle, tint and spread along each branch.
  B.fine(()=>{
    let seed=930
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    const colors=[0x46603a,0x527537,0x678647,0x456032,0x3e5332,0x647a41]
    function spray(x,y,d,size){
      for(let k=0;k<8;k++){
        const angle=2.4*k+noise(),r=noise()*size
        const u=x+r*Math.cos(angle),v=y+r*Math.sin(angle)
        const len=.073+.101*noise(),width=len*(.23+.14*noise()),lean=(noise()-.5)*2
        const front=d+noise()*.18,tip=front+noise()*.071
        const root=hicks.at(u,v,front),end=hicks.at(u+lean*len,v-len,tip)
        for(const s of signs)B.tri('solid-ivy',colors[Math.floor(noise()*colors.length)],[
          root,hicks.at(u+lean*len*.372+s*width,v-len*.372+s*lean*width,front+.065),end])
      }
    }
    for(const s of signs){
      let last=[s,.245]
      for(let j=1;j<=22;j++){
        const p=[s*(1+.134*Math.sin(j*.683)),.245+j*.187]
        strip(last,p,.027,.728,0x53462e)
        if(j>7||noise()<.35)spray(...p,.746,.16)
        if(j>=12&&j<20)spray(p[0]+.154*s,p[1],.78,.248)
        last=p
      }
    }
    for(let j=0;j<31;j++)spray(1.24-j*.083,3.538+.23*Math.cos(.317*j),.68,.301)
    for(const s of signs){
      let last=[s,3.36]
      for(let j=1;j<=17;j++){
        const p=[s*(1+.16*Math.sin(j*.35)),3.36+j*.16]
        strip(last,p,.028,.473,0x53462e)
        spray(...p,.448,.254)
        spray(s*(.80+.15*Math.cos(j*.21)),p[1],.455,.201)
        last=p
      }
    }
    for(let j=0;j<24;j++)spray(1.26-j*.11,5.91+.12*Math.sin(.49*j),.394,.227)
  })
}

// In the 2004 library and Smith plans a second stair meets the garden
// side of the covered walk. The door is fitted to the middle of the five
// modelled bays. The trim and green paint are inferred from the JFK entry.
function gardenDoor(B){
  const {panel,field}=joinery(B,garden)
  const green=0x2c433b
  panel(0,.45,.254,1.457,2.81,.121,ivory)
  panel(0,.535,.33,1.163,2.41,.06,0x1a211f)
  panel(0,.562,.365,1.071,2.345,.056,green)
  panel(0,1.667,.398,.826,1.077,.022,0x51615e)
  for(const s of signs){
    field(s*.219,.738,.395,.368,.731,0x485d50,green,0x192722)
    panel(s*.638,.526,.336,.151,2.499,.208,ivory)
    panel(s*.714,.528,.426,.044,2.48,.122,shade)
    for(const u of [.143,.405])panel(s*u,1.667,.416,.031,1.077,.041,green)
  }
  panel(0,1.495,.416,.861,.032,.043,0x3a5248)
  for(let j=0;j<=3;j++)panel(0,1.657+j*.362,.419,.861,.037,.049,green)
  panel(0,2.943,.35,1.162,.152,.165,ivory)
  panel(0,3.105,.359,1.622,.091,.37,shade)
  panel(0,3.19,.392,1.735,.096,.444,ivory)
  panel(-.416,1.435,.43,.077,.214,.062,brass)
  panel(-.371,1.567,.477,.162,.044,.063,brass)
  panel(0,.574,.41,1.032,.127,.039,0x938565)
  // Four risers, a landing and sloping iron handrails.
  for(let i=0;i<4;i++){
    const d=1.25+i*.298,top=.528-i*.132,len=i?.299:.904
    panel(0,.02,d-len/2,1.648,top-.031,len,0xada798)
    panel(0,top-.046,d-len/2+.02,1.684,.058,len+.049,0xc7bfad)
  }
  for(const s of signs){
    const u=s*.799
    const [a,,b]=garden.at(u,0)
    const side=elevationFrame(a,b,garden.nz,-garden.nx)
    const {strip}=joinery(B,side)
    for(let j=0;j<=10;j++){
      const d=.56+.154*j,top=1.463-.44*Math.max(d-1.15,0),post=j===0||j===10
      panel(u,.072,d,post?.062:.033,top-.08,post?.062:.033,iron)
      if(post)panel(u,top-.04,d,.089,.096,.089,iron)
    }
    for(const y of [1.463,.691]){
      strip([-.56,y],[-1.15,y],.061,0,iron,.067)
      strip([-1.15,y],[-2.1,y-.418],.061,0,iron,.067)
    }
  }
}

export function addKirklandEntries(T,scene){
  const name='Kirkland House · entry joinery'
  const B=createElevationBatch(T,scene,undefined,name)
  B.setHouse('Smith Halls')
  commonDoor(B)
  B.setHouse('Hicks House')
  libraryDoor(B)
  gardenDoor(B)
  B.finish()
  const group=scene.getObjectByName(name)
  for(const mesh of group.children)if(!mesh.name.endsWith('/solid'))mesh.userData.noPlayerCollision=true
  const glass=group.getObjectByName('Smith Halls/solid-light')
  glass.material.emissive.setHex(0xffc477)
  glass.onBeforeRender=()=>{glass.material.emissiveIntensity=scene.userData.dusk?1.08:.16}
  plaque(T,group)
  group.userData.webAnchor=true
  return group
}
