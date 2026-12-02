// Sert's south terraces and laboratory block, Cambridge assessor 266-18.
// Measurements refer to the five surveyed objects 326–330. The south facade
// has two distinct elevations: projecting white sunscreen blades face the
// plaza, while the long sides have flush window ribbons and ribbed end panels.
const cos=.9635/Math.hypot(.9635,.2677), sin=.2677/Math.hypot(.9635,.2677);
export function scienceBasis(u,y,v){return [20+u*cos+v*sin,y,-605-u*sin+v*cos]}
const east=p=>(p[0]-20)*cos-(p[2]+605)*sin;
const south=p=>(p[0]-20)*sin+(p[2]+605)*cos;
export function insideScienceCanopy(x,z){
  const p=[x,0,z],u=east(p),v=south(p);
  return u>=-1.45&&u<=8.1&&v>=44.03&&v<=48.01;
}
const clear='science-clear';
const roomChart='../science-center/plaza-glazing';
const stone='concrete',rib='science-ribs',solid='solid';
const glass='yard-pane|new-yard|unlit|solid', nightGlass='yard-pane|new-yard|lit|solid';
const channel='yard-pane|new-yard|unlit|science-channel-glass';
const pale=0xe0d9c9,cream=0xf3eee3,white=0xe6e8df,bronze=0x443e38;
const panes=[0x4e6168,0x64747a,0x405255,0x728188,0x48595c,0x57656a,0x435453];
const eps=1e-5;

function cut(poly,index,limit,sign){
  const result=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],pa=(a[index]-limit)*sign,pb=(b[index]-limit)*sign;
    if(pa>=-eps)result.push(a);
    if((pa>eps&&pb< -eps)||(pa< -eps&&pb>eps)){
      const t=pa/(pa-pb);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
  }
  return result;
}

// Clip all three-dimensional finishes to their municipal triangles. A post
// crossing the diagonal between two survey triangles has no artificial end
// face there. Local coordinates also keep the ribbon aligned up each terrace.
function wall(B,points,nx,nz){
  const p=points[0],en=nx*cos-nz*sin,sn=nx*sin+nz*cos;
  const cross=Math.abs(sn)>.92,along=Math.abs(en)>.92;
  let tx=nz,tz=-nx;
  const ref=cross?[cos,-sin]:along?[sin,cos]:[1,0];
  if(tx*ref[0]+tz*ref[1]<0){tx=-tx;tz=-tz}
  const coordinate=pt=>cross?east(pt):along?south(pt):(pt[0]-20)*tx+(pt[2]+605)*tz;
  const t0=coordinate(p),scale=cross?tx*cos-tz*sin:along?tx*sin+tz*cos:1;
  const at=(t,y,d=0)=>[p[0]+(t-t0)*tx/scale+nx*d,y,p[2]+(t-t0)*tz/scale+nz*d];
  const polygon=points.map(pt=>[coordinate(pt),pt[1]]);
  const a=Math.min(...polygon.map(pt=>pt[0])),b=Math.max(...polygon.map(pt=>pt[0]));
  const low=Math.min(...polygon.map(pt=>pt[1])),high=Math.max(...polygon.map(pt=>pt[1]));
  function panel(l,r,base,top,depth,mat,tint,back=depth,chart=null){
    if(l>=b-eps||r<=a+eps||base>=high-eps||top<=low+eps||l>=r||base>=top)return;
    let poly=polygon;
    for(const [idx,lim,dir] of [[0,l,1],[0,r,-1],[1,base,1],[1,top,-1]])poly=cut(poly,idx,lim,dir);
    if(poly.length<3)return;
    const xRepeat=mat===rib?.74:mat===channel?.50:4.4,yRepeat=mat===rib?.9:3.6;
    const uv=chart===null?([x,y])=>[x/xRepeat,y/yRepeat]:([x,y])=>[
      ((chart%4)+.015+.97*(x-l)/(r-l))/4,
      (1-Math.floor(chart/4)+.012+.976*(y-base)/(top-base))/2
    ];
    for(let i=1;i<poly.length-1;i++){
      const tri=[poly[0],poly[i],poly[i+1]];
      B.tri(mat,tint,...tri.map(([x,y])=>at(x,y,depth)),...tri.map(uv));
    }
    if(back===depth)return;
    for(let j=0;j<poly.length;j++){
      const c=poly[j],e=poly[(j+1)%poly.length];
      if(Math.hypot(c[0]-e[0],c[1]-e[1])<.012)continue;
      if(![[0,l],[0,r],[1,base],[1,top]].some(([axis,val])=>Math.abs(c[axis]-val)<.001&&Math.abs(e[axis]-val)<.001))continue;
      B.quad(solid,tint,at(...c,depth),at(...e,depth),at(...e,back),at(...c,back));
    }
  }
  return {a,b,low,high,panel,en,sn,polygon,at,builder:B};
}

