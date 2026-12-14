// Harvard Square's 2022 flagship, as photographed by Melissa Ostrow for
// studioTYAK (studiotyak.com/el-jefes-taqueria-hs). The split level and tenant
// boundaries come from jefes-layout. Furniture positions are reconstructed
// from the two window views, the kitchen photograph and the dining-room view.
import {createElevationBatch} from './house-upgrades.js';
import {configureJefesRoomMaterial,finishJefesLighting} from './el-jefes-light.js';
import {addTaqueria,taqueriaAtlas} from './jefes-taqueria.js';
import {jefesFloor,jefesFronts,jefesLocal,jefesOutline,jefesPoint} from './jefes-layout.js';

const groupName='El Jefe’s • dining rooms and serving line';
const red=0xa73531, green=0x4e8663, mint=0xa1c5ae, wood=0xaa7746;
const steel=0xb6b5aa, iron=0x4d5047, cream=0xe6dfc9;
const paint='solid',art='solid-interior-lettering',light='solid-bulb',clear='solid-counter-glass';
const chart={logo:[0,0,512,256],service:[172,256,340,128],dining:[0,384,512,128],
  scorpion:[512,0,256,256],picante:[768,0,256,64],wire:[768,128,256,128],soda:[0,290,170,94],bath:[0,256,170,34],
  exit:[768,64,105,64],pop:[873,64,86,64],tile:[959,64,64,64],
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
  words('EL JEFE’S',343,322,317,99,'#317348');
  g.fillStyle='#124eac';g.fillRect(0,256,170,128)
  g.fillStyle='#f3f7ff';g.beginPath();g.arc(32,321,22,0,7);g.fill()
  g.fillStyle='#ee293d';g.beginPath();g.arc(32,321,19,3,5.95);g.fill()
  words('pepsi',111,320,96,44,'#ffffff')
  g.fillStyle='#d5a127';g.fillRect(0,256,170,34);words('baños  →',85,273,148,32,'#263632');
  for(const [x,y] of [[183,322],[503,322]]){
    g.fillStyle='#6e9971';g.beginPath();g.moveTo(x-8,y);g.lineTo(x+6,y-9);g.lineTo(x+6,y+9);g.fill();
  }
  // Painted on the white wall in the upper room. A cream reveal separates
  // the lettering from the hard, lower-left shadow in Ostrow's dining view.
  g.fillStyle='#f4eee4';g.fillRect(0,384,512,128)
  words('TAQUERIA',251,455,489,98,'#403031')
  words('TAQUERIA',254,452,489,98,'#f4eee4')
  words('TAQUERIA',257,449,489,98,'#bc3b43')
  g.fillStyle='#e9e4d9';g.fillRect(512,0,256,256);
  g.save();g.translate(638,131);g.strokeStyle='#353934';g.fillStyle='#353934';g.lineCap='round';g.lineJoin='round';
  // The painted scorpion climbs the white end wall beside the dining rail.
  g.scale(1.4,1.25);g.save();g.rotate(-.58);g.beginPath();g.ellipse(0,0,33,16,0,0,7);g.fill();g.restore();
  for(const side of [-1,1])for(let i=0;i<4;i++){
    g.lineWidth=4.5;g.beginPath();g.moveTo(-17+i*8,12-i*4);g.lineTo(-35+i*13+side*15,side*23+6-i*5);
    g.lineTo(-45+i*14+side*24,side*35+1-i*4);g.stroke();
  }
  for(let i=0;i<9;i++){
    const t=i/8;
    g.beginPath();g.ellipse(28+42*Math.sin(t*2.75),-14-t*72,5.2,7.2,t*.51,0,7);g.fill();
  }
  g.lineWidth=7;g.beginPath();g.moveTo(27,-12);g.bezierCurveTo(83,-31,71,-87,45,-83);g.stroke();
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(-21,12);g.quadraticCurveTo(-33+side*11,35,-60+side*12,44);
    g.lineTo(-74+side*16,39);g.stroke();
  }g.restore();
  g.clearRect(768,0,256,64)
  g.save();g.translate(896,32);g.transform(1,0,-.15,1,0,0)
  words('picante',0,1,234,59,'#bf362a');g.restore()
  g.fillStyle='#171f1c';g.fillRect(768,64,105,64);words('EXIT',820,97,94,48,'#65fa7a')
  g.fillStyle='#f8edbd';g.fillRect(873,64,86,64)
  for(let i=0;i<3;i++){
    g.fillStyle='#20643a'
    g.beginPath();g.arc(901+i*15,88-(i%2)*7,10,0,7);g.fill()
    g.fillRect(897+i*15,74-(i%2)*7,8,12)
  }
  words('JARRITOS',916,111,80,19,'#ac3924')
  // Tiny rosette tiles on the pier between the JFK window and double doors.
  g.save();g.translate(991,96)
  g.fillStyle='#ebdba6';g.fillRect(-32,-32,64,64)
  for(let i=0;i<4;i++){
    g.rotate(Math.PI/2)
    g.fillStyle='#b6752d';g.beginPath();g.moveTo(0,29);g.lineTo(29,29);g.lineTo(29,0);g.lineTo(12,12);g.fill()
    g.fillStyle='#477d87';g.beginPath();g.ellipse(0,14,7,15,0,0,7);g.fill()
  }
  g.fillStyle='#a6552a';g.beginPath();g.arc(0,0,8,0,7);g.fill();g.restore()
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
  for(const k of [-1,1]){
    B.block(f,x,.22,d+k*back,.34,.026,.026,color)
    B.block(f,x+k*back,.22,d,.026,.026,.34,color)
    B.block(f,x+k*.163,seat-.012,d,.031,.041,.344,color)
  }
  B.block(f,x,seat+.049,d,.021,.004,.106,0x25332c)
}
function diningChair(B,f,x,d,sign){
  const color=0xb6252a
  stool(B,f,x,d,color,.45)
  // Pressed metal back in one continuous curve, with a narrow central spine.
  const arc=(i,h,r=.202)=>f.at(x+r*Math.sin(i*.185),h,d+sign*r*Math.cos(i*.185))
  for(let i=-7;i<7;i++){
    B.quad(paint,color,arc(i,.795),arc(i+1,.795),arc(i+1,.836),arc(i,.836))
    B.quad(paint,0xd64339,arc(i,.836),arc(i+1,.836),arc(i+1,.836,.174),arc(i,.836,.174))
  }
  for(const s of [-1,1]){
    B.quad(paint,color,f.at(x+s*.187,.47,d+sign*.144),f.at(x+s*.155,.47,d+sign*.118),arc(s*7,.81),arc(s*6,.81))
  }
  B.block(f,x,.46,d+sign*.174,.11,.343,.031,color)
}
function lamp(B,f,x,d,y,wall=false){
  const sides=12,ring=(r,h,i)=>f.at(x+r*Math.cos(i*2*Math.PI/sides),h,d+r*Math.sin(i*2*Math.PI/sides));
  if(wall){
    // The dining-room shades hang on goosenecks fixed to a single conduit.
    // Use two ribbons at right angles to keep each curved arm legible below.
    B.block(f,x,y+.15,d,.066,.087,.066,iron)
    B.block(f,x,y+.062,.078,.088,.088,.04,iron)
    const pt=(t,s,w)=>f.at(x+s,y+.106+.128*t+.226*Math.sin(Math.PI*t)**2,.096+(d-.096)*t+w)
    for(let j=0;j<10;j++)for(const [s,w] of [[.01,0],[0,.01]]){
      const a=j/10,b=a+.1
      B.quad(paint,iron,pt(a,s,w),pt(a,-s,-w),pt(b,-s,-w),pt(b,s,w))
    }
  }else B.block(f,x,y+.15,d,.024,.49,.024,iron);
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    B.quad(paint,0x7b8078,ring(.29,y,i),ring(.29,y,j),ring(.075,y+.15,j),ring(.075,y+.15,i));
    B.tri(light,0xffdfa2,[ring(.287,y-.004,i),ring(.287,y-.004,j),f.at(x,y+.013,d)]);
  }
}
function bottle(B,f,x,y,d,i,large=false){
  const [sauce,label,cap]=[
    [0xaf4122,0xeebf42,0xf9e1b6],[0x905b2f,0xeee1c3,0xb51a10],
    [0xb56628,0xe5ac2f,0x875234],[0x748040,0xd6ce8e,0xc2af75],
    [0x9b3216,0xd59253,0xe8d6ba],[0xbf771b,0x997a30,0xdcad27]
  ][i%6]
  const h=large ? .273 : .165+(i%4)*.016,r=large ? .047 : .034
  const pt=(radius,height,k)=>f.at(x+Math.cos(k*Math.PI/3)*r*radius,y+height*h,d+Math.sin(k*Math.PI/3)*r*radius)
  for(let k=0;k<6;k++){
    for(const [r1,h1,r2,h2,tint] of [[1,0,1,.13,sauce],[1,.13,1,.54,large?0x302822:label],
      [1,.54,.44,.82,sauce],[.44,.82,.44,.92,sauce],[.51,.92,.51,1,large?0x252220:cap]])
      B.quad(paint,tint,pt(r1,h1,k),pt(r1,h1,k+1),pt(r2,h2,k+1),pt(r2,h2,k))
  }
  B.panel(f,paint,x,y+h*.28,d+r*.949,r*1.37,h*.12,large?cream:sauce)
}

