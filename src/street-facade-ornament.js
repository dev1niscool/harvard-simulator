// Address-specific masonry and joinery visible in the retained assessor photographs.
export function streetOrnament(B,f,world,box) {
  const point=(u,y,d)=>world(f,[u,y,d])
  const slab=(l,r,b,t,near,far,c)=>box(B,f,l,r,b,t,near,far,c)
  function plaque(points,back,front,color){
    const a=points.map(([u,y])=>point(u,y,back)),b=points.map(([u,y])=>point(u,y,front))
    for(let k=1;k+1<b.length;k++)B.tri('solid',color,b[0],b[k],b[k+1])
    for(let i=0;i<b.length;i++){
      const j=(i+1)%b.length
      B.quad('solid',color,a[i],a[j],b[j],b[i])
    }
  }
  if(f.id==='376-4'){
    for(const o of f.openings){
      if(o.kind!=='g')continue
      const l=o.left,r=o.right,y=o.head
      plaque([[l-.035,y],[r+.035,y],[r+.17,y+.24],[l-.17,y+.24]],-.006,.105,0xcdbfa9)
      const u=(l+r)*.5
      plaque([[u-.11,y],[u+.11,y],[u+.14,y+.27],[u-.14,y+.27]],.104,.135,0xc1b49e)
      slab(l-.075,r+.075,o.base-.09,o.base,-.01,.125,0xc3b5a4)
    }
  }
  if(f.id!=='389-9')return
  const stone=0xd5cbb7,shadow=0xae9b83,end=15.055
  // The main hall has paired upper sash and three tall arched windows, with
  // raised concentric brick rings whose ends stop at the horizontal spring line.
  for(const o of f.openings){
    if(o.kind!=='a')continue
    const mid=(o.left+o.right)*.5,r=(o.right-o.left)*.5,spring=o.head-o.rise
    for(const [pad,thickness,far,col] of [[.014,.093,.086,0x9b6151],[.17,.12,.104,0xa46756],[.32,.048,.082,0x8b584d]]){
      const arc=(j,p)=>[mid+Math.cos(j*Math.PI/16)*(r+p),spring+Math.sin(j*Math.PI/16)*(o.rise+p)]
      for(let j=0;j<16;j++){
        plaque([arc(j,pad),arc(j,pad+thickness),arc(j+1,pad+thickness),arc(j+1,pad)],.012,far,col)
      }
      for(const sign of [-1,1]){
        const x=mid+sign*(r+pad+thickness*.5)
        slab(x-thickness*.5,x+thickness*.5,spring-.17,spring,.008,far,col)
      }
    }
    slab(o.left-.06,o.right+.06,o.base-.095,o.base,-.01,.132,stone)
  }
  // Four medallions step above the spandrels. A projecting brick rim casts
  // a second shadow behind each pale inset disk.
  for(const u of [.37,4.57,9.38,14.33]){
    for(const [radius,back,front,c] of [[.31,0,.092,0x936151],[.245,.093,.128,stone]]){
      const points=Array.from({length:20},(_,i)=>[u+Math.cos(i*Math.PI/10)*radius,f.height*.411+Math.sin(i*Math.PI/10)*radius])
      plaque(points,back,front,c)
    }
  }
  slab(0,end,f.height-.30,f.height-.19,-.02,.27,stone)
  for(let u=.22;u<end-.1;u+=.48)slab(u-.047,u+.047,f.height-.42,f.height-.30,.11,.22,shadow)
  // The Cambridge survey steps down at the east entrance. The red hall and
  // the lower portico have distinct wall depths, eaves and entrance grades.
  const l=15.06,r=17.81,near=-.50,front=.22,top=4.73
  slab(l-.08,r+.06,top-.32,top-.15,near-.1,front,stone)
  slab(l-.12,r+.1,top-.15,top-.04,near-.12,front+.075,shadow)
  slab(l-.18,r+.16,top-.04,top+.06,near-.16,front+.13,stone)
  for(const x of [l+.14,r-.14]){
    slab(x-.11,x+.11,.08,top-.32,front-.24,front-.02,stone)
    slab(x-.17,x+.17,.04,.37,front-.29,front+.04,stone)
    slab(x-.16,x+.16,top-.51,top-.32,front-.29,front+.04,stone)
  }
  slab(l-.04,r+.04,top+.52,top+.60,front-.20,front+.01,stone)
  for(let u=l+.055;u<r;u+=.185)slab(u-.028,u+.028,top+.06,top+.52,front-.14,front-.06,stone)
}
