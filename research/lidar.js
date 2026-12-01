const get = id => document.getElementById(id);
const siteMenu = get('site'), partMenu = get('part'), cut = get('cut'), direction = get('direction');
let catalog, views, site, part, samples, bounds, planProjection;
let serial = 0;
let aerialPhoto;

async function readSurveyFile(path, format) {
  const url=new URL(path,location.href);
  let lastError;
  for(let attempt=0;attempt<3;attempt++){
    if(attempt){
      await new Promise(resolve=>setTimeout(resolve,attempt*400));
      url.searchParams.set('retry',Date.now().toString(36));
    }
    let response;
    try{
      response=await fetch(url);
      if(response.ok)return await response[format]();
      lastError=new Error('Survey request returned HTTP '+response.status);
    }catch(error){lastError=error;}
    if(response && response.status<500 && response.status!==429)break;
  }
  throw lastError;
}

function surface(canvas) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.font = '12px system-ui';
  return {ctx, width, height};
}

function drawPlan(strip) {
  const {ctx, width, height} = surface(get('plan'));
  const k = Math.min((width-49)/Math.max(1,bounds.xmax-bounds.xmin),
                     (height-43)/Math.max(1,bounds.zmax-bounds.zmin));
  const left = (width-k*(bounds.xmax+bounds.xmin)) / 2;
  const top = (height-k*(bounds.zmax+bounds.zmin)) / 2;
  const px = x => left+x*k, py = z => top+z*k;
  planProjection = {k,left,top};
  ctx.fillStyle = '#233a39'; ctx.fillRect(0,0,width,height);
  if(get('aerial').checked && aerialPhoto?.complete && aerialPhoto.naturalWidth){
    const [,x,z,mx,mz]=part.aerial;
    ctx.drawImage(aerialPhoto,px(x-part.origin[0]),py(z-part.origin[1]),aerialPhoto.naturalWidth*mx*k,aerialPhoto.naturalHeight*mz*k);
  }
  ctx.strokeStyle = '#b0c0a8'; ctx.lineWidth = 1;
  for (const ring of part.outline) {
    ctx.beginPath();
    ring.forEach(([x,z],i) => i ? ctx.lineTo(px(x),py(z)) : ctx.moveTo(px(x),py(z)));
    ctx.closePath(); ctx.stroke();
  }
  ctx.globalAlpha=get('aerial').checked && aerialPhoto?.naturalWidth ? .55 : 1;
  for (const [x,z,h] of samples) {
    const level = (h-bounds.bottom)/Math.max(1,bounds.top-bounds.bottom);
    ctx.fillStyle = 'hsl('+Math.round(174-level*120)+' 48% '+Math.round(33+level*39)+'%)';
    ctx.fillRect(px(x)-.8,py(z)-.8,1.7,1.7);
  }
  ctx.globalAlpha=1;
  const horizontal = direction.value==='east', low=strip.at-strip.half, high=strip.at+strip.half;
  ctx.fillStyle = 'rgba(255,225,140,.18)';ctx.strokeStyle = '#ffe294';ctx.lineWidth = 1.5;
  if(horizontal) ctx.fillRect(0,py(low),width,(high-low)*k);
  else ctx.fillRect(px(low),0,(high-low)*k,height);
  ctx.beginPath();
  if(horizontal){ctx.moveTo(0,py(strip.at));ctx.lineTo(width,py(strip.at));}
  else{ctx.moveTo(px(strip.at),0);ctx.lineTo(px(strip.at),height);}
  ctx.stroke();
  ctx.fillStyle='#fff4d9';ctx.fillText('↑ N',10,18);
  const bar=[2,5,10,20,50].filter(m=>m*k<width*.21).pop()||1;
  ctx.fillRect(11,height-13,bar*k,2);ctx.fillText(bar+' m',10,height-18);
}

