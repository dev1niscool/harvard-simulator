// Sert's Holyoke Center and the 2018 Hopkins additions. Survey 357-2 gives
// the seven full curtain-wall storeys and the four concrete hoods. The big
// glazed commons on Dunster replaces the low shops still in survey 357-10.
// Sources in assets/references: corridor-extra/357-{3,6,11}, streets/357-2,
// square-landmarks/smith-{additional,historic-additional}. See also Nic
// Lehoux's 753.002, .027, .071 and .081 (Hopkins Architects, 2018).
import {configureGlazing} from './window-glazing.js'

const X=-130.52,Z=-223.15,C=Math.cos(Math.PI/8),S=Math.sin(Math.PI/8)
// U increases rightward as seen from Mass Ave. V increases toward the Square.
function frame(u,v,turn=0){
  const theta=7*Math.PI/8+turn, nx=Math.sin(theta),nz=Math.cos(theta)
  return {x:X-C*u+S*v,z:Z-S*u-C*v,nx,nz,theta}
}
const north=frame(0,0),west=Math.PI/2,east=-west
export function smithWallCut(id){
  if(id==='357-10')return ()=>true
  if(id==='357-6')return (a,b,c)=>Math.min(a[1],b[1],c[1])<.01
  // Replace the planar north infill only. Preserve the surveyed roof, end
  // walls, penthouses and the deep notches of the tenth-floor terrace.
  if(id==='357-2')return (a,b,c)=>[a,b,c].every(p=>Math.abs((p[0]-X)*S-(p[2]-Z)*C)<.09)
}

// Individual cut-vinyl lines on the glass, kept on a single alpha sheet.
function lettering(T){
  if(!globalThis.document?.createElement)return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle'
  function text(y,label,em,style='Arial,sans-serif',x=512,w=990){
    ctx.font=(em>=70?'600 ':'')+em+'px '+style
    ctx.fillText(label,x,y,w)
  }
  text(31,'HARVARD',56,'Georgia,serif',220,420)
  text(72,'U N I V E R S I T Y',22,'Georgia,serif',220,410)
  text(109,'Richard A. and Susan F.',35,'Arial,sans-serif',220,400)
  for(const [i,line] of ['SMITH','CAMPUS','CENTER'].entries())text(186+104*i,line,106,'Arial,sans-serif',220,402)
  text(100,'1350',121,'Arial,sans-serif',725,320)
  text(532,'PAVEMENT',124,'Arial,sans-serif')
  text(634,'C O F F E E H O U S E',59,'Arial,sans-serif')
  text(725,'HARVARD UNIVERSITY',82,'Georgia,serif')
  text(810,'Health Services',75,'Georgia,serif',308,555)
  text(950,'Ⓟ    PUBLIC PARKING    ➜',82,'Arial,sans-serif')
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}