const floors=[0,4.60,10.37,14.22,18.42,22.30,25.92,29.88,33.96,38.12,43];
// The intersection of a horizontal sunshade with an individual survey face.
function shadeSpan(polygon,y){
  const xs=[];
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
  }
  return xs.length===2?[Math.min(...xs),Math.max(...xs)]:null;
}
function sectionRows(f,kind,last){
  const {a,b,low,high,panel}=f;
  for(let row=0;row<floors.length-1;row++){
    const y=floors[row],top=floors[row+1],h=top-y;
    if(top<=low+.015||y>=high-.015)continue;
    if(row===0&&kind==='south-entry')continue;
    const end=kind==='south'||kind==='east-south'||kind==='south-entry', terrace=kind==='terrace';
    const primary=end||terrace,ground=row===0;
    const pitch=end?2.13:terrace?2.27:kind==='atrium'?1.32:2.42;
    const origin=end?-1.36:terrace?-1.02:-63.0;
    const sill=ground?.24:y+(row===1?.48:.41),head=top-(end?.96:primary?.88:.68);
    panel(a-1,b+1,y,sill,.105,stone,ground?0xb7ac98:pale,-.04);
    panel(a-1,b+1,head,top,.16,stone,primary?pale:0xd4cebd,-.04);
    panel(a-1,b+1,top-.105,top-.06,.175,solid,0xb0a89b);
    const grilleY=head-.06,shade=end&&!ground?shadeSpan(f.polygon,grilleY):null;
    for(let i=Math.floor((a-origin)/pitch);i<=Math.floor((b-origin)/pitch);i++){
      const l=origin+i*pitch,r=l+pitch,seed=Math.abs(i*19+row*37);
      // The end panel of each receding side is ribbed aggregate rather than glass.
      const blind=terrace&&last!==null&&((l+r)/2>last-2.46);
      if(blind){panel(l+.016,r-.016,sill,head,.053,rib,0xa99d90);continue}
      const tint=panes[seed%panes.length],lit=seed%9===2;
      if(end){
        // Front glass and the red interior rail sit in separate planes. A
        // second, inset set of window surfaces retains sightline parallax.
        const depth=ground?1.03:.72;
        const back=lit?nightGlass:solid;
        const room=[0x8b8980,0x6b726f,0x828681,0x686b65,0x827c70][seed%5];
        panel(l,r,sill,head,-depth,back,room,-.06);
        // This photograph is registered to individual clear apertures. The
        // narrow red band, sash, grille and blade are separate 3D elements.
        if(!ground){
          const sample=(Math.abs(i)+(row%2)*4)%8;
          panel(l+.03,r-.03,sill+.74,head-.07,-depth+.038,roomChart,0xdcded8,-depth+.038,sample);
        }
        if(ground&&seed%3!==0){
          const u=l+pitch*(.23+(seed%3)*.12);
          panel(u,u+pitch*.31,sill+.39,sill+.77,-depth+.15,solid,0x686659);
          panel(u+.03,u+pitch*.29,sill+.77,sill+.95,-depth+.17,solid,0x4a5251);
          panel(l+.17,r-.14,head-.23,head-.18,-depth+.14,solid,seed%2?0xdcd7bd:0xb6b8ab);
        }
        panel(l,r,sill,head,-.055,clear,tint);
      }else panel(l,r,sill,head,-.055,lit?nightGlass:glass,tint);
      const split=sill+(head-sill)*(end?.29:.73);
      panel(l,r,split-.028,split+.036,.015,solid,0x8e9895);
      // Original red interior rail/band shows through selected plaza panes.
      if(end)panel(l+.055,r-.055,sill+(ground?1.13:.51),sill+(ground?1.22:.65),-.23,solid,seed%3===0?0x90504d:0xa45651);
      if(ground&&kind==='east-south'){
        if((i%4+4)%4===1)panel(l-.02,r+.025,y,head,.16,rib,0x8d8980,-.04);
        else panel(l+.06,r-.05,.24,.90,.03,solid,0x9ea8a4);
      }
      if(ground&&kind==='south'&&l>7.0&&l<10.15)
        panel(l-.03,r+.03,y,head,.17,rib,0x867e76,-.04);
      if(seed%11===5&&!ground&&!end){
        const drop=(head-sill)*.39;
        panel(l+.05,r-.05,head-drop,head-.04,-.013,solid,0xbab6a9);
      }
      const jamb=primary?.058:.045;
      panel(l,l+jamb,sill,head,.018,solid,primary?0xcdcfc3:0x909d97,-.055);
      if(!end&&((i+2)%3===0||ground))panel(l+.55*pitch-.018,l+.55*pitch+.018,sill,head,.013,solid,0xa8b0a7);
      if(end&&!ground){
        // White cast blades project forward of BOTH the glass and the metal
        // eggcrate. Their shadow and the view through the grille change with the sun.
        panel(l-.065,l+.065,y+.25,top-.41,.62,solid,white,-.015);
        if(shade){
          const left=Math.max(l+.065,shade[0]),right=Math.min(r-.065,shade[1]);
          if(right-left>.01){
            const at=(x,d)=>f.at(x,grilleY,d);
            f.builder.quad('science-sunshade',0xffffff,at(left,.04),at(right,.04),at(right,.592),at(left,.592),
              [left/.125,0],[right/.125,0],[right/.125,4.42],[left/.125,4.42]);
          }
        }
      }
      if(primary&&i%2===0)panel(l-.012,l+.012,head+.025,top-.12,.171,solid,0x989184);
    }
  }
}

