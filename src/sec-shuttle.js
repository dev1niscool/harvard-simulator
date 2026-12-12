import {bridgeHeight} from './river-bridges.js'
import {createShuttle} from './harvard-shuttle.js'
import {EYE_HEIGHT} from './collision.js'

const jfk=[-355.9,-21.9,2.588],western=[57,-17.45,-Math.PI/2]
const busWidth=2.58,busLength=12.13
const clip=v=>Math.max(0,Math.min(1,v))
const smooth=v=>clip(v)**2*(3-2*clip(v))
export const kirklandStop={x:-364.65,y:EYE_HEIGHT,z:-18.15,heading:70,pitch:6,mode:'walk'}

// Only a parked bus is solid. During a ride the player is a passenger and the
// camera uses a different rig, so this never needs a moving collision mesh.
export function addStopSolid(T,scene,allston=false){
  const [x,z,yaw]=allston?western:jfk
  const body=new T.Mesh(new T.BoxGeometry(busWidth,3.25,busLength))
  body.position.set(x,1.625,z);body.rotation.y=yaw
  body.name='Shuttle stop';body.visible=false;body.userData.playerSolid=true
  scene.add(body)
}

function onRoute(allston,back,progress){
  const p=back?1-progress:progress
  if(allston)return [back?57+progress*77:-14+71*p,-17.45,-Math.PI/2]
  // The northbound lane is on the opposite side of JFK Street. Match the
  // measured Anderson Bridge centerline and its changing deck elevation.
  const offset=back?4.9:0
  const x=jfk[0]-175.7*p+offset*.851,z=jfk[1]+283.7*p+offset*.525
  return [x,z,jfk[2]+(back?Math.PI:0)]
}

