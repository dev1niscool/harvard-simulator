import {addGateFrame,addGateLeaf} from './lampoon-gate.js'
import {addLampoonSanctum} from './lampoon-sanctum.js'
import {addLampoonIbis} from './lampoon-ibis.js'
import {castleWorkshop} from './lampoon-workshop.js'
import {addCastleStairs} from './lampoon-stairs.js'
import {addLampoonLibrary} from './lampoon-library.js'
import {addLampoonHall} from './lampoon-hall.js'
import {addLampoonOffice} from './lampoon-office.js'
import {addLampoonCellar} from './lampoon-cellar.js'
import {castleLevel} from './lampoon-layout.js'

export function addLampoonInterior(T,scene){
  const root=new T.Group()
  root.name='Lampoon Castle · four floors'
  root.position.set(-28.70,0,-68.72)
  root.rotation.y=-Math.atan2(.383,.924)
  root.scale.set(Math.hypot(.924,.383),1,Math.hypot(.924,.383))
  const rooms=[
    [addGateFrame,'Elmer gatehouse'],[addCastleStairs,'Tower and tiled stairs'],[addLampoonCellar,'Elmer and Lower Starr'],
    [addLampoonOffice,'Public room and office'],[addLampoonLibrary,'Narthex'],
    [addLampoonSanctum,'Sanctum and shop'],[addLampoonHall,'Great Hall'],[addLampoonIbis,'Ibis Room']
  ]
  const lights=rooms.map(([build,name])=>castleWorkshop(T,root,build,name))
  const hinge=new T.Group()
  hinge.position.set(2.375,-1.95,-.25)
  root.add(hinge)
  castleWorkshop(T,hinge,addGateLeaf,'Elmer gate')
  scene.userData.hinge=hinge
  scene.add(root)
  let previous=-Infinity
  scene.userData.updateCastle=(x,y,z,t,interval)=>{
    // Keep the hit volumes available to all modes while removing the
    // interior from the street and aerial render when out of view.
    const near=Math.hypot(x+17,z+64)<29&&y<12
    const changed=root.visible!==near
    root.visible=near
    if(near&&t-previous>=interval&&castleLevel(x,y,z)){
      previous=t
      lights.forEach((light,i)=>{light.value=1+.016*Math.sin(.007*t+i)+.013*Math.cos(.011*t-2*i)})
      return true
    }
    return changed
  }
  return root
}
