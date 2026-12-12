import {jefesFronts,jefesPaving,jefesGrade,jefesPavingFaces,jefesRise} from './jefes-layout.js';

// Local d is distance out toward the street. The JFK photograph shows the
// dark curb, iron covers and one blue cart against the pier between the doors
// and display. The warmer Brattle brick appears under both display windows.
export function addElJefesSidewalk(T,group){
  const paving={positions:[],uv:[]},road={positions:[],uv:[]},fixtures={positions:[],colors:[]};
  const stone={},tone=n=>stone[n]??(stone[n]=new T.Color(n));
  const pavementY=jefesPaving.height+jefesRise;
  function quad(out,c,face,uv){
    for(const k of [0,1,2,0,2,3]){
      out.positions.push(...face[k]);
      if(uv)out.uv.push(...uv[k]);
      if(out.colors){const p=tone(c);out.colors.push(p.r,p.g,p.b)}
    }
  }
  const at=(F,t,y,d)=>F.at(t,y,-d);
  function slab(F,left,right,near,far,y,color){
    quad(fixtures,color,[at(F,left,y,near),at(F,right,y,near),at(F,right,y,far),at(F,left,y,far)]);
  }
  for(const [id,F] of Object.entries(jefesFronts)){
    const jfk=id==='jfk',sections=jefesPaving[id];
    jefesPavingFaces(id,(kind,points,corners)=>{
      if(kind==='brick')quad(paving,null,points,corners.map(([u,d])=>[d/2.5,u/2.5]));
      else quad(road,null,points,points.map(([x,,z])=>[x/5,-z/5]));
    });
    for(let i=1;i<sections.length;i++){
      const [l,n1,f1]=sections[i-1],[r,n2,f2]=sections[i];
      // Wear bevel on the surveyed curb. The utility covers sit over the
      // level part of the grade in front of the display, not on a ramp.
      const top=jefesPaving.height+.001,profile=[[f1-.12,f2-.12,top],[f1-.015,f2-.015,top],[f1,f2,top-.016],[f1,f2,.032]];
      const a=jfk?jefesGrade(l):0,b=jfk?jefesGrade(r):0;
      for(let j=1;j<profile.length;j++){
        const [dl,dr,y]=profile[j-1],[el,er,h]=profile[j];
        quad(fixtures,j===3?0x555351:jfk?0x66635e:0xaaa39a,[at(F,l,y+a,dl),at(F,r,y+b,dr),at(F,r,h+b,er),at(F,l,h+a,el)]);
      }
      if(jfk&&(r<=0||l>=F.width))quad(fixtures,0x71665b,[at(F,l,.02,n1),at(F,r,.02,n2),
        at(F,r,jefesPaving.height+b,n2),at(F,l,jefesPaving.height+a,n1)]);
    }
  }
  const F=jefesFronts.jfk;
  // The two iron utility covers are flush with the pavers, close to the curb.
  function cover(u,d,w,h,drain){
    slab(F,u-w/2-.028,u+w/2+.028,d-h/2-.028,d+h/2+.028,pavementY+.002,0x484a45);
    slab(F,u-w/2,u+w/2,d-h/2,d+h/2,pavementY+.004,drain?0x393b39:0x858782);
    const n=drain?Math.round(w/.039):Math.round(w/.076);
    for(let j=1;j<n;j++){
      const x=u-w/2+j*w/n;
      if(drain)slab(F,x-.006,x+.006,d-h/2+.028,d+h/2-.028,pavementY+.006,0x73736b);
      else for(let k=0;k<6;k++){
        const z=d-h/2+.065+k*(h-.10)/6+(j%2)*.032;
        quad(fixtures,0xa7a8a0,[at(F,x-.011,pavementY+.006,z),at(F,x,pavementY+.006,z+.033),
          at(F,x+.011,pavementY+.006,z+.043),at(F,x,pavementY+.006,z+.009)]);
      }
    }
  }
  cover(6.15,3.03,.97,.99,false);cover(1.35,3.21,1.32,.82,true);

  // Blue two-wheeled cart in the user-supplied JFK image. The lip, hinged lid,
  // molded body and black wheels share one colored mesh with the curb and covers.
  const u0=4.38,d0=.56,w=.67,dep=.58;
  function sides(y,rx,rz,c,y2,rx2,rz2){
    const poly=(y,a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>at(F,u0+x,pavementY+y,d0+z));
    const a=poly(y,rx,rz),b=poly(y2,rx2,rz2);
    for(let j=0;j<4;j++)quad(fixtures,c,[a[j],a[(j+1)%4],b[(j+1)%4],b[j]]);
    return b;
  }
  sides(.055,w*.36,dep*.40,0x236bb4,.13,w*.40,dep*.43);
  sides(.13,w*.40,dep*.43,0x2164a5,.91,w*.475,dep*.48);
  sides(.84,w*.475,dep*.48,0x265d8d,.90,w*.503,dep*.50);
  sides(.90,w*.503,dep*.50,0x2873b6,.952,w*.53,dep*.525);
  const top=sides(.952,w*.52,dep*.52,0x213647,.976,w*.51,dep*.51);quad(fixtures,0x374349,top);
  for(const x of [-.18,.18])slab(F,u0+x-.014,u0+x+.014,d0-.18,d0+.13,pavementY+.98,0x48515a);
  function wheel(t){
    const n=12,cy=pavementY+.128,cd=d0-.15;
    const circ=(i,x,r)=>at(F,x,cy+r*Math.sin(i*2*Math.PI/n),cd+r*Math.cos(i*2*Math.PI/n));
    const outward=t<u0?-.033:.033;
    for(let i=0;i<n;i++){
      quad(fixtures,0x242624,[circ(i,t-outward,.118),circ(i+1,t-outward,.118),circ(i+1,t+outward,.118),circ(i,t+outward,.118)]);
      quad(fixtures,0x353a39,[circ(i,t+outward,.118),circ(i+1,t+outward,.118),circ(i+1,t+outward,.033),circ(i,t+outward,.033)]);
      if(i%2===0)quad(fixtures,0x181e20,[circ(i,t+outward*1.03,.089),circ(i+1,t+outward*1.03,.089),circ(i+1,t+outward*1.03,.06),circ(i,t+outward*1.03,.06)]);
    }
  }
  wheel(u0-w*.42);wheel(u0+w*.42);
  // Three light painted arrows form the small recycling mark on the cart face.
  const badge=(x,y)=>at(F,u0+x,pavementY+.735+y,d0+.281);
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3,cs=Math.cos(angle),sn=Math.sin(angle),p=(a,b)=>badge(a*cs-b*sn,a*sn+b*cs);
    quad(fixtures,0xd8e0d8,[p(-.040,.020),p(.010,.020),p(.010,.035),p(-.031,.035)]);
    quad(fixtures,0xd8e0d8,[p(.007,.011),p(.036,.028),p(.007,.047),p(.007,.011)]);
  }
  function mesh(b,material,label){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
    if(b.uv)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    if(b.colors)g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.name=label;m.receiveShadow=true;m.castShadow=b===fixtures;group.add(m);return m;
  }
  function paved(surface,file,tint,label){
    let map=null;
    if(typeof document!=='undefined'){
      map=new T.TextureLoader().load(new URL('../assets/environment/'+file+'.webp',import.meta.url).href);
      map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    }
    mesh(surface,new T.MeshLambertMaterial({map,color:tint,side:T.DoubleSide}),label);
  }
  paved(paving,'pavers',0xf1e6de,'El Jefe’s brick sidewalk at both entrances');
  paved(road,'asphalt',0xffffff,'JFK Street • graded approach');
  mesh(fixtures,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}), 'El Jefe’s granite curbs, iron covers and blue recycling cart');
}
