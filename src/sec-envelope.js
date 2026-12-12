// SEC, 150 Western Avenue. Ground walls follow Behnisch Architekten's
// published plan. Upper setbacks come from Boston model B105758_P01 and
// Harvard SEAS's Engineering Yard overhead photograph.
export const secFootprint=[
  [-16,16.9],[-1.4,16.9],[-1.4,8],[0,8],[8.5,8],[12.3,0],[56.5,0],[58,4],[69.2,4],
  [71.4,4],[73.1,.25],[112,.25],[116,5],[129,5],[132,16.3],[151.18,58.1],[125.78,73.1],
  [108,45.1],[98,45.1],[88,43],[76,43],[68,43],[63.5,43],[42.1,54],[36,88],
  [18,85],[16.1,56],[22.8,50.5],[9.4,50],[-16,50]
]

const white=0xf0f2ec,pearl=0xe3e7e4,warm=0xd6d3c6,steel=0x8a969c,slate=0x42515e,black=0x1d2b34
const lowerTop=16.2,upperTop=37,near=95
const portals=new Set([3,7,12,20])
const wells=[[58,96,20,42],[104,126,7,27]]
const green=[0x719140,0x516e36,0x9a9c49,0x809e4b,0x506a33]

// Each run travels clockwise in plan. Depth is positive toward the street.
function frame(B,a,b){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]),c=(b[0]-a[0])/w,s=(b[1]-a[1])/w
  const yaw=-Math.atan2(s,c)
  const p=(u,y,d=0)=>[a[0]+u*c+d*s,y,a[1]+u*s-d*c]
  const panel=(u0,u1,bottom,top,v,col,finish='metal')=>
    B.quad(p(u0,bottom,v),p(u0,top,v),p(u1,top,v),p(u1,bottom,v),col,finish)
  const box=(u,y,v,l,h,d,col,finish='metal')=>B.box(...p(u,y,v),l,h,d,col,finish,yaw)
  const solid=(u,y,v,l,h,d)=>B.solid(...p(u,y,v),l,h,d,yaw)
  return {p,panel,box,solid,w,yaw}
}
function circuit(B,points,paint){
  points.forEach((a,i)=>paint(frame(B,a,points[(i+1)%points.length]),i))
}

// Cut the two atrium roof lights out of the concave podium by slicing the
// footprint at its vertices and the end planes of each roof light.
function roofDeck(B,corners=secFootprint,y=lowerTop,openings=wells,glazed=true){
  const stops=[...new Set([...corners.map(p=>p[1]),...openings.flatMap(p=>p.slice(2))])].sort((a,b)=>a-b)
  function deck(l,r,z,Z){
    const sheet=h=>[[l(z),h,z],[l(Z),h,Z],[r(Z),h,Z],[r(z),h,z]]
    B.quad(...sheet(y-.062),pearl,'concrete')
    const planted=y===lowerTop&&z>=50
    B.quad(...sheet(y),planted?0x6a883e:y>30?0xe2e4df:0xb1b8ae,planted?'rug':'stone')
    B.barrier(...sheet(y))
  }
  for(let j=1;j<stops.length;j++){
    const z=stops[j-1],Z=stops[j],m=(z+Z)*.5,edges=[]
    for(let i=0;i<corners.length;i++){
      const [a,b]=corners[i],[c,d]=corners[(i+1)%corners.length]
      if((b<m)===(d<m))continue
      edges.push(t=>a+(t-b)*(c-a)/(d-b))
    }
    for(const [l,r,low,high] of openings)if(low<m&&high>m)edges.push(()=>l,()=>r)
    edges.sort((l,r)=>l(m)-r(m))
    for(let i=1;i<edges.length;i+=2)deck(edges[i-1],edges[i],z,Z)
  }
  if(!glazed)return
  for(const [x,X,z,Z] of openings){
    const width=X-x,depth=Z-z
    const rim=[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]]
    B.quad(...rim,0xa3c9d9,'glass')
    B.barrier(...rim)
    for(let i=0,n=Math.ceil(width/2);i<=n;i++){
      const u=x+i*width/n
      B.box(u,y+.01,(z+Z)/2,i%3?.085:.16,i%3?.12:.27,depth+.09,pearl,'metal')
    }
    for(let i=0,n=Math.ceil(depth/3.8);i<=n;i++){
      const v=z+i*depth/n
      B.box((x+X)/2,y-.016,v,width,.092,.078,steel,'metal')
      if(i%2===0){
        B.box((x+X)/2,y-.208,v,width,.104,.111,white,'metal')
        B.box((x+X)/2,y-.266,v,width-.64,.021,.043,0xffebbb,'emit')
      }
    }
  }
}

