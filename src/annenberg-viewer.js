import * as T from '../vendor/three.module.min.js';
import {stickVector} from './touch.js';
import {readLocation} from './preferences.js';

// Visitors coming through the outdoor doorway return to the same position and
// view. Direct visitors use the regular Memorial Hall starting point.
const outdoor=new URLSearchParams(location.search);
if(readLocation(outdoor)){
  const back=new URL('../',location.href);
  for(const key of ['spot','light','camera'])if(outdoor.has(key))back.searchParams.set(key,outdoor.get(key));
  if(outdoor.get('tour')==='freewalk')back.searchParams.set('tour','freewalk');
  back.searchParams.set('play','1');
  document.querySelector('#back-to-campus').href=back.href;
}

const canvas=document.querySelector('#hall');
const status=document.querySelector('#load-status');
const presetButtons=[...document.querySelectorAll('[data-view]')];
const presets={
  dining:{eye:[-2.95,1.68,18.7],target:[0,8,-24]},
  gallery:{eye:[0,7.65,21.15],target:[0,7.6,-24]}
};
const touch=matchMedia('(pointer: coarse)');
const turnSpeed=1.35,walkSpeed=2.65,mouseScale=.0032;
const keyNames=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown']);
const keys=new Set();
const pad=document.querySelector('#joystick');
let stick,looking,side=0,forward=0,yaw=0,pitch=0,activeView='dining',room;
let renderer,scene,camera,frame=0,previous=0;

function requestDraw(){
  if(!frame&&room&&!document.hidden)frame=requestAnimationFrame(draw);
}
function clearInput(){
  keys.clear();stick=null;looking=null;side=0;forward=0;pad.hidden=true;
  canvas.classList.remove('dragging');previous=0;
}
function updateHelp(){
  const mobile=touch.matches;
  const help=activeView==='gallery'
    ?(mobile?'Drag to look around the gallery.':'Drag or use the arrow keys to look around.')
    :(mobile?'Left thumb to walk · Drag on the right to look':'WASD to walk · Drag to look · ← → to turn');
  document.querySelector('#movement-help').textContent=help;
}
function selectView(id){
  clearInput();activeView=id;
  const {eye,target}=presets[id];
  camera.position.fromArray(eye);
  const dx=target[0]-eye[0],dy=target[1]-eye[1],dz=target[2]-eye[2];
  yaw=Math.atan2(dx,-dz);pitch=Math.atan2(dy,Math.hypot(dx,dz));
  for(const button of presetButtons)button.setAttribute('aria-pressed',String(button.dataset.view===id));
  document.querySelector('#view-status').textContent=id==='gallery'?'At the east gallery overlooking the hall.':'On the dining floor facing the west window.';
  updateHelp();requestDraw();
}
function resize(){
  if(!renderer)return;
  const {width,height}=canvas.getBoundingClientRect();
  if(!width||!height)return;
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();requestDraw();
}
function draw(now){
  frame=0;
  const dt=previous?Math.min((now-previous)/1000,.12):1/60;
  previous=now;
  const down=code=>Number(keys.has(code));
  const pan=down('ArrowRight')-down('ArrowLeft');
  const tilt=down('PageUp')-down('PageDown')+(activeView==='gallery'?down('ArrowUp')-down('ArrowDown'):0);
  yaw+=pan*turnSpeed*dt;
  pitch=Math.max(-1.43,Math.min(1.43,pitch+tilt*turnSpeed*dt));
  if(activeView==='dining'){
    const across=side+down('KeyD')-down('KeyA');
    const ahead=forward+down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown');
    const scale=walkSpeed*dt/Math.max(1,Math.hypot(across,ahead));
    const dx=(across*Math.cos(yaw)+ahead*Math.sin(yaw))*scale;
    const dz=(across*Math.sin(yaw)-ahead*Math.cos(yaw))*scale;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
    for(let i=0;i<steps;i++){
      const x=camera.position.x+dx/steps;
      if(room.canStand(x,camera.position.z))camera.position.x=x;
      const z=camera.position.z+dz/steps;
      if(room.canStand(camera.position.x,z))camera.position.z=z;
    }
  }
  camera.rotation.set(pitch,-yaw,0,'YXZ');
  renderer.render(scene,camera);
  if(keys.size||side||forward)requestDraw();else previous=0;
}

canvas.addEventListener('pointerdown',event=>{
  if(!room||event.button!==0)return;
  const point={id:event.pointerId,x:event.clientX,y:event.clientY};
  const leftHalf=event.clientX<canvas.getBoundingClientRect().left+canvas.clientWidth/2;
  if(event.pointerType==='touch'&&leftHalf&&activeView==='dining'){
    if(stick)return;
    stick=point;pad.hidden=false;pad.style.left=point.x+'px';pad.style.top=point.y+'px';
    pad.firstElementChild.style.transform='none';
  }else{
    if(looking)return;
    looking=point;canvas.classList.add('dragging');
  }
  event.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(point.id);
});
canvas.addEventListener('pointermove',event=>{
  if(stick?.id===event.pointerId){
    [side,forward]=stickVector(event.clientX-stick.x,event.clientY-stick.y);
    pad.firstElementChild.style.transform=`translate(${side*27}px,${-forward*27}px)`;
    requestDraw();
  }else if(looking?.id===event.pointerId){
    yaw+=(event.clientX-looking.x)*mouseScale;
    pitch=Math.max(-1.43,Math.min(1.43,pitch-(event.clientY-looking.y)*mouseScale));
    looking.x=event.clientX;looking.y=event.clientY;requestDraw();
  }
});
function release(event){
  if(stick?.id===event.pointerId){stick=null;pad.hidden=true;side=0;forward=0}
  if(looking?.id===event.pointerId){looking=null;canvas.classList.remove('dragging')}
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
window.addEventListener('keydown',event=>{
  if(!room||event.ctrlKey||event.metaKey||event.altKey||!keyNames.has(event.code)||
    (document.activeElement!==canvas&&document.activeElement!==document.body))return;
  event.preventDefault();keys.add(event.code);requestDraw();
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',clearInput);
canvas.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{clearInput();if(!document.hidden)requestDraw()});
touch.addEventListener('change',updateHelp);
for(const button of presetButtons){
  button.addEventListener('click',()=>{selectView(button.dataset.view);canvas.focus({preventScroll:true})});
}

async function start(){
  const {buildAnnenberg}=await import('./annenberg-room.js');
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,touch.matches?1.35:1.7));
  renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();scene.background=new T.Color(0x33271f);
  camera=new T.PerspectiveCamera(66,1,.045,110);
  room=await buildAnnenberg(T,scene);
  T.DefaultLoadingManager.onLoad=requestDraw;
  selectView('dining');resize();
  for(const button of presetButtons)button.disabled=false;
  status.hidden=true;
  new ResizeObserver(resize).observe(canvas);
}
start().catch(error=>{
  console.error('Annenberg interior',error);
  status.textContent='The 3D room could not open. View the source photographs or return to campus.';
});
