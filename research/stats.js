const get = id => document.getElementById(id);
const format = number => number.toLocaleString('en-US');
const pageSize = 20;
const search = get('source-search');
const kind = get('source-kind');
const status = get('source-status');
const tbody = get('source-results').tBodies[0];
const previous = get('source-prev');
const next = get('source-next');
const urlState = new URL(location.href);
let page = 0, sources = [], ledgers = [], matches = [];
let activeHost = urlState.searchParams.get('host') || '';
let activeCreator = urlState.searchParams.get('creator') || '';
search.value = activeHost || activeCreator || urlState.searchParams.get('q') || '';
if (activeHost || activeCreator) kind.value = 'photos';

function textEl(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}
function link(label, href) {
  const a = textEl('a', label);
  a.href = href;
  return a;
}
function showDetails(row, button, record, mode) {
  const wasOpen = button.getAttribute('aria-expanded') === 'true';
  if (row.nextElementSibling?.dataset.detail === 'true') row.nextElementSibling.remove();
  for (const control of row.querySelectorAll('button[aria-expanded]')) control.setAttribute('aria-expanded', 'false');
  if (wasOpen) return;
  button.setAttribute('aria-expanded', 'true');
  const detail = document.createElement('tr');
  detail.dataset.detail = 'true';
  const cell = detail.insertCell();
  cell.colSpan = 3;
  const list = document.createElement('ul');
  cell.append(textEl('strong', mode === 'photos' ? 'Reference images credited to this source' : 'Project records citing this source'), list);
  if (mode === 'photos') {
    const more = textEl('button', 'Show more files');
    more.type = 'button';
    let shown = 0;
    function showFiles(count) {
      const limit = Math.min(shown + count, record.paths.length);
      for (const path of record.paths.slice(shown,limit)) {
        const li = document.createElement('li');
        li.append(link(path.split('/').slice(-2).join('/'),path));
        list.append(li);
      }
      shown = limit;
      more.hidden = shown >= record.paths.length;
    }
    cell.append(more);
    more.onclick = () => showFiles(24);
    showFiles(12);
  } else {
    for (const id of record.ledgers) {
      const ledger = ledgers[id], li = document.createElement('li');
      li.append(link(ledger.title, ledger.url));
      list.append(li);
    }
  }
  detail.className = mode === 'photos' ? 'photo-detail' : 'citation-detail';
  row.after(detail);
}
function countButton(count, label, action) {
  const button = textEl('button', format(count));
  button.type = 'button';
  button.className = 'citation-count';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', label);
  button.onclick = () => action(button);
  return button;
}
function draw() {
  const start = page * pageSize, end = Math.min(matches.length, start + pageSize);
  const fragment = document.createDocumentFragment();
  for (const source of matches.slice(start, end)) {
    const row = document.createElement('tr');
    const heading = row.insertCell();
    heading.append(link(source.label, source.url), textEl('span', source.kind ? source.host+' · '+source.kind : source.host, 'record-host'));
    for (const metric of source.measures) {
      const related = link(metric.text, metric.href);
      related.className = 'record-metric';
      heading.append(related);
    }
    const photoCount = row.insertCell();
    if (source.paths?.length) {
      photoCount.append(countButton(source.files, source.files+' image files credited to '+source.label,
        button => showDetails(row, button, source, 'photos')));
    } else { photoCount.textContent = source.files ? format(source.files) : '—'; }
    const count = row.insertCell();
    if (source.ledgers.length) {
      count.append(countButton(source.ledgers.length, source.ledgers.length+' project records citing '+source.label,
        button => showDetails(row, button, source, 'citations')));
    } else { count.textContent = '—'; }
    fragment.append(row);
  }
  tbody.replaceChildren(fragment);
  status.textContent = matches.length ? format(start + 1) + '–' + format(end) + ' of ' + format(matches.length) + ' sources' : 'No matching sources. Try another title, publisher or URL.';
  if (activeCreator && matches.length) status.textContent += ' with a credit to '+activeCreator+'. File counts cover the entire source URL.';
  previous.disabled = start === 0;
  next.disabled = end >= matches.length;
}
function filter() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  matches = sources.filter(source => (!activeHost || source.host === activeHost) &&
    (!activeCreator || source.credits?.includes(activeCreator)) && (kind.value !== 'photos' || source.files) && (kind.value !== 'records' || source.ledgers.length) &&
    (!kind.value.startsWith('type:') || source.kind === kind.value.slice(5)) && terms.every(term => source.searchable.includes(term)));
  page = 0;
  draw();
}
search.addEventListener('input', () => { activeHost = ''; activeCreator = ''; filter(); });
kind.addEventListener('change', filter);
previous.addEventListener('click', () => { if (page > 0) { page--; draw(); } });
next.addEventListener('click', () => { if ((page + 1) * pageSize < matches.length) { page++; draw(); } });

