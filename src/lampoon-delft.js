// Bow Street vestibule. Original brushwork after the blue and manganese tiles
// in the September walk-through (08:25:43–54 and 08:29:49–52). One atlas,
// one batch. Only the geography of the patterns is reconstructed.
const unit=128,cols=8,rows=10
const blue='#204572',wine='#764254'
function paintedTiles(){
  const canvas=document.createElement('canvas')
  canvas.width=cols*unit;canvas.height=rows*unit
  const c=canvas.getContext('2d')
  c.lineJoin=c.lineCap='round'
  let seed=1909
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const stroke=(path,width=1.7,alpha=.9)=>{
    c.globalAlpha=alpha;c.lineWidth=width;c.stroke(new Path2D(path))
  }
  const fill=(path,alpha=.8)=>{
    c.globalAlpha=alpha;c.fill(new Path2D(path))
  }
  function place(x,y,s,rotation,draw){
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(s,s);draw();c.restore()
  }
  function wave(x,y,w){
    stroke(`M${x} ${y}q${w*.35} -1.5 ${w} .3`,rand()*2+.8,rand()*.51+.31)
  }
  function tree(){
    stroke('M-3 0Q0 -8 1 -30 M-1 -7L-9 -23 M1 -16L8 -33',3)
    for(let k=0;k<46;k++){
      const y=rand()-.5
      stroke(`M${(rand()-.53)*24*(1.28-Math.abs(y))} ${y*29-27}q4 -2 5 1`,1+rand()*5,.25+rand()*.53)
    }
  }
  function house(){
    stroke('M-15 0V-13L-8 -28H12L20 -12V0 M-8 -28L0 -12H20M0 -12V0 M9 -24V-33H13V-26')
    fill('M-7 -28H12L20 -12H0Z',.68)
    fill('M-11 0V-10H-6V0M5 -3V-10H8V-3M13 -3V-10H16V-3')
    stroke('M0 -11H20V-2H0Z',2,.35)
  }
  function mill(){
    stroke('M-12 0L-8 -26H8L12 0 M-16 -24V-40L-5 -51H6L16 -41V-24Z M-7 -24V-41L2 -49')
    fill('M-18 -40L-6 -52H5L18 -40Z M-16 -40H-6V-25H-16Z M-10 0L-7 -23H0V0Z',.73)
    stroke('M-16 -29H-7 M-5 -33V-28 M9 -33V-28 M4 -4V-13',3)
    for(let k=0;k<4;k++)place(2,-36,1,k*Math.PI/2+.65,()=>{
      stroke('M0 0V-44H-6V-10H0',2)
      fill('M0 -40H-6V-15H0Z',.48)
      stroke('M0 -34H-6M-6 -25H0 M0 -18H-6',1.3)
    })
  }
  function boat(){
    stroke('M-23 -6Q1 0 19 -6 M-3 -4V-49 M-20 -8L-3 -42M-3 -39L17 -6')
    fill('M-24 -6Q-5 -1 20 -6L13 0H-18Z M-1 -41Q2 -16 -2 -7L17 -9Z M-5 -33L-18 -9L-6 -12Z',.74)
    fill('M-3 -49Q3 -52 12 -47L-3 -45')
  }
  // Every tile has a slightly different wash, horizon and distant details.
  function landscape(i){
    const v=i%4,horizon=85+rand()*6
    c.save()
    c.translate(0,horizon)
    for(let k=0;k<32;k++)wave(4+rand()*99,rand()*25-4,rand()*20)
    stroke('M4 -3Q21 -1 47 -4T124 -5 M8 1Q25 -1 62 1T113 -2',2.5,.7)
    for(let j=0;j<3;j++)place(22+rand()*86,-6,.21+rand()*.21,0,j===1?house:tree)
    if(v===0)place(58,-4,.98,rand()*.08-.04,mill)
    if(v===1)place(56,-3,1.16,0,house)
    if(v===2)place(58,2,1.33,rand()*.1,boat)
    if(v===3)place(57,-5,1.52,0,tree)
    place(23,-2,.64+rand()*.29,0,v>1?house:tree)
    place(90,-3,.64+rand()*.22,0,v===1?tree:house)
    place(22+rand()*66,15,.24+rand()*.25,0,boat)
    for(let j=0;j<3;j++)place(21+j*31,-56-rand()*15,.5+rand()*.5,0,()=>stroke('M0 1Q3 -2 6 3Q9 -1 12 0',1.4,.8))
    c.restore()
  }
  const leaf=()=>{
    fill('M0 0Q-11 -7 0 -34Q11 -12 0 0',.66)
    stroke('M0 0Q4 -16 0 -32M0 -3Q-9 -12 -1 -25 M0 -9L6 -18',1.3)
  }
  function bloom(){
    for(let i=0;i<9;i++)place(0,0,1,i*Math.PI*2/9,()=>{
      fill('M0 -6Q-23 -28 -1 -30Q15 -24 0 -6',rand()*.41+.31)
      stroke('M0 -6Q-23 -28 -1 -30Q15 -24 0 -6 M-1 -8L-4 -24 M-3 -12Q-6 -16 -6 -19',1.9)
    })
    fill('M-10 0A10 10 0 1 1 10 0A10 10 0 1 1 -10 0')
  }
  for(let i=0;i<24;i++){
    c.save();c.translate(i%cols*unit,Math.floor(i/cols)*unit)
    c.globalAlpha=1
    c.fillStyle=['#f3e8d6','#fff8ec','#f7f0e7','#f1e7cd'][i%4]
    c.fillRect(0,0,unit,unit)
    c.strokeStyle=c.fillStyle=i>15?wine:blue
    for(let j=0;j<4;j++){
      stroke('M3 14Q8 6 12 12Q7 10 9 16 M14 3Q8 6 12 12Q10 7 16 9',1.9,.57)
      c.translate(unit,0);c.rotate(Math.PI/2)
    }
    if(i>=4)landscape(i)
    c.restore()
  }
  // Seven rows of six tiles form a continuous vase panel in the middle of
  // the back wall. Leaves, petals and both scroll handles cross the joints.
  c.translate(0,unit*3);c.scale(unit/100,unit/100)
  c.fillStyle='#f8efe1';c.fillRect(0,0,600,700)
  c.strokeStyle=c.fillStyle=blue
  stroke('M5 5H595V695H5Z M48 48H552V652H48Z M54 54H546V646H54Z',4)
  for(const [x,y,ang,len] of [[0,0,0,6],[600,0,Math.PI/2,7],[600,700,Math.PI,6],[0,700,-Math.PI/2,7]]){
    place(x,y,1,ang,()=>{
      for(let j=0;j<len;j++)place(j*100,0,1,0,()=>{
        place(26,25,.6,.14,bloom)
        stroke('M42 23C79 59 105 12 80 14Q62 13 72 28 M42 23Q56 8 81 11',3.1)
        place(53,18,.65,1.25,leaf);place(61,32,.78,-1.58,leaf)
      })
    })
  }
  c.translate(300,0)
  const flowers=[[-145,182,1.19],[-85,257,1.43],[0,120,1.46],[103,150,1.2],[165,230,1.08],[36,227,1.36],[-76,132,.79]]
  for(const [x,y,k] of flowers){
    stroke(`M0 350Q${x*.63} ${y+42} ${x} ${y}`,5)
    for(let j=0;j<6;j++)place(x*(1-j/7),y+(333-y)*j/7,1.1+rand(),(j%2?1:-1)*(.7+rand()),leaf)
    place(x,y,k,rand(),bloom)
  }
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    const handle='M86 366C157 296 226 348 181 388C150 413 136 366 166 371 M189 377C176 421 121 379 96 451'
    stroke(handle,18,.43);stroke(handle,4)
    stroke('M95 366C162 321 177 349 187 356 M101 441C133 385 158 395 179 384',4)
    const foot='M12 478C214 488 190 616 112 607C64 602 84 551 115 568Q126 573 114 586'
    stroke(foot,15,.56);stroke(foot,3.4)
    place(134,513,1.3,-.43,leaf);place(153,540,1.83,.41,leaf)
    place(132,555,1.11,-.67,leaf)
    c.restore()
  }
  fill('M-91 334Q-50 365 -91 386C-127 417 -52 467 -22 469V488H22V469C52 467 127 417 91 386Q50 365 91 334Z',.66)
  stroke('M-91 334Q-50 365 -91 386C-127 417 -52 467 -22 469V488H22V469C52 467 127 417 91 386Q50 365 91 334Z M-106 334H106 M-91 346H91M-35 478H35',8)
  fill('M0 491Q-71 577 0 599Q71 577 0 491 M-179 623Q0 598 179 623Z')
  c.strokeStyle='#ebe6da'
  stroke('M-72 362Q0 380 72 362M-77 397Q0 391 77 397 M-61 424Q0 407 61 424 M-40 434Q0 442 40 434 M0 516Q-21 559 -7 577',5,.77)
  for(let i=-2;i<3;i++)place(i*24,382,.29,.1,bloom)
  // The large roundel between the scroll feet holds a miniature seascape.
  c.beginPath();c.arc(0,553,52,0,Math.PI*2)
  c.lineWidth=5;c.globalAlpha=1;c.fillStyle='#f4ebdd';c.strokeStyle=blue;c.fill();c.stroke()
  c.save();c.clip()
  c.fillStyle=blue
  place(-54,494,.85,0,()=>landscape(6))
  c.restore()
  // Minor variations in the firing soften the contours of the brushwork.
  c.resetTransform();c.globalAlpha=.064;c.fillStyle='#562d0d'
  for(let i=0;i<13000;i++)c.fillRect(rand()*canvas.width,rand()*canvas.height,.65+rand()*2,.5+rand()*2)
  return canvas
}

