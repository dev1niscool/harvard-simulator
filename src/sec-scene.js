import {addStopSolid} from './sec-shuttle.js'
import {secKit} from './sec-kit.js'
import {blocks} from './sec-context.js'
import {secFootprint,addSecEnvelope} from './sec-envelope.js'
import {addSecAtrium} from './sec-atrium.js'
import {addSecEast} from './sec-east.js'
import {addSecLabs} from './sec-labs.js'
import {addSecLibrary} from './sec-library.js'
import {addSecLandscape,secTrees} from './sec-landscape.js'
import {createCampusCollision} from './collision.js'
import {createGroundMotion} from './ground-motion.js'
import {addCanopy} from './canopy.js'

function pavement(T,B,outline,holes,y,finish,color,solid=true){
  const vectors=loop=>loop.map(([x,z])=>new T.Vector2(x,z))
  const islands=holes.map(([x,z,X,Z])=>vectors([[x,z],[X,z],[X,Z],[x,Z]]))
  const shell=vectors(outline)
  const faces=T.ShapeUtils.triangulateShape(shell,islands)
  const coords=[shell,...islands].flat().map(v=>[v.x,y,v.y])
  for(const [i,j,k] of faces){
    B.tri(coords[i],coords[j],coords[k],color,finish)
    if(solid)B.barrier(coords[i],coords[j],coords[k])
  }
}

function floors(T,B){
  const slot=[[65,26,96,42]],wells=[[58,20,96,42],[104,7,126,27]]
  pavement(T,B,secFootprint,slot,0,'stone',0xc4c2bc)
  for(const h of [5.4,10.8]){
    pavement(T,B,secFootprint,wells,h,'stone',0xe2e1de,h===5.4)
    pavement(T,B,secFootprint,wells,h-.27,'plain',0xf3f3f1,false)
    for(const [a,z,b,Z] of wells){
      for(const x of [a,b])B.box(x,h-.133,(z+Z)/2,.05,.27,Z-z,0xebebe8)
      for(const d of [z,Z])B.box((a+b)/2,h-.133,d,b-a,.27,.05,0xebebe8)
    }
  }
  // Level thresholds under four pairs of open doors, flush with the sidewalks.
  for(const [l,r,z,sign] of [[0,8.5,8,-1],[58,69.2,4,-1],[116,129,5,-1],[68,76,43,1]]){
    const x=(l+r)/2,w=r-l
    const dark=0x363d42,steel=0x717f86
    for(const s of [-1,1]){
      const m=x+s*(w/4+.70)
      B.box(m,2.69,z,w/2-1.4,5.38,.062,0xadc0ca,'glass')
      B.solid(m,2.66,z,w/2-1.4,5.32,.12)
      for(const t of [1.4,w/2,(1.4+w/2)/2])B.box(x+s*t,2.7,z,.09,5.4,.18,dark,'metal')
      for(const h of [.085,1.05,2.85,4.6])B.box(m,h,z,w/2-1.4,.084,.14,steel,'metal')
      const dx=x+s*1.38
      B.box(dx,1.38,z-sign*.67,.045,2.76,1.31,0x98b5bd,'glass')
      for(const t of [.015,1.302])B.box(dx,1.39,z-sign*t,.091,2.78,.07,dark,'metal')
      for(const h of [.09,1.085,2.73])B.box(dx,h,z-sign*.65,.095,.085,1.34,steel,'metal')
      B.box(dx-s*.084,1.16,z-sign*1.17,.038,.68,.046,dark,'metal')
    }
    B.box(x,4.1,z,2.8,2.6,.068,0x94acb3,'glass')
    B.box(x,2.86,z,2.87,.12,.22,dark,'metal')
    B.box(x,4.68,z+sign*1.71,w+.24,.175,3.65,0xc9d2d4,'metal')
    for(let i=-3;i<=3;i++)B.box(x+i*w/8,4.55,z+sign*1.74,.055,.08,3.6,steel,'metal')
    B.box(x,.009,z-sign*1.44,4.5,.016,2.87,0x434849,'rug')
    if(sign===-1){
      B.box(x,3.54,z-.12,w-.22,.88,.115,0x222e39)
      B.text(x,3.57,z-.185,w-.5,.42,Math.PI,l===58?'HARVARD   |   SCIENCE AND ENGINEERING COMPLEX':'HARVARD   •   SEAS',0xffffff)
      B.text(x-2.145,1.64,z-.098,.77,.31,Math.PI,'150',0xffffff,0xa9213b)
    }
  }
  // Mullioned workspaces above Western Avenue and along the L2 corridor.
  for(const [x,X] of [[-10,40],[43,57],[72,100],[130,140]]){
    for(let h=5.4;h<14;h+=5.4){
      for(let j=x;j<X-3;j+=4){
        B.box(j+2,h+2.2,16.8,3.97,4.4,.114,0x9eb4bc,'glass')
        B.box(j,h+2.37,16.8,.084,4.75,.16,0x4a525a,'metal')
        B.box(j+2,h+.85,12.6,3.82,.085,1.15,0xd7c0a1,'wood')
        for(const i of [-1,1]){
          B.box(j+2+i,h+.413,12.6,.118,.826,.91,0x7c848a,'metal')
          B.box(j+2+i,h+1.28,12.6,.66,.421,.075,0x303b46)
        }
      }
    }
  }
  for(const side of [-1,1]){
    for(let x=1.5;x<47;x+=2)B.box(x,5.075,21.7+.65*side,1.72,.036,.083,0xfff4de,'emit')
  }
  entrance(B)
}

