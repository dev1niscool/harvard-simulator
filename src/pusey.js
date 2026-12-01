import {addPuseyCourt,inPuseyCourt,courtFloor,courtGroundClip} from './pusey-court.js';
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
  if(inPuseyCourt(x,z))return courtFloor;
  if (Math.abs(x - originX) > 10 || Math.abs(z - originZ) > 10) return 0;
  const [u, v] = localCoordinates(x, z);
  if (u < stairStart || u >= 0 || Math.abs(v) > halfWidth) return 0;
  return -Math.min(steps, Math.floor((u - stairStart) / tread) + 1) * rise;
}

export function puseyOpen(x, z) {
  if(inPuseyCourt(x,z))return false;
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
        if (p.x > ${stairStart.toFixed(3)} && p.x < 0.01 && abs(p.y) < ${halfWidth.toFixed(3)}) discard;
        ${courtGroundClip}`
      );
    };
    material.needsUpdate = true;
  });
}

export function addPusey(THREE, scene) {
  openGround(scene);
  addPuseyCourt(THREE,scene);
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
  const posterA=new THREE.MeshLambertMaterial({color:0xffffff});
  const posterB=new THREE.MeshLambertMaterial({color:0xffffff});
  if (typeof document !== 'undefined') {
    const loader = new THREE.TextureLoader();
    function surfaceTexture(file, repeatX=1, repeatY=1) {
      const map = loader.load(new URL('../assets/' + file + '.webp', import.meta.url).href);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeatX, repeatY);map.anisotropy=4;
      return map;
    }
    stone.color.set(0xffffff);stone.map=surfaceTexture('eastern-yard/pusey-granite',2,1);
    treadStone.map=surfaceTexture('environment/sidewalk',.35,1.7);
    brick.color.set(0xaaa39a);brick.map=surfaceTexture('eastern-yard/pusey-brick-paving',2.3,2.4);
    glass.color.set(0xcfcfc3);glass.map=surfaceTexture('eastern-yard/pusey-glass');
    posterA.map=surfaceTexture('eastern-yard/pusey-lives');
    posterB.map=surfaceTexture('eastern-yard/pusey-exhibit');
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
  // A real reveal runs from the face of the granite portal to the glass.
  // The stair landing meets the sill underneath the central two door leaves.
  const recess=.39,bay=width/7,head=.085,sill=-depth+.034;
  block(treadStone,recess/2,-depth-.04,0,recess+.20,.09,width);
  for(const side of [-1,1])block(stone,recess/2,-.90,side*(halfWidth+.08),recess+.24,2.30,.21);
  block(frames,recess,head-.06,0,.14,.15,width+.12);
  block(frames,recess,sill+.015,0,.14,.06,width+.12);
  for(let i=0;i<=7;i++)block(frames,recess,(head+sill)/2,-halfWidth+i*bay,.12,head-sill,.054);
  for(let i=0;i<7;i++){
    const z=-halfWidth+(i+.5)*bay;
    block(glass,recess+.075,(sill+head)/2,z,.034,head-sill-.09,bay-.061);
    if(i===1||i===2){
      block(frames,recess-.015,-.31,z,.10,.052,bay);
      block(frames,recess-.015,sill+.12,z,.10,.105,bay);
      block(metal,recess-.105,-1.06,z+(i===1?.43:-.43),.057,.42,.043);
    }
    if(i===0||i===3){
      block(frames,recess-.03,-.72,z,.07,1.44,.94);
      block(i===0?posterA:posterB,recess-.083,-.72,z,.012,1.35,.85);
    }
  }
  block(stone,.21,.38,0,.95,.64,width+.56);
  for(const z of [-3.22,-1.72,-.22,1.28,2.78])block(frames,-.270,.38,z,.006,.61,.012);
  block(brick,-.17,-depth+.012,0,.33,.024,width-.25);
  const planterZ=halfWidth-1.07;
  block(stone,-.53,-depth+.26,planterZ,1.48,.52,2.07);
  // Three intersecting plates in Calder's The Onion. The HOLLIS side
  // photograph shows the narrow neck and lobed centre between the outer tips.
  const steel=new THREE.MeshStandardMaterial({color:0x293637,metalness:.33,roughness:.59,side:THREE.DoubleSide});
  function plate(path,z,turn,scale){
    const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(path,{depth:.026,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:1,curveSegments:12}),steel);
    mesh.name='The Onion · Alexander Calder';mesh.position.set(-.60,-depth+.52,z);
    mesh.rotation.y=turn;mesh.scale.setScalar(scale);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  const outer=new THREE.Shape();outer.moveTo(-.56,.02);
  outer.bezierCurveTo(-.68,.12,-.50,.78,-.54,1.34);outer.bezierCurveTo(-.28,1.08,-.35,.70,-.38,.45);
  outer.bezierCurveTo(-.44,.11,-.10,.14,.03,.32);outer.bezierCurveTo(.18,.53,.17,.80,.14,.99);
  outer.bezierCurveTo(.45,1.02,.40,.57,.37,.34);outer.bezierCurveTo(.33,.06,-.33,-.03,-.56,.02);outer.closePath();
  const inner=new THREE.Shape();inner.moveTo(-.41,.07);inner.bezierCurveTo(-.47,.24,-.39,.54,-.23,.69);
  inner.bezierCurveTo(-.45,.94,-.08,1.10,-.06,.86);inner.bezierCurveTo(-.04,.72,-.18,.65,-.10,.57);
  inner.bezierCurveTo(.17,.36,.11,.18,.16,.18);inner.bezierCurveTo(.33,.19,.24,.96,.56,1.39);
  inner.bezierCurveTo(.49,.98,.82,.69,.66,.31);inner.bezierCurveTo(.52,-.03,-.19,-.01,-.41,.07);inner.closePath();
  plate(outer,planterZ-.15,-1.33,1.08);plate(inner,planterZ+.05,-1.00,1.02);plate(outer,planterZ+.20,.60,.91);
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
