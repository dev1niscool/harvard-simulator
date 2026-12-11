// The chapter viewpoints and pavement centerlines use the same east/south metres as the game.
const nearStop=(stop,x,z,y)=>y<9 && Math.hypot(stop.point[0]-x,stop.point[1]-z)<=12;
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const formatDistance=n=>n>=1000?(n/1000).toFixed(1)+' km':Math.max(1,Math.round(n))+' m';
const lineLength=line=>line.slice(1).reduce((n,p,i)=>n+gap(p,line[i]),0);

export function loadJournal(routes,stored){
  const empty={active:null,index:0,seen:[]};
  try{
    const v=JSON.parse(stored);
    if(!v||!Array.isArray(v.seen))return empty;
    const ids=new Set(routes.flatMap(r=>r.stops.map(s=>s.id)));
    const route=routes.find(r=>r.id===v.active);
    const valid=route&&Number.isInteger(v.index)&&v.index>=0&&v.index<route.stops.length;
    return {active:valid?route.id:null,index:valid?v.index:0,seen:[...new Set(v.seen.filter(id=>ids.has(id)))]};
  }catch{return empty}
}

export function advanceWalk(route,journal,x,z,y){
  const current=route?.stops[journal.index];
  if(journal.active!==route?.id||!current||!nearStop(current,x,z,y))return false;
  if(!journal.seen.includes(current.id))journal.seen.push(current.id);
  if(++journal.index===route.stops.length){journal.active=null;journal.index=0}
  return true;
}

// Project the player onto the closest surveyed leg, then look a few metres ahead
// along the pavement so the arrow follows a corner instead of pointing through a wall.
export function routePosition(line,point){
  if(line.length<2)return {aim:line[0],distance:gap(line[0],point)};
  let best=Infinity,segment=0,projection=line[0];
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],q=dx*dx+dz*dz;
    const t=q?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dz)/q)):0;
    const p=[a[0]+t*dx,a[1]+t*dz],d=gap(point,p);
    if(d<best){best=d;segment=i;projection=p}
  }
  const rest=[projection,...line.slice(segment)];
  let aim=projection,pending=best>13?0:9;
  for(let i=1;i<rest.length&&pending>0;i++){
    const a=rest[i-1],b=rest[i],length=gap(a,b);
    if(length>.001){const t=Math.min(1,pending/length);aim=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
    pending-=length;
  }
  return {aim,distance:best+lineLength(rest)};
}
let catalog;
export const fetchWalks=()=>catalog??=fetch(new URL('./campus-walks.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Walks unavailable');return r.json();
}).catch(err=>{catalog=null;throw err});

function node(tag,cls,text){
  const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;
}
function button(text,fn,cls=''){
  const el=node('button',cls,text);el.type='button';el.onclick=fn;return el;
}
function picture(file,alt,cls=''){
  const img=node('img',cls);img.src=new URL('../'+file,import.meta.url).href;img.alt=alt;return img;
}