// El Jefe's brand film, 00:19–00:25, shows oval fibre bowls, tortilla
// chips, two salsa cups, lime and fruit-punch sodas on bare wood. The
// dishes are illustrative. The clip does not establish the branch.
function lunch(B,f,x,y,z,fruit=false){
  const soda=fruit?0xb32926:0x9bb531
  function taper(dx,dz,h,w,l,H,scale,color){
    const p=(k,s=1,t=0)=>f.at(x+dx+w*Math.cos(k*Math.PI/6)*s,y+h+t,z+dz+l*Math.sin(k*Math.PI/6)*s)
    for(let k=0;k<12;k++){
      B.quad(paint,color,p(k),p(k+1),p(k+1,scale,H),p(k,scale,H))
      B.tri(paint,color,[p(k,scale,H),p(k+1,scale,H),p(k,0,H)])
    }
  }
  taper(0,0,0,.098,.067,.055,1.23,0xe1d5bf)
  taper(0,0,.055,.124,.086,.006,1,cream)
  taper(0,0,.061,.114,.076,.003,1,0x854620)
  // Keep the irregular vegetable pieces in clusters, as in a made-to-order
  // bowl. Each low mound sits on the filling, inside the pressed paper rim.
  for(let k=0;k<56;k++){
    const a=k*2.4,r=.013*Math.sqrt(k)
    const color=[0x9eae4c,0x47302c,0xe4c892,0xce4a25,0xda8d30,0x854521][Math.floor((a%6.28)*.95)]
    const pt=(j,l,H=0)=>f.at(x+r*Math.cos(a)+j,y+.063+H,z+.65*r*Math.sin(a)+l)
    const peak=pt(.004,.002,.012+.005*(k%3))
    const rim=[pt(-.014,-.012),pt(.013,-.014),pt(.014,.012),pt(-.012,.013)]
    for(let i=0;i<4;i++)B.tri(paint,color,[rim[i],rim[(i+1)%4],peak])
  }
  for(let k=0;k<8;k++){
    const a=k*2.4,u=fruit ? .044 : -.155
    const chip=(angle,h)=>f.at(x+u+.035*Math.sin(a)+.041*Math.cos(angle),y+(fruit ? .064 : .003)+h,z+.013+.05*Math.cos(a)+.037*Math.sin(angle))
    B.tri(paint,k%2?0xf1bd45:0xd59b33,[chip(a,0),chip(a+2,.014),chip(a+4,.034+.01*(k%3))])
  }
  for(const s of [-1,1]){
    taper(.042*s,.135,0,.025,.025,.04,1.32,0xdcd3b7)
    taper(.042*s,.135,.04,.03,.03,.002,1,s<0?0x759333:0xc34023)
  }
  const u=fruit?-.172:.179
  taper(u,-.043,0,.034,.034,.139,1,soda)
  taper(u,-.043,.139,.034,.034,.062,.43,soda)
  taper(u,-.043,.201,.0146,.0146,.037,.91,soda)
  taper(u,-.043,.238,.016,.016,.009,1,0xdab35d)
  picture(B,f,x+u,y+.048,z-.008,.056,.045,'pop')
}