const pale=0xd3d6d5,aluminum=0xd5d9dd,charcoal=0x31383b,steel=0x727d80,cement=0xaba8a3
// A handful of local instance batches, with independent geometry for the
// inlaid signs. Only the envelope and projecting concrete need collision.
function workshop(T,scene){
  const group=new T.Group(),batches=new Map(),part=new T.Object3D(),tint=new T.Color()
  group.name='Richard A. and Susan F. Smith Campus Center'
  const box=new T.BoxGeometry(),sheet=new T.PlaneGeometry()
  const concrete=new T.TextureLoader().load(new URL('../assets/square-landmarks/concrete.webp',import.meta.url).href)
  concrete.colorSpace=T.SRGBColorSpace
  function batch(key,geometry,material,solid=false,cast=false){
    batches.set(key,{geometry,material,solid,cast,matrices:[],colors:[]})
  }
  // The curtain is clear at normal incidence, more reflective when seen
  // along the sidewalk. The silver-coated office glass above is cooler.
  const glass=clear=>{
    const mat=configureGlazing(T,scene,'solid-glass',new T.MeshLambertMaterial({
      transparent:clear,depthWrite:!clear
    }))
    const optics=mat.onBeforeCompile,cacheKey=mat.customProgramCacheKey()
    mat.onBeforeCompile=(shader,renderer)=>{
      optics(shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float neutral=dot(outgoingLight,vec3(.28,.5,.22));
        outgoingLight=mix(outgoingLight,neutral*vec3(.77,.90,1.),.55);
        ${clear?'diffuseColor.a=.435+.48*grazing*grazing;':'outgoingLight*=.73;'}
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>cacheKey+'-smith-'+clear
    return mat
  }
  // Diffuse light from the warm ceiling fixtures reaches the red seating
  // and wood finishes even when the outside of the tower lies in shadow.
  const inside=new T.MeshLambertMaterial()
  inside.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.48,.36,.24);
      #include <opaque_fragment>`)
  }
  batch('mass',box,new T.MeshLambertMaterial({map:concrete}),true,true)
  batch('trim',box,new T.MeshLambertMaterial())
  batch('infill',sheet,new T.MeshLambertMaterial())
  batch('office',sheet,glass(false))
  batch('curtain',sheet,glass(true),true)
  batch('inside',box,inside)
  batch('light',box,new T.MeshBasicMaterial())
  const signs={p:[],uv:[]}
  function on(f){
    function put(u,y,v,w,h,d,color,key='trim',tilt=0){
      const b=batches.get(key)
      part.position.set(f.x+f.nz*u+f.nx*v,y,f.z-f.nx*u+f.nz*v)
      part.rotation.set(0,f.theta,tilt,'YXZ');part.scale.set(w,h,d)
      part.updateMatrix();b.matrices.push(part.matrix.clone());b.colors.push(tint.setHex(color).clone())
    }
    put.sign=(u,y,v,w,h,x0,y0,x1,y1)=>{
      for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const s=u+(i-.5)*w
        signs.p.push(f.x+f.nz*s+f.nx*v,y+(j-.5)*h,f.z-f.nx*s+f.nz*v)
        signs.uv.push((i?x1:x0)/1024,1-(j?y0:y1)/1024)
      }
    }
    return put
  }
  function finish(){
    for(const [key,b] of batches){
      const mesh=new T.InstancedMesh(b.geometry,b.material,b.matrices.length)
      mesh.name='Smith · '+key
      b.matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,b.colors[i])})
      mesh.userData.noPlayerCollision=!b.solid
      mesh.receiveShadow=true;mesh.castShadow=b.cast;mesh.computeBoundingSphere();group.add(mesh)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(signs.p,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(signs.uv,2))
    const sign=new T.Mesh(geo,new T.MeshBasicMaterial({map:lettering(T),alphaTest:.35}))
    sign.name='Smith · glazed lettering';sign.userData.noPlayerCollision=true
    group.add(sign)
    return group
  }
  return {on,finish}
}

