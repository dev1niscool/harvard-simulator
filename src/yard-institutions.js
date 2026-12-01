import {box,shaft,stairs} from './yard-upgrades.js'

// Each institution now uses its own surveyed wall profile. Keep the existing
// curved porch at Loeb aligned to the centre of its newly modeled front.
const institutionIds=new Set(['318-23','318-3','318-30','318-35','318-25','318-27','318-4','318-15','318-28'])
export const isYardInstitution=id=>institutionIds.has(id)
const ivory=0xe0d6bc,trim=0xbbae94,stone=0xa69b82,iron=0x3f4643

export function roundPorch(B,F) {
  const w=4.4,r=1.68,center=-.08,top=3.48;
  for(let n=0;n<20;n++){
    const a=n*Math.PI/20,b=(n+1)*Math.PI/20;
    const p=(y,t)=>F(w*.5*Math.cos(t),y,center+r*Math.sin(t));
    B.quad('solid',ivory,p(top,a),p(top,b),p(top+.26,b),p(top+.26,a));
    B.tri('solid',stone,F(0,top+.26,.02),p(top+.26,a),p(top+.26,b));
    box(B,F,w*.5*Math.cos(a),top+.27,center+r*Math.sin(a),.036,.57,.036,iron);
    B.quad('solid',iron,p(top+.8,a),p(top+.8,b),p(top+.86,b),p(top+.86,a));
  }
  for(const a of [.22,.98,2.15,2.94]){
    const x=w*.48*Math.cos(a),z=center+r*.97*Math.sin(a);
    box(B,F,x,.15,z,.42,.22,.42,trim);shaft(B,F,x,z,.35,2.93,.149,ivory);
    box(B,F,x,3.23,z,.43,.23,.43,ivory);
  }
  stairs(B,F,3.18,3,.105,.49);
}
