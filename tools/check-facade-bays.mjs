import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {fitFacadeBays,dressFacade} from '../src/facade-bays.js'
import {createWindowDepth} from '../src/window-depth.js'

// A 9.1 metre Cambridge wall, split diagonally, starts inside the first
// window. Both triangles should be fitted to the same three full bays.
const face={range:[.108,0,.808,.5],scaleU:13,U:[13,0,0],origin:[0,0,0],tris:[
  {off:0,uv:[[.108,0],[.808,0],[.108,.5]]},
  {off:3,uv:[[.808,0],[.808,.5],[.108,.5]]}
]}
const original=face.tris.flatMap(t=>t.uv.map(([u])=>u*13))
const uv=new T.Float32BufferAttribute(new Float32Array(12),2)
fitFacadeBays(face,uv)
assert.deepEqual(face.range,[0,0,.75,.5])
for(let i=0;i<uv.count;i++){
  const x=face.origin[0]+face.U[0]*uv.getX(i)
  assert(Math.abs(original[i]-x)<1e-5,'Physical sash and wall texture must agree')
}

const load=T.TextureLoader.prototype.load
T.TextureLoader.prototype.load=()=>new T.Texture()
try{
  const depth=createWindowDepth(T,new T.Scene())
  for(const key of ['facade-brick','facade-street-wood-white','street-shopfront','widener-sash','brick']){
    const surface=depth.material(key,new T.MeshLambertMaterial({map:new T.Texture()}))
    dressFacade(T,key,surface)
    const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader}
    surface.onBeforeCompile(shader)
    const expected=key.startsWith('facade-')||key==='street-shopfront'
    assert.equal(shader.fragmentShader.includes('vec2 framePoint='),expected,key)
    assert.equal(Boolean(shader.uniforms.bayOpening),expected,key)
  }
}finally{T.TextureLoader.prototype.load=load}
console.log('Verified continuous window bays, their inverse coordinates and the generic-only reveal shader.')
