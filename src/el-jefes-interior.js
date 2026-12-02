// Harvard Square's 2022 flagship, as photographed by Melissa Ostrow for
// studioTYAK (studiotyak.com/el-jefes-taqueria-hs). The split level and tenant
// boundaries come from jefes-layout. Furniture positions are reconstructed
// from the two window views, the kitchen photograph and the dining-room view.
import {createElevationBatch} from './house-upgrades.js';
import {configureJefesRoomMaterial} from './el-jefes-light.js';
import {jefesBase,jefesFloor,jefesFronts,jefesLocal,jefesOutline,jefesPoint,jefesTreadStart,neckRise} from './jefes-layout.js';

const groupName='El Jefe’s • dining rooms and serving line';
const red=0xa73531, green=0x4e8663, mint=0xa1c5ae, wood=0xaa7746;
const steel=0xb6b5aa, iron=0x4d5047, cream=0xe6dfc9;
const paint='solid',art='solid-interior-lettering',light='solid-bulb',clear='solid-counter-glass';
const chart={logo:[0,0,512,256],service:[0,256,512,128],dining:[0,384,512,128],
  scorpion:[512,0,256,256],picante:[768,0,256,128],wire:[768,128,256,128],
  wood:[512,256,512,128],brick:[512,384,512,128]};

