// Cambridge 438-1. Local origin and the clipped wall returns are measured
// from structures.bin. U runs along the 105 m DeWolfe slab, D toward Old
// Quincy. The Crimson 005006_1349097, Harvard_NewQuincyHouse.jpg, and Harvard
// Planning 938-series views establish the residential grid and lower commons.
import {measuredSide,masonry,revealBox,room,glassDoor} from './quincy-details.js'

const concrete=0xc9c0af,edge=0xaca08d,bronze=0x3d3931
const sides=[-1,1]

function modernSash(B,f,u,y,width,height,wide,seed){
  const front=.055,back=-.199
  revealBox(B,f,u,y,width,height,front,back,0x735a4b)
  room(B,f,u,y,width,height,back,seed%3?0x9ea39e:0x646964)
  B.panel(f,'solid',u,y+.036,back+.032,width,.045,bronze)
  for(const s of sides){
    B.panel(f,'solid',u+s*(width-.068)*.5,y,back+.036,.068,height,bronze)
    if(wide)B.block(f,u+s*width*.235,y,back+.044,.052,height,.078,bronze)
  }
  const rail=wide?.63:.71
  B.block(f,u,y+rail,.008,width,.062,.085,0x252a29)
  B.fine(()=>{
    const vent=wide||seed%4===2
    const side=seed%2?1:-1
    const vw=wide?width*.395:width-.05
    if(vent){
      const x=u+side*(width-vw)*.5
      B.panel(f,'solid',x,y+.03,-.065,vw,rail-.04,0x736f63)
      for(let j=1;j<=6;j++)B.panel(f,'solid',x,y+.089*j,-.042,vw,.029,0x45443f)
    }
    const n=wide?20:5
    for(let k=0;k<n;k++){
      const x=(k+.5)/n
      if(vent&&(x<.4||!wide))continue
      B.panel(f,'solid',u-side*(x-.5)*width,y+.04,.015,.026,rail-.04,bronze)
    }
  })
}

function groundBay(B,f,u,w,kind,j,ground){
  const back=kind==='garage'?-.42:-1.23
  const width=w-.32
  B.block(f,u-w/2,.01,back/2,.33,ground,Math.abs(back)+.39,edge)
  B.quad('solid',0x776e62,f.at(u-w/2,ground-.19,back),f.at(u+w/2,ground-.19,back),f.at(u+w/2,ground-.19,.20),f.at(u-w/2,ground-.19,.20))
  if(kind==='closed'){
    B.panel(f,'solid',u,0,back,width,ground,0x9c948a)
    B.fine(()=>{for(let k=1;k<9;k++)B.panel(f,'solid',u,ground*k/9,back+.01,width,.019,0x736e66)})
  }else if(kind==='garage'&&j>0){
    B.panel(f,'solid',u,0,back,width,ground,0xadaaa0)
    B.fine(()=>{
      for(let k=1;k<9;k++)B.panel(f,'solid',u,ground*k/9,back+.013,width,.031,0x726f65)
      for(const s of sides)B.block(f,u+s*(width/2-.07),.04,back+.063,.095,ground,.12,0x6a6255)
      if(j===1||j%4===0)for(let k=0;k<3;k++)B.panel(f,'solid',u-width*.36,.95+k*.33,back+.027,.73,.17,0x303735)
    })
  }else if(kind==='garage'||kind==='entry'){
    const w0=kind==='entry'?2.62:1.41
    B.panel(f,'solid',u,.01,back,width,ground,0x343838)
    if(kind==='entry')glassDoor(B,f,u,.026,w0,2.27,back+.027)
    else{
      B.block(f,u,.05,back+.05,w0,2.32,.14,0x7b2820)
      B.block(f,u+.45,1.02,back+.16,.072,.29,.076,0xb89e65)
      B.panel(f,'solid',u,1.96,back+.14,.41,.105,0xd3cab3)
    }
    for(const s of sides)B.block(f,u+s*(w0/2+.05),.02,back+.07,.084,ground-.18,.16,concrete)
    B.block(f,u,2.35,back+.09,w0+.23,.10,.17,concrete)
  }else{
    B.panel(f,'solid',u,.01,back,width,ground,0x363430)
    B.fine(()=>{
      for(let k=1;k<15;k++)B.panel(f,'solid',u+(k/15-.5)*width,.14,back+.02,.042,2.13,0x615c54)
      B.block(f,u,ground-.25,-.32,1.52,.055,.22,0xe3d7c6)
    })
  }
}

// Six floors with broad guarded living room lights on the second and fifth
// bands, paired casements above a recessed garage, and thin concrete spines.
function residential(B,f,bays,{end=false,street=false,start=0,top=20.68}={}){
  const w=f.span,step=w/bays,ground=2.64,storey=(19.95-ground)/6
  for(let j=0;j<bays;j++){
    const center=-w/2+(j+.5)*step,l=center-step*.5+.095,r=center+step*.5-.095
    const kind=end?'closed':street?'garage':j===0?'entry':'grille'
    groundBay(B,f,center,step,kind,j,ground)
    for(let row=0;row<6;row++){
      const base=ground+row*storey+.165,t=ground+(row+1)*storey
      const wide=row===1||row===4
      const lights=end?(j===1?[[center,.76]]:[]):wide?[[center,step*.69]]:
        row===2||row===3?[[center,.77],[r-.44,.77]]:[[l+.44,.77],[r-.44,.77]]
      let cursor=l
      for(const [x,width] of lights){
        const left=x-width/2,right=x+width/2,y=base+.09
        masonry(B,f,cursor,left,base,t,.055,true)
        masonry(B,f,left,right,base,y,.055,true)
        masonry(B,f,left,right,t-.08,t,.055,true)
        modernSash(B,f,x,y,width,t-y-.08,wide,(start+j)*17+row+(x<center?2:0))
        cursor=right
      }
      masonry(B,f,cursor,r,base,t,.055,true)
    }
  }
  B.block(f,w/2,.01,-.44,.33,ground,1.28,edge)
  for(let row=0;row<=6;row++){
    const y=ground+row*storey
    B.block(f,0,row===0?y-.19:y,.012,w,row===0?.36:row===6?top-y:.17,.248,concrete)
  }
  for(let j=0;j<=bays;j++)B.block(f,-w/2+j*step,ground,.063,.195,19.95-ground,.172,concrete)
  B.fine(()=>{
    for(let j=0;j<bays;j++)B.panel(f,'solid',-w/2+(j+.5)*step,19.96,.144,.024,top-19.96,edge)
    B.block(f,0,top-.035,.041,w+.08,.078,.29,0x827e72)
  })
}

