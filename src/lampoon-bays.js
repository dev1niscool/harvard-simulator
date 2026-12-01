// Pane boundaries registered on the rectified photographs in
// assets/references/lampoon/texture-credits.csv. Coordinates are source pixels.
const lancets = {
  width:235,height:430,texture:'lamp-gothic',depth:.205,stone:0xbba583,
  lights:[
    [49,74,62,51,71,174],[89,115,59,47,66,174],[132,159,61,49,72,174],
    [50,75,261,260,261,398],[91,116,261,260,261,398],[133,158,261,260,261,398]
  ]
}
const dormer = {
  width:172,height:256,texture:'lamp-dormer',depth:.18,stone:0xb8a48c,
  lights:[[32,58,29,28,29,76],[80,110,28,27,28,76],[37,62,94,92,94,170],[85,112,93,91,93,169]]
}
const plympton = {
  width:390,height:435,texture:'lamp-rear',depth:.255,stone:0x796c56,
  lights:[
    [56,77,258,258,258,284],[83,103,258,258,258,284],[109,128,258,258,258,284],
    [56,77,297,297,297,376],[83,103,297,297,297,376],[109,128,297,297,297,376],
    [278,299,265,265,265,289],[308,327,265,265,265,289],[334,352,267,267,267,291],
    [278,299,299,299,299,386],[308,327,299,299,299,386],[334,353,300,300,300,386]
  ]
}
export const lampPatterns={lancets,dormer,plympton}

// Texture coordinates are continuous across the real wall, its mullions, and
// the photographed glazing recessed behind it. The hollow openings and the
// feathered arch tops share vertices with the corresponding reveal polygons.
export function lampPhotoBays(B,f,u,y,v,w,h,spec){
  const {width:pw,height:ph,texture,depth,stone,lights}=spec
  const place=(x,t,d)=>f.p(u+(x/pw-.5)*w,y+(1-t/ph)*h,d)
  const uv=(x,t)=>[x/pw,1-t/ph]
  function slab(l,r,topL,topR,botL,botR,d,tint){
    if(Math.abs(topL-botL)+Math.abs(topR-botR)<.001)return
    const corners=[[l,topL],[r,topR],[r,botR],[l,botL]]
    B.quad(texture,tint,...corners.map(p=>place(...p,d)),...corners.map(p=>uv(...p)))
  }
  function reveal(x1,t1,x2,t2,color){
    const shade=(hex,factor)=>(Math.round((hex>>16)*factor)<<16)+(Math.round(((hex>>8)&255)*factor)<<8)+Math.round((hex&255)*factor)
    const bands=[[0,.24,color],[.24,.81,shade(color,.73)],[.81,1,shade(color,.51)]]
    for(const [outer,inner,tint] of bands){
      B.quad('solid',tint,place(x1,t1,v-outer*depth),place(x2,t2,v-outer*depth),place(x2,t2,v-inner*depth),place(x1,t1,v-inner*depth))
    }
  }
  function top(q,x){
    const [l,r,a,b,c]=q,mid=(l+r)/2
    return x<mid?a+(b-a)*(x-l)/(mid-l):b+(c-b)*(x-mid)/(r-mid)
  }
  const xs=[...new Set([0,pw,...lights.flatMap(q=>[q[0],(q[0]+q[1])/2,q[1]])])].sort((a,b)=>a-b)
  for(let i=1;i<xs.length;i++){
    const l=xs[i-1],r=xs[i],mid=(r+l)/2
    let t=0
    const apertures=lights.filter(q=>q[0]<mid&&mid<q[1]).sort((a,b)=>a[5]-b[5])
    for(const q of apertures){
      const lt=top(q,l),rt=top(q,r),bottom=q[5]
      slab(l,r,t,t,lt,rt,v,0xffffff)
      slab(l,r,lt,rt,bottom,bottom,v-depth,0xcbd1cd)
      t=bottom
    }
    slab(l,r,t,t,ph,ph,v,0xffffff)
  }
  for(const q of lights){
    const [l,r,a,b,c,bt]=q,m=(l+r)/2
    reveal(l,bt,l,a,stone);reveal(l,a,m,b,0x82735e);reveal(m,b,r,c,0x82735e)
    reveal(r,c,r,bt,stone);reveal(r,bt,l,bt,0xcfbfa3)
  }
}

// Emit the wall between openings. The same boundaries are used for the
// front finish and its underlying shell, keeping brick out of the glass.
export function lampWall(B,f,l,r,b,t,v,cuts,texture='lamp-masonry'){
  const uv=(u,y)=>[u/5.8,y/5.8]
  const xs=[...new Set([l,r,...cuts.flatMap(c=>[Math.max(l,c[0]),Math.min(r,c[1])]).filter(x=>x>l&&x<r)])].sort((a,b)=>a-b)
  for(let i=1;i<xs.length;i++){
    const a=xs[i-1],e=xs[i],m=(a+e)/2
    let y=b
    function strip(lo,hi){
      if(hi<=lo)return
      const q=[[a,lo],[e,lo],[e,hi],[a,hi]]
      B.quad(texture,0xffffff,...q.map(p=>f.p(...p,v)),...q.map(p=>uv(...p)))
    }
    for(const c of cuts.filter(c=>m>c[0]&&m<c[1]&&c[3]>b&&c[2]<t).sort((p,q)=>p[2]-q[2])){
      strip(y,Math.min(t,c[2]));y=Math.max(y,c[3])
    }
    strip(y,t)
  }
}

// Ground-level stone-framed openings on both long elevations have a very
// narrow reveal and a leaded sash, visible from along the pavement.
export function lampLowerBay(B,H,f,u,y,w,h,split=false){
  const {box}=H,edge=.095,depth=.32,back=-depth
  const l=u-w/2,r=u+w/2,t=y+h
  const q=(a,b,c,d,color)=>B.quad('solid',color,a,b,c,d)
  for(const x of [l,r]){
    q(f.p(x,y,.035),f.p(x,t,.035),f.p(x,t,back),f.p(x,y,back),0x96826a)
    box(B,f,x+(x===l?-1:1)*edge/2,y-.055,.045,edge,h+.12,.16,0xd2bea3)
  }
  q(f.p(l,t,.035),f.p(r,t,.035),f.p(r,t,back),f.p(l,t,back),0x786d5c)
  q(f.p(l,y,.035),f.p(r,y,.035),f.p(r,y,back),f.p(l,y,back),0xcbbb9e)
  box(B,f,u,t,.05,w+2*edge,.115,.17,0xc3af90)
  box(B,f,u,y-.1,.065,w+2*edge,.10,.24,0xcbb89b)
  const paneCount=split?3:1
  for(let i=0;i<paneCount;i++){
    const xl=l+i*w/paneCount,xr=l+(i+1)*w/paneCount,mid=(xl+xr)/2
    q(f.p(xl,y,back),f.p(xr,y,back),f.p(xr,t,back),f.p(xl,t,back),i%2?0x40504d:0x4a5650)
    if(i)box(B,f,xl,y,back+.085,.061,h,.13,0xb4a184)
    box(B,f,mid,y,back+.025,.016,h,.023,0x343d39)
    for(let k=1;k<6;k++)box(B,f,mid,y+h*k/6,back+.027,xr-xl,.019,.028,0x535d52)
  }
}
