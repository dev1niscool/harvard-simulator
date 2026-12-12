import {castleWorkshop} from './lampoon-workshop.js'
import {createCampusCollision} from './collision.js'
import {createGroundMotion} from './ground-motion.js'
import {addKirklandDining} from './kirkland-dining.js'
import {addKirklandJunior,addKirklandSenior} from './kirkland-common.js'
import {addKirklandEntryHall} from './kirkland-vestibule.js'
import {addHicksLibrary} from './hicks-library.js'
import {addHicksAttic} from './hicks-attic.js'
import {addHicksUpper} from './hicks-upper.js'

const passage=6.95
function hallName({x,z}){
  if(z>22.35)return 'Kirkland · Servery'
  if(z>0)return 'Kirkland · Dining Hall'
  if(z>-passage)return x<-.98?'Kirkland · Private Dining Room':'Kirkland · Courtyard entrance'
  if(z>-passage-18.92)return 'Finnegan Family Junior Common Room'
  if(z>-passage-24.27)return 'Kirkland · Common room passage'
  return 'Kirkland · Senior Common Room'
}
function libraryName({x,y,z}){
  if(y>7.2)return 'Hicks House · Attic'
  if(y>4.95)return 'Hicks House · Attic stair'
  if(y>4.25)return 'Hicks House · Second floor'
  if(y>2.05)return 'Hicks House · Stair'
  if(x<1.6&&z>7.75)return 'Hicks House · Garden passage'
  return z>6.1?'Hicks House · Rear library':'Hicks House · Kirkland library'
}
export function createKirkland(T,kind){
  const scene=new T.Scene()
  scene.background=new T.Color(0x403324)
  if(kind==='hicks'){
    castleWorkshop(T,scene,addHicksLibrary,'Hicks House · Library')
    castleWorkshop(T,scene,addHicksUpper,'Hicks House · Upper library')
    castleWorkshop(T,scene,addHicksAttic,'Hicks House · Attic')
  }else{
    castleWorkshop(T,scene,addKirklandEntryHall,'Kirkland · Courtyard entry and private dining')
    castleWorkshop(T,scene,addKirklandDining,'Kirkland · Dining hall and servery')
    const west=new T.Group(),senior=new T.Group()
    west.rotation.y=Math.PI;west.position.z=-passage;scene.add(west)
    senior.position.set(1.25,0,24.27);west.add(senior)
    castleWorkshop(T,west,addKirklandJunior,'Kirkland · Finnegan Family Junior Common Room')
    castleWorkshop(T,senior,addKirklandSenior,'Kirkland · Senior Common Room')
  }
  const collision=createCampusCollision(T,scene,{meta:{bounds:[-22,-44,22,44]},trees:[]})
  const motion=createGroundMotion(T,collision,{open:()=>true})
  return {scene,collision,motion,library:kind==='hicks',label:kind==='hicks'?libraryName:hallName}
}
