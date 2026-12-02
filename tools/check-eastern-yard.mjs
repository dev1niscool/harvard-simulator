import assert from 'node:assert/strict'
import fs from 'node:fs'

import * as THREE from '../vendor/three.module.min.js'
import {easternYardFace} from '../src/eastern-yard.js'
import {collectYardFaces,prepareYardWalls} from '../src/yard-survey-walls.js'
import {addPusey,puseyGround,puseyOpen} from '../src/pusey.js'
import {createCampusCollision,EYE_HEIGHT} from '../src/collision.js'
import {createGroundMotion} from '../src/ground-motion.js'
import {makeNavigator} from '../src/navigation.js'
import {inPuseyCourt,courtFloor,inventoryTreeBase} from '../src/pusey-court.js'
const world=JSON.parse(fs.readFileSync(new URL('../assets/world.json',import.meta.url)))
const buffer=fs.readFileSync(new URL('../assets/structures.bin',import.meta.url))
const positions=new Float32Array(buffer.buffer,buffer.byteOffset,buffer.length/4)
const ids=['318-1','318-10','318-9','318-23','318-30','318-35','318-27','318-15','318-17']
const total={}
for(const id of ids){
  const b=world.buildings.find(b=>b.id===id),m=world.meshes[b.meshes[0]]
  const faces=collectYardFaces(b,positions.subarray(3*m.start,3*(m.start+m.count)))
  const measured=faces.map(f=>[f,easternYardFace(b,f)]).filter(([,p])=>p)
  assert(measured.length>=4,b.name+' should have registered return walls')
  const holes=measured.flatMap(([,p])=>p.openings)
  if(id==='318-17'){
    const [,east]=measured.find(([f])=>f.nx>.95&&f.len>21&&f.len<22&&f.bottom<1)
    const door=east.openings.find(o=>o.door)
    assert.equal(door.glass,'../eastern-yard/sever-east-door')
    assert(door.depth>.30&&Math.abs(door.u)<.05,'east portal sits behind its own survey plane')
    assert.equal(east.openings.filter(o=>Math.abs(o.u)<3&&o.y>5.8&&o.y<6.4).length,5,
      'five sashes above the east doorway')
  }
  if(id==='318-30'){
    let tablets=0
    const batch={tri(){},quad(material){if(material.endsWith('/houghton-inscription'))tablets++}}
    for(const [,p] of measured)p.decorate?.(batch)
    assert.equal(tablets,1,'the library inscription sits on the door of the curved bow')
  }
  assert(holes.some(o=>o.door||o.open),b.name+' needs its photographed entrance')
  if(b.name==='Canaday Hall')assert.equal(holes.filter(o=>o.door).length,id==='318-1'?3:2,'seven Canaday entrances across three surveyed ranges')
  assert(holes.filter(o=>o.depth>=.11).length>12,b.name+' needs recessed openings')
  for(const [f,p] of measured)for(const o of p.openings){
    assert(o.w>0&&o.h>0&&Number.isFinite(o.u),b.name+' invalid opening')
    assert(Math.abs(o.u)+o.w/2<=f.len/2+.035,b.name+' opening crosses a survey wall')
  }
  // Fire a ray through an off-centre light. A surviving sheet on the survey
  // plane or a misplaced backing makes the first hit too near the visitor.
  const [f,p]=measured.find(([f,p])=>f.bottom<1&&p.openings.some(o=>!o.open&&!o.door&&o.h>1&&o.w>1))
    ||measured.find(([f,p])=>f.bottom<1&&p.openings.some(o=>!o.open&&!o.door))
  const o=p.openings.find(o=>!o.open&&!o.door&&o.h>1)||p.openings.find(o=>!o.open&&!o.door)
  const ray=new THREE.Ray(new THREE.Vector3(...f.at(o.u-o.w*.19,o.y+o.h*.39,1)),new THREE.Vector3(-f.nx,0,-f.nz))
  const v=new THREE.Vector3(),a=new THREE.Vector3(),bb=new THREE.Vector3(),c=new THREE.Vector3()
  const hits=[]
  function tri(mat,tint,p,q,r){
    a.fromArray(p);bb.fromArray(q);c.fromArray(r)
    if(ray.intersectTriangle(a,bb,c,false,v))hits.push(v.distanceTo(ray.origin))
  }
  const B={tri,quad:(m,t,p,q,r,s)=>{tri(m,t,p,q,r);tri(m,t,p,r,s)}}
  const draw=prepareYardWalls(b,positions.subarray(3*m.start,3*(m.start+m.count)),easternYardFace)
  for(const part of f.parts)draw(B,part.j)
  assert(hits.length&&Math.min(...hits)>1.08,b.name+' glass must be physically behind its own facade')
  total[id]=holes.length
}
const scene=new THREE.Scene(),pusey=addPusey(THREE,scene)
scene.updateMatrixWorld(true)
const local=new THREE.Vector3(-1.2,-.90,-1.68),axis=new THREE.Vector3(1,0,0).transformDirection(pusey.matrixWorld)
const ray=new THREE.Raycaster(pusey.localToWorld(local),axis,0,2)
const first=ray.intersectObject(pusey,true)[0]
assert(first&&first.distance>1.50&&first.distance<1.70,'exposed glass behind the portal')
const centre=world.trees[world.treeData.findIndex(r=>r.id==='H1548689')]
assert(inPuseyCourt(...centre)&&!puseyOpen(...centre)&&puseyGround(...centre)===courtFloor)
assert(inventoryTreeBase({id:'H1548689'})+8.2<1.18,'maple crown must meet the court rail')
assert(scene.getObjectByName('Pusey Library · planted lightwell'))
for(const [x,z] of [[108,-240],[127.7,-235],[92.3,-247],[132,-231]])assert(puseyOpen(x,z))
assert(puseyGround(91.12,-292.81)<-1.99&&puseyOpen(91.12,-292.81),'landing above the original Pusey stairs')
const navigator=makeNavigator(world),physics=createCampusCollision(THREE,scene,{...world,trees:[]},puseyGround)
function walk(from,to){
  const visitor=new THREE.Vector3(from[0],puseyGround(...from)+1.76,from[1])
  const motion=createGroundMotion(THREE,physics,navigator)
  for(let k=0;k<260;k++)motion.update(visitor,(to[0]-from[0])/260,(to[1]-from[1])/260,1/65)
  return visitor
}
// Walk between the middle and side rails to the gallery sill. Back outside,
// cross the west approach at grade, then try walking straight into the lightwell.
const threshold=walk([83.01,-296.17],[91.28,-294.21])
assert(Math.hypot(threshold.x-91.28,threshold.z+294.21)<.30 && threshold.y<.05,'walking descent must reach the recessed doors')
// Leave the underground entrance on the clear lane between the center and side
// handrails. Give the visitor a normal walk/run input for the length of the
// thirteen-tread flight; an unscaled gravity or step response can stall here.
const bottom=pusey.localToWorld(new THREE.Vector3(-.8,0,-1.68))
const outside=pusey.localToWorld(new THREE.Vector3(-8,0,-1.68))
const length=Math.hypot(outside.x-bottom.x,outside.z-bottom.z)
for(const [fps,speed] of [[30,3.1],[120,3.1],[60,8.4],[24,25.2]]){
  const visitor=new THREE.Vector3(bottom.x,puseyGround(bottom.x,bottom.z)+EYE_HEIGHT,bottom.z)
  const motion=createGroundMotion(THREE,physics,navigator)
  const frames=Math.ceil(length*fps/speed)
  for(let i=0;i<frames;i++)motion.update(visitor,(outside.x-bottom.x)/frames,(outside.z-bottom.z)/frames,1/fps)
  const shortfall=Math.hypot(outside.x-visitor.x,outside.z-visitor.z)
  assert(shortfall<.16&&Math.abs(visitor.y-EYE_HEIGHT)<.04,
    `Pusey ascent at ${speed} m/s and ${fps} fps fell ${shortfall.toFixed(2)} m short, eye height ${visitor.y.toFixed(2)} m`)
}
const crossing=walk([105,-248],[104,-234])
assert(Math.hypot(crossing.x-104,crossing.z+234)<.13 && crossing.y>1.6,'the Houghton entrance approach remains accessible')
const railStop=walk([108,-238],[117.52,-236.78])
assert(!inPuseyCourt(railStop.x,railStop.z)&&railStop.x<112.6,'stone cap and pickets bound the court on foot')
console.log('Eastern Yard surveyed openings',total)
