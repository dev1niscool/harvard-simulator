import {addBoothPrints,nearbyPrint} from './lampoon-prints.js'
import {addLampoonInterior} from './lampoon-interior.js'
import {castlePoint,castleLocal,castleLevel} from './lampoon-layout.js'
import {createCampusCollision,EYE_HEIGHT} from './collision.js'
import {createGroundMotion} from './ground-motion.js'

// The room is independent of the street scene. Scale about the centre of
// the round tower. A standard 1.76 m camera is at 1.54 m in room units.
export function createCastleRoom(T){
  const scene=new T.Scene(),scale=1.14,origin=new T.Vector3(-28.70,0,-68.72)
  scene.background=new T.Color(0x241812)
  const root=addLampoonInterior(T,scene)
  const papers=addBoothPrints(T,root)
  root.scale.multiplyScalar(scale)
  const collision=createCampusCollision(T,scene,{meta:{bounds:[-100,-120,50,0]},trees:[]},()=>-1.95*scale)
  const motion=createGroundMotion(T,collision,{open:()=>true})
  const eye=new T.PerspectiveCamera(69,1,.043,96)
  const mapEye=new T.Vector3()
  const convert=()=>mapEye.copy(eye.position).sub(origin).multiplyScalar(1/scale).add(origin)
  const hinge=scene.userData.hinge
  let opening=false,angle=0
  function canOpen(p){
    if(opening||p.y>.28)return false
    const [x,z]=castleLocal(p.x,p.z)
    return x>2.15&&x<4.12&&z> -1.98&&z<1.41
  }
  function openGate(){
    if(canOpen(convert()))opening=true
  }
  function arrive(x,z,y=1.4){
    opening=false;hinge.rotation.y=angle=0
    eye.position.fromArray(castlePoint(x,y,z)).sub(origin).multiplyScalar(scale).add(origin)
    eye.position.y+=EYE_HEIGHT+.006
    motion.reset(true)
    return convert()
  }
  function step(dx,dz,dt){
    if(opening&&angle<1){
      angle=Math.min(1,angle+dt/.55)
      hinge.rotation.y=-Math.PI/2*angle*angle*(3-2*angle)
    }
    // The collision grid is static. Sweep the moving gate separately in
    // room coordinates and clamp motion normal to the closed threshold.
    const old=convert(),below=old.y<.60
    const v=below?castleLocal(old.x,old.z)[1]:0
    motion.update(eye.position,dx,dz,dt)
    if(below){
      const end=convert(),[u,w]=castleLocal(end.x,end.z)
      if(u>2.05&&u<4.1){
        const dz=angle>=.91?0:(v<-.25?Math.min(-.592,w):Math.max(.092,w))-w
        const dx=angle>=.91&&w>-.48&&w<1.5?Math.max(0,2.69-u):0
        eye.position.x+=scale*(.924*dx-.383*dz)
        eye.position.z+=scale*(.383*dx+.924*dz)
      }
    }
    return convert()
  }
  function view(camera){
    if(eye.fov!==camera.fov||eye.aspect!==camera.aspect){
      eye.aspect=camera.aspect;eye.fov=camera.fov;eye.updateProjectionMatrix()
    }
    eye.quaternion.copy(camera.quaternion)
    return eye
  }
  function displayPrint(print,visible){
    for(const part of papers.get(print)||[])part.visible=visible
  }
  return {scene,scale,collision,arrive,step,view,eye,displayPrint,canOpen,openGate}
}

// Match thresholds in the exterior and in the separately built rooms.
// Requiring an approach from the correct side prevents triggering through
// the curved tower, the pantry walls or the ceiling above the vestibule.
export function nearestDoor(point,inside){
  const {x,y,z}=point
  if(x< -37||x> -20||z< -75||z> -62||y<1.66||y>4.03)return null
  const [u,v]=castleLocal(x,z)
  if(inside){
    if(u< -1.10&&u> -2.84&&Math.abs(v)<1.07)return 'front'
    if(u>2.10&&u<4.21&&v<-.91&&v> -2.79)return 'bow'
  }else{
    if(u< -2.78&&u> -6.96&&Math.abs(v)<1.73)return 'front'
    if(u>1.05&&u<4.23&&v< -2.46&&v> -4.98)return 'bow'
  }
  return null
}

export function castleVisit(T,section,transition){
  const prompt=section.querySelector('#castle-door'),label=prompt.querySelector('strong')
  let room=null,inside=false,door=null,held=null,print=null,gate=false
  function cancel(){
    held=null
    prompt.style.removeProperty('--hold')
  }
  function reset(){
    cancel()
    inside=false;door=null;print=null;gate=false
    prompt.hidden=true
    section.classList.remove('in-castle')
  }
  function activate(){
    if(gate&&!prompt.hidden){
      room.openGate()
      gate=false;prompt.hidden=true
      return
    }
    if(print&&!prompt.hidden){
      const souvenir=print
      cancel()
      room.displayPrint(souvenir,false)
      section.dispatchEvent(new CustomEvent('inspectprint',{detail:{
        file:souvenir.file,place:souvenir.place,
        putBack(){room.displayPrint(souvenir,true)}
      }}))
      return
    }
    if(!door||prompt.hidden)return
    const front=door==='front'
    cancel()
    inside=!inside;door=null;prompt.hidden=true
    section.classList.toggle('in-castle',inside)
    if(inside){
      room??=createCastleRoom(T)
      const p=front?room.arrive(-1.95,-.081):room.arrive(3.16,-1.41)
      transition(p,front?112.51:214,front?-4:-18)
    }else{
      const p=front?castlePoint(-3.99,3.165,0):castlePoint(3.16,EYE_HEIGHT+.006,-3.66)
      transition(new T.Vector3(...p),front?292.51:22.51,-8)
    }
  }
  prompt.addEventListener('click',activate)
  return {
    reset,cancel,
    get inside(){return inside},
    get room(){return room},
    get near(){return !!door},
    key(down,repeat){
      if(!down){cancel();return false}
      if(print||gate){if(!repeat)activate();return true}
      if(!door)return false
      if(!repeat&&held===null)held=performance.now()
      return true
    },
    update(p,t,enabled){
      const next=enabled?nearestDoor(p,inside):null
      const found=inside&&!next&&enabled?nearbyPrint(p):null
      const atGate=inside&&enabled&&room.canOpen(p)
      if(door!==next||print!==found||atGate!==gate){
        cancel()
        door=next;print=found;gate=atGate
        prompt.hidden=!door&&!print&&!gate
        prompt.toggleAttribute('data-gate',gate)
        prompt.toggleAttribute('data-print',!!print)
        prompt.querySelector('.hold-cue').firstChild.nodeValue=print||gate?'Press ':'Hold '
        if(gate){
          label.textContent='Open the iron gate'
          prompt.querySelector('small').textContent='Elmer Room'
        }else if(print){
          label.textContent='Pick up photo strip'
          prompt.querySelector('small').textContent='Lampy Halloween'
        }else if(door){
          const place=door==='front'?'Freedom Square':'Bow Street'
          label.textContent=inside?'Exit to '+place:'Enter Lampoon Castle'
          prompt.querySelector('small').textContent=inside?'Lampoon Castle':place
        }
      }
      if(held!==null){
        const progress=Math.min(1,(t-held)/520)
        prompt.style.setProperty('--hold',Math.max(0,progress))
        if(progress>=1)activate()
      }
    },
    label(p){return inside?(castleLevel(p.x,p.y,p.z)||'Lampoon Castle'):''}
  }
}