function drawSection(rows, min, max) {
  const {ctx,width,height}=surface(get('section'));
  const left=40,right=12,top=15,bottom=32;
  const x=d=>left+(width-left-right)*(d-min)/Math.max(1,max-min);
  const spacing=Math.max(2,Math.ceil((bounds.top-bounds.bottom)/6/2)*2);
  const first=Math.floor(bounds.bottom/spacing)*spacing, last=Math.ceil(bounds.top/spacing)*spacing+1;
  const y=h=>height-bottom-(h-first)/(last-first)*(height-bottom-top);
  ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,width,height);
  ctx.lineWidth=1;ctx.textAlign='right';
  for(let label=first;label<=last;label+=spacing){
    ctx.strokeStyle='#d8d9cd';ctx.beginPath();ctx.moveTo(left,y(label));ctx.lineTo(width-right,y(label));ctx.stroke();
    ctx.fillStyle='#475b56';ctx.fillText(label+' m',left-5,y(label)+4);
  }
  ctx.textAlign='left';
  ctx.fillText(direction.value==='east'?'West':'North',left,height-9);
  ctx.textAlign='right';ctx.fillText(direction.value==='east'?'East':'South',width-right,height-9);
  ctx.textAlign='center';ctx.fillText((max-min).toFixed(0)+' m across',.5*(width+left-right),height-9);
  // Each blue sample is paired with its laser shot at the same XY. Avoid
  // joining through gaps between separate wings or across the courtyard.
  for(const [position,,city] of rows){ctx.fillStyle='#197189';ctx.fillRect(x(position)-1.6,y(city)-1.6,3.2,3.2);}
  ctx.fillStyle='#a6285c';
  for(const [position,,city,repaired] of rows){
    if(repaired!==undefined && repaired!==city)ctx.fillRect(x(position)-2.8,y(repaired)-2.8,5.6,5.6);
  }
  ctx.fillStyle='#a26507';
  for(const [position,laser] of rows){ctx.beginPath();ctx.arc(x(position),y(laser),1.55,0,2*Math.PI);ctx.fill();}
}

function render(){
  if(!samples?.length||get('inspector').hidden)return;
  const east=direction.value==='east', a=east?'zmin':'xmin', b=east?'zmax':'xmax';
  const at=bounds[a]+Number(cut.value)/1000*(bounds[b]-bounds[a]);
  const half=Math.max(1.25,Math.min(2.75,(bounds[b]-bounds[a])*.035));
  drawPlan({at,half});
  const rows=[];
  for(const [x,z,laser,city,repaired] of samples){
    if(Math.abs((east?z:x)-at)<=half)rows.push([east?x:z,laser,city,repaired]);
  }
  drawSection(rows,east?bounds.xmin:bounds.zmin,east?bounds.xmax:bounds.zmax);
  get('summary').textContent=(rows.length?rows.length.toLocaleString()+' displayed pairs in this '+(2*half).toFixed(1)+' m strip.':'No displayed building returns in this strip. Move the section to cross a roof.')+
    ' '+part.returns.toLocaleString()+' first building returns with a city roof match in survey record '+part.id+'.';
}

