// Assemble the very same source modules as the website in Chromium. Adapt only
// camera-dependent selection so the map contains each best-detail asset once.
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const {execFileSync} = require('node:child_process');
const {once} = require('node:events');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '../..');
const outputArg = process.argv.slice(2).find(value=>!value.startsWith('--'));
const out = path.resolve(outputArg || 'map-capture');
const coreOnly = process.argv.includes('--core-only');
const revision = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], {encoding:'utf8'}).trim();
const types = {'.js':'text/javascript','.html':'text/html','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
function change(s, from, to) {
  if (!s.includes(from)) throw Error('The source hook moved: ' + from.slice(0,90));
  return s.replace(from, to);
}
async function sourceFile(rel) {
  let source = await fsp.readFile(path.join(root,rel),'utf8');
  if (rel === 'src/walk.js') {
    source = change(source, '  const navigation=makeNavigator(world)', '  return {scene,sky,ambient,sun};\n  const navigation=makeNavigator(world)');
    const match=source.match(/^  const compact=.*;$/m);
    if(!match)throw Error('The source resolution switch moved');
    source=change(source,match[0],'  const compact=false;');
  }
  if (rel === 'src/canopy.js') {
    const start = source.indexOf('    for(let gx=Math.floor((x-radius)/ring);');
    const end = source.indexOf('    for(const t of previous)',start);
    if (start<0||end<0) throw Error('Canopy selection changed');
    source = source.slice(0,start)+'    for(const t of data){showing.add(t);forms.get(t.key).rows.push(t)}\n'+source.slice(end);
  }
  if (rel === 'src/window-depth.js' && !coreOnly) source=require('./coverage.cjs').adaptWindowDepth(source);
  return source;
}
async function main() {
  await fsp.mkdir(path.join(out,'textures'),{recursive:true});
  const blob=await fsp.open(path.join(out,'geometry.bin'),'w');
  const server=http.createServer(async(req,res)=>{
    try {
      const url = new URL(req.url,'http://localhost');
      if(req.method==='POST'&&url.pathname==='/__geometry'){
        const parts=[];for await(const b of req)parts.push(b);
        const bytes=Buffer.concat(parts),offset=Number(url.searchParams.get('offset'));
        const result=await blob.write(bytes,0,bytes.length,offset);
        if(result.bytesWritten!==bytes.length)throw Error('Incomplete binary write');
        res.end('OK');return;
      }
      if(req.method==='POST'&&url.pathname==='/__texture'){
        const name=url.searchParams.get('name');
        if(!/^[a-z0-9_.-]+$/i.test(name))throw Error('Invalid texture filename');
        const parts=[];for await(const b of req)parts.push(b);
        await fsp.writeFile(path.join(out,'textures',name),Buffer.concat(parts));
        res.end('OK');return;
      }
      if(req.method==='POST'&&url.pathname==='/__manifest'){
        const parts=[];for await(const b of req)parts.push(b);
        const file=url.searchParams.get('core')==='1'?'scene-base.json':'scene.json';
        const manifest=JSON.parse(Buffer.concat(parts).toString('utf8'));
        manifest.revision=revision;
        await fsp.writeFile(path.join(out,file+'.part'), JSON.stringify(manifest)+'\n');
        await fsp.rename(path.join(out,file+'.part'),path.join(out,file));
        console.log(file,manifest.stats);res.end('OK');return;
      }
      if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return}
      if(url.pathname==='/__capture'){
        res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><main></main>');return;
      }
      const rel=decodeURIComponent(url.pathname.slice(1)),file=path.resolve(root,rel);
      if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
      if(!fs.existsSync(file)){res.writeHead(404);res.end();return}
      res.setHeader('content-type',types[path.extname(rel)]||'application/octet-stream');
      if(['src/walk.js','src/window-depth.js','src/canopy.js'].includes(rel))res.end(await sourceFile(rel));
      else fs.createReadStream(file).pipe(res);
    } catch(e){console.error(e);res.writeHead(500);res.end(String(e))}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
      args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--js-flags=--max-old-space-size=6144']});
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.on('pageerror',e=>console.error('Browser error',e));page.on('console',m=>{if(m.type()!=='debug')console.log(m.text())});
    page.on('requestfailed',r=>console.error('Request failed',r.url(),r.failure()));
    await page.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{get:()=>16}));
    await page.goto('http://127.0.0.1:'+server.address().port+'/__capture');
    await page.evaluate(async(coreOnly)=>{
      const {capture}=await import('/tools/map-port/scene-capture.js');
      return capture(coreOnly);
    },coreOnly);
  } finally {await browser?.close();await blob.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
