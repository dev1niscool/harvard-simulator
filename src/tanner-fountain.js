// Positions and plan silhouettes traced from the Cambridge Historical Commission's
// Tanner Fountain site plan, registered against four municipal trees and the
// 2025 MassGIS spring orthophoto. OSM way 936540252 supplies the local origin.
// Columns: east/south offset (m), long/short diameter (cm), rotation (degrees).
const origin = [51.6, -554.22];
const stones = [
  [-0.09,-8.5,106,83,10], [1.75,-8.3,100,90,152], [-1.75,-8.27,112,90,13], [-3.44,-7.8,112,90,17],
  [3.51,-7.63,109,84,163], [0.79,-7.59,89,85,101], [-0.63,-7.45,112,90,126], [-5.12,-6.99,112,89,58],
  [2.1,-6.96,112,83,63], [-1.94,-6.84,112,90,43], [4.89,-6.83,111,86,142], [-3.46,-6.6,112,90,30],
  [0.35,-6.29,112,90,34], [3.2,-6.1,111,80,76], [-0.99,-6.09,104,82,47], [-6.32,-6.08,112,90,29],
  [6.27,-5.74,112,90,141], [-4.99,-5.64,112,84,68], [-2.71,-5.47,111,87,55], [4.54,-5.44,112,84,22],
  [1.2,-5.37,112,90,57], [-4.03,-5.05,107,90,18], [-1.5,-4.93,112,80,62], [2.28,-4.91,112,88,98],
  [-6.1,-4.82,112,90,85], [-0.19,-4.78,112,90,57], [-7.66,-4.61,112,78,81], [7.39,-4.47,112,90,154],
  [6.01,-4.29,112,85,131], [4.56,-4.1,109,90,56], [0.95,-4.04,112,90,60], [-5.23,-3.94,112,88,80],
  [3.19,-3.75,110,85,74], [-4.12,-3.68,109,84,12], [-6.93,-3.58,112,85,22], [1.94,-3.49,91,83,9],
  [-1.33,-3.1,98,90,111], [-8.53,-3.06,100,83,60], [8.09,-3.06,112,88,101], [-0.11,-3.01,112,90,133],
  [-2.67,-2.93,112,90,66], [5.4,-2.92,105,83,159], [6.83,-2.69,111,79,132], [-6.39,-2.55,112,90,56],
  [3.97,-2.47,112,78,49], [-5.05,-2.42,108,89,176], [-3.72,-2.28,112,90,106], [-7.88,-2.05,91,71,58],
  [1.42,-2.03,112,86,95], [-1.67,-1.98,112,90,96], [2.52,-1.8,112,80,63], [-0.0,-1.73,112,90,79],
  [4.87,-1.64,112,90,30], [6.2,-1.57,98,90,0], [-9.01,-1.3,97,84,77], [8.63,-1.25,112,88,76],
  [-5.6,-1.24,112,90,42], [-3.12,-1.15,111,90,60], [-6.88,-1.13,92,87,17], [-0.95,-0.99,112,90,72],
  [-4.31,-0.98,112,90,110], [7.37,-0.88,112,74,82], [-2.18,-0.66,112,90,13], [1.94,-0.62,109,84,14],
  [3.33,-0.57,112,83,49], [-8.0,-0.49,102,81,142], [0.45,-0.42,69,52,151], [4.57,-0.07,101,78,159],
  [-5.6,0.06,107,87,132], [6.17,0.08,108,86,155], [-9.27,0.14,96,81,135], [-3.43,0.38,100,90,19],
  [-6.7,0.44,95,90,69], [8.73,0.63,112,90,70], [-1.54,0.65,110,90,15], [1.2,0.71,107,74,175],
  [-0.21,0.75,107,80,72], [-4.61,0.77,93,80,62], [7.27,0.79,109,78,97], [2.88,0.85,111,75,24],
  [-7.97,0.92,100,87,48], [4.21,1.13,98,87,12], [5.58,1.56,112,84,35], [-6.31,1.65,100,90,50],
  [-2.6,1.68,109,80,100], [-9.18,1.8,112,85,74], [-3.84,1.97,99,90,119], [-5.0,1.98,99,75,150],
  [0.23,1.99,96,90,106], [1.77,2.0,105,90,41], [-1.43,2.08,109,84,55], [6.77,2.14,112,85,52],
  [-7.53,2.35,112,84,73], [2.93,2.36,110,85,35], [8.66,2.41,112,90,71], [4.13,2.53,112,84,47],
  [-5.8,2.87,112,85,45], [-3.2,2.94,99,85,34], [-0.75,3.07,94,86,58], [5.69,3.14,112,90,132],
  [7.42,3.18,112,86,24], [-4.45,3.34,102,90,136], [-2.03,3.34,98,77,44], [-8.73,3.41,100,90,60],
  [2.49,3.51,104,82,8], [1.34,3.52,105,90,91], [4.21,3.82,104,90,177], [-6.91,3.85,108,88,19],
  [-0.05,3.96,111,87,63], [-2.84,4.16,104,82,18], [-5.19,4.19,106,90,25], [8.07,4.22,112,90,79],
  [-1.3,4.36,98,83,51], [5.43,4.39,112,90,178], [6.76,4.68,109,90,62], [2.81,4.71,100,88,7],
  [-4.01,4.77,110,86,92], [-8.11,4.8,111,88,76], [1.18,4.9,107,78,80], [-6.39,5.14,106,80,13],
  [-0.31,5.25,98,86,19], [3.97,5.37,105,77,116], [-2.43,5.45,110,90,100], [5.51,5.57,112,90,172],
  [-5.15,5.64,112,72,49], [7.2,5.77,112,89,65], [2.65,5.94,112,90,128], [-3.7,6.08,102,87,94],
  [-1.34,6.28,102,76,115], [0.11,6.42,105,76,65], [-6.94,6.46,109,90,117], [1.33,6.51,112,86,95],
  [4.51,6.55,112,86,124], [-4.77,6.78,100,79,41], [-2.48,6.84,108,74,117], [6.08,6.89,112,90,70],
  [3.28,7.03,107,89,87], [-0.8,7.46,109,79,28], [-5.82,7.58,109,88,96], [-3.68,7.61,105,90,68],
  [0.86,7.85,110,90,87], [4.97,7.86,112,90,6], [2.35,7.99,98,89,149], [-2.07,8.09,99,86,27],
  [-4.66,8.36,106,90,113], [-0.51,8.55,103,82,62], [3.7,8.68,110,83,34], [-3.03,9.1,112,88,6],
  [1.97,9.24,112,90,162], [0.27,9.48,112,88,36], [-1.51,9.53,105,80,3],
];