// From the Mass Ave elevation in 357-6.webp, 48 modules on a ~1.06 m pitch.
// Dots are light enamel panels, # is dark vision glass, * an occupied room.
// The fifth storey is one continuous band with a white transom.
const facade=[
  '.#..#..#..#..#..#..#..#..#..#..#..#..*..#..#..#.',
  '..##...##.##..**......##..##....###....#....#*..',
  '.#..#..#.#...#..#...##..#...##.#..#..#..#..#..#.',
  '..#..##..##..#..#..#..#..#..*..#..#..#..#...###.',
  '################################################',
  '.#..#..#..#..#.##..#..#..#..#..#..#..#..#..#..#.',
  '...##...##..##..##......*..#....##...*..##..##..'
]
const floor=3.58,base=33.28-7*floor
function curtainWall(put,u,w,count,rows,front=false){
  const pitch=w/count
  for(let r=0;r<rows;r++){
    const y=33.28-(r+.5)*floor
    put(u,y+1.41,.085,w,.78,.27,cement,'mass')
    put(u,y-1.40,.17,w,.115,.29,aluminum)
    put(u,y+1.008,.12,w,.06,.16,charcoal)
    const pattern=facade[r%7]
    for(let i=0;i<count;i++){
      const x=u-w/2+(i+.5)*pitch
      const pane=pattern[front?i:(i+12)%48]
      const shade=[0xbbc6cd,0xbfc7cc,0xc3cbce,0xb8c5c9][(i*11+r*3)%4]
      if(pane==='.'){
        put(x,y-.18,.124,pitch,2.43,1,shade,'infill')
      }else{
        put(x,y-.18,.088,pitch,2.43,1,r===4?0x799399:0x26343d,'office')
        if(pane==='*'){
          put(x,y-.18,.093,pitch-.05,2.31,.008,0xd1b086,'light')
          put(x,y+.45,.103,pitch*.53,.08,.018,0xfff3ce,'light')
        }
        if(r!==4)put(x,y-.46,.123,pitch,.129,1,0x8e4954,'infill')
      }
    }
    if(r===4)put(u,y-.48,.164,w,.112,.109,aluminum)
    if(front){
      for(let i=0;i<=count;i++)put(u-w/2+i*pitch,y-.18,.26,.067,3.12,.396,aluminum)
    }
  }
  if(!front)for(let i=0;i<=count;i++)put(u-w/2+i*pitch,33.28-rows*floor/2,.228,.077,rows*floor-.32,.32,aluminum)
}