function stairLanding(B){
  // The surveyed inside corner turns sharply to the upper tables. These
  // plank walls carry the painted sign, red door and raised planter visible
  // beside the service line in the January 2023 customer photographs.
  const wall=frame(3.945,21.27,.673,-.74,-.74,-.673);
  B.block(wall,0,0,.053,3.755,4.176,.10,0xd4a432);
  for(let i=1;i<27;i++)B.block(wall,0,i*.153,.11,3.753,.01,.008,0xad7c28);
  B.block(wall,0,.01,.115,3.74,.11,.046,0x524439);
  for(const x of [-1.82,1.82])B.block(wall,x,.022,.098,.069,4.121,.102,0x85b4a7);
  B.block(wall,.343,.01,.125,1.22,2.395,.093,0x78bcb2);
  B.block(wall,.343,.036,.19,1.113,2.295,.068,0xad2e30);
  B.block(wall,.795,.931,.288,.055,.214,.058,steel);
  B.block(wall,.71,1.023,.329,.192,.036,.057,steel);
  picture(B,wall,.343,1.332,.261,.388,.473,'scorpion');
  picture(B,wall,.343,2.51,.124,1.184,.314,'bath');
  for(const x of [-.924,1.37]){
    B.block(wall,x,2.742,.241,.08,.11,.302,iron)
    lamp(B,wall,x,.43,2.552)
  }
  // Brattle-facing brick return and service-side face of the yellow bay.
  const reverse=frame(6.32,2.819,-1,0,0,1);
  picture(B,reverse,0,.158,.007,5.964,2.906,'brick')
  for(let i=0;i<3;i++){
    B.block(reverse,1.58-i*1.635,.78,.061,1.377,1.027,.067,0x977052)
    picture(B,reverse,1.58-i*1.635,.826,.101,1.281,.938,i===1?'scorpion':'logo')
  }
  const lift=frame(1.929,17.75,1,0,0,-1);
  plantedLedge(B,lift)
  picture(B,lift,0,.256,.177,.913,.316,'bath')
  for(let i=0;i<3;i++){
    const f=frame(1.83,15.735,.68,.734,.734,-.68)
    const y=.13+i*.955
    picture(B,f,-.24,y,.043,1.51,.935,'brick')
  }
  const side={at:(x,y,d=0)=>jefesPoint(5.47-.088*x-.996*d,1.38+.28*x+y,16.885+.996*x-.088*d)}
  picture(B,side,.107,.381,.059,5.186,2.831,'brick')
  for(let j=0;j<3;j++){
    B.block(side,-1.812+j*1.884,3.195,.196,.04,.067,.297,iron)
    lamp(B,side,-1.812+j*1.884,.399,2.996)
  }
  const rear=frame(3.6,13.884,-1,0,0,1)
  picture(B,rear,0,3.546,.2,4.303,.71,'service')
}

