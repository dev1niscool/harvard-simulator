import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {addPorticoBell} from '../src/portico-bell.js';
import {audibleGain, nearbyBell, scheduledBell, stereoPan} from '../src/campus-sound.js';

assert.equal(audibleGain(0, 15, 80), 1);
assert.equal(audibleGain(80, 15, 80), 0);
assert.ok(audibleGain(25, 15, 80) > audibleGain(60, 15, 80));
assert.equal(stereoPan(1, 0, 0), 1);
assert.ok(stereoPan(0, -1, Math.PI / 2) < -.99);
assert.equal(nearbyBell(56, 2, -340)?.id, 'memorial');
assert.equal(nearbyBell(-140, 2, -11)?.id, 'lowell');
assert.equal(nearbyBell(-710, 2, -1300), null);
assert.equal(scheduledBell(new Date('2026-06-03T16:00:02Z')), 'memorial');
assert.equal(scheduledBell(new Date('2026-01-07T14:00:02Z')), 'memorial');
assert.equal(scheduledBell(new Date('2026-06-07T17:00:01Z')), 'lowell');
assert.equal(scheduledBell(new Date('2026-06-03T16:07:00Z')), null);
assert.equal(scheduledBell(new Date('2026-06-03T23:00:00Z')), null);
console.log('Verified distance attenuation, stereo orientation, campus bell positions and Cambridge local-time ringing.');

// The thick headstock grips the crown while two slender gaps remain beside the waist.
T.TextureLoader.prototype.load = url => {
  assert.ok(existsSync(new URL(url)), 'Missing bell photograph '+url);
  return new T.Texture();
};
const gallery=new T.Group();
const bell=addPorticoBell(T,gallery,{yaw:0,p:()=>[0,0,0]});
bell.updateMatrixWorld(true);
function across(height,x=0) {
  const ray=new T.Raycaster(new T.Vector3(x,height,1),new T.Vector3(0,0,-1));
  return ray.intersectObject(bell,true);
}
assert.ok(across(.80).some(hit=>hit.object.name.startsWith('Cast bronze')));
assert.ok(across(1.385).some(hit=>hit.object.name.startsWith('Cast iron')));
assert.equal(across(.84,.49).length,0);
assert.ok(across(1.605).some(hit=>hit.object.name.startsWith('Cast iron')));
console.log('Verified the 1926 display bell, separate yoke, suspended clearance and photographic materials.');