// Transparent on the three inhabited levels, with floor fascias,
// continuous transoms and recessed service panels. Only the vestibule
// openings below the first transom interrupt the collision envelope.
function podium(B){
  circuit(B,secFootprint,({w,solid,p,panel,box},i)=>{
    const opening=portals.has(i),bottom=opening?5.4:0
    const store=i===0||i===1||i===28||i===29,avenue=i<=14,quad=i>=18&&i<=22
    const bays=Math.max(1,Math.round(w/(quad?2.26:1.69))),step=w/bays
    solid(w*.5,(bottom+lowerTop)/2,0,w+.055,lowerTop-bottom,.16)
    for(let j=opening?1:0;j<3;j++){
      const y=j*5.4
      panel(0,w,y+.078,y+5.313,.003,j===0?0x9ebed2:0x8eacbb,'glass')
      for(const [level,h,col] of [[.056,.112,black],[3.75,.09,slate],[5.21,.38,black]]){
        box(w/2,y+level,.028,w+.011,h,.113,col)
      }
      if(j>0){
        panel(0,w,y+.08,y+.66,.065,0x566773,'metal')
        box(w/2,y+.66,.108,w,.076,.13,steel)
        if(avenue||quad){
          // Narrow external sun shelves on the recessed lobby ribbons.
          for(let k=0;k<3;k++)box(w/2,y+4.711-k*.466,.209,w,.048,.412,steel)
        }
      }
      if(!quad&&j<2&&i!==7&&i!==12){
        box(w/2,y+5.145,.156,w,.529,.373,avenue?0xc7cfce:pearl)
        box(w/2,y+4.865,.219,w,.059,.36,black)
      }
      if(store){
        for(let k=0;k<bays;k++){
          if((k+i)%7>1&&i!==1)continue
          panel(k*step+.026,(k+1)*step-.026,y+.067,y+5.08,.043,0xb1b2a9,'concrete')
          panel(k*step+.096,(k+1)*step-.096,y+3.81,y+4.96,.054,0x293541,'window')
        }
      }
    }
    for(let k=0;k<=bays;k++){
      const u=k*step
      if(k%4===0||k===bays)box(u,(lowerTop+bottom)/2,.046,.143,lowerTop-bottom,.237,slate)
      else{
        panel(u-.038,u+.038,bottom,lowerTop,.112,0x34404b)
        B.quad(p(u,bottom,.111),p(u,lowerTop,.111),p(u,lowerTop,-.05),p(u,bottom,-.05),black,'metal')
      }
      if(k%3===1&&k!==bays&&!store){
        for(let j=opening?1:0;j<3;j++)panel(u+.034,u+step-.034,j*5.4+4.755,j*5.4+4.795,-.129,0xffefcf,'emit')
      }
    }
    box(w/2,16.037,.031,w,.307,.281,steel)
  })
  roofDeck(B)
}

