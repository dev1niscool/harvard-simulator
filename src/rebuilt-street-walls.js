// These portions of the municipal shell are supplied by detailed, closed
// elevations. Removing the original triangles lets glass sit behind a jamb
// and keeps the old surface out of the collision mesh.
const sections=new Map()
function section(id,a,b,top,tolerance=.065){
  const width=Math.hypot(b[0]-a[0],b[1]-a[1])
  const edge={x:a[0],z:a[1],tx:(b[0]-a[0])/width,tz:(b[1]-a[1])/width,width,top,tolerance}
  if(!sections.has(id))sections.set(id,[])
  sections.get(id).push(edge)
}
// The Crimson’s stepped middle bay projects 24 cm beyond the brick wings.
section('401-1',[37.40,-136.41],[32.39,-121.71],7.91,.27)
section('401-1',[37.40,-136.41],[45.00,-133.80],9.2)
section('401-1',[32.39,-121.71],[40.00,-119.10],9.2)
// Hampden Hall’s Mass Ave entrance and its adjoining Plympton display.
section('401-2',[59.04,-173.78],[48.50,-177.28],22.86)
section('401-2',[48.50,-177.28],[44.80,-166.50],22.86)
section('345-10',[-196.44,-287.49],[-191.13,-299.33],16.61)
section('357-9',[-246.58661,-177.35907],[-194.61882,-150.05725],16.64)
section('357-9',[-194.61882,-150.05725],[-178.84428,-187.76984],16.64)

export function rebuiltStreetWall(id,vertices){
  // MAC has four full-height walls. Keep all 26 municipal roof vents.
  if(id==='405-20')return vertices.some(p=>p[1]===0)&&vertices.some(p=>Math.abs(p[1]-22.7676)<.01)
  const fronts=sections.get(id)
  if(!fronts)return false
  return fronts.some(edge=>vertices.every(([x,y,z])=>{
    const dx=x-edge.x,dz=z-edge.z
    const along=dx*edge.tx+dz*edge.tz
    return y<=edge.top&&along>=-.055&&along<=edge.width+.055&&
      Math.abs(dx*edge.tz-dz*edge.tx)<=edge.tolerance
  }))
}