// The low dining wing steps off the residential grid. Concrete posts, tall
// vertical reveals and an open service recess follow the west end photograph.
function commons(B,f,bays,height,kind){
  const width=f.span,pitch=width/bays,mid=3.17,top=height-.38
  B.block(f,0,height-.38,.016,width,.38,.38,concrete)
  B.block(f,0,mid-.16,.022,width,.29,.46,concrete)
  for(let j=0;j<=bays;j++){
    const x=-width/2+j*pitch
    B.block(f,x,.01,.018,.275,height-.01,.39,concrete)
    if(j===bays)break
    const u=x+pitch*.5,w=pitch-.265
    if(kind==='west'||(kind==='court'&&j===0)){
      glassDoor(B,f,u,.03,w,mid-.20,-.33)
      revealBox(B,f,u,.03,w,mid-.20,.02,-.33,0x746b59)
    }else{
      B.panel(f,'solid',u,.03,-.36,w,mid-.14,0x58514a)
      revealBox(B,f,u,.03,w,mid-.14,.02,-.36,0x746b59)
      if(kind!=='north'){
        room(B,f,u,.49,w,mid-.74,-.35)
        B.block(f,u,.47,-.28,.072,mid-.63,.126,bronze)
      }
    }
    const window=kind==='west'?j===0||j===bays-1:kind==='court'?j>=1:kind==='link'?j%2===0:false
    if(window){
      const h=top-mid-.14
      revealBox(B,f,u,mid+.14,w,h,.035,-.29,0x867966)
      room(B,f,u,mid+.14,w,h,-.29)
      for(let k=1;k<3;k++)B.block(f,x+pitch*k/3,mid+.14,-.244,.067,h,.128,bronze)
      B.block(f,u,mid+.14+h*.25,-.24,w,.073,.14,bronze)
    }else masonry(B,f,x+.12,x+pitch-.12,mid+.13,top,.015,true)
  }
  if(kind==='court'){
    // Crimson Y-shaped linework of the Quincy shield, applied as relief.
    const x=-width*.5+pitch*.58,c=0x852727
    const points=[[-1.18,.63],[1.18,.63],[.97,-.16],[.54,-.69],[0,-1.02],[-.54,-.69],[-.97,-.16]]
    const line=([a,b],[e,g],width)=>{
      const length=Math.hypot(e-a,g-b),X=(g-b)*width/(2*length),Y=(a-e)*width/(2*length)
      const p=(u,h)=>f.at(x+u,mid+2.81+h,.089)
      B.quad('solid',c,p(a-X,b-Y),p(a+X,b+Y),p(e+X,g+Y),p(e-X,g-Y))
    }
    for(let i=0;i<points.length;i++)line(points[i],points[(i+1)%points.length],.076)
    for(const s of sides){
      line([s*.83,.63],[s*.13,-.69],.061)
      line([s*.24,.63],[s*.68,-.17],.061)
    }
  }
}

export function addQuincyStreet(B,frame,origin){
  const side=(...args)=>measuredSide(frame,origin,...args)
  residential(B,side(70.561,-12.370,-34.427,-12.367),18,{street:true})
  residential(B,side(-34.427,-12.367,-34.461,0),3,{end:true})
  residential(B,side(70.528,0,70.561,-12.370),3,{end:true})
  residential(B,side(-19.08,0,-5.877,0),2,{start:4})
  residential(B,side(47.504,0,70.528,0),4,{start:10})
  // Court face above the enclosed connection to the commons.
  const f=side(-34.461,0,-19.08,0)
  masonry(B,f,-f.span/2,f.span/2,.01,20.68,0,true)
  for(let j=0;j<5;j++)B.block(f,(j/4-.5)*f.span,7.4,.055,.19,13.28,.17,concrete)
  for(let j=2;j<=6;j++)B.block(f,0,2.64+j*2.885,.05,f.span,j===6?.73:.17,.18,concrete)
  commons(B,side(-35.61,53.20,-18.15,53.18),4,8.98,'west')
  commons(B,side(-18.15,53.18,-18.09,11.34),7,8.98,'court')
  commons(B,side(-35.55,11.36,-35.61,53.20),7,8.98,'north')
  commons(B,side(-18.09,11.34,-35.55,11.36),4,8.98,'link')
  commons(B,side(-34.14,0,-34.24,11.36),2,7.40,'link')
  commons(B,side(-19.13,11.35,-19.08,0),2,7.40,'link')
  commons(B,side(47.50,0,47.25,5.27),1,6.97,'link')
  commons(B,side(47.25,5.27,50.97,5.27),1,6.97,'link')
  commons(B,side(50.97,5.27,51.20,0),1,6.97,'link')
}
