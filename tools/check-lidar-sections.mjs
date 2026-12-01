// Check that each selectable location resolves to a real survey record and that
// every displayed pair decodes into the dimensions/elevations used by the chart.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const dir=new URL('../research/lidar-sections/',import.meta.url);
const {sites,parts}=JSON.parse(await readFile(new URL('index.json',dir)));
const audit=JSON.parse(await readFile(new URL('../lidar-roofs.json',dir)));
const gallery=JSON.parse(await readFile(new URL('../campus-elevations.json',dir)));
assert.deepEqual(sites.map(site=>site.id),gallery.map(row=>row.id));
assert.equal(sites.filter(site=>site.group==='River Houses').length,9);
assert.equal(sites.filter(site=>site.group==='Harvard Yard').length,29);
const linked=new Set(sites.flatMap(site=>site.parts));
assert.deepEqual(new Set(Object.keys(parts)),linked);
assert.deepEqual((await readdir(dir)).filter(p=>p.endsWith('.bin')).sort(),Object.values(parts).filter(p=>p.samples).map(p=>p.id+'.bin').sort());
let samples=0;
for(const id of linked){
  const row=parts[id]; assert.equal(row.id,id);assert.ok(row.name);
  assert.equal(row.returns||0,audit.buildings[id].roofReturns,id+' matching USGS corpus');
  assert.deepEqual(row.holdout,audit.buildings[id].holdout,id+' matching city comparison');
  if(!row.samples)continue;
  assert(row.aerial.length===5&&row.aerial.slice(1).every(Number.isFinite),id+' georeferenced aerial image');
  const aerialBytes=await readFile(new URL(row.aerial[0],new URL('../',dir)));
  assert.equal(aerialBytes.toString('ascii',8,12),'WEBP',id+' aerial image');

  assert.ok(row.returns>=row.samples);
  assert(row.flight.length===5&&row.flight.every(Number.isFinite)&&row.flight[4]>5&&row.flight[3]<0,id+' aerial camera');
  const bytes=await readFile(new URL(id+'.bin',dir));
  assert.equal(bytes.length,row.samples*8);
  if(id===audit.widenerRepair.building){
    assert.deepEqual(row.repair.renderedRoof,audit.widenerRepair.renderedRoof);
    const profile=await readFile(new URL(row.repair.profile,dir));
    assert.equal(profile.length,2*row.samples);
    let changed=0;
    for(let i=0;i<row.samples;i++)if(bytes.readInt16LE(i*8+6)-profile.readInt16LE(i*2)>1)changed++;
    assert(changed>50 && changed<row.samples,'Widener displays both retained and lowered roof sections');
  }
  let roofMax=-Infinity,scanMax=-Infinity;
  for(let p=0;p<bytes.length;p+=8){
    const x=bytes.readInt16LE(p)/10,z=bytes.readInt16LE(p+2)/10;
    assert(x>=0&&x<450&&z>=0&&z<450,id+' footprint extents');
    const scan=bytes.readInt16LE(p+4)/10,roof=bytes.readInt16LE(p+6)/10;
    assert(scan>-10&&scan<180&&roof>-10&&roof<180,id+' elevation bounds');
    roofMax=Math.max(roofMax,roof);scanMax=Math.max(scanMax,scan);
  }
  samples+=row.samples;
  assert(roofMax>3&&scanMax>3,id+' should be above the ground');
}
for(const site of sites){
  if(site.id!=='pusey-library')assert(site.parts.some(id=>parts[id].samples>0),site.place+' needs a visible roof sample');
}
console.log('Verified '+sites.length+' campus survey entries, '+linked.size+' mapped city records and '+samples.toLocaleString('en-US')+' displayed laser/city pairs.');