function channelWall(f){
  const {a,b,low,high,panel}=f;
  panel(a-1,b+1,low-.01,high+.01,0,channel,0xbdd5cc);
  for(let i=Math.floor(a/.55);i<=Math.ceil(b/.55);i++)panel(i*.55-.012,i*.55+.012,low-.01,high+.01,.025,solid,0xc2d9d1);
  for(let j=0;j<5;j++)panel(a-1,b+1,j*4.34-.052,j*4.34+.052,.097,solid,0x9faea7,0);
}

function slabWall(f,tint,mat=rib){
  const {a,b,low,high,panel}=f;
  panel(a-1,b+1,low-.01,high+.01,0,mat,tint);
  for(let i=Math.floor(a/2.55);i<=Math.ceil(b/2.55);i++)
    panel(i*2.55-.017,i*2.55+.017,low-.01,high+.01,.012,solid,0x686761);
}

function entrance(B){
  const P=scienceBasis;
  function face(u0,u1,y0,y1,v,mat,tint){
    B.quad(mat,tint,P(u0,y0,v),P(u0,y1,v),P(u1,y1,v),P(u1,y0,v),[0,0],[0,1],[1,1],[1,0]);
  }
  function solidBox(u0,u1,y0,y1,v0,v1,mat,tint){
    face(u0,u1,y0,y1,v1,mat,tint);face(u1,u0,y0,y1,v0,mat,tint);
    for(const u of [u0,u1])B.quad(mat,tint,P(u,y0,v0),P(u,y1,v0),P(u,y1,v1),P(u,y0,v1));
    for(const y of [y0,y1])B.quad(mat,tint,P(u0,y,v0),P(u1,y,v0),P(u1,y,v1),P(u0,y,v1));
  }
  // The city's little 4.60 m high box outlines the canopy. Its four walls
  // would block the approach. The glass vestibule stands behind two piers.
  const back=44.03,left=-1.45,right=8.10;
  for(const u of [left+.16,right-.24])solidBox(u-.12,u+.12,.02,4.60,back,45.87,rib,0x807a71);
  solidBox(left,right,4.38,4.60,back,48.01,stone,pale);
  for(let i=0;i<5;i++){
    const l=left+.27+i*1.79,r=l+1.79;
    face(l,r,.035,4.37,back,clear,panes[(i+3)%panes.length]);
    face(l,r,.025,4.37,back-1.93,glass,0x687676);
    solidBox(l,l+.08,.03,4.38,back-1.94,back-1.81,solid,0x737976);
    solidBox(l,r,2.44,2.51,back-1.94,back-1.80,solid,0x777c77);
    if(i%2===0){
      face(l+.16,l+.42,1.06,1.40,back-1.79,solid,0xc5c9be);
      face(l+.19,l+.40,1.25,1.30,back-1.785,solid,0x9e5756);
    }
    solidBox(l+.42,r-.26,4.12,4.16,back-1.61,back-.14,solid,0xe1d9bf);
    for(const [a,b] of [[l,l+.056],[r-.045,r]])solidBox(a,b,.02,4.38,back+.02,back+.14,solid,bronze);
    solidBox(l,r,.075,.17,back+.02,back+.12,solid,bronze);
    solidBox(l,r,2.48,2.59,back+.02,back+.14,solid,bronze);
    if(i<4){
      solidBox(l+.12,l+.15,.96,1.54,back+.14,back+.23,solid,0xa7a8a0);
      solidBox(l+.12,r-.18,1.11,1.16,back+.08,back+.15,solid,0x747770);
    }
  }
  face(left+.20,right-.22,2.51,2.92,back+.145,solid,bronze);
  face(1.28,5.44,2.51,2.92,back+.15,'science-entrance-sign',0xffffff);
  solidBox(left,right,-.01,.045,back-1.94,back,stone,0xb6ad9a);
  for(const u of [left,right]){
    B.quad(solid,0xb5aea0,P(u,.02,back-1.94),P(u,4.38,back-1.94),P(u,4.38,back),P(u,.02,back));
  }
  solidBox(left,right,4.22,4.38,back-1.94,back,solid,0xc7c3b4);
  // Two lateral cheeks meet the original measured wall exactly at the facade.
  for(const u of [left,right])B.quad(rib,0x8e877b,P(u,0,back),P(u,4.38,back),P(u,4.38,45.65),P(u,0,45.65));
}