// The planted ribbons become progressively narrower as the building
// steps up from Engineering Yard to the laboratory terraces. Their outer
// corners follow the changes of direction in the City's roof outline.
const terraceLines=[
  [[132,16.3],[151.18,58.1],[125.78,73.1],[108,45.1],[98,45.1]],
  [[63.5,43],[42.1,54],[36,88],[18,85],[16.1,56],[22.8,50.5],[9.4,50]]
]
const eaves=[
  [[132.42,16.3],[154.96,64.85],[122.64,82.92],[100.72,52.02],[95.54,51.69]],
  [[64.22,50.26],[47.82,62],[40.96,97.23],[16.11,92.11],[12.04,57.45],[14.42,56.59],[9.4,55.8]]
]
// The yellow café chairs on Engineering Yard's upper overlook have
// open slatted backs. They face each other across a pale round table.
function cafe(B,x,z,a,chair){
  const c=Math.cos(a),s=Math.sin(a),p=(u,h,v)=>[x+c*u-s*v,16.209+h,z+s*u+c*v]
  B.rod(p(0,0,0),p(0,.046,0),.316,slate,'metal',.237)
  B.rod(p(0,.046,0),p(0,.758,0),.048,steel,'metal')
  B.rod(p(0,.746,0),p(0,.798,0),.487,white,'metal',.487,14)
  for(const sign of [-1,1]){
    const u=sign*.815,v=sign*1.03
    B.quad(p(u-.21,.446,-.235),p(u-.21,.446,.235),p(u+.21,.446,.235),p(u+.21,.446,-.235),chair,'metal')
    for(let i=0;i<5;i++){
      const h=.515+i*.081
      B.quad(p(v,h,.23),p(v,h,-.23),p(v,h+.06,-.23),p(v,h+.06,.23),chair,'metal')
    }
    for(const side of [-1,1]){
      B.beam(p(v,.006,side*.223),p(v,.9,side*.223),.029,.032,chair,'metal')
      B.beam(p(u-.195*sign,.006,side*.223),p(u-.195*sign,.451,side*.223),.029,.03,chair,'metal')
    }
  }
}
function terraces(B){
  for(const [index,inner] of terraceLines.entries()){
    for(let level=0;level<3;level++){
      const y=5.4*(level+1),ratio=[1,.715,.428][level]
      const outer=inner.map((p,j)=>p.map((v,k)=>v+(eaves[index][j][k]-v)*ratio))
      const edges=[inner[0],...outer,inner.at(-1)]
      for(let j=1;j<edges.length;j++){
        const a=edges[j-1],b=edges[j]
        const {box,p,w,panel}=frame(B,a,b)
        if(w<.5)continue
        const n=Math.ceil(w/1.667)
        const face=(height,h,d,col)=>box(w/2,y+height,.014,w+.071,h,d,col)
        face(-.603,1.195,.261,pearl)
        face(-1.224,.085,.382,slate)
        face(.047,.137,.28,0xc2c5ba)
        face(1.041,.047,.06,steel)
        panel(0,w,y+.086,y+1.01,0,0x97acb7,'glass')
        B.barrier(p(0,y-1.12),p(w,y-1.12),p(w,y+1.041),p(0,y+1.041))
        B.near(near)
        for(let k=0;k<=n;k++){
          const u=k*w/n
          if(k<n)panel(u-.01,u+.01,y-1.19,y-.034,.147,steel)
          B.quad(p(u-.021,y),p(u-.021,y+1.041),p(u+.021,y+1.041),p(u+.021,y),steel,'metal')
          if(k<n&&w>3){
            const color=green[(k*13+j*3+level)%green.length],end=(k+1)*w/n
            // Low planter grasses as short, irregular groups of folded blades.
            for(let t=0;t<5;t++){
              const x=u+(end-u)*(t+.28)*.2,h=.13+.18*Math.abs(Math.sin(x*71))
              B.tri(p(x-.195,y+.017,-.48),p(x+.073,y+h,-.502),p(x+.19,y+.016,-.354),color,'plain')
              B.tri(p(x-.15,y+.021,-.34),p(x-.04,y+h*.83,-.42),p(x+.164,y+.022,-.531),green[(k+t)%5],'plain')
            }
          }
        }
        B.near(0)
        if(j===1||j===edges.length-1)continue
        const q=(v,h)=>[v[0],h,v[1]]
        const surface=h=>[q(inner[j-2],h),q(inner[j-1],h),q(b,h),q(a,h)]
        B.quad(...surface(y),0x73813c,'rug')
        B.quad(...surface(y-1.12),0xb8bcb9,'concrete')
        B.barrier(...surface(y))
        if(w>=8){
          const n=Math.max(1,Math.floor(w/7.73))
          for(let k=0;k<n;k++){
            const u=(k+.5)*w/n
            box(u,y-1.186,-.485,2.21,.038,.088,0xffe6ba,'emit')
          }
        }
      }
    }
  }
}

