// Widener's north entrance, in metres along the same edge used by buildings.js.
// Sources in assets/references/yard-{monuments,closeup}: widener-front (bronze
// doors, grilles and lanterns), widener-landing and widener-granite-cheek.
const bay=37.7/11,landing=4.78,wall=-2.31;
const pale=0xeee3cd,stone=0xded3be,shadow=0xb2a895,bronze=0x594a37,iron=0x292824;

// Dress the existing 26-step collision stair with fitted granite slabs. Draw
// only the exposed faces, including a chamfer and dark foot of each riser.
// Each row ends on the solid cheek. The joints alternate by half a block.
function granite(B,f){
  const T=B.T,positions=[],colors=[],uv=[],indices=[];
  const tread=10.65/26,rise=landing/26;
  for(let row=0;row<29;row++){
    const step=row<26,front=step?12.272-row*tread:1.622-(row-26)*1.48;
    const y=step?(row+1)*rise+.012:landing+.017;
    const depth=step?tread:1.48;
    for(let j=0;j<=16;j++){
      const cell=-20.4+2.55*(j-(row%2?.25:.75)),a=Math.max(cell,-20.4),b=Math.min(cell+2.55,20.4);
      const tone=1.27+.13*Math.sin(43.3*row+61.1*j);
      // Vary the cut on each slab while avoiding the vertical joint at 76%
      // across the source stone. Its only joints should be the fitted ones.
      const origin=.078+.053*Math.sin(11.7*j+8.4*row),flip=(row+j)%2;
      // The central traffic lanes are visibly darker in the front elevation.
      const wear=x=>tone*(1-.28*Math.exp(-x*x/13)-.14*Math.exp(-((Math.abs(x)-3.4)**2)/1.5));
      function strip(h0,z0,c0,h1,z1,c1,left=a,right=b){
        const i=positions.length/3;
        positions.push(left,h0,z0,right,h0,z0,right,h1,z1,left,h1,z1);
        indices.push(i,i+1,i+2,i,i+2,i+3);
        for(const [x,k,v] of [[left,c0,0],[right,c0,0],[right,c1,.18],[left,c1,.18]]){
          const value=wear(x)*k;
          colors.push(value,value*1.12,value*1.29);
          const dx=(x-cell)/2.55;
          uv.push(origin+.576*(flip?1-dx:dx),.044+v);
        }
      }
      if(step){
        strip(y-rise,front,.63,y-.016,front,1.16);
        strip(y-.016,front,1.4,y,front-.012,1.48);
      }
      strip(y,front-.012,1.12,y,front-depth,row===25?1.02:.66);
      if(j){
        if(step)strip(y-rise,front+.002,.16,y,front+.002,.24,a,a+.013);
        strip(y+.002,front-.012,.19,y+.002,front-depth,.15,a,a+.013);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const map=new T.TextureLoader().load(new URL('../assets/monuments/widener-stone-cheek.webp',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,vertexColors:true}));
  mesh.name='Widener · dressed granite steps';mesh.position.fromArray(f.p(0,0,0));mesh.rotation.y=f.yaw;
  mesh.receiveShadow=true;mesh.userData.noPlayerCollision=true;B.root.add(mesh);
}

function stairWalls(B,f){
  // The shell must clear all of the stepped supporting boxes. Sweeping
  // a closed profile also closes the formerly open end of each coping.
  const T=B.T,path=new T.Shape();
  path.moveTo(-.585,0);path.lineTo(.585,0);path.lineTo(.585,.92);path.lineTo(.64,.99);
  path.lineTo(.64,1.13);path.lineTo(-.64,1.13);path.lineTo(-.64,.99);path.lineTo(-.585,.92);path.closePath();
  const shell=new T.ExtrudeGeometry(path,{depth:10.76,bevelEnabled:false});
  const {position:p,normal,uv}=shell.attributes;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),y=p.getY(i),x=p.getX(i);
    const height=y===0?0:y+4.78-z*4.68/10.76;
    p.setY(i,height);
    // Keep the masonry joints level along the wall and square to the coping.
    uv.setXY(i,(Math.abs(normal.getZ(i))>.9?x:z)/8.1,(normal.getY(i)>.9?x:height)/2.1);
  }
  shell.computeVertexNormals();
  for(const u of [-20.92,20.92]){
    B.item(f,u,0,1.56,1,1,1,0xfff9ef,shell,'widener-stone-cheek',true);
    // Dressed end block with a recessed face and moulded base.
    B.item(f,u,.62,12.48,1.20,1.24,.63,stone);
    B.item(f,u,.15,12.48,1.34,.30,.80,shadow);
    B.item(f,u,.33,12.48,1.27,.09,.74,pale);
    B.item(f,u,1.245,12.48,1.36,.13,.8,pale);
    B.item(f,u,.78,12.803,.94,.64,.025,shadow);
    B.item(f,u,.78,12.823,.88,.58,.026,stone);
    for(const x of [-.33,.33])B.item(f,u+x,.94,12.85,.078,.078,.044,pale,B.ornament);
  }
}