// A shallow convex glaze carries a moving highlight from the side door.
// Use the tile's own coordinates for bevels to keep them out of the atlas.
function porcelain(T,root){
  if(typeof document==='undefined'||!document.createElement)return
  const map=new T.CanvasTexture(paintedTiles())
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const positions=[],uv=[],tiles=[],indices=[]
  function wall(x1,z1,x2,z2,count,type='',bottom=0,top=22){
    for(let j=bottom;j<top;j++)for(let i=0;i<count;i++){
      const rnd=(i*977+j*131+47*i*j+17*count)%257
      let k=rnd%4
      if(type!=='cream'){
        if(j<7)k=16+rnd%8
        else if(type==='mill')k=4+(rnd%3)*4
        else if(j===7||((j+i)%2&&j>8))k=4+rnd%12
      }
      let col=k%cols,row=Math.floor(k/cols)
      if(type==='mural'&&i>=5&&i<11&&j>=9&&j<16){
        col=i-5;row=3+15-j
      }
      const start=positions.length/3
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const f=(i+u)/count
        positions.push(x1+(x2-x1)*f,1.43+.136*(j+v),z1+(z2-z1)*f)
        uv.push((col+.012+.976*u)/cols,1-(row+.988-.976*v)/rows)
        tiles.push(u,v,rnd/257)
      }
      indices.push(start,start+1,start+2,start,start+2,start+3)
    }
  }
  wall(4.063,2.365,1.997,2.365,16,'mural')
  wall(2.005,2.37,2.005,.512,14)
  wall(4.061,-.01,4.061,2.37,18)
  wall(3.90,-2.217,5.858,-2.217,15,'mill')
  wall(5.831,-2.23,5.831,-1.951,2,'mill')
  wall(5.831,-.352,5.831,.052,3)
  wall(5.831,-1.951,5.831,-.352,12,'',18)
  wall(2.33,-2.191,3.94,-2.191,12,'',18)
  wall(3.96,-1.98,5.187,-1.98,9,'cream',6)
  wall(5.187,-1.98,5.187,-2.22,2,'cream',6)
  wall(3.96,-2.22,3.96,-1.98,2,'cream',6)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('tile',new T.Float32BufferAttribute(tiles,3))
  geo.setIndex(indices)
  const mat=new T.ShaderMaterial({
    uniforms:{pigment:{value:map}},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec3 tile;
      varying vec3 pos,cell;
      varying vec2 imageUV;
      void main(){
        pos=position;cell=tile;imageUV=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 pos,cell;
      varying vec2 imageUV;
      uniform mat4 modelMatrix;
      uniform sampler2D pigment;
      void main(){
        vec2 q=cell.xy-.5;
        vec2 edge=.5-abs(q);
        float dist=min(edge.x,edge.y);
        float aa=max(.001,fwidth(dist)*.67);
        float ceramic=smoothstep(.011-aa,.014+aa,dist);
        vec3 pigmentRGB=texture2D(pigment,imageUV).rgb;
        vec3 rgb=mix(vec3(.17,.132,.108),pigmentRGB*(.89+.11*cell.z),ceramic);
        vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
        vec2 bevel=q*(.06+.53*exp(-edge*51.));
        vec3 axis=vec3(n.z,0.,-n.x);
        n=normalize(n+axis*(bevel.x+.038*(cell.z-.5))+vec3(0.,bevel.y+.014*sin(cell.z*18.),0.));
        vec3 eye=normalize((cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-pos);
        vec3 lamp=vec3(3.16,3.13,-1.27)-pos;
        vec3 reflection=reflect(-eye,n);
        float gleam=max(0.,dot(reflection,normalize(lamp)));
        float spec=.18*pow(gleam,151.)+.038*pow(gleam,28.);
        float topLight=pow(max(0.,dot(reflection,normalize(vec3(3.1,4.23,.68)-pos))),42.);
        float falloff=.38+.5*max(dot(n,normalize(lamp)),0.)/(1.+.056*dot(lamp,lamp));
        float ao=.56+.44*smoothstep(1.4,2.56,pos.y);
        float corner=2.36-pos.z+min(abs(pos.x-2.),abs(pos.x-4.06));
        ao*=.68+.32*smoothstep(0.,.52,corner);
        ao*=1.-.38*smoothstep(3.73,4.49,pos.y);
        rgb*=vec3(1.,.868,.818)*ao*falloff;
        rgb+=ceramic*(vec3(.86,.94,1.)*spec+vec3(1.,.78,.58)*topLight*.065);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Bow Street · hand-painted Delft tilework'
  mesh.userData.noPlayerCollision=true
  root.add(mesh)
}

export function addBowVestibule(B){
  B.textureMesh?.(porcelain)
  const oak=0x4b2721,bronze=0xae7a44,cream=0xc3b39e,steel=0x5d5352
  // Corner beads, skirting and crown. The outer edge still clears both
  // routes around the stone stair and the full width of the office door.
  for(const [y,h] of [[1.449,.09],[4.386,.102],[4.318,.035]]){
    B.box(3.034,y,2.344,2.136,h,.075,oak,'wood')
    B.box(2.024,y,1.433,.068,h,1.86,oak,'wood')
    B.box(4.036,y,1.182,.067,h,2.378,oak,'wood')
    B.box(5.541,y,-2.196,.706,h,.079,oak,'wood')
    if(y>4)B.box(3.135,y,-2.175,1.63,h,.073,oak,'wood')
  }
  for(const x of [2.003,4.057]){
    B.box(x,2.924,2.363,.03,2.92,.031,cream,'plain')
    B.box(x,2.924,x>4?.004:.529,.06,2.92,.055,oak,'wood')
  }
  // Tile apron over the radiator at the turn toward the inner doorway.
  B.box(4.57,3.29,-2.12,1.213,2.105,.253,cream,'plain')
  B.box(4.575,2.243,-2.107,1.271,.047,.309,cream,'plain')
  for(const y of [1.571,2.058])B.rod([4.028,y,-2.098],[5.093,y,-2.098],.044,steel,'metal')
  for(let i=0;i<16;i++){
    const x=4.09+i*.063
    B.box(x,1.818,-2.107,.042,.543,.137,steel,'metal')
    B.rod([x,1.58,-2.025],[x,2.055,-2.025],.021,0x908478,'metal')
    for(const y of [1.57,2.063])B.box(x,y,-2.106,.036,.055,.081,0x746961,'metal')
  }
  for(const x of [4.114,5.02])B.rod([x,1.403,-2.127],[x,1.62,-2.127],.03,steel,'metal')
  B.rod([5.105,2.031,-2.097],[5.105,2.153,-2.097],.024,bronze,'metal')
  B.rod([5.105,2.128,-2.097],[5.105,2.16,-2.097],.042,0x242420,'metal')
  B.solid(4.57,2.918,-2.116,1.216,3,.241)
  // Gloss black push-top bin in the recess beside the radiator.
  const x=5.479,z=-1.972,black=0x18191c
  for(const [height,h,r,r2,tone] of [
    [0,.039,.209,.206,black],[.037,.621,.192,.207,black],[.654,.027,.214,.212,steel],
    [.681,.126,.212,.209,black],[.804,.083,.209,.176,black],[.885,.05,.177,.119,black],[.933,.021,.121,.058,black]
  ])B.rod([x,1.4+height,z],[x,1.4+height+h,z],r,tone,'metal',r2,24)
  B.box(x,2.158,z+.193,.228,.128,.04,0x101114,'metal')
  B.box(x,2.156,z+.22,.205,.091,.014,0x4c5050,'metal')
  B.box(x,2.212,z+.224,.227,.012,.02,0xb6b0a6,'metal')
  B.solid(x,1.87,z,.377,.94,.377)
  // Layered walnut casing with a narrow brass stop.
  for(const s of [-1,1]){
    B.box(5.748,2.573,-1.15+.83*s,.096,2.36,.16,oak,'wood')
    B.box(5.69,2.58,-1.15+.886*s,.044,2.35,.031,0x73432e,'wood')
    B.box(5.71,2.58,-1.15+.772*s,.041,2.35,.023,bronze,'metal')
    B.box(5.704,1.543,-1.15+.823*s,.08,.27,.179,oak,'wood')
  }
  B.box(5.73,3.72,-1.15,.117,.18,1.887,oak,'wood')
  B.box(5.709,3.834,-1.15,.16,.067,1.94,0x754631,'wood')
  B.box(5.778,1.409,-1.15,.268,.018,1.54,oak,'wood')
  B.light(3.193,3.16,-1.064,4.22,1.32,0xffebda)
  B.light(3.073,3.64,1.123,3.22,.94,0xffdcab)
}