function gableFrames(B){
  const faces=[
    [[-66.60,11.32,6.45],[-60.09,15.19,7.90],[-46.56,23.28,6.18]],
    [[-31.72,31.58,6.17],[-18.30,39.46,7.90],[-13.53,42.33,6.88]]
  ];
  for(const pts of faces){
    // The two auditorium gables are a diagonal pair; the apexes are not
    // centered on the assessor outline. Two parallel exposed steel frames
    // stand outside the dark inclining auditorium walls in the plaza views.
    function beam(a,b,t,w,h){
      const point=(p,v,y)=>scienceBasis(p[0]-.51*(t+v),p[2]+y,p[1]+.86*(t+v));
      const quad=(...p)=>B.quad(solid,0x393d3b,...p);
      for(const v of [-w/2,w/2])quad(point(a,v,-h/2),point(b,v,-h/2),point(b,v,h/2),point(a,v,h/2));
      for(const y of [-h/2,h/2])quad(point(a,-w/2,y),point(b,-w/2,y),point(b,w/2,y),point(a,w/2,y));
    }
    for(const t of [.12,-2.35]){
      for(let i=1;i<3;i++)beam(pts[i-1],pts[i],t,.20,.22);
      for(const p of [pts[0],pts[2]])beam([p[0],p[1],5.35],p,t,.20,.18);
    }
  }
}

function dome(B,points){
  const center=east(points[0])<8?[2.58,-7.03]:[12.36,-7.13];
  const angle=p=>Math.atan2(south(p)-center[1],east(p)-center[0]);
  const a=angle(points[0]),s=points.map(p=>{let d=angle(p)-a;return a+Math.atan2(Math.sin(d),Math.cos(d))});
  const tint=[0xcfcec3,0xd6d6cb,0xc5c5ba,0xd0d2c8][Math.abs(Math.floor((a+Math.PI)*4))%4];
  B.tri('science-ribs',tint,...points,...points.map((p,i)=>[s[i]*2.8,p[1]/1.85]));
}

