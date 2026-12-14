// Exercise the assembled SEC, including vestibules, landscaping, furniture,
// gallery joins and the return descent, with the production walking solver.
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {createSec} from '../src/sec-scene.js'
import {EYE_HEIGHT} from '../src/collision.js'

const {motion}=createSec(T,null)
const main=[[63.6,-12],[63.6,4],[63.6,21.8]]
const aisle=[...main,[98,21.8]]
const west=[[4,2],[4,8],[4,21.8]]
const east=[[122,-6],[122,5],[122,10.5]]
const routes={
  'Western Avenue to west vestibule':[...main,[4,21.8],[4,8],[4,2]],
  'Fabrication studio':[...main,[21,21.8],[21,11],[32,11],[40,11]],
  'Active Learning Labs':[...main,[47,21.8],[47,8]],
  'Teaching studio':[...west,[4,29.68],[-10.69,29.68]],
  'Seminar room':[...west,[11,21.8],[11,28]],
  'Tiered lecture hall':[...main,[50.5,21.8],[50.5,31.11],[37.48,31.11,1.53]],
  'Engineering Yard entrance':[[72,54],[72,43],[72,42.5],[64,42.5]],
  'Lower level':[...main,[63.6,30.5],[65,30.5],[71,30.5,-2.4],[77.8,30.5,-4.8]],
  'Aisle to east wing':aisle,
  'Café and lifts':[...main,[76.77,21.8],[76.77,25.4],[76.77,21.8],[86.4,21.8]],
  'Gallery lounge':[...aisle,[98,37.5],[93,37.5],[87.45,37.5,2.7],[85.55,37.5,2.7],
    [80,37.5,5.4],[77,37.5,5.4],[77,41.62,5.4],[59.14,41.62,5.4],[59.14,21.8,5.4],[80,21.8,5.4]],
  'East Atrium to Susan Wojcicki Library':[...east,[119,13.5],[115,17.5,2.7],[114,18.5,2.7],
    [110,22.5,5.4],[108,26.8,5.4],[108,30.4,5.4]]
}
const failures=[]
function traverse(name,points,speed,fps){
  const [x,z]=points[0]
  const pos=new T.Vector3(x,EYE_HEIGHT,z)
  motion.reset(true)
  for(const [u,v,y=0] of points.slice(1).concat(points.slice(0,-1).reverse())){
    const dx=u-pos.x,dz=v-pos.z,n=Math.ceil(Math.hypot(dx,dz)*fps/speed)
    for(let j=0;j<n;j++)motion.update(pos,dx/n,dz/n,1/fps)
    // On ramps, the uphill edge of the foot volume touches first.
    if(Math.hypot(pos.x-u,pos.z-v)>.111||Math.abs(pos.y-EYE_HEIGHT-y)>.31){
      const stop=[pos.x,pos.z,pos.y-EYE_HEIGHT].map(n=>n.toFixed(3)).join(', ')
      failures.push(name+' at '+speed+' m/s, '+fps+' fps stopped at ['+stop+'] going to ['+[u,v,y].join(', ')+']')
      return
    }
  }
}
for(const [name,path] of Object.entries(routes))for(const [speed,fps] of [[3.1,60],[8.4,15]])traverse(name,path,speed,fps)
assert.equal(failures.length,0,failures.join('\n'))
console.log('SEC round trips passed at walking and running speeds for '+Object.keys(routes).join(', ')+'.')
