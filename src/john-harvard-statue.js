// Metres in the sculpture's frame. Positive x is the visitor's right when
// facing University Hall. Positive depth points out into the Old Yard.
const root = new URL('../assets/sculpture/', import.meta.url);
const bronze = new URL('bronze.webp', root).href;
const granite = new URL('pedestal.webp', root).href;

export const johnHarvardMesh = new URL('john-harvard.bin', root);

const swatches = {
  stone: [2, 2, 252, 252],
  lettering: [258, 2, 764, 572],
  harvard: [1, 266, 253, 348],
  emmanuel: [1, 642, 253, 348],
  leaves: [258, 591, 764, 57],
  donor: [258, 668, 764, 340]
};

function atlasUV(swatch, u, v) {
  const [x, y, width, height] = swatches[swatch];
  return [(x + u * width) / 1024, 1 - (y + (1 - v) * height) / 1024];
}

function pedestal(B, p) {
  // Successive profiles form the actual cap, leaf course, tapered pink
  // granite block, base moulding and lowest square step.
  const courses = [
    [0, 2.15, 2.43], [.16, 2.15, 2.43], [.19, 2.09, 2.37],
    [.19, 1.64, 1.89], [.42, 1.64, 1.89], [.46, 1.69, 1.94],
    [.50, 1.58, 1.83], [1.60, 1.49, 1.74], [1.615, 1.52, 1.77],
    [1.674, 1.52, 1.77], [1.69, 1.49, 1.74], [1.775, 1.46, 1.71],
    [1.814, 1.39, 1.64], [1.814, 1.29, 1.53]
  ];
  const corners = ([h, w, d]) => [
    p(-w / 2, h, d / 2), p(w / 2, h, d / 2),
    p(w / 2, h, -d / 2), p(-w / 2, h, -d / 2)
  ];
  for (let j = 1; j < courses.length; j++) {
    const low = corners(courses[j - 1]), high = corners(courses[j]);
    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4;
      let swatch = 'stone';
      if (j === 9) swatch = 'leaves';
      if (j === 7 && k === 0) swatch = 'lettering';
      if (j === 7 && k === 2) swatch = 'donor';
      const uv = [[0,0],[1,0],[1,1],[0,1]].map(([u,v]) => atlasUV(swatch,u,v));
      B.quad(granite, 0xffffff, low[k], low[next], high[next], high[k], ...uv);
    }
  }
  B.quad(granite, 0xffffff, ...corners(courses.at(-1)), ...[[0,0],[1,0],[1,1],[0,1]].map(([u,v]) => atlasUV('stone',u,v)));
  // The photographed bronze medallions stand proud of the tapered sides.
  for (const [side, swatch] of [[1, 'harvard'], [-1, 'emmanuel']]) {
    const point = (angle, radius, relief) => {
      const y = 1.105 + Math.sin(angle) * .285 * radius;
      const halfWidth = .79 - (y - .5) * .045 / 1.1;
      return p(side * (halfWidth + relief), y, -side * Math.cos(angle) * .204 * radius);
    };
    const uv = (a, r) => atlasUV(swatch, .5 + Math.cos(a)*r/2, .5 + Math.sin(a)*r/2);
    for (let i = 0; i < 40; i++) {
      const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
      B.tri(granite, 0xffffff, point(0, 0, .024), point(a, 1, .016), point(b, 1, .016), uv(0,0), uv(a,1), uv(b,1));
      B.quad('solid', 0x53483b, point(a, 1, .016), point(a, 1, .001), point(b, 1, .001), point(b, 1, .016));
    }
  }
}

export function addJohnHarvardStatue(B, f, box, buffer) {
  const p = (x, y, depth) => f.p(-x, y, depth);
  pedestal(B, p);
  box(B, f, 0, 1.814, 0, 1.294, .105, 1.54, 0x554e40);
  box(B, f, 0, 1.911, 0, 1.27, .025, 1.52, 0x665d4c);
  if (!buffer) return;

  // Three photographic elevations constrain the watertight surface of the
  // seated figure, chair, open book and polished shoe. UVs address a triangle
  // atlas baked from those same views. See assets/sculpture/sources.json.
  const [vertexCount, faceCount, columns, tileSize] = new Uint16Array(buffer, 0, 4);
  const coords = new Int16Array(buffer, 8, vertexCount * 3);
  const indices = new Uint16Array(buffer, 8 + coords.byteLength, faceCount * 3);
  const vertices = Array.from({length: vertexCount}, (_, i) =>
    p(coords[i*3] / 10000, 1.935 + coords[i*3+1] / 10000, coords[i*3+2] / 10000));
  const textureSize = tileSize * columns;
  for (let i = 0; i < faceCount; i++) {
    const x = i % columns * tileSize + 2.5, y = Math.floor(i / columns) * tileSize + 2.5;
    const extent = tileSize - 5;
    B.tri(bronze, 0xffffff, vertices[indices[i*3]], vertices[indices[i*3+1]], vertices[indices[i*3+2]],
      [x/textureSize, 1-y/textureSize], [(x+extent)/textureSize, 1-y/textureSize], [x/textureSize, 1-(y+extent)/textureSize]);
  }
}
