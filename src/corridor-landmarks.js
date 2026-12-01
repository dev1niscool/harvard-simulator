import {addBarkerMalkin} from './barker-malkin.js'
import {elevationFrame as frame,createElevationBatch} from './house-upgrades.js'
import {loadAsset} from './load-asset.js'
import {addFoggWest,isFoggWestWall} from './fogg-front.js'
import {gundColonnade} from './gund-arcade.js'

const materialRoot=new URL('../assets/corridor-landmarks/',import.meta.url)
const limestone=0xd5cbb3,steel=0x93a3a7, concrete=0xb2aea1
const fogg=frame(210.1,-354.1,-.981,-.192)
const gund=frame(gundColonnade.x,gundColonnade.z,gundColonnade.nx,gundColonnade.nz)
const local=(f,p)=>[(p[0]-f.x)*f.nz-(p[2]-f.z)*f.nx,(p[0]-f.x)*f.nx+(p[2]-f.z)*f.nz]

function rail(B,a,b,r,color,sides=8){
  const axis=b.map((v,i)=>v-a[i]),length=Math.hypot(...axis)
  if(length<.01)return
  const [x,y,z]=axis.map(v=>v/length),horizontal=Math.hypot(x,z)
  const n=horizontal>.0001?[z/horizontal,0,-x/horizontal]:[1,0,0]
  const m=[y*n[2]-z*n[1],z*n[0]-x*n[2],x*n[1]-y*n[0]]
  const at=(p,i)=>p.map((v,j)=>v+r*(Math.cos(i*Math.PI*2/sides)*n[j]+Math.sin(i*Math.PI*2/sides)*m[j]))
  for(let j=0;j<sides;j++)B.quad('solid',color,at(a,j),at(b,j),at(b,j+1),at(a,j+1))
}

function measuredSurfaces(B,raw,record,isGund){
  const f=isGund?gund:fogg
  for(let i=3*record.start;i<3*(record.start+record.count);i+=9){
    const p=[[raw[i],raw[i+1],raw[i+2]],[raw[i+3],raw[i+4],raw[i+5]],[raw[i+6],raw[i+7],raw[i+8]]]
    if(!isGund && isFoggWestWall(p))continue
    const [a,b,c]=p,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const length=Math.hypot(nx,ny,nz)
    if(length<.08)continue
    nx/=length;ny/=length;nz/=length
    const coord=p.map(point=>local(f,point)),d=coord.reduce((s,c)=>s+c[1],0)/3
    const y=p.map(point=>point[1]),high=Math.max(...y),low=Math.min(...y)
    const pts=p.map(point=>[point[0]+nx*.10,point[1]+ny*.10,point[2]+nz*.10])
    if(isGund){
      if(Math.abs(ny)>.17 || (Math.abs(d-.59)<.23 && low<19))continue
      const material=d < -46 && high<9?'gund-grid':'gund-concrete'
      const uv=p.map(point=>[(point[0]*nz-point[2]*nx)/(material==='gund-grid'?9:4),point[1]/(material==='gund-grid'?4.3:1.9)])
      B.tri(material,0xffffff,pts,uv)
    }else if(ny>.16 && high>22 && d < -10 && d > -44){
      B.tri('fogg-roof',0xffffff,pts,coord.map(([u,depth])=>[u/5.15,depth/3.95]))
    }else if(Math.abs(ny)<.15 && high-low>1){
      // The short returns joining the two projecting west pavilions are brick.
      // Carry the balustrade around their upper corners on the measured planes.
      if(d>-.40 && d<2.65 && low>14.49 && high<16.40){
        const along=point=>point[0]*nz-point[2]*nx
        B.tri('fogg-parapet',0xffffff,pts,p.map(point=>[along(point)/38,(point[1]-14.507)/1.875]))
        continue
      }
      if(d>0 && d<2.65 && low<.01 && Math.abs(nx*f.nx+nz*f.nz)<.08){
        B.tri('fogg-flemish-brick',0xffffff,pts,coord.map(([,depth],i)=>[depth/5.26,y[i]/1.94]))
        continue
      }
      const modern=d < -32
      if(d < -55.8 && high < 20.1)continue
      if(!modern && (d < -21 || low > 17))continue
      const mat=modern?'fogg-cedar':'fogg-bay'
      const horizontal=point=>point[0]*nz-point[2]*nx
      const uv=p.map(point=>[horizontal(point)/(modern?4.92:3.78), point[1]/(modern?6.62:15.0)])
      B.tri(mat,0xffffff,pts,uv)
    }
  }
}

