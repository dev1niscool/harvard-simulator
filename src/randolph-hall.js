// Bow Street front, Adams House. The thirteen alternating apex positions below
// are the vertical return vertices of Cambridge object 214 (395-3), projected
// on the street axis in metres. Profiles, sashes and the stone ground floor
// follow assets/photos/adams.webp and Harvard Planning's 910C / 146975 view.
const large=[-14.75,-7.64,-.51,6.55,13.54,20.63,27.78]
const small=[-11.14,-4.10,2.97,10.05,17.04,24.25]
const chalk=0xe2ded2, stone=0xb9b4aa, ash=0x928a7e, brown=0x895645
const copper=0x4c635e, iron=0x313633,brick='../textures/kirk-masonry'
const both=[-1,1]

export function randolphHall(B,f,trimLine){
  const emit=(material,tint,points)=>B.tri(material,tint,points.map(p=>f.at(...p)),
    points.map(([x,y])=>material===brick?[x/5.60,y/4.9]:[x/10,y/5.3]))
  function face(l,b,r,t,d){
    if(r-l<.002||t-b<.002)return
    const base=t<=4.005,mat=base?'../textures/stone':brick,c=base?0xddd9d5:0xffe1d2
    const a=[l,b,d],e=[r,b,d],g=[r,t,d],h=[l,t,d]
    emit(mat,c,[a,e,h]);emit(mat,c,[h,e,g])
  }
  // Recesses are cut from this front, clear of the underlying survey shell.
  function sash(u,b,w,h,depth,panes,ground=false){
    const left=u-w/2,right=u+w/2,back=depth-.178,top=b+h
    for(const x of [left,right])B.quad('solid',ground?ash:0x6c473d,f.at(x,b,back),f.at(x,b,depth),f.at(x,top,depth),f.at(x,top,back))
    B.quad('solid',0x62574d,f.at(left,top,depth),f.at(right,top,depth),f.at(right,top,back),f.at(left,top,back))
    B.block(f,u,b-.074,depth-.02,w+.17,.092,.36,ground?stone:0xc3b7a1)
    for(let j=0;j<panes;j++){
      const split=panes===3?[0,.24,.76,1]:panes===2?[0,.5,1]:[0,1]
      const x0=left+split[j]*w,x1=left+split[j+1]*w
      B.panel(f,'../textures/university-sash',(x0+x1)/2,b,back,x1-x0,h,ground?0xabb2b2:0xdce3e1)
      if(j)B.block(f,x0,b,ground?depth-.019:back+.05,ground?.125:.071,h,ground?.29:.105,ground?stone:chalk)
    }
    B.fine(()=>{
      for(const x of [left+.027,right-.027])B.block(f,x,b,back+.033,.054,h,.084,chalk)
      B.block(f,u,b+h*.49,back+.055,w,.052,.07,chalk)
      B.block(f,u,top-.057,back+.034,w,.056,.079,chalk)
      if(ground)for(const s of both)B.block(f,u+s*(w*.5-.13),top,depth,.21,.235,.17,0xc8c3b8)
    })
  }
  function entrance(x,d){
    B.block(f,x,.04,d+.05,1.89,3.05,.32,0x51443b)
    for(const s of both){
      const leaf=x+s*.407
      B.block(f,leaf,.09,d+.21,.788,2.26,.10,0x5d2f27)
      B.block(f,leaf,.98,d+.27,.605,1.21,.054,0x293335)
      B.block(f,leaf,.23,d+.26,.59,.60,.057,0x774035)
      B.block(f,x+s*.115,.98,d+.32,.035,.35,.067,0xc7a365)
      const post=x+s*1.05
      B.block(f,post,.11,d+.205,.31,2.98,.48,stone)
      for(const [height,width,rise] of [[.0,.45,.36],[2.87,.42,.10],[2.97,.49,.15]])
        B.block(f,post,height,d+.22,width,rise,.57,0xcfc8b9)
      B.block(f,x+s*1.38,2.11,d+.22,.14,.31,.42,iron)
      B.block(f,x+s*1.38,1.85,d+.44,.23,.46,.25,iron)
      B.panel(f,'solid',x+s*1.38,1.92,d+.572,.173,.31,0xddd2a4)
      for(const u of [-.20,.20])B.block(f,post+u*.41,1.05,d+.45,.029,1.48,.04,ash)
    }
    B.panel(f,'../textures/university-sash',x,2.39,d+.25,1.78,.60)
    B.block(f,x,3.11,d+.215,2.62,.24,.62,stone)
    B.block(f,x,3.36,d+.237,2.89,.127,.74,0xd6cfc2)
    B.block(f,x,.01,d+.44,2.44,.11,.53,ash)
  }
  const bays=[...large,...small].sort((a,b)=>a-b)
  for(const [i,x] of bays.entries()){
    const major=i%2===0,deep=i%4===2,d=deep?.34:.035
    const l=i===0?-17.87:(bays[i-1]+x)/2,r=i===bays.length-1?31.04:(x+bays[i+1])/2
    if(deep)for(const edge of [l,r]){
      B.quad(brick,0xefd3c1,f.at(edge,4,.03),f.at(edge,4,d),f.at(edge,13.90,d),f.at(edge,13.90,.03),[.05,2.0])
      B.quad('../textures/stone',0xddd9d5,f.at(edge,0,.03),f.at(edge,0,d),f.at(edge,4,d),f.at(edge,4,.03),[.04,.75])
    }
    if(i===0||i===bays.length-1){
      const edge=i===0?l:r
      B.quad(brick,0xecd5bf,f.at(edge,4,-.66),f.at(edge,4,d),f.at(edge,13.91,d),f.at(edge,13.91,-.66),[.12,2.1])
      B.block(f,edge,0,-.28,.06,4,.72,stone)
    }
    for(const [j,[bottom,top,b,h]] of [[0,4,1.96,1.37],[4,7.22,4.88,1.78],[7.22,10.47,8.09,1.78],[10.47,13.91,11.33,1.78]].entries()){
      const width=major?2.11:.79
      if(!j&&i===6){
        face(l,0,r,4,d);entrance(x,d)
      }else{
        const paneCount=major?j===0||j===1?3:2:1
        face(l,bottom,x-width/2,top,d);face(x+width/2,bottom,r,top,d)
        face(x-width/2,bottom,x+width/2,b,d);face(x-width/2,b+h,x+width/2,top,d)
        sash(x,b,width,h,d,paneCount,j===0)
        if(!j&&major){
          B.block(f,x,.45,d,.99,.50,.08,0x414642)
          B.fine(()=>{for(let k=-3;k<=3;k++)B.block(f,x+k*.13,.45,d+.068,.024,.50,.043,iron)})
        }
      }
      B.block(f,(l+r)/2,top-.12,d+.042,r-l,j===0?.19:.108,.156,j===0?ash:0xb69a88)
    }
    const half=major?1.91:.93,base=13.90,shoulder=major?15.93:15.0,tip=major?17.05:15.53
    const a=[x-half,shoulder,d],b=[x,tip,d],c=[x+half,shoulder,d]
    face(x-half,base,x+half,shoulder,d)
    emit(brick,0xffe0ca,[a,b,c])
    for(const p of [a,c]){
      trimLine(B,f,p,b,major?.15:.11,d+.084,major?0xbb9679:copper)
      B.quad('solid',major?brown:copper,f.at(...p),f.at(...b),f.at(x,tip,-.65),f.at(p[0],shoulder,-.65))
      B.quad(brick,0xf3dccb,f.at(p[0],base,-.65),f.at(p[0],base,d),f.at(p[0],shoulder,d),f.at(p[0],shoulder,-.65),[.16,.43])
    }
    const w=major?2.21:.69
    B.panel(f,'../textures/university-sash',x,14.04,d+.023,w,major?1.38:.90,0xcccac4)
    for(const side of both){
      B.block(f,x+side*w*.50,14.03,d+.07,.102,major?1.45:.94,.139,major?stone:brown)
      if(major){
        B.block(f,x+side*.405,14.03,d+.083,.066,1.41,.13,chalk)
        B.block(f,x+side*1.64,13.94,d+.07,.26,2.23,.33,brown)
        B.block(f,x+side*1.64,16.17,d+.07,.36,.126,.39,ash)
      }
    }
    if(major)for(const s of [-1,0,1])B.panel(f,'solid',x+s*.41,15.82,d+.052,.19,s?.47:.68,0x543830)
    B.block(f,x,13.60,d+.088,r-l,.145,.30,0x9b6650)
    B.block(f,x,13.82,d+.103,r-l,.13,.36,copper)
    B.fine(()=>{
      for(let k=-4;k<=4;k++)B.block(f,x+k*.36,13.42,d+.071,.144,.19,.25,brown)
    })
  }
}
