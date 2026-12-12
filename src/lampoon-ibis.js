// Ibis occupies the third-storey bay between the round stair and the
// end of the Great Hall, as in the early floor plan. The twin lancet
// windows register to the stepped gables at 4.11 metres. The furnishings
// are interpretations drawn from the Castle's timber, tile and brass.
const floor=7.22,west=2.1,east=6.832,middle=4.11,side=2.18
const oak=0x895533,dark=0x522c20,cherry=0x783d20,honey=0xac7242
const brass=0xdfad57,black=0x281b16,gilt=0xf6d583,cream=0xebdcb8
const indigo=0x32465a,bordeaux=0x902c33,slate=0x3e514c
const tau=2*Math.PI,sides=[-1,1]
const books=[0xbe9143,bordeaux,indigo,slate,0xc29160,0x5d392c,0x78402b]
function structure(B){
  const x=(east+west)/2,d=east-west
  B.box(x,floor-.055,0,d,.11,2*side,black,'wood')
  B.solid(x,floor-.055,0,d,.11,2*side)
  for(let j=-11;j<11;j++){
    B.box(x,floor+.004,(j+.5)*side/11,d,.008,side/11-.005,[oak,cherry,honey,0xa76b37][(11+j)%4],'wood')
  }
  // The intersecting roof slopes leave a tall central aisle, cutting
  // back to the book cupboards on either side of the gallery opening.
  const spans=[[west,8.082],[2.838,8.95],[3.09,9.26],[middle,10.04],[5.13,9.26],[5.454,8.95],[6.15,8.005],[east-.012,7.69]]
  for(const s of sides){
    const wall=(u,y)=>[u,y,s*side]
    const run=(k,z)=>[spans[k][0],Math.max(spans[k][1],10.055-z*.697-Math.max(0,z-.85)*.66),s*z]
    const zs=[0,.38,.74,.85,1.33,1.68,2,side]
    for(let j=0;j<spans.length-1;j++){
      const a=wall(spans[j][0],floor),b=wall(spans[j+1][0],floor)
      const panel=[a,b,run(j+1,side),run(j,side)]
      B.quad(...panel,cream,'plaster')
      B.barrier(...panel)
      for(let k=1;k<zs.length;k++){
        const p=zs[k-1],q=zs[k]
        const span=[run(j,p),run(j,q),run(j+1,q),run(j+1,p)]
        B.quad(...span,[0x704326,0x885333,0x874c2b][(j+k)%3],'wood')
        B.barrier(...span)
        if(k===3||k===6)B.beam(run(j,p),run(j+1,p),.084,.093,dark)
      }
    }
    for(const k of [1,3,5,6]){
      for(let l=1;l<zs.length;l++){
        const a=run(k,zs[l-1]),b=run(k,zs[l])
        a[1]-=.069;b[1]-=.069
        B.beam(a,b,.134,.117,dark)
      }
    }
    for(const j of [0,spans.length-1]){
      for(let k=1;k<zs.length;k++){
        const p=zs[k-1],q=zs[k],u=spans[j][0]
        // The reading room side of each end wall is one continuous board.
        const a=run(j,p),b=run(j,q)
        const z0=j===0?9.45:9.23
        const bottom=z=>[u,Math.min(z0-(j===0?0:z*1.095),run(j,z)[1]-.005),s*z]
        if(p>=.85)B.quad(a,b,[u,floor,b[2]],[u,floor,a[2]],cream,'plaster')
        else B.quad(a,b,bottom(q),bottom(p),dark,'wood')
      }
      const u=spans[j][0],h=j===0?9.45:8.3
      B.solid(u,8.386,s*1.515,.091,2.33,1.33)
      B.box(u+(j===0?.04:-.04),(floor+h)/2,s*.882,.152,h-floor,.093,dark,'wood')
      if(j===0)B.box(u+.047,9.406,s*.425,.159,.101,.854,dark,'wood')
      else B.beam([u-.048,8.29,s*.85],[u-.048,9.225,0],.102,.073,dark)
    }
    B.box(x,7.325,s*(side-.06),d,.168,.129,dark,'wood')
  }
  B.box(x,9.923,0,d,.134,.163,oak,'wood')
  // The gallery is an overlook. The safety plane extends above the gilded
  // handrail so running or switching to flight cannot clip into the truss.
  B.solid(east-.078,8.22,0,.135,2,1.72)
  for(let j=-6;j<=6;j++){
    const z=j*.13
    for(const [a,b,r,R] of [[7.26,7.39,.049,.05],[7.39,7.58,.031,.017],[7.58,7.65,.043,.045],[7.65,7.91,.017,.038],[7.91,7.995,.045,.045]]){
      B.rod([east-.082,a,z],[east-.082,b,z],r,oak,'wood',R,8)
    }
    B.ball(east-.082,7.633,z,.05,.043,.05,brass,'metal')
  }
  for(const y of [7.277,8.022]){
    B.box(east-.084,y,0,.161,.098,1.705,dark,'wood')
    B.box(east-.084,y+.057,0,.148,.029,1.703,honey,'wood')
  }
}
function windowBay(B,sign){
  const p=(x,y,off=.08)=>[x,y,sign*(side-off)]
  for(let i=-1;i<=1;i++){
    const X=middle+i*.682,top=i===0?9.461:9.259,lo=7.824
    const colors=[0x8ac1bf,0x9cbdbd,0xe2c295,0x8a9fae,0xc7d9d3]
    B.box(...p(X,(top+lo)/2),.659,top-lo,.04,black,'metal')
    for(let k=0;k<6;k++){
      const a=X-.31+k*.103,b=a+.099
      for(let j=0;j<11;j++){
        const y=lo+j*.131
        if(y>top-.105)continue
        const glass=colors[(j*5+k*3+sign*i+j+8)%5]
        B.quad(p(a,y,.104),p(a,y+.127,.104),p(b,y+.127,.104),p(b,y,.104),glass,'glass')
        if(j===0||k===0||k===5)B.quad(p(a+.005,y+.061,.109),p(a+.05,y+.119,.109),
          p(b-.006,y+.061,.109),p(b-.051,y+.005,.109),(j+k)%2?indigo:0xb77e24,'glass')
      }
    }
    for(const s of sides){
      B.box(...p(X+s*.333,(top+lo)/2,.13),.065,top-lo+.14,.193,oak,'wood')
      const peak=p(X,top+.155,.119),tip=p(X+s*.291,top-.002,.119)
      B.tri(peak,tip,p(X,top-.003,.119),0x69796e,'glass')
      B.beam(peak,tip,.082,.109,dark)
    }
    B.box(...p(X,lo+.405,.124),.648,.037,.063,dark,'metal')
    // A coloured medallion sits just above the transom of each lancet.
    const r=i===0?.26:.161
    for(let j=0;j<20;j++){
      const spoke=(n,R)=>p(X+r*R*Math.cos(n*tau/20),8.664+r*R*Math.sin(n*tau/20),.151)
      B.tri(spoke(j,0),spoke(j,1),spoke(j+1,1),i===0?indigo:bordeaux,'glass')
      B.beam(spoke(j,1),spoke(j+1,1),.015,.013,brass,'metal')
      if(i!==0){
        const ray=(n,R)=>p(X+r*R*Math.cos(n*tau/20),8.664+r*R*Math.sin(n*tau/20),.162)
        B.tri(ray(j,0),ray(j,j%2?.54:.913),ray(j+1,j%2?.913:.54),gilt,'glass')
      }
    }
  }
  B.box(...p(middle,7.775,.132),2.314,.096,.338,oak,'wood')
  B.box(...p(middle,7.686,.09),2.182,.074,.206,dark,'wood')
  // Curved neck, wing feathers and a long bill in amber glass.
  const curve=[[.137,.053],[.119,.127],[.071,.166],[-.01,.115],[.072,.145],[.081,.052],[.039,-.057],[-.105,-.04],[-.151,-.072],[-.061,-.102],[.072,-.099]]
  for(let i=0;i<curve.length;i++){
    const a=n=>p(middle+curve[n][0],8.664+curve[n][1],.168)
    B.tri(p(middle+.062,8.671,.168),a(i),a((i+1)%curve.length),gilt,'glass')
  }
  for(const x of [-.068,.027])B.beam(p(middle+x,8.588,.172),p(middle+x+.02,8.473,.172),.012,.011,gilt,'glass')
  for(const x of [2.948,5.273]){
    B.box(...p(x,8.213,.135),.145,1.87,.223,oak,'wood')
    for(let j=0;j<14;j++){
      const y=7.452+j*.116
      B.box(...p(x,y,.252),.108,.11,.013,cream,'tile')
      B.box(...p(x,y,.265),.061,.061,.015,indigo,'tile')
    }
  }
  B.light(middle,8.922,side*sign*.77,4.16,.997,0xbdd7f2)
}