function foggExterior(B){
  addFoggWest(B,fogg)
  for(const [u,w] of [[-12.5,13.68],[11.61,12.63]]){
    B.panel(fogg,'fogg-hedge',u,.14,1.82,w,2.32,0xffffff,[Math.max(3,w/2.5),1])
    B.quad('fogg-hedge',0xffffff,fogg.at(u-w/2,2.46,.80),fogg.at(u+w/2,2.46,.80),
      fogg.at(u+w/2,2.46,1.82),fogg.at(u-w/2,2.46,1.82),[w/2.5,1])
  }
  B.block(fogg,0,2.36,.84,5.12,.17,.46,limestone)
  for(const [u,d,w] of [[-.91,.79,36.50],[-28.10,2.77,17.49],[26.1,2.38,17.58]]){
    B.block(fogg,u,14.52,d,w,.21,.56,limestone)
    B.block(fogg,u,15.05,d-.20,w,.21,.62,0xded5bf)
  }
  const steps=11
  for(let i=0;i<steps;i++){
    const depth=.40*(steps-i)
    B.block(fogg,0,.025,.93+depth/2,9.65,i*.215+.14,depth,0xa39e92)
  }
  for(const u of [-4.65,4.65]){
    rail(B,fogg.at(u,1.06,5.26),fogg.at(u,3.46,.96),.060,0x39433f)
    for(let j=0;j<5;j++)rail(B,fogg.at(u,.17+j*.55,5.26-j*1.05),fogg.at(u,1.05+j*.59,5.26-j*1.05),.042,0x444943)
  }
  for(const side of [-1,1]){
    // Stone-clad cheek walls hold the formal stair clear of the planted strips.
    const u=side*5.07
    for(let j=0;j<steps;j++)B.block(fogg,u,.04,5.22-j*.39,.39,.27+j*.214,.44,0xc4bda9)
  }
  // The Prescott facade is a suspended cedar volume over a recessed glazed ground floor.
  const east=frame(265.44,-342.97,.981,.192)
  B.panel(east,'fogg-ground',0,.1,-1.30,49.06,4.63,0xffffff,[6,1])
  for(let j=0;j<33;j++)B.block(east,(j-16)*1.5,.10,-1.23,.078,4.58,.13,0x687676)
  B.block(east,0,2.06,-1.23,49.03,.085,.14,0x84908e)
  B.block(east,0,.03,-1.14,49.10,.27,.40,0xa4a79e)
  B.quad('solid',0xacb0a7,east.at(-24.6,4.72,-1.36),east.at(24.6,4.72,-1.36),
    east.at(24.6,4.72,.50),east.at(-24.6,4.72,.50))
  for(const u of [-24.49,24.49])B.quad('solid',0xa7aca0,east.at(u,.10,-1.32),east.at(u,.10,.52),
    east.at(u,4.76,.52),east.at(u,4.76,-1.32))
  B.panel(east,'fogg-cedar',0,4.77,.52,48.49,14.61,0xffffff,[9,2])
  B.panel(east,'fogg-banner',15.86,8.05,.93,2.38,6.37)
  for(const y of [8.0,14.45])B.block(east,15.86,y,.77,2.65,.085,.68,0x777c77)
  B.block(east,0,4.69,.55,48.56,.16,.54,0xbdc0b9)
  for(const u of [-16.25,-5.41,5.42,16.24])B.block(east,u,4.83,.57,.065,14.47,.10,0x858a84)
}