function drawWall(B,points,object,nx,nz){
  const u=points.reduce((s,p)=>s+east(p)/3,0),v=points.reduce((s,p)=>s+south(p)/3,0);
  const f=wall(B,points,nx,nz),southward=f.sn>.95,perp=Math.abs(f.en)>.94;
  if(object===326){
    // Drop only the sides spanning the small surveyed entry canopy.
    if(v>45.70 && u> -1.65 && u<8.40 && f.high<4.7)return;
    if(v>45.40&&v<46 && u> -1.52 && u<8.08 && southward){
      sectionRows(f,'south-entry',null);return;
    }
    if(v> -17.60&&v<45.95&&u> -1.75&&u<16.20){
      if(southward){sectionRows(f,'south',null);return}
      if(perp){
        // The survey contains large side triangles spanning several setbacks.
        // Clip each group at its own terrace end coordinate before treating
        // the last bay as solid, so blind panels follow the real steps.
        let previous=-17.6;
        for(const boundary of [-1.05,8.16,17.22,26.42,35.49,45.66]){
          if(f.b>previous&&f.a<boundary){
            const clipped={...f,a:Math.max(f.a,previous),b:Math.min(f.b,boundary),
              panel:(l,r,...rest)=>f.panel(Math.max(l,previous),Math.min(r,boundary),...rest)};
            sectionRows(clipped,'terrace',boundary);
          }
          previous=boundary;
        }
        return;
      }
    }
    if(u>15.72&&v>45.16&&southward){sectionRows(f,'east-south',null);return}
    if(u>44.65&&v> -6.06&&v<23.85){
      if(perp){
        channelWall(f);
        // Tall clear lights punctuate the cast-glass east history wing.
        for(let i=Math.floor((f.a+7)/4.06);i<=Math.ceil((f.b+7)/4.06);i++)
          for(let row=0;row<4;row++){
            const x=i*4.06-6.33+(row%2?0.55:0),y=row*4.42;
            f.panel(x-.48,x+.48,y+.35,y+4.17,.055,glass,0x658886);
            f.panel(x-.48,x+.48,y+2.92,y+2.97,.086,solid,white);
          }
      }else sectionRows(f,'atrium',null);
      return;
    }
    // Dark angular lecture-hall walls and gable ends at the west of the
    // plaza. Narrow lower panes sit below the inclined upper cheek.
    if(u<-8.45 && v>0.58*u+46.8){
      slabWall(f,0x807b73);
      if(f.high<6.05 && f.b-f.a>2.4 && f.low<1.2){
        let l=Math.ceil(f.a/1.32)*1.32;
        for(;l<f.b;l+=1.32)f.panel(l+.08,l+1.26,.42,1.4,.037,glass,0x54666a);
      }
      return;
    }
    if(u<-1.45&&f.low>=5.6 && v>0){slabWall(f,0xaaa295);return}
    sectionRows(f,'atrium',null);return;
  }
  // Original mechanical towers are blind fluted enclosures above the
  // lab slabs. Do not stamp offices or stone coursing onto their ends.
  // Pale, rounded standing flues bookend the observatory and contrast with
  // the darker cooling-tower enclosures. Both sections are surveyed geometry.
  if(f.high>38.65&&f.low>26.1&&((u> -15.8&&u< -12.9)||(u>20.6&&u<23.6))){
    f.panel(f.a-1,f.b+1,f.low-.02,f.high+.02,0,solid,0xe6e3d9);
    return;
  }
  if(f.low>25.9 || (f.low>20.7&&f.high>30)){slabWall(f,0x827972);return}
  if(f.high>30&&perp){
    const belt=21.36,clipped={...f,high:belt,panel:(l,r,y,top,...rest)=>f.panel(l,r,y,Math.min(top,belt),...rest)};
    sectionRows(clipped,'lab',null);
    slabWall({...f,low:belt},0x827972);
    return;
  }
  if(v< -27.45 || (perp&&v< -26.65)){
    slabWall(f,0xc1b9ab,stone);return;
  }
  if(v>-10.23&&f.sn>.95&&u<-30.3){
    channelWall(f);return;
  }
  if(f.high<8.1){slabWall(f,0xb7b2a6,stone);return}
  sectionRows(f,'lab',null);
}

// Returns just the ordinary roof triangles for the existing aerial or roof
// photograph projection. All vertical city faces are rendered by this module.
export function drawScienceCenterMesh(B,values,objectId){
  const roofs=[];
  for(let j=0;j<values.length;j+=9){
    const p=[[values[j],values[j+1],values[j+2]],[values[j+3],values[j+4],values[j+5]],[values[j+6],values[j+7],values[j+8]]];
    const [a,b,c]=p,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2];
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,side=Math.hypot(nx,nz);
    const low=Math.min(...p.map(q=>q[1])),hi=Math.max(...p.map(q=>q[1]));
    if(hi<.16)continue;
    if(objectId===326&&low>=38.56&&hi>38.60){dome(B,p);continue}
    if(side<.0001 || Math.abs(ny)>side*.23){roofs.push(...a,...b,...c);continue}
    drawWall(B,p,objectId,nx/side,nz/side);
  }
  if(objectId===326){entrance(B);gableFrames(B)}
  return roofs;
}
