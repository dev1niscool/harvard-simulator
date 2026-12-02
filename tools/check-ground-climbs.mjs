// Exercise on-foot input through the same swept player volume as the game.
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {createCampusCollision, EYE_HEIGHT} from '../src/collision.js';
import {createGroundMotion} from '../src/ground-motion.js';

const world = {meta: {bounds: [-100, -100, 100, 100]}};
const material = new T.MeshBasicMaterial();
const openGround = {open: () => true};
function block(group, startX, endX, top, bottom = 0) {
  const mesh = new T.Mesh(new T.BoxGeometry(endX - startX, top - bottom, 4), material);
  mesh.position.set((startX + endX) / 2, (top + bottom) / 2, 0);
  group.add(mesh);
}
function route(build) {
  const scene = new T.Scene(), group = new T.Group();
  group.name = 'Campus architecture';
  build(group);
  scene.add(group);
  const collision = createCampusCollision(T, scene, world);
  return {
    motion: createGroundMotion(T, collision, openGround),
    eye: new T.Vector3(-1, EYE_HEIGHT, 0)
  };
}

const apronRun = 1.6;
const apronRise = apronRun * Math.tan(58 * Math.PI / 180);
function slopedApron(group, rise = apronRise) {
  const vertices = new Float32Array([
    0,0,-2, 0,0,2, apronRun,rise,2,
    0,0,-2, apronRun,rise,2, apronRun,rise,-2
  ]);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
  group.add(new T.Mesh(geometry, material));
  block(group, apronRun, 90, rise);
}
function stairs(group) {
  const tread = .65, riser = .40;
  for (let i = 0; i < 4; i++) block(group, i*tread, (i+1)*tread, (i+1)*riser);
  block(group, 4*tread, 90, 4*riser);
}
function coveredStep(group, headroom) {
  block(group, 0, 90, .20);
  block(group, -4, 90, headroom + .15, headroom);
}

function drive(build, speed, fps) {
  const {motion, eye} = route(build);
  for (let i = 0; i < 4*fps; i++) motion.update(eye, speed/fps, 0, 1/fps);
  return eye;
}

const blockedClimbs = [];
for (const speed of [3.1, 8.4]) {
  for (const fps of [15, 60]) {
    const cases = [
      ['road apron', slopedApron, apronRun, apronRise],
      ['four stone steps', stairs, 4*.65, 4*.40],
      ['curb with enough headroom', group => coveredStep(group, 2.21), 0, .20]
    ];
    for (const [name, build, lip, height] of cases) {
      const eye = drive(build, speed, fps);
      if (eye.x < lip + .5 || Math.abs(eye.y - (height + EYE_HEIGHT)) > .015) {
        blockedClimbs.push(name+' at '+speed+' m/s, '+fps+' FPS ended at x='+eye.x.toFixed(2)+', y='+eye.y.toFixed(2));
      }
    }
    for (const [name, build] of [
      ['parapet', group => block(group, 0, .15, 1.30)],
      ['wall', group => block(group, 0, .15, 4)],
      ['near-vertical face', group => slopedApron(group, apronRun * Math.tan(78 * Math.PI / 180))],
      ['curb without headroom', group => coveredStep(group, 2.07)]
    ]) {
      const eye = drive(build, speed, fps);
      assert(eye.x < -.25 && eye.y < EYE_HEIGHT+.01, name+' must block the player at '+fps+' FPS');
    }
  }
}

// Low analog-stick pressure at a high refresh rate produces very small
// sweeps. Releasing the stick mid-slope should hold position, and reversing
// it should keep the player on the same surface without skating or falling.
const slow = route(slopedApron);
for (let i = 0; i < 14; i++) slow.motion.update(slow.eye, .05, 0, 1/60);
for (let i = 0; i < 3*144; i++) slow.motion.update(slow.eye, .25/144, 0, 1/144);
assert(slow.eye.x > .25 && slow.eye.y > EYE_HEIGHT+.6, 'Low analog input could not ascend the apron');
const stopped = slow.eye.clone();
for (let i = 0; i < 144; i++) slow.motion.update(slow.eye, 0, 0, 1/144);
assert(slow.eye.distanceTo(stopped) < .01, 'The stationary player drifted on the apron');
for (let i = 0; i < 90; i++) {
  slow.motion.update(slow.eye, -.25/144, 0, 1/144);
  const expectedDrop = (stopped.x-slow.eye.x)*apronRise/apronRun;
  assert(Math.abs(stopped.y-slow.eye.y-expectedDrop) < .01, 'Downhill stride left the sloping surface');
}
assert(stopped.x - slow.eye.x > .14, 'The player could not walk back down the incline');

// Following the upper end of a ramp into a vertical wall must not carry the
// ramp's upward motion up the wall, even with the run button held.
const rampWall = route(group => {
  slopedApron(group);
  block(group, apronRun, apronRun+.15, apronRise+3);
});
for (let i = 0; i < 6*15; i++) {
  rampWall.motion.update(rampWall.eye, 8.4/15, 0, 1/15);
  assert(rampWall.eye.y < EYE_HEIGHT+apronRise+.05, 'Ramp motion carried the player up a wall');
}
assert(rampWall.eye.x > apronRun-.35 && rampWall.eye.x < apronRun-.25, 'Run must reach the wall and stop');

// A player changing from flight to walking beside a ledge still needs a
// surface underfoot before receiving any step assistance.
const falling = route(group => block(group, 0, 5, .55));
falling.eye.set(-.36, EYE_HEIGHT+.15, 0);
falling.motion.reset(false);
falling.motion.update(falling.eye, .22, 0, 1/30);
assert(falling.eye.x < -.25 && falling.eye.y < EYE_HEIGHT+.15, 'Airborne player climbed the ledge');
assert.equal(blockedClimbs.length, 0, blockedClimbs.join('\n'));
console.log('Walking and running climb sloped road lips, steps and covered curbs at 15 and 60 FPS, with walls, headroom and airborne movement respected.');