async function loadLocation() {
  const token=++serial; aerialPhoto=null;
  const [siteId,componentId]=location.hash.slice(1).split('/');
  site=catalog.sites.find(row=>row.id===siteId)||catalog.sites.find(row=>row.id==='widener-library');
  siteMenu.value=site.id;
  const view=views.find(item=>item.id===site.id);
  get('photo').href='architecture.html#campus/'+site.id;
  get('play').href='../?'+new URLSearchParams({start:site.id,spot:[...view.pose,view.mode||'walk'].join(','),light:view.light,camera:'first',play:'1'});
  partMenu.replaceChildren();
  const parts=site.parts.map(id=>catalog.parts[id]);
  const selected=parts.find(row=>row.id===componentId) || parts.reduce((a,b)=>(b.returns||0)>(a?.returns||0)?b:a,null);
  for(const row of parts)partMenu.append(new Option(row.name+' · '+row.id,row.id));
  get('part-label').hidden=parts.length<=1;
  get('fly').hidden=!selected?.flight;
  if(selected?.flight)get('fly').href='../?'+new URLSearchParams({start:site.id,spot:[...selected.flight,'fly'].join(','),light:'day',camera:'first',play:'1'});
  get('inspector').hidden=true;samples=null;planProjection=null;
  const status=get('status');status.hidden=false;
  if(!selected?.samples){
    status.textContent=site.id==='pusey-library'?'Pusey Library is underground. Its entrance and sunken court are visible in the architectural field study.':'This record has no paired roof samples available for a section.';
    return;
  }
  part=selected;partMenu.value=part.id;
  const holdout=part.holdout;
  const coverage=Number.isFinite(part.sampledFraction)?'Laser comparisons occupy about '+Math.round(100*part.sampledFraction)+'% of this inset footprint at one-metre spacing. ':'';
  get('coverage').textContent=coverage+(holdout?.cells>=20?'In '+holdout.cells.toLocaleString()+' one-metre cells reserved for testing, the median absolute roof-height difference is '+holdout.medianAbsM.toFixed(2)+' m.':'The independent sample here is too small for a building-wide height comparison.');
  const repair=part.repair;
  get('repair-key').hidden=get('repair-link').hidden=!repair;
  if(repair)get('coverage').textContent+=' Removing an overlapping roof exposed the surveyed rotunda and lower deck. Across '+repair.cityRoof.cells+' test cells on the changed surfaces, the median absolute height difference fell from '+repair.cityRoof.medianAbsM.toFixed(2)+' m to '+repair.renderedRoof.medianAbsM.toFixed(2)+' m. The magenta squares show the repaired profile.';
  status.textContent='Loading '+part.name+'…';
  try{
    const [original,profile]=await Promise.all([readSurveyFile('lidar-sections/'+part.id+'.bin','arrayBuffer'),
      repair && readSurveyFile('lidar-sections/'+repair.profile,'arrayBuffer')]);
    if(token!==serial)return;
    const raw=new DataView(original), repaired=profile && new DataView(profile);
    if(raw.byteLength!==8*part.samples || (repaired && repaired.byteLength!==2*part.samples))throw Error('Incomplete survey sample');
    samples=[];
    bounds={xmin:Infinity,xmax:-Infinity,zmin:Infinity,zmax:-Infinity,bottom:Infinity,top:-Infinity};
    for(let index=0;index<raw.byteLength;index+=8){
      const row=[0,2,4,6].map(offset=>raw.getInt16(index+offset,true)/10);
      if(repaired)row.push(repaired.getInt16(index/4,true)/10);
      const [x,z,h,roof]=row;samples.push(row);
      bounds.xmin=Math.min(bounds.xmin,x);bounds.xmax=Math.max(bounds.xmax,x);
      bounds.zmin=Math.min(bounds.zmin,z);bounds.zmax=Math.max(bounds.zmax,z);
      bounds.bottom=Math.min(bounds.bottom,h,roof,row[4]??roof);bounds.top=Math.max(bounds.top,h,roof,row[4]??roof);
    }
    status.hidden=true;get('inspector').hidden=false;cut.value='500';render();if(get('aerial').checked)loadAerial();
  }catch{
    if(token!==serial)return;
    status.textContent='The section could not load. ';const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=loadLocation;status.append(retry);
  }
}

function loadAerial(){
  if(!get('aerial').checked||!part?.aerial){render();return;}
  const token=serial;
  if(!aerialPhoto){
    aerialPhoto=new Image();
    aerialPhoto.onload=()=>{if(token===serial)render();};
    aerialPhoto.onerror=()=>{if(token===serial){aerialPhoto=null;get('aerial').checked=false;render();}};
    aerialPhoto.src=part.aerial[0];
  }
  render();
}
get('aerial').onchange=loadAerial;
siteMenu.onchange=()=>{location.hash=siteMenu.value;};
partMenu.onchange=()=>{location.hash=siteMenu.value+'/'+partMenu.value;};
cut.oninput=render; direction.onchange=render;
get('plan').onclick=event=>{
  if(!planProjection)return;
  const rect=event.currentTarget.getBoundingClientRect(),{k,left,top}=planProjection;
  const fraction=direction.value==='east'?((event.clientY-rect.top-top)/k-bounds.zmin)/Math.max(.1,bounds.zmax-bounds.zmin):
    ((event.clientX-rect.left-left)/k-bounds.xmin)/Math.max(.1,bounds.xmax-bounds.xmin);
  cut.value=String(Math.round(1000*Math.max(0,Math.min(1,fraction))));render();
};
new ResizeObserver(render).observe(get('plan'));
async function init(){
  try{
    [catalog,views]=await Promise.all(['lidar-sections/index.json','campus-elevations.json'].map(url=>readSurveyFile(url,'json')));
    for(const group of new Set(catalog.sites.map(row=>row.group))){
      const options=document.createElement('optgroup');options.label=group;
      for(const row of catalog.sites.filter(row=>row.group===group))options.append(new Option(row.place,row.id));
      siteMenu.append(options);
    }
    window.addEventListener('hashchange',loadLocation);await loadLocation();
  }catch{get('status').textContent='Survey records could not load. Reload to try again.';}
}
init();
