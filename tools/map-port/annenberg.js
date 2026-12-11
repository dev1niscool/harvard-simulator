// Production's dining-room page constructs the room in a separate local world.
// Register the unscaled model inside the west nave. Local -Z points to the
// photographed west gable, with the long axis along the Cambridge ridge.
import {buildAnnenberg} from '../../src/annenberg-room.js';
import {memorialPoint} from '../../src/memorial-hall.js';

export function appendAnnenbergRoom(T,scene) {
  const room=new T.Scene();
  buildAnnenberg(T,room);
  const interior=room.getObjectByName('Annenberg dining room');
  if(!interior)throw Error('Dining room missing from production builder');
  // Production room length is 49.987 m. Set its west wall 0.75 m behind the
  // surveyed gable plane (u=-33.55), leaving its east screen at the transept.
  // Its flat dining floor sits above the portico; the exterior side sills are
  // at 7.25 m and the interior side glass starts 6.60 m above the floor.
  const centerU=-33.55+.75+24.9936, centerV=(12.62-7.75)/2, floor=.65;
  const P=([x,y,z])=>memorialPoint(centerU+z,floor+y,centerV-x);
  const [ox,oy,oz]=P([0,0,0]);
  const basisX=P([1,0,0]),basisZ=P([0,0,1]);
  interior.matrixAutoUpdate=false;
  interior.matrix.set(
    basisX[0]-ox,0,basisZ[0]-ox,ox,
    0,1,0,oy,
    basisX[2]-oz,0,basisZ[2]-oz,oz,
    0,0,0,1
  );
  scene.add(interior);
  interior.updateMatrixWorld(true);
  const cameras=[
    ['Annenberg • dining floor',[-2.95,1.68,18.7],[0,8,-24]],
    ['Annenberg • east gallery',[0,7.65,21.15],[0,7.6,-24]]
  ].map(([name,eye,aim])=>({name,position:P(eye),target:P(aim),fov:66}));
  const lights=room.children.filter(obj=>obj.isLight).map(l=>({
    type:l.type,color:l.color.toArray(),intensity:l.intensity,
    ...(l.groundColor?{groundColor:l.groundColor.toArray()}:{}),
    ...(l.isDirectionalLight?{position:P(l.position.toArray()),target:P([0,0,0])}:{})
  }));
  return {cameras, lights, room:{name:interior.name,group:interior.name,
    matrix:interior.matrix.toArray(),figureSource:'src/annenberg-room.js',
    entrySource:'src/annenberg-viewer.js',registration:'Unscaled dining-room model oriented along the survey ridge at the Memorial Hall west nave. Vertical level and west wall offset reconstructed from side-window sill elevations and gable placement.',
    lightsScope:'Standalone room lighting. The outdoor sun is separate.'}};
}
