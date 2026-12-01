import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {yardPlaces} from '../src/yard-guide.js';
import {quadPlaces} from '../src/quad-places.js';
import {places} from '../src/places.js';

const root=new URL('../',import.meta.url);
const studies=JSON.parse(await readFile(new URL('research/campus-elevations.json',root)));
const targets=[...yardPlaces,...places.filter(p=>p.group==='River Houses'),...quadPlaces];
assert.equal(studies.length,41);
assert.deepEqual(new Set(studies.map(v=>v.id)),new Set(targets.map(v=>v.id)));
for(const v of studies){
  assert(v.title&&v.caption&&v.credit&&v.source.startsWith('https://'),v.id);
  assert(v.pose.length===5&&v.pose.every(Number.isFinite),v.id+' playable position');
  assert(v.photo.startsWith('assets/references/'),v.id+' must display a locally bundled reference photograph');
  await access(new URL(v.photo,root));
  await access(new URL('research/campus-elevations/'+v.id+'.webp',root));
}
console.log('Verified 41 current exterior studies, 29 Yard destinations, all 12 undergraduate Houses and every local photograph and screenshot.');