async function fetchJSON(file) {
  const response = await fetch('research/stats-' + file + '.json');
  if (!response.ok) throw new Error(response.statusText);
  return response.json();
}
async function load() {
  status.textContent = 'Loading the source directory…';
  get('retry-directory').hidden = true;
  try {
    const [photos, references] = await Promise.all(['photos','references'].map(fetchJSON));
    ledgers = references.ledgers;
    const catalog = new Map();
    for (const source of references.sources) {
      catalog.set(source.url, {...source, files:0, measures:[]});
    }
    const hostNames = new Map(photos.hosts.map(host => [host.host, host.label]));
    for (const photo of photos.sources) {
      const source = catalog.get(photo.url) || {...photo, ledgers:[], measures:[]};
      source.files = photo.files;
      source.photoLabel = photo.label;
      source.paths = photo.paths;
      source.credits = photo.credits || [];
      catalog.set(photo.url, source);
    }
    for (const metric of document.querySelectorAll('[data-source-url]')) {
      const url = metric.dataset.sourceUrl;
      if (!/^https?:\/\//i.test(url)) continue;
      const source = catalog.get(url) || {url, label:metric.dataset.sourceTitle, host:new URL(url).hostname, ledgers:[], files:0, measures:[]};
      const text = metric.dataset.measure;
      if (!source.measures.some(m => m.text === text)) source.measures.push({text, href:'#'+metric.closest('tr').id});
      catalog.set(url,source);
    }
    sources = Array.from(catalog.values());
    const types = document.createElement('optgroup');
    types.label = 'Source type';
    for (const type of [...new Set(sources.map(source=>source.kind).filter(Boolean))].sort()) {
      types.append(new Option(type,'type:'+type));
    }
    kind.append(types);
    for (const source of sources) {
      source.searchable = [source.label,source.photoLabel,source.host,source.url,source.kind,hostNames.get(source.host),
        ...(source.credits || []), ...source.measures.map(metric=>metric.text)].filter(Boolean).join(' ').toLowerCase();
    }
    sources.sort((a,b) => b.files-a.files || b.ledgers.length-a.ledgers.length || a.url.localeCompare(b.url,'en'));
    get('source-filters').hidden = get('directory-body').hidden = false;
    filter();
  } catch {
    status.textContent = 'The source directory could not load. The data files are available below.';
    get('retry-directory').hidden = false;
  }
}
get('retry-directory').onclick = load;
function openTarget() {
  if (!location.hash) return;
  const target = get(location.hash.slice(1)), details = target?.closest('details');
  if (details && !details.open) { details.open = true; target.scrollIntoView(); }
}
window.addEventListener('hashchange', openTarget);
document.addEventListener('click', event => {
  const hostLink = event.target.closest('[data-host], [data-creator]');
  if (!hostLink || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !sources.length) return;
  event.preventDefault();
  activeHost = hostLink.dataset.host || '';
  activeCreator = hostLink.dataset.creator || '';
  search.value = activeHost || activeCreator;
  kind.value = 'photos';
  filter();
  location.hash = 'source-directory';
  search.focus({preventScroll:true});
});
openTarget();
load();