function sertTower(B,forms){
  const put=B.on(north)
  // Closed backing recessed behind the 336 individual north modules.
  put(-9.86,(33.28+base)/2,-.21,53,33.28-base,.42,0x777674,'mass')
  curtainWall(put,-9.86,50.72,48,7,true)
  for(const x of [-35.8,16.08])put(x,(33.28+base)/2,-.06,1.14,33.28-base,.76,cement,'mass')
  // The roof loggias have an exposed soffit and concrete sides. A glassy
  // penthouse occupies only the eastern opening. Two others are terraces.
  for(const [x,w] of [[-32.86,7.03],[-13.22,7.14],[0,7.10],[13.12,7.03]]){
    put(x,36.64,-1.49,w,1.06,3.55,0xa4a099,'mass')
    for(const edge of [-1,1])put(x+edge*(w-.32)/2,34.75,-1.49,.32,2.96,3.55,cement,'mass')
    put(x,34.71,-3.13,w,2.9,.14,0x343538,'mass')
    put(x,34.72,-3.04,w-.64,2.68,1,0x354950,'office')
    for(const i of [-1,0,1])put(x+i*w*.24,34.72,-2.99,.08,2.78,.12,steel)
    for(const i of [-1,1])put(x+i*w/6,36.64,.291,.029,.99,.02,0x736f68)
  }
  put(-23.08,35.03,-.22,12.58,3.5,.18,0x2d4145,'mass')
  put(-23.08,35.03,-.115,12.58,3.42,1,0x668695,'office')
  for(let i=0;i<=6;i++)put(-29.37+i*12.58/6,35.03,-.08,.109,3.55,.115,charcoal)
  put(-6.59,35.54,-.58,5.97,4.52,1.26,0xe7e7e1,'mass')
  for(const [x,count] of [[-32.86,3],[-6.59,4]])for(let j=0;j<count;j++){
    const s=x+(j-(count-1)/2)*1.53
    put(s,37.39,.44,.21,1.31,.32,steel)
    put(s,37.78,.19,.21,.24,.74,0xc3c6c0)
  }
  put(-9.86,33.92,.42,51.13,1.25,1,0x91acb2,'curtain')
  for(let i=0;i<=24;i++)put(-35.22+i*50.72/24,33.86,.53,.054,1.42,.083,steel)
  put(-9.86,34.56,.54,51.3,.156,.31,charcoal)
  put(-9.86,34.64,.55,51.5,.077,.34,aluminum)
  // Remaining sides follow the measured H, including its re-entrant faces.
  for(const [x,z,nx,nz,w,lo,hi] of forms['357-2'].edges){
    const theta=Math.atan2(nx,nz),f={x,z,nx:Math.sin(theta),nz:Math.cos(theta),theta}
    const wall=B.on(f)
    if(lo>=37&&hi>40.6&&w>2.1){
      wall(0,hi+.04,.04,w+.23,.149,.25,aluminum)
      const h=Math.min(1.3,hi-lo-.45)
      wall(0,hi-.89,.047,w-.57,h,.125,charcoal)
      for(let i=0;i<8;i++)wall(0,hi-.89+h*(i-3.5)/8,.182,w-.63,.064,1,steel,'infill')
    }
    if(lo!==0||hi<36||w<12)continue
    if(w<13){
      // Nearly blind end walls, with isolated paired slit windows.
      for(let j=0;j<8;j++){
        const y=33.28-(j+.5)*floor
        wall(0,y,.102,w,floor-.04,.22,0xbab7af,'mass')
        if(j===4){
          for(let i=-5;i<=5;i++){
            wall(i,y,.23,.94,2.72,1,i%3?0xc5c7c6:0x3f4341,'office')
            wall(i-.49,y,.31,.065,2.93,.29,pale)
          }
        }else if(j<6){
          const u=(j%2?1:-1)*1.19
          wall(u,y,.23,1.44,2.34,1,0x263643,'office')
          for(const k of [-1,1])wall(u+k*.75,y,.31,.075,2.6,.25,aluminum)
        }
      }
      for(let i=-5;i<=5;i++)wall(i*1.086,18.91,.22,.019,28.6,.024,0x716f69)
    }else{
      const margin=w>50?1.09:1.67,usable=w-2*margin
      curtainWall(wall,0,usable,Math.round(usable/1.055),8)
      for(const sign of [-1,1])wall(sign*(w-margin)/2,18.96,.036,margin,28.64,.333,cement,'mass')
    }
    wall(0,4.47,.09,w,.42,.41,cement,'mass')
    wall(0,2.14,.083,w,4.25,1,0x243436,'office')
    const n=Math.ceil(w/2.14)
    for(let i=0;i<=n;i++)wall(w*(i/n-.5),2.14,.17,.1,4.27,.18,aluminum)
    wall(0,35.2,.10,w,3.81,.25,0xbfbeb9,'mass')
    for(let i=0;i<=n;i++)wall(w*(i/n-.5),35.2,.24,.05,3.74,.045,0x858887)
  }
}

function glazing(put,x,w,v,bottom,top,n,trim=charcoal){
  const y=(top+bottom)/2,h=top-bottom
  put(x,y,v,w,h,1,0x668386,'curtain')
  for(let i=0;i<=n;i++)put(x+w*(i/n-.5),y,v+.045,.077,h,.144,trim)
  for(const edge of [bottom+.052,top-.052])put(x,edge,v+.045,w,.104,.13,trim)
}
function doors(put,x,v){
  for(const side of [-1,1]){
    put(x+side*1.01,1.37,v,.09,2.74,.13,steel)
    put(x+side*.15,1.25,v+.12,.036,1.08,.042,aluminum)
    for(const y of [.79,1.71])put(x+side*.15,y,v+.052,.036,.041,.15,aluminum)
  }
  put(x,1.35,v,.055,2.7,.119,steel)
  put(x,2.69,v+.04,2.14,.162,.25,aluminum)
  put(x,.09,v,2.14,.165,.12,charcoal)
}
function seat(put,x,y,v,red){
  put(x,y+.26,v,.075,.51,.075,steel,'inside')
  put(x,y+.06,v,.52,.08,.44,charcoal,'inside')
  put(x,y+.51,v,.75,.12,.59,red,'inside')
  for(const side of [-1,1])put(x+side*.35,y+.64,v,.089,.36,.56,red,'inside',-side*.38)
  put(x,y+.73,v-.27,.66,.45,.112,red,'inside')
}

