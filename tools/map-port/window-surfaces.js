// The renderer builds each window as independent triangles for speed in a small
// moving neighborhood. A whole-campus file shares vertices across adjoining
// triangles. Compare every float, including normal, color and UV, so hard edges,
// trim color changes and atlas seams remain identical.
export function indexWindowSurfaces(T, geometries) {
  const keys=['position','normal','uv','color'];
  const count=geometries.reduce((n,geo)=>n+geo.attributes.position.count,0);
  const output=keys.map(k=>new Float32Array(count*geometries[0].attributes[k].itemSize));
  const bits=output.map(a=>new Uint32Array(a.buffer));
  const indices=new Uint32Array(count);
  let capacity=16;
  while(capacity<count*1.5)capacity*=2;
  const slots=new Uint32Array(capacity), mask=capacity-1;
  let unique=0,written=0;
  for(const geo of geometries){
    const attrs=keys.map(k=>geo.attributes[k]);
    const views=attrs.map(a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length));
    for(let i=0;i<attrs[0].count;i++){
      let hash=2166136261;
      for(let channel=0;channel<attrs.length;channel++){
        const size=attrs[channel].itemSize, offset=i*size;
        for(let j=0;j<size;j++)hash=Math.imul(hash^views[channel][offset+j],16777619);
      }
      let slot=(hash^(hash>>>16))&mask;
      for(;;slot=(slot+1)&mask){
        const index=slots[slot]-1;
        if(index<0){
          for(let channel=0;channel<attrs.length;channel++){
            const size=attrs[channel].itemSize, dest=bits[channel], src=views[channel];
            for(let j=0;j<size;j++)dest[unique*size+j]=src[i*size+j];
          }
          slots[slot]=unique+1;indices[written++]=unique++;
          break;
        }
        let same=true;
        for(let channel=0;same&&channel<attrs.length;channel++){
          const size=attrs[channel].itemSize, dest=bits[channel], src=views[channel];
          for(let j=0;j<size;j++)if(dest[index*size+j]!==src[i*size+j]){same=false;break;}
        }
        if(same){indices[written++]=index;break;}
      }
    }
  }
  const result=new T.BufferGeometry();
  for(let i=0;i<keys.length;i++){
    const size=geometries[0].attributes[keys[i]].itemSize;
    result.setAttribute(keys[i],new T.BufferAttribute(output[i].slice(0,unique*size),size));
  }
  result.setIndex(new T.BufferAttribute(unique<=65536?Uint16Array.from(indices):indices,1));
  return result;
}