function brattleWindow(B){
  const f=frame(0,2.71,1,0,0,-1);
  // Through the right pale-bronze display, the mural is on a real partition
  // parallel to the ledge. The 14 Brattle entry passes its open left end.
  B.block(f,6.33,.015,0,6.19,3.15,.14,0xdcaf46);
  picture(B,f,6.77,.19,.075,4.68,2.84,'logo');
  for(const y of [.10,2.99])B.block(f,6.33,y,.088,6.21,.048,.047,mint);
  for(const x of [3.255,4.39,9.39])B.block(f,x,.04,.092,.055,3.05,.05,mint);
  // Recessed supply cabinet behind the mesh at the Brattle window.
  B.panel(f,paint,3.82,.81,.087,1.04,1.62,0x78422c)
  for(const s of [-1,1])B.block(f,3.82+s*.532,.81,.205,.032,1.64,.244,red)
  for(let i=0;i<4;i++){
    const base=.81+i*.404
    B.block(f,3.82,base,.204,1.041,.026,.242,red)
    for(let k=0;k<4;k++)B.block(f,3.46+k*.238,base+.027,.187,.216,.172+.05*((k+2*i)%3),.15,(k+i)%3?cream:0xbf7d3b)
    picture(B,f,3.82,base+.026,.331,1.032,.378,'wire')
  }
  B.block(f,3.82,2.427,.204,1.068,.03,.242,red)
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
  addTaqueria(B,brattleSide(8.67,-1,1.23));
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
  for(let j=0;j<4;j++){
    const x=1.218+j*.565,s=j%2?-1:1
    B.block(f,x,.111,.605,.55,.78,.027,0x236138)
    B.block(f,x,.153,.621,.467,.675,.012,0x2d6d3e)
    B.block(f,x+.228*s,.668,.64,.024,.135,.03,0x202221)
  }
  B.block(f,3.75,.05,.33,.83,3.86,.60,0x24553b);
  for(const side of [-1,1])for(const [h,span] of [[.097,.73],[.903,1.74],[2.729,1.10]]){
    B.block(f,3.75+side*.2,h,.651,.387,span,.054,0x418350);
    B.block(f,3.75+side*.058,h+span*.31,.696,.019,.13,.036,0x282e29)
  }
  // Three wire-guarded shelves, larger bottles above, and the painted
  // picante wordmark directly on the brickwork in the Studio Tyak close-up.
  B.block(f,2.065,1.124,.086,1.58,.863,.043,0x77482c)
  for(const side of [-1,1])B.block(f,2.065+side*.795,1.124,.191,.054,.866,.206,0xb67e45)
  picture(B,f,2.08,2.335,.075,1.605,.36,'picante')
  for(let row=0;row<3;row++){
    const base=1.126+row*.278
    B.block(f,2.065,base,.191,1.573,.034,.20,wood)
    B.block(f,2.065,base+.107,.298,1.612,.012,.014,iron)
    for(let i=0;i<14;i++)bottle(B,f,1.36+i*.108,base+.034,.207,i+row*3)
  }
  B.block(f,2.065,1.959,.191,1.60,.036,.20,wood)
  for(let i=0;i<4;i++)bottle(B,f,1.788+i*.175,1.996,.188,i,true)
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
  B.fine(()=>lunch(B,f,-1.06,.733,.646,true))
}

