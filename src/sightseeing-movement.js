import {inside} from './navigation.js';

// The visitor's centre stays clear of the rails, including at their joints.
const clearance = .43;
const skin = .00001;

export function createSightseeingBoundary(outline) {
  const edges = [];
  for (let i=0; i<outline.length; i++) {
    const [x,z] = outline[i], [endX,endZ] = outline[(i+1)%outline.length];
    const length = Math.hypot(endX-x,endZ-z);
    if (!length) continue;
    edges.push({x,z,length,tx:(endX-x)/length,tz:(endZ-z)/length,
      minX:Math.min(x,endX)-clearance,maxX:Math.max(x,endX)+clearance,
      minZ:Math.min(z,endZ)-clearance,maxZ:Math.max(z,endZ)+clearance});
  }

  function contains(x,z) {
    if (!inside(x,z,outline)) return false;
    return !edges.some(edge=>{
      if (x<edge.minX || x>edge.maxX || z<edge.minZ || z>edge.maxZ) return false;
      const px=x-edge.x, pz=z-edge.z;
      const along=Math.max(0,Math.min(edge.length,px*edge.tx+pz*edge.tz));
      return Math.hypot(px-along*edge.tx,pz-along*edge.tz)<clearance-1e-9;
    });
  }

  // A swept disc meets either the flat face of a segment or a circle at its
  // endpoint. Test the whole segment of motion, even when both ends are inside.
  function firstContact(x,z,dx,dz) {
    const speed2=dx*dx+dz*dz;
    if (speed2<1e-18) return null;
    const minX=Math.min(x,x+dx), maxX=Math.max(x,x+dx);
    const minZ=Math.min(z,z+dz), maxZ=Math.max(z,z+dz);
    let hit=null;
    function record(t,nx,nz) {
      if (t>=-1e-9 && t<=1 && (!hit || t<hit.t)) hit={t:Math.max(0,t),nx,nz};
    }
    for (const edge of edges) {
      if (maxX<edge.minX || minX>edge.maxX || maxZ<edge.minZ || minZ>edge.maxZ) continue;
      const px=x-edge.x, pz=z-edge.z;
      const nx=-edge.tz, nz=edge.tx;
      const toward=dx*nx+dz*nz;
      if (Math.abs(toward)>1e-12) {
        const side=toward<0?1:-1;
        const t=(side*clearance-(px*nx+pz*nz))/toward;
        const along=(px+t*dx)*edge.tx+(pz+t*dz)*edge.tz;
        if (along>=0 && along<=edge.length) record(t,side*nx,side*nz);
      }
      // Each joint is the first endpoint of exactly one edge in a closed ring.
      const dot=px*dx+pz*dz;
      if (dot>=0) continue;
      const discriminant=dot*dot-speed2*(px*px+pz*pz-clearance*clearance);
      if (discriminant<=0) continue;
      const t=(-dot-Math.sqrt(discriminant))/speed2;
      record(t,(px+t*dx)/clearance,(pz+t*dz)/clearance);
    }
    return hit;
  }

  function safeFraction(hit,dx,dz) {
    return Math.max(0,hit.t-skin/Math.hypot(dx,dz));
  }

  function constrain(x,z,dx,dz) {
    if (!Number.isFinite(dx) || !Number.isFinite(dz) || !contains(x,z)) return [0,0];
    const first=firstContact(x,z,dx,dz);
    if (!first) return [dx,dz];
    const advance=safeFraction(first,dx,dz);
    const traveledX=advance*dx, traveledZ=advance*dz;
    // Spend remaining movement along the rail. A second rail stops this slide.
    const into=dx*first.nx+dz*first.nz;
    const slideX=(1-first.t)*(dx-into*first.nx);
    const slideZ=(1-first.t)*(dz-into*first.nz);
    const next=firstContact(x+traveledX,z+traveledZ,slideX,slideZ);
    const slide=next?safeFraction(next,slideX,slideZ):1;
    const moveX=traveledX+slide*slideX, moveZ=traveledZ+slide*slideZ;
    // The ground solver receives one straight displacement. A long slide
    // around a projecting corner must not cut through it on that chord.
    const chord=firstContact(x,z,moveX,moveZ);
    const fraction=chord?safeFraction(chord,moveX,moveZ):1;
    return [moveX*fraction,moveZ*fraction];
  }
  return {contains,constrain};
}