// Upper-level plan registered to the three north returns of Boston's
// roof polygon. The narrower links are glazed all the way up. Their
// stacked horizontal blades contrast with the three white lab volumes.
const labs=[
  [-8.04,2.24],[31.4,2.76],[31.32,10.65],[40.64,10.76],[41,-1.36],
  [93.89,-.43],[93.55,11.64],[100.62,11.78],[100.62,3.98],[132.13,4.38],
  [131.68,46.29],[116.51,46.29],[116.51,52.02],[86.08,51.69],[86.14,44.21],
  [66.59,44.21],[66.59,48.93],[36.96,48.93],[36.96,41.54],[21.57,41.54],
  [21.57,57.45],[-16.01,56.78],[-15.5,21.33],[-8.49,21.42]
]
const connectors=new Set([2,6,14,18])
const atria=[[60,94.8,22.4,40.2],[105.3,124.6,9.14,26.2]]

function labWall(B,f){
  const {w,p,panel,box,solid}=f
  const n=Math.max(1,Math.round(w/4.14)),pitch=w/n
  solid(w/2,26.56,-.08,w+.05,20.72,.22)
  // The tiled white bands behind the screen are much wider than a
  // curtain wall transom. Each square opening contains a separate vent.
  panel(0,w,16.27,36.45,-.15,0xdfe5e4)
  box(w*.5,16.295,-.026,w,.208,.688,0x56616a)
  box(w*.5,36.438,.008,w,.159,.312,steel)
  const floor=5.005
  for(let k=0;k<n;k++){
    const u=pitch*(k+.5),a=u-pitch*.354,b=u+pitch*.354
    panel(pitch*k,pitch*k+.019,16.45,36.38,-.136,0x9fa8ad)
    for(let j=0;j<4;j++){
      const low=16.4+floor*j+.58,high=low+3.465
      // Recessed jambs and a darker strip immediately below the head.
      panel(a-.078,b+.078,low-.084,high+.081,-.121,slate)
      panel(a,b,low,high,-.095,0xffffff,'window')
      panel(a-.09,b+.09,high+.108,high+.132,-.124,0xb3bfc3)
      const divider=a+pitch*(k%2?.461:.233)
      panel(divider-.042,divider+.042,low,high,-.063,0xd6dfe1)
      panel(a,b,low+1.255,low+1.324,-.059,0xb4c3c9)
      B.quad(p(a-.05,low,-.08),p(b+.05,low,-.08),p(b+.05,low,.035),p(a-.05,low,.035),pearl,'metal')
      if((k+3*j)%8===0)panel(a+.1,b-.07,high-.18,high-.137,-.051,0xffecc1,'emit')
    }
  }
}

function lantern(B,{p,w,panel,box,solid},inner=false){
  const n=Math.ceil(w/1.9)
  solid(w/2,26.38,-.068,w,20.22,.198)
  panel(0,w,16.23,36.38,-.048,inner?0xb5c3d0:0x97a5ab,'window')
  for(let i=0;i<=n;i++){
    const u=w*i/n
    box(u,26.325,.013,.106,20.23,.21,0x4f5860)
  }
  for(let j=0;j<=20;j++){
    const y=16.32+j
    box(w*.5,y,.117,w+.048,j%5===0?.265:.086,j%5===0?.462:.334,j%5?steel:0x5c676b)
    if(j%5===4){
      panel(.17,w-.17,y-.125,y-.077,.07,0xffedc6,'emit')
      B.quad(p(0,y,-.089),p(0,y,.47),p(w,y,.47),p(w,y,-.089),warm,'metal')
    }
  }
}

