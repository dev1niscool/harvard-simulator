import {places as starts} from './places.js';
import {yardPlaces} from './yard-guide.js';
const places=[...starts,...yardPlaces];
import {drawMap,createMinimap} from './map.js';
const $=s=>document.querySelector(s);
const panel=$('#panel'),body=$('#panel-body'),walk=$('#walk'),load=$('#load');
const paths={book:'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1zm0 0v14"/>',play:'<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zm7-3v17m6-14v17"/>',pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1m-11 4h8"/>',arrow:'<path d="M4 12h15m-7-7 7 7-7 7"/>',back:'<path d="M20 12H5m7-7-7 7 7 7"/>',x:'<path d="m5 5 14 14M19 5 5 19"/>'};
function icons(){document.querySelectorAll('i[data-icon]:empty').forEach(i=>{i.setAttribute('aria-hidden','true');i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths[i.dataset.icon]+'</svg>'})}
const mainOrder=['yard','eliot','lowell','dunster','kirkland','winthrop','adams','leverett','quincy','mather'];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const find=id=>places.find(p=>p.id===id);
function cards(filter='All'){
  const list=mainOrder.map(find).filter(p=>p&&(filter==='All'||p.group===filter));
  $('#cards').innerHTML=list.map(p=>'<button class="card" data-walk="'+p.id+'" aria-label="Start walking at '+escape(p.name)+'"><img src="assets/photos/'+p.id+'.webp" alt="" loading="lazy"><span class="card-info"><small>'+escape(p.group==='Yard'?'Historic campus':p.group)+'</small><strong>'+escape(p.name)+'</strong></span><span class="go"><i data-icon="arrow"></i></span></button>').join('');
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));icons();
}
let worldPromise,enginePromise,engine,minimap,enterToken=0,currentId='yard',modalId='',mapResize;
const world=()=>worldPromise??=fetch('assets/world.json').then(r=>{if(!r.ok)throw Error('Campus map could not load');return r.json()}).catch(e=>{worldPromise=null;throw e});
function close(){if(panel.open)panel.close()}
function modal(type,title){
  modalId=type;mapResize?.disconnect();engine?.pause(true);$('#panel-title').textContent=title;
  if(!panel.open)panel.showModal();
}
function showHelp(){
  modal('help','Walking controls');
  body.innerHTML='<div class="keyrow">Walk forward, back, or sideways<kbd>W A S D</kbd></div><div class="keyrow">Walk or turn<kbd>Arrow keys</kbd></div><div class="keyrow">Look around<kbd>Click + drag</kbd></div><div class="keyrow">Move faster<kbd>Shift + walk</kbd></div><div class="keyrow">Campus map<kbd>M</kbd></div><div class="keyrow">Leave walk or close panel<kbd>Esc</kbd></div><p class="note">On a touchscreen, use the four arrows to walk and drag across the scene to look around.</p>';
}
async function showMap(){
  modal('map','Campus map');
  body.innerHTML='<canvas class="map" aria-label="Map of Harvard Yard and the River Houses. Choose a destination below."></canvas><div class="map-select"><select aria-label="Starting location">'+places.map(p=>'<option value="'+p.id+'">'+escape(p.name)+'</option>').join('')+'</select><button class="primary" id="map-go">Start here <i data-icon="arrow"></i></button></div><p id="map-desc"></p>';
  const sel=body.querySelector('select');sel.value=currentId;$('#map-go').onclick=()=>enter(sel.value);icons();$('#map-desc').textContent='Loading the campus map…';
  try{
    const data=await world();if(!panel.open||modalId!=='map')return;
    const canvas=body.querySelector('canvas');
    function redraw(){drawMap(canvas,data,starts.some(p=>p.id===sel.value)?starts:[...starts,find(sel.value)],sel.value,!walk.hidden&&engine?engine.position():null,id=>{sel.value=id;redraw()});$('#map-desc').textContent=find(sel.value).description;}
    sel.onchange=redraw;mapResize=new ResizeObserver(redraw);mapResize.observe(canvas);redraw();
  }catch{if(modalId==='map')$('#map-desc').textContent='Map data could not load. Reopen the map to retry.'}
}
async function guide(){
  modal('guide','Field guide');
  body.innerHTML='<p>Look up a building or street to compare its exterior with the photographs used to reconstruct it.</p><label class="guide-search">Find a location<input type="search" placeholder="Search buildings, streets, or addresses…" autocomplete="off"></label><div class="guide-list"></div><h3>Maps and photographs</h3><p class="note">Cambridge surveys establish the building forms, street surfaces, and tree positions. Façades, foliage, and street furniture are visual reconstructions.</p><p class="note"><a href="research/yard.csv">Yard photo inventory</a> · <a href="research/river-houses.csv">House references</a> · <a href="research/streets.csv">Street references</a> · <a href="research/corridor-buildings.csv">Building exteriors by address</a> · <a href="credits.html">Photography and data credits</a></p>';
  const input=body.querySelector('input'),list=body.querySelector('.guide-list');
  const records=places.map(p=>({...p,category:p.group==='River Houses'?'River House':'Harvard Yard'}));
  function render(){
    const q=input.value.trim().toLowerCase();
    const visible=records.filter(p=>(q||!p.address)&&(p.name+' '+p.category).toLowerCase().includes(q));
    list.innerHTML=visible.length?visible.map(p=>'<details><summary>'+escape(p.name)+'</summary><small>'+escape(p.category)+'</small><p>'+escape(p.description)+'</p>'+(p.limits?'<p class="note">'+escape(p.limits)+'</p>':'')+'<a href="'+escape(p.source)+'" target="_blank" rel="noopener">View reference ↗</a>'+(p.id?' · <button class="guide-walk" data-walk="'+p.id+'">Walk here →</button>':'')+'</details>').join(''):'<p>No matching location.</p>';
  }
  input.oninput=render;render();
  try{
    const response=await fetch('research/street-guide.json');
    if(!response.ok)return;
    for(const street of await response.json())records.push({...street,category:street.category||('Street · '+street.coverage)});
    if(list.isConnected)render();
  }catch{ /* Building entries and the downloadable street inventory remain usable. */ }
}
async function enter(id){
  const p=find(id);if(!p)return;
  close();const token=++enterToken;currentId=id;walk.hidden=false;document.body.style.overflow='hidden';$('#here').textContent=p.name;
  load.hidden=false;load.textContent='Opening '+p.name+'…';
  try{
    if(!enginePromise)enginePromise=Promise.all([import('./walk.js'),world()]).then(([m,data])=>{minimap=createMinimap($('#mini-map'),data,starts);return m.createWalk($('#viewport'),data,places,(name,compass,x,z,heading)=>{$('#here').textContent=name;$('#compass').textContent=compass;minimap(x,z,heading)},msg=>{load.textContent=msg})}).catch(e=>{enginePromise=null;throw e});
    engine=await enginePromise;if(token!==enterToken)return;engine.enter(p);load.hidden=true;
  }catch(e){console.error(e);if(token!==enterToken)return;load.innerHTML='The 3D scene could not open.<br>Check that WebGL is enabled in your browser.<button data-action="home">Return to starting points</button>'}
}
function home(){++enterToken;engine?.leave();walk.hidden=true;document.body.style.overflow='';close()}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.filter)return cards(button.dataset.filter);
  if(button.dataset.walk)return enter(button.dataset.walk);
  switch(button.dataset.action){case 'map':return showMap();case 'guide':return guide();case 'help':return showHelp();case 'home':return home();case 'explore':home();window.scrollTo({top:0,behavior:'smooth'});}
});
$('#close').onclick=close;
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
panel.onclose=()=>{mapResize?.disconnect();engine?.pause(false);if(!walk.hidden)$('#viewport').focus({preventScroll:true})};
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input, select, textarea'))return;if(e.code==='KeyM'&&!panel.open){e.preventDefault();showMap()}else if(e.code==='KeyG'&&!panel.open){e.preventDefault();guide()}else if(e.key==='Escape'&&!panel.open&&!walk.hidden)home()});
cards();icons();
