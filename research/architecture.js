const el=id=>document.getElementById(id);
try {
  const response=await fetch('architecture-views.json');
  if(!response.ok)throw Error();
  const views=await response.json(),selector=el('location');
  for(const group of [...new Set(views.map(v=>v.group))]){
    const menu=document.createElement('optgroup');menu.label=group;
    for(const item of views.filter(v=>v.group===group))menu.append(new Option(item.place,item.id));
    selector.append(menu);
  }
  function select(){
    const view=views.find(v=>v.id===location.hash.slice(1))||views.find(v=>v.id==='kirkland');
    selector.value=view.id;
    el('place').textContent=view.place;el('subject').textContent=view.title;
    el('detail').textContent=view.caption;
    const photo='../'+view.photo,model='architecture-views/'+view.id+'.webp';
    el('photo').src=photo;el('photo').alt=view.title+', reference photograph';
    el('original-image').href=photo;
    el('model').src=model;el('model').alt=view.title+', in-game view';
    el('full-model').href=model;
    el('time').textContent=view.light==='dusk'?'Dusk':'Daylight';
    el('credit').href=view.source;el('credit').textContent=view.credit+' ↗';
    const search=new URLSearchParams({start:view.id,spot:[...view.pose,'walk'].join(','),light:view.light,camera:'first',play:'1'});
    el('play').href='../?'+search;
    el('study').hidden=false;el('status').hidden=true;
    document.title=view.place+' · Architectural field studies';
  }
  selector.addEventListener('change',()=>{location.hash=selector.value});
  window.addEventListener('hashchange',select);
  select();
}catch{el('status').textContent='The viewpoints could not load. Reload to try again.'}