function graniteTexture(T) {
  const size = 128, pixels = new Uint8Array(size * size * 4);
  let state = 419;
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const grain = state / 4294967296;
      const vein = Math.sin(6.283 * (x + z * 2) / size + Math.sin(6.283 * z / size));
      const stone = 213 + 12 * vein + 21 * grain - (grain < .1 ? 45 : 0);
      const index = 4 * (size * z + x);
      pixels.set([stone, stone - 3, stone - 6, 255], index);
    }
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function fieldstone(T, variant) {
  const geometry = new T.SphereGeometry(1, 16, 10);
  const shoulders = [.72, .9, .61, .81];
  const points = geometry.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const broad = .12 * Math.sin(x * 3.7 + z * 2.1 + variant) + .06 * Math.cos(z * 3.5 - y * 2.4 + variant * 1.8);
    const squared = n => Math.sign(n) * Math.abs(n) ** .73;
    // Glacial fieldstones in the photographs include slanted fracture planes
    // and asymmetric shoulders, with a worn transition at the edge of each face.
    const roundTop = squared(y) * (.98 + broad) + .07 * x;
    const flatTop = shoulders[variant] + .16 * x - .09 * z + .035 * Math.sin(4 * z + variant);
    const top = Math.min(roundTop,flatTop) - .04 * Math.exp(-7 * Math.abs(roundTop-flatTop));
    const left = Math.max(squared(x) * (1 + broad), -.86 - .21 * z + .06 * y);
    points.setXYZ(i, left + .11 * y, top, squared(z) * (1 - broad * .7) + .06 * x);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function addStones(T, group) {
  const texture = graniteTexture(T), transform = new T.Object3D();
  const palette = [0x94999a, 0x6e7370, 0x9d8977, 0xada497, 0x838586, 0x9b9286, 0x7c756f];
  const damp = new T.Color(), tint = new T.Color();
  const material = new T.MeshStandardMaterial({map:texture, roughness:.57, metalness:.035});
  const variants = 4;
  for (let variant = 0; variant < variants; variant++) {
    const mesh = new T.InstancedMesh(fieldstone(T, variant), material, Math.ceil((stones.length - variant) / variants));
    mesh.name = 'Tanner granite fieldstones ' + (variant + 1);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.noPlayerCollision = true;
    let instance = 0;
    for (let i = variant; i < stones.length; i += variants) {
      const [x, z, length, width, heading] = stones[i];
      const wetness = T.MathUtils.clamp(1 - (Math.hypot(x, z) - 2.2) / 4, 0, 1);
      const height = (.37 + length * .0019) * (.89 + .24 * Math.sin(i * 67.7));
      transform.position.set(x, .085 + height * .1, z);
      transform.rotation.set(.065 * Math.sin(i * 1.78), heading * Math.PI / 180, .09 * Math.cos(i * 3.47));
      transform.scale.set(length / 200, height, width / 200);
      transform.updateMatrix();
      mesh.setMatrixAt(instance, transform.matrix);
      tint.setHex(palette[(i * 19 + Math.floor(i / 5)) % palette.length]);
      damp.copy(tint).multiplyScalar(.47);
      mesh.setColorAt(instance, tint.lerp(damp, wetness));
      instance++;
    }
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}

function wetPaving(T) {
  const geometry = new T.PlaneGeometry(10.8, 10.8);
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2,
    vertexShader:`varying vec2 groundUv;
      void main(){ groundUv=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 groundUv;
      void main(){
        float r=length(groundUv);
        float edge=.025*sin(groundUv.y*45.)+.017*sin(groundUv.x*58.);
        float wet=(1.-smoothstep(.25,.49,r+edge))*.37;
        gl_FragColor=vec4(.055,.067,.069,wet);
        #include <colorspace_fragment>
      }`
  });
  const mark = new T.Mesh(geometry, material);
  mark.name = 'Tanner darkened wet paving';
  mark.position.set(-.19,.107,.52);
  mark.rotation.x = -Math.PI / 2;
  mark.userData.noPlayerCollision = true;
  return mark;
}

