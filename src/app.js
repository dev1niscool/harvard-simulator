import {corridorPlaces} from './corridor-places.js';
import {squarePlaces} from './square-places.js';
import {loadAsset} from './load-asset.js';
import {places as starts} from './places.js';
import {yardPlaces} from './yard-guide.js';
import {firstYearPlaces} from './first-year-places.js';
import {quadPlaces} from './quad-places.js';
import {landmarkPlaces} from './landmark-places.js';
import {clubPlaces} from './club-places.js';
const places=[...starts,...landmarkPlaces,...corridorPlaces,...squarePlaces,...quadPlaces,...yardPlaces,...firstYearPlaces,...clubPlaces];
import {drawMap,createMinimap} from './map.js';
const $=s=>document.querySelector(s);
const panel=$('#panel'),body=$('#panel-body'),walk=$('#walk'),load=$('#load');
const paths={web:'<path d="M3 21 20 4M4 12l5 3 3 5M7 7l6 3 4 6M12 3l4 3 5 5M4 12l3-5 5-4m0 17 5-4 4-5"/>',book:'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1zm0 0v14"/>',play:'<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zm7-3v17m6-14v17"/>',pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1m-11 4h8"/>',arrow:'<path d="M4 12h15m-7-7 7 7-7 7"/>',back:'<path d="M20 12H5m7-7-7 7 7 7"/>',x:'<path d="m5 5 14 14M19 5 5 19"/>'};
function icons(){document.querySelectorAll('i[data-icon]:empty').forEach(i=>{i.setAttribute('aria-hidden','true');i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths[i.dataset.icon]+'</svg>'})}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const streetStarts=new Map();
const find=id=>places.find(p=>p.id===id)||streetStarts.get(id);
let worldPromise,enginePromise,engine,minimap,enterToken=0,currentId='yard',modalId='',mapResize;
const world=()=>worldPromise??=loadAsset(new URL('../assets/world.json',import.meta.url),'json').catch(e=>{worldPromise=null;throw e});
function close(){if(panel.open)panel.close()}
function modal(type,title){
  modalId=type;mapResize?.disconnect();engine?.pause(true);$('#panel-title').textContent=title;
  if(!panel.open)panel.showModal();
}
function showHelp(){
  modal('help','Game controls');
  body.innerHTML='<div class="keyrow">Walk forward, back, or sideways<kbd>W A S D</kbd></div><div class="keyrow">Walk or turn<kbd>Arrow keys</kbd></div><div class="keyrow">Look around<kbd>Click + drag</kbd></div><div class="keyrow">Move faster<kbd>Shift + walk</kbd></div><div class="keyrow">Switch walking / web swinging<kbd>F</kbd></div><div class="keyrow">Attach a web in swing mode<kbd>Hold Space or right mouse</kbd></div><div class="keyrow">Coast through the air<kbd>Release web</kbd></div><div class="keyrow">Campus map<kbd>M</kbd></div><div class="keyrow">Leave walk or close panel<kbd>Esc</kbd></div><p class="note">On a touchscreen, use the four arrows to walk and drag across the scene to look around. Tap the web icon to switch modes, then aim and hold the Web button to swing.</p>';
}
async function showMap(){
  modal('map','Campus map');
  const selected=find(currentId);
  const mapPlaces=selected&&!places.includes(selected)?[...places,selected]:places;
  const groups=mapPlaces.reduce((groups,p)=>{
    if(!groups.has(p.group))groups.set(p.group,[]);
    groups.get(p.group).push(p);return groups;
  },new Map());
  const options=[...groups].map(([group,items])=>'<optgroup label="'+escape(group)+'">'+items.map(p=>'<option value="'+escape(p.id)+'">'+escape(p.name)+'</option>').join('')+'</optgroup>').join('');
  body.innerHTML='<canvas class="map" aria-label="Map of Harvard Yard, the River Houses and the Quad. Choose a destination below."></canvas><div class="map-select"><select aria-label="Starting location">'+options+'</select><button class="primary" id="map-go">Start here <i data-icon="arrow"></i></button></div><p id="map-desc"></p>';
  const sel=body.querySelector('select');sel.value=currentId;$('#map-go').onclick=()=>enter(sel.value);icons();$('#map-desc').textContent='Loading the campus map…';
  try{
    const data=await world();if(!panel.open||modalId!=='map')return;
    const canvas=body.querySelector('canvas');
    function redraw(){drawMap(canvas,data,mapPlaces,sel.value,!walk.hidden&&engine?engine.position():null,id=>{sel.value=id;redraw()});$('#map-desc').textContent=find(sel.value).description;}
    sel.onchange=redraw;mapResize=new ResizeObserver(redraw);mapResize.observe(canvas);redraw();
  }catch{if(modalId==='map')$('#map-desc').textContent='Map data could not load. Reopen the map to retry.'}
}
let guideData;
async function guide(query=''){
  modal('guide','Field guide');
  body.innerHTML='<p>Compare the campus with its source photographs.</p><label class="guide-search">Find a location<input type="search" placeholder="Building, street, or address…" autocomplete="off"></label><div class="guide-list"></div><p class="note"><a href="credits.html">All photo credits and map sources</a></p>';
  const input=body.querySelector('input'),list=body.querySelector('.guide-list');
  input.value=query;
  const records=places.map(p=>({...p,category:p.group==='Yard'?'Harvard Yard':p.group}));
  let archive={};
  function entry(p){
    const photos=archive[p.name]?.photos||[];
    const small=photos.length?' · '+photos.length+(photos.length===1?' photograph':' photographs'):'';
    return '<details><summary>'+escape(p.name)+'</summary><small>'+escape(p.category+small)+'</small><p>'+escape(p.description)+'</p>'+
      (p.limits?'<p class="note">'+escape(p.limits)+'</p>':'')+
      (p.id?'<button class="guide-walk" data-walk="'+escape(p.id)+'">Walk here →</button>':'')+
      '<div class="reference-gallery"></div><div class="reference-links"><a href="'+escape(p.source)+'" target="_blank" rel="noopener">Source record ↗</a></div></details>';
  }
  function render(){
    const q=input.value.trim().toLowerCase();
    const visible=records.filter(p=>(q||!p.address)&&(p.name+' '+p.category+' '+(p.address?p.description:'')+' '+(archive[p.name]?.buildingIds||[]).join(' ')).toLowerCase().includes(q));
    list.innerHTML=visible.length?visible.map(entry).join(''):'<p>No matching location.</p>';
    [...list.children].forEach((details,i)=>{
      if(details.tagName!=='DETAILS')return;
      const p=visible[i],record=archive[p.name]||{};
      details.ontoggle=()=>{
        if(!details.open||details.dataset.loaded)return;
        details.dataset.loaded='true';
        const gallery=details.querySelector('.reference-gallery');
        if(record.photos?.length)gallery.innerHTML=record.photos.map(photo=>
          '<figure><a href="'+escape(photo.file)+'" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="'+escape(photo.file)+'" alt="'+escape(photo.caption||p.name)+'"></a><figcaption>'+escape(photo.caption||p.name)+' <a href="'+escape(photo.source)+'" target="_blank" rel="noopener">Photo source ↗</a></figcaption></figure>'
        ).join('');
        if(record.comparison)gallery.insertAdjacentHTML('beforebegin','<figure class="model-comparison"><a href="'+escape(record.comparison)+'" target="_blank" rel="noopener"><img src="'+escape(record.comparison)+'" alt="Reference photograph and in-game reconstruction of '+escape(p.name)+'"></a></figure>');
        if(record.panoramas?.length){
          const links=record.panoramas.map(p=>'<a href="'+escape(p.url)+'" target="_blank" rel="noopener">'+escape(p.label)+' ↗</a>').join('');
          gallery.insertAdjacentHTML('beforebegin','<section class="panorama-list"><h3>Street View panoramas</h3><div>'+links+'</div><p>'+escape(record.panoramaCoverage)+'</p></section>');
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
    for(const [name,r] of Object.entries(archive))if(r.guideOnly)records.push({name,id:byName.get(name),address:r.address,category:r.category,description:r.description,source:r.source});
    for(const p of records)if(archive[p.name]?.category)p.category=archive[p.name].category;
    if(list.isConnected)render();
  }catch{
    if(list.isConnected)list.insertAdjacentHTML('afterend','<p class="note">The photo archive could not load. Reopen the field guide to retry.</p>');
  }
}
async function enter(id){
  const p=find(id);if(!p)return;
  close();const token=++enterToken;currentId=id;walk.hidden=false;document.body.style.overflow='hidden';$('#here').textContent=p.name;
  const first=!engine;walk.classList.toggle('booting',first);
  $('#start-actions').hidden=first;$('#boot-progress').hidden=!first;$('#boot-bar').value=6;
  const progress=(msg,value)=>{$('#boot-label').textContent=msg;load.textContent=msg;if(value)$('#boot-bar').value=value};
  load.hidden=first;progress('Loading '+p.name+'…',12);
  try{
    if(!enginePromise)enginePromise=Promise.all([import('./walk.js'),world()]).then(([m,data])=>{minimap=createMinimap($('#mini-map'),data,places);return m.createWalk($('#viewport'),data,places,(name,compass,x,z,heading)=>{$('#here').textContent=name;$('#compass').textContent=compass;minimap(x,z,heading)},progress)}).catch(e=>{enginePromise=null;throw e});
    engine=await enginePromise;if(token!==enterToken)return;engine.enter(p);if(panel.open){engine.pause(true);if(!panel.contains(document.activeElement))($('#panel-body input, #panel-body select')||$('#close')).focus({preventScroll:true})}$('#boot-bar').value=100;await new Promise(requestAnimationFrame);if(token!==enterToken)return;walk.classList.remove('booting');load.hidden=true;$('#home').hidden=true;
  }catch(e){console.error(e);if(token!==enterToken)return;walk.classList.remove('booting');load.hidden=false;load.innerHTML='The 3D scene could not open.<br>Check that WebGL is enabled in your browser.<button data-action="home">Return to title</button>'}
}
function home(){++enterToken;engine?.leave();walk.hidden=true;$('#home').hidden=false;$('#boot-progress').hidden=true;$('#start-actions').hidden=false;document.body.style.overflow='';close()}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.walk)return enter(button.dataset.walk);
  switch(button.dataset.action){case 'mode':engine?.toggle();return;case 'map':return showMap();case 'guide':return guide();case 'help':return showHelp();case 'home':return home();case 'explore':home();window.scrollTo({top:0,behavior:'smooth'});}
});
$('#close').onclick=close;
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
panel.onclose=()=>{mapResize?.disconnect();engine?.pause(false);if(!walk.hidden)$('#viewport').focus({preventScroll:true})};
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input, select, textarea'))return;if(e.code==='Enter'&&walk.hidden&&!panel.open&&!e.target.closest('button,a')){e.preventDefault();enter(document.querySelector('.play-game').dataset.walk)}else if(e.code==='KeyM'&&!panel.open){e.preventDefault();showMap()}else if(e.code==='KeyG'&&!panel.open){e.preventDefault();guide()}else if(e.key==='Escape'&&!panel.open&&!walk.hidden)home()});
icons();
const params=new URLSearchParams(location.search);
const requested=find(params.get('start'));
if(requested){currentId=requested.id;document.querySelector('.play-game').dataset.walk=requested.id;}
if(params.get('guide'))guide(params.get('guide'));