// One small atlas for shop lettering and the painted finishes. All marks are
// drawn for the model. No existing photograph is mapped over the room.
function paintedAtlas(T){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d');if(!g)return null;
  let state=1945;
  const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  function planks(x,y,w,h,col,grain){
    g.fillStyle=col;g.fillRect(x,y,w,h);
    for(let row=1;row<8;row++){
      g.fillStyle=grain;g.globalAlpha=.40;g.fillRect(x,y+row*h/8,w,1.7);
      g.globalAlpha=.12;g.fillRect(x,y+row*h/8+2,w,1);
    }
    for(let k=0;k<1050;k++){
      g.globalAlpha=.05+.15*noise();g.fillStyle=grain;
      g.fillRect(x+noise()*w,y+noise()*h,4+noise()*24,.3+noise());
    }
    g.globalAlpha=1;
  }
  function words(line,x,y,max,size,color){
    g.font='900 '+size+'px Arial, sans-serif';g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
    g.fillText(line,x,y,max);
  }
  planks(0,0,512,256,'#dbad38','#916f39');
  g.fillStyle='#efe3be';g.beginPath();g.ellipse(256,132,101,119,0,0,7);g.fill();
  g.save();g.translate(250,116);g.rotate(-.26);
  g.fillStyle='#9b4337';g.fillRect(-10,-72,20,30);
  g.fillStyle='#d68e29';g.beginPath();g.moveTo(-10,-45);g.lineTo(10,-45);g.lineTo(23,-15);g.lineTo(23,48);g.lineTo(-23,48);g.lineTo(-23,-15);g.fill();
  g.fillStyle='#e6c13f';g.fillRect(-23,-15,46,37);g.fillStyle='#aa3c32';g.fillRect(-23,9,46,6);g.restore();
  words('EL JEFE’S',256,44,182,34,'#35473d');
  g.fillStyle='#f7edcd';g.fillRect(144,162,224,42);words('TAQUERIA',256,187,214,37,'#a83a39');
  planks(0,256,512,128,'#e9e5d7','#8a887b');
  g.fillStyle='#ddb63d';g.fillRect(0,257,512,7);g.fillRect(0,376,512,7);
  words('TAQUERIA',258,324,384,87,'#ba4c42');
  for(const [x,y] of [[24,322],[42,322],[466,322],[484,322]]){
    g.fillStyle='#6e9971';g.beginPath();g.moveTo(x-8,y);g.lineTo(x+6,y-9);g.lineTo(x+6,y+9);g.fill();
  }
  g.fillStyle='#ede8dc';g.fillRect(0,384,512,128);
  words('TAQUERIA',257,453,479,100,'#833f42');words('TAQUERIA',254,449,479,100,'#b94f53');
  g.fillStyle='#e9e4d9';g.fillRect(512,0,256,256);
  g.save();g.translate(638,131);g.strokeStyle='#353934';g.fillStyle='#353934';g.lineCap='round';g.lineJoin='round';
  // The painted scorpion climbs the white end wall beside the dining rail.
  g.save();g.rotate(-.58);g.beginPath();g.ellipse(0,0,33,16,0,0,7);g.fill();g.restore();
  for(const side of [-1,1])for(let i=0;i<4;i++){
    g.lineWidth=4.5;g.beginPath();g.moveTo(-17+i*8,12-i*4);g.lineTo(-35+i*13+side*15,side*23+6-i*5);
    g.lineTo(-45+i*14+side*24,side*35+1-i*4);g.stroke();
  }
  g.lineWidth=7;g.beginPath();g.moveTo(27,-12);g.bezierCurveTo(83,-31,71,-87,45,-83);g.stroke();
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(-21,12);g.quadraticCurveTo(-33+side*11,35,-60+side*12,44);
    g.lineTo(-74+side*16,39);g.stroke();
  }g.restore();
  g.fillStyle='#d9ceba';g.fillRect(768,0,256,128);words('picante',896,65,242,64,'#b64b42');
  g.save();g.beginPath();g.rect(768,128,256,128);g.clip();g.strokeStyle='#ad4438';g.lineWidth=1.35;
  g.beginPath();
  for(let x=632;x<1160;x+=8){
    g.moveTo(x,128);g.lineTo(x+100,256);g.moveTo(x,128);g.lineTo(x-100,256);
  }g.stroke();g.restore();
  planks(512,256,512,128,'#b5895c','#654b33');
  g.fillStyle='#b4a28c';g.fillRect(512,384,512,128);
  for(let row=0;row<36;row++)for(let k=0;k<37;k++){
    const x=512+k*14.6-(row%2)*7.3,y=384+row*3.62,f=.20+.33*noise()+.24*(k/36);
    const light=[194,179,157],clay=[137,85,65];
    g.fillStyle='rgb('+clay.map((v,i)=>Math.round(v*(1-f)+light[i]*f)).join(',')+')';
    g.fillRect(Math.max(512,x+.30),y+.25,Math.max(0,Math.min(1024,x+14.2)-Math.max(512,x+.30)),3.09);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// U increases west along Brattle, V increases into the restaurant. A furniture
// frame is fixed at its real floor height so seats and counters stay level.
function frame(u,v,ax,av,nx,nv){
  const floor=jefesFloor(u,v)??0;
  return {at:(x,y,d=0)=>jefesPoint(u+x*ax+d*nx,y+floor,v+x*av+d*nv)};
}
function brattleSide(v,side,setback){
  // The service hall tapers. Align its long furnishings to the measured side
  // walls, using the two lease edges intersecting this cross section.
  const crossings=[];
  for(let i=0;i<jefesOutline.length;i++){
    const [u1,v1]=jefesOutline[i],[u2,v2]=jefesOutline[(i+1)%jefesOutline.length];
    if((v1>v)===(v2>v))continue;
    const slope=(u2-u1)/(v2-v1);
    crossings.push({u:u1+(v-v1)*slope,slope});
  }
  crossings.sort((a,b)=>a.u-b.u);
  const {u,slope}=side===1?crossings[0]:crossings.at(-1),dv=side/Math.hypot(1,slope),du=slope*dv;
  return frame(u+setback*dv,v-setback*du,du,dv,dv,-du);
}
function picture(B,f,x,y,d,w,h,key){
  const [px,py,pw,ph]=chart[key],l=(px+1.5)/1024,r=(px+pw-1.5)/1024,b=1-(py+ph-1.5)/512,t=1-(py+1.5)/512;
  const a=f.at(x-w/2,y,d),c=f.at(x+w/2,y+h,d),left=f.at(x-w/2,y+h,d),right=f.at(x+w/2,y,d);
  B.tri(art,0xffffff,[a,right,left],[[l,b],[r,b],[l,t]]);B.tri(art,0xffffff,[right,c,left],[[r,b],[r,t],[l,t]]);
}
function top(B,f,x,y,d,w,length){
  B.block(f,x,y-.079,d,w,.08,length,wood);
  const corners=[f.at(x-w/2,y+.002,d-length/2),f.at(x+w/2,y+.002,d-length/2),
    f.at(x+w/2,y+.002,d+length/2),f.at(x-w/2,y+.002,d+length/2)];
  const uv=[[.502,.25],[.998,.25],[.998,.498],[.502,.498]];
  B.tri(art,0xffffff,[corners[0],corners[1],corners[3]],[uv[0],uv[1],uv[3]]);
  B.tri(art,0xffffff,[corners[1],corners[2],corners[3]],[uv[1],uv[2],uv[3]]);
}
function stool(B,f,x,d,color=green,seat=.69){
  const back=.17,spread=.19,narrow=.136;
  B.block(f,x,seat,d,.356,.048,.338,color);
  for(const a of [-1,1])for(const b of [-1,1]){
    const X=x+a*spread,D=d+b*spread,topX=x+a*narrow,topD=d+b*narrow;
    // Folded Tolix legs flare out under the square metal seat.
    for(const delta of [[.034,0],[0,.033]]){
      B.quad(paint,color,f.at(X,.025,D),f.at(X+delta[0],.025,D+delta[1]),
        f.at(topX+delta[0],seat,topD+delta[1]),f.at(topX,seat,topD));
    }
  }
  B.block(f,x,.22,d-back,.34,.026,.026,color);B.block(f,x,.22,d+back,.34,.026,.026,color);
}
function diningChair(B,f,x,d,sign){
  stool(B,f,x,d,red,.45);
  for(const j of [-1,1])B.block(f,x+j*.156,.484,d+.16*sign,.028,.34,.032,red);
  B.block(f,x,.765,d+.16*sign,.34,.086,.05,red);
}
function lamp(B,f,x,d,y){
  const sides=12,ring=(r,h,i)=>f.at(x+r*Math.cos(i*2*Math.PI/sides),h,d+r*Math.sin(i*2*Math.PI/sides));
  B.block(f,x,y+.15,d,.024,.49,.024,iron);
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    B.quad(paint,0x7b8078,ring(.29,y,i),ring(.29,y,j),ring(.075,y+.15,j),ring(.075,y+.15,i));
    B.tri(light,0xffdfa2,[ring(.287,y-.004,i),ring(.287,y-.004,j),f.at(x,y+.013,d)]);
  }
}
function bottle(B,f,x,y,d,c){
  const facets=6;
  for(let k=0;k<facets;k++){
    const pt=(r,h,i)=>f.at(x+Math.cos(i*2*Math.PI/facets)*r,y+h,d+Math.sin(i*2*Math.PI/facets)*r);
    for(const [r1,h1,r2,h2,tint] of [[.034,0,.035,.055,c],[.035,.055,.035,.107,0xe1cfa9],[.035,.107,.017,.145,c],[.017,.145,.016,.174,0x664c3e]])
      B.quad(paint,tint,pt(r1,h1,k),pt(r1,h1,k+1),pt(r2,h2,k+1),pt(r2,h2,k));
  }
}

