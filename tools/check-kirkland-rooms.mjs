// Test the assembled rooms. Walk the actual phone/keyboard spawn points
// through the joins and across both turning landings, then back again.
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {createKirkland} from '../src/kirkland-interiors.js'
import {houseDoors} from '../src/kirkland-visit.js'
import {EYE_HEIGHT} from '../src/collision.js'
import {landmarkPlaces} from '../src/landmark-places.js'
import {localPoint} from '../src/navigation.js'

const failures=[]
const [hall,front,garden]=houseDoors.map(d=>d.start.slice(0,2))
for(const [i,id] of ['kirkland-dining','hicks-house'].entries()){
  const [x,z]=localPoint(landmarkPlaces.find(d=>d.id===id))
  const [a,b]=houseDoors[i].outside
  assert(Math.hypot(a-x,b-z)<2.28,id+' map start should offer entry')
}
const foyer=[[4.56,-1.74],hall]
const dining=[...foyer,[0,1.03]]
const bay=[[5.9,.72],front,[4.02,.72]]
const stair=[...bay,[4.02,1.8],[6.65,1.8,1.46],[6.65,2.85,1.46],[3.45,2.85,2.92],[3.45,5.48,2.92],[6.55,5.48,2.92]]
const rear=[[5.58,5.28],[5.58,7.54]]
const routes={
  hall:{
    'Double doors to servery':[...dining,[0,21.24],[3.46,21.24],[3.46,23.55]],
    'Private dining':[...dining,[-3.46,1.03],[-3.46,-.87],[-4.6,-.87],[-4.6,-5.96]],
    'Common rooms':[...foyer,[0,-8.18],[-2.71,-8.18],[-2.71,-23.65],[-3.57,-24.35],[-3.57,-27.14],[-1.25,-27.14],[-1.25,-31.22],[-1.25,-33.62]]
  },
  hicks:{
    'JFK to garden':[...bay,[3.62,5.28],...rear,[3.33,7.54],[3.33,9.27],garden,[-4.1,10.36]],
    'Library connector':[garden,[-8.68,9.27]],
    'Reading rooms':[[5.9,.72],[8.02,.72],[8.02,5.28],...rear,[5.58,9.7],[9.96,9.7],[9.96,6.76]],
    'Third-floor rooms':[...stair.slice(0,6),[3.96,2.85,2.92],[3.96,1.815,2.92],[6.65,1.815,4.38],[6.65,2.845,4.38],[3.96,2.845,5.84],[3.96,4.36,5.84],[8.1,4.36,5.84],[8.1,3.03,5.84]],
    'Upper study':[...stair,[8.07,5.48,2.92],[8.07,.73,2.92],[4.006,.73,2.92]],
    'Upper rear wing':[...stair,[6.55,8,2.92],[6.18,9.75,2.92]],
    'Upper side room':[...stair,[6.55,8,2.92],[7.77,8,2.92],[7.77,9.52,2.92]]
  }
}
for(const [kind,paths] of Object.entries(routes)){
  const {motion,collision}=createKirkland(T,kind)
  for(const [name,points] of Object.entries(paths))for(const [speed,fps] of [[2.294,60],[4.884,18]]){
    const [x,z]=points[0]
    const pos=new T.Vector3(x,EYE_HEIGHT,z)
    assert(collision.clear(pos,true),name+' spawn is blocked')
    motion.reset(true)
    for(const [u,v,h=0] of points.slice(1).concat(points.slice(0,-1).reverse())){
      const dx=u-pos.x,dz=v-pos.z,n=Math.ceil(Math.hypot(dx,dz)*fps/speed)
      for(let j=0;j<n;j++)motion.update(pos,dx/n,dz/n,1/fps)
      if(Math.hypot(pos.x-u,pos.z-v)>.09||Math.abs(pos.y-EYE_HEIGHT-h)>.32){
        failures.push(name+' at '+speed+' m/s stopped at '+pos.toArray().map(n=>n.toFixed(3))+' on way to '+[u,v,h])
        break
      }
    }
  }
}
assert.equal(failures.length,0,failures.join('\n'))
console.log('Kirkland and Hicks House passed 20 round trips, including the garden door, both common rooms and the library stair.')
