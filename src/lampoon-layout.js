// Same two measured axes as the wedge in kirkland-lampoon.js.
const s=.383,c=.924
export function castleLocal(x,z){
  x+=28.70;z+=68.72
  return [(x*c+z*s)/(c*c+s*s),(z*c-x*s)/(c*c+s*s)]
}
export function castlePoint(u,y,v){
  return [-28.70+c*u-s*v,y,-68.72+s*u+c*v]
}
export function inCastle(x,z){
  if(x<-32||x>0||z<-74||z>-54)return false
  const [u,v]=castleLocal(x,z)
  return u<0?u*u+v*v<7.84:u<25.28&&v> -2.26-.066*u&&v<2.70+.05*u
}
export function castleLevel(x,y,z){
  if(!inCastle(x,z))return ''
  const [u,v]=castleLocal(x,z)
  if(y<2.84){
    if(u<2.09&&v>-.22&&y<.25)return 'Blot'
    if(u<4.10)return u>2&&v>-.26?'Elmer Room':'Castle stairs'
    if(u<9.6)return 'Elmer Room'
    if(u<19.85)return 'Lower Starr'
    return 'Lampoon basement'
  }
  if(y>=8.68&&u<6.84)return 'Ibis Room'
  if(y>=5.87)return u>=6.8?'Great Hall':'Upper gallery'
  if(Math.hypot(u-13.15,v+.805)<2.09)return 'Narthex library'
  if(u>20)return 'Lampoon shop'
  if(u>15.3)return 'Sanctum'
  return 'Lampoon Castle'
}