function brattleWindow(B){
  const f=frame(0,2.71,1,0,0,-1);
  // Through the right pale-bronze display, the mural is on a real partition
  // parallel to the ledge. The 14 Brattle entry passes its open left end.
  B.block(f,6.33,.015,0,6.19,3.15,.14,0xdcaf46);
  picture(B,f,6.77,.19,.075,4.68,2.84,'logo');
  for(const y of [.10,2.99])B.block(f,6.33,y,.088,6.21,.048,.047,mint);
  for(const x of [3.255,4.39,9.39])B.block(f,x,.04,.092,.055,3.05,.05,mint);
  B.panel(f,paint,3.82,.81,.087,1.04,1.62,0x9c5043);
  for(let i=0;i<15;i++)B.block(f,3.82,.86+i*.098,.101,.95,.018,.019,0xbd7567);
  for(const [x,w] of [[3.81,3.08],[7.73,3.10]]){
    top(B,f,x,.98,2.20,w,.43);
    for(const off of [-1.22,1.22])B.block(f,x+off,.035,2.16,.07,.87,.10,iron);
    for(const off of [-.99,0,.99])stool(B,f,x+off,1.58);
    for(const off of [-.74,.74]){
      B.block(f,x+off,2.50,2.07,.021,.58,.021,iron);
      B.block(f,x+off,2.44,2.07,.072,.09,.07,bronzeLamp);
      B.block(f,x+off,2.369,2.07,.075,.077,.075,0xffdeb0,light);
    }
  }
}

