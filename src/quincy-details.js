// Components shared between Quincy House's three surveyed volumes.
// Frame U follows a measured wall, D faces outdoors. No elevation photograph
// or repeating facade is applied here. Tileable materials cover masonry only.
export function measuredSide(frame,origin,u0,d0,u1,d1){
  const [x,,z]=origin.at(u0,0,d0),[X,,Z]=origin.at(u1,0,d1)
  const f=frame((x+X)/2,(z+Z)/2,z-Z,X-x)
  f.span=Math.hypot(X-x,Z-z)
  return f
}

export function masonry(B,f,l,r,b,t,d,modern=false){
  if(r-l<.0001||t-b<.0001)return
  const points=[[l,b],[r,b],[r,t],[l,t]]
  const mat='../textures/kirk-masonry'
  const uv=([u,y])=>modern?[u/5.38,y/4.84]:[u/5.6,y/4.9]
  for(const idx of [[0,1,2],[0,2,3]])B.tri(mat,modern?0xd6b9b1:0xfff5f0,idx.map(k=>f.at(...points[k],d)),idx.map(k=>uv(points[k])))
}

export function revealBox(B,f,u,b,w,h,d,back,color){
  const l=u-w/2,r=u+w/2,t=b+h
  const corners=[[l,b],[r,b],[r,t],[l,t]]
  for(let i=0;i<4;i++){
    const p=corners[i],q=corners[(i+1)%4]
    B.quad('solid',color,f.at(...p,d),f.at(...q,d),f.at(...q,back),f.at(...p,back))
  }
}

// The measured aperture is its own mesh surface behind the wall plane.
// Window optics reuses the campus room atlas and the River House environment.
// Framing, vents, handrails and muntins are independent of that shader.
export function room(B,f,u,b,w,h,d,tint=0xd6d9d5){
  B.panel(f,'solid-quincy-room',u,b,d,w,h,tint)
}

export function glassDoor(B,f,u,b,w,h,d){
  const rail=0x463f39
  room(B,f,u,b,w,h,d,0x8d9696)
  for(const x of [-.5,0,.5])B.block(f,u+x*w,b,d+.026,.075,h,.095,rail)
  for(const y of [0,h-.095])B.block(f,u,b+y,d+.026,w,.095,.095,rail)
  for(const s of [-1,1]){
    B.block(f,u+s*w*.25,b+.83,d+.071,w*.46,.074,.06,rail)
    B.block(f,u+s*.127,b+.82,d+.125,.037,.48,.053,0xc2b7a3)
  }
}