export function createTrip(T,scene,section,sky,compact,arrive){
  const board=section.querySelector('#board'),sign=section.querySelector('#trip'),skip=sign.querySelector('button')
  const bus=createShuttle(T),driver=bus.userData
  const chase=new T.PerspectiveCamera(58,1,.18,1800)
  let atSec=false,near=false,held=null,ride=null,area=null,loading=null
  function pose(parent,[x,z,yaw],doors){
    if(bus.parent!==parent)parent.add(bus)
    const elevation=bridgeHeight(x,z)??0
    bus.position.set(x,elevation,z)
    const dz=-Math.cos(yaw)*4,dx=-Math.sin(yaw)*4
    const delta=(bridgeHeight(x+dx,z+dz)??0)-(bridgeHeight(x-dx,z-dz)??0)
    bus.rotation.set(Math.atan2(delta,8),yaw,0,'YXZ')
    driver.setDoors(doors)
  }
  function park(){
    pose(atSec?area.scene:scene,atSec?western:jfk,1)
    driver.setDestination(atSec?'Harvard Sq':'Allston')
    board.querySelector('strong').textContent=atSec?'Return to Kirkland House':'Ride to the SEC'
    board.querySelector('small').textContent=atSec?'Harvard Shuttle · Cambridge':'Harvard Shuttle · Allston'
  }
  function cancel(){held=null;board.style.removeProperty('--hold')}
  function prompt(active){
    if(!active)cancel()
    near=active;board.hidden=!active
    section.classList.toggle('at-stop',active)
  }
  function stop(){
    ride=null;prompt(false);sign.hidden=true
    section.classList.remove('on-shuttle')
    section.classList.toggle('in-sec',atSec)
    park()
  }
  function finish(){
    atSec=!atSec;stop()
    if(atSec){
      area.motion.reset(true)
      arrive(63.6,EYE_HEIGHT+.004,-12.1,180,9)
    }else arrive(-348.5,EYE_HEIGHT,-20,123,7)
  }
  function start(){
    if(!near||ride)return
    prompt(false)
    sign.style.setProperty('--cut',0);sign.hidden=false;section.classList.add('on-shuttle')
    sign.querySelector('strong').textContent=atSec?'Kirkland House':'Science and Engineering Complex'
    sign.querySelector('small').textContent=area?'Harvard Shuttle':'Preparing Allston…'
    sign.style.setProperty('--route',0)
    ride={elapsed:0,first:true,skip:matchMedia('(prefers-reduced-motion: reduce)').matches}
    if(!area&&!loading){
      const url=new URL('./sec-scene.js',import.meta.url)
      loading=import(url.href).then(({createSec})=>{
        const image=sky.clone()
        image.colorSpace=T.SRGBColorSpace;image.needsUpdate=true
        area=createSec(T,image,compact)
      }).catch(error=>{
        console.error('SEC loading failed',error)
        if(ride){stop();section.querySelector('#hint').textContent='Could not load Allston. Board again to retry.'}
      }).finally(()=>{loading=null})
    }
  }
  park()
  board.addEventListener('click',start)
  skip.addEventListener('click',()=>{if(ride)ride.skip=true})
  function advance(dt,aspect){
    if(ride.skip&&area){finish();return null}
    if(ride.first||ride.skip){dt=0;ride.first=false}
    // Keep the camera moving during download. Pause just before the cut on
    // a slow connection rather than leaving the player with a blank canvas.
    const first=atSec?3.7:8.2,second=atSec?8.2:3.7,end=first+second+.8
    const time=ride.elapsed=Math.min(area?end:first-.42,ride.elapsed+dt)
    if(time>=end){finish();return null}
    const arriving=time>=first,allston=arriving!==atSec
    const u=clip(arriving?(time-first)/second:(time-.42)/(first-.42))
    const p=arriving?1-(1-u)**1.45:u**1.4
    const point=onRoute(allston,atSec,p)
    const cut=1-smooth(Math.abs(time-first)/.38)
    sign.style.setProperty('--cut',Math.max(cut,smooth((time-end+.34)/.34)))
    sign.style.setProperty('--route',time/end)
    const location=allston?'Western Avenue':point[1]>166?'Anderson Bridge':'JFK Street'
    sign.querySelector('small').textContent=(area?location:'Preparing Allston…')+'   →'
    pose(allston?area.scene:scene,point,Math.max(1-smooth(time/.42),smooth((time-end+.78)/.58)))
    const dist=(allston?74:334)*p
    for(const wheel of driver.wheels)wheel.rotation.x=-dist/driver.wheelRadius
    const [x,z,yaw]=point,fx=-Math.sin(yaw),fz=-Math.cos(yaw)
    // Stay over the street through the trees. Widen over the river and
    // turn broadside on Western Ave so the three screened volumes come into view.
    const river=smooth((z-154)/55)
    const lateral=allston?-6.6-1.4*p:-1.3-8*river
    const tail=(allston?14-7*p:15)+Math.max(0,1-aspect)*9
    chase.position.set(x-tail*fx-lateral*fz,bus.position.y+(allston?5.2:6.4+6*river),z-tail*fz+lateral*fx)
    chase.lookAt(x+fx*2,bus.position.y+(allston?4.1:2.6),z+fz*2)
    if(chase.aspect!==aspect){chase.aspect=aspect;chase.updateProjectionMatrix()}
    return {camera:chase,allston}
  }
  return {
    get near(){return near},get riding(){return !!ride},get atSec(){return atSec},get area(){return area},
    reset(){atSec=false;stop()},cancel,
    key(down,repeat){
      if(ride)return true
      if(!near)return false
      if(!down)cancel()
      else if(!repeat)held=performance.now()
      return true
    },
    update(pos,t,dt,onFoot,aspect){
      if(!ride){
        const [x,z]=atSec?western:jfk
        const dx=Math.abs(pos.x-x),dz=Math.abs(pos.z-z)
        // Western Avenue runs parallel to X. Include the corners of the
        // full bus and allow a short step while releasing a thumbstick.
        const margin=near ? .9 : 0
        const alongside=atSec&&Math.hypot(Math.max(0,dx-busLength/2),Math.max(0,dz-busWidth/2))<3.32+margin
        const close=onFoot&&Math.abs(pos.y-EYE_HEIGHT)<1.15&&
          (alongside||Math.hypot(dx,dz)<(atSec?7.8:10.25)+margin)
        if(near!==close)prompt(close)
        if(held!==null){
          const f=clip((t-held)/540)
          board.style.setProperty('--hold',f)
          if(f>=1)start()
        }
      }
      return ride?advance(dt,aspect):null
    }
  }
}