const bronzeLamp=0x9b6a44;
function serviceLine(B){
  const f=brattleSide(8.67,-1,1.23);
  // Open cooking line, yellow-trimmed fascia on red posts, glass sneeze
  // guard, steam-table pans and stainless prep shelf behind the window.
  B.block(f,0,.03,0,7.26,.90,1.0,0xb9b6a9);
  B.block(f,0,.04,.53,7.17,.76,.065,0xb5b6aa);
  B.block(f,0,.93,.04,7.36,.083,1.15,steel);
  for(let i=0;i<12;i++)B.block(f,-3.44+i*.62,.09,.566,.012,.68,.018,0x92978f);
  const fillings=[0xab603e,0x84724d,0x6f803b,0xb54e38,0xe7cb7d,0x633f31];
  for(let i=0;i<10;i++){
    const x=-3+i*.57;
    for(let j=0;j<2;j++){
      const d=.15+j*.24;
      B.block(f,x,1.018,d,.49,.023,.209,0xe0dfd2);
      B.block(f,x,1.041,d,.427,.015,.153,fillings[(i+2*j)%fillings.length]);
    }
  }
  B.panel(f,clear,0,1.07,.563,7.13,.49,0xc3d8c9);
  for(const x of [-3.58,-1.78,0,1.78,3.58])B.block(f,x,1.013,.58,.048,.57,.049,0xaa463b);
  B.block(f,0,1.56,.57,7.24,.042,.062,steel);
  B.block(f,0,2.11,0,7.33,.65,.65,0xd9b64c);picture(B,f,0,2.15,.332,7.20,.55,'service');
  B.block(f,0,2.09,.307,7.20,.033,.058,0xffdfa1,light);
  B.block(f,0,2.94,-.15,7.44,.93,.91,0xa6c4af);
  B.block(f,-.73,3.01,.32,1.19,.63,.045,0x414641);
  B.block(f,-.73,3.055,.347,1.10,.53,.012,0x26312c);
  for(const x of [-3.42,-1.2,1.18,3.42])B.block(f,x,2.74,.01,.043,.33,.043,red);
  // Stainless prep wall and the white appliances behind the glass.
  B.block(f,0,.96,-.96,7.07,1.37,.048,0x9faaa4);
  for(const x of [-2.80,-1.45,-.10,1.25,2.60])B.block(f,x,.98,-.93,.016,1.30,.016,0x708078);
  B.block(f,0,1.94,-.65,6.87,.059,.45,steel);
  for(const x of [-2.1,-1.12,.55,2.44]){
    B.block(f,x,2.00,-.69,.53,.12,.28,0xd7d5c3);
    B.block(f,x,2.12,-.68,.58,.025,.32,steel);
  }
  for(const [x,w] of [[-2.56,.62],[1.52,.40],[2.27,.40]]){
    B.block(f,x,1.02,-.46,w,.49,.37,0xe8e6d6);
    B.block(f,x,1.14,-.265,w*.67,.11,.025,0x45544a);
    B.block(f,x+w*.22,1.32,-.26,.047,.043,.028,red);
  }
  for(const x of [-3.11,-1.88,-.65,.58,1.81,3.04]){
    B.block(f,x,.58,.578,.24,.032,.052,0x68746d);
    B.block(f,x,.61,.60,.20,.016,.037,steel);
  }
  B.block(f,0,1.54,-.67,6.95,.055,.35,steel);
  for(const x of [-2.65,-1.42,-.12,.93,2.39]){
    B.block(f,x,1.60,-.67,.46,.14,.26,0xdddccf);
    B.block(f,x,1.75,-.67,.50,.034,.29,steel);
  }
  for(const x of [-2.80,2.65]){
    top(B,f,x,1.032,1.24,1.25,.36);
    for(const off of [-.53,.53])B.block(f,x+off,.03,1.24,.043,.923,.13,red);
    stool(B,f,x,1.73);
  }
}

