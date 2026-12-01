// Coordinates follow the seventy-four-metre Quincy Street face of Cambridge mesh 299-6.
export const gundColonnade = {x:234.2,z:-547.5,nx:-.98792,nz:-.15491,
  columns:[-35.5,-27.9,-20.3,-12.7,-5.1,2.5,10.1,17.7,25.3,32.9]}

export function gundArcadeOpen(x,z){
  const f=gundColonnade,dx=x-f.x,dz=z-f.z
  const u=dx*f.nz-dz*f.nx,d=dx*f.nx+dz*f.nz
  if(u < -37.25 || u > 34.8 || d < -4.08 || d>.95)return false
  if(u>9.8 && u<16.3 && d < -1.07)return false
  return true
}

// The columns straddle the edge of the city's footprint, so index them individually.
export const gundPostFootprints=gundColonnade.columns.map(u=>{
  const f=gundColonnade,cx=f.x+f.nz*u+f.nx*.41,cz=f.z-f.nx*u+f.nz*.41
  return {id:'gund-column',ring:Array.from({length:12},(_,i)=>{
    const a=i*Math.PI/6
    return [cx+.37*Math.cos(a),cz+.37*Math.sin(a)]
  })}
})
