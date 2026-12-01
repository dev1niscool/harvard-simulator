import {localPoint} from './navigation.js';
export function drawMap(canvas,world,places,selected,player,select) {
  const ctx=canvas.getContext('2d');
  const destinations=places.map(p=>({p,xy:localPoint(p)}));
  const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height,dpr=Math.min(2,devicePixelRatio);
  canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);
  const xs=destinations.map(d=>d.xy[0]),zs=destinations.map(d=>d.xy[1]);
  const minX=Math.min(...xs)-95,maxX=Math.max(...xs)+95,minZ=Math.min(...zs)-110,maxZ=Math.max(...zs)+110;
  const s=Math.min(w/(maxX-minX),h/(maxZ-minZ)),dx=(w-(minX+maxX)*s)/2,dz=(h-(minZ+maxZ)*s)/2;
  const xy=([x,z])=>[x*s+dx,z*s+dz];
  function line(ring) {
    ctx.beginPath();
    ring.forEach((pt,i)=>{const [x,y]=xy(pt);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
  }
  function area(ring,fill){line(ring);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  ctx.fillStyle='#eeece1';ctx.fillRect(0,0,w,h);
  world.parks.forEach(a=>area(a.ring,'#d4ddbd'));
  world.water.forEach(r=>area(r,'#a8cbd3'));
  world.roads.forEach(r=>{line(r.line);ctx.lineWidth=Math.max(.55,r.width*s);ctx.strokeStyle=/street/i.test(r.kind)?'#fffef8':'#f9f7ef';ctx.stroke()});
  world.buildings.forEach(b=>area(b.ring,'#c9c4b3'));
  let hit=[];
  for(const {p,xy:point} of destinations.filter(d=>d.p.id!==selected).concat(destinations.filter(d=>d.p.id===selected))){
    const [x,y]=xy(point),active=p.id===selected,r=active?6:4;
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=active?'#932e38':'#605b4a';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.4;ctx.stroke();
    hit.push({x,y,p});
    if(active){
      ctx.font='bold 12px DM,Arial';const tw=ctx.measureText(p.name).width+16,tx=Math.max(2,Math.min(w-tw-2,x-tw/2)),ty=Math.max(2,y-32);
      ctx.fillStyle='#433c32';ctx.fillRect(tx,ty,tw,22);ctx.fillStyle='white';ctx.fillText(p.name,tx+8,ty+15);
    }
  }
  if(player){
    const [x,y]=xy(player);ctx.fillStyle='#227f9e';ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.stroke();
  }
  ctx.fillStyle='#5e6758';ctx.font='bold 11px DM,Arial';ctx.fillText('↑ N',12,21);
  canvas.onclick=e=>{const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
    const nearest=hit.map(v=>[Math.hypot(x-v.x,y-v.y),v.p]).sort((a,b)=>a[0]-b[0])[0];if(nearest&&nearest[0]<20)select(nearest[1].id);};
}

export function createMinimap(canvas,world,stops){
  const [left,top,right,bottom]=world.meta.bounds;
  const atlas=document.createElement('canvas'),scale=1.2;
  atlas.width=Math.ceil((right-left)*scale);atlas.height=Math.ceil((bottom-top)*scale);
  const ctx=atlas.getContext('2d');
  ctx.scale(scale,scale);ctx.translate(-left,-top);
  ctx.fillStyle='#e7e5d7';ctx.fillRect(left,top,right-left,bottom-top);
  function fill(ring,color,holes=[]){
    ctx.fillStyle=color;ctx.beginPath();
    for(const loop of [ring,...holes]){
      loop.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath();
    }
    ctx.fill('evenodd');
  }
  world.parks.forEach(p=>fill(p.ring,'#bbc9a2'));
  world.water.forEach(r=>fill(r,'#9fbfc6'));
  world.surfaces.forEach(p=>fill(p.ring,p.kind==='road'?'#fffefa':'#efeee2',p.holes));
  world.buildings.forEach(p=>fill(p.ring,'#b4af9c',p.holes));
  for(const p of stops){
    const [x,z]=localPoint(p);ctx.fillStyle='#8f4346';ctx.beginPath();ctx.arc(x,z,3,0,2*Math.PI);ctx.fill();
  }
  const out=canvas.getContext('2d'),side=168,extent=250;
  canvas.width=canvas.height=side*2;out.scale(2,2);
  return function update(x,z,heading){
    out.fillStyle='#e7e5d7';out.fillRect(0,0,side,side);
    out.drawImage(atlas,(x-left-extent/2)*scale,(z-top-extent/2)*scale,extent*scale,extent*scale,0,0,side,side);
    out.save();out.translate(side/2,side/2);out.rotate(heading);out.fillStyle='#93383f';out.strokeStyle='#fff';out.lineWidth=2;
    out.beginPath();out.moveTo(0,-9);out.lineTo(6,7);out.lineTo(0,4);out.lineTo(-6,7);out.closePath();out.fill();out.stroke();out.restore();
  };
}
