const radius=44;
export function stickVector(dx,dy){
  const distance=Math.hypot(dx,dy);
  if(distance<4)return [0,0];
  const strength=Math.min(1,(distance-4)/(radius-4));
  return [dx/distance*strength,-dy/distance*strength];
}

// Each thumb keeps its own pointer capture, including when the two cross the screen.
export function bindTouchControls(view,pad,engine){
  const knob=pad.firstElementChild;
  let stick=null,look=null;
  function releaseStick(){stick=null;pad.hidden=true;engine.setMove(0,0)}
  function reset(){releaseStick();look=null;engine.setVertical(0);engine.setWebHeld(false)}
  view.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch')return;
    const rect=view.getBoundingClientRect();
    const point={id:event.pointerId,x:event.clientX,y:event.clientY};
    if(event.clientX<rect.left+rect.width/2){
      if(stick)return;
      stick=point;pad.style.left=point.x+'px';pad.style.top=point.y+'px';
      knob.style.transform='translate(0,0)';pad.hidden=false;
    }else{
      if(look)return;
      look=point;
    }
    event.preventDefault();view.setPointerCapture(point.id);
  });
  view.addEventListener('pointermove',event=>{
    if(stick?.id===event.pointerId){
      const [x,z]=stickVector(event.clientX-stick.x,event.clientY-stick.y);
      knob.style.transform=`translate(${x*radius*.7}px,${-z*radius*.7}px)`;
      engine.setMove(x,z);
    }else if(look?.id===event.pointerId){
      engine.look(event.clientX-look.x,event.clientY-look.y);
      look.x=event.clientX;look.y=event.clientY;
    }
  });
  function end(event){if(stick?.id===event.pointerId)releaseStick();if(look?.id===event.pointerId)look=null}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(name,end);
  for(const button of document.querySelectorAll('[data-lift],#touch-web')){
    const held=down=>button.id==='touch-web'?engine.setWebHeld(down):engine.setVertical(down?Number(button.dataset.lift):0);
    button.onpointerdown=event=>{event.preventDefault();button.setPointerCapture(event.pointerId);held(true)};
    button.onlostpointercapture=()=>held(false);
  }
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  return reset;
}
