// The House meshes use survey-space vertex positions and an identity transform.
// Keep the full vertex buffers for foot and web collision. A compact index
// selects the masonry, silhouette and larger painted details at street distance.
const scenes = new WeakMap();

export function registerHouseDetail(T, scene, mesh, fineRanges, nearCount) {
  const full = mesh.geometry, vertexCount = full.attributes.position.count;
  const fineCount = fineRanges.reduce((sum,range) => sum + range[1], 0);
  const Index = vertexCount > 65535 ? Uint32Array : Uint16Array;
  const indices = new Index(vertexCount - fineCount);
  let previous = 0, offset = 0;
  for (const [start,count] of fineRanges) {
    while (previous < start) indices[offset++] = previous++;
    previous += count;
  }
  while (previous < vertexCount) indices[offset++] = previous++;
  const far = new T.BufferGeometry();
  for (const [name,attribute] of Object.entries(full.attributes)) far.setAttribute(name,attribute);
  far.setIndex(new T.BufferAttribute(indices,1));
  far.boundingSphere = full.boundingSphere;
  full.setDrawRange(0,nearCount);
  mesh.userData.collisionGeometry = full;

  let entries = scenes.get(scene);
  if (!entries) {
    entries = [];
    scenes.set(scene,entries);
    scene.userData.updateHouseDetail = (x,y,z,compact) => {
      // Measure from the nearest edge of the batch. A long elevation keeps
      // its full near-side detail even when its centre is farther away.
      for (const entry of entries) {
        const {center,radius} = entry.full.boundingSphere;
        const distance = radius + (compact ? 150 : 205) + (entry.distant ? 0 : 14);
        const distant = (x-center.x)**2 + (y-center.y)**2 + (z-center.z)**2 > distance**2;
        if (distant === entry.distant) continue;
        entry.mesh.geometry = distant ? entry.far : entry.full;
        entry.distant = distant;
      }
    };
  }
  entries.push({mesh,full,far,distant:false});
}
