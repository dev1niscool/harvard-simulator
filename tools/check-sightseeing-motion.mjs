import assert from 'node:assert/strict';
import {createSightseeingBoundary} from '../src/sightseeing-movement.js';

// A U-shaped courtyard. A straight path between the arms crosses open space
// beyond the tour, even though its destination is inside the other arm.
const outline=[[0,0],[12,0],[12,12],[8,12],[8,4],[4,4],[4,12],[0,12],[0,0]];
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.0001,`${actual} should equal ${expected}`);
for (const ring of [outline,[...outline].reverse()]) {
  const boundary=createSightseeingBoundary(ring);
  assert.equal(boundary.contains(2,8),true);
  assert.equal(boundary.contains(10,8),true);
  assert.equal(boundary.contains(6,8),false);
  assert.equal(boundary.contains(6,.40),false);
  assert.equal(boundary.contains(6,.44),true);
  assert.equal(boundary.contains(3.70,3.70),false);
  assert.equal(boundary.contains(3.69,3.69),true);
  assert.deepEqual(boundary.constrain(2,2,1,-1),[1,-1]);
  assert.deepEqual(boundary.constrain(6,8,-4,0),[0,0]);
  near(boundary.constrain(2,8,8,0)[0],1.57);
  near(boundary.constrain(2,2,-3,1)[0],-1.57);
  near(boundary.constrain(2,2,-3,1)[1],1);

  let x=2,z=2;
  for (let i=0;i<20;i++) {
    const [dx,dz]=boundary.constrain(x,z,-.22,.10);
    x+=dx; z+=dz;
    assert.ok(boundary.contains(x,z));
  }
  near(x,.43); near(z,4);
  assert.deepEqual(boundary.constrain(x,z,.2,0),[.2,0]);

  // Check the complete displacement returned near the rounded corners, and
  // check long movements at the maximum run speed amid a delayed frame.
  let seed=41;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for (let i=0;i<1000;i++) {
    const x=random()*12,z=random()*12;
    if (!boundary.contains(x,z)) continue;
    const [dx,dz]=boundary.constrain(x,z,(random()-.5)*60,(random()-.5)*60);
    for(let j=1;j<=64;j++) {
      assert.ok(boundary.contains(x+j*dx/64,z+j*dz/64),
        `Crossed perimeter along movement from ${x},${z} by ${dx},${dz}`);
    }
  }
}
console.log('Sightseeing perimeter keeps full walking sweeps inside; flat, corner and concave contacts pass in both ring directions.');
