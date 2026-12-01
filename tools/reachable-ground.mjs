// Flood the shared one-metre navigation grid from an outdoor starting point.
import {puseyOpen} from '../src/pusey.js';
export function connectedGround(world,nav,start){
  const [l,t,r,b]=world.meta.bounds;
  const west=Math.floor(l),north=Math.floor(t),width=Math.ceil(r)-west+1,height=Math.ceil(b)-north+1;
  const state=new Uint8Array(width*height),queue=new Int32Array(width*height);
  const index=(x,z)=>Math.round(x)-west+(Math.round(z)-north)*width;
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=west+i,z=north+j;
    if(nav.open(x,z)&&puseyOpen(x,z))state[i+j*width]=1;
  }
  let head=0,tail=0;const seed=index(...start);
  if(state[seed]!==1)throw Error('The Yard starting point is blocked');
  queue[tail++]=seed;state[seed]=2;
  while(head<tail){
    const k=queue[head++];
    for(const n of [k-1,k+1,k-width,k+width]){
      if(n<0||n>=state.length||state[n]!==1||Math.abs(n%width-k%width)>1)continue;
      state[n]=2;queue[tail++]=n;
    }
  }
  return (x,z)=>state[index(x,z)]===2;
}
