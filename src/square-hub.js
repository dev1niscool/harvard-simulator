// Four elevations on the Harvard Square plaza. End points in metres are
// Cambridge 3D wall vertices (not parcel corners). See research/square-hub.md.
import {createElevationBatch,elevationFrame} from './house-upgrades.js'

const pale=0xe4dbc6, stone=0xc6bba3, shade=0x948979, dark=0x282928, brass=0xa88e61
const sash=0xf2ecdf, iron=0x3c4142, red=0xa7202b, glass='solid-glass'
const signs='solid-square-lettering',masonry='kirk-masonry'
const sides=[-1,1]
function face(x,z,x1,z1){
  const f=elevationFrame((x+x1)/2,(z+z1)/2,z-z1,x1-x)
  f.length=Math.hypot(x1-x,z1-z)
  return f
}
const bank=face(-151.65,-251.70,-169.25,-258.17)
const side=face(-161.79,-227.41,-151.65,-251.70)
const offices=face(-188.37,-298.10,-177.48,-322.53)
const upper=face(-191.13,-299.33,-180.46,-323.88)
const kiosk=elevationFrame(-161.37,-285.48,.938,.346)

// An alpha atlas of the freestanding lettering only. No photographs or
// background plates. Put the supports behind the letters, not in the texture.
const rows=[
  ['CAMBRIDGE SAVINGS BANK','#b5202b',92,'serif'],['Bank of America','#164484',108,'Arial'],
  ['H A R V A R D','#ffffff',116,'Arial'],['S Q U A R E','#ffffff',116,'Arial'],
  ['CAMBRIDGE SAVINGS BANK','#584e3b',90,'serif'],['K i O S K','#fff9e7',116,'Arial'],
  ['12:42','#ef9236',112,'monospace'],['CAMBRIDGE VISITOR INFORMATION CENTER','#ffe180',85,'Arial']
]
function lettering(T){
  if(typeof document==='undefined'||!document.createElement)return null
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const g=canvas.getContext('2d')
  if(!g)return null
  rows.forEach(([text,col,size,font],i)=>{
    g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font='bold '+size+'px '+font
    g.save();g.translate(1024,128*i+68);g.scale(2024/g.measureText(text).width,1)
    g.fillText(text,0,0);g.restore()
  })
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
function text(B,f,row,x,y,d,w,h){
  const t=1-row/8,b=t-.125,l=x-w/2,r=x+w/2
  const a=f.at(l,y,d),j=f.at(r,y,d),k=f.at(r,y+h,d),m=f.at(l,y+h,d)
  B.tri(signs,0xffffff,[a,j,m],[[0,b],[1,b],[0,t]])
  B.tri(signs,0xffffff,[j,k,m],[[1,b],[1,t],[0,t]])
}
function beam(B,f,x,y,u,v,d,w,c){
  const k=w/(2*Math.hypot(u-x,v-y)),dx=(y-v)*k,dy=(u-x)*k
  B.quad('solid',c,f.at(x-dx,y-dy,d),f.at(u-dx,v-dy,d),f.at(u+dx,v+dy,d),f.at(x+dx,y+dy,d))
}
function brick(B,f,l,b,r,t,d=.234){
  const a=f.at(l,b,d),j=f.at(r,b,d),k=f.at(r,t,d),m=f.at(l,t,d)
  const uv=(x,y)=>[x/5.28,y/4.85],c=0xf0d3c6
  B.tri(masonry,c,[a,j,m],[uv(l,b),uv(r,b),uv(l,t)])
  B.tri(masonry,c,[j,k,m],[uv(r,b),uv(r,t),uv(l,t)])
}
function arc(B,f,x,y,r,d,w,c,fill,fan=false){
  const p=(i,R,D)=>f.at(x+R*Math.cos(i*Math.PI/20),y+R*Math.sin(i*Math.PI/20),D)
  for(let i=0;i<20;i++){
    B.tri('solid',fill,[f.at(x,y,d-.17),p(i,r,d-.17),p(i+1,r,d-.17)])
    B.quad('solid',shade,p(i,r,d),p(i+1,r,d),p(i+1,r,d-.17),p(i,r,d-.17))
    B.quad('solid',i===9||i===10?pale:c,p(i,r,d),p(i,r+w,d),p(i+1,r+w,d),p(i+1,r,d))
    if(fan&&i%4===2)beam(B,f,x,y,x+r*Math.cos(i*Math.PI/20),y+r*Math.sin(i*Math.PI/20),d-.06,.045,pale)
  }
}
// The glass is at the back of the reveal, the sash sits midway through it
// and the pane divisions are an LOD layer. The ground units have door rails.
function light(B,f,x,b,w,h,cols,rows,c,door=false){
  const l=x-w/2,r=x+w/2,t=b+h
  B.panel(f,glass,x,b,.054,w,h,door?0x413d35:0x4b5256)
  for(const u of [l,r]){
    B.quad('solid',shade,f.at(u,b,.04),f.at(u,b,.245),f.at(u,t,.245),f.at(u,t,.04))
    B.block(f,u,b,.115,.085,h,.095,c)
  }
  for(const y of [b,t-.065])B.block(f,x,y,.114,w,.065,.125,c)
  B.quad('solid',0x655e55,f.at(l,t,.045),f.at(r,t,.045),f.at(r,t,.25),f.at(l,t,.25))
  for(let j=1;j<rows;j++)B.block(f,x,b+j*h/rows-.038,.103,w,door?.105:.07,.072,c)
  for(let i=1;i<cols;i++)B.block(f,l+i*w/cols-.006,b,.098,door?.078:.052,h,.063,c)
  if(door){
    B.block(f,x,b,.122,w,.18,.085,c)
    for(const s of sides)B.block(f,x+s*.145,1.02,.195,.048,.65,.08,brass)
  }else B.fine(()=>{
    for(let i=0;i<cols;i++)B.panel(f,'solid',l+(i+.5)*w/cols,b,.086,.028,h,c)
    for(let i=0;i<rows;i++)B.panel(f,'solid',x,b+(i+.5)*h/rows,.087,w,.026,c)
  })
}
function savingsUpper(B,f,front){
  const w=f.length,centres=front?[-7.38,-4.30,0,4.30,7.38]:[-11.37,-7.58,-3.79,0,3.79,7.58,11.37]
  const top=18.77
  for(let i=0;i<3;i++){
    const b=7.35+3.23*i,h=i===0?1.96:2.15
    let l=-w/2
    for(const x of centres){
      const r=x===0&&front?1.07:.848
      brick(B,f,l,b,x-r,b+h)
      light(B,f,x,b,r*2,h,2,2,sash)
      B.block(f,x,b-.146,.198,r*2+.36,.15,.33,pale)
      B.block(f,x,b+h,.19,r*2+.27,.153,.18,stone)
      if(i!==0)B.fine(()=>{
        for(const t of [-1,0,1]){
          const a=x+t*r
          B.quad('solid',pale,f.at(a-.10,b+h,.269),f.at(a+.10,b+h,.269),
            f.at(a+.165,b+h+.36,.269),f.at(a-.165,b+h+.36,.269))
        }
      })
      l=x+r
    }
    brick(B,f,l,b,w/2,b+h)
    brick(B,f,-w/2,b+h,w/2,i===2?top:b+3.23)
  }
  for(const s of sides){
    for(let i=0;i<19;i++){
      const a=i%2?.49:.34
      B.block(f,s*(w/2-a/2+.115),6.91+i*.525,.239,a+.23,.513,.116,stone)
    }
  }
  for(const [y,h,d,c] of [[6.61,.75,.272,stone],[7.28,.09,.36,pale],[16.54,.22,.3,shade],
    [16.76,.31,.36,pale],[17.07,.125,.48,stone],[17.20,.15,.55,pale],[18.60,.17,.35,pale]]){
    B.block(f,0,y,d/2,w+2*d,h,d,c)
  }
  B.fine(()=>{
    const n=Math.round(w/.335)
    for(let i=0;i<n;i++)B.block(f,(i+.5-n/2)*w/n,16.82,.397,.165,.213,.2,pale)
  })
}
function savings(B){
  const f=bank,w=bank.length
  // Stone spandrels solidly close the corners above the round arch. The
  // centre opening itself recedes into the darker inner plane.
  B.panel(f,'solid',0,.07,.032,w,6.68,stone)
  for(let i=0;i<20;i++){
    const u=i=>-1.82*Math.cos(i*Math.PI/20),y=i=>4.35+1.82*Math.sin(i*Math.PI/20)
    B.quad('solid',stone,f.at(u(i),y(i),.254),f.at(u(i+1),y(i+1),.254),
      f.at(u(i+1),6.71,.254),f.at(u(i),6.71,.254))
  }
  savingsUpper(B,bank,true)
  savingsUpper(B,side,false)
  for(const s of sides){
    // Corner storefronts, rusticated piers and the full-height central order.
    light(B,f,s*5.94,.49,4.92,5.91,3,2,iron,true)
    B.block(f,s*5.94,.06,.14,5.03,.437,.26,shade)
    B.block(f,s*5.94,2.91,.19,4.94,.63,.10,dark)
    for(const [x,a] of [[8.90,1.03],[2.61,1.73]])for(let i=0;i<11;i++)
      B.block(f,s*x,.075+i*.601,.11,a,.585,.354,i===0?shade:stone)
    B.block(f,s*2.18,9.21,.292,.425,7.86,.301,pale)
    B.block(f,s*2.18,9.11,.368,.64,.32,.42,stone)
    B.block(f,s*2.18,16.48,.38,.61,.32,.46,stone)
    B.block(f,s*1.645,.12,.32,.234,3.67,.315,stone)
    B.block(f,s*1.645,.12,.35,.35,.47,.42,shade)
    B.block(f,s*1.645,3.53,.365,.396,.23,.362,pale)
    for(let i=0;i<6;i++)B.block(f,s*(.16+.245*i),10.42,.56,.115,.74,.141,stone)
    for(const d of [0,.15])beam(B,f,0,18.032+d,s*2.63,16.805+d,.62,.166,pale)
    B.tri('solid',stone,[f.at(0,18.12,.48),f.at(s*2.62,16.8,.48),f.at(0,16.8,.48)])
  }
  B.block(f,0,10.31,.46,3.34,.18,.913,stone)
  B.block(f,0,11.08,.56,3.15,.083,.25,pale)
  arc(B,f,0,15.96,1.024,.439,.189,pale,0xe3d9c4)
  B.block(f,0,3.71,.185,3.71,.576,.431,pale)
  text(B,f,4,0,3.88,.407,3.28,.20)
  B.block(f,0,4.21,.31,3.96,.143,.489,stone)
  arc(B,f,0,4.35,1.575,.435,.24,stone,0x37312a)
  light(B,f,0,.105,2.99,3.58,2,1,dark,true)
  B.block(f,0,.021,.291,3.33,.123,.632,shade)
  B.block(f,0,2.79,.106,3.1,.125,.17,dark)

  // The Mass Ave return has a five-bay screen between fanlighted doorways.
  const g=side
  for(const s of sides){
    const x=s*8.55
    for(let i=0;i<14;i++){
      for(const [u,a] of [[11.82,2.78],[6.68,1.03]]){
        B.block(g,s*u,.052+i*.471,.121,a,.438,.186,i%2?0x845547:0x8c5d4c)
      }
    }
    const left=Math.abs(x)-1.33,right=10.45
    brick(B,g,s===1?left:-right,.075,s===1?right:-left,6.65,.031)
    B.block(g,x,2.97,.21,2.47,.218,.324,stone)
    light(B,g,x,.15,1.987,2.84,2,1,dark,true)
    light(B,g,x,3.39,2.02,1.249,2,1,pale)
    arc(B,g,x,4.63,1.029,.282,.175,stone,0x4c4540,true)
    for(const k of sides){
      beam(B,g,x,3.62,x+k*1.34,3.13,.38,.146,pale)
      B.block(g,x+k*1.12,.1,.211,.182,4.5,.19,pale)
    }
  }
  for(let i=-2;i<=2;i++){
    const x=i*2.49
    light(B,g,x,.275,1.908,5.78,2,3,iron)
    B.block(g,x,3.023,.129,1.998,1.06,.115,0x72564d)
    B.block(g,x,.086,.152,2,.196,.268,shade)
    if(i<2)B.block(g,x+1.245,.063,.135,.594,6.29,.252,stone)
  }
  B.block(g,0,6.07,.141,12.44,.632,.277,pale)
  // Roof sign and double-sided clock sit clear of the sky, on a metal frame.
  for(let i=-5;i<=5;i++)B.block(f,i*1.636,18.73,.056,.055,1.127,.053,iron)
  B.block(f,0,18.796,.09,17.52,.072,.103,iron)
  text(B,f,0,0,18.48,.181,17.33,1.75)
  B.block(f,0,20.28,-.243,3.21,1.02,.337,dark)
  text(B,f,6,0,20.331,-.062,2.71,.903)
  B.block(f,0,17.88,-.613,.068,5.82,.068,shade)
  flag(B,f,23.52,-.613)
}
function flag(B,f,y,d){
  for(let j=0;j<13;j++)for(let i=0;i<6;i++){
    const point=(u,v)=>f.at(-u*.314,y-v*.081-.19*Math.sin(u*.497),d+.16*Math.sin(u*1.67))
    B.quad('solid',i<3&&j<7?0x364265:j%2?sash:red,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
  }
}
function commercial(B){
  // Two independent Cambridge solids form 1414. Keeping the 3.1 m setback
  // above the arcade leaves the surveyed roof terrace intact.
  const f=offices,g=upper,w=f.length,span=g.length-2.05
  B.panel(f,'solid',0,.03,.021,w,5.66,0x423f3f)
  const pitch=(w-1.58)/7
  for(let i=-3;i<=3;i++){
    const x=i*pitch
    light(B,f,x,.165,pitch-.345,4.12,2,1,iron,i===0)
    B.block(f,x,3.19,.15,pitch-.32,.116,.116,stone)
    B.block(f,x,.095,.18,pitch-.327,.122,.38,shade)
    if(i<3)B.block(f,x+pitch/2,.065,.19,.39,4.29,.52,stone)
  }
  for(const s of sides)B.block(f,s*(w/2-.45),.03,.18,.93,4.33,.52,pale)
  B.block(f,0,4.31,.42,w,1.326,1.21,pale)
  B.block(f,0,4.86,.54,w,.058,1.24,shade)
  B.block(f,0,4.919,.09,w,.775,.29,pale)
  text(B,f,1,-.94,4.763,1.135,6.49,.967)
  for(let i=0;i<4;i++)beam(B,f,2.41+i*.308,5.49,3.06+i*.308,5.14,1.139,.18,i%2?red:0x284f99)
  B.panel(g,'solid',0,5.48,.021,g.length,9.74,0x433a32)
  for(const s of sides)brick(B,g,s<0?-g.length/2:span/2,5.64,s<0?-span/2:g.length/2,15.23)
  brick(B,g,-span/2,13.88,span/2,15.23)
  const slot=span/15
  for(let j=0;j<3;j++){
    const y=5.66+j*2.74
    B.block(g,0,y,.27,span+.16,.151,.584,stone)
    for(let i=-7;i<=7;i++){
      const x=i*slot,h=.64+((i*5+j*11+37)%13)*.086
      B.panel(g,glass,x,y+.144,.064,slot-.059,2.58,(i+j)%4===0?0x8a8e85:0x3a474a)
      B.block(g,x,y+.148,.12,slot-.11,.768,.113,0xc6c3b8)
      B.panel(g,'solid',x,y+2.73-h,.099,slot-.12,h,(2*i+j)%4?0xa7a497:0x6d6e68)
      B.block(g,x-slot/2,y+.143,.234,.076,2.6,.362,iron)
      B.fine(()=>{
        for(const k of [-2,-1,0,1,2])B.block(g,x+slot*k/6,y+.143,.222,.038,2.58,.19,0x8a8880)
      })
    }
  }
  B.block(g,0,13.87,.271,span+.17,.17,.588,pale)
  for(let i=-3;i<=3;i++){
    B.block(g,i*3.69,14.478,.249,1.514,.433,.086,dark)
    B.fine(()=>{for(let j=0;j<4;j++)B.block(g,i*3.69,14.494+j*.11,.305,1.483,.045,.068,shade)})
  }
  B.block(g,0,15.18,.149,g.length+.36,.129,.497,stone)
  B.block(g,0,14.89,-.635,.078,6.87,.082,shade)
  flag(B,g,21.694,-.635)
}
function plaza(B){
  const black=0x282a29
  for(const s of sides){
    const f=elevationFrame(kiosk.x,kiosk.z,kiosk.nx*s,kiosk.nz*s)
    for(let i=0;i<24;i++){
      const at=(j,d)=>f.at((j-12)*.18,3.038+.903*(1-((j-12)/12)**2),d)
      B.tri('solid',black,[f.at(0,3.038,4.359),at(i,4.359),at(i+1,4.359)])
      B.quad('solid',0x645b51,at(i,4.37),at(i+1,4.37),at(i+1,4.22),at(i,4.22))
    }
    text(B,f,2,0,3.43,4.388,2.05,.314)
    text(B,f,3,0,3.102,4.388,1.54,.288)
    B.block(f,0,3.019,4.322,4.35,.062,.132,black)
    for(const x of [-5.62,-3.73,-1.84,0,1.84,3.73,5.62]){
      const h=Math.abs(x)<.5?3.84:Math.abs(x)<2?3.277:3.075
      B.block(f,x,h-.197,3.43,.112,.188,1.687,black)
      for(let i=0;i<12;i++){
        const pt=(j,y,r)=>f.at(x+r*Math.cos(Math.PI*j/6),y,3.424+r*Math.sin(Math.PI*j/6))
        B.quad('solid',0x34392d,pt(i,2.837,.24),pt(i+1,2.837,.24),pt(i+1,3.069,.103),pt(i,3.069,.103))
        B.tri('solid',0xffeab3,[pt(i,2.825,.221),pt(i+1,2.825,.221),pt(i,2.825,0)])
      }
    }
    for(const u of [-5.62,-1.84,1.84,5.62]){
      B.block(f,u,.12,2.72,.488,.398,.49,shade)
      for(const [y,w] of [[3.05,.515],[3.185,.607],[3.303,.673]])
        B.block(f,u,y,2.72,w,.104,w,stone)
    }
    // Two half-open door leaves in the central bay.
    for(const k of sides){
      const x=k*1.58,base=f.at(x,0,2.759)
      const leaf=elevationFrame(base[0],base[2],f.nx*.69+k*f.nz*.724,f.nz*.69-k*f.nx*.724)
      const c=-k*.717
      for(const r of [0,c*2])B.block(leaf,r,.163,0,.072,2.407,.085,black)
      for(const y of [.158,2.487])B.block(leaf,c,y,0,1.444,.125,.085,black)
      B.block(leaf,1.736*c,.971,.057,.049,.791,.059,shade)
      B.panel(leaf,'solid-square-clear',c,.231,.004,1.387,2.257,0x7b9292)
    }
    const info=f.at(2.62,0,3.761)
    const sign=elevationFrame(info[0],info[2],f.nx,f.nz)
    B.block(sign,0,.174,0,.598,.692,.048,black)
    text(B,sign,5,0,.618,.031,.512,.18)
    B.block(sign,0,.309,.055,.042,.174,.021,pale)
    B.block(sign,0,.536,.055,.047,.05,.023,pale)
    for(const a of sides)B.block(sign,.31*a,.067,0,.036,.841,.041,pale)
  }
}
function visitor(B){
  // The visitors' booth south-west of the KiOSK has an octagonal counter,
  // pierced brackets, a cylindrical sign band and a standing-seam cupola.
  const r=1.292,x=-171.82,z=-272.84
  for(let i=0;i<8;i++){
    const a=(i+.19)*Math.PI/4,n=Math.sin(a),m=Math.cos(a),f=elevationFrame(x+r*n,z+r*m,n,m)
    const w=r*Math.tan(Math.PI/8)*2
    B.block(f,0,.039,-.122,w,.904,.271,0x795444)
    B.block(f,0,.209,.037,w-.18,.538,.047,0x363b36)
    // Coloured maps and folded visitor leaflets below the service window.
    B.fine(()=>{
      for(let j=-1;j<=1;j++){
        B.block(f,j*.247,.247,.076,.207,.424,.024,[0xc49b61,0x739099,0xa75441][j+1])
        B.panel(f,'solid',j*.247,.512,.093,.163,.082,pale)
        for(let k=0;k<4;k++)B.panel(f,'solid',j*.247,.29+.039*k,.093,.13,.021,pale)
      }
      for(let j=0;j<11;j++)B.block(f,0,1.824+.023*j,-.039,w-.04,.016,.032,shade)
    })
    B.block(f,0,.892,.057,w,.073,.279,0x76594a)
    B.panel(f,glass,0,.94,-.09,w,1.132,0x4a4540)
    B.block(f,-w/2+.05,.949,.04,.124,1.213,.124,0x936f53)
    B.block(f,0,2.072,-.043,w,.423,.117,0x725242)
    B.block(f,0,2.45,0,w*1.14,.693,.21,0x604c42)
    B.block(f,0,2.39,.046,.084,.76,.225,iron)
    B.block(f,0,3.006,.536,.104,.104,1.031,iron)
    for(let j=0;j<8;j++)B.block(f,0,2.538+j*.06,.124+j*.061,.074,.058,.132,iron)
  }
  const profile=[[.01,3.114],[2.363,3.114],[2.363,3.411],[2.269,3.453],[1.547,3.478],
    [1.464,3.863],[1.265,4.22],[.955,4.544],[.518,4.737],[.061,4.819],[.012,4.827]]
  const at=(i,[R,y],d=0)=>[x+(R+d)*Math.sin(i*Math.PI/16),y,z+(R+d)*Math.cos(i*Math.PI/16)]
  for(let i=0;i<32;i++){
    for(let j=1;j<profile.length;j++){
      const p=profile[j-1],q=profile[j]
      B.quad('solid',j===2?0x81342b:j<5?0x695244:0x656252,at(i,p),at(i+1,p),at(i+1,q),at(i,q))
      if(i%4===0&&j>4)B.quad('solid',iron,at(i,p,.038),at(i+.093,p,.038),at(i+.093,q,.038),at(i,q,.038))
    }
    const k=7,start=i%8
    if(start<k){
      const a=start/k,b=(start+1)/k
      const p=at(i,[2.374,3.134]),q=at(i+1,[2.374,3.134]),u=at(i+1,[2.374,3.391]),v=at(i,[2.374,3.391])
      B.tri(signs,0xffffff,[p,q,u],[[a,0],[b,0],[b,.125]])
      B.tri(signs,0xffffff,[p,u,v],[[a,0],[b,.125],[a,.125]])
    }
  }
  B.block(elevationFrame(x,z,0,1),0,4.689,0,.043,1.679,.043,iron)
}

export function addSquareHub(T,scene,world){
  const ids=new Set(world.buildings.map(b=>b.id))
  const name='Harvard Square • bank fronts and civic booths'
  const B=createElevationBatch(T,scene,new URL('../assets/textures/',import.meta.url),name,[masonry])
  B.setHouse('Square')
  if(ids.has('357-5'))savings(B)
  if(ids.has('345-7'))commercial(B)
  if(ids.has('357-1'))plaza(B)
  if(ids.has('999-878'))visitor(B)
  B.finish()
  const root=scene.getObjectByName(name)
  root.userData.webAnchor=true
  const atlas=lettering(T)
  for(const mesh of root.children){
    if(mesh.name.endsWith(signs)){
      if(atlas){mesh.material.map=atlas;mesh.material.alphaTest=.4}
      else mesh.visible=false
      mesh.userData.noPlayerCollision=true
    }
    if(mesh.name.endsWith('square-clear')){
      mesh.material.transparent=true;mesh.material.opacity=.286;mesh.material.depthWrite=false
    }
  }
  return root
}
