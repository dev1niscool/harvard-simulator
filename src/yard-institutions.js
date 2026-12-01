// Photographic elevations are rectified from the referenced original buildings.
// Ranges are the measured front-wall limits within the corresponding City model.
import {groundWalls,entranceFrame,drawPolygon,clipHeight,box,gable,shaft,moulding,stairs,masonryBands} from './yard-upgrades.js';

// Name, normal heading, main facade height, left/right limits on the survey,
// followed by the width and height used for a repeatable bay on unseen walls.
const profiles={
  '318-23':['emerson',12,16.0,.01,.977,5.05,15.95],
  '318-3':['holden',102,10.8,-.055,.90,4.7,6.8],
  '318-30':['houghton',102,13.0,0,.975,4.75,11.8],
  '318-35':['lamont',12,14.1,0,.99,4.5,13.9],
  '318-25':['lehman',57,17.1,-.022,.980,3.92,13.5],
  '318-27':['loeb',102,14.2,.423,.980,3.48,10.5],
  '318-4':['phillips',192,13.85,.028,1.02,3.6,13.83],
  '318-15':['robinson',192,15.7,.038,1.0,4.6,15.7],
  '318-28':['wadsworth',201,7.4,.014,.54,3.6,6.93],
};
export const isYardInstitution=id=>Object.hasOwn(profiles,id);

export function yardInstitutionProfile(b) {
  const profile=profiles[b.id];if(!profile)return null;
  const [name,angle,height,f0,f1,bay,sideHeight]=profile,rad=angle*Math.PI/180;
  const vx=Math.sin(rad),vz=-Math.cos(rad),ux=Math.cos(rad),uz=Math.sin(rad);
  const along=b.ring.map(([x,z])=>x*ux+z*uz),front=b.ring.map(([x,z])=>x*vx+z*vz);
  const uMin=Math.min(...along),width=Math.max(...along)-uMin;
  const zMin=Math.min(...front),depth=Math.max(...front)-zMin;
  return {name,height,sideHeight,draw(builder,pts,nx,nz,tx,tz) {
    const center=pts.reduce((sum,p)=>[sum[0]+p[0]/3,sum[1]+p[2]/3],[0,0]);
    const u=(center[0]*ux+center[1]*uz-uMin)/width,v=(center[0]*vx+center[1]*vz-zMin)/depth;
    const normal=nx*vx+nz*vz;
    const main=(normal>(name==='houghton'?.665:.91) && v>.54 && u>f0-.025 && u<f1+.025)||
      (name==='holden'&&normal<-.96&&v<.28);
    const yMax=main?height:sideHeight;
    const bottom=Math.min(...pts.map(p=>p[1]));if(bottom>yMax-.08)return false;
    const uv=main?p=>[Math.max(.001,Math.min(.999,1-((p[0]*ux+p[2]*uz-uMin)/width-f0)/(f1-f0))),p[1]/yMax]:
      p=>[(p[0]*tx+p[2]*tz)/bay,p[1]/yMax];
    const mat='../yard-architecture/'+name+(main?'-front':'-bay');
    const hi=Math.max(...pts.map(p=>p[1]));
    if(hi<=yMax+.05)drawPolygon(builder,mat,0xffffff,pts,uv);
    else{
      drawPolygon(builder,mat,0xffffff,clipHeight(pts,yMax,false),uv);
      drawPolygon(builder,name==='wadsworth'?'solid':'brick',name==='wadsworth'?0xbdac84:0xb39688,clipHeight(pts,yMax,true),p=>[(p[0]*tx+p[2]*tz)/9,p[1]/7]);
    }
    return true;
  }};
}