function massAve(B){
  const put=B.on(north),center=-6.59
  // Two levels looking through to the arcade. The reading lounge projects
  // past the café and wraps around the Dunster corner above the stair.
  put(center,4.12,-13.67,7.66,8.24,.25,0x362e25,'mass')
  for(const s of [-1,1])put(center+s*3.73,4,-8.92,.15,8,9.39,0x715445,'inside')
  for(let i=0;i<5;i++){
    const z=-3-i*2.23
    put(center,4.25,z,7.41,.19,.28,0xb3a28b,'inside')
    for(const s of [-1,1]){
      put(center+s*2.69,2,z,.52,4.2,.45,0xbeb3a5,'inside')
      put(center+s*1.27,4.1,z-.52,.41,.054,.38,0xffe2ab,'light')
    }
  }
  put(center,4.46,-8.1,7.41,.21,10.5,0x917f68,'inside')
  put(center,.08,-8.1,7.41,.11,11.5,0xa78766,'inside')
  put(-25.77,4.12,-.15,21.27,8.24,.3,cement,'mass')
  put(.72,.015,-2.3,31.92,.093,5.43,0xa89170,'inside')
  for(const [x,w] of [[-12.8,4.8],[6.91,19.5]]){
    glazing(put,x,w,.117,.04,4.24,Math.round(w/1.9))
    glazing(put,x,w,.852,4.23,base,Math.round(w/2.45))
    put(x,4.19,-2,w,.29,5.94,charcoal,'mass')
    put(x,base-.13,-2,w,.25,5.94,charcoal,'mass')
    put(x,4.32,.933,w,.107,.15,steel)
    put(x,2.17,-4.83,w,4.25,.18,0xbf292c,'inside')
    put(x,6.03,-4.83,w,3.79,.18,0xc6382a,'inside')
    for(let i=x-w/2+.86;i<x+w/2;i+=1.92){
      seat(put,i,4.35,-.43,i%3>1?0xa52d2a:0xd94d30)
      put(i,4.79,-1.44,1.41,.77,1.02,0x654340,'inside')
      put(i,7.80,-1.46,.44,.04,.42,0xffebbb,'light')
      put(i,3.95,-2.79,.58,.04,.39,0xffe1a6,'light')
      put(i,5.01,.32,.028,1.36,.029,steel)
    }
    put(x,5.65,.32,w,.052,.065,steel)
  }
  for(const x of [-14.84,-10.3,-2.87,3.01,9.13,15.25])put(x,2.01,-1.49,.47,4.04,.57,cement,'mass')
  // Café counter, menu boards and equipment visible below the lounge.
  put(6.1,.57,-2.41,12.2,1.15,.83,0x9d6433,'inside')
  put(6.1,1.17,-2.41,12.27,.12,.99,0xd8bd97,'inside')
  for(let i=0;i<5;i++){
    put(1.36+i*2.32,2.55,-4.67,1.96,1.29,.14,0x282726,'inside')
    for(let j=0;j<5;j++)put(1.36+i*2.32,2.19+j*.17,-4.58,1.55-.17*(j%3),.026,.036,0xd4c39b,'light')
    put(1.36+i*2.32,1.53,-2.44,.65,.68,.38,i%2?steel:charcoal,'inside')
    put(1.36+i*2.32,3.63,-4.21,2.29,.055,.09,0xffd497,'light')
  }
  put.sign(13.34,2.14,.171,2.54,.48,0,458,1024,676)
  // Timber display case and a small row of pendant lights above the counter.
  put(2.28,1.54,-2.02,2.32,.64,.22,0x774c36,'inside')
  for(let i=0;i<6;i++){
    const x=1.87+1.85*i
    put(x,3.6,-1.57,.018,.76,.025,charcoal)
    put(x,3.2,-1.57,.37,.17,.35,0xffd399,'light')
  }
  // Stair seen through the return on Dunster Street.
  for(let i=0;i<22;i++)put(14.93,(i+.5)*.19,-4.7+i*.221,1.46,.18,.259,0x795446,'inside')
  const side=B.on(frame(16.64,-2.08,west))
  glazing(side,0,5.88,.022,.03,base,3)
  side(0,4.22,.11,5.88,.23,.24,charcoal)
  // The glass entry has a transparent roof visor over two separate pairs
  // of sliding doors. Lettering is in front of a lit interior, not a wall.
  put(center,6.02,-8.1,7.41,3.09,.14,0x98835b,'inside')
  put(center,1.77,-13.42,4.7,3.44,.12,0x497179,'light')
  for(let i=-2;i<=2;i++)put(center+i*.94,1.76,-13.34,.11,3.57,.14,0x4e534f,'inside')
  for(const s of [-1,1]){
    put(center+s*3.49,1.6,-1.67,.48,3.14,2.61,0xc9c4ac,'inside')
    for(let j=0;j<4;j++)put(center+s*3.26,1.43,-.74-j*.57,.08,1.57,.41,j%2?0x9d191b:0x664871,'inside')
    put(center+s*1.76,.38,-6.78,.89,.71,1.74,0x7d5236,'inside')
  }
  put(-12.83,1.62,-4.6,2.6,2.32,.19,0x253138,'inside')
  for(let j=0;j<4;j++){
    put(-12.83,.89+j*.51,-4.44,2.6,.065,.28,steel,'inside')
    for(let i=0;i<9;i++)put(-13.87+i*.25,1.04+j*.51,-4.42,.122,.243,.16,[0xb9b63f,0xa66447,0x869d6d][(j+i)%3],'inside')
  }
  put(center,7.82,-2.07,7.44,.18,7.1,0x675540,'inside')
  for(const s of [-1,1]){
    put(center+s*3.69,4.11,-1.84,.15,8.22,6.59,charcoal,'mass')
    put(center+s*2.26,3.95,-4.51,.39,7.99,.39,cement,'inside')
    put(center+s*2.08,7.68,-1.89,.14,.09,5.33,0xffe6a8,'light')
    put(center+s*2.42,2.87,-3.36,1.81,.058,5.5,steel,'inside')
    doors(put,center+s*2.38,1.542)
    put.sign(center+s*3.47,1.96,1.68,.49,.242,540,17,928,163)
  }
  glazing(put,center,7.43,1.46,.035,8.59,3)
  put(center,4.16,1.56,7.51,.172,.25,charcoal)
  put(center,8.43,.64,7.97,.135,3.14,steel)
  put(center,8.56,1.82,8.11,.095,1.65,0x7a999b)
  put.sign(center,6.19,1.567,2.43,3.44,0,0,447,454)
}

