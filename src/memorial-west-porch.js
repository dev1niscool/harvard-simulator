// Cambridge survey west-facing eave, measured in the same metre grid as navigation.
export const memorialWestPorch={
  x:48.34332,z:-442.05293,nx:-.97378568,nz:-.22746746,width:16.30232,deck:1.35,back:-6.66,
  steps:9,tread:.29
}
export function memorialWestPorchHeight(x,z){
  const p=memorialWestPorch,dx=x-p.x,dz=z-p.z
  const u=dx*p.nz-dz*p.nx,v=dx*p.nx+dz*p.nz
  if(Math.abs(u)>p.width/2||v<p.back+.16||v>p.steps*p.tread)return null
  if(v<=0)return p.deck
  return .015+(p.steps-Math.floor(v/p.tread))*p.deck/p.steps
}
export const memorialWestPorchOpen=(x,z)=>memorialWestPorchHeight(x,z)!==null
