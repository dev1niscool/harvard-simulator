import assert from 'node:assert/strict'
import {readdirSync,statSync} from 'node:fs'
import * as THREE from '../vendor/three.module.min.js'
import {glazingLayout} from '../src/glazing-layouts.js'
import {createApertureAtlas,paneSeed} from '../src/window-glazing.js'

const asset=(path)=>new URL('../assets/'+path,import.meta.url)
const atlas=createApertureAtlas(THREE)
const entries=[]
for(const [folder,prefix] of [['textures',''],['dorms','../dorms/'],['yard-architecture','../yard-architecture/'],
  ['houses',''],['monuments',''],['river-east-fronts',''],['river-west-fronts','']]){
  for(const file of readdirSync(asset(folder))){
    const key=prefix+file.replace(/\.webp$/,''),layout=glazingLayout(key)
    if(!layout)continue
    entries.push(key)
    const slot=atlas.register(layout)
    assert.equal(atlas.register(layout),slot)
    assert.ok(layout.windows.length>0)
    assert.equal(layout.rooms.length,layout.windows.length)
    layout.windows.forEach(([l,b,r,t])=>{
      assert.ok(l>=0&&b>=0&&r<=1&&t<=1&&l<r&&b<t,key)
    })
  }
}
assert.ok(entries.length>=115)
for(const key of ['dunster','eliot','kirkland','gore','claverly','stone-court','new-quincy-gallery',
  'leverett-grid','lowell-court','lowell-lunette','concrete-bands','widener-sash','church-nave-glass','harvard-sash']){
  assert.ok(glazingLayout(key),key)
}
for(const key of ['brick','widener-attic-brick','church-blue-door','lowell-lantern','concrete-vent','lowell-arms','holden-front'])assert.equal(glazingLayout(key),null)
const namedDorms='apley canaday grays greenough hollis holworthy hurlbut lionel massachusetts matthews mower pennypacker stoughton straus thayer weld wigglesworth'.split(' ')
for(const name of namedDorms)assert.ok(glazingLayout('../dorms/'+name)?.windows.length,name)
const assetSize=statSync(asset('environment/glass-surroundings.webp')).size+statSync(asset('environment/harvard-window-interiors.webp')).size
assert.ok(assetSize<140*1024)
const checkLabel=(key,u,v)=>{
  const slot=atlas.register(glazingLayout(key)),width=atlas.mask.image.width,side=192
  return atlas.mask.image.data[(Math.floor(slot/8)*side+Math.floor(v*side))*width+(slot%8)*side+Math.floor(u*side)]
}
// The broad concrete fins, unglazed door/inscription cells and center bars
// must keep their original light response when the room behind them is lit.
assert.equal(checkLabel('concrete-bands',.151,.889),0)
assert.ok(checkLabel('concrete-bands',.083,.84)>0)
assert.equal(checkLabel('gore',.62,.72),0)
assert.equal(checkLabel('kirkland',.63,.72),0)
assert.equal(checkLabel('widener-sash',.257,.6),0)
assert.ok(checkLabel('widener-sash',.18,.60)>0)
const widener=glazingLayout('widener-sash')
for(const bounds of widener.rooms)assert.deepEqual(bounds,[0,0,1,1])
assert.equal(paneSeed(-17.824,4.331,-387.470),paneSeed(-17.8239,4.331,-387.4701))
const occupied=Array.from({length:900},(_,i)=>paneSeed(i%30*3,Math.floor(i/30)*3,-40))
assert.ok(new Set(occupied).size>880)
const lit=occupied.filter(s=>(s&65535)/65536>=1-.245).length
assert.ok(lit>175&&lit<260)
console.log(entries.length+' photographed facade materials share '+atlas.size+' aperture layouts. '+assetSize+' bytes of outdoor and interior photo atlases.')
