const $ = id => document.getElementById(id);
const smallScreen = window.matchMedia('(max-width:740px)');
const detail = $('detail');
const list = $('results');
const params = new URLSearchParams(location.search);
const collator = new Intl.Collator('en', {numeric:true, sensitivity:'base'});

async function data(file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw Error('Could not read ' + file);
  return response.json();
}

function text(tag, value, className = '') {
  const el = document.createElement(tag);
  el.textContent = value;
  if (className) el.className = className;
  return el;
}

// Keep abbreviated assessment addresses searchable by their local spellings.
function normalize(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.]/g, '')
    .replace(/\bjohn f(?:itzgerald)? kennedy\b/g, 'jfk')
    .replace(/\bsaint\b/g, 'st')
    .replace(/\bmount\b/g, 'mt').replace(/\bstreet\b/g, 'st')
    .replace(/\bavenue\b/g, 'ave').replace(/\bmassachusetts ave\b/g, 'mass ave')
    .replace(/\bsquare\b/g, 'sq').replace(/\bdrive\b/g, 'dr')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const entrance = {
  arched:'arched doorway', bay:'projecting bay', garage:'garage opening',
  hood:'hood over the door', panel:'paneled doorway', pediment:'pediment above the door',
  porch:'porch', shop:'storefront', stoop:'stoop', twin:'pair of entrances', veranda:'veranda'
};
const materials = {curtainwall:'curtain wall', ribbon:'ribbon windows'};

function streetName(address) {
  return address.replace(/\bJfk\b/,'JFK').replace(/\bMt\b/,'Mount')
    .replace(/\bSt$/,'Street').replace(/\bSq$/,'Square').replace(/\bAve$/,'Avenue')
    .replace(/\bTer$/,'Terrace').replace(/\bPl$/,'Place').replace(/\bDr$/,'Drive');
}

function addressRow(row) {
  const face = row.colour + ' ' + (materials[row.material] || row.material);
  const count = row.levels + (row.levels === 1 ? ' visible story' : ' visible stories');
  const note = 'The street elevation shows ' + count + ' and ' + row.bays +
    ' main bays. Look for ' + (row.focus || 'the ' + entrance[row.entrance] + ' at street level') + '.';
  return {...row, name:streetName(row.address), id:'street-' + row.city, group:streetName(row.street), note,
    subtitle:face[0].toUpperCase() + face.slice(1) + ' · ' + count};
}

// The same MassGIS orthophoto and local survey coordinates as the main map.
function aerial(points) {
  const make = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
    return el;
  };
  const xs = points.map(p=>p[0]), zs = points.map(p=>p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const z = (Math.min(...zs) + Math.max(...zs)) / 2;
  const h = Math.max(145, (Math.max(...zs)-Math.min(...zs))*1.6, Math.max(...xs)-Math.min(...xs));
  const svg = make('svg', {viewBox:[x-h*8/9,z-h/2,h*16/9,h].join(' '),'aria-hidden':'true'});
  svg.append(make('image', {href:'../assets/compact/ground.webp', x:-927.73, y:-1522.51,
    width:1518.85, height:2255.98, preserveAspectRatio:'none'}));
  const shape = points.length>1
    ? make('polygon', {points:points.map(p=>p.join(',')).join(' ')})
    : make('circle', {cx:x,cy:z,r:5});
  shape.setAttribute('fill','#b31939');
  shape.setAttribute('fill-opacity','.47');
  shape.setAttribute('stroke','#fffcd5');
  shape.setAttribute('stroke-width','1.3');
  svg.append(shape);
  $('caption').replaceChildren('Spring 2025 aerial · ');
  const link = text('a', 'MassGIS ↗');
  link.href = 'https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  $('caption').append(link);
  return svg;
}

