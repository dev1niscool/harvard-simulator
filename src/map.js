import {streetCameras,streetPhotograph} from './street-view.js';
import {localPoint} from './navigation.js';
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));
const atlases=new WeakMap();

function mapAtlas(world){
  if(atlases.has(world))return atlases.get(world);
  const [left,top,right,bottom]=world.meta.bounds,scale=1.2;
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil((right-left)*scale);canvas.height=Math.ceil((bottom-top)*scale);
  const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.translate(-left,-top);
  ctx.fillStyle='#e8e4d8';ctx.fillRect(left,top,right-left,bottom-top);
  function fill(ring,color,holes=[]){
    ctx.fillStyle=color;ctx.beginPath();
    for(const loop of [ring,...holes]){loop.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath()}
    ctx.fill('evenodd');
  }
  for(const p of world.parks)fill(p.ring,'#bdcdaa');
  for(const r of world.water)fill(r,'#98c2cb');
  for(const p of world.surfaces)fill(p.ring,p.kind==='road'?'#fffdf5':'#f4efde',p.holes);
  for(const p of world.buildings)fill(p.ring,'#bbb2a2',p.holes);
  atlases.set(world,canvas);return canvas;
}

export function mapCamera(bounds,w,h,point,scale){
  const [west,north,east,south]=bounds;
  const minScale=Math.min(w/(east-west),h/(south-north))*.95;
  let s=clamp(scale,minScale,5),[x,z]=point;
  function constrain(){x=clamp(x,west,east);z=clamp(z,north,south)}
  function toWorld(px,py){return [x+(px-w/2)/s,z+(py-h/2)/s]}
  function toScreen(xx,zz){return [(xx-x)*s+w/2,(zz-z)*s+h/2]}
  return {toScreen,toWorld,get scale(){return s},
    resize(width,height){w=width;h=height},
    focus(point,scale=s){[x,z]=point;s=clamp(scale,minScale,5);constrain()},
    pan(dx,dy){x-=dx/s;z-=dy/s;constrain()},
    zoomAt(px,py,ratio){const [xx,zz]=toWorld(px,py);s=clamp(s*ratio,minScale,5);x=xx-(px-w/2)/s;z=zz-(py-h/2)/s;constrain()}
  };
}

function playerDot(ctx,x,y,heading=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.beginPath();
  ctx.moveTo(0,-9);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();
  ctx.fillStyle='#157f93';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.restore();
}