function bankPavilion(B){
  // This corner is slightly skewed relative to the tower.
  const bank=B.on(frame(-28.12,19.04,.034)),plaza=B.on(frame(-15.20,9.29,west))
  const holyoke=B.on(frame(-40.74,11.38,east-.036))
  for(const [put,width,bays] of [[bank,25.82,10],[plaza,18.67,8],[holyoke,16.28,7]]){
    put(0,8.45,-.24,width,4.83,.61,cement,'mass')
    put(0,10.94,-.035,width+.17,.17,.35,aluminum)
    const n=bays*2,pitch=width/n
    for(let i=0;i<n;i++){
      const x=(i+.5)*pitch-width/2,window=i%3===1||i===n-2
      put(x,8.36,.118,pitch,3.31,1,window?0x33444d:0xbec9d0,window?'office':'infill')
      if(window)put(x,7.92,.133,pitch,.14,1,0x823949,'infill')
      put(x-pitch/2,8.36,.277,.087,3.98,.44,aluminum)
    }
    put(width/2,8.36,.277,.087,3.98,.44,aluminum)
    put(0,6.67,.162,width,.123,.26,pale)
    glazing(put,0,width,-.032,.25,6.04,bays,aluminum)
    put(0,3.27,.023,width,.183,.16,aluminum)
    put(0,.164,-.03,width,.328,.42,0x504c47,'mass')
    put(0,5.94,-1.92,width,.17,4.2,0x604b35,'inside')
    put(0,5.73,-1.65,width,.045,.2,0xffdfa2,'light')
    put(0,4.62,-.93,width,.104,.095,charcoal,'inside')
    for(let i=0;i<bays;i++){
      const x=width*((i+.5)/bays-.5)
      put(x,5.45,-1.22,.55,.085,.55,0xffe6b9,'light')
      put(x,3.08,-1.32,.097,.31,2.84,0xb9b1a0,'inside')
      put(x,.51,-1.95,1.55,1.03,.61,0x8e6951,'inside')
    }
  }
  // Concrete soffit, front desk, lit mezzanine, structural grid.
  bank(0,3.02,-9.42,24.87,.22,16.29,0xcdc5af,'inside')
  bank(0,3.0,-12.64,24.1,6,.17,0x8c856f,'inside')
  bank(0,1.08,-6.31,19.96,2.16,.21,0x825943,'inside')
  for(let i=-2;i<=2;i++){
    const x=i*4.28
    bank(x,1.48,-3.19,.64,.49,.19,0x253545,'inside')
    bank(x,1.52,-3.08,.5,.32,.03,0x778998,'light')
    bank(x,1.13,-3.22,2.13,.19,.72,0x905a34,'inside')
    bank(x,1.64,-6.03,1.51,1.56,.13,0xb7afa2,'inside')
    bank(x,1.66,-5.94,1.32,1.33,.077,i%2?0x9f2e44:0x414352,'inside')
    bank(x,4.29,-5.94,3.86,1.96,.077,i%2?0x9f5151:0x825f52,'inside')
    bank(x,4.38,-2.16,.58,.42,.11,0x2d3438,'inside')
  }
  for(let i=-2;i<=2;i++)bank(i*4.93,3,-3.65,.44,6,.44,cement,'mass')
  plaza(0,3.02,-7.19,16.91,6,.14,0x664a35,'inside')
  doors(plaza,-4.22,.074)
  plaza(-4.22,3.36,.094,6.5,.66,.26,0x747671)
  for(const u of [3.46,5.01]){
    plaza(u,1.29,.071,1.32,2.58,.258,0x842935)
    plaza(u,1.36,.226,.97,.88,.134,0x302d31)
    plaza(u,1.51,.3,.57,.37,.043,0x9fd6df,'light')
  }
}