async function init() {
  const [places, inventory, views] = await Promise.all([
    data('square-landmarks.json'), data('square-addresses.json'), data('square-views.json')
  ]);
  const addresses = inventory.addresses.map(addressRow);
  const streets = new Map(addresses.map(r=>[r.city,r]));
  const categories = {landmarks:places, addresses};
  const order = r => r.city === '357-1' ? 0 : views[r.city] ? 1 : 2;
  places.sort((a,b)=>order(a)-order(b) || collator.compare(a.name,b.name));
  addresses.sort((a,b)=>collator.compare(a.street,b.street) || collator.compare(a.name,b.name));
  for (const [key, rows] of Object.entries(categories)) {
    $(key).querySelector('span').textContent = rows.length;
    $(key).onclick = () => {
      if (tab === key) return;
      tab = key;
      configure();
      filter();
    };
    for (const row of rows) {
      row.key = row.id || normalize(row.name).replaceAll(' ','-');
      row.search = normalize([row.name,row.group,row.city,row.address,row.subtitle,row.note].join(' '));
      row.updated = Boolean(views[row.city] || row.pose);
    }
  }
  let tab = params.get('tab') === 'addresses' ? 'addresses' : 'landmarks';
  let current, active;
  function configure() {
    for (const key in categories) $(key).setAttribute('aria-pressed', key === tab);
    const select = $('group');
    const groups = [...new Set(categories[tab].map(r=>r.group))].sort(collator.compare);
    select.replaceChildren(new Option(tab === 'addresses' ? 'All streets' : 'All categories',''));
    for (const group of groups) select.add(new Option(group,group));
  }

  function updateURL() {
    const p = new URLSearchParams();
    if (tab === 'addresses') p.set('tab',tab);
    if ($('query').value) p.set('q',$('query').value);
    if ($('group').value) p.set('group',$('group').value);
    if ($('refined').checked) p.set('refined','1');
    if (current) p.set('place',current.key);
    history.replaceState(null,'',location.pathname+(p.size ? '?' + p : ''));
  }

  function showMedia(row) {
    const img = new Image();
    img.alt = '';
    if (views[row.city]) {
      img.src = 'square-views/'+row.city+'.webp';
      $('caption').textContent = 'Simulator view · Refined this update';
    } else if (inventory.architecture.includes(row.id)) {
      img.src = 'architecture-views/'+row.id+'.webp';
      $('caption').textContent = 'Simulator view';
    } else if (streets.has(row.city)) {
      img.src = '../assets/references/streets/'+row.city+'.webp';
      img.className = 'reference';
      $('caption').textContent = 'Assessment photograph · City of Cambridge';
    } else {
      $('visual').replaceChildren(aerial(inventory.footprints[row.city || row.id]));
      return;
    }
    $('visual').replaceChildren(img);
  }

  function placeDetail() {
    if (smallScreen.matches && active) active.after(detail);
    else list.after(detail);
  }

  function select(row, button, reveal) {
    active?.removeAttribute('aria-current');
    active = button;
    current = row;
    active.setAttribute('aria-current','true');
    $('title').textContent = row.name;
    $('category').textContent = row.group;
    $('address').textContent = row.subtitle || row.address;
    $('note').textContent = row.note;
    $('source').href = row.source;
    $('source').textContent = tab === 'addresses' ? 'City record ↗' : 'Source ↗';
    const url = new URL('../',location.href);
    const pose = inventory.corners[row.name] || views[row.city] || row.pose || inventory.additional[row.city];
    if (row.id || !pose) url.searchParams.set('start',row.id || 'street-'+row.city);
    if (pose) url.searchParams.set('spot',pose.join(','));
    url.searchParams.set('play','1');
    $('visit').href = url;
    $('visit').setAttribute('aria-label','Walk here at '+row.name);
    showMedia(row);
    detail.hidden = false;
    placeDetail();
    updateURL();
    if (smallScreen.matches && reveal) button.scrollIntoView({block:'start'});
    else if (!smallScreen.matches) {
      const rect = button.getBoundingClientRect(), bounds = list.getBoundingClientRect();
      if (rect.top < bounds.top || rect.bottom > bounds.bottom)
        list.scrollTop += rect.top - bounds.top - (bounds.height-rect.height)/2;
    }
  }

  function filter(preselect) {
    const terms = normalize($('query').value).split(' ').filter(Boolean);
    const group = $('group').value;
    const refined = $('refined').checked;
    const rows = categories[tab].filter(row=>
      (!group || row.group === group) && (!refined || row.updated) &&
      terms.every(term=>row.search.includes(term)));
    if (terms.length) {
      const query = terms.join(' ');
      const rank = row => {
        const name = normalize(row.name);
        if (name === query) return 0;
        if (name === query + ' house') return 1;
        if (name.startsWith(query)) return 2;
        return name.includes(query) ? 3 : 4;
      };
      rows.sort((a,b)=>rank(a)-rank(b));
    }
    const noun = tab === 'landmarks' ? (rows.length===1 ? 'landmark' : 'landmarks')
                                      : (rows.length===1 ? 'address' : 'addresses');
    $('total').textContent = rows.length ? rows.length + ' ' + noun : 'No matches';
    $('reset').hidden = !($('query').value || group || refined);
    list.after(detail);
    list.replaceChildren();
    list.scrollTop = 0;
    active = null;
    current = null;
    if (!rows.length) {
      detail.hidden = true;
      list.append(text('p','Try another search or clear the filters.'));
      updateURL();
      return;
    }
    const buttons = rows.map(row=>{
      const b = document.createElement('button');
      b.className = 'place' + (row.updated ? ' updated' : '');
      b.setAttribute('aria-controls','detail');
      const label = document.createElement('span');
      label.append(text('span',row.name,'name'), text('span',row.subtitle || row.address,'sub'));
      b.append(label);
      b.onclick = ()=>select(row,b,true);
      return b;
    });
    list.append(...buttons);
    const index = Math.max(0, rows.findIndex(r=>r.key === preselect));
    select(rows[index], buttons[index], false);
  }

  configure();
  $('query').value = params.get('q') || '';
  $('group').value = params.get('group') || '';
  if ($('group').selectedIndex < 0) $('group').selectedIndex = 0;
  $('refined').checked = params.get('refined') === '1';
  $('filters').hidden = false;
  $('filters').onsubmit = e=>e.preventDefault();
  $('query').oninput = () => filter();
  $('group').onchange = $('refined').onchange = () => filter();
  $('reset').onclick = () => {
    $('query').value = $('group').value = '';
    $('refined').checked = false;
    filter();
    $('query').focus();
  };
  smallScreen.addEventListener('change',placeDetail);
  list.onkeydown = event=>{
    if (!event.target.matches('.place')) return;
    const rows = [...list.querySelectorAll('.place')];
    const i = rows.indexOf(event.target);
    const at = {ArrowUp:i-1,ArrowDown:i+1,Home:0,End:rows.length-1}[event.key];
    if (at===undefined) return;
    event.preventDefault();
    if (rows[at]) { rows[at].focus(); rows[at].click(); }
  };
  filter(params.get('place'));
}

init().catch(error=>{
  $('total').textContent = 'Guide unavailable';
  list.replaceChildren(text('p','Reload the page to try again.'));
  console.error(error);
});