function serviceCeiling(B){
  const f=frame(2.45,8.50,0,1,1,0);
  // Exposed pale round ductwork, hanging straps and track-mounted bulbs
  // run with the service line under the existing structural ceiling.
  function duct(d,h,r,start,end,color){
    const n=12;
    for(let k=0;k<n;k++){
      const pt=(x,i)=>f.at(x,h+r*Math.sin(i*2*Math.PI/n),d+r*Math.cos(i*2*Math.PI/n));
      B.quad(paint,color,pt(start,k),pt(start,k+1),pt(end,k+1),pt(end,k));
    }
  }
  for(const [d,h,r] of [[-.85,3.72,.145],[-.42,3.76,.104],[1.2,3.89,.060]]){
    duct(d,h,r,-5.3,4.05,0xc5d2c2);
    for(const x of [-4.62,-2.85,-.96,.94,2.88]){
      duct(d,h,r+.007,x-.019,x+.019,0x93a89a);
      B.block(f,x,h+r,d,.029,4.36-h-r,.027,0x919d90);
    }
  }
  for(const x of [-4.20,-1.85,.45,2.76])B.block(f,x,4.09,1.95,.069,.14,6.25,0xcdcbb8);
  B.block(f,0,3.48,.29,9.68,.046,.047,iron);
  for(const x of [-4.25,-2.72,-1.06,.47,2.12,3.73]){
    B.block(f,x,3.36,.29,.059,.127,.086,iron);
    B.block(f,x,3.347,.29,.043,.017,.061,0xffde9d,light);
  }
}
function pantry(B){
  const f=brattleSide(9.34,1,.12);
  picture(B,f,-.75,.04,.06,7.21,2.91,'brick');
  // The solid green cabinet and hot-sauce bottles occupy the wall opposite
  // the service kitchen. Individual labels are visible under the metal shelf.
  B.block(f,2.07,.05,.31,2.29,.88,.55,0x54885b);
  B.block(f,2.07,.923,.33,2.33,.038,.61,steel);
  for(const x of [1.22,2.03,2.87]){
    B.block(f,x,.12,.605,.67,.69,.027,0x4a7851);
    B.block(f,x+.23,.51,.64,.024,.135,.03,iron);
  }
  B.block(f,3.75,.05,.33,.83,2.91,.60,0x4c8053);
  picture(B,f,2.08,1.88,.11,1.63,.56,'picante');
  for(let row=0;row<3;row++){
    const base=.99+row*.273;
    B.block(f,2.06,base,.16,1.71,.042,.18,wood);
    for(let i=0;i<9;i++)bottle(B,f,1.34+i*.181,base+.042,.18,[0xad5a35,0x96502e,0xc58a35,0x57754e][(i+row*2)%4]);
  }
  for(const x of [-2.70,-1.01]){
    top(B,f,x,.73,.60,1.28,.68);
    for(const off of [-.53,.53])B.block(f,x+off,.03,.59,.11,.62,.41,iron);
    for(const off of [-.71,.71]){
      B.block(f,x+off,.43,.61,.26,.072,.71,wood);
      B.block(f,x+off,.49,.61,.056,.277,.71,wood);
      B.block(f,x+off,.19,.59,.073,.24,.57,0x60958a);
    }
    lamp(B,f,x,.66,2.24);
  }
}

function stairGuard(B){
  const u=5.08,start=jefesTreadStart,end=18.25;
  // The vertical posts land on the treads; the top rail and screen follow
  // their continuous pitch, as in the upper dining room photograph.
  function grade(v){return jefesBase+neckRise(v);}
  const rail={at:(x,y,d)=>jefesPoint(u+d,y+grade(start+x),start+x)};
  for(const height of [.16,.96])B.block(rail,(end-start)/2,height,0,end-start,.042,.045,red);
  for(let i=0;i<=4;i++){
    const v=start+(end-start)*i/4;
    const f=frame(u,v,0,1,1,0);
    B.block(f,0,0,0,.047,grade(v)-jefesFloor(u,v)+1.013,.048,red);
    B.block(f,0,.007,0,.13,.021,.11,red);
    if(i<4)picture(B,rail,(v-start)+(end-start)/8,.197,0,(end-start)/4-.045,.763,'wire');
  }
}