function gundExterior(B){
  const center=-1.05,width=74.05
  // The real Quincy Street elevation has a sheltered walk beneath two long office ribbons.
  B.quad('../environment/pavers',0xffffff,gund.at(-38.1,.099,-4.44),gund.at(36.0,.099,-4.44),
    gund.at(36.0,.099,1.08),gund.at(-38.1,.099,1.08),[38,3])
  B.panel(gund,'gund-upper',center,10.94,.79,width,9.12)
  B.panel(gund,'gund-grid',center,.10,-4.37,width,10.75,0xd2cec4,[9.7,2])
  B.quad('solid',0xabaa9d,gund.at(-38.1,10.89,-4.4),gund.at(36.0,10.89,-4.4),
    gund.at(36.0,10.89,1.07),gund.at(-38.1,10.89,1.07))
  B.block(gund,center,10.89,.73,width,.19,.57,concrete)
  for(const u of gundColonnade.columns)rail(B,gund.at(u,.03,.41),gund.at(u,10.97,.41),.36,0xbeb8aa,12)
  // A concrete stair enclosure projects into the colonnade, with a tall glazed industrial bay.
  B.block(gund,13.06,.04,-2.76,6.39,10.80,3.28,0xb2ad9d)
  B.panel(gund,'gund-grid',12.80,1.10,-1.075,1.98,8.85,0xffffff,[.45,1.51])
  for(const u of [-38.0,35.8]){
    B.quad('gund-concrete',0xffffff,gund.at(u,.055,-4.44),gund.at(u,.055,.68),
      gund.at(u,10.88,.68),gund.at(u,10.88,-4.44),[1.8,3.0])
  }
  const left=-23.3,right=35.96,lo=-47.64,hi=-11.49,base=8.35,rise=15.87
  const y=d=>base+(d-lo)*rise/(hi-lo)
  // The grouped roof lights descend toward the east court behind six pale tubular roof beams.
  for(let j=0;j<15;j++){
    const d0=lo+(hi-lo)*j/15,d1=lo+(hi-lo)*(j+1)/15
    const height=y(d1)+.13,low=y(d0)+.13
    B.quad('gund-roof',0xffffff,gund.at(left,low,d0),gund.at(right,low,d0),
      gund.at(right,height,d0+.33),gund.at(left,height,d0+.33),[10,1])
    B.quad('solid',0xa2a9a9,gund.at(left,height,d0+.33),gund.at(right,height,d0+.33),
      gund.at(right,height,d1),gund.at(left,height,d1))
  }
  for(let j=0;j<7;j++){
    const u=left+(right-left)*j/6
    rail(B,gund.at(u,base+.61,lo),gund.at(u,base+rise+.61,hi),.27,0xd8d5c4,12)
    rail(B,gund.at(u,.04,lo-.16),gund.at(u,base+.61,lo),.29,0xc7c5b6,12)
  }
  const east=frame(280.70,-532.80,.988,.152)
  B.panel(east,'gund-door',0,.04,.60,28.12,4.01,0xffffff,[5,1])
}

export async function addCorridorLandmarks(THREE,scene,world){
  const barkerMalkin=addBarkerMalkin(THREE,scene,world)
  const raw=new Float32Array(await loadAsset(new URL('../assets/structures.bin',import.meta.url),'arrayBuffer'))
  const B=createElevationBatch(THREE,scene,materialRoot,'Harvard Art Museums and Gund Hall',['fogg-flemish-brick'])
  for(const record of world.meshes){
    if(record.id!=='333-1' && record.id!=='299-6')continue
    const isGund=record.id==='299-6'
    B.setHouse(isGund?'Gund Hall':'Harvard Art Museums')
    measuredSurfaces(B,raw,record,isGund)
    if(isGund)gundExterior(B)
    else foggExterior(B)
  }
  B.finish()
  await barkerMalkin
}
