import {towerPhotoOffsets} from './lidar-tower-offsets.js';
import {addLidarRoofForms} from './lidar-roof-forms.js';
import {roofPhotograph} from './architectural-roofs.js';

// Measured upper deck heights (metres). Horizontal offsets below come from
// the 2025 MassGIS orthophotos after registering each deck edge to Cambridge's
// triangle mesh. Aerial shadows establish relative, not surveyed, relief.
const decks = [
  {id:'513-4', name:'Mather tower', origin:[148.55,336.65], axis:[.984917,.173026], height:56.85},
  {id:'498-2', name:'Leverett Tower F', origin:[50,157.7], axis:[.940640,.339406], height:34.63},
  {id:'498-6', name:'Leverett Tower G', origin:[76.8,190.6], axis:[.337354,-.941378], height:34.87},
];
const zinc = 0xb3b0a2, flashing = 0xc9c8b9, charcoal = 0x554f44;
const white = 0xffffff;

// The upper faces use the same geographically registered texture and material
// as the supporting roofs. Sidewalls and collars provide the missing parallax.
function rooftop(T, root, deck, photoMaterial, sideMaterial) {
  const [photoX,photoZ]=towerPhotoOffsets[deck.id]||[0,0];
  const batches = new Map();
  const palette = new Map();
  function triangle(kind, color, a, b, c) {
    if (!batches.has(kind)) batches.set(kind, {position:[],color:[],uv:[]});
    const batch = batches.get(kind);
    if (!palette.has(color)) palette.set(color,new T.Color(color));
    const rgb = palette.get(color);
    batch.position.push(...a,...b,...c);
    for (let i=0; i<3; i++) batch.color.push(rgb.r,rgb.g,rgb.b);
    if (kind==='top') {
      const projection = roofPhotograph(deck,a,b,c);
      batch.uv.push(...projection.uv[0],...projection.uv[1],...projection.uv[2]);
    }
  }
  function quad(kind,color,a,b,c,d) {
    triangle(kind,color,a,b,c);
    triangle(kind,color,a,c,d);
  }
  function point(u,v,y) {
    const [ex,ez] = deck.axis;
    return [deck.origin[0]+ex*u-ez*v-photoX,deck.height+y,deck.origin[1]+ez*u+ex*v-photoZ];
  }
  function box(u,v,width,depth,bottom,height,side=zinc,top=white) {
    const corners = [[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]];
    const rim = y => corners.map(([x,z])=>point(u+x*width,v+z*depth,y));
    const low=rim(bottom), high=rim(bottom+height);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad('wall',side,low[i],low[j],high[j],high[i]);
    }
    quad('top',top,...high);
  }
  function circle(u,v,radius,y,i) {
    const angle=i*Math.PI/10;
    return point(u+radius*Math.cos(angle),v-radius*Math.sin(angle),y);
  }
  function cowl(u,v,rings,capColor=white) {
    for (let j=1;j<rings.length;j++) {
      const [r0,h0]=rings[j-1], [r1,h1,color]=rings[j];
      for (let i=0;i<20;i++) {
        quad('wall',color,circle(u,v,r0,h0,i),circle(u,v,r0,h0,i+1),
          circle(u,v,r1,h1,i+1),circle(u,v,r1,h1,i));
      }
    }
    const [radius,y]=rings.at(-1);
    for (let i=0;i<20;i++)
      triangle('top',capColor,point(u,v,y),circle(u,v,radius,y,i),circle(u,v,radius,y,i+1));
  }
  function finish() {
    for (const [kind,batch] of batches) {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(batch.position,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(batch.color,3));
      if (batch.uv.length) geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh=new T.Mesh(geometry,kind==='top'&&photoMaterial ? photoMaterial : sideMaterial);
      mesh.name=deck.name+' roof equipment '+kind;
      mesh.castShadow=true;
      mesh.receiveShadow=true;
      root.add(mesh);
    }
  }
  return {box,cowl,finish};
}

function mather({box}) {
  // The low, dark northern rectangle does not identify its internal machinery.
  // The lip and photographed centre retain that distinction at a grazing angle.
  box(-.03,-4.64,7.89,2.83,0,.16,0x77766a);
  for (const [u,v,w,d] of [
    [-4.37,-1.31,.64,2.59],[-1.51,-.22,6.28,.78],
    [1.58,.03,.78,5.17],[3.59,2.43,4.35,.92],
    [-3.08,1.42,.67,2.83],[4.83,-.53,2.39,.59],[5.83,.19,.58,1.49],
  ]) box(u,v,w,d,0,.32,zinc);
  // Narrower runs wrap two sides of the main duct assembly.
  box(-6.78,.13,.25,5.86,0,.18,zinc);
  box(-.01,3.0,13.73,.34,0,.19,zinc);
  for (const [u,v,w,d,h] of [[3.14,-1.75,1.33,1.50,.48],[.06,1.36,1.28,1.28,.38],[-2.78,-1.67,1.39,1.56,.34]]) {
    box(u,v,w,d,0,h,0x8e8b7e);
    box(u,v,w+.09,d+.09,h,.07,flashing);
  }
}

function leverettF({box,cowl}) {
  box(-3.58,.17,12.78,7.17,0,.34,0x969486);
  // The two vents have different profiles and sit on different surfaces.
  cowl(-.36,.64,[[.59,.34],[.59,.52,0x888374],[.76,.58,flashing],[.67,.65,0x9a9687]],0x9a998a);
  cowl(6.42,.36,[[.66,0],[.67,.46,0x8e8e84],[.95,.55,flashing],[.87,.67,0xb6b5a8]]);
}

function leverettG({box,cowl}) {
  box(-.39,-.17,6.39,6.28,0,.68,0x96958a);
  box(-8.08,2.5,2.33,1.17,0,.33,0x88897c);
  // Two distinct light-metal boxes, each with two rows of four circular
  // openings. The Cambridge mesh already includes the serrated outer screen.
  for (const [u,width] of [[-6.72,4.39],[6.53,4.22]]) {
    box(u,0,width,2.61,0,.38,0x8a897d);
    box(u,0,width+.08,2.69,.38,.08,flashing);
    for (const v of [-.52,.52]) for (const col of [-1.5,-.5,.5,1.5]) {
      cowl(u+col*.91,v,[[.425,.46],[.425,.57,0x827e72],[.38,.60,flashing],[.341,.52,charcoal]],0x66665c);
    }
  }
}

export function addRoofEquipment(THREE, scene, world) {
  const root=new THREE.Group();
  root.name='Photographed River House roof equipment';
  root.userData.webAnchor=true;
  const sides=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const flat=scene.getObjectByName('Campus architecture')?.children.find(m=>m.name.endsWith('/roof-photo-0'))?.material;
  const available=new Set(world.buildings.map(b=>b.id));
  for (const deck of decks) {
    if (!available.has(deck.id)) continue;
    const geometry=rooftop(THREE,root,deck,flat,sides);
    if (deck.id==='513-4') mather(geometry);
    else if (deck.id==='498-2') leverettF(geometry);
    else leverettG(geometry);
    geometry.finish();
  }
  scene.add(root);
  addLidarRoofForms(THREE,scene,world);
  return root;
}
