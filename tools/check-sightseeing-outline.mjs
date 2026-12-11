// Keep the traced tour boundary registered to the existing public viewpoints.
import assert from 'node:assert/strict';
import {localPoint} from '../src/navigation.js';
import {places} from '../src/places.js';
import {quadPlaces} from '../src/quad-places.js';
import {landmarkPlaces} from '../src/landmark-places.js';
import {yardPlaces} from '../src/yard-guide.js';
import {sightseeingOutline as ring, sightseeingEdgeStyles as styles} from '../src/sightseeing-outline.js';
import {createSightseeingBoundary} from '../src/sightseeing-movement.js';

assert.deepEqual(ring[0], ring.at(-1), 'The perimeter must form one closed loop');
assert.equal(styles.length, ring.length - 1, 'Every perimeter segment needs a model style');
assert.deepEqual(new Set(styles), new Set(['railing', 'fence', 'barricade']));
const signedArea = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
for (let i = 0; i < styles.length; i++) {
  const [a, b] = [ring[i], ring[i + 1]];
  assert(a.every(Number.isFinite) && b.every(Number.isFinite));
  assert(Math.hypot(a[0] - b[0], a[1] - b[1]) > .01, 'Degenerate boundary segment');
  for (let j = i + 2; j < styles.length; j++) {
    const [c, d] = [ring[j], ring[j + 1]];
    const crosses = signedArea(a, b, c) * signedArea(a, b, d) < 0 && signedArea(c, d, a) * signedArea(c, d, b) < 0;
    assert(!crosses, 'Self-intersection at segments ' + i + ' and ' + j);
  }
}
const boundary = createSightseeingBoundary(ring);
const destinations = new Map([...places, ...quadPlaces, ...landmarkPlaces, ...yardPlaces].map(p => [p.id, localPoint(p)]));
for (const id of ['yard', 'widener-library', 'science-center', 'dunster', 'mather', 'kirkland']) {
  assert(destinations.has(id), 'Missing source viewpoint ' + id);
  assert(boundary.contains(...destinations.get(id)), 'Tour cut off the source viewpoint at ' + id);
}
for (const {id} of quadPlaces.filter(p => ['cabot', 'currier', 'pforzheimer'].includes(p.id))) {
  assert(!boundary.contains(...destinations.get(id)), 'Boundary unexpectedly includes the Quad');
}
console.log('Verified one closed, non-crossing sightseeing outline and its registration to Yard, river and Quad viewpoints.');