function dunsterCommons(B){
  // Lehoux 753.002, face-on from Dunster. Four modules on the left, four
  // inset behind the planted roof terrace and eight on the taller right.
  const put=B.on(frame(16.54,-40.34,west)),w=38.06,p=w/16
  put(0,.29,-6.57,w,.58,13.22,0xa6aaa6,'mass')
  put(0,6.02,-12.97,w,11.93,.28,0x574438,'mass')
  for(const [i,n,height] of [[0,4,11.92],[4,4,8.53],[8,8,11.92]]){
    const x=-w/2+(i+n/2)*p
    glazing(put,x,n*p,-.036,.57,height,n,0x535e64)
    put(x,height,-6.57,n*p,.17,13.19,steel,'mass')
    if(i===4){
      put(x,11.91,-8.65,n*p,.17,8.96,steel,'mass')
      glazing(put,x,n*p,-4.14,height,11.91,n,steel)
      put(x,8.75,-1.58,n*p-.14,.42,1.74,0x575343,'mass')
      for(let j=0;j<13;j++){
        put(x+(j-6)*.69,9.07,-1.51,1.05,.75+(j%4)*.23,.9,[0x485e2a,0x61793e,0x86904a][j%3],'inside',j%2?.31:-.31)
      }
    }
  }
  for(const s of [-1,1]){
    const end=B.on(frame(9.93,-40.34+s*w/2,s===1?0:Math.PI))
    glazing(end,0,13.27,.052,.49,11.99,6,steel)
    for(const y of [4.14,7.66])end(0,y,.06,13.27,.176,.167,steel)
    const cheek=B.on(frame(9.93,-35.58+s*2*p,s===1?Math.PI:0))
    glazing(cheek,0,13.2,.03,8.55,11.89,5,steel)
    put(s*15.4,5.76,-1.36,.94,11.37,.76,0xb9b9ac,'mass')
    put.sign(s*15.51,2.14,.046,1.57,1.85,0,0,449,454)
  }
  for(const y of [4.14,7.66]){
    put(0,y,-6.59,w,.228,13.25,charcoal,'mass')
    put(0,y+.12,-6.59,w,.092,13.12,0xad8857,'inside')
    put(0,y,.061,w,.17,.152,steel)
    put(0,y+1.37,-.91,w,.046,.1,steel,'inside')
  }
  for(const [y,n] of [[.59,17],[4.32,14],[7.84,8]])for(let i=0;i<n;i++){
    const x=(y>7?1.1:-14.55)+i*(y>7?2.02:28.84/n)
    seat(put,x,y,-1.23,i%3===0?0xd36d2b:0xac3926)
    put(x,y+3.05,-3.97,.112,.057,5.46,0xffeab5,'light')
    if(i%2){
      put(x-.8,y+.38,-2,.075,.73,.075,steel,'inside')
      put(x-.8,y+.75,-2,.96,.082,.86,0xc39062,'inside')
    }
  }
  // A glazed structural canopy spans the central roof.
  for(let i=-6;i<=6;i++)put(i*2.25,12.03,-9.27,.087,.14,5.41,0xb5b9b3)
  put(0,12.02,-9.27,27.56,.047,5.37,0x657985)
}

