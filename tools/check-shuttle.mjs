// node tools/check-shuttle.mjs
// Exercise the production ride and lazy-loaded SEC with the real Three cameras,
// scene graph, motion solver and vehicle. Only the browser controls are stubbed.
import assert from 'node:assert/strict'
import {setImmediate as nextTurn} from 'node:timers/promises'
import * as T from '../vendor/three.module.min.js'
import {createTrip,kirklandStop,addStopSolid} from '../src/sec-shuttle.js'
import {EYE_HEIGHT} from '../src/collision.js'

function controls(){
  const children=new Map(),styles=new Map(),classes=new Set()
  const el=new EventTarget()
  return Object.assign(el,{
    hidden:true,
    querySelector(key){
      if(!children.has(key))children.set(key,controls())
      return children.get(key)
    },
    click(){el.dispatchEvent(new Event('click'))},
    style:{
      setProperty:(k,v)=>styles.set(k,Number(v)),removeProperty:k=>styles.delete(k),
      getPropertyValue:k=>styles.get(k)
    },
    classList:{
      add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
      toggle:(k,state)=>state?classes.add(k):classes.delete(k)
    }
  })
}

let reduced=false
const scene=new T.Scene(),section=controls(),sky=new T.Texture(),arrivals=[]
const board=section.querySelector('#board'),banner=section.querySelector('#trip')
const skip=banner.querySelector('button')
const stop=new T.Vector3(kirklandStop.x,EYE_HEIGHT,kirklandStop.z)
const western=new T.Vector3(62,EYE_HEIGHT,-14)
const campus=new T.Group()
campus.name='Cambridge scene fixture'
scene.add(campus)
addStopSolid(T,scene)
const parkedSolid=scene.getObjectByName('Shuttle stop')
const trip=createTrip(T,scene,section,sky,true,(...args)=>arrivals.push(args))
const bus=scene.getObjectByName('Harvard Shuttle')
const {doors,wheels}=bus.userData
const start=bus.position.clone()

function assertParked(allston){
  assert.equal(trip.riding,false)
  assert.equal(trip.atSec,allston)
  assert.equal(section.classList.contains('in-sec'),allston)
  assert(!section.classList.contains('on-shuttle'))
  assert(banner.hidden)
  const current=allston?trip.area.scene:scene
  assert.equal(bus.parent,current)
  assert.equal(bus.userData.destination,allston?'HARVARD SQ':'ALLSTON')
  assert(doors.every(d=>Math.abs(d.rotation.y)>1.4))
  const solid=current.getObjectByName('Shuttle stop')
  assert(solid.userData.playerSolid&&!solid.visible)
  assert(Math.hypot(bus.position.x-solid.position.x,bus.position.z-solid.position.z)<.01)
  assert.equal(campus.parent,scene)
  assert.equal(scene.getObjectByName('Shuttle stop'),parkedSolid)
  if(!allston)assert(bus.position.distanceTo(start)<.001)
}

function assertFrame(shot,aspect){
  assert(trip.riding&&shot.camera.isPerspectiveCamera)
  assert.equal(shot.camera.aspect,aspect)
  assert.equal(bus.parent,shot.allston?trip.area.scene:scene)
  assert(!banner.hidden&&board.hidden)
  assert(section.classList.contains('on-shuttle'))
  // The bus must stay in front of the chase camera and in frame, including
  // the aspect change and both cuts between JFK Street and Western Avenue.
  shot.camera.updateMatrixWorld()
  const center=bus.position.clone().add(new T.Vector3(0,1.56,0)).project(shot.camera)
  assert(center.toArray().every(v=>Math.abs(v)<1),'vehicle is outside the camera frustum')
}

function completeRide(back){
  const sides=[],aspect=back?.56:16/9
  let route=0,moved=false,closed=false
  for(let i=0;i<170&&trip.riding;i++){
    const shot=trip.update(back?western:stop,performance.now(),.1,true,aspect)
    if(!shot)break
    assertFrame(shot,aspect)
    if(sides.at(-1)!==shot.allston)sides.push(shot.allston)
    const next=banner.style.getPropertyValue('--route')
    assert(next>=route&&next<=1)
    route=next
    moved||=wheels.every(w=>Math.abs(w.rotation.x)>1)
    closed||=doors.every(d=>Math.abs(d.rotation.y)<.01)
  }
  assert.deepEqual(sides,[back,!back])
  assert(moved&&closed&&route>.97)
  assertParked(!back)
  const [x,y,z,heading,tilt]=arrivals.at(-1)
  assert(Math.abs(y-EYE_HEIGHT)<.01)
  assert(tilt>=0&&tilt<=15)
  if(back){
    // The return sidewalk is opposite the best view of the parked shuttle.
    // Test the actual stop and the boarding prompt at the drop-off.
    assert(Math.hypot(x-start.x,z-start.z)<10.25)
    trip.update(new T.Vector3(x,y,z),performance.now(),0,true,aspect)
    assert(trip.near&&!board.hidden)
  }else{
    // Look straight across the apron toward the unblocked main entrance.
    const ray=new T.Vector3(0,0,-1).applyAxisAngle(new T.Vector3(0,1,0),-heading*Math.PI/180)
    const doorX=x+(4-z)*ray.x/ray.z
    assert(z<0&&ray.z>0&&doorX>58&&doorX<69.2)
    const pos=new T.Vector3(x,y,z)
    for(let i=0;i<380;i++)trip.area.motion.update(pos,.05*ray.x,.05*ray.z,1/60)
    assert(pos.z>5,'arrival route to the main entrance is obstructed')
  }
}