const ivory=0xe0d6bc,trim=0xbbae94,stone=0xa69b82,brick=0x98705b,iron=0x3f4643;
function frontCornice(B,F,w,y,projection=.27) {
  box(B,F,0,y,projection*.5,w,.17,projection,trim);
  box(B,F,0,y+.16,projection*.64,w+.12,.19,projection*1.26,ivory);
}
function formalDoor(B,F,width,top,style) {
  const stepCount=style==='lehman'?5:2,stepHeight=.13;
  stairs(B,F,width+.89,stepCount,stepHeight,.43);
  for(const s of [-1,1]){
    box(B,F,s*width*.53,stepCount*stepHeight,.16,.20,top-stepCount*stepHeight,.30,ivory);
    box(B,F,s*width*.53,top-.21,.21,.35,.21,.40,trim);
  }
  frontCornice(B,F,width+.7,top,.41);
  if(style==='wadsworth')gable(B,F,0,top+.30,.18,width+.85,.65,.37,ivory);
}
function pilaster(B,F,u,y,h,r,tone) {
  box(B,F,u,y,.16,r+.23,.2,.28,stone);
  box(B,F,u,y+.2,.15,r,h-.4,.26,tone);
  box(B,F,u,y+h-.2,.18,r+.33,.20,.35,ivory);
}
function steppedPediment(B,F,w,base,rise) {
  moulding(B,F,-w/2,base,0,base+rise,.18,.20,ivory);
  moulding(B,F,0,base+rise,w/2,base,.18,.20,ivory);
  frontCornice(B,F,w,base-.23,.29);
}
function roundPorch(B,F) {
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
function lamontPortal(B,F) {
  const w=12.85,h=6.95;
  for(const sign of [-1,1])box(B,F,sign*w/2-.05,.01,.14,.5,h,1.06,stone);
  box(B,F,0,h-.1,.16,w+.58,.53,1.14,trim);
  for(const u of [-3.92,-1.88,.17,2.21,4.24])box(B,F,u,.23,.22,.092,h-.39,.12,iron);
}
export function addYardInstitutionDetails(B,b,mesh) {
  const p=profiles[b.id];if(!p||!mesh)return;
  const [name,az, ,f0,f1]=p,walls=groundWalls(mesh);
  const center=(f0+f1)/2,F=entranceFrame(walls,b.ring,az,center);if(!F)return;
  if(name==='holden'){
    for(const direction of [az,az+180]){
      const end=entranceFrame(walls,b.ring,direction,direction===az?center:1-center);if(!end)continue;
      steppedPediment(B,end,10.88,6.91,3.75);stairs(B,end,2.85,2,.13,.20);
    }
  }else if(name==='loeb')roundPorch(B,F);
  else if(name==='lamont'){
    const entrance=entranceFrame(walls,b.ring,az,.686);if(entrance)lamontPortal(B,entrance);
  }else if(name==='lehman'){
    formalDoor(B,F,2.08,4.14,'lehman');steppedPediment(B,F,17.6,13.30,3.62);
    for(const u of [-8.28,-5.03,-2.78,2.78,5.03,8.28])pilaster(B,F,u,.65,12.09,.48,ivory);
  }else if(name==='emerson'){
    for(const u of [-15.4,-10.3,-5.4,5.4,10.3,15.4])pilaster(B,F,u,.87,9.81,.70,brick);
    stairs(B,F,2.85,4,.14,.22);masonryBands(B,mesh,[.88,10.87,11.31],ivory);
  }else if(name==='houghton'){
    // The entrance and the two tall sashes follow three separate planes on
    // the bowed front. Fit each surround to its own wall normal.
    for(const [imageU,w,door] of [[.525,2.73,true],[.385,2.19,false],[.652,2.07,false]]) {
      const opening=entranceFrame(walls,b.ring,az,f0+(1-imageU)*(f1-f0),.62);if(!opening)continue;
      const bottom=1.06,top=7.62;
      for(const sign of [-1,1]){
        box(B,opening,sign*w*.49,bottom,.115,.16,top-bottom,.24,trim);
        box(B,opening,sign*w*.49,bottom,.17,.27,.31,.34,ivory);
        box(B,opening,sign*w*.49,top-.41,.17,.32,.28,.35,ivory);
      }
      frontCornice(B,opening,w+.27,top,.42);
      if(door){
        stairs(B,opening,2.63,2,.13,.18);
        box(B,opening,0,4.99,.16,w-.18,.12,.27,ivory);
        box(B,opening,0,5.36,.13,1.48,.64,.15,0xc4c4ae);
      } else {
        box(B,opening,0,bottom-.11,.16,w+.18,.17,.34,ivory);
        for(const u of [-.38,0,.38])box(B,opening,u,1.44,.115,.029,5.44,.06,ivory);
        for(const y of [2.02,3.27,4.53,5.76])box(B,opening,0,y,.127,w-.32,.042,.062,ivory);
      }
    }
    masonryBands(B,mesh,[9.88,10.18],ivory);
  }else if(name==='phillips'){
    stairs(B,F,2.92,3,.14,.23);steppedPediment(B,F,7.42,12.37,2.42);
  }else if(name==='robinson'){
    stairs(B,F,3.14,4,.15,.20);masonryBands(B,mesh,[1.12,1.63,7.26,14.64],trim);
  }else if(name==='wadsworth')formalDoor(B,F,1.7,2.69,'wadsworth');
}
