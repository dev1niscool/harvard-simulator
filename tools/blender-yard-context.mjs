// Export the modeled underground library, plus gate stations, without a browser.
import * as THREE from '../vendor/three.module.min.js';
import {addPusey} from '../src/pusey.js';
import {perimeterSections} from '../src/yard-perimeter-data.js';

const scene = new THREE.Scene();
addPusey(THREE, scene);
scene.updateMatrixWorld(true);
const context = [];
for (const group of scene.children) {
  const vertices = [], indices = [];
  group.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry, positions = geometry.attributes.position;
    const corners = geometry.index?.array ?? Array.from({length:positions.count}, (_,i) => i);
    const instance = new THREE.Matrix4(), transform = new THREE.Matrix4(), point = new THREE.Vector3();
    const count = mesh.isInstancedMesh ? mesh.count : 1;
    for (let k = 0; k < count; k++) {
      if (mesh.isInstancedMesh) mesh.getMatrixAt(k, instance);
      transform.multiplyMatrices(mesh.matrixWorld, instance);
      const start = vertices.length / 3;
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(transform);
        vertices.push(...point.toArray().map(x => +x.toFixed(4)));
      }
      for (const i of corners) indices.push(start + i);
    }
  });
  context.push({name:group.name, vertices, indices});
}
console.log(JSON.stringify({pusey:context, perimeterSections,
  johnston:{name:'Johnston Gate', x:-122.36, z:-408.85}
}));