function drawBoundary(ctx,outline,toScreen,w,h){
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,0,w,h);
  outline.forEach((point,i)=>{const [x,y]=toScreen(point);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
  ctx.closePath();
  ctx.fillStyle='rgba(43,40,40,.25)';
  ctx.fill('evenodd');
  ctx.beginPath();
  outline.forEach((point,i)=>{const [x,y]=toScreen(point);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
  ctx.closePath();ctx.lineJoin='round';
  ctx.strokeStyle='#fff2df';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle='#9a3040';ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
}

export function createMap(canvas,world,places,{selected,player,visited,choose,trail,outline,contains}){
  const [west,north,east,south]=world.meta.bounds;
  const fit=outline?[
    Math.min(...outline.map(p=>p[0])),Math.min(...outline.map(p=>p[1])),
    Math.max(...outline.map(p=>p[0])),Math.max(...outline.map(p=>p[1]))
  ]:world.meta.bounds;
  const bounds=world.meta.bounds,atlas=mapAtlas(world),ctx=canvas.getContext('2d');
  const points=places.map(place=>({place,point:localPoint(place)}));
  let undiscovered=false;
  let selectedId=selected,photo=false,active=true,interacted=false,cameras=false,rows=[];
  let w=canvas.clientWidth,h=canvas.clientHeight;
  const initial=player||points.find(v=>v.place.id===selected)?.point||[0,0];
  const camera=mapCamera(bounds,w,h,initial,player?1.12:Math.min(w/930,h/920));
  const aerial=new Image();
  aerial.onload=()=>{if(active&&photo)draw()};
  const controls=canvas.parentElement;
  function draw(){
    if(!active)return;
    const dpr=Math.min(devicePixelRatio,2);
    w=canvas.clientWidth;h=canvas.clientHeight;camera.resize(w,h);
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=photo?'#555a4b':'#e8e4d8';ctx.fillRect(0,0,w,h);
    const [left,top]=camera.toScreen(west,north),s=camera.scale;
    ctx.drawImage(atlas,left,top,(east-west)*s,(south-north)*s);
    if(photo&&aerial.naturalWidth){ctx.drawImage(aerial,left,top,(east-west)*s,(south-north)*s)}
    if(outline)drawBoundary(ctx,outline,p=>camera.toScreen(...p),w,h);
    if(trail)drawTrail(ctx,trail,p=>camera.toScreen(...p));
    const labels=[];
    function label(text,x,y,important){
      ctx.font=(important?'600 ':'')+'12px system-ui';const width=ctx.measureText(text).width+10;
      const l=clamp(x-width/2,2,w-width-2),t=clamp(y-24,2,h-20);
      if(!important&&labels.some(b=>l<b[2]+4&&l+width>b[0]-4&&t<b[3]+3&&t+17>b[1]-3))return;
      ctx.fillStyle=important?'#6c2c36':photo?'#302d29e8':'#faf6eadf';ctx.beginPath();ctx.roundRect(l,t,width,18,4);ctx.fill();
      ctx.fillStyle=important||photo?'white':'#4a433b';ctx.fillText(text,l+5,t+13);labels.push([l,t,l+width,t+18]);
    }
    const visible=[];
    for(const {place,point} of points){
      if(undiscovered&&visited.has(place.id))continue;
      const [x,y]=camera.toScreen(...point);if(x<0||x>w||y<0||y>h)continue;
      ctx.beginPath();ctx.arc(x,y,place.id===selectedId?5:3.3,0,Math.PI*2);ctx.fillStyle=visited.has(place.id)?'#963d46':'#675c4f';ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle='#fff';ctx.stroke();visible.push({x,y,place});
    }
    const chosen=visible.find(p=>p.place.id===selectedId);
    if(chosen)label(chosen.place.name,chosen.x,chosen.y,true);
    if(s>.85)for(const v of visible)if(v!==chosen)label(v.place.name,v.x,v.y,false);
    if(cameras){ctx.fillStyle='#087c83';ctx.strokeStyle='#e6ffff';ctx.lineWidth=.8;
      for(const v of rows){const [x,y]=camera.toScreen(v.x,v.z);if(x<-4||x>w+4||y<-4||y>h+4)continue;ctx.beginPath();ctx.arc(x,y,s<.6?2.2:3.5,0,Math.PI*2);ctx.fill();ctx.stroke()}
    }
    if(player){const [x,y]=camera.toScreen(player[0],player[1]);playerDot(ctx,x,y,player[2]||0)}
    const meters=s>2?25:s>.7?50:100,len=meters*s;
    ctx.save();ctx.font='600 10px system-ui';ctx.fillStyle='#fffdf3e8';ctx.fillRect(10,h-29,len+12,20);ctx.fillStyle='#3d423c';ctx.fillText(meters+' m',16,h-17);ctx.fillRect(16,h-14,len,2);ctx.restore();
  }
  function local(e){const box=canvas.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]}
  const pointers=new Map();let dragged=false,pinch=0;
  function separation(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const [x,y]=local(e);if(!pointers.size)dragged=false;pointers.set(e.pointerId,{x,y,sx:x,sy:y});canvas.setPointerCapture(e.pointerId);if(pointers.size===2){dragged=true;pinch=separation()}};
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const [x,y]=local(e),dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
    if(pointers.size===2){const [a,b]=[...pointers.values()],distance=separation();camera.pan(dx/2,dy/2);if(pinch>1&&distance>1)camera.zoomAt((a.x+b.x)/2,(a.y+b.y)/2,distance/pinch);pinch=distance}
    else if(dragged||Math.hypot(x-p.sx,y-p.sy)>7){camera.pan(dragged?dx:x-p.sx,dragged?dy:y-p.sy);dragged=true}
    if(dragged){interacted=true;draw()}
  };
  canvas.onpointerup=e=>{const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(p&&!dragged){const [x,y]=local(e);if(cameras&&rows.length){let near=-1,d=17;for(const [i,v] of rows.entries()){const [px,py]=camera.toScreen(v.x,v.z),dist=Math.hypot(px-x,py-y);if(dist<d){near=i;d=dist}}if(near!==-1){streetPhotograph(controls,rows,near,choose);return}}const point=camera.toWorld(x,y);choose(...point)}};
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId)};
  canvas.onwheel=e=>{e.preventDefault();camera.zoomAt(...local(e),Math.exp(-clamp(e.deltaY,-300,300)*.002));interacted=true;draw()};
  canvas.onkeydown=e=>{const delta={ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]}[e.key];if(delta)camera.pan(...delta);else if(e.key==='Enter'){e.preventDefault();choose(...camera.toWorld(w/2,h/2));return}else return;e.preventDefault();draw()};
  for(const button of controls.querySelectorAll('[data-map-control]'))button.onclick=async()=>{
    switch(button.dataset.mapControl){
      case 'plus':camera.zoomAt(w/2,h/2,1.6);break;
      case 'minus':camera.zoomAt(w/2,h/2,1/1.6);break;
      case 'locate':camera.focus(initial,1.2);break;
      case 'campus':camera.focus([(fit[0]+fit[2])/2,(fit[1]+fit[3])/2],Math.min(w/(fit[2]-fit[0]),h/(fit[3]-fit[1]))*.95);break;
      case 'cameras':{
        cameras=!cameras;button.setAttribute('aria-pressed',String(cameras));const status=controls.parentElement.querySelector('.map-feedback');
        if(cameras)try{status.textContent='Loading street photographs…';rows=await streetCameras();if(contains)rows=rows.filter(p=>contains(p.x,p.z));if(!active)return;status.textContent=cameras?'Tap a teal point to see a street photograph.':''}catch{cameras=false;button.setAttribute('aria-pressed','false');status.textContent='Street photographs could not load. Tap Street photos to retry.'}else status.textContent='';break;
      }
      case 'aerial':photo=!photo;if(photo&&!aerial.src)aerial.src=new URL('../assets/ground.jpg',import.meta.url);button.setAttribute('aria-pressed',String(photo));break;
    }
    interacted=true;draw();
  };
  const observer=new ResizeObserver(draw);observer.observe(canvas);draw();
  return {filterUnvisited(on){undiscovered=on;draw()},select(place){if(!points.some(v=>v.place.id===place.id))points.push({place,point:localPoint(place)});selectedId=place.id;camera.focus(localPoint(place),Math.max(camera.scale,interacted?1:1.2));draw()},destroy(){active=false;observer.disconnect();pointers.clear()}};
}

