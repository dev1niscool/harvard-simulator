// Enter the scaled Castle scene using its production spawn and movement API.
// Walk each complete route, including the return trip to the matching door.
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {createCastleRoom,nearestDoor} from '../src/lampoon-room.js'
import {castleLocal,castlePoint} from '../src/lampoon-layout.js'
import {EYE_HEIGHT} from '../src/collision.js'

import {cellarTread} from '../src/lampoon-stairs.js'
const {arrive,step,scale,canOpen,openGate}=createCastleRoom(T),eye=EYE_HEIGHT/scale
function stairs(cx,cz,rise,r,base){
  return Array.from({length:19},(_,j)=>{
    const angle=Math.PI*(1-j/18)
    return [cx+r*Math.cos(angle),cz+r*Math.sin(angle),base+rise*j/18]
  })
}
const front=[-1.95,-.081],bow=[3.16,-1.41]
const lobby=[front,[-1.23,-.13],[1.44,-.13],[3.16,-1.14],[4.7,-1.14]]
const office=[...lobby,[8.61,-1.18]]
const hall=[front,[-1.36,0],...stairs(0,.538,3.2,1.16,1.4),[1.16,0,4.6]]
const down=Array.from({length:19},(_,j)=>{const [x,y,z]=cellarTread(j);return [x,z,y]})
const basement=[front,[-1.16,-.13],...down,[1.85,-1.29,-1.95]]
const gateway=[3.10,-1.27,-1.95]
const elmer=[gateway,[3.10,.85,-1.95],[4.69,.85,-1.95]]
// A positive angular increment about the tower is clockwise in x,z.
for(let i=1;i<=12;i++){
  const [a,b]=down[i-1],[c,d]=down[i]
  assert.ok(a*(d+.53)-c*(b+.53)>0)
}
for(const [x,z,y] of [gateway,[3.10,.84,-1.95]]){
  const start=arrive(x,z,y)
  assert(canOpen(start))
  const sign=z<0?1:-1
  for(let i=0;i<14;i++)step(-.383*sign*.15,.924*sign*.15,1/60)
  assert((castleLocal(start.x,start.z)[1]+.25)*sign<-.25,'Closed gate must block passage')
}
const routes={
  'Bow Street to Freedom Square':[bow,[1.44,-.13],[-1.23,-.13],front],
  'Presidential office':[...lobby,[4.7,1.18]],
  'Narthex':[...office,[11.6,-1.14],[13.15,-.805]],
  'Bow Street to the writing desk and around the Narthex':[bow,...office.slice(4),[11.6,-1.14],
    [13.15,-.805],[13.89,-.805],[13.55,-.17],[12.65,-.34],[12.62,-1.39],[13.44,-1.51]],
  'Business office, Sanctum and Shop':[...office,[9.43,.004],[9.55,1.596],[10.27,1.419],[11.69,2.068],[15.42,2.14],[17.72,2.14],[20.94,2.09],[21.14,.42]],
  'Great Hall':[...hall,[7.23,0,4.6]],
  'Ibis':[...hall,...stairs(0,-.508,2.62,-1.18,4.6),[-1.18,0,7.22],[3,0,7.22]],
  'Hall down through the tower to the iron gate':[...hall.slice(1).reverse(),...basement.slice(1),...elmer],
  'Blot':[...basement,[1.50,-.49,-1.95],[1.50,.73,-1.95],[-.45,.73,-1.95]],
  'Elmer Room, Lower Starr and rear passage':[...basement,...elmer,
    [5.70,.86,-1.95],[9.6,.99,-1.95],[13,.99,-1.95],[16,.31,-1.95],[20.41,.05,-1.95],[21.16,.88,-1.95],[22.58,.88,-1.95]]
}
const failures=[]
function traverse(label,points,speed,fps){
  const at=([x,z,h=1.4])=>new T.Vector3(...castlePoint(x,h+eye,z))
  const local=p=>[...castleLocal(p.x,p.z),p.y-eye].map(v=>v.toFixed(3)).join(', ')
  const pos=arrive(...points[0])
  for(const target of points.slice(1).concat(points.slice(0,-1).reverse())){
    const end=at(target),dx=(end.x-pos.x)*scale,dz=(end.z-pos.z)*scale
    const n=Math.ceil(Math.hypot(dx,dz)*fps/speed)
    for(let j=0;j<n;j++)step(dx/n,dz/n,1/fps)
    if(target===gateway&&canOpen(pos)){
      openGate()
      for(let i=0;i<fps*.62;i++)step(0,0,1/fps)
    }
    // Feet meet a ramp at their uphill edge, unlike on level floors.
    if(Math.hypot(pos.x-end.x,pos.z-end.z)>.10||Math.abs(pos.y-end.y)>.54){
      failures.push(label+' at '+speed+' m/s and '+fps+' fps stopped at ['+local(pos)+'] going to ['+local(end)+']')
      return
    }
    if(target===front||target===bow)assert.equal(nearestDoor(pos,true),target===front?'front':'bow')
  }
}
for(const [name,path] of Object.entries(routes))for(const [speed,fps] of [[3.1,60],[8.4,15]])traverse(name,path,speed,fps)
assert.equal(failures.length,0,failures.join('\n'))
console.log('Lampoon round trips at walking and running speeds passed for '+Object.keys(routes).join(', ')+'.')