function fountain(B){
  // Stainless drink tray, individual nozzles, paddles and split green base.
  const f=brattleSide(13.135,1,.18)
  B.block(f,0,0,.35,1.02,.8,.69,0x337649)
  for(const s of [-1,1]){
    B.block(f,s*.248,.07,.701,.477,.686,.022,0x408451)
    B.block(f,s*.058,.549,.722,.024,.157,.023,iron)
  }
  B.block(f,0,.79,.38,1.045,.054,.72,steel)
  B.block(f,0,.844,.32,.963,.965,.47,0x242628)
  B.block(f,0,.866,.671,.93,.049,.20,0x545556)
  for(let i=-10;i<=10;i++)B.block(f,i*.042,.916,.676,.022,.005,.163,steel)
  B.block(f,0,1.336,.549,1.01,.526,.372,0x29292e)
  picture(B,f,0,1.471,.738,.97,.375,'soda')
  for(let i=0;i<8;i++){
    const x=-.413+i*.118
    B.block(f,x,1.272,.646,.045,.072,.043,iron)
    B.block(f,x,1.077,.591,.03,.213,.023,steel)
    B.block(f,x,1.35,.741,.092,.102,.018,[0xe2e3e0,0xff6b45,0x0058a7,0x2e372e,0xa8231f,0x187144,0xffb632,0x346fae][i])
  }
}
function hall(B){
  const f=frame(4.84,12.99,1,0,0,-1)
  // A concrete pier and the mustard return box sit at the end of the line,
  // directly under the overlook. Do not narrow the turning path to the steps.
  B.block(f,.42,0,0,.49,4.25,.59,0xbab8af)
  B.block(f,.88,0,.48,1.31,1.05,.735,0xd5982e)
  for(let i=0;i<7;i++)B.block(f,.88,.105+.138*i,.854,1.283,.013,.014,0xa2702b)
  for(const x of [.238,1.52])B.block(f,x,0,.851,.063,1.08,.065,mint)
  B.block(f,.88,1.05,.49,1.356,.07,.803,0x77756a)
  B.block(f,.88,1.12,.49,1.38,.038,.825,steel)
  const a=frame(3.6,13.89,1,0,0,-1)
  B.block(a,0,3.49,0,4.42,.801,.381,0xdcab25)
  picture(B,a,0,3.542,.192,4.32,.69,'service')
  B.block(a,0,3.493,.201,4.3,.025,.042,0xffd685,light)
  // Slim red pipes and hangers at the exposed ceiling.
  for(const offset of [.1,.42]){
    B.block(a,-1.44+offset,3.815,4.71,.057,.057,9.4,0xa82d20)
    B.block(a,-1.434+offset,3.818,.02,3.11,.057,.057,0xa82d20)
  }
  fountain(B)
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

// The customer photographs looking both ways along the line show the
// cooler opposite the stainless pans, with a narrow aisle between them.
function coldCase(B){
  const f=frame(4.72,10.05,0,1,1,0)
  const edge=0x242525
  B.block(f,0,.055,0,1.31,1.28,.631,edge)
  B.block(f,0,1.337,0,1.367,.047,.673,0x393633)
  B.block(f,0,.159,.322,1.231,1.067,.022,0xb5bebe)
  for(let s=0;s<4;s++){
    const y=.183+s*.252
    B.block(f,0,y,.393,1.2,.016,.128,0xe0e2e4)
    for(let i=0;i<12;i++){
      const x=-.552+i*.1,c=[0x378444,0xc2272c,0xcbc8c6,0xcd7827,0x1364a6,0x8fb245][(s+(i>>1))%6]
      for(let j=0;j<6;j++){
        const ring=(k,h)=>f.at(x+Math.cos(k*Math.PI/3)*.04,y+h,.388+.04*Math.sin(k*Math.PI/3))
        for(const [a,b,tint] of [[.015,.131,c],[.131,.152,0xe3e2d1],[.152,.19,c],[.19,.198,steel]])
          B.quad(paint,tint,ring(j,a),ring(j+1,a),ring(j+1,b),ring(j,b))
      }
    }
  }
  for(const s of [-1,1]){
    B.panel(f,clear,s*.31,.149,.457,.57,1.101,0x87b7ad)
    for(const i of [.031,.609]){
      B.block(f,s*i,.129,.474,.046,1.15,.054,edge)
    }
    B.block(f,s*.089,.727,.508,.027,.398,.039,steel)
    B.block(f,s*.321,1.221,.436,.53,.026,.034,0xf7faf4,light)
  }
  for(const y of [.113,1.232])B.block(f,0,y,.44,1.271,.091,.113,edge)
  B.block(f,-1.55,0,0,.444,4.16,.508,0xb8a794)
  for(const y of [.3,1.64,2.98])B.block(f,-1.55,y,.001,.45,.012,.516,0x897767)
  // Red direction arrows in the order aisle. Leave the crossing clear.
  for(let i=0;i<3;i++){
    const z=-3.27+1.45*i
    B.block(f,z,.007,1.20,.25,.006,.059,red)
    B.tri(paint,red,[f.at(z+.12,.014,.99),f.at(z+.12,.014,1.41),f.at(z+.332,.014,1.20)])
  }
}

function upperCounter(B,coord,tx,tv,nx,nv){
  // Extra salsa rack on the other side of the upstairs dining aisle.
  const f=frame(...coord(4.27,3.54),nx,nv,tx,tv)
  B.block(f,0,0,0,2.36,3.042,.166,0xad7734)
  B.block(f,0,.052,.248,2.403,.863,.411,0xe4b738)
  for(let r=0;r<6;r++)B.block(f,0,.094+.132*r,.457,2.39,.009,.009,wood)
  for(const y of [.035,.827])B.block(f,0,y,.487,2.46,.055,.054,0x80beb1)
  top(B,f,0,.975,.297,2.51,.562)
  for(let i=0;i<4;i++){
    const y=1.124+i*.355
    top(B,f,0,y,.209,2.331,.235)
    B.block(f,0,y+.092,.349,2.361,.014,.016,iron)
    for(let j=0;j<12;j++)bottle(B,f,(j-5.5)*.188,y+.006,.221,2*i+j)
  }
  for(const x of [-1.193,0,1.193])B.block(f,x,1,.196,.056,1.52,.296,wood)
  // Return the painted finish around the end of the shelf facing the door.
  const back=frame(...coord(4.15,3.54),-nx,-nv,-tx,-tv)
  picture(B,back,0,.133,.007,2.337,2.794,'logo')
  for(const side of [-1,1])B.block(back,side*1.159,.042,.025,.065,2.99,.084,mint)
  for(const height of [.068,2.91])B.block(back,0,height,.018,2.376,.057,.077,mint)
  const entry=frame(...coord(.368,2.575),nx+.101*tx,nv+.101*tv,tx,tv)
  picture(B,entry,0,.12,.028,4.448,3.739,'brick')
  for(let j=0;j<2;j++){
    const x=-1.12+2.27*j
    B.block(entry,x,1.086,.061,1.42,1.281,.09,0x795138)
    B.panel(entry,paint,x,1.132,.114,1.326,1.192,0xf1eace)
    picture(B,entry,x,1.193,.12,1.246,1.042,j?'scorpion':'logo')
    B.block(entry,x,2.446,.172,.053,.098,.248,iron)
    lamp(B,entry,x,.329,2.348)
  }
  const turn=frame(...coord(1.937,4.865),tx,tv,-nx,-nv)
  picture(B,turn,0,.085,.052,2.9,3.287,'brick')
  B.block(turn,0,1.75,.089,1.911,.557,.086,0x358568)
  picture(B,turn,0,1.782,.139,1.852,.488,'service')
  const plant=frame(...coord(3.87,3.5),nx,nv,-tx,-tv)
  plantedLedge(B,plant)
  plantedLedge(B,frame(...coord(3.87,4.52),nx,nv,-tx,-tv))
  const tile=frame(...coord(4.08,1.08),nx,nv,-tx,-tv)
  B.block(tile,0,0,0,1.19,3.561,.355,0xcfb9a0)
  for(let j=0;j<30;j++)for(let k=0;k<10;k++)
    picture(B,tile,(k-4.5)*.118,.005+.118*j,.182,.115,.115,'tile')
  B.block(tile,0,0,.453,.738,.805,.513,0x298358)
  B.block(tile,0,.807,.468,.787,.047,.572,steel)
  for(const [y,c] of [[1.224,0x93382d],[1.578,0xe39c2c]]){
    const crate={at:(x,h,d=0)=>tile.at(x,y+h*.84-d*.54,.228+d*.84+h*.54)}
    B.block(crate,0,.10,.044,.678,.302,.088,c)
    for(let j=0;j<4;j++)B.block(crate,0,.12+j*.081,.097,.669,.011,.02,0x784220)
    for(const s of [-1,1])B.block(crate,s*.338,.073,.071,.034,.348,.151,c)
    B.block(tile,0,y+.108,.463,.712,.018,.017,iron)
  }
  for(const s of [-1,1])B.block(tile,s*.362,1.21,.316,.026,.749,.026,iron)
}

function jfkSeats(B){
  function coord(t,d){
    const [x,,z]=jefesFronts.jfk.at(t,0,d);
    return jefesLocal(x,z);
  }
  const [u,v]=coord(0,0),[eastU,eastV]=coord(1,0),[inU,inV]=coord(0,1);
  const tx=eastU-u,tv=eastV-v,nx=inU-u,nv=inV-v;
  upperCounter(B,coord,tx,tv,nx,nv)
  const window=frame(...coord(6.25,.45),tx,tv,nx,nv);
  top(B,window,0,1.0,.01,3.20,.46);
  for(const x of [-1.28,1.28])B.block(window,x,.03,.02,.057,.89,.13,iron);
  for(const x of [-1.28,-.77,-.26,.25])stool(B,window,x,.58);
  // The two reverse views of the JFK room (Restaurant Guru r399 and
  // r690) put the shared table across the end of the row of two-tops.
  const common=frame(...coord(6.05,2.305),-tx,-tv,nx,nv)
  top(B,common,0,.768,0,1.234,.782)
  for(const s of [-1,1]){
    B.block(common,s*.381,.032,0,.083,.674,.083,0x28282a)
    B.block(common,s*.381,.011,0,.385,.029,.483,0x28282a)
    for(const x of [-.308,.308])diningChair(B,common,x,s*.574,s)
  }
  B.fine(()=>lunch(B,common,.308,.771,.107))
  const exit=frame(...coord(6.25,.45),-tx,-tv,nx,nv)
  B.block(exit,0,2.72,.034,.428,.232,.065,0x181c1a)
  picture(B,exit,0,2.736,.071,.397,.199,'exit')
  // A small television sits high over the sauce display by the window.
  const tvWall=frame(...coord(4.28,2.102),nx,nv,tx,tv)
  B.block(tvWall,0,2.763,.196,1.292,.728,.078,0x171717)
  B.block(tvWall,0,2.786,.241,1.226,.675,.017,0x273135)
  B.block(tvWall,.56,2.766,.238,.017,.01,.006,0xe33114,light)
  const f=frame(...coord(8.14,2.98),-nx,-nv,-tx,-tv);
  B.block(f,0,.018,0,5.83,3.53,.105,0xf4eee4);
  picture(B,f,0,.926,.058,5.469,1.45,'dining');
  B.block(f,-.23,2.64,.076,4.102,.02,.021,iron)
  for(const x of [-2.21,-1.22,-.23,.76,1.75]){
    top(B,f,x,.757,.735,.907,.689);
    B.block(f,x,.062,.735,.093,.617,.105,0x262728);
    B.block(f,x,.022,.735,.43,.041,.416,0x262728);
    diningChair(B,f,x,1.235,1);
    lamp(B,f,x,.425,2.541,true);
    for(const offset of [-.44,.44]){
      B.block(f,x+offset,.036,.118,.047,.785,.069,wood)
      B.block(f,x+offset,.799,.118,.06,.044,.076,0x986337)
      B.block(f,x+offset,.033,.372,.055,.413,.061,0xa4784b)
    }
  }
  B.fine(()=>lunch(B,f,-1.22,.76,.748,true))
  B.block(f,-.22,.42,.254,4.96,.074,.339,wood);
  B.block(f,-.22,.48,.119,4.96,.299,.071,0xc6a17c);
  const end=frame(...coord(7.38,5.884),-tx,-tv,nx,nv);
  B.block(end,0,.03,-.018,1.62,3.488,.155,0xf2ede3);
  picture(B,end,0,.334,.063,1.61,2.458,'scorpion');
  // Duct, exposed joists, conduit and insulation over the JFK tables.
  B.block(f,0,3.155,1.392,5.25,.52,.756,0x81a8a1);
  for(let x=-2.8;x<2.4;x+=.67){
    B.block(f,x,3.726,3.71,.075,.258,7.49,0xc1d6cf);
    B.block(f,x,3.706,3.71,.172,.022,7.49,0xf6f0dc);
    B.block(f,x+.34,3.894,3.71,.62,.152,7.49,0xd6ceba);
    for(let j=0;j<7;j++)B.block(f,x+.34,3.867,.43+j*1.02,.562,.066,.034,0xa58d6c)
  }
  for(const x of [-2.25,-.83,.65,2.12])B.block(f,x,3.129,1.392,.036,.56,.785,0x668a89);
  const landing=frame(1.683,18.922,-1,0,0,1)
  // Window onto the service room. Painted slats, expanded-metal mesh,
  // planting, a continuous wood ledge and four green stools.
  B.block(landing,0,.041,0,2.455,.635,.355,0xcb962f);
  for(let j=0;j<5;j++)B.block(landing,0,.09+j*.128,.187,2.41,.012,.016,0xb2802d)
  for(const x of [-1.227,0,1.227])B.block(landing,x,.07,.197,.048,.95,.038,0x73a394)
  B.block(landing,0,.692,0,2.478,.074,.412,0x6b9483)
  B.block(landing,0,.771,0,2.41,.018,.321,0x43382f)
  picture(B,landing,0,.731,.214,2.456,.376,'wire')
  for(let j=0;j<2;j++)plantedLedge(B,frame(1.1+j*1.176,18.843,-1,0,0,1));
  top(B,landing,0,1.113,.297,2.512,.354)
  for(const x of [-.9,-.30,.30,.90])stool(B,landing,x,.74,0x569139,.748)
  B.block(landing,0,2.95,.472,2.93,.042,.04,0x322a21)
  for(const x of [-.962,0,.962]){
    B.block(landing,x,2.78,.472,.068,.207,.081,iron)
    B.block(landing,x,2.757,.472,.064,.022,.079,0xffebbc,light)
  }
}

export function addJefesInterior(T,scene){
  const B=createElevationBatch(T,scene,undefined,groupName);
  B.setHouse('taqueria');
  brattleWindow(B);serviceLine(B);serviceCeiling(B);pantry(B);hall(B);coldCase(B);jfkSeats(B);stairLanding(B);
  B.finish();
  const root=scene.getObjectByName(groupName),atlas=paintedAtlas(T);
  for(const mesh of root.children){
    mesh.userData.noPlayerCollision=true;mesh.castShadow=false;mesh.receiveShadow=true;
    const mat=mesh.material;
    configureJefesRoomMaterial(mat,false);
    if(mesh.name.endsWith('/solid-jefes-menu')){
      mat.map=taqueriaAtlas(T);mat.emissive.setHex(0xfff4da);mat.emissiveMap=mat.map;mat.emissiveIntensity=.25;
    }else if(mesh.name.endsWith('/'+art)){
      mat.map=atlas;mat.alphaTest=.30;mat.emissive.setHex(0xffe6be);mat.emissiveMap=atlas;mat.emissiveIntensity=.09;
    }else if(mesh.name.endsWith('/'+clear)){
      mat.transparent=true;mat.depthWrite=false;mat.opacity=.19;
    }else if(mesh.name.endsWith('/'+light)){
      mat.emissive.setHex(0xffd693);mat.emissiveIntensity=.84;
    }
  }
  finishJefesLighting(T,root);
  return root;
}
