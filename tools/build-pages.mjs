// Run from any directory. The release keeps browsable sources and same-directory
// import.meta.url asset resolution, including when hosted below a project path.
import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {build} from 'esbuild';

const root=fileURLToPath(new URL('../',import.meta.url));
const site=join(root,'_site');
await rm(site,{recursive:true,force:true});
await mkdir(site);
const files=['.nojekyll','index.html','credits.html','stats.html','style.css','game.css','walks.css','src','assets','vendor','research'];
await Promise.all(files.map(file=>cp(join(root,file),join(site,file),{recursive:true})));

const entries={'campus-menu':'src/app-dependencies.js','campus-scene':'src/walk.js'};
await build({
  absWorkingDir:root,entryPoints:entries,outdir:join(site,'src'),bundle:true,
  platform:'browser',format:'esm',target:'es2022',charset:'utf8',
  minifyWhitespace:true,minifySyntax:true,legalComments:'inline',
});
const bundles={};
for(const name of Object.keys(entries)){
  const path='src/'+name+'.js';
  const bytes=await readFile(join(site,path));
  bundles[path]=createHash('sha256').update(bytes).digest('hex');
  console.log(path+' '+Math.ceil(bytes.length/1024)+' KiB');
}
await writeFile(join(site,'src','release.json'),JSON.stringify({revision:process.env.GITHUB_SHA||null,bundles},null,2)+'\n');
