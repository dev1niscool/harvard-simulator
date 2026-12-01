const el=id=>document.getElementById(id);
const collections={
  campus:{file:'campus-elevations.json',images:'campus-elevations',first:'university-hall'},
  archive:{file:'architecture-views.json',images:'architecture-views',first:'kirkland'}
};
const selector=el('location'),collectionMenu=el('collection');
const cache=new Map();
let current='',request=0;

async function load(key){
  if(!cache.has(key)){
    const data=fetch(collections[key].file).then(response=>{
      if(!response.ok)throw Error('Viewpoint collection unavailable');
      return response.json();
    }).catch(error=>{cache.delete(key);throw error});
    cache.set(key,data);
  }
  return cache.get(key);
}

function hashFor(collection,id){return collection==='campus'?'campus/'+id:id}

async function showImage(id,source,alt,token){
  const image=el(id),warning=el(id+'-error'),url=new URL(source,location.href);
  image.alt=alt;if(warning)warning.hidden=true;
  const delays=[0,350,1100];
  for(const delay of delays){
    if(delay){
      image.dataset.state='retrying';
      await new Promise(resolve=>setTimeout(resolve,delay));
      if(token!==request)return;
      url.searchParams.set('gallery-retry',Date.now().toString(36));
    }
    image.dataset.state='loading';image.src=url.href;
    try{
      await image.decode();
      if(token===request)image.dataset.state='ready';
      return;
    }catch{
      if(token!==request)return;
    }
  }
  image.dataset.state='error';if(warning)warning.hidden=false;
}

async function select(){
  const token=++request;
  const hash=location.hash.slice(1),campus=hash===''||hash==='campus'||hash.startsWith('campus/');
  const key=campus?'campus':'archive',spec=collections[key],id=campus?hash.split('/')[1]:hash;
  try{
    const views=await load(key);
    if(token!==request)return;
    if(current!==key){
      selector.replaceChildren();
      for(const group of new Set(views.map(v=>v.group))){
        const menu=document.createElement('optgroup');menu.label=group;
        for(const item of views.filter(v=>v.group===group))menu.append(new Option(item.place,item.id));
        selector.append(menu);
      }
      current=key;
    }
    const view=views.find(v=>v.id===id)||views.find(v=>v.id===spec.first);
    collectionMenu.value=key;selector.value=view.id;
    el('lidar-study').href='lidar.html'+(key==='campus'?'#'+view.id:'');
    el('place').textContent=view.place;el('subject').textContent=view.title;el('detail').textContent=view.caption;
    const photo=new URL(view.photo,new URL('../',location.href)),model=spec.images+'/'+view.id+'.webp';
    showImage('photo',photo,view.title+', reference photograph',token);el('original-image').href=photo;
    showImage('model',model,view.title+', in-game view',token);el('full-model').href=model;
    const flight=view.mode==='fly';
    el('time').textContent=flight?'Daylight · in flight':view.light==='dusk'?'Dusk':'Daylight';
    el('credit').href=view.source;el('credit').textContent=view.credit+' ↗';
    el('play').textContent=flight?'Fly to this view →':'Walk to this view →';
    const search=new URLSearchParams({start:view.id,spot:[...view.pose,view.mode||'walk'].join(','),light:view.light,camera:'first',play:'1'});
    el('play').href='../?'+search;
    el('study').hidden=false;el('status').hidden=true;
    document.title=view.place+' · Architectural field studies';
  }catch{
    if(token!==request)return;
    el('study').hidden=true;el('status').hidden=false;
    el('status').textContent='The viewpoints could not load. Reload to try again.';
  }
}

collectionMenu.addEventListener('change',()=>{const key=collectionMenu.value;location.hash=hashFor(key,collections[key].first)});
selector.addEventListener('change',()=>{location.hash=hashFor(collectionMenu.value,selector.value)});
window.addEventListener('hashchange',select);
select();
