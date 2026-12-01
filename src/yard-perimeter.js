import {createElevationBatch} from './house-upgrades.js';
import {perimeterSections} from './yard-perimeter-data.js';

const limestone=0xc9beaa,stoneLight=0xd8cdb7,granite=0xaaa8a0,iron=0x303532;
const brick=0xeaded0;
const root=new URL('../assets/yard-architecture/',import.meta.url);
function frame(x,z,tx,tz){
  return {x,z,tx,tz,at:(u,y,d=0)=>[x+tx*u-tz*d,y,z+tz*u+tx*d]};
}
function lineFrame(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return [frame((a[0]+b[0])/2,(a[1]+b[1])/2,dx/length,dz/length),length];
}
// Arc length lets a gap cross two survey segments, including the curved
// street corners and the gates set back from the Massachusetts Avenue walk.
function survey(line){
  const segments=[];
  let length=0;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],[f,span]=lineFrame(a,b);
    segments.push({a,b,f,span,start:length,end:length+span});
    length+=span;
  }
  function station(x,z){
    let best=Infinity,offset=0;
    for(const {a,f,span,start} of segments){
      const u=Math.min(span,Math.max(0,(x-a[0])*f.tx+(z-a[1])*f.tz));
      const distance=Math.hypot(x-a[0]-u*f.tx,z-a[1]-u*f.tz);
      if(distance<best){best=distance;offset=start+u}
    }
    return offset;
  }
  function point(s){
    const seg=segments.find(e=>e.end>=s)??segments.at(-1);
    return [seg.a[0]+seg.f.tx*(s-seg.start),seg.a[1]+seg.f.tz*(s-seg.start)];
  }
  return {segments,point,station,length};
}