function gallery(B,f){
  // Cut all 22 openings into a single wall. Keep the brick courses aligned
  // across the bays and place the glass 24 cm behind the masonry.
  const T=B.T,p=[],uv=[];
  function brick(l,r,b,t){
    for(const [x,y] of [[l,b],[r,b],[r,t],[l,b],[r,t],[l,t]]){
      p.push(x,y,wall);uv.push(x/22.2,y/7.4);
    }
  }
  const key=new T.Shape();
  key.moveTo(-.235,0);key.lineTo(.235,0);key.lineTo(.322,.52);key.lineTo(-.322,.52);key.closePath();
  const keystone=new T.ExtrudeGeometry(key,{depth:.18,bevelEnabled:false});
  for(let i=-5;i<=5;i++){
    const u=i*bay,left=i===-5?-20.4:u-bay/2,right=i===5?20.4:u+bay/2;
    for(const upper of [false,true]){
      const entry=!upper&&Math.abs(i)<2,w=upper?1.91:entry?2.38:1.56;
      const lo=upper?12.24:landing,hi=upper?19.11:12.24;
      const base=upper?12.76:entry?landing:5.19,top=upper?18.02:entry?9.68:9.12;
      const l=u-w/2,r=u+w/2,cy=(base+top)/2,h=top-base;
      brick(left,l,lo,hi);brick(r,right,lo,hi);
      if(base>lo)brick(l,r,lo,base);
      brick(l,r,top,hi);
      if(entry)continue;
      B.item(f,u,cy,wall-.31,w+.07,h+.1,.12,iron);
      B.picture(f,u,cy,wall-.24,w,h,'widener-sash',0xe0e9e7);
      for(const x of [l,r])B.item(f,x,cy,wall-.12,.088,h,.285,iron);
      for(const y of [base,top])B.item(f,u,y,wall-.12,w,.1,.284,iron);
      // The meeting rails register to the actual 4 x 6 photo mask.
      for(const s of [.257,.465,.70])B.item(f,l+s*w,cy,wall-.185,.04,h,.135,0x423c33);
      for(const s of [.153,.326,.498,.667,.837])B.item(f,u,base+s*h,wall-.18,w,.048,.125,0x3a352d);
      B.item(f,u,base-.082,wall-.014,w+.25,.16,.56,stone);
      if(!upper){
        B.item(f,u,top+.036,wall-.01,w+.09,.076,.29,iron);
        B.item(f,u,top+.062,wall-.045,1,1,1,stone,keystone);
      }
    }
  }
  const face=new T.BufferGeometry();
  face.setAttribute('position',new T.Float32BufferAttribute(p,3));
  face.setAttribute('uv',new T.Float32BufferAttribute(uv,2));face.computeVertexNormals();
  B.item(f,0,0,0,1,1,1,0xe1cfc4,face,'textures/brick',true);
  for(const x of [-12.75,12.75])B.item(f,x,4.97,wall,15.30,.34,.2,stone);
  for(const [y,h,d,c] of [[10.25,.11,.22,shadow],[10.38,.17,.32,pale],
    [12.54,.18,.31,stone],[12.68,.105,.4,pale]])B.item(f,0,y,wall,40.8,h,d,c);
}