function southAndGarage(B,forms){
  for(const id of ['357-3','357-11']){
    for(const [x,z,nx,nz,w,lo,hi] of forms[id].edges){
      if(lo||w<4)continue
      const theta=Math.atan2(nx,nz)
      const put=B.on({x,z,nx:Math.sin(theta),nz:Math.cos(theta),theta})
      put(0,hi/2,.009,w,hi,.118,0xc0bcb5,'mass')
      put(0,hi-.17,.144,w,.35,.39,cement)
      const n=Math.round(w/1.12)
      for(let i=1;i<n;i++)put(w*(i/n-.5),hi/2,.079,.019,hi,.025,0x716e6a)
      if(id==='357-11'&&nz>.8&&hi>10){
        put(0,4.48,.29,w,.57,.88,cement)
        put(0,4.19,.33,w,.06,.78,0x605a56)
        put.sign(0,2.93,.122,5.89,1.04,0,682,1024,866)
        continue
      }
      if(id==='357-3'&&nz>.8){
        put(-w/2+3.17,1.58,.11,5.88,3.16,.19,0x24201e)
        put(-w/2+3.17,3.25,.19,5.92,.63,.21,0x852d3c)
        put.sign(-w/2+3.17,3.24,.31,4.88,.51,0,877,1024,1024)
        continue
      }
      put(0,1.92,.101,w-.36,3.72,1,0x34494b,'office')
      for(let i=0;i<=n;i++)put((w-.32)*(i/n-.5),1.92,.18,.074,3.76,.18,steel)
      put(0,3.79,.29,w,.24,.77,cement)
      if(w<17)doors(put,0,.25)
    }
  }
}

export function smithCampusCenter(T,scene,forms){
  const B=workshop(T,scene)
  sertTower(B,forms)
  massAve(B)
  bankPavilion(B)
  dunsterCommons(B)
  southAndGarage(B,forms)
  return B.finish()
}