// Welcome display inspired by the circular graphics in the SEAS sustainability
// tour. Frames face the incoming stream. Leave the west-east route to the labs
// and the line between the bus, main atrium stairs and gardens unobstructed.
function entrance(B){
  const bone=0xf9f7f0,black=0x272f36,cobalt=0x007ead
  const panels=[
    ['Welcome',0x2bc3c7],['What’s in the air?',0xc2db12],['Water',0xffc000],
    ['Daylight',0xf69200],['The living roof',0x75bf8c],['Materials',0x04abcc]
  ]
  for(let i=0;i<panels.length;i++){
    const [label,col]=panels[i],z=9.14+1.59*i,x=58.5
    B.box(x,2.32,z,.382,4.64,1.563,bone)
    B.solid(x,2.32,z,.382,4.64,1.563)
    B.box(x,.09,z,.412,.18,1.563,0x9fa09a,'metal')
    B.rod([x+.19,3.56,z],[x+.203,3.56,z],.727,col,'plain',.727,40)
    B.rod([x+.19,1.51,z],[x+.201,1.51,z],.672,0xe8edee,'plain',.672,40)
    B.text(x+.21,2.28,z,1.43,.223,Math.PI/2,label,cobalt)
    for(let l=0;l<12;l++){
      const w=l===4||l===11?.48:.81+.08*Math.cos(l*7)
      B.box(x+.205,1.92-l*.069-(l>4?.074:0),z+.45-w/2,.008,.017,w,l===0||l===5?cobalt:0x8e9191)
    }
  }
  // Slatted wood ceiling, linear luminaires and cross-braces over the entry.
  B.box(63.6,4.98,12.01,10.88,.083,14.95,0x363431)
  for(let i=0;i<75;i++){
    const x=58.24+i*.145
    B.box(x,4.893,12.01,.051,.137,14.95,i%5?0xc49762:0xd7b179,'wood')
  }
  for(const x of [60.22,63.6,67.03]){
    for(const z of [7,11.98,16.96])B.box(x,4.791,z,.067,.077,4.62,0xfff8eb,'emit')
  }
  // Exposed concrete columns with a painted lower band and an oak ledge.
  for(const x of [57.81,69.37]){
    for(const z of [7.4,18.85]){
      B.rod([x,0,z],[x,5.21,z],.367,0xbebbb5,'concrete',.367,24)
      B.rod([x,0,z],[x,2.31,z],.371,x>64?0xc2d717:0xffb600,'metal',.371,24)
      B.solid(x,2.6,z,.645,5.2,.645)
    }
  }
  const x=69.35
  B.box(x,2.51,13.09,.196,5.02,9.28,bone)
  B.solid(x,2.51,13.09,.197,5.02,9.28)
  for(let i=0;i<4;i++){
    const z=9.92+i*2.12
    B.box(x-.168,2.05,z,.16,1.63,1.844,0xc6c6bd,'metal')
    const colors=[0x037982,0x427e4c,0x9eae3f,0x619ba5]
    B.box(x-.26,2.05,z,.04,1.52,1.731,colors[i],'rug')
    B.near(24)
    for(let j=0;j<42;j++){
      const u=z-.834+j*.0405,h=.61+.45*Math.sin(j*.162+i*8)+.21*Math.sin(j*7.831)
      B.box(x-.288,1.3+h*.5,u,.012,h,.026,j%4?0x285547:0x9bb452)
    }
    B.near(0)
  }
  B.box(68.84,.436,13,.73,.095,7.14,0xc7935d,'wood')
  B.solid(68.84,.26,13,.73,.52,7.14)
  for(const z of [9.67,11.78,14.41,16.26])B.box(68.85,.22,z,.63,.428,.12,0x465054,'metal')
  for(const x of [61.3,65.91])B.rod([x,3.51,18.77],[x,4.95,18.77],.015,black,'metal')
  B.box(63.6,3.52,18.77,5.06,.66,.12,black)
  B.text(63.6,3.54,18.701,4.89,.22,Math.PI,'←  East Atrium     ↑  Main Atrium      Labs  →',bone)
}
function neighbors(T,B){
  const tones=[0xab7158,0xb58064,0xaeaba1,0xc6bdb0,0x995e50,0x878981]
  for(const [id,h,p] of blocks){
    const color=tones[Math.floor(h)%tones.length]
    pavement(T,B,p,[],h,'concrete',0x898982,false)
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[X,Z]=p[(i+1)%p.length]
      const width=Math.hypot(X-x,Z-z)
      if(width<.1)continue
      const yaw=-Math.atan2(Z-z,X-x)
      B.box((x+X)/2,h/2,(z+Z)/2,width,h,.14,color,'concrete',yaw)
      B.solid((x+X)/2,h/2,(z+Z)/2,width,h,.14,yaw)
      if(h>3&&width>3){
        B.box((x+X)/2,h,(z+Z)/2,width+.12,.31,.29,0xb2b2ab,'metal',yaw)
        const count=Math.max(1,Math.round(width/4.1))
        for(let f=0;f<Math.round(h/4);f++){
          const rise=h/Math.max(1,Math.round(h/4))
          for(let j=0;j<count;j++){
            const t=(j+.5)/count,u=x+(X-x)*t,v=z+(Z-z)*t
            B.box(u,rise*(f+.51),v,width/count*.69,rise*.54,.19,0x9caabd,'window',yaw)
            B.box(u,rise*(f+.22),v,width/count*.73,.12,.26,0xcfcabe,'stone',yaw)
          }
        }
      }
    }
  }
}
export function createSec(T,skyMap,compact=false){
  const scene=new T.Scene(),kit=secKit(T,scene,skyMap)
  scene.background=new T.Color(0xb0d5ed)
  const ambient=new T.HemisphereLight(0xfffcf6,0xd5cbad,1.91)
  const key=new T.DirectionalLight(0xfff1d1,2.35)
  key.position.set(-80,140,-140)
  scene.add(ambient,key)
  kit.build('Allston',B=>{
    pavement(T,B,[[-320,-270],[430,-270],[430,335],[-320,335]],[[65,26,96,42]],-.105,'rug',0x719255,false)
    neighbors(T,B)
  })
  kit.build('Western Avenue',addSecLandscape)
  kit.build('SEC halls',B=>floors(T,B))
  kit.build('SEC facade',addSecEnvelope)
  kit.build('SEC atrium',addSecAtrium)
  kit.build('East Atrium',addSecEast)
  kit.build('Learning spaces',addSecLabs)
  kit.build('Library',addSecLibrary)
  const update=kit.finish()
  let trees,sky
  if(typeof document!=='undefined'){
    const loader=new T.TextureLoader(),tex=name=>{
      const t=loader.load(new URL('../assets/environment/'+name+'.webp',import.meta.url).href)
      t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
    }
    trees=addCanopy(T,scene,{trees:secTrees,treeData:secTrees.map((p,i)=>({id:'SEC-'+i,species:i%3?'Red maple':'American elm',height:7+i%6}))},tex,compact)
    sky=new T.Mesh(new T.SphereGeometry(440,40,20),new T.MeshBasicMaterial({side:T.BackSide,map:skyMap,depthWrite:false,fog:false}))
    sky.renderOrder=-100;scene.add(sky)
  }
  addStopSolid(T,scene,true)
  const collision=createCampusCollision(T,scene,{meta:{bounds:[-55,-43,171,113]},trees:[]},
    (x,z)=>x>64.7&&x<96.3&&z>25.7&&z<42.3?-4.8:0)
  const motion=createGroundMotion(T,collision,{open:()=>true})
  return {scene,collision,motion,updateCamera(cam){
    update(cam.position)
    if(sky)sky.position.copy(cam.position)
    trees?.update(cam.position.x,cam.position.y,cam.position.z,false,compact,cam)
  }}
}
