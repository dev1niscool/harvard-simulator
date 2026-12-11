// Validate the actual spatial import sheets from the Yard, river, Square and
// Quad, including their external buffers and textures, with Khronos's validator.
const fs = require('node:fs/promises');
const path = require('node:path');
const validator = require('gltf-validator');

async function main() {
  const [dir,viewsPath,out] = process.argv.slice(2);
  if(!dir || !viewsPath || !out) throw Error('Expected <Studio directory> <reference-views.json> <output.json>');
  const views = JSON.parse(await fs.readFile(viewsPath, 'utf8'));
  const reports=[];
  for(const v of views.filter(v=>v.mode!=='fly')){
    const relative = 'tiles/Campus_'+Math.floor(v.x/64)+'_'+Math.floor(v.z/64)+'.gltf';
    const file=path.resolve(dir,relative);
    const result=await validator.validateBytes(new Uint8Array(await fs.readFile(file)),{
      uri:path.basename(file), maxIssues:500,
      externalResourceFunction:async uri=>new Uint8Array(await fs.readFile(path.resolve(path.dirname(file),decodeURIComponent(uri))))
    });
    const report={view:v.name,tile:relative,errors:result.issues.numErrors,warnings:result.issues.numWarnings};
    reports.push(report);
    console.log(report);
    if(report.errors)console.error(result.issues.messages.filter(m=>m.severity===0).slice(0,12));
  }
  await fs.writeFile(out,JSON.stringify(reports,null,2)+'\n');
  if(reports.some(r=>r.errors))throw Error('One or more landmark glTF tiles failed validation');
}
main().catch(e=>{console.error(e);process.exitCode=1});
