// The web renderer discards terrain fragments over Pusey's two sub-grade
// entrances. Cut those same openings into the exchange geometry so both native
// engines can display the descendable court without a shader discard.
const court=[[114,-244.25],[123.92,-241.86],[124.99,-240.12],[122.65,-230.33],[120.98,-229.22],[111.14,-231.59],[110.05,-233.31],[112.40,-243.15]];
const angle=Math.atan2(4.2,17.7),c=Math.cos(angle),s=Math.sin(angle);
const stairs=[[-7.5,-4.15],[.01,-4.15],[.01,4.15],[-7.5,4.15]].map(([u,v])=>[92+c*u-s*v,-292.6+s*u+c*v]);
function cutout(points){
  const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
  return {minX:Math.min(...x),maxX:Math.max(...x),minZ:Math.min(...z),maxZ:Math.max(...z),edges:points.map(([x,z],i)=>{
    const b=points[(i+1)%points.length],dx=b[0]-x,dz=b[1]-z;
    return v=>dx*(v.z-z)-dz*(v.x-x);
  })};
}
const holes=[cutout(stairs),cutout(court)];
function subtract(poly,hole){
  let core=poly;const result=[];
  for(const distance of hole.edges){
    const values=core.map(distance);
    if(values.every(v=>v<=0))return [poly];
    if(values.every(v=>v>=0))continue;
    const inside=[],outside=[];
    for(let i=0;i<core.length;i++){
      const j=(i+1)%core.length,a=core[i],b=core[j],av=values[i],bv=values[j];
      if(av>=0)inside.push(a);if(av<=0)outside.push(a);
      if(av*bv<0){
        const f=av/(av-bv),p={x:a.x+f*(b.x-a.x),z:a.z+f*(b.z-a.z),attrs:a.attrs.map((v,i)=>v+f*(b.attrs[i]-v)),index:null};
        inside.push(p);outside.push(p);
      }
    }
    if(outside.length>=3)result.push(outside);core=inside;
    if(!core.length)break;
  }
  return result;
}
export function bakeGroundCutouts(T,scene){
  const source=scene.getObjectByName('Cambridge landscape'),p=new T.Vector3();
  source.traverse(mesh=>{
    if(!mesh.isMesh||!(/^(Ground · |Pavement curbs$|MassGIS terrain imagery$)/.test(mesh.name)))return;
    const g=mesh.geometry,attrs=Object.entries(g.attributes),position=g.getAttribute('position'),idx=g.index;
    const count=idx?.count??position.count,m=mesh.matrixWorld,e=m.elements,indices=[],extra=[],get=i=>idx?idx.getX(i):i;
    const limit=position.count;
    const vertex=id=>{
      p.fromBufferAttribute(position,id).applyMatrix4(m);
      return {x:p.x,z:p.z,index:id,attrs:attrs.flatMap(([,a])=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(id,k)))};
    };
    for(let i=0;i<count;i+=3){
      const ids=[get(i),get(i+1),get(i+2)];
      const xy=ids.map(j=>{const a=position.getX(j),b=position.getY(j),c=position.getZ(j);return [e[0]*a+e[4]*b+e[8]*c+e[12],e[2]*a+e[6]*b+e[10]*c+e[14]]});
      const near=holes.filter(h=>!xy.every(q=>q[0]<h.minX)&&!xy.every(q=>q[0]>h.maxX)&&!xy.every(q=>q[1]<h.minZ)&&!xy.every(q=>q[1]>h.maxZ));
      if(!near.length){indices.push(...ids);continue}
      let polygons=[ids.map(vertex)];for(const h of near)polygons=polygons.flatMap(v=>subtract(v,h));
      for(const poly of polygons){
        const refs=poly.map(v=>{if(v.index==null){v.index=limit+extra.length;extra.push(v.attrs)}return v.index});
        for(let j=1;j+1<refs.length;j++)indices.push(refs[0],refs[j],refs[j+1]);
      }
    }
    if(!extra.length&&indices.length===count)return;
    let offset=0;
    for(const [name,a] of attrs){
      const data=new Float32Array((limit+extra.length)*a.itemSize);
      for(let j=0;j<limit;j++)for(let k=0;k<a.itemSize;k++)data[j*a.itemSize+k]=a.getComponent(j,k);
      for(let j=0;j<extra.length;j++)for(let k=0;k<a.itemSize;k++)data[(limit+j)*a.itemSize+k]=extra[j][offset+k];
      g.setAttribute(name,new T.BufferAttribute(data,a.itemSize));offset+=a.itemSize;
    }
    g.setIndex(indices);
  });
}
export function bakeWetPaving(T,mesh){
  const n=128,canvas=document.createElement('canvas');canvas.width=n;canvas.height=n;
  const ctx=canvas.getContext('2d'),frame=ctx.createImageData(n,n),color=new T.Color(.055,.067,.069).convertLinearToSRGB();
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)/n-.5,y=.5-(j+.5)/n;
    const q=Math.min(1,Math.max(0,(Math.hypot(x,y)+.025*Math.sin(y*45)+.017*Math.sin(x*58)-.25)/.24));
    const k=(j*n+i)*4;
    frame.data.set([color.r*255,color.g*255,color.b*255,(1-q*q*(3-2*q))*.37*255],k);
  }
  ctx.putImageData(frame,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  mesh.material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
}