function readingRoom(B){
  const rugCenter=(east+west)/2
  for(const [i,c] of [bordeaux,gilt,indigo,honey,bordeaux].entries()){
    B.box(rugCenter,7.231+i*.003,0,3.88-.142*i,.005,2.41-.142*i,c,'rug')
  }
  for(let j=0;j<18;j++){
    const x=rugCenter-1.735+j*.204
    for(const s of sides)B.box(x,7.245,s*1.028,.073,.004,.073,j%2?gilt:bordeaux,'rug',Math.PI/4)
  }
  for(let i=0;i<32;i++){
    const p=(j,r,y)=>[rugCenter+1.46*r*Math.cos(j*tau/32),y,.783*r*Math.sin(j*tau/32)]
    B.tri(p(i,0,7.25),p(i,i%2?.81:.958,7.25),p(i+1,i%2?.958:.81,7.25),0xb59556,'rug')
    B.tri(p(i,0,7.253),p(i,i%2?.73:.867,7.253),p(i+1,i%2?.867:.73,7.253),indigo,'rug')
    B.quad(p(i,.467,7.255),p(i+1,.467,7.255),p(i+1,.522,7.255),p(i,.522,7.255),0xe7cfa1,'rug')
  }

  for(const s of sides){
    // Window seats behind the pair of reading stools.
    const z=s*1.73
    B.box(middle,7.416,z,2.09,.39,.53,oak,'wood')
    B.solid(middle,7.501,z,2.106,.557,.57)
    for(const dx of [-.676,0,.676]){
      B.box(middle+dx,7.416,z-s*.272,.589,.27,.036,dark,'wood')
      B.box(middle+dx,7.416,z-s*.295,.515,.212,.02,cherry,'wood')
      B.ball(middle+dx,7.478,z-s*.32,.023,.023,.022,brass,'metal')
      B.box(middle+dx,7.667,z,.663,.117,.55,s>0?0x385a51:0x903737,'rug')
      for(const a of [-.181,.181])for(const v of [-.126,.126]){
        B.ball(middle+dx+a,7.727,z+v,.013,.009,.013,brass,'metal')
      }
    }
    for(const dx of [-.706,.706])B.box(middle+dx,7.793,z+.099*s,.429,.141,.219,
      s===1?bordeaux:0x47615f,'rug',Math.sign(dx)*.236)
    // Two recessed closets flank the opening on the original plan.
    const Z=s*1.423
    B.box(6.303,7.883,Z,.74,1.32,1.114,dark,'wood')
    B.solid(6.303,7.901,Z,.748,1.36,1.12)
    for(const t of [-1,1]){
      const b=Z+t*.252
      B.box(5.895,7.89,b,.071,1.195,.479,oak,'wood')
      for(const y of [7.655,8.13]){
        B.box(5.853,y,b,.029,.412,.422,dark,'wood')
        B.box(5.835,y,b,.014,.356,.348,cherry,'wood')
        B.box(5.824,y,b+t*.105,.023,.04,.257,black,'metal')
      }
      B.ball(5.814,7.942,b-t*.15,.047,.042,.042,brass,'metal')
    }
    B.box(6.257,8.548,Z,.879,.084,1.152,honey,'wood')
    B.box(5.947,8.614,Z,.155,.076,1.124,dark,'wood')
    for(let j=0;j<14;j++)B.box(5.88,8.481,Z-.513+j*.079,.12,.098,.048,cherry,'wood')
    // Periodicals and a small press against the entrance wall.
    B.solid(2.387,7.94,Z,.469,1.403,1.052)
    B.box(2.387,7.94,Z,.469,1.403,1.052,dark,'wood')
    for(let j=0;j<4;j++){
      const y=7.268+j*.346
      B.box(2.531,y,Z,.317,.033,1.025,honey,'wood')
      for(let k=0;k<15;k++){
        const z=Z-.46+k*.065,h=.213+.05*Math.sin(k*5+j*13+s)
        B.box(2.635,y+.019+h/2,z,.098,h,.062,books[(27*k+j*3+s+7)%7])
        for(const rim of [.06,h-.021])B.box(2.685,y+rim,z,.007,.013,.06,gilt)
      }
    }
    B.box(2.462,8.656,Z,.587,.054,1.087,honey,'wood')
    for(let k=0;k<6;k++)B.box(2.472,8.696+k*.026,1.227*s,.293,.023,.192,
      k%2?cream:oak,'plain',.083*Math.sin(k*3))
    const u=5.415,v=s*1.19
    for(const dx of [-.127,.127])for(const dz of [-.127,.127]){
      B.rod([u+dx,7.219,v+dz],[u+dx*.88,7.74,v+dz*.88],.026,dark,'wood',.044)
    }
    B.rod([u,7.74,v],[u,7.797,v],.278,honey,'wood',.278,18)
    B.solid(u,7.531,v,.518,.621,.518)
    for(const j of [0,1,2])B.box(u,7.81+j*.029,v,.284,.028,.19,j===1?cream:indigo,'plain',s*.52)
  }
}
function light(B){
  const x=middle,y=9.537
  B.rod([x,y,0],[x,9.883,0],.034,brass,'metal')
  B.ball(x,y,0,.104,.123,.104,brass,'metal')
  for(let k=0;k<5;k++){
    const at=(r,h)=>[x+r*Math.cos(k*tau/5),y+h,r*Math.sin(k*tau/5)]
    B.rod(at(.049,0),at(.344,-.047),.017,brass,'metal')
    B.rod(at(.344,-.047),at(.393,.018),.02,brass,'metal')
    B.rod(at(.393,.018),at(.393,.067),.062,brass,'metal',.05)
    B.ball(...at(.393,.114),.052,.085,.052,0xffdfa3,'emit')
    B.glow(...at(.393,.114),.227,0xffb651)
  }
  B.light(x,9.466,0,4.6,1.61,0xffdda5)
  for(const s of sides){
    const X=5.831,Z=s*.812
    B.box(X,8.914,Z,.072,.239,.148,dark,'wood')
    B.rod([X,8.83,Z],[X-.16,8.83,Z],.025,brass,'metal')
    B.rod([X-.16,8.83,Z],[X-.16,8.868,Z],.067,brass,'metal',.087)
    B.rod([X-.16,8.87,Z],[X-.16,9.04,Z],.05,0xffdc99,'emit',.075)
    B.glow(X-.16,8.965,Z,.32)
    B.light(X-.247,8.836,Z,2.26,.917)
  }
}
export function addLampoonIbis(B){
  structure(B)
  for(const s of sides)windowBay(B,s)
  readingRoom(B)
  light(B)
}
