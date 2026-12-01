// Register the Standish courtyard photograph to the 32.4 m measured elevation.
// The masonry, jambs, sash, three balconies, entrance steps and pediment each
// occupy their own depth plane. Atlas coordinates remain continuous across them.
export function addStandishFront(B, f, collider) {
  B.setHouse('Standish Hall courtyard front');
  const width=32.4, height=13.6, middle=.30, stone=0xbbab90;
  const uv=(x,y)=>[(x+width/2)/width,y/height];
  function face(l,base,r,top,d) {
    if(r<=l || top<=base)return;
    const a=f.at(l,base,d),b=f.at(r,base,d),c=f.at(r,top,d),e=f.at(l,top,d);
    B.tri('standish-front',0xffffff,[a,b,e],[uv(l,base),uv(r,base),uv(l,top)]);
    B.tri('standish-front',0xffffff,[b,c,e],[uv(r,base),uv(r,top),uv(l,top)]);
  }
  const bays=[-15.1,-12.54,-10.28,-7.91,-5.43,-2.39,.30,2.87,6.04,8.57,11.12,13.66,15.95];
  const levels=[[1.18,3.50],[5.02,7.03],[8.36,9.93],[11.59,12.66]];
  function part(l,r,d) {
    let lower=.03;
    for(let j=0;j<levels.length;j++) {
      const [base,top]=levels[j];
      // At the ground floor the green fanlit door descends to the third tread.
      const doorBay=Math.abs(l+4.13)<.01&&j===0, bottom=doorBay?.35:base;
      face(l,lower,r,bottom,d);
      let x=l;
      for(const center of bays) {
        if(center<=l||center>=r)continue;
        const isDoor=j===0&&center===middle;
        const half=isDoor?.78:j===0?.70:j===1?.62:.52;
        const a=Math.max(l,center-half),b=Math.min(r,center+half),sill=isDoor?.35:base;
        face(x,bottom,a,top,d);face(a,bottom,b,sill,d);
        const inset=d-(isDoor?.32:.19);
        face(a,sill,b,top,inset);
        for(const u of [a,b])B.quad('solid',0x8c7262,f.at(u,sill,inset),f.at(u,sill,d),f.at(u,top,d),f.at(u,top,inset));
        B.quad('solid',stone,f.at(a,sill,inset),f.at(b,sill,inset),f.at(b,sill,d+.048),f.at(a,sill,d+.048));
        B.quad('solid',0x836f60,f.at(a,top,inset),f.at(a,top,d),f.at(b,top,d),f.at(b,top,inset));
        x=b;
      }
      face(x,bottom,r,top,d);lower=top;
    }
    face(l,lower,r,height,d);
  }
  part(-16.20,-4.13,.19);part(-4.13,4.88,.54);part(4.88,16.20,.19);
  for(const u of [-4.13,4.88])B.quad('solid',0xa18470,f.at(u,.03,.19),f.at(u,.03,.54),f.at(u,10.60,.54),f.at(u,10.60,.19));
  collider(f,0,.05,.09,width,13.52,.19);
  // The room-height centre windows have separate small projecting iron balconies.
  for(const x of [-2.39,.30,2.87]){
    B.block(f,x,4.75,.74,1.56,.13,.58,stone);
    B.block(f,x,5.32,.975,1.45,.041,.05,0x383732);
    B.block(f,x,4.96,.975,1.42,.035,.045,0x383732);
    for(let i=0;i<11;i++)B.block(f,x-.69+i*.138,4.89,.97,.022,.48,.032,0x393832);
    for(const u of [x-.70,x+.70])B.block(f,u,5.32,.76,.03,.04,.42,0x393832);
  }
  B.block(f,middle,10.08,.58,9.03,.12,.49,stone);
  B.block(f,middle,10.24,.65,9.19,.16,.59,0xcbba9e);
  for(let i=0;i<21;i++)B.block(f,middle+(i-10)*.423,10.07,.88,.099,.12,.13,0xd2c3a9);
  const left=middle-4.82,right=middle+4.82,base=10.48,apex=12.98;
  B.tri('standish-pediment',0xffffff,[f.at(left,base,.81),f.at(right,base,.81),f.at(middle,apex,.81)],[[.015,.17],[.985,.17],[.50,.92]]);
  for(const x of [left,right]){
    B.quad('solid',0xc6b79c,f.at(x,base,.87),f.at(middle,apex,.87),f.at(middle,apex+.11,.91),f.at(x,base+.11,.91));
    B.quad('solid',0x857d70,f.at(x,base+.11,.91),f.at(middle,apex+.11,.91),f.at(middle,apex+.13,.18),f.at(x,base+.13,.18));
  }
  for(const [y,d,w] of [[.03,1.59,3.42],[.13,1.36,3.24],[.24,1.13,3.12]]) B.block(f,middle,y,d,w,.11,.48,stone);
}