// Profile variations follow Behnisch's North, East, West and South
// hydroformed shade diagrams. At each vertical tension rod, the next
// cassette is offset by half a pitch. The diagonal fold catches the sun
// on one side and reads as a narrow, shaded return on the other.
function screen(B,{w,p,panel,box,yaw}){
  const north=Math.cos(yaw)>.72,south=Math.cos(yaw)<-.72,east=Math.sin(yaw)<-.72
  const cols=Math.round(w/.75),dx=w/cols,rows=27,dy=20.35/rows
  const depth=.794,arm=north?.173:south?.304:.242
  for(const y of [16.411,36.829])box(w*.5,y,depth,w+.044,.082,.123,steel)
  B.near(near)
  for(let k=0;k<=cols;k++){
    const x=k*dx
    panel(x-.013,x+.013,16.37,36.929,depth,0x9ca7ac)
    if(k%4===0){
      for(const y of [16.4,21.27,26.29,31.31,36.43]){
        B.quad(p(x-.041,y,-.08),p(x+.041,y,-.08),p(x+.041,y,depth),p(x-.041,y,depth),steel,'metal')
      }
    }
    if(k===cols)break
    for(let j=0;j<rows;j++){
      const top=16.405+dy*(j+1)-(k%2?dy*.5:0)
      const d=arm*(.96+.087*((j+2*k)%4))
      const u=east?x+dx:x,v=east?x:x+dx
      const A=p(u,top,depth),D=p(v,top,depth)
      const C=p(v,top-.043,depth+d),T=p(u+.078*(v-u),top-.095,depth+d*.38)
      const R=p(v,top-dy*.91,depth),G=p(v-(v-u)*(north?.051:.123),top-(south?.216:.137),depth+d*.851)
      B.quad(A,D,C,T,white,'metal')
      B.tri(T,C,G,south?0xb8c4cb:0xc8d2d8,'metal')
      B.tri(G,C,R,0x9eacb7,'metal')
      B.tri(D,C,R,pearl,'metal')
      if(north)B.tri(R,p(u,top-dy*.917,depth),p(v,top-dy*.91,depth+d*.728),0xb1c2ce,'metal')
    }
  }
  B.near(0)
  // From beyond the next block the individual blades reduce to bright
  // thin lines. Keep that silhouette without paying for all the folds.
  B.far(near)
  for(let j=0;j<rows;j++){
    const y=16.404+dy*(j+.81)
    panel(0,w,y-.055,y+.055,depth,0xe5e9eb)
  }
  for(let k=0;k<=cols;k++)panel(k*dx-.031,k*dx+.031,16.41,36.82,depth,0xbfcad1)
  B.far(0)
}

function laboratory(B){
  roofDeck(B,labs,16.33,wells,false)
  roofDeck(B,labs,36.456,atria)
  circuit(B,labs,(run,i)=>{
    if(connectors.has(i))lantern(B,run)
    else{labWall(B,run);screen(B,run)}
  })
  for(const [x,X,z,Z] of atria){
    circuit(B,[[x,z],[x,Z],[X,Z],[X,z]],run=>lantern(B,run,true))
  }
}

