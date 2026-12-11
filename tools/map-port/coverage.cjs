// The website builds physical window recesses only near the visitor. For an
// offline scene, use the same builder, camera-independent, one building at a
// time. Only the export server serves this variant of window-depth.js.
function replaceOnce(source, original, replacement) {
  if (source.indexOf(original) < 0 || source.indexOf(original) !== source.lastIndexOf(original)) {
    throw new Error('Window port needs review. Expected one occurrence of ' + original);
  }
  return source.replace(original, replacement);
}

function adaptWindowDepth(source) {
  source = "import {indexWindowSurfaces} from '../tools/map-port/window-surfaces.js';\n" + source;
  source = replaceOnce(source, 'function candidates(face,x,y,z){',
    'function candidates(face,x,y,z,wholeFace=false){');
  source = replaceOnce(source, 'if(distance>(radius+12)**2||mid[1]<.7)return',
    'if((!wholeFace&&distance>(radius+12)**2)||mid[1]<.7)return');
  source = replaceOnce(source, 'return found.sort((a,b)=>a.distance-b.distance).slice(0,windowBudget)',
    'return wholeFace?found:found.sort((a,b)=>a.distance-b.distance).slice(0,windowBudget)');
  const insertion = '  return {supports,source,ready,explicit,material}';
  const body = `
  scene.userData.exportWindows = function* (stats) {
    if(!installed)throw Error('Build campus before capturing windows.');
    const byBuilding=new Map();
    for(const face of faces){
      if(!face.layout&&!face.explicit.length)continue;
      if(stats.enabledBuildings && !stats.enabledBuildings.has(face.id))continue;
      let batch=byBuilding.get(face.id);
      if(!batch)byBuilding.set(face.id,batch=[]);
      batch.push(face);
    }
    Object.assign(stats,{buildings:0,faces:0,windows:0,sourceTriangles:0});
    for(const [id,batch] of byBuilding){
      const group=new T.Group();
      group.name='Window reveals • '+id;
      const surfaces=new Map();
      let windowCount=0;
      for(const face of batch){
        const windows=candidates(face,0,0,0,true);
        if(!windows.length)continue;
        windowCount+=windows.length;
        stats.faces++;
        for(const tri of face.tris)write(face.mesh,tri.off,true);
        for(const w of windows)for(const r of w.item?.backup||[])write(r.bucket.finalMesh,r.off,true);
        if(stats.countOnly)continue;
        const entry=build(face,windows);
        for(const mesh of entry.group.children){
          const mat=mesh.material;
          let batch=surfaces.get(mat);
          if(!batch)surfaces.set(mat,batch=[]);
          batch.push(mesh.geometry);
          stats.sourceTriangles+=mesh.geometry.attributes.position.count/3;
        }
      }
      if(!windowCount)continue;
      stats.buildings++;
      stats.windows+=windowCount;
      if(stats.countOnly)continue;
      for(const [mat,parts] of surfaces){
        const geo=indexWindowSurfaces(T,parts);
        const mesh=new T.Mesh(geo,mat);
        mesh.name=mat===glints?'Glass':mat===warm?'Warm room details':mat===rooms||mat===litRooms?'Photographed rooms':
          mat===plain?'Sashes, jambs and room fittings':'Masonry around apertures';
        group.add(mesh);
      }
      yield group;
    }
  };
`;
  return replaceOnce(source, insertion, body + insertion);
}

module.exports = {adaptWindowDepth};