// A paired wrought scroll mirrored around each rosette. Use a ribbon instead
// of a tube so each transom needs only two triangles per bend.
function grilleScroll(T){
  const p=[],index=[];
  for(const dx of [-1,1])for(const dy of [-1,1]){
    for(let k=0;k<=32;k++){
      const a=k*Math.PI*3.12/32-.10,r=.199-.168*k/32,i=p.length/3;
      for(const s of [-.015,.015])p.push(dx*(.25+Math.cos(a)*(r+s)),dy*(.229+Math.sin(a)*(r+s)),0);
      if(k)index.push(i-2,i-1,i,i,i-1,i+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(index);geo.computeVertexNormals();
  return geo;
}

function lantern(B,f,u){
  const T=B.T,v=-2.12,brass=0xaa8b54;
  B.item(f,u,8.96,v,.018,1.35,.018,bronze,B.round);
  B.item(f,u,8.29,v,.086,.12,.086,brass,B.ornament);
  B.item(f,u,8.17,v,.234,.22,.234,bronze,B.spike);
  for(const y of [7.63,8.056])B.item(f,u,y,v,.357,.053,.357,bronze);
  for(const dx of [-.151,.151])for(const dz of [-.151,.151])B.item(f,u+dx,7.84,v+dz,.024,.417,.024,bronze);
  B.item(f,u,7.84,v,.325,.033,.325,brass);
  B.item(f,u,7.56,v,.061,.083,.061,brass,B.ornament);
  const lamp=new T.Mesh(B.box,new T.MeshBasicMaterial({color:0xffe4ac}));
  lamp.name='Widener · lantern glass';lamp.position.fromArray(f.p(u,7.84,v));lamp.rotation.y=f.yaw;
  lamp.scale.set(.289,.40,.289);lamp.userData.noPlayerCollision=true;B.root.add(lamp);
}

function doorway(B,f,u,scroll){
  const brass=0xb39557,recess=-2.59;
  // The archival photograph is at the back of the recess. Paired swinging
  // leaves, transom and layered stone reveals stand in front of that plane.
  B.item(f,u,7.20,-2.76,2.48,4.86,.17,iron);
  B.picture(f,u,7.415,-2.658,2.8,5.18,'widener-door');
  B.item(f,u,4.829,-2.26,2.36,.094,1.03,shadow);
  B.item(f,u,9.71,-2.30,3.25,.73,.77,stone);
  for(const [y,w,h,c] of [[9.4,2.46,.13,pale],[9.55,2.65,.1,shadow],[9.67,2.78,.106,pale],
      [9.92,3.08,.08,shadow],[10.05,3.29,.14,pale]])B.item(f,u,y,-1.93,w,h,.16,c);
  if(u){
    B.item(f,u,9.85,-1.86,.36,.411,.163,shadow,B.ornament);
    B.item(f,u,9.85,-1.81,.297,.362,.174,pale,B.ornament);
    lantern(B,f,u);
  }
  for(const [y,h,c] of [[7.74,.21,bronze],[7.91,.085,iron],[8.96,.074,bronze],[9.16,.35,iron]]){
    B.item(f,u,y,recess,2.25,h,.128,c);
  }
  for(const s of [-1,1]){
    B.item(f,u+1.356*s,7.11,-2.305,.54,4.66,.78,stone);
    B.item(f,u+1.16*s,7.14,-1.935,.132,4.72,.185,pale);
    B.item(f,u+1.24*s,7.17,-1.941,.041,4.78,.132,shadow);
    B.item(f,u+1.315*s,7.23,-1.933,.094,4.9,.164,pale);
    B.item(f,u+1.495*s,7.35,-1.935,.059,5.14,.135,shadow);
    const x=u+s*.526;
    for(const edge of [-.451,.451]){
      B.item(f,x+edge,6.26,recess,.123,2.79,.165,bronze);
      B.item(f,x+edge,6.27,recess+.084,.055,2.73,.032,0x796044);
    }
    for(const [y,h] of [[5.09,.43],[5.4,.081],[6.91,.102],[7.57,.15]]){
      B.item(f,x,y,recess,.98,h,.14,bronze);
    }
    B.item(f,x,5.098,recess+.08,.69,.277,.03,0x362f25);
    B.item(f,x,5.098,recess+.10,.613,.212,.027,bronze);
    // Hinges, backplates and projecting pull handles.
    for(const y of [5.18,6.29,7.352])B.item(f,u+s*1.039,y,recess+.037,.034,.173,.034,brass,B.round);
    const knob=u+s*.155;
    B.item(f,knob,6.08,-2.51,.116,.60,.063,bronze);
    for(const y of [5.873,6.287])B.item(f,knob,y,-2.414,.049,.049,.155,brass);
    B.item(f,knob,6.08,-2.357,.034,.467,.034,brass,B.round);
    // A rosette with four curling arms on either side of the centre stile.
    B.item(f,x,8.425,recess,.992,.975,.092,0x706b5b);
    B.item(f,x,8.425,recess+.069,1.04,.038,.046,iron);
    B.item(f,x,8.425,recess+.074,.036,1.02,.054,iron);
    B.item(f,u+s*.023,8.425,recess+.083,.046,1.03,.084,bronze);
    B.item(f,x,8.425,recess+.095,1,1,1,iron,scroll);
    for(const dx of [-1,1])for(const dy of [-1,1]){
      B.line(f,x,8.425,recess+.105,x+dx*.49,8.425+dy*.487,recess+.105,.035,.036,iron);
    }
    B.item(f,x,8.425,recess+.117,.123,.123,.047,iron,B.ornament);
    B.item(f,x,8.425,recess+.15,.072,.072,.043,brass,B.ornament);
  }
}

export function addWidenerPortico(B,f){
  granite(B,f);
  stairWalls(B,f);
  gallery(B,f);
  // A smooth, slightly convex shaft joins the existing stepped bases and
  // carved capitals. The coarse supporting cores stay inside this profile.
  const shaft=new B.T.LatheGeometry([[.665,5.307],[.647,9.55],[.611,13.76],[.553,17.96]]
    .map(([r,y])=>new B.T.Vector2(r,y)),40);
  for(let i=0;i<12;i++)B.item(f,(i-5.5)*bay,0,.42,1,1,1,0xe2dac8,shaft);
  const scroll=grilleScroll(B.T);
  for(const x of [-bay,0,bay])doorway(B,f,x,scroll);
  B.item(f,0,11.404,-2.18,3.58,1.86,.56,stone);
  B.picture(f,0,11.404,-1.886,3.39,1.56,'widener-relief');
  B.item(f,0,10.53,-2.04,3.64,.17,.56,pale);
  B.item(f,0,12.32,-2.04,3.64,.15,.52,pale);
  for(let i=-8;i<=8;i++)B.item(f,i*.195,10.409,-1.936,.114,.117,.158,stone);
}