export function campusWalks({open,close,travel,guide,here,body,prompt,boundary=null}){
  const journalKey=boundary?'harvard-sightseeing-journal-v1':'harvard-walk-journal-v1';
  let routes=[],journal={active:null,index:0,seen:[]},closest=null;
  let lastX=0,lastZ=0,lastY=1.78,lastHeading=0,loaded=false;
  const ready=()=>fetchWalks().then(data=>{
    if(!loaded){
      routes=boundary?data.filter(route=>route.stops.every(s=>boundary.contains(...s.point))&&route.legs.every(line=>line.every(p=>boundary.contains(...p)))):data;
      let stored;try{stored=localStorage.getItem(journalKey)}catch{}
      journal=loadJournal(routes,stored);loaded=true;
    }
    return routes;
  });
  ready().catch(()=>{});
  const save=()=>{try{localStorage.setItem(journalKey,JSON.stringify(journal))}catch{}};
  const active=()=>routes.find(r=>r.id===journal.active);
  const visited=r=>r.stops.filter(s=>journal.seen.includes(s.id)).length;
  const path=()=>{const route=active();return route?(route.legs[journal.index-1]||[route.stops[0].point]):null};
  const formattedLength=r=>formatDistance(r.legs.reduce((n,l)=>n+lineLength(l),0));
  function update(x,z,heading,y){
    lastX=x;lastZ=z;lastY=y;lastHeading=heading;
    const route=active();const stop=route?.stops[journal.index];
    closest=null;let best=12.001;
    if(!stop&&y<9)for(const r of routes)for(const s of r.stops){
      const dist=gap([x,z],s.point);if(dist<best){best=dist;closest={route:r,stop:s}}
    }
    const target=stop||closest?.stop;
    prompt.hidden=!target;if(!target)return;
    const inReach=nearStop(target,x,z,y);
    const nav=stop?routePosition(path(),[x,z]):null;
    const within=!!inReach;
    const top=stop?('Stop '+(journal.index+1)+' of '+route.stops.length+' · '+route.title):'Nearby detail';
    const cue=within?'Look closer':formatDistance(nav.distance);
    const key=target.id+':'+within+':'+top;
    if(prompt.dataset.key!==key){
      prompt.dataset.key=key;prompt.classList.toggle('arrived',within);
      prompt.querySelector('small').textContent=top;prompt.querySelector('strong').textContent=target.title;
    }
    prompt.querySelector('em').textContent=cue;
    const arrow=prompt.querySelector('.walk-bearing');
    if(nav&&!within){
      const turn=Math.atan2(nav.aim[0]-x,z-nav.aim[1])-heading;
      arrow.style.transform='rotate('+turn+'rad)';arrow.textContent='↑';
    }else{arrow.style.transform='';arrow.textContent='+'}
  }
  const refresh=()=>update(lastX,lastZ,lastHeading,lastY);
  function showHome(selected){
    open('walks','Campus walks');body.replaceChildren();
    const placeHolder=node('div','walk-loading','Opening walks…');body.append(placeHolder);
    ready().then(()=>{
      if(!placeHolder.isConnected)return;
      const requested=routes.find(r=>r.id===selected);
      if(requested){detail(requested);return}
      body.replaceChildren();
      const list=node('div','walk-choices');body.append(list);
      for(const route of routes){
        const row=button('',()=>detail(route),'walk-choice');row.append(picture(route.cover,''));
        const desc=node('span','walk-choice-copy');
        desc.append(node('small','',route.stops.length+' stops · '+formattedLength(route)),node('strong','',route.title),node('span','',route.summary));
        row.append(desc,node('span','walk-open','→'));list.append(row);
        if(journal.active===route.id||visited(route)===route.stops.length)desc.append(node('em','',journal.active===route.id?'In progress':'Completed'));
      }
    }).catch(()=>{if(placeHolder.isConnected)placeHolder.replaceChildren(button('Reload walks',()=>showHome(selected)))});
  }
  function detail(route){
    open('walks',route.title);body.replaceChildren();
    body.append(button('← All walks',()=>showHome(),'walk-back'));
    const intro=node('div','walk-route-intro');
    intro.append(picture(route.cover,''),node('p','',route.summary));body.append(intro);
    const activeHere=active()===route;
    const text=activeHere?'Continue walking':visited(route)===route.stops.length?'Walk again':'Begin walk';
    body.append(button(text,()=>{
      if(activeHere&&here()){close();return}
      if(!activeHere){journal.active=route.id;journal.index=0;save()}
      const stop=route.stops[journal.index];travel(stop);refresh();
    },'primary walk-begin'));
    body.append(node('small','walk-totals',formattedLength(route)+' · '+visited(route)+' of '+route.stops.length+' details found'));
    const ol=node('ol','walk-stops');
    route.stops.forEach((stop,i)=>{
      const li=node('li',journal.seen.includes(stop.id)?'seen':'');
      li.append(node('span','walk-step',journal.seen.includes(stop.id)?'✓':String(i+1)));
      const entry=node('div');entry.append(node('strong','',stop.title),node('small','',stop.place));li.append(entry);
      if(journal.seen.includes(stop.id))li.append(button('View photo',()=>observation(route,stop,false),'walk-small'));
      else if(activeHere&&i===journal.index)li.append(button('Return to stop',()=>travel(stop),'walk-small'));
      ol.append(li);
    });body.append(ol);
    if(activeHere)body.append(button('Leave guided walk',()=>{journal.active=null;journal.index=0;save();refresh();showHome()},'walk-back'));
  }
  function observation(route,stop,arriving){
    open('observation',stop.title);body.replaceChildren();
    body.append(button('← '+route.title,()=>detail(route),'walk-back'));
    const hero=picture(stop.image,stop.title,'walk-evidence');body.append(hero);
    const credit=node('div','walk-image-credit');body.append(credit);
    function cite(record){
      credit.replaceChildren();const link=node('a','',record.label||'Photograph source ↗');link.href=record.source;link.target='_blank';link.rel='noopener';
      credit.append(link);if(record.date)credit.prepend(document.createTextNode(record.date+' · '));
    }
    cite({source:stop.source,label:'Photograph source ↗'});
    if(stop.archive){
      const tabs=node('div','walk-tabs');
      function tab(old){
        hero.src=new URL('../'+(old?stop.archive.file:stop.image),import.meta.url).href;
        hero.alt=old?stop.archive.title:stop.title;cite(old?stop.archive:{source:stop.source,label:'Photograph source ↗'});
        [...tabs.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===(old?1:0))));
      }
      tabs.append(button('Reference photo',()=>tab(false)),button('From the archive',()=>tab(true)));hero.before(tabs);tab(false);
    }
    body.append(node('p','walk-observation',stop.detail));
    const actions=node('div','walk-actions');body.append(actions);
    if(arriving){
      const state=here();let finished=false;
      if(state&&advanceWalk(route,journal,state.x,state.z,state.y)){save();refresh();finished=!active()}
      else if(!active()&&!journal.seen.includes(stop.id)){journal.seen.push(stop.id);save()}
      if(finished){
        actions.append(node('strong','walk-finished','Walk complete'),button('Choose another walk',()=>showHome(),'primary'));
      }
      actions.append(button(finished?'Back to campus':'Keep walking',close,finished?'walk-small':'primary'));
    }else actions.append(button('Back to walk',()=>detail(route),'primary'));
    actions.append(button('Field guide',()=>guide(stop.place),'walk-small'));
    if(stop.study){
      const link=node('a','walk-small','Compare the model ↗');link.href=stop.study;link.target='_blank';link.rel='noopener';actions.append(link);
    }
    if(stop.streetView){
      const link=node('a','walk-small','Street View ↗');link.href=stop.streetView;link.target='_blank';link.rel='noopener';actions.append(link);
    }
  }
  function inspect(){
    const state=here();if(!state)return;
    update(state.x,state.z,state.heading*Math.PI/180,state.y);
    const route=active()||closest?.route;
    const stop=active()?.stops[journal.index]||closest?.stop;
    if(!route||!stop)return;
    if(nearStop(stop,state.x,state.z,state.y))observation(route,stop,true);else detail(route);
  }
  prompt.onclick=inspect;
  return {show:showHome,update,inspect,path};
}
