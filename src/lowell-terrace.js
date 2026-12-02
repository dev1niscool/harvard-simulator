// Coordinates follow the photographed courtyard face of Lowell, positive
// depth toward the lawn. In the 2021 USGS ground returns the lawn by the steps
// is 3.38 m NAVD88, the upper landing 4.38 m and the arch threshold 4.68 m.
const origin = [-102.80,-7.81], norm = Math.hypot(-.407,.914);
const nx = -.407/norm, nz = .914/norm;
const world = (u,y,d) => [origin[0]+u*nz+d*nx,y,origin[1]-u*nx+d*nz];
const west = -39.85, east = 4.65, rampEdge = -37.55, rampEnd = 30;
const steps = [{u:.18,half:1.68},{u:-31.85,half:1.63}];
const rise = 1/6, run = .415, count = 6;
const edge = u => 8.73+u*.009;
const deck = (u,d) => 1+.30*Math.max(0,1-d/edge(u));

export const lowellCourtLanding = 1.30;

export function lowellTerraceHeight(x,z) {
  const dx=x-origin[0],dz=z-origin[1],u=dx*nz-dz*nx,d=dx*nx+dz*nz;
  if(u<west||u>east||d<-.06)return null;
  if(d<=edge(u))return deck(u,Math.max(0,d));
  if(u<rampEdge&&d<=rampEnd)return Math.max(0,(rampEnd-d)/(rampEnd-edge(u)));
  const stair=steps.find(s=>Math.abs(u-s.u)<=s.half);
  if(!stair)return null;
  const step=Math.floor((d-edge(stair.u))/run);
  return step>=count?null:(count-1-Math.max(0,step))*rise+rise;
}

export function addLowellTerrace(B) {
  const pavement='stone', surface=0xb9aba0, stone=0xb9b1a3, light=0xd0c7b8;
  // Slabs stay structural in the shared campus export. Copings and balusters
  // have their own geometry, so their openings and shadows survive oblique views.
  const skin=(a,b,c,d,mat,color)=>B.quad(mat,color,...[a,b,c,d].map(p=>world(...p)),
    ...[a,b,c,d].map(([u,y,z])=>[u/4,(z+y)/4]));
  const face=(lo,hi,front,back,topFront,topBack,mat,color)=>
    skin([lo,topFront,front],[hi,topFront,front],[hi,topBack,back],[lo,topBack,back],mat,color);
  const wall=(l,r,d0,d1,y0,y1,y2,y3,color)=>
    skin([l,y0,d0],[r,y1,d1],[r,y3,d1],[l,y2,d0],'solid',color);
  const cap=(l,r,d,w,y,h,color)=>{
    const a=edge(l)+d,b=edge(r)+d;
    wall(l,r,a+w/2,b+w/2,y,y,y+h,y+h,color);
    skin([l,y+h,a+w/2],[r,y+h,b+w/2],[r,y+h,b-w/2],[l,y+h,a-w/2],'solid',color);
    wall(l,r,a-w/2,b-w/2,y,y,y+h,y+h,color);
  };
  const cuts=[west,rampEdge, ...steps.flatMap(s=>[s.u-s.half,s.u+s.half]),east].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i],dl=edge(l),dr=edge(r);
    skin([l,1,dl],[r,1,dr],[r,1.30,-.06],[l,1.30,-.06],pavement,surface);
    if(l===west||steps.some(s=>(l+r)/2>s.u-s.half&&(l+r)/2<s.u+s.half))continue;
    wall(l,r,dl,dr,0,0,1,1,stone);
    cap(l,r,-.08,.32,1,.11,light);
    cap(l,r,-.08,.31,1.64,.10,light);
    const bays=Math.ceil((r-l)/2.55);
    for(let j=0;j<=bays;j++){
      const u=l+(r-l)*j/bays,x0=Math.max(l,u-.105),x1=Math.min(r,u+.105);
      cap(x0,x1,-.08,.28,1.10,.55,stone);
    }
    const n=Math.max(2,Math.round((r-l)/.33));
    for(let j=0;j<n;j++){
      const u=l+(r-l)*(j+.5)/n;
      cap(u-.049,u+.049,-.08,.13,1.10,.54,light);
    }
  }
  // Both stair openings and the sloping bypass are visible in independent
  // ground-classified laser profiles. Each stair falls about one metre.
  for(const s of steps){
    const l=s.u-s.half,r=s.u+s.half,top=edge(s.u);
    for(let k=0;k<count;k++){
      const y=(count-k)*rise,d0=top+k*run,d1=d0+run;
      face(l,r,d1,d0-.012,y,y,pavement,light);
      wall(l,r,d1,d1,y-rise,y-rise,y,y,stone);
    }
    for(const sign of [-1,1]){
      const u=s.u+sign*(s.half+.105),l=u-.11,r=u+.11;
      // The stair cheeks have raking capstones and open balusters below.
      for(const off of [l,r])skin([off,1.65,top],[off,.65,top+count*run],[off,.76,top+count*run],[off,1.76,top],'solid',stone);
      skin([l,1.76,top],[r,1.76,top],[r,.76,top+count*run],[l,.76,top+count*run],'solid',light);
      for(let k=0;k<=count;k++){
        const y=(count-k)*rise,d=top+k*run;
        for(const off of [l+.04,r-.04])skin([off,y,d-.052],[off,y,d+.052],[off,y+.67,d+.052],[off,y+.67,d-.052],'solid',stone);
        wall(l+.04,r-.04,d+.052,d+.052,y,y,y+.67,y+.67,stone);
      }
    }
  }
  const a=edge(west),b=edge(rampEdge);
  skin([west,.008,rampEnd],[rampEdge,.008,rampEnd],[rampEdge,1,b],[west,1,a],pavement,surface);
  for(const u of [west,rampEdge])skin([u,0,edge(u)],[u,0,rampEnd],[u,.008,rampEnd],[u,1,edge(u)],'solid',stone);
}