function plantedLedge(B,f){
  B.block(f,0,.03,0,1.0,.70,.30,0xbf9c43);
  B.block(f,0,.73,0,1.03,.065,.33,0x659183);
  B.block(f,0,.793,0,.94,.015,.25,0x665141);
  // Two broad-leaf plants sit in the mustard-colored box at the dining rail.
  for(const cx of [-.23,.20])for(let i=0;i<6;i++){
    const a=i*2.4+cx,r=.12+.025*(i%3),h=1.13+.105*(i%3);
    const dx=Math.cos(a),dz=Math.sin(a);
    const pt=(dist,side,y)=>f.at(cx+dist*dx-side*dz,y,dist*dz+side*dx);
    const stem=pt(0,0,.80),center=pt(r,0,h),tip=pt(r+.15,0,h-.09);
    const left=pt(r,-.069,h-.02),right=pt(r,.069,h-.02);
    B.tri(paint,0x49764a,[stem,left,center]);B.tri(paint,0x659254,[stem,center,right]);
    B.tri(paint,0x59864e,[left,tip,center]);B.tri(paint,0x39673c,[center,tip,right]);
  }
}

function jfkSeats(B){
  function coord(t,d){
    const [x,,z]=jefesFronts.jfk.at(t,0,d);
    return jefesLocal(x,z);
  }
  const [u,v]=coord(0,0),[eastU,eastV]=coord(1,0),[inU,inV]=coord(0,1);
  const tx=eastU-u,tv=eastV-v,nx=inU-u,nv=inV-v;
  const window=frame(...coord(6.25,.45),tx,tv,nx,nv);
  top(B,window,0,1.0,.01,3.20,.46);
  for(const x of [-1.28,1.28])B.block(window,x,.03,.02,.057,.89,.13,iron);
  for(const x of [-1.12,-.36,.40,1.15])stool(B,window,x,.70);
  const f=frame(...coord(8.14,2.88),-nx,-nv,-tx,-tv);
  B.block(f,0,.025,0,5.48,2.91,.085,cream);
  picture(B,f,0,.93,.051,4.89,1.74,'dining');
  for(const x of [-1.70,-.27]){
    top(B,f,x,.746,.66,1.25,.62);
    B.block(f,x,.065,.66,.093,.603,.105,iron);
    B.block(f,x,.04,.66,.48,.041,.41,iron);
    diningChair(B,f,x,1.13,1);
    B.block(f,x,2.76,.15,.055,.12,.25,iron);
    lamp(B,f,x,.43,2.52);
  }
  // Long common bench against the hand-lettered wall.
  B.block(f,-.98,.42,.27,2.78,.074,.33,wood);B.block(f,-.98,.48,.12,2.83,.273,.068,wood);
  const end=frame(...coord(7.38,5.88),tx,tv,-nx,-nv);
  picture(B,end,0,.24,0,1.31,2.32,'scorpion');
  B.block(end,0,.03,-.055,1.32,2.78,.1,cream);
  plantedLedge(B,frame(...coord(6.75,5.25),tx,tv,-nx,-nv));
  // Metal ceiling ducts replace point lights in the distant view. The actual
  // brushed shades emit light on their undersides without live shadow maps.
  B.block(f,0,2.84,.94,5.21,.20,.28,mint);
  for(const x of [-2.25,-.83,.65,2.12])B.block(f,x,2.83,.94,.036,.223,.30,0x83a994);
}

export function addJefesInterior(T,scene){
  const B=createElevationBatch(T,scene,undefined,groupName);
  B.setHouse('taqueria');
  brattleWindow(B);serviceLine(B);serviceCeiling(B);pantry(B);stairGuard(B);jfkSeats(B);
  B.finish();
  const root=scene.getObjectByName(groupName),atlas=paintedAtlas(T);
  for(const mesh of root.children){
    mesh.userData.noPlayerCollision=true;mesh.castShadow=false;mesh.receiveShadow=true;
    const mat=mesh.material;
    configureJefesRoomMaterial(mat,false);
    if(mesh.name.endsWith('/'+art)){
      mat.map=atlas;mat.alphaTest=.30;mat.emissive.setHex(0xffe6be);mat.emissiveMap=atlas;mat.emissiveIntensity=.09;
    }else if(mesh.name.endsWith('/'+clear)){
      mat.transparent=true;mat.depthWrite=false;mat.opacity=.19;
    }else if(mesh.name.endsWith('/'+light)){
      mat.emissive.setHex(0xffd693);mat.emissiveIntensity=.84;
    }
  }
  return root;
}
