// Release builds replace the two small re-export modules with self-contained
// ESM bundles. A fresh URL bypasses a browser's cached failed module import.
async function loadGameModule(entry,source){
  const url=new URL(entry,import.meta.url);
  try{return await import(url.href)}catch{
    url.searchParams.set('retry',Date.now().toString(36));
    try{return await import(url.href)}catch{
      try{return await import(new URL(source,import.meta.url).href)}catch(cause){
        throw new Error('Campus modules could not be downloaded.',{cause});
      }
    }
  }
}
const {
  corridorPlaces,squarePlaces,loadAsset,starts,yardPlaces,firstYearPlaces,quadPlaces,
  landmarkPlaces,clubPlaces,createMap,createMinimap,localPoint,bindTouchControls,
  readProfile,saveProfile,readVisited,saveVisited,readLocation,locationLink,
  movementPanel,playerPanel,campusWalks,createRoom
}=await loadGameModule('./campus-menu.js','./app-dependencies.js');
const places=[...starts,...landmarkPlaces,...corridorPlaces,...squarePlaces,...quadPlaces,...yardPlaces,...firstYearPlaces,...clubPlaces];
const $=s=>document.querySelector(s);
const panel=$('#panel'),body=$('#panel-body'),walk=$('#walk'),load=$('#load');
const paths={move:'<circle cx="13" cy="4" r="2"/><path d="m9 10 3-3 3 3 4 1m-7-4-2 7 4 2 2 5m-5-8-4 6H4"/>',person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',web:'<path d="M3 21 20 4M4 12l5 3 3 5M7 7l6 3 4 6M12 3l4 3 5 5M4 12l3-5 5-4m0 17 5-4 4-5"/>',book:'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1zm0 0v14"/>',play:'<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zm7-3v17m6-14v17"/>',pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1m-11 4h8"/>',arrow:'<path d="M4 12h15m-7-7 7 7-7 7"/>',back:'<path d="M20 12H5m7-7-7 7 7 7"/>',x:'<path d="m5 5 14 14M19 5 5 19"/>'};
function icons(){document.querySelectorAll('i[data-icon]:empty').forEach(i=>{i.setAttribute('aria-hidden','true');i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths[i.dataset.icon]+'</svg>'})}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const streetStarts=new Map();
let addressPromise;
function addresses(){
  return addressPromise??=fetch(new URL('../research/address-viewpoints.json',import.meta.url)).then(async response=>{
    if(!response.ok)throw Error('Address list unavailable');const rows=await response.json();
    for(const place of rows)streetStarts.set(place.id,place);return rows;
  }).catch(error=>{addressPromise=null;throw error});
}
const find=id=>places.find(p=>p.id===id)||streetStarts.get(id);
let worldPromise,enginePromise,engine,minimap,enterToken=0,currentId='yard',modalId='',activeMap,endPanorama,backToGuide,resetTouch,tipTimer,sharedSpot;
const profile=readProfile(),visited=readVisited(places),mapped=places.map(p=>[p.id,localPoint(p)]);
const room=createRoom(()=>engine?.viewState(),()=>profile,peers=>engine?.setPeers(peers));
const tours=campusWalks({open:modal,close,guide,body,prompt:$('#walk-discovery'),
  here:()=>engine&&!walk.hidden?engine.viewState():null,
  travel:stop=>enterPoint({x:stop.point[0],z:stop.point[1],heading:stop.heading,pitch:stop.pitch,y:1.78,mode:'walk'})
});
const diningRoomLink=$('#dining-room-link');
diningRoomLink.addEventListener('click',()=>{
  if(engine)diningRoomLink.search=new URL(locationLink(engine.viewState(),profile)).search;
});
function updateDiningEntrance(x,z){
  const atPortal=Math.hypot(x-169.39,z+529.42)<35;
  const atWestWindow=Math.hypot(x-106,z+559.2)<12;
  diningRoomLink.hidden=!(atPortal||atWestWindow);
}
let arrivalTimer;
function arrival(place){
  const item=$('#arrival');const fromYard=place.id==='yard';
  item.querySelector('span').textContent=fromYard?'Harvard Yard':place.group;
  item.querySelector('strong').textContent=fromYard?'Tercentenary Theatre':place.name;
  item.classList.remove('show');void item.offsetWidth;item.classList.add('show');
  clearTimeout(arrivalTimer);arrivalTimer=setTimeout(()=>item.classList.remove('show'),3500);
}
const world=()=>worldPromise??=loadAsset(new URL('../assets/world.json',import.meta.url),'json').catch(e=>{worldPromise=null;throw e});
let returnPrint
function finishModal(){
  if(returnPrint){
    returnPrint()
    returnPrint=null
    panel.classList.remove('print-view')
    body.replaceChildren()
  }
  modalId='';endPanorama?.();endPanorama=null;activeMap?.destroy();activeMap=null;
  engine?.pause(false);
  if(!walk.hidden)$('#viewport').focus({preventScroll:true});
}
function close(){
  if(!panel.open)return;
  panel.close();
  // Returning to the game must accept the very next key or touch in this frame.
  finishModal();
}
function modal(type,title){
  endPanorama?.();endPanorama=null;modalId=type;activeMap?.destroy();resetTouch?.();engine?.pause(true);$('#panel-title').textContent=title;
  if(!panel.open)panel.showModal();
}
walk.addEventListener('inspectprint',({detail})=>{
  returnPrint=detail.putBack
  panel.classList.add('print-view')
  modal('print','Lampy Halloween')
  body.innerHTML='<div class="print-paper"><button id="print-zoom" aria-label="Enlarge photo strip" aria-pressed="false"><img alt=""></button></div>'+
    '<div class="print-caption"><span></span><button type="button">Put back</button></div>'
  const zoom=$('#print-zoom'),image=zoom.firstChild
  image.alt='Lampy Halloween photo booth strip, 44 Bow Street, November 1, 2024'
  image.src=new URL('../assets/lampoon/'+detail.file+'.webp',import.meta.url).href
  body.querySelector('.print-caption span').textContent='44 Bow St.  ·  Nov 1, 2024'
  body.querySelector('.print-caption button').onclick=close
  zoom.onclick=()=>{
    const enlarge=zoom.getAttribute('aria-pressed')!=='true'
    zoom.setAttribute('aria-pressed',String(enlarge))
    zoom.setAttribute('aria-label',enlarge?'Fit whole photo strip':'Enlarge photo strip')
    zoom.parentElement.scrollTop=0
  }
  zoom.focus({preventScroll:true})
})
panel.addEventListener('keydown',e=>{
  if(modalId==='print'&&e.code==='KeyE'){
    e.stopPropagation();e.preventDefault()
    if(!e.repeat)close()
  }
})
function showHelp(){
  modal('help','Game controls');
  const keys=[['Move','W A S D'],['Kirkland dining hall and Hicks House library','Hold E or tap at the door'],['Harvard shuttle at Kirkland’s JFK entrance','Hold E or tap to ride to the SEC'],['Open the Lampoon basement gate','E'],['Enter or leave the Lampoon','Hold E at either door'],['Pick up or put back a photo strip','E'],['Examine a nearby detail','E on foot'],['Campus walks','J'],['Turn or walk','Arrow keys'],['Look','Drag'],['Walk / Run / Fly / Web','1 / 2 / 3 / 4'],['Run while walking','Shift'],['Toggle web / fly','F / V'],['Swing','Hold Space or right mouse'],['Fly up / down','E or Space / Q'],['Switch camera','C'],['Hide the interface','P'],['Map / Field guide','M / G'],['Exit or close','Esc']];
  body.innerHTML=keys.map(([action,key])=>'<div class="keyrow">'+action+'<kbd>'+key+'</kbd></div>').join('')+'<p class="note">Touch and drag anywhere on the left half to move. Use your right thumb to look at the same time. The movement button lets you run, fly, or swing.</p>';
}
function applyProfile(persist=true){
  if(persist)saveProfile(profile);if(!engine)return;
  engine.setPlayer(profile);engine.setSpeed(profile.speeds[engine.getMode()]);engine.setSensitivity(profile.sensitivity);engine.setFov(profile.fov);
}
function switchCamera(){profile.camera=profile.camera==='first'?'third':'first';applyProfile()}
function photoMode(){close();const hidden=walk.classList.toggle('photo-mode');$('#show-hud').hidden=!hidden}
function movement(){if(!engine)return;modal('mode','Movement & camera');movementPanel(body,engine,profile,{close,change:applyProfile,select:mode=>{engine.setMode(mode);close()},camera:switchCamera,photo:photoMode})}
function player(){modal('player','Player settings');playerPanel(body,profile,applyProfile,groupRoom)}
function groupRoom(){modal('room','Explore together');room.panel(body,()=>{if(walk.hidden){close();document.querySelector('.play-game').click()}else close()})}
async function copyLink(link,status){try{await navigator.clipboard.writeText(link);status.textContent='Link copied.'}catch{status.textContent='';const input=document.createElement('input');input.readOnly=true;input.value=link;input.setAttribute('aria-label','Location link');status.append(input);input.select()}}
function markVisit(x,z){let changed=false;for(const [id,point] of mapped)if(!visited.has(id)&&Math.hypot(x-point[0],z-point[1])<22){visited.add(id);changed=true}if(changed)saveVisited(visited)}
async function showMap(){
  modal('map','Campus map');
  const selected=find(currentId)||places[0],inWorld=!walk.hidden&&engine&&!walk.classList.contains('booting');
  const mapPlaces=!places.includes(selected)?[...places,selected]:places;
  const groups=new Map();
  for(const place of mapPlaces){if(!groups.has(place.group))groups.set(place.group,[]);groups.get(place.group).push(place)}
  const options=[...groups].map(([group,items])=>'<optgroup label="'+escape(group)+'">'+items.map(p=>'<option value="'+escape(p.id)+'">'+(visited.has(p.id)?'✓ ':'')+escape(p.name)+'</option>').join('')+'</optgroup>').join('');
  body.innerHTML='<p class="map-intro">Tap a spot to go there. Drag to pan or pinch to zoom.</p><div class="map-frame"><canvas class="map" tabindex="0" aria-label="Campus map. Tap to travel. Use arrow keys to pan and Enter to travel to the center."></canvas><div class="map-buttons"><button data-map-control="plus" aria-label="Zoom in">+</button><button data-map-control="minus" aria-label="Zoom out">−</button><button data-map-control="locate" aria-label="Center on your location">◎</button><button data-map-control="campus" aria-label="Show whole campus">⛶</button></div><button class="map-cameras" data-map-control="cameras" aria-pressed="false">Street photos</button><button class="map-aerial" data-map-control="aerial" aria-pressed="false">Aerial</button><span class="map-north">↑ N</span></div><label class="map-search"><span>Find a place</span><input type="search" aria-label="Search map destinations" placeholder="Building, shop, or street address…" autocomplete="off"></label><label class="unvisited-control"><input type="checkbox" id="unvisited-map"> Undiscovered landmarks</label><div class="map-select"><select aria-label="Starting location">'+options+'</select><button class="primary" id="map-go">Go here <i data-icon="arrow"></i></button></div><p id="map-desc"></p><div class="map-footer"><button data-action="walks">Campus walks</button><span>'+visited.size+' of '+places.length+' places visited</span><button id="copy-spot">Copy location link</button></div><div class="map-feedback" role="status"></div>';
  const sel=body.querySelector('select'),canvas=body.querySelector('canvas'),feedback=body.querySelector('.map-feedback');sel.value=selected.id;$('#map-go').onclick=()=>enter(sel.value);icons();$('#map-desc').textContent=selected.description;
  $('#copy-spot').onclick=()=>{let state=inWorld?engine.viewState():null;if(!state){const dest=find(sel.value),[x,z]=localPoint(dest);state={x,z,heading:dest.heading,pitch:dest.pitch??2.3}}copyLink(locationLink(state,profile),feedback)};
  try{
    const data=await world();if(!canvas.isConnected||!panel.open||modalId!=='map')return;
    const state=inWorld?engine.viewState():null,player=state?[state.x,state.z,state.heading*Math.PI/180]:null;
    activeMap=createMap(canvas,data,mapPlaces,{selected:sel.value,player,visited,trail:tours.path(),choose:(x,z,heading,tilt)=>{
      const [west,north,east,south]=data.meta.bounds;
      if(x<west||x>east||z<north||z>south){feedback.textContent='Choose a point inside the mapped campus.';return}
      if(inWorld){const point=engine.teleportPoint(x,z,heading,tilt);if(!point){feedback.textContent='Choose a spot closer to open ground.';return}currentId=nearestPlace(...point).id;close()}
      else enterPoint({x,z,heading:heading??0,pitch:tilt??2.3});
    }});
    sel.onchange=()=>{const dest=find(sel.value);if(dest){activeMap.select(dest);$('#map-desc').textContent=dest.description}};
    const search=body.querySelector('.map-search input'),unvisited=body.querySelector('#unvisited-map');let candidates=mapPlaces;
    function filter(){
      const q=search.value.trim().toLowerCase();
      if(!q&&!unvisited.checked){sel.innerHTML=options;sel.value=selected.id}
      else{
        const source=unvisited.checked?places.filter(p=>!visited.has(p.id)):candidates;
        const matches=source.filter(p=>(p.name+' '+p.group+' '+(destinationAliases[p.id]||'')).toLowerCase().includes(q));
        sel.replaceChildren(...matches.map(p=>new Option(p.name,p.id)));
      }
      sel.disabled=!sel.options.length;$('#map-go').disabled=sel.disabled;$('#copy-spot').disabled=!inWorld&&sel.disabled;
      if(sel.disabled)$('#map-desc').textContent='No matching destination.';else sel.onchange();
    }
    search.oninput=filter;unvisited.onchange=()=>{activeMap.filterUnvisited(unvisited.checked);filter()};
    addresses().then(rows=>{if(search.isConnected&&modalId==='map'){const shown=new Set(mapPlaces.map(p=>p.id));candidates=[...mapPlaces,...rows.filter(p=>!shown.has(p.id))];if(search.value)filter()}}).catch(()=>{});

  }catch{if(canvas.isConnected)feedback.textContent='Map data could not load. Reopen the map to retry.'}
}
const destinationAliases={
  'kirkland-dining':'Kirkland House dining hall private dining servery Finnegan Junior Senior Common Room JCR SCR',
  'hicks-house':'Kirkland library reading rooms garden entrance JFK Street',
  'kirkland-jfk':'Harvard shuttle SEC science and engineering complex Paulson SEAS Allston Western Avenue',
  'winthrop-grille':'Beren Hall Winthrop House Mill Street Plympton Street',
  'northwest-building':'Northwest Labs Northwest Science Building 52 Oxford Street',
  'malkin-athletic-center':'MAC gym',
  smith:'Richard A. and Susan F. Smith Campus Center Holyoke Center',
  quincy:'Stone Hall Old Quincy New Quincy Qube'
};
function nearestPlace(x,z){let best=places[0],distance=Infinity;for(const [id,point] of mapped){const d=Math.hypot(x-point[0],z-point[1]);if(d<distance){distance=d;best=find(id)}}return best}
function enterPoint(spot){return enter(nearestPlace(spot.x,spot.z).id,spot)}
let guideData;
async function guide(query=''){
  modal('guide','Field guide');
  body.innerHTML='<div class="guide-head"><p>Compare the campus with its source photographs.</p><button data-action="walks">Campus walks →</button></div><label class="guide-search">Find a location<input type="search" placeholder="Building, street, or address…" autocomplete="off"></label><div class="guide-list"></div><p class="note"><a href="research/square.html">Explore the Harvard Square directory</a> · <a href="credits.html">All photo credits and map sources</a></p>';
  const input=body.querySelector('input'),list=body.querySelector('.guide-list');
  input.value=query;
  const records=places.map(p=>({...p,category:p.group==='Yard'?'Harvard Yard':p.group}));
  let archive={};
  function entry(p){
    const photos=archive[p.name]?.photos||[];
    const houseStudy=['River Houses','Quad Houses'].includes(p.category)
      ? '<a href="research/house-exterior-audit.html#'+escape(p.id==='winthrop-grille'?'winthrop':p.id)+'" target="_blank" rel="noopener">Exterior photo study ↗</a>' : '';
    const northStudy=['annenberg','memorial-hall','science-center'].includes(p.id);
    const comparison=({smith:'smith-center','malkin-athletic-center':'malkin','northwest-building':'northwest','harvard-hillel':'hillel',quincy:'stone',winthrop:'beren-hall','winthrop-grille':'grille'})[p.id];
    const detail=p.id==='lampoon'
      ?'<a href="https://github.com/dev1niscool/harvard-simulator/blob/main/docs/lampoon/Harvard-Lampoon.md" target="_blank" rel="noopener">Illustrated guide and floor plans ↗</a>'
      :comparison?'<a href="research/changes.html#'+comparison+'" target="_blank" rel="noopener">Before and after ↗</a>':'';
    const study=northStudy?'<a href="research/north-campus/index.html#'+escape(p.id)+'">Architecture study →</a>':'';
    const dining=['annenberg','memorial-hall'].includes(p.id)?'<a href="research/annenberg.html">Enter Annenberg dining hall →</a>':'';
    const small=photos.length?' · '+photos.length+(photos.length===1?' photograph':' photographs'):'';
    return '<details><summary>'+escape(p.name)+'</summary><small>'+escape(p.category+small)+'</small><p>'+escape(p.description||'')+'</p>'+
      (p.limits?'<p class="note">'+escape(p.limits)+'</p>':'')+
      (p.id?'<button class="guide-walk" data-walk="'+escape(p.id)+'">Walk here →</button>':'')+
      '<div class="reference-gallery"></div><div class="reference-links"><a href="'+escape(p.source)+'" target="_blank" rel="noopener">Source record ↗</a>'+houseStudy+study+detail+dining+'</div></details>';
  }
  function render(){
    const q=input.value.trim().toLowerCase();
    const visible=records.filter(p=>(q||!p.address)&&(p.name+' '+p.category+' '+(destinationAliases[p.id]||'')+' '+(p.address?p.description:'')+' '+[...(archive[p.name]?.buildingIds||[]),...(archive[p.name]?.aliases||[])].join(' ')).toLowerCase().includes(q));
    list.innerHTML=visible.length?visible.map(entry).join(''):'<p>No matching location.</p>';
    [...list.children].forEach((details,i)=>{
      if(details.tagName!=='DETAILS')return;
      const p=visible[i],record=archive[p.name]||{};
      details.ontoggle=()=>{
        if(!details.open||details.dataset.loaded)return;
        details.dataset.loaded='true';
        const gallery=details.querySelector('.reference-gallery');
        if(record.photos?.length)gallery.innerHTML=record.photos.map(photo=>
          '<figure><a href="'+escape(photo.file)+'" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="'+escape(photo.file)+'" alt="'+escape(photo.caption||p.name)+'"></a><figcaption>'+escape(photo.caption||p.name)+' <a href="'+escape(photo.source)+'" target="_blank" rel="noopener">'+(photo.sourceRecord?'Watch frame':'Photo source')+' ↗</a>'+
          (photo.sourceRecord?' <a href="'+escape(photo.sourceRecord)+'" target="_blank" rel="noopener">Film record ↗</a>':'')+
          (photo.licenseUrl?' <a href="'+escape(photo.licenseUrl)+'" target="_blank" rel="noopener">License ↗</a>':'')+'</figcaption></figure>'
        ).join('');
        if(record.exteriorStudy){
          const link=document.createElement('a');
          link.className='guide-walk';link.href=record.exteriorStudy;link.target='_blank';link.rel='noopener';
          link.textContent='Compare the photographed elevation ↗';gallery.before(link);
        }
        if(record.comparison)gallery.insertAdjacentHTML('beforebegin','<figure class="model-comparison"><a href="'+escape(record.comparison)+'" target="_blank" rel="noopener"><img src="'+escape(record.comparison)+'" alt="Reference photograph and in-game reconstruction of '+escape(p.name)+'"></a></figure>');
        if(record.spheres?.length){
          const actions=document.createElement('div');actions.className='sphere-actions';gallery.before(actions);
          for(const sphere of record.spheres){const button=document.createElement('button');button.textContent='View 360° · '+sphere.title;button.onclick=()=>showPanorama(sphere,p.name);actions.append(button)}
        }
        if(record.panoramas?.length){
          const links=record.panoramas.map(p=>'<a href="'+escape(p.url)+'" target="_blank" rel="noopener">'+escape(p.label)+' ↗</a>').join('');
          gallery.insertAdjacentHTML('beforebegin','<section class="panorama-list"><h3>Street View panoramas</h3><div>'+links+'</div><p>'+escape(record.panoramaCoverage)+'</p></section>');
        }
        if(record.tours?.length){
          const tours=record.tours.map(t=>'<a href="'+escape(t.url)+'" title="'+escape(t.description)+'" target="_blank" rel="noopener">'+escape(t.title)+' ↗</a>').join('');
          gallery.insertAdjacentHTML('beforebegin','<section class="panorama-list"><h3>Campus walks and tours</h3><div>'+tours+'</div></section>');
        }
        if(record.films?.length){
          const films=[...record.films].sort((a,b)=>(b.year||0)-(a.year||0)).map(f=>
            '<a href="'+escape(f.url)+'" title="'+escape(f.publisher)+'" target="_blank" rel="noopener">'+escape(f.title)+' ↗</a>').join('');
          gallery.insertAdjacentHTML('beforebegin','<details class="panorama-list"><summary>Film catalog · '+record.films.length+' recordings</summary><div>'+films+'</div></details>');
        }
        if(record.osm)details.querySelector('.reference-links').insertAdjacentHTML('beforeend','<a href="'+escape(record.osm)+'" target="_blank" rel="noopener">OpenStreetMap ↗</a><a href="'+escape(record.google)+'" target="_blank" rel="noopener">Google Maps ↗</a>');
      };
    });
    if(query){
      const exact=visible.findIndex(p=>p.name.toLowerCase()===q);
      const detail=exact>=0?list.children[exact]:visible.length===1?list.firstElementChild:null;
      if(detail?.tagName==='DETAILS')detail.open=true;
    }
  }
  input.oninput=()=>{query='';render()};render();
  try{
    guideData??=Promise.all(['research/street-guide.json','research/photo-guide.json','research/address-viewpoints.json'].map(async path=>{
      const response=await fetch(path);
      if(!response.ok)throw Error('Unavailable photo records');
      return response.json();
    })).catch(error=>{guideData=null;throw error});
    const [streets,photos,views]=await guideData;
    const byName=new Map();
    for(const place of views){streetStarts.set(place.id,place);byName.set(place.name,place.id)}
    archive=photos;
    for(const street of streets)records.push({...street,id:byName.get(street.name),category:street.category||('Street · '+street.coverage)});
    const indexedNames=new Set(records.map(p=>p.name));
    for(const [name,r] of Object.entries(archive))if(r.guideOnly&&!indexedNames.has(name))records.push({name,id:byName.get(name)||places.find(p=>p.name===r.walkName)?.id,address:r.address,category:r.category,description:r.description,source:r.source});
    for(const p of records)if(archive[p.name]?.category)p.category=archive[p.name].category;
    if(list.isConnected)render();
  }catch{
    if(list.isConnected)list.insertAdjacentHTML('afterend','<p class="note">The photo archive could not load. Reopen the field guide to retry.</p>');
  }
}
async function showPanorama(sphere,locationName){
  modal('panorama',sphere.title);body.innerHTML='<button class="pano-back">← Back to field guide</button><div id="sphere-view"></div>';
  backToGuide=()=>guide(locationName);body.querySelector('.pano-back').onclick=backToGuide;
  const target=body.querySelector('#sphere-view');target.textContent='Opening photograph…';
  try{const {mountPanorama}=await import('./panorama.js');if(target.isConnected&&panel.open){target.textContent='';endPanorama=mountPanorama(target,{...sphere,url:sphere.file})}}
  catch{if(target.isConnected){target.textContent='The photograph could not open. ';const link=document.createElement('a');link.textContent='Open original';link.href=sphere.source;target.append(link)}}
}
async function enter(id,spot=null){
  const p=find(id);if(!p)return;
  close();const token=++enterToken;currentId=id;walk.hidden=false;document.body.style.overflow='hidden';$('#here').textContent=p.name;
  const first=!engine;walk.classList.toggle('booting',first);
  $('#start-actions').hidden=first;$('#boot-progress').hidden=!first;$('#boot-bar').value=6;
  const progress=(msg,value)=>{$('#boot-label').textContent=msg;load.textContent=msg;if(value)$('#boot-bar').value=value};
  load.hidden=first;progress('Loading '+p.name+'…',12);
  try{
    if(!enginePromise)enginePromise=Promise.all([loadGameModule('./campus-scene.js','./walk.js'),world()]).then(([m,data])=>{minimap=createMinimap($('#mini-map'),data,places);return m.createWalk($('#viewport'),data,places,(name,compass,x,z,heading)=>{$('#here').textContent=name;updateDiningEntrance(x,z);$('#compass').textContent=compass;if(engine?.inAllston?.())return;minimap(x,z,heading,tours.path());markVisit(x,z);if(engine?.insideHouse?.())return;tours.update(x,z,heading,engine?.viewState().y??1.78)},progress)}).catch(e=>{enginePromise=null;throw e});
    engine=await enginePromise;if(token!==enterToken)return;engine.enter(p);if(spot)engine.restoreView(spot);applyProfile(false);
    if(!resetTouch)resetTouch=bindTouchControls($('#viewport'),$('#joystick'),engine);
    clearTimeout(tipTimer);const tip=$('#touch-tip');tip.hidden=!first||!matchMedia('(pointer: coarse)').matches;if(!tip.hidden)tipTimer=setTimeout(()=>tip.hidden=true,5200);
    if(panel.open){engine.pause(true);if(!panel.contains(document.activeElement))($('#panel-body input, #panel-body select')||$('#close')).focus({preventScroll:true})}
    $('#boot-bar').value=100;
    await new Promise(requestAnimationFrame);
    if(token!==enterToken)return;
    walk.classList.remove('booting');load.hidden=true;$('#home').hidden=true;
    // A shared camera can face an entirely different subject from the
    // nearest spawn, especially over the river. Leave that view clear.
    if(spot&&spot===sharedSpot){
      clearTimeout(arrivalTimer);
      $('#arrival').classList.remove('show');
    }else arrival(p);
  }catch(e){console.error(e);if(token!==enterToken)return;walk.classList.remove('booting');load.hidden=false;load.innerHTML='The 3D scene could not open.<br>Check your connection and WebGL settings, then try Play again.<button data-action="home">Return to title</button>'}
}
function home(){++enterToken;resetTouch?.();room.leave();walk.classList.remove('photo-mode');$('#show-hud').hidden=true;engine?.leave();walk.hidden=true;$('#home').hidden=false;$('#boot-progress').hidden=true;$('#start-actions').hidden=false;document.body.style.overflow='';close()}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.quickMode){const next=button.dataset.quickMode;engine?.setMode(engine.getMode()===next?'walk':next);return}
  if(button.dataset.walk)return button.matches('.play-game')&&sharedSpot?enterPoint(sharedSpot):enter(button.dataset.walk);
  switch(button.dataset.action){case 'walks':return tours.show();case 'mode':return movement();case 'player':return player();case 'photo':return photoMode();case 'room':return groupRoom();case 'map':return showMap();case 'guide':return guide();case 'help':return showHelp();case 'home':return home();case 'explore':home();window.scrollTo({top:0,behavior:'smooth'});}
});
$('#close').onclick=close;
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
panel.addEventListener('cancel',event=>{
  event.preventDefault();
  if(modalId==='panorama')backToGuide?.();else close();
});
panel.onclose=()=>{if(!panel.open&&modalId)finishModal()};
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input, select, textarea'))return;if(e.code==='Enter'&&walk.hidden&&!panel.open&&!e.target.closest('button,a')){e.preventDefault();document.querySelector('.play-game').click()}else if(e.code==='KeyJ'&&!panel.open){e.preventDefault();tours.show()}else if(e.code==='KeyE'&&!engine?.atHouse?.()&&!engine?.atShuttle?.()&&!engine?.atCastleDoor?.()&&!engine?.insideCastle?.()&&(!walk.hidden&&!panel.open&&['walk','run'].includes(engine?.getMode()))){tours.inspect()}else if(e.code==='KeyM'&&!panel.open){e.preventDefault();showMap()}else if(e.code==='KeyG'&&!panel.open){e.preventDefault();guide()}else if(!panel.open&&!walk.hidden){if(e.code==='KeyC'){e.preventDefault();switchCamera()}else if(e.code==='KeyP'){e.preventDefault();photoMode()}else if(e.key==='Escape'){if(walk.classList.contains('photo-mode'))photoMode();else home()}}});
walk.addEventListener('movementmodechange',e=>{const mode=e.detail.mode;for(const b of walk.querySelectorAll('[data-quick-mode]'))b.setAttribute('aria-pressed',String(b.dataset.quickMode===mode));engine?.setSpeed(profile.speeds[mode]);$('#lift-controls').hidden=mode!=='fly';$('#touch-web').hidden=mode!=='web'});
icons();
const params=new URLSearchParams(location.search);
if(['dusk','day','live'].includes(params.get('light'))){profile.liveTime=params.get('light')==='live';profile.dusk=params.get('light')==='dusk'}
if(['first','third'].includes(params.get('camera')))profile.camera=params.get('camera');
const featuredStarts=[
  ['yard','Harvard Yard','assets/references/yard-monuments/church-yard.webp'],
  ['kirkland-annex','Kirkland annex','research/kirkland-annex-views/after-walk.webp'],
  ['lampoon','Lampoon Castle','assets/references/lampoon/west-square.webp'],
  ['winthrop-mill-gate','Winthrop Gate','assets/references/river-streets/winthrop-open.webp'],
  ['lowell','Lowell House','assets/photos/title-lowell.webp']
];
let titleIndex=0;
function featureStart(index){
  titleIndex=(index+featuredStarts.length)%featuredStarts.length;
  const [id,label,image]=featuredStarts[titleIndex];
  $('.title-landscape').style.backgroundImage='url("'+image+'")';
  $('#featured-start').textContent=label;
  const play=$('.play-game');
  play.dataset.walk=id;
  play.title='Start at '+label;
  currentId=id;
}
for(const arrow of document.querySelectorAll('[data-title-step]')){
  arrow.addEventListener('click',()=>{
    sharedSpot=null;
    featureStart(titleIndex+Number(arrow.dataset.titleStep));
  });
}
const startId=params.get('start');
if(startId&&!find(startId))await addresses().catch(()=>{});
const requested=find(startId);
if(requested){
  const featuredIndex=featuredStarts.findIndex(([id])=>id===requested.id);
  if(featuredIndex>=0)featureStart(featuredIndex);
  else {
    currentId=requested.id;
    $('.play-game').dataset.walk=requested.id;
    $('.play-game').title='Start at '+requested.name;
  }
}
if(params.get('pano')){
  try{const photos=await (await fetch('assets/references/college-panoramas/sources.json')).json();const sphere=photos.find(s=>String(s.stopId)===params.get('pano'));if(sphere)showPanorama(sphere,sphere.locations[0]);else if(params.get('guide'))guide(params.get('guide'))}catch{guide(params.get('guide')||'Harvard Yard')}
}else if(params.get('guide'))guide(params.get('guide'));
else if(params.has('walk'))tours.show(params.get('walk'));

sharedSpot=readLocation(params.has('spot')?params:new URLSearchParams(location.hash.slice(1)));
if(sharedSpot){const data=await world();const [w,n,e,s]=data.meta.bounds;if(sharedSpot.x<w||sharedSpot.x>e||sharedSpot.z<n||sharedSpot.z>s)sharedSpot=null}
const playButton=$('.play-game');
if(sharedSpot)playButton.title='Play from the shared location';
const pendingPlay=playButton.dataset.pendingPlay==='true';
const autoPlay=params.get('play')==='1'&&(requested||sharedSpot);
playButton.onclick=null;
if(pendingPlay){
  delete playButton.dataset.pendingPlay;
  $('#start-actions').hidden=false;
  $('#boot-progress').hidden=true;
}
if(room.invitation&&!params.get('guide'))groupRoom();
else if((pendingPlay||autoPlay)&&!panel.open)playButton.click();