async function check(){
  assertParked(false)
  assert.equal(trip.area,null)
  // Neither flying through the stop nor passing over it should allow boarding.
  for(const [pos,foot] of [[stop,false],[stop.clone().setY(4),true],[western,true]]){
    trip.update(pos,performance.now(),0,foot,1)
    assert(!trip.near&&board.hidden&&!trip.key(true,false))
    board.click()
    assert(!trip.riding)
  }
  const update=(pos=stop,dt=0)=>trip.update(pos,performance.now(),dt,true,1)
  for(const cancel of [()=>trip.key(false,false),()=>trip.cancel(),()=>update(western)]){
    update()
    assert(trip.near&&!board.hidden&&trip.key(true,false))
    cancel()
    trip.update(stop,performance.now()+700,0,true,1)
    assert(!trip.riding)
    assert.equal(board.style.getPropertyValue('--hold'),undefined)
  }
  assert.equal(trip.area,null)
  // Queue the import and exercise the entire wait interval synchronously.
  trip.key(true,false)
  assertFrame(trip.update(stop,performance.now()+650,.1,true,1),1)
  assert.equal(trip.area,null)
  assertFrame(update(stop,30),1)
  assert(!trip.atSec)
  assert.equal(bus.parent,scene)
  // Leaving during an in-flight import must not teleport the player when
  // the asynchronous scene construction completes.
  trip.reset()
  assertParked(false)
  // Neither reduced motion nor Skip should move the bus or chase camera
  // while a slow first download is still pending. Reuse that same import.
  for(const prefersReduced of [true,false]){
    reduced=prefersReduced
    update()
    board.click()
    assertFrame(update(),1)
    if(!reduced){
      assertFrame(update(stop,1.5),1)
      skip.click()
    }
    const frozen=update(),parked=bus.position.clone()
    const eye=frozen.camera.position.clone(),orientation=frozen.camera.quaternion.clone()
    const waiting=update(stop,3)
    assertFrame(waiting,1)
    assert.equal(trip.area,null)
    assert(bus.position.distanceTo(parked)<.001)
    assert(waiting.camera.position.distanceTo(eye)<.001)
    assert(waiting.camera.quaternion.angleTo(orientation)<.001)
    trip.reset()
    assertParked(false)
  }
  const deadline=performance.now()+15000
  while(!trip.area&&performance.now()<deadline)await nextTurn()
  const area=trip.area
  assert(area&&area.scene!==scene,'SEC did not load')
  assertParked(false)
  assert.equal(arrivals.length,0)

  update()
  board.click()
  completeRide(false)
  assert.equal(arrivals.length,1)
  // The sidewalk approach runs beside the front corner of the 12.13 m bus.
  // Do not re-prompt at arrival. Keep the tap target when a joystick
  // coasts past the first frame of the boarding prompt.
  const approach=(dx,dz)=>update(new T.Vector3(57+dx,EYE_HEIGHT,-17.45+dz))
  approach(6.6,5.35)
  assert(!trip.near,'drop-off should leave the forward view clear')
  for(const side of [-1,1]){
    approach(side*8,2)
    assert(trip.near&&!board.hidden,'boarding at a bus end')
    approach(side*8.86,2)
    assert(trip.near&&!board.hidden,'release margin at the bumper')
    approach(side*10.5,2)
    assert(!trip.near&&board.hidden,'left the stop')
  }
  approach(6.6,4)
  assert(trip.near)
  approach(6.6,-4.95)
  assert(trip.near&&!board.hidden,'far curb at the end of the bus')
  approach(6.6,-7)
  assert(!trip.near)
  update(western)
  assert(trip.near)
  trip.key(true,false)
  assertFrame(trip.update(western,performance.now()+650,.1,true,.56),.56)
  completeRide(true)
  assert.equal(arrivals.length,2)

  // Skip by button on the way out and by motion preference on the way back.
  update()
  board.click()
  assertFrame(update(),1)
  skip.click()
  assert.equal(update(),null)
  assertParked(true)
  reduced=true
  update(western)
  board.click()
  assert.equal(update(western),null)
  assertParked(false)
  assert.equal(arrivals.length,4)
  assert.equal(trip.area,area,'return journeys should reuse the loaded SEC')
  assert.equal(scene.children.length,3,'the original campus must have exactly one bus and one stop')
}

const original=globalThis.matchMedia
try{
  globalThis.matchMedia=query=>({matches:reduced&&query.includes('prefers-reduced-motion')})
  await check()
  console.log('Shuttle passed boarding, cancellations, deferred SEC, both ride cameras, direct entry, return, skip and reduced motion.')
}finally{
  if(original===undefined)delete globalThis.matchMedia
  else globalThis.matchMedia=original
}
