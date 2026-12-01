// Validate the published evidence without requiring the raw multi-million-point survey.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const json = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const [audit, world, gallery, sections] = await Promise.all([
  json('research/lidar-roofs.json'), json('assets/world.json'),
  json('research/campus-elevations.json'), json('research/lidar-sections/index.json')
]);
const city = new Map(world.buildings.map(b => [b.id,b]));
const locations = new Set();
let cells = 0, returns = 0;
for (const [id, record] of Object.entries(audit.buildings)) {
  assert(city.has(id), id + ' needs a city footprint');
  assert(sections.parts[id], id + ' needs a public survey entry');
  assert.deepEqual(record.meshes.map(m => m.mesh), city.get(id).meshes, id + ' city mesh indices');
  for (const m of record.meshes) {
    assert.equal(m.cityBaseM,world.meshes[m.mesh].ground,id + ' city mesh base');
    assert(Math.abs((m.formalNavd88BaseM - m.cityBaseM) + .79) < .04, id + ' EGM96/NAVD88 conversion');
    assert(Math.abs((m.registeredBaseM - m.formalNavd88BaseM) - audit.registration.verticalAddToModelM) < .002,
      id + ' registered model base must include precisely the documented translation');
  }
  record.locations.forEach(name => locations.add(name));
  assert(record.buildingClassReturns >= record.roofReturns && record.roofReturns >= record.interiorRoofReturns,id);
  assert(record.interiorRoofReturns >= record.occupiedInteriorCells && record.occupiedInteriorCells >= record.holdout.cells,id);
  assert.equal(record.holdout.cells,record.nominalHoldout.cells,id + ' both scores need the same held-out cells');
  assert.equal(record.coverage,record.holdout.cells>=20 && record.interiorSampledFraction>=.2 ? 'distributed':'sparse',id);
  for (const key of ['holdout','nominalHoldout','calibration']) {
    const m=record[key];
    if (!m.cells) continue;
    assert(m.p90AbsM >= m.medianAbsM && m.medianAbsM >= Math.abs(m.medianSignedM)-.001,id + ' invalid error metrics');
  }
  cells += record.holdout.cells;
  returns += record.roofReturns;
}
locations.add(audit.underground.place);
assert.deepEqual([...locations].sort(),gallery.map(place=>place.place).sort());
assert.equal(cells,audit.baselineHoldout.cells);
assert.equal(cells,audit.registration.registeredHoldout.cells);
assert(audit.registration.registeredHoldout.medianAbsM < audit.baselineHoldout.medianAbsM,
  'The local scan registration must improve agreement on independent map blocks.');
assert(audit.geoidGrids['us_noaa_g2018u0.tif'] && audit.geoidGrids['us_nga_egm96_15.tif']);
assert.equal(audit.underground.place,'Pusey Library');
assert(audit.underground.floorFit);
const repair=audit.widenerRepair;
assert.equal(repair.building,'318-24');
assert.equal(repair.mesh,city.get(repair.building).meshes[0]);
assert(repair.changedSurfaceReturns >= repair.cityRoof.cells && repair.cityRoof.cells > 0);
assert.equal(repair.cityRoof.cells,repair.renderedRoof.cells);
assert(repair.renderedRoof.medianAbsM < repair.cityRoof.medianAbsM);
assert(repair.renderedRoof.p90AbsM < repair.cityRoof.p90AbsM);
console.log('Verified ' + Object.keys(audit.buildings).length + ' registered city records, ' +
  returns + ' roof observations and ' + cells + ' paired held-out 1 m cells.');
