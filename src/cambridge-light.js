// NOAA fractional-year approximation. The vectors point to the sun in the game's
// east/up/south axes. UTC solar time also handles daylight-saving changes.
const rad=Math.PI/180,lat=42.374*rad,longitude=-71.117;
export function cambridgeSun(date){
  const day=(date-Date.UTC(date.getUTCFullYear(),0,1))/86400000;
  const year=date.getUTCFullYear();
  const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
  const gamma=2*Math.PI*(day-.5)/days;
  const equation=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));
  const dec=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);
  const minutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const angle=((minutes+equation+4*longitude)/4-180)*rad;
  const east=-Math.cos(dec)*Math.sin(angle),south=Math.sin(lat)*Math.cos(dec)*Math.cos(angle)-Math.cos(lat)*Math.sin(dec);
  const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(angle);
  return {east,south,up,altitude:Math.asin(Math.max(-1,Math.min(1,up)))/rad};
}
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
export const cambridgeClock=(date=new Date())=>clock.format(date);