export function addYardPerimeter(T,scene) {
  const group=new T.Group();group.name='Harvard Yard perimeter';scene.add(group);
  const B=createElevationBatch(T,group,root,'Yard stone and iron',['gate-brick']);
  const matrix=new T.Object3D(),hulls=[],picketCells=new Map(),lightIron=0x555852;
  const masonrySectors={
    'Johnston north return':'Mass Ave north','Johnston north wicket':'Mass Ave north',
    'Johnston south return':'Harvard Square','Johnston south wicket':'Harvard Square',
    'Massachusetts Avenue north':'Mass Ave north', 'Meyer forecourt':'North gates','Science Center Plaza':'North gates',
    'Canaday semicircle':'Broadway','Broadway':'Broadway','Quincy Street north':'Quincy north','Quincy Street south':'Quincy south',
    'Class of 1880 terrace':'Terrace','Wigglesworth east':'Mass Ave east','Morgan forecourt':'Mass Ave east',
    'Wigglesworth west':'Mass Ave south','McKean forecourt':'Mass Ave south','Wadsworth':'Mass Ave south','Harvard Square':'Harvard Square'
  };
  function matrixAt(f,u,y,d,w,h,depth){
    matrix.position.set(...f.at(u,y,d));matrix.rotation.y=-Math.atan2(f.tz,f.tx);
    matrix.scale.set(w,h,depth);matrix.updateMatrix();return matrix.matrix.clone();
  }
  function hull(f,u,y,d,w,h,depth){hulls.push(matrixAt(f,u,y+h/2,d,w,h,depth))}
  function masonry(f,u,y,d,w,h,depth,tint=brick){
    for(const side of [-1,1]){
      const z=d+depth*side/2;
      B.quad('gate-brick',tint,f.at(u-w/2,y,z),f.at(u+w/2,y,z),f.at(u+w/2,y+h,z),f.at(u-w/2,y+h,z),[w/.79,h/1.06]);
      const x=u+w*side/2;
      B.quad('gate-brick',tint,f.at(x,y,d-depth/2),f.at(x,y,d+depth/2),f.at(x,y+h,d+depth/2),f.at(x,y+h,d-depth/2),[depth/.79,h/1.06]);
    }
  }
  function turned(f,u,y,d,profile,col){
    const n=8;
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const p=(k,a)=>f.at(u+profile[k][1]*Math.cos(a),y+profile[k][0],d+profile[k][1]*Math.sin(a));
      const a=i*Math.PI/4,b=a+Math.PI/4;
      B.quad('solid',col,p(j-1,a),p(j-1,b),p(j,b),p(j,a));
    }
  }
  function pier(f,u,w,h,cap='flat'){
    B.block(f,u,0,0,w+.075,.23,w+.10,granite);
    masonry(f,u,.23,0,w,h-.23,w);
    B.block(f,u,h,0,w+.085,.077,w+.085,limestone);
    B.block(f,u,h+.077,0,w+.18,.10,w+.18,stoneLight);
    B.block(f,u,h+.177,0,w+.09,.074,w+.09,limestone);
    hull(f,u,0,0,w+.10,h+.25,w+.10);
    if(cap==='urn'||cap==='ball'){
      const bowl=cap==='urn'?[[0,.19],[.11,.24],[.20,.13],[.3,.17],[.47,.28],[.59,.30],[.67,.23],[.73,.26],[.80,.13],[.89,.045]]:
        [[0,.15],[.08,.15],[.13,.11],[.20,.195],[.31,.21],[.44,.15],[.51,.045]];
      turned(f,u,h+.25,0,bowl,limestone);
    }
  }
  function bars(f,length,bottom,top,spears=true){
    const n=Math.max(1,Math.round(length/.161));
    let active,first=0;
    const closeStrip=end=>{
      if(!active)return;
      const a=length*(first/n-.5),b=length*(end/n-.5);
      const points=[f.at(a,bottom),f.at(b,bottom),f.at(b,top),f.at(a,top)];
      const offset=active.positions.length/3;
      points.forEach(([x,y,z])=>active.positions.push(x-active.x,y,z-active.z));
      active.uv.push(0,0,end-first,0,end-first,1,0,1);
      active.index.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
    };
    for(let i=0;i<n;i++){
      const u=((i+.5)/n-.5)*length,m=matrixAt(f,u,bottom,0,1,top-bottom,1);
      const ix=Math.floor(m.elements[12]/54),iz=Math.floor(m.elements[14]/54),key=ix+','+iz;
      let cell=picketCells.get(key);
      if(!cell){cell={x:(ix+.5)*54,z:(iz+.5)*54,instances:[],positions:[],uv:[],index:[]};picketCells.set(key,cell)}
      if(active!==cell){closeStrip(i);first=i;active=cell}
      m.elements[12]-=cell.x;m.elements[14]-=cell.z;cell.instances.push(m);
    }
    closeStrip(n);
    for(const y of [bottom+.14,top-.37,top-.21])B.block(f,0,y,.018,length,.043,.060,iron);
    if(!spears)return;
    const posts=Math.max(1,Math.round(length/2.55));
    for(let i=0;i<=posts;i++){
      const u=length*(i/posts-.5);
      B.block(f,u,bottom,0,.065,top-bottom+.025,.068,iron);
      B.block(f,u,top-.275,0,.089,.081,.092,lightIron);
    }
  }
  function fence(f,length,style){
    if(style==='wall'||style==='gallery'||style==='terrace'){
      const h=style==='gallery'?3.72:style==='terrace'?2.05:2.80;
      B.block(f,0,0,0,length,.29,.62,granite);
      masonry(f,0,.29,0,length,h-.29,.49);
      B.block(f,0,h,0,length,.14,.64,limestone);
      if(style==='terrace')bars(f,length,h+.14,h+1.31);
      if(style==='gallery')B.block(f,0,h-.34,0,length,.16,.57,limestone);
      hull(f,0,0,0,length,h+(style==='terrace'?1.31:.14),.52);return;
    }
    B.block(f,0,.018,0,length,.24,.34,granite);
    bars(f,length,.245,2.46);
    hull(f,0,.018,0,length,2.49,.115);
  }
  function strap(f,a,b,width,d=.042,col=iron){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
    const ux=-dy/len*width/2,uy=dx/len*width/2;
    B.quad('solid',col,f.at(a[0]+ux,a[1]+uy,d),f.at(b[0]+ux,b[1]+uy,d),f.at(b[0]-ux,b[1]-uy,d),f.at(a[0]-ux,a[1]-uy,d));
  }
  function scroll(f,u,y,rx,ry,sign){
    let prev;
    for(let i=0;i<=15;i++){
      const t=i/15,angle=Math.PI*(t*1.9-.66),r=1-.8*t;
      const p=[u+sign*rx*r*Math.cos(angle),y+ry*r*Math.sin(angle)];
      if(prev)strap(f,prev,p,.042);prev=p;
    }
  }
  function leaves(f,width,open,h,decorateLeaf){
    for(const sign of [-1,1]){
      // Hinge and rotate the entire leaf, keeping its tip parallel to the walk.
      const a=f.at(sign*(width/2-.06),0,.04),len=width/2-.08;
      const u=open?0:-sign,v=open?1:0,end=f.at(sign*(width/2-.06)+u*len,0,.04+v*len);
      const [leaf]=lineFrame([a[0],a[2]],[end[0],end[2]]);
      bars(leaf,len,.10,h,false);hull(leaf,0,.09,0,len,h-.09,.08);
      for(const x of [-len/2,len/2])B.block(leaf,x,.075,0,.075,h-.07,.078,iron);
      if(decorateLeaf)decorateLeaf(leaf,len);
    }
  }
  function crest(f,width,y,rise,ornate){
    const half=width/2,tops=[];
    for(let k=0;k<=16;k++){const u=half*(k/8-1);tops.push([u,y+rise*(1-(u/half)**2)])}
    for(let i=1;i<tops.length;i++)for(const lift of [0,.115])
      strap(f,[tops[i-1][0],tops[i-1][1]+lift],[tops[i][0],tops[i][1]+lift],.068);
    for(const s of [-1,1]){
      for(let k=0;k<(ornate?4:2);k++){
        const u=half*(k+.55)/(ornate?4:2);
        scroll(f,s*u,y+rise*(1-(u/half)**2)+.26,.17,.24,s);
      }
      if(ornate)scroll(f,s*half*.31,y+rise+.42,.30,.25,-s);
    }
    if(ornate){
      const top=y+rise+.35;
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,b=a+Math.PI/12;
        strap(f,[.235*Math.cos(a),top+.30*Math.sin(a)],[.235*Math.cos(b),top+.30*Math.sin(b)],.047,.06);
      }
      for(const s of [-1,1]){
        strap(f,[s*.065,top-.22],[s*.065,top+.21],.038,.075);
        scroll(f,s*.25,top+.36,.18,.20,s);
      }
      strap(f,[0,top+.28],[0,top+.75],.04);
    }else B.block(f,0,y+rise+.16,.045,.34,.22,.065,iron);
    hull(f,0,y,0,width,rise+.37,.080);
  }
  function loebIron(f,width,open){
    const half=width/2;
    for(const sign of [-1,1]){
      const u=sign*(half+.19);
      B.block(f,u,0,0,.48,.16,.48,granite);
      for(const side of [-1,1])for(const d of [-.14,.14])
        B.block(f,u+side*.15,.16,d,.045,2.64,.045,iron);
      for(const y of [.62,1.53,2.49,2.81])B.block(f,u,y,0,.39,.061,.39,iron);
      for(const side of [-1,1]){
        scroll(f,u+side*.07,2.98,.11,.14,side);
        scroll(f,sign*(half*.75),2.68,.25,.20,side);
      }
      hull(f,u,0,0,.39,2.91,.39);
    }
    // The 1908 date is bent iron with daylight through the digits.
    // Lay the design out from the street side so it reads from Quincy Street.
    const letters=[
      [[.06,.60],[.40,.92],[.40,0]],
      [[.05,.05],[.53,.29],[.64,.59],[.60,.86],[.44,.98],[.19,.94],[.04,.75],[.07,.56],[.26,.47],[.48,.51],[.63,.70]],
      [[.38,.98],[.16,.88],[.05,.61],[.06,.26],[.18,.04],[.43,.01],[.60,.15],[.66,.45],[.60,.80],[.47,.95],[.38,.98]],
      [[.36,.53],[.11,.68],[.10,.85],[.27,.98],[.47,.97],[.62,.80],[.57,.67],[.35,.53],[.09,.37],[.07,.19],[.23,.01],[.47,.01],[.64,.18],[.60,.36],[.36,.53]]
    ];
    for(const [i,stroke] of letters.entries())for(let j=1;j<stroke.length;j++){
      const point=([x,y])=>[.30-.18*i-.18*x,2.82+.155*y];
      strap(f,point(stroke[j-1]),point(stroke[j]),.021,-.037);
    }
    for(const side of [-1,1]){
      B.block(f,side*.48,2.74,0,.04,.34,.074,iron);
      scroll(f,side*.31,3.11,.22,.10,side);
    }
    for(const y of [2.73,3.01,3.07])B.block(f,0,y,0,1.00,.04,.071,iron);
    for(const s of [-1,0,1]){
      let prev=[0,3.13];
      for(let j=1;j<=12;j++){
        const a=j*Math.PI/12;
        const point=[s*.125*Math.sin(a)+(s===0?.043:.060)*Math.sin(a*2),3.13+.23*Math.sin(a)];
        strap(f,prev,point,.026);prev=point;
      }
    }
    B.block(f,0,2.65,0,width+.35,.068,.09,iron);
    hull(f,0,2.65,0,width,.095,.09);
    leaves(f,width,open,2.46);
  }
  function monogram(leaf){
    const paths=[
      [[-.16,-.13],[-.20,-.16],[-.27,-.13],[-.28,-.07],[-.24,-.05],[-.21,-.08]],
      [[-.20,-.16],[-.16,-.09],[-.11,.16],[-.07,.21],[.01,.20],[.06,.15],[.04,.08],[-.02,.05],[-.08,.08]],
      [[.22,.13],[.19,.17],[.13,.15],[.08,.09],[.05,-.02],[.07,-.11],[.13,-.16],[.20,-.16],[.24,-.12],[.21,-.08],[.17,-.09]]
    ];
    for(const path of paths)for(let i=1;i<path.length;i++)
      strap(leaf,[path[i-1][0],1.71+path[i-1][1]],[path[i][0],1.71+path[i][1]],.022,.09);
    for(let i=0;i<24;i++){
      const point=j=>[.32*Math.cos(j*Math.PI/12),1.71+.32*Math.sin(j*Math.PI/12)];
      strap(leaf,point(i),point(i+1),.033,.09);
    }
  }
  function portal(f,width,kind,open,name){
    const half=width/2,regular=kind==='service'||kind==='plain',sever=kind==='sever';
    if(name==='Loeb House'){loebIron(f,width,open);return}
    if(sever){
      kind='urn';
      // Concave limestone shoulders bring the high entrance masonry down
      // to the fence on each side of the 1885 gate.
      for(const sign of [-1,1]){
        const first=half+1.01,last=half+3.12,wall=last-first;
        masonry(f,sign*(first+last)/2,0,0,wall,2.23,.54);
        for(let i=0;i<10;i++){
          const a=i/10,b=(i+1)/10,u=t=>sign*(first+t*wall),h=t=>2.23+.97*(1-t)**3;
          for(const d of [-.27,.27])B.quad('gate-brick',brick,f.at(u(a),2.22,d),f.at(u(b),2.22,d),f.at(u(b),h(b),d),f.at(u(a),h(a),d),[.25,.78]);
          B.quad('solid',limestone,f.at(u(a),h(a)+.075,-.32),f.at(u(b),h(b)+.075,-.32),f.at(u(b),h(b)+.075,.32),f.at(u(a),h(a)+.075,.32));
          for(const d of [-.32,.32])B.quad('solid',limestone,f.at(u(a),h(a),d),f.at(u(b),h(b),d),f.at(u(b),h(b)+.075,d),f.at(u(a),h(a)+.075,d));
        }
        hull(f,sign*(first+last)/2,0,0,wall,2.32,.55);
      }
    }
    if(kind==='lantern'){
      for(const sign of [-1,1]){
        const u=sign*(half+.20);
        B.block(f,u,0,0,.53,.23,.55,granite);hull(f,u,0,0,.40,3.06,.40);
        for(const x of [-.17,.17])for(const d of [-.17,.17])
          B.block(f,u+x,.22,d,.042,2.69,.043,iron);
        for(let j=0;j<4;j++){
          const y=.56+j*.60;
          for(const face of [-1,1]){
            strap(f,[u-.14,y-.23],[u+.14,y+.23],.03,face*.171);
            strap(f,[u+.14,y-.23],[u-.14,y+.23],.03,face*.171);
          }
          B.block(f,u,y+.28,0,.38,.042,.38,iron);
        }
        B.block(f,u,2.91,0,.45,.075,.45,iron);
        turned(f,u,2.985,0,[[0,.095],[.08,.165],[.41,.23],[.46,.245]],0xbdb7a4);
        turned(f,u,3.43,0,[[0,.255],[.06,.23],[.16,.065],[.21,.025]],iron);
        for(let j=0;j<3;j++)scroll(f,u+sign*(.36+.15*j),2.88-.13*j,.14,.17,sign);
      }
      crest(f,width+.18,2.81,.63,true);leaves(f,width,open,2.70);return;
    }
    if(kind==='solomon'){
      // The bookshelf screen turns into the Yard beneath the north lintel.
      // A second stone upright and a bench sit behind that screen.
      for(const s of [-1,1]){
        const u=s*(half+.49);
        const stoneProfile=[[0,1.07],[.16,1.07],[.20,.95],[.43,.90],[.63,.82],[.83,.96],[1.03,1.04],[1.22,.94],
          [1.39,.83],[1.55,.87],[1.68,1.04],[1.80,1.05],[2.05,.87],[2.32,.85],[2.52,.99],[2.65,1.03],
          [2.83,.94],[3.04,.85],[3.23,.88],[3.39,1.06],[3.56,1.06]];
        for(let j=1;j<stoneProfile.length;j++){
          const [y0,w0]=stoneProfile[j-1],[y1,w1]=stoneProfile[j];
          const corners=(w,y)=>[f.at(u-w/2,y,-w/2),f.at(u+w/2,y,-w/2),f.at(u+w/2,y,w/2),f.at(u-w/2,y,w/2)];
          const a=corners(w0,y0),b=corners(w1,y1);
          for(let i=0;i<4;i++)B.quad('solid',stoneLight,a[i],a[(i+1)%4],b[(i+1)%4],b[i]);
          if(j===stoneProfile.length-1)B.quad('solid',stoneLight,...b);
        }
        hull(f,u,0,0,1,3.51,1.02);
        if(s>0)continue;
        const at=f.at(s*(half+.31),0,width*.24),leaf=frame(at[0],at[2],-f.tz,f.tx);
        const span=width*.47;
        for(let j=0;j<=11;j++){
          B.block(leaf,0,.13+j*.27,0,span,.052,.072,iron);
          for(let i=-1;i<=1;i++)B.block(leaf,span*(i*.35+(j%2?.085:-.085)),.14+j*.27,0,.038,.27,.05,iron);
        }
        B.block(leaf,0,3.36,.12,span+.95,.22,1.08,limestone);
        B.block(leaf,span/2,.10,.16,.63,3.27,.73,stoneLight);
        B.block(leaf,0,.46,.33,span+.26,.16,.67,limestone);
        for(const u of [-span*.35,span*.35])B.block(leaf,u,.07,.31,.36,.42,.49,limestone);
        hull(leaf,0,.09,0,span,3.11,.085);hull(leaf,span/2,0,.16,.63,3.49,.73);
        hull(leaf,0,0,.33,span+.26,.62,.67);hull(leaf,0,3.36,.12,span+.95,.22,1.08);
      }
      return;
    }
    if(kind==='striped'||kind==='gable'){
      const w=kind==='striped'?.87:.92,h=kind==='striped'?3.37:3.16;
      for(const s of [-1,1]){
        pier(f,s*(half+w/2),w,h);
        if(kind==='striped')for(let j=0;j<5;j++)B.block(f,s*(half+w/2),.47+j*.59,0,w+.04,.16,w+.10,stoneLight);
      }
      if(kind==='gable'){
        for(let j=0;j<15;j++){
          const a=j*Math.PI/15,b=(j+1)*Math.PI/15;
          const p=(r,t)=>f.at(r*Math.cos(t),2.35+r*Math.sin(t),.40);
          for(const face of [-1,1]){
            const Q=(r,t)=>{const v=p(r,t);return [v[0]+f.tz*.80*(face<0),v[1],v[2]-f.tx*.80*(face<0)]};
            B.quad('solid',j%3?limestone:stoneLight,Q(half,a),Q(half,b),Q(half+.27,b),Q(half+.27,a));
          }
          B.quad('solid',limestone,f.at(half*Math.cos(a),2.35+half*Math.sin(a),-.41),f.at(half*Math.cos(b),2.35+half*Math.sin(b),-.41),
            f.at(half*Math.cos(b),2.35+half*Math.sin(b),.41),f.at(half*Math.cos(a),2.35+half*Math.sin(a),.41));
        }
      }
      const top=kind==='gable'?3.97:3.60;
      B.block(f,0,top,0,width+w*2+.20,.24,1.11,stoneLight);
      if(kind==='striped'){
        B.block(f,0,top+.23,0,width+w*2+.32,.10,1.22,limestone);
        for(const d of [-.52,.52]){
          for(let i=0;i<29;i++)B.block(f,(i-14)*(width+w*2)/29,top+.04,d,.072,.12,.12,limestone);
          for(let i=-2;i<=2;i++){
            const u=i*.59;
            for(let j=0;j<4;j++){
              const y=top-.57+j*.14;
              B.block(f,u*(.86+j*.045),y,d*.82,.24+j*.055,.135,.12,i%2?0xa16850:limestone);
            }
          }
        }
        B.block(f,0,top+.33,0,.85,.39,.69,limestone);
        B.block(f,0,top+.72,0,.63,.38,.57,stoneLight);
        B.block(f,0,top+1.10,0,.69,.09,.62,limestone);
        for(const s of [-1,1])turned(f,s*(half+.12),top+.33,0,[[0,.22],[.09,.21],[.23,.11],[.27,.03]],limestone);
      }else{
        for(const s of [-1,1])strap(f,[s*(half+w+.12),top+.26],[0,top+.80],.12,.57,limestone);
        B.block(f,0,top+.23,0,.65,.55,.69,limestone);
      }
      leaves(f,width,open,2.56,name==='McKean'?monogram:undefined);hull(f,0,top,0,width,.37,.92);return;
    }
    if(kind==='side-arch'){
      const spring=1.94,top=2.80;
      for(let j=0;j<12;j++){
        const a=Math.PI*j/12,b=Math.PI*(j+1)/12;
        const x=t=>half*Math.cos(t),y=t=>spring+.58*Math.sin(t);
        for(const d of [-.245,.245])
          B.quad('gate-brick',brick,f.at(x(a),y(a),d),f.at(x(b),y(b),d),f.at(x(b),top,d),f.at(x(a),top,d),[.18,.65]);
        B.quad('solid',limestone,f.at(x(a),y(a),-.245),f.at(x(b),y(b),-.245),f.at(x(b),y(b),.245),f.at(x(a),y(a),.245));
      }
      for(const side of [-1,1]){
        masonry(f,side*(half+.20),0,0,.40,top,.49);
        hull(f,side*(half+.20),0,0,.40,top,.49);
      }
      B.block(f,0,top,0,width+.88,.14,.64,limestone);
      hull(f,0,spring+.5,0,width,.43,.49);leaves(f,width,open,2.14);return;
    }
    if(kind==='three-arches'||kind==='colonnade'){
      const pierWidth=kind==='three-arches'?.87:.56;
      const inside=[-half,-half*.39,half*.39,half];
      inside.forEach(u=>{
        if(kind==='three-arches'){
          B.block(f,u,0,0,pierWidth+.05,.32,.91,granite);
          masonry(f,u,.32,0,pierWidth,3.98,.89);hull(f,u,0,0,pierWidth,4.3,.89);
          for(const d of [-.458,.458])B.block(f,u,3.69,d,pierWidth*.76,.25,.05,limestone);
        }else if(Math.abs(u)<half){
          B.block(f,u,0,0,.68,.26,.70,granite);
          turned(f,u,.26,0,[[0,.31],[.07,.35],[.16,.32],[.22,.27],[3.29,.225],[3.35,.30],[3.41,.31]],limestone);
          B.block(f,u,3.67,0,.70,.16,.72,stoneLight);
          hull(f,u,0,0,.61,3.83,.65);
        }else pier(f,u,.92,3.57);
      });
      for(let i=1;i<inside.length;i++){
        const lo=inside[i-1]+pierWidth/2,hi=inside[i]-pierWidth/2;
        const p=f.at((lo+hi)/2,0,0),sub=frame(p[0],p[2],f.tx,f.tz);
        // At the Class of 1875 entrance only the middle pair is folded
        // alongside the walk. The two side openings are iron screens.
        leaves(sub,hi-lo,open&&(kind==='three-arches'||i===2),2.45);
        if(kind==='three-arches'){
          const span=(hi-lo)/2,spring=i===2?2.56:2.11,top=4.30;
          for(let j=0;j<14;j++){
            const a=Math.PI*j/14,b=Math.PI*(j+1)/14;
            const along=t=>span*Math.cos(t),h=t=>spring+span*.66*Math.sin(t);
            for(const d of [-.43,.43]){
              B.quad('gate-brick',brick,sub.at(along(a),h(a),d),sub.at(along(b),h(b),d),
                sub.at(along(b),top,d),sub.at(along(a),top,d),[.13,1.2]);
              const loc=(t,r)=>sub.at(r*Math.cos(t),spring+r*.66*Math.sin(t),d*1.03);
              B.quad('solid',j%2?limestone:stoneLight,loc(a,span),loc(b,span),loc(b,span+.16),loc(a,span+.16));
            }
            B.quad('solid',limestone,sub.at(along(a),h(a),-.43),sub.at(along(b),h(b),-.43),sub.at(along(b),h(b),.43),sub.at(along(a),h(a),.43));
          }
        }
      }
      const h=kind==='three-arches'?4.30:3.83;
      B.block(f,0,h,0,width+1.06,.20,1.0,limestone);
      B.block(f,0,h+.20,0,width+.88,.14,.93,stoneLight);
      if(kind==='colonnade'){
        B.block(f,0,h+.34,0,width+1.13,.19,1.10,limestone);
        for(const u of inside)turned(f,u,h+.53,0,[[0,.17],[.10,.20],[.18,.12],[.30,.17],[.47,.16],[.58,.055]],limestone);
        B.block(f,0,h+.51,0,1.97,.17,.82,limestone);
        B.block(f,0,h+.68,0,1.13,.54,.70,stoneLight);
        for(const d of [-.38,.38])B.block(f,0,h+.79,d,.86,.34,.06,limestone);
        for(const sign of [-1,1]){
          turned(f,sign*.57,h+1.20,0,[[0,.11],[.06,.14],[.18,.04]],limestone);
          for(let j=0;j<6;j++){
            const u=sign*(.63+j*.061),rise=.34*(1-j/6)**2;
            B.block(f,u,h+.68,0,.073,.043+rise,.65,limestone);
          }
        }
        turned(f,0,h+1.22,0,[[0,.24],[.07,.19],[.15,.13],[.24,.04]],stoneLight);
      }else for(const u of [-half,0,half])turned(f,u,h+.34,0,[[0,.17],[.08,.20],[.20,.13],[.33,.06]],limestone);
      hull(f,0,h,0,width,.35,.95);return;
    }
    const w=regular?.56:kind==='urn'||kind==='bacon'?1.02:.74;
    const h=regular?2.73:kind==='urn'||kind==='bacon'?4.40:kind==='meyer'?4.10:kind==='inset'?3.57:3.16;
    for(const s of [-1,1])pier(f,s*(half+w/2),w,h,kind==='urn'||kind==='meyer'?'urn':kind==='garden'?'ball':'flat');
    if(kind==='meyer'||kind==='urn'){
      for(const sign of [-1,1]){
        const u=sign*(half+w/2);
        if(name==='Morgan'){
          for(const side of [-1,1])for(const d of [-1,1]){
            for(let i=0;i<8;i++){
              const size=i%2?.23:.33;
              B.block(f,u+side*(w-size)/2,.27+i*.49,d*(w-.21)/2,size,.48,.255,stoneLight);
            }
          }
        }
        for(const v of [-1,1]){
          masonry(f,u,.53,v*w*.47,w*.72,h-.70,.12);
          for(const y of [.40,h-.25])B.block(f,u,y,v*w*.49,w*.79,.14,.15,limestone);
        }
      }
    }
    if(kind==='bacon'){
      B.block(f,0,h+.1,0,width+2*w,.38,1.23,limestone);
      B.block(f,0,h+.49,0,width+2*w+.18,.13,1.27,stoneLight);
      hull(f,0,h+.1,0,width,.52,1.25);
    }else if(kind==='meyer'){
      crest(f,width,3.65,.59,true);
    }else if(!regular&&kind!=='inset')crest(f,width,kind==='urn'?3.55:2.75,kind==='urn'?.62:.46,kind==='urn'||kind==='arch');
    leaves(f,width,open,regular?2.5:kind==='bacon'?3.6:2.68);
  }

  // Spacing is measured along the whole fence run. The picket spacing and
  // masonry cadence do not reset at every vertex in a curved corner.
  for(const section of perimeterSections){
    B.setHouse(masonrySectors[section.name]);
    const run=survey(section.line),gates=(section.gates??[]).map(([name,x,z,width,kind,open])=>{
      const s=run.station(x,z);
      return {name,s,width,kind,open};
    }).sort((a,b)=>a.s-b.s);
    const intervals=[];
    let start=0;
    for(const g of gates){
      const r=g.width/2+(g.kind==='sever'?3.12:g.kind==='lantern'?.40:.44);
      intervals.push([start,g.s-r]);start=g.s+r;
      const p=run.point(g.s),[axis]=lineFrame(run.point(g.s-.42),run.point(g.s+.42));
      portal(frame(...p,axis.tx,axis.tz),g.width,g.kind,g.open,g.name);
    }
    intervals.push([start,run.length]);
    for(const [lo,hi] of intervals){
      if(hi<=lo)continue;
      for(const seg of run.segments){
        const start=Math.max(lo,seg.start),end=Math.min(hi,seg.end);
        if(end-start<.04)continue;
        const [f,w]=lineFrame(run.point(start),run.point(end));fence(f,w,section.style);
      }
      if(section.style)continue;
      const count=Math.max(1,Math.round((hi-lo)/6.45));
      for(let i=1;i<count;i++){
        const s=lo+i*(hi-lo)/count,[f]=lineFrame(run.point(s-.12),run.point(s+.12));
        pier(f,0,.54,2.41);
      }
    }
  }
  // The Meyer forecourt has lamp-bearing outer corners framing two smaller
  // wicket arches on the flanks of its higher, urn-topped central opening.
  B.setHouse('North gates');
  for(const [x,z] of [[15.23,-517.73],[30.08,-513.86]]){
    const f=frame(x,z,.965,.262);
    pier(f,0,.81,3.05);
    turned(f,0,3.30,0,[[0,.16],[.10,.23],[.50,.245],[.55,.27]],0xc0bca9);
    turned(f,0,3.85,0,[[0,.29],[.09,.24],[.23,.05]],iron);
  }
  B.finish();
  group.traverse(o=>{if(o.isMesh)o.userData.noPlayerCollision=true});

  // A three-sided shank with a forged, flattened spear. Instance transforms carry
  // bar height and orientation. The midair silhouette survives oblique views.
  const pts=[];
  function tri(a,b,c){pts.push(...a,...b,...c)}
  const profiles=[[0,.016,.020],[.945,.016,.020],[.962,.045,.023],[1.0,0,0]];
  for(let j=1;j<profiles.length;j++)for(let i=0;i<3;i++){
    const point=(k,n)=>{const [y,rx,rz]=profiles[k],angle=n*2*Math.PI/3;return [rx*Math.cos(angle),y,rz*Math.sin(angle)]};
    tri(point(j-1,i),point(j,i),point(j-1,i+1));
    if(j<profiles.length-1)tri(point(j,i),point(j,i+1),point(j-1,i+1));
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();
  const metal=new T.MeshLambertMaterial({color:iron,side:T.DoubleSide});
  // The distant tier uses coverage mipmaps. Narrow gaps blend into the
  // background when subpixel instead of making the iron flicker or disappear.
  const texels=new Uint8Array(32*128*4).fill(255);
  for(let y=0;y<128;y++){
    const t=(y+.5)/128;
    const radius=t<.945?.016:t<.962?.016+.029*(t-.945)/.017:.045*(1-t)/.038;
    for(let x=0;x<32;x++)texels[(y*32+x)*4+3]=Math.round(255*Math.min(1,Math.max(0,radius/.161*32+.5-Math.abs(x-15.5))));
  }
  const mask=new T.DataTexture(texels,32,128,T.RGBAFormat);
  mask.wrapS=T.RepeatWrapping;mask.generateMipmaps=true;mask.minFilter=T.LinearMipmapLinearFilter;
  mask.magFilter=T.LinearFilter;mask.anisotropy=2;mask.needsUpdate=true;
  const distantMetal=new T.MeshLambertMaterial({color:iron,map:mask,side:T.DoubleSide,transparent:true,depthWrite:false});
  distantMetal.forceSinglePass=true;
  for(const [key,{x,z,instances,positions,uv,index}] of picketCells){
    const lod=new T.LOD();lod.name='Yard pickets '+key;lod.position.set(x,0,z);
    const bars=new T.InstancedMesh(geo,metal,instances.length);
    instances.forEach((m,i)=>bars.setMatrixAt(i,m));
    bars.computeBoundingSphere();bars.name='Forged spear pickets';bars.castShadow=true;bars.receiveShadow=true;
    const strip=new T.BufferGeometry();strip.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    strip.setAttribute('uv',new T.Float32BufferAttribute(uv,2));strip.setIndex(index);strip.computeVertexNormals();strip.computeBoundingSphere();
    const distant=new T.Mesh(strip,distantMetal);distant.name='Distant picket silhouettes';distant.receiveShadow=true;distant.visible=false;
    bars.userData.noPlayerCollision=distant.userData.noPlayerCollision=true;
    lod.addLevel(bars,0);lod.addLevel(distant,58,.12);group.add(lod);
  }
  const solid=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),hulls.length);
  hulls.forEach((m,i)=>solid.setMatrixAt(i,m));solid.name='Yard fence and gate colliders';
  solid.visible=false;solid.userData.playerSolid=true;group.add(solid);
  return group;
}
