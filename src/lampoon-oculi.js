// Pixel coordinates register the modeled openings to the 320 × 448 photograph
// of the west elevation. Horizontal coordinates follow the curve of the tower.
const width=320, height=448
const eyes=[
  {x:95.3,y:35.6,rx:29.1,ry:29.3,glassX:98.4},
  {x:225.7,y:35.9,rx:29.6,ry:29.5,glassX:222.4}
]
const small={x:158.8,y:212.4,rx:50,ry:48}
const ivory=0xffffff

export function lampoonTowerFace(B,west,photo,rad){
  const radius=rad+.085
  const uv=([x,y])=>[x/width,1-y/height]
  function point([x,y],d=0){
    const angle=(x/width-.5)*1.96
    return west.p(Math.sin(angle)*(radius+d),8.90-y*7.55/height,Math.cos(angle)*(radius+d))
  }
  function face(a,b,c,d,depth=0){
    B.quad(photo,ivory,point(a,depth),point(b,depth),point(c,depth),point(d,depth),uv(a),uv(b),uv(c),uv(d))
  }
  const holes=[...eyes,small]
  // The new portal, chairs and staircase replace the photograph below
  // the flagstaff. End the atlas mesh along the lower window's trim.
  const horizontal=new Set([0,width]),vertical=new Set([0,small.y+small.ry])
  for(let j=1;j<30;j++)horizontal.add(j*width/30)
  for(const h of holes){
    horizontal.add(h.x-h.rx);horizontal.add(h.x+h.rx)
    vertical.add(h.y-h.ry);vertical.add(h.y+h.ry)
  }
  const xs=[...horizontal].sort((a,b)=>a-b),ys=[...vertical].sort((a,b)=>a-b)
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    const left=xs[i-1],right=xs[i],top=ys[j-1],bottom=ys[j]
    if(holes.some(h=>Math.abs((left+right)/2-h.x)<h.rx&&Math.abs((top+bottom)/2-h.y)<h.ry))continue
    face([left,bottom],[right,bottom],[right,top],[left,top])
  }

  // Successive contours form the projecting limestone surround, recessed bore
  // and inner glazing stop. The wall and the photographed trim share UVs.
  const segments=40
  function contour(h,rx,ry,shape='ellipse',count=segments){
    return Array.from({length:count},(_,i)=>{
      const a=i*Math.PI*2/count,dx=Math.cos(a),dy=Math.sin(a)
      const scale=shape==='square'?Math.max(Math.abs(dx),Math.abs(dy)):
        shape==='diamond'?Math.abs(dx)+Math.abs(dy):1
      return [h.x+rx*dx/scale,h.y+ry*dy/scale]
    })
  }
  const same=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])<1e-8
  function band(a,da,b,db,material=photo,color=ivory){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      if(da===db&&same(a[i],b[i]))B.tri(material,color,point(a[i],da),point(a[j],da),point(b[j],db),uv(a[i]),uv(a[j]),uv(b[j]))
      else if(da===db&&same(a[j],b[j]))B.tri(material,color,point(a[i],da),point(b[j],db),point(b[i],db),uv(a[i]),uv(b[j]),uv(b[i]))
      else B.quad(material,color,point(a[i],da),point(a[j],da),point(b[j],db),point(b[i],db),uv(a[i]),uv(a[j]),uv(b[j]),uv(b[i]))
    }
  }
  // Raised metal bars have modeled side faces on both sides of the visible bar.
  function bar(a,b,half,depth,front,color){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[1]-a[1])*half/length,dy=(a[0]-b[0])*half/length
    const outline=[[a[0]+dx,a[1]+dy],[b[0]+dx,b[1]+dy],[b[0]-dx,b[1]-dy],[a[0]-dx,a[1]-dy]]
    band(outline,depth,outline,front,'solid',color)
    B.quad('solid',color,...outline.map(p=>point(p,front)))
  }
  for(const h of eyes){
    const envelope=contour(h,h.rx,h.ry,'square')
    const diamond=contour(h,h.rx,h.ry,'diamond')
    const beveled=contour(h,h.rx-2.4,h.ry-2.6,'diamond')
    const mouth=contour(h,16,16.5),rebate=contour(h,14.3,15),stop=contour(h,13,13.7),pane=contour(h,12.2,12.7)
    band(envelope,0,diamond,0)
    band(diamond,0,beveled,.065)
    band(beveled,.065,mouth,.074)
    band(mouth,.074,rebate,.023,'solid',0xb29d7f)
    band(rebate,.023,stop,-.155,'solid',0x776a59)
    band(stop,-.155,pane,-.186,'solid',0x685f4f)
    const glazing=[h.glassX,h.y+1]
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments
      // Sample the glass alone, keeping the photographed reflections in each eye.
      const glassUV=([x,y])=>uv([glazing[0]+(x-h.x)*.63,glazing[1]+(y-h.y)*.68])
      B.tri(photo,ivory,point([h.x,h.y],-.218),point(pane[i],-.218),point(pane[j],-.218),uv(glazing),glassUV(pane[i]),glassUV(pane[j]))
    }
    band(pane,-.186,pane,-.218,'solid',0x574e40)
    bar([h.x,h.y-12.4],[h.x,h.y+12.4],.36,-.212,-.196,0x534f46)
    bar([h.x-11.6,h.y+1.6],[h.x+11.6,h.y+1.6],.33,-.212,-.196,0x534f46)
  }

  // The middle window has a shallow arched head, flanking stone jambs and a
  // flagstaff emerging above the stepped sill. It is separate from the door.
  const head=[[-1,1],[-1,-.76],[-.88,-.85],[-.64,-.93],[-.33,-.983],[0,-1],[.33,-.983],[.64,-.93],[.88,-.85],[1,-.76],[1,1]]
  const profile=(rx,ry,y)=>head.map(([x,v])=>[small.x+x*rx,y+v*ry])
  const inside=profile(14.2,26.3,213.7),stop=profile(13.1,25.1,213.7)
  const square=head.map(([x,y])=>[small.x+x*small.rx,small.y+(y===1?1:-1)*small.ry])
  const surround=head.map(([x,y])=>[small.x+x*33.8,small.y+(y===1?1:-1)*43])
  // Include the straight upper corners in the arch-shaped loop so the edge of
  // the photographic patch lines up with the adjacent unbroken masonry.
  band(square,0,surround,.053)
  band(surround,.053,inside,.117)
  band(inside,.117,stop,-.162,'solid',0xaa9578)
  const pane=profile(12.4,24.6,213.7)
  band(stop,-.162,pane,-.19,'solid',0x665747)
  const center=[small.x,214.1]
  for(let i=0;i<pane.length;i++){
    const j=(i+1)%pane.length
    B.tri('solid',pane[i][0]>small.x?0x4f6569:0x586c70,point(center,-.216),point(pane[i],-.216),point(pane[j],-.216))
  }
  band(pane,-.19,pane,-.216,'solid',0x665747)
  bar([small.x,190],[small.x,238],.60,-.205,-.175,0x5e584d)
  bar([small.x-12.1,213.0],[small.x+12.1,213.0],.52,-.205,-.175,0x5e584d)
  // The short projecting staff, seen almost end-on from Freedom Square.
  const foot=[158.4,247.0],tip=[150.8,189.2]
  const footLoop=contour({x:foot[0],y:foot[1]},2.25,2.2,'ellipse',12)
  const tipLoop=contour({x:tip[0],y:tip[1]},2.65,2.6,'ellipse',12)
  band(footLoop,.145,tipLoop,.66,'solid',0xbaaf99)
  const cap=contour({x:tip[0],y:tip[1]},3.5,3.2,'ellipse',12)
  band(tipLoop,.66,cap,.687,'solid',0xd6d1c0)
  for(let i=0;i<cap.length;i++)B.tri('solid',0xc5c1b0,point(tip,.69),point(cap[i],.687),point(cap[(i+1)%cap.length],.687))
}
