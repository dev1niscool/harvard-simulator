import {corridorPlaces} from '../src/corridor-places.js';
import {squarePlaces} from '../src/square-places.js';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {places} from '../src/places.js';
import {quadPlaces} from '../src/quad-places.js';
import {yardPlaces} from '../src/yard-guide.js';
import {firstYearPlaces} from '../src/first-year-places.js';
import {clubPlaces} from '../src/club-places.js';
import {landmarkPlaces} from '../src/landmark-places.js';
const guide=JSON.parse(readFileSync(new URL('../research/photo-guide.json',import.meta.url)));
const allFiles=new Set();
for(const [name,entry] of Object.entries(guide)){
  const required=entry.photos.map(photo=>{
    assert.ok(photo.caption&&/^https?:\/\//.test(photo.source),name);allFiles.add(photo.file);return photo.file;
  });
  for(const sphere of entry.spheres||[]){assert.match(sphere.source,/^https:\/\//);required.push(sphere.file)}
  if(entry.comparison)required.push(entry.comparison);
  for(const file of required)assert.ok(existsSync(new URL('../'+file,import.meta.url)),name+' lacks '+file);
}
for(const p of [...places,...quadPlaces,...yardPlaces,...firstYearPlaces,...clubPlaces,...landmarkPlaces,...squarePlaces,...corridorPlaces])
  assert.ok(guide[p.name]?.photos.length,p.name+' needs a local reference');
console.log('Verified field guide and '+allFiles.size+' distinct local photograph files.');
