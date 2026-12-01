// The City models aboveground structures. The principal Pusey Library entrance
// is below grade. Its position is registered to Houghton's footprint using the
// 1976 site plan reproduced by the Cambridge Historical Commission.
const originX = 92;
const originZ = -292.6;
const angle = Math.atan2(4.2, 17.7);
const cos = Math.cos(angle);
const sin = Math.sin(angle);
const stairStart = -7.5;
const tread = 0.37;
const steps = 13;
const rise = 0.155;
const depth = steps * rise;
const halfWidth = 4.15;

function localCoordinates(x, z) {
  const dx = x - originX, dz = z - originZ;
  return [dx * cos + dz * sin, -dx * sin + dz * cos];
}

export function puseyGround(x, z) {
  if (Math.abs(x - originX) > 10 || Math.abs(z - originZ) > 10) return 0;
  const [u, v] = localCoordinates(x, z);
  if (u < stairStart || u >= 0 || Math.abs(v) > halfWidth) return 0;
  return -Math.min(steps, Math.floor((u - stairStart) / tread) + 1) * rise;
}

export function puseyOpen(x, z) {
  if (Math.abs(x - originX) > 11 || Math.abs(z - originZ) > 11) return true;
  const [u, v] = localCoordinates(x, z);
  if (u < stairStart - 0.12) return true;
  // The open end is approached from Widener. The other edges are a glazed
  // wall and two stone parapets. The landscaped top stays accessible from east.
  if (u < 0.36 && Math.abs(Math.abs(v) - halfWidth) < 0.29) return false;
  return !(u > -0.23 && u < 0.36 && Math.abs(v) < halfWidth + 0.25);
}