export function createMinimap(canvas,world,outline){
  const atlas=mapAtlas(world),[west,north,east,south]=world.meta.bounds,sx=atlas.width/(east-west),sz=atlas.height/(south-north);
  const out=canvas.getContext('2d'),side=168,extent=220;
  canvas.width=canvas.height=side*2;out.scale(2,2);
  return (x,z,heading,trail)=>{
    out.fillStyle='#e7e5d7';out.fillRect(0,0,side,side);
    out.drawImage(atlas,(x-west-extent/2)*sx,(z-north-extent/2)*sz,extent*sx,extent*sz,0,0,side,side);
    const project=p=>[side/2+(p[0]-x)*side/extent,side/2+(p[1]-z)*side/extent];
    if(outline)drawBoundary(out,outline,project,side,side);
    if(trail)drawTrail(out,trail,project);
    playerDot(out,side/2,side/2,heading);
  };
}

function drawTrail(ctx,line,toScreen){
  if(!line?.length)return;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();line.forEach((p,i)=>{const [x,y]=toScreen(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
  ctx.strokeStyle='#fff5e2';ctx.lineWidth=5.3;ctx.stroke();
  ctx.strokeStyle='#ac4151';ctx.lineWidth=2.6;ctx.stroke();
  const [x,y]=toScreen(line.at(-1));ctx.beginPath();ctx.arc(x,y,5.2,0,Math.PI*2);
  ctx.fillStyle='#a52c41';ctx.fill();ctx.strokeStyle='#fffaf0';ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
}