function fountainMist(T) {
  // The 32 nozzles emit a low veil through the center. Their exact individual
  // positions are undocumented here; this continuous spray field renders the effect.
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
  const count = 86, emissions = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996, radius = 3.7 * Math.sqrt((i + .5) / count);
    emissions.set([radius * Math.cos(angle), radius * Math.sin(angle), (i * .61803) % 1, .8 + .25 * Math.sin(i * 7.83)], i * 4);
  }
  geometry.setAttribute('emission', new T.InstancedBufferAttribute(emissions, 4));
  geometry.instanceCount = count;
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0,.5,0), 6);
  const material = new T.ShaderMaterial({
    uniforms:{seconds:{value:0}, brightness:{value:1}},
    transparent:true, depthWrite:false,
    vertexShader:`attribute vec4 emission; uniform float seconds; varying vec2 vaporUv; varying float density;
      void main(){
        float t=fract(seconds*(.27+emission.w*.1)+emission.z);
        vec3 center=vec3(emission.x+.48*t, .17+.58*t, emission.y+.15*sin(6.283*t+emission.z*17.));
        vec4 mv=modelViewMatrix*vec4(center,1.);
        mv.xy+=position.xy*vec2(1.15+1.15*t,.55+.55*t)*emission.w;
        vaporUv=uv*2.-1.; density=sin(t*3.14159);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`varying vec2 vaporUv; varying float density; uniform float brightness;
      void main(){
        float a=1.-dot(vaporUv,vaporUv);
        if(a<=0.)discard;
        gl_FragColor=vec4(vec3(.72,.78,.79)*brightness, a*a*density*.17);
        #include <colorspace_fragment>
      }`
  });
  const mist = new T.Mesh(geometry, material);
  mist.name = 'Tanner Fountain low water mist';
  mist.position.set(-.19,.09,.52);
  mist.userData.noPlayerCollision = true;
  mist.renderOrder = 2;
  return mist;
}

export function addTannerFountain(T, scene) {
  const fountain = new T.Group();
  fountain.name = 'Tanner Fountain';
  fountain.position.set(origin[0],0,origin[1]);
  addStones(T, fountain);
  fountain.add(wetPaving(T));
  const mist = fountainMist(T);
  fountain.add(mist);
  scene.add(fountain);
  let previous = -Infinity;
  return (time,x,z) => {
    const near = (x - origin[0]) ** 2 + (z - origin[1]) ** 2 < 52 ** 2;
    if (!near) {
      const changed = mist.visible;
      mist.visible = false;
      return changed;
    }
    if (mist.visible && time - previous < 80) return false;
    mist.visible = true;
    mist.material.uniforms.seconds.value = time / 1000 % 720;
    mist.material.uniforms.brightness.value = scene.userData.dusk ? .42 : 1;
    previous = time;
    return true;
  };
}