function openGround(scene) {
  const landscape = scene.getObjectByName('Cambridge landscape');
  if (!landscape) return;
  landscape.traverse(object => {
    if (!object.isMesh || !(object.name.startsWith('Ground · ') || object.name === 'Pavement curbs' || object.name === 'MassGIS terrain imagery')) return;
    const material = object.material;
    // Ground and paths are citywide batches. Remove just the opening from all
    // overlapping surfaces using the same coordinates as the stair collision.
    const previousCompile = material.onBeforeCompile.bind(material);
    const previousProgram = material.customProgramCacheKey();
    material.customProgramCacheKey = () => previousProgram + '/pusey-entry';
    material.onBeforeCompile = (shader, renderer) => {
      previousCompile(shader, renderer);
      shader.vertexShader = 'varying vec2 vPuseyXZ;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvPuseyXZ = (modelMatrix * vec4(position, 1.0)).xz;'
      );
      shader.fragmentShader = 'varying vec2 vPuseyXZ;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        vec2 dp = vPuseyXZ - vec2(${originX.toFixed(3)}, ${originZ.toFixed(3)});
        vec2 p = vec2(dot(dp, vec2(${cos.toFixed(7)}, ${sin.toFixed(7)})), dot(dp, vec2(${(-sin).toFixed(7)}, ${cos.toFixed(7)})));
        if (p.x > ${stairStart.toFixed(3)} && p.x < 0.01 && abs(p.y) < ${halfWidth.toFixed(3)}) discard;`
      );
    };
    material.needsUpdate = true;
  });
}

export function addPusey(THREE, scene) {
  openGround(scene);
  const group = new THREE.Group();
  group.name = 'Pusey Library · principal entrance';
  group.rotation.y = -angle;
  group.position.set(originX, 0, originZ);

  const stone = new THREE.MeshStandardMaterial({color: 0xe2c7b9, roughness: 0.94});
  const treadStone = new THREE.MeshStandardMaterial({color: 0xe9e4dc, roughness: 0.94});
  const brick = new THREE.MeshStandardMaterial({color: 0xba9d87, roughness: 0.94});
  const metal = new THREE.MeshStandardMaterial({color: 0x4a6662, metalness: 0.3, roughness: 0.55});
  const frames = new THREE.MeshStandardMaterial({color: 0x303735, roughness: 0.7});
  const glass = new THREE.MeshStandardMaterial({color: 0x9eada9, metalness: 0.18, roughness: 0.27});
  if (typeof document !== 'undefined') {
    const loader = new THREE.TextureLoader();
    function surfaceTexture(file, repeatX, repeatY) {
      const map = loader.load(new URL('../assets/environment/' + file + '.webp', import.meta.url).href);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeatX, repeatY);
      return map;
    }
    stone.map = surfaceTexture('sidewalk', 0.8, 0.65);
    treadStone.map = surfaceTexture('sidewalk', 0.35, 1.7);
    brick.map = surfaceTexture('pavers', 2, 2);
    const canvas = document.createElement('canvas');
    canvas.width = 48; canvas.height = 96;
    const context = canvas.getContext('2d');
    const sky = context.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, '#9ba9a0'); sky.addColorStop(0.42, '#7f8b78');
    sky.addColorStop(0.65, '#465345'); sky.addColorStop(1, '#303d37');
    context.fillStyle = sky;
    context.fillRect(0, 0, 48, 96);
    glass.map = new THREE.CanvasTexture(canvas);
    glass.map.colorSpace = THREE.SRGBColorSpace;
  }
  const batches = new Map();
  const box = new THREE.BoxGeometry(1, 1, 1);
  function block(material, x, y, z, width, height, length, rotation = 0) {
    const transform = new THREE.Object3D();
    transform.position.set(x, y, z);
    transform.rotation.z = rotation;
    transform.scale.set(width, height, length);
    transform.updateMatrix();
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(transform.matrix);
  }
  const width = halfWidth * 2;
  block(brick, (stairStart + 0.01) / 2, -depth - 0.075, 0, -stairStart + 0.01, 0.15, width);
  for (let i = 0; i < steps; i++) {
    const top = -(i + 1) * rise, bottom = -depth - 0.04;
    block(treadStone, stairStart + (i + 0.5) * tread, (top + bottom) / 2, 0,
      tread + 0.002, top - bottom, width);
    block(stone, stairStart + (i + 1) * tread - 0.013, top + 0.001, 0, 0.026, 0.003, width);
  }
  for (const side of [-1, 1]) {
    block(stone, stairStart / 2, (0.32 - depth) / 2, side * (halfWidth + 0.1),
      -stairStart + 0.25, depth + 0.32, 0.28);
  }
  block(frames, 0.09, -0.92, 0, 0.19, 2.24, width);
  for (let i = 0; i < 7; i++) {
    const bay = width / 7;
    block(glass, -0.025, -0.91, -halfWidth + (i + 0.5) * bay, 0.045, 2.04, bay - 0.06);
  }
  block(stone, 0.2, 0.31, 0, 0.88, 0.45, width + 0.55);
  block(frames, -0.061, -1.1, 0, 0.065, 0.045, width);
  block(metal, -0.088, -1.04, -0.32, 0.055, 0.36, 0.045);
  // A square-section patinated rail follows the stair slope. Its posts meet
  // the tread tops, including the two short extensions at each end.
  const run = steps * tread, railStart = stairStart - 0.12;
  for (const z of [-halfWidth + 0.2, 0, halfWidth - 0.2]) {
    block(metal, stairStart + run / 2, 0.83 - depth / 2, z,
      Math.hypot(run + 0.24, depth + 0.1), 0.048, 0.048, -Math.atan2(depth, run));
    for (const t of [0.04, 0.5, 0.96]) {
      const u = railStart + t * (run + 0.24), y = -Math.min(steps, Math.max(0, Math.floor((u - stairStart) / tread) + 1)) * rise;
      const railY = 0.83 - (u - stairStart) * depth / run;
      block(metal, u, (y + railY) / 2, z, 0.042, railY - y, 0.042);
    }
  }
  for (const [material, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(box, material, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = mesh.castShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  scene.add(group);
  return group;
}
