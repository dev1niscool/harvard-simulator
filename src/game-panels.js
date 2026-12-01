import {palette,standard} from './preferences.js';
export const modes={walk:['Walk','Explore at street level.','1'],run:['Run','Cover ground on foot.','2'],fly:['Fly','Climb, descend, or hover.','3'],web:['Web swing','Attach to buildings and release.','4']};
const baseSpeed={walk:3.1,run:8.4,fly:16,web:1};
export function movementPanel(body,engine,profile,{change,select,camera,photo}){
  const current=engine.getMode();
  body.innerHTML='<div class="mode-grid">'+Object.entries(modes).map(([id,[name,description,key]])=>`<button class="mode-card" data-mode="${id}" aria-pressed="${id===current}"><b>${name}</b><kbd>${key}</kbd><small>${description}</small></button>`).join('')+'</div><div class="setting-line"><label for="speed">'+modes[current][0]+' speed</label><output for="speed"></output></div><input type="range" id="speed" min="0.5" max="3" step="0.1"><div class="option-row"><button id="camera-change"></button><button id="light-change"></button><button id="photo-mode">Hide controls</button></div>';
  for(const button of body.querySelectorAll('[data-mode]'))button.onclick=()=>select(button.dataset.mode);
  const slider=body.querySelector('#speed'),output=body.querySelector('output');
  function speed(){const v=profile.speeds[current];output.textContent=current==='web'?v.toFixed(1)+'×':(v*baseSpeed[current]).toFixed(1)+' m/s'}
  slider.value=profile.speeds[current];speed();slider.oninput=()=>{profile.speeds[current]=Number(slider.value);change();speed()};
  const view=body.querySelector('#camera-change'),light=body.querySelector('#light-change');
  function labels(){view.textContent=profile.camera==='third'?'Third person':'First person';light.textContent=profile.dusk?'Dusk':'Daylight'}
  labels();view.onclick=()=>{camera();labels()};light.onclick=()=>{profile.dusk=!profile.dusk;change();labels()};body.querySelector('#photo-mode').onclick=photo;
}
export function playerPanel(body,profile,change,playerRoom){
  body.innerHTML=`<div class="player-fields"><label class="tag-label">Player tag<input id="player-tag" maxlength="20" placeholder="Visitor" autocomplete="off"></label><label>Camera<select id="player-camera"><option value="first">First person</option><option value="third">Third person</option></select></label></div><div id="swatches"></div><div class="setting-line"><label for="sensitivity">Look sensitivity</label><output for="sensitivity"></output></div><input type="range" id="sensitivity" min=".3" max="3" step=".1"><div class="setting-line"><label for="fov">Field of view</label><output for="fov"></output></div><input type="range" id="fov" min="45" max="105" step="1"><div class="option-row"><button id="reset-controls">Reset movement settings</button><button id="room-settings">Explore together</button></div>`;
  const tag=body.querySelector('#player-tag'),camera=body.querySelector('#player-camera');tag.value=profile.tag;camera.value=profile.camera;
  tag.oninput=()=>{profile.tag=tag.value.trim()||'Visitor';change()};camera.onchange=()=>{profile.camera=camera.value;change()};
  const colors={coat:'Jacket',skin:'Skin',hair:'Hair',pants:'Trousers'};
  const names={coat:['Crimson','Teal','Forest','Navy','Ochre','Plum'],skin:['Porcelain','Peach','Honey','Chestnut','Umber','Espresso'],hair:['Black','Dark brown','Chestnut','Blond','Gray','Silver'],pants:['Navy','Olive','Charcoal','Brown']};
  body.querySelector('#swatches').innerHTML=Object.entries(palette).map(([field,values])=>`<div class="swatch-row"><span>${colors[field]}</span><div>${values.map((color,i)=>`<button style="--swatch:${color}" data-field="${field}" data-color="${color}" aria-label="${colors[field]} · ${names[field][i]}" aria-pressed="${profile[field]===color}"></button>`).join('')}</div></div>`).join('');
  for(const b of body.querySelectorAll('[data-color]'))b.onclick=()=>{profile[b.dataset.field]=b.dataset.color;for(const v of b.parentElement.children)v.setAttribute('aria-pressed',v===b);change()};
  function range(id,format){const input=body.querySelector('#'+id),output=body.querySelector(`output[for="${id}"]`);input.value=profile[id];output.textContent=format(profile[id]);input.oninput=()=>{profile[id]=Number(input.value);output.textContent=format(profile[id]);change()}}
  function ranges(){range('sensitivity',v=>v.toFixed(1)+'×');range('fov',v=>v+'°')}
  ranges();body.querySelector('#reset-controls').onclick=()=>{profile.speeds={...standard.speeds};profile.fov=standard.fov;profile.sensitivity=standard.sensitivity;ranges();change()};body.querySelector('#room-settings').onclick=playerRoom;
}
