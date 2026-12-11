// The interchange format keeps source Three.js local geometry, global object
// matrices, and instance-local transforms separate. Binary offsets are bytes.
import * as T from '../../vendor/three.module.min.js';
import {createWalk} from '../../src/walk.js';
import {bakeGroundCutouts,bakeWetPaving} from './surface-capture.js';

async function post(endpoint, bytes){
  const result=await fetch(endpoint,{method:'POST',body:bytes});
  if(!result.ok)throw Error(await result.text());
}
class BinaryWriter {
  offset=0; start=0; parts=[];
  append(array,itemSize,type='f32'){
    const view=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
    const field={offset:this.offset,count:array.length/itemSize,itemSize,type};
    this.parts.push(view);this.offset+=view.byteLength;return field;
  }
  async flush(force=false){
    if(!this.parts.length||(!force&&this.offset-this.start<4*1024*1024))return;
    await post('/__geometry?offset='+this.start,new Blob(this.parts));
    this.start=this.offset;this.parts=[];
  }
  attr(attribute, length=attribute.count){
    const n=attribute.itemSize, source=attribute.array;
    if(!attribute.isInterleavedBufferAttribute&&!attribute.normalized&&source instanceof Float32Array)
      return this.append(source.subarray(0,length*n),n);
    const data=new Float32Array(length*n);
    for(let i=0;i<length;i++)for(let j=0;j<n;j++)data[i*n+j]=attribute.getComponent(i,j);
    return this.append(data,n);
  }
}
function faceIndices(g,honorMask){
  const index=g.getIndex(),mask=honorMask?g.getAttribute('campusCover'):null;
  const full=index?.count??g.attributes.position.count;
  const start=g.drawRange.start,end=Math.min(full,start+g.drawRange.count);
  if(!mask&&!index&&start===0&&end===full)return {values:null,groups:g.groups};
  const source=index?.array,ids=[],survived=new Map();let group=0;
  for(let i=start;i+2<end;i+=3){
    const a=source?source[i]:i,b=source?source[i+1]:i+1,c=source?source[i+2]:i+2;
    if(mask&&(mask.getX(a)||mask.getX(b)||mask.getX(c)))continue;
    if(g.groups.length){
      while(group+1<g.groups.length && i>=g.groups[group+1].start)group++;
      const rec=survived.get(group)||{start:ids.length,count:0,materialIndex:g.groups[group].materialIndex};
      rec.count+=3;survived.set(group,rec);
    }
    ids.push(a,b,c);
  }
  return {values:Uint32Array.from(ids),groups:[...survived.values()]};
}
function labelPath(o){
  const names=[];
  while(o&&!o.isScene){
    names.unshift(o.name||o.type+' '+(o.parent?.children.indexOf(o)??0));o=o.parent;
  }
  return names.join('/');
}
export async function capture(coreOnly){
  T.Cache.enabled=true;
  const failed=[];
  T.DefaultLoadingManager.onError=url=>failed.push(url);
  const world=await fetch('/assets/world.json').then(r=>r.json());
  let lastStatus='';
  const {scene,sky,ambient,sun}=await createWalk(document.querySelector('main'),world,[],()=>{},p=>{if(p!==lastStatus)console.log(p);lastStatus=p});
  scene.userData.updateCanopy(0,1.76,0,false,false);
  const extras={worldBounds:world.meta.bounds,coordinates:world.meta.origin||{longitude:-71.117,latitude:42.371},
    cameras:[],lights:[],sourceTreeRecords:world.trees.length,skirtsExtendTo:4600,
    runtimeEffects:['Daylight snapshot. HUD, avatars, pedestrians, moving mist, wind, time-of-day lighting and distant billboard substitutes are excluded.'],
    skipped:[]};
  {
    const {appendAnnenbergRoom}=await import('./annenberg.js');
    const manager=T.DefaultLoadingManager;
    manager.itemStart('capture-dining-room');
    const texturesReady=new Promise(resolve=>{manager.onLoad=resolve});
    const additions=appendAnnenbergRoom(T,scene);
    manager.itemEnd('capture-dining-room');await texturesReady;
    extras.annenberg=additions.room;
    extras.cameras.push(...additions.cameras);extras.lights.push(...(additions.lights||[]));
  }
  const {bakeCampusLines}=await import('./line-capture.js');
  extras.cordSegments=bakeCampusLines(T,scene);
  scene.updateMatrixWorld(true);
  bakeGroundCutouts(T,scene);
  const wet=scene.getObjectByName('Tanner darkened wet paving');if(wet)bakeWetPaving(T,wet);
  const w=new BinaryWriter(), geometries=[],materials=[],objects=[];
  const matIds=new Map(),geoIds=new Map(),imgIds=new Map(),textures=new Map();
  const maskable=new Map();
  async function tex(t){
    if(!t)return null;
    if(textures.has(t))return textures.get(t);
    const im=t.image,src=im?.currentSrc||im?.src;
    if(!im)throw Error('Unloaded texture '+(t.name||t.id));
    const key=src||im;
    if(!imgIds.has(key)){
      let file,bytes;
      if(typeof src==='string' && src.startsWith(location.origin+'/')){
        const source=new URL(src),tail=decodeURIComponent(source.pathname.split('/').pop()).replace(/[^a-z0-9_.-]/gi,'-');
        file=String(imgIds.size).padStart(4,'0')+'-'+tail;
        const response=await fetch(src);if(!response.ok)throw Error('Image unavailable: '+src);bytes=await response.blob();
      }else{
        file=String(imgIds.size).padStart(4,'0')+'-canvas.png';
        const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
        const ctx=canvas.getContext('2d');
        if(im.data&&ArrayBuffer.isView(im.data)){
          const channels=im.data.length/(im.width*im.height);
          if(!(im.data instanceof Uint8Array || im.data instanceof Uint8ClampedArray))throw Error('Unsupported data texture '+t.type);
          const pixels=ctx.createImageData(im.width,im.height);
          for(let i=0;i<im.width*im.height;i++){
            const j=i*channels,k=i*4;
            pixels.data[k]=im.data[j];pixels.data[k+1]=channels>1?im.data[j+1]:im.data[j];
            pixels.data[k+2]=channels>2?im.data[j+2]:im.data[j];pixels.data[k+3]=channels===4?im.data[j+3]:255;
          }
          ctx.putImageData(pixels,0,0);
        }else ctx.drawImage(im,0,0);
        bytes=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      }
      await post('/__texture?name='+encodeURIComponent(file),bytes);
      imgIds.set(key,{file:'textures/'+file,width:im.width,height:im.height,source:src?.startsWith(location.origin)?new URL(src).pathname.slice(1):'generated'});
    }
    const desc={...imgIds.get(key),repeat:t.repeat.toArray(),offset:t.offset.toArray(),rotation:t.rotation,
      center:t.center.toArray(),flipY:t.flipY,wrapS:t.wrapS,wrapT:t.wrapT,colorSpace:t.colorSpace,channel:t.channel||0};
    textures.set(t,desc);return desc;
  }
  async function material(m,fallback){
    if(matIds.has(m))return matIds.get(m);
    const id=materials.length;matIds.set(m,id);
    const d={name:m.name||m.map?.image?.currentSrc?.split('/').pop()||fallback,type:m.type,color:m.color?.toArray()||[1,1,1],
      opacity:m.opacity,alphaTest:m.alphaTest,transparent:m.transparent,side:m.side,roughness:m.roughness??.82,
      metalness:m.metalness??0,emissive:m.emissive?.toArray()||[0,0,0],emissiveIntensity:m.emissiveIntensity??1,
      vertexColors:m.vertexColors,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,
      polygonOffsetUnits:m.polygonOffsetUnits,depthWrite:m.depthWrite,photoGlazing:m.userData.photoGlazing||null};
    for(const key of ['map','bumpMap','normalMap','emissiveMap','alphaMap','aoMap','roughnessMap','metalnessMap']){
      if(m[key])d[key]=await tex(m[key]);
    }
    if(m.bumpMap)d.bumpScale=m.bumpScale;
    if(m.normalMap)d.normalScale=m.normalScale.toArray();
    materials.push(d);return id;
  }
  function geometry(g,name,remember){
    if(geoIds.has(g))return geoIds.get(g);
    const id=geometries.length,desc={name:g.name||name};
    if(remember){geoIds.set(g,id);maskable.set(g,id)}
    for(const key of ['position','normal','uv','uv1','color','stemAxis'])if(g.attributes[key])desc[key]=w.attr(g.attributes[key]);
    const indices=faceIndices(g,false);
    if(indices.values)desc.index=w.append(indices.values,1,'u32');
    desc.groups=indices.groups;
    geometries.push(desc);return id;
  }
  const lodExcluded=new Set();
  scene.traverse(o=>{if(o.isLOD)for(const level of o.levels.slice(1))lodExcluded.add(level.object)});
  async function mesh(o,p,remember=true){
    if(!o.geometry.getAttribute('position')||o.material?.visible===false||(o.isInstancedMesh&&!o.count))return;
    const rec={name:o.name||p.split('/').at(-1),path:p,geometry:geometry(o.geometry,p.split('/').at(-1),remember),
      materials:[],matrix:o.matrixWorld.toArray(),castShadow:o.castShadow,receiveShadow:o.receiveShadow,renderOrder:o.renderOrder};
    for(const m of Array.isArray(o.material)?o.material:[o.material])rec.materials.push(await material(m,rec.name));
    if(o.isInstancedMesh){
      rec.instances={matrices:w.attr(o.instanceMatrix,o.count)};
      if(o.instanceColor)rec.instances.colors=w.attr(o.instanceColor,o.count);
      const stems=o.geometry.getAttribute('stemScale');
      if(stems)rec.instances.stemScale=w.attr(stems,o.count);
    }
    objects.push(rec);await w.flush();
  }
  const skippedNames=new Set();
  const baseMeshes=[];
  const mist=scene.getObjectByName('Tanner Fountain low water mist');
  // Cache the identities; a full object-name search per mesh is quadratic here.
  const recognizedHidden=(o)=>{for(let p=o;p;p=p.parent)if(!p.visible||lodExcluded.has(p)||p.name==='Distant Cambridge tree crowns')return true;return false};
  scene.traverse(o=>{
    if(!o.isMesh)return;
    if(o===sky||o===mist||recognizedHidden(o)){
      skippedNames.add(o===sky?'Camera sky dome (recorded as sky)':o.name||o.parent?.name||'Invisible helper');return;
    }
    baseMeshes.push(o);
  });
  extras.skipped=[...skippedNames];
  extras.sky={map:await tex(sky.material.uniforms.clouds.value),azimuth:sky.material.uniforms.azimuth.value,
    sunHeight:sky.material.uniforms.sunHeight.value,sunDirection:[-100,185,115],sunColor:sun.color.toArray(),sunEnergy:sun.intensity,
    skyColor:ambient.color.toArray(),groundColor:ambient.groundColor.toArray(),hemisphereEnergy:ambient.intensity};
  for(const o of baseMeshes)await mesh(o,labelPath(o));
  extras.treeCount=objects.filter(o=>o.name.startsWith('Nearby ')&&o.name.endsWith(' foliage')).reduce((n,o)=>n+o.instances.matrices.count,0);
  async function manifest(core){
    await w.flush(true);
    const triangles=o=>{const g=geometries[o.geometry];return (g.index||g.position).count/3};
    const stats={objects:objects.length,geometries:geometries.length,materials:materials.length,images:imgIds.size,
      trees:extras.treeCount,triangles:objects.reduce((n,o)=>n+triangles(o)*(o.instances?.matrices.count||1),0),binaryBytes:w.offset};
    await post('/__manifest?core='+(core?'1':'0'),JSON.stringify({version:1,units:'meter',axis:'Y_UP_RIGHT_HANDED',binary:'geometry.bin',geometries,materials,objects,extras,stats}));
  }
  if(failed.length)throw Error('Required textures failed: '+failed.join(', '));
  await manifest(true);
  if(coreOnly)return;
  const stats={};extras.windowDetail=stats;
  let groups=0;
  for(const group of scene.userData.exportWindows(stats)){
    group.updateMatrixWorld(true);const leaves=[];
    group.traverse(o=>{if(o.isMesh)leaves.push(o)});
    for(const o of leaves)await mesh(o,'Near architectural window depth/'+labelPath(o),false);
    if(++groups%200===0)console.log('Detailed facade batches',groups,'geometry MiB',Math.round(w.offset/1048576));
  }
  for(const [g,id] of maskable){
    if(!g.getAttribute('campusCover'))continue;
    const f=faceIndices(g,true);
    geometries[id].index=w.append(f.values,1,'u32');geometries[id].groups=f.groups;await w.flush();
  }
  await manifest(false);
}