// Mechanical penthouses follow the longitudinal service spine, including
// the paired banks of extract stacks visible in the SEAS aerial photograph.
function plant(B){
  const top=36.476
  function shed(x,z,w,d,h){
    B.box(x,top+h/2,z,w,h,d,0xb1b9bd,'metal')
    B.box(x,top+h,z,w+.28,.155,d+.28,0xe1e6e6,'metal')
    B.solid(x,top+h/2,z,w,h,d)
    for(const s of [-1,1]){
      const rear=z+s*(d/2+.049)
      B.box(x,top+h*.554,rear,w-.4,h*.588,.074,0x4a575c,'metal')
      for(let i=0;i<8;i++){
        const y=top+h*(.285+i*.078)
        B.quad([x-w/2+.19,y,rear+s*.109],[x+w/2-.19,y,rear+s*.109],
          [x+w/2-.19,y+.063,rear+s*.06],[x-w/2+.19,y+.063,rear+s*.06],0x98a4aa,'metal')
      }
      B.box(x+s*(w/2-.117),top+h*.5,z,.063,h-.05,d+.108,0x939c9e,'metal')
    }
  }
  shed(3.6,17.4,10.8,22.1,2.149)
  shed(25.45,19.38,22.45,18.64,2.467)
  shed(46.075,16.395,18.794,12.67,2.132)
  shed(71.936,14.25,25.64,11.32,2.273)
  shed(96.081,15.507,15.45,12.618,2.219)
  shed(114.252,34.81,23.25,10.13,1.721)
  for(const x of [74.193,76.478])for(let i=0;i<4;i++){
    const z=10.647+i*2.231
    B.rod([x,38.83,z],[x,39.05,z],.94,slate,'metal',.94,12)
    B.rod([x,39.06,z],[x,40.16,z],.88,0xc8d0d0,'metal',.769,12)
    B.rod([x,40.16,z],[x,40.251,z],.79,steel,'metal',.79,12)
    B.rod([x,40.251,z],[x,40.259,z],.677,black,'plain',.677,12)
  }
  for(const [x,z] of [[4,19],[15.9,25.3],[26.58,26],[32.5,25.84],[63,11.65],[67.76,11.65],
    [90.41,13.14],[93.63,13.14],[96.77,13.14],[118,35.51],[123.32,35.51]]){
    B.box(x,38.39,z,2.26,1.109,2.04,0x818b8c,'metal')
    B.rod([x,38.87,z],[x,39.7,z],.8,pearl,'metal',.736,10)
    B.rod([x,39.7,z],[x,39.716,z],.66,slate,'metal',.66,10)
  }
  for(const [x,z,w,d] of [[21,26,9,1],[51.4,24.1,1.43,5.73],[40.6,30.2,23.104,1.17],
    [88.7,19.62,5.23,1.23],[116,27.67,2.44,5.86],[1.53,41.21,2.61,9.66]]){
    B.box(x,37.091,z,w,.894,d,0xb4bfc2,'metal')
    const big=w>d?w:d
    for(let k=.25;k<big;k+=1.54)
      B.box(x+(w>d?k-w/2:0),37.086,z+(w>d?0:k-d/2),w>d?.067:w+.11,.948,w>d?d+.11:.067,steel,'metal')
  }
}

export function addSecEnvelope(B){
  podium(B)
  terraces(B)
  laboratory(B)
  // Seating, concrete pavers and bollard lights set into sedum beds.
  for(const [x,z,a,width] of [[27.1,62.44,.07,12.2],[28.2,80.68,.164,13.224],
    [124.62,57.6,-.457,11.3],[133.17,61.68,-.457,9.18]]){
    const c=Math.cos(a),s=Math.sin(a)
    B.box(x,16.206,z,width,.012,3.34,0xa7a29a,'stone',-a)
    B.near(near)
    for(let i=-1;i<=1;i++){
      const u=i*width*.322
      cafe(B,x+u*c,z+u*s,a-.066,i===0?0xd53f27:0xf8ce32)
    }
    for(const side of [-1,1]){
      const u=side*width*.52,X=x+u*c,Z=z+u*s
      B.rod([X,16.2,Z],[X,16.73,Z],.064,slate,'metal')
      B.rod([X,16.73,Z],[X,16.86,Z],.065,0xffe7a6,'emit')
    }
    B.near(0)
  }
  plant(B)
}
