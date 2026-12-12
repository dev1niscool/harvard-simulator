// Apertures are expressed in the same UV grid as the photographed sashes that
// remain on distant buildings. Rectangle order is left, bottom, right, top.
const dorms={
  apley:[5,.48],canaday:[4,.52],grays:[4,.53,'split'],greenough:[4,.65,'pair'],
  hollis:[4,.38,'short'],holworthy:[4,.39,'short'],hurlbut:[4,.66,'pair'],lionel:[2,.43],
  massachusetts:[3,.44],matthews:[4,.53,'split'],mower:[2,.43],pennypacker:[4,.46],
  stoughton:[4,.40,'short'],straus:[3,.40],thayer:[5,.46,'three'],weld:[4,.49,'split'],wigglesworth:[2,.44]
}
// Coordinates were registered on the rectified institutional photographs in a
// 169 by 112 reference frame. Doors, armorial panels and trees are excluded.
const institutionalBays={
  'emerson-bay':[[54,12,70,20],[100,12,121,20],[50,48,77,63],[95,48,122,63],[80,83,107,103]],
  'houghton-bay':[[51,3,130,14],[64,61,111,93]],
  'lamont-bay':[[76,20,153,34]],
  'lehman-bay':[[43,16,60,29],[78,16,94,29],[55,41,91,54],[64,76,87,92]],
  'loeb-bay':[[63,14,100,24],[58,52,102,68],[56,88,98,104]],
  'phillips-bay':[[32,17,64,27],[73,17,109,27],[39,50,74,61],[77,50,109,61],[32,88,115,99]],
  'robinson-bay':[[70,25,129,42],[74,72,131,88]],
  'wadsworth-bay':[[44,12,107,39],[43,73,105,98]],
  'wadsworth-front':[[15,9,27,38],[44,9,56,38],[74,9,85,37],[111,9,123,38],[141,9,153,38],[14,70,26,99],[44,70,55,98],[112,70,122,97],[141,70,152,99]],
  'phillips-front':[[19,14,27,29],[43,16,51,30],[111,16,119,30],[136,15,144,29],[19,43,28,61],[46,43,54,61],[110,43,118,62],[137,43,144,61],[20,83,28,101],[38,83,46,101],[54,82,62,101],[110,83,119,101],[128,82,135,101],[143,83,151,101]],
  'loeb-front':[[22,13,30,25],[51,13,61,25],[76,13,85,25],[103,13,112,25],[141,13,151,25],[18,45,31,61],[49,44,62,61],[107,44,118,61],[141,45,151,61],[18,79,30,98],[142,80,151,98]],
  'lamont-front':[...Array.from({length:12},(_,i)=>[16+i*13.1,19,23+i*13.1,36]),[35,76,65,97],[97,76,158,97]],
  'houghton-front':[[24,55,30,87],[63,52,71,88],[88,52,96,88],[110,52,118,87]]
}
function institution(name){
  const rectangles=institutionalBays[name]
  if(!rectangles)return null
  return {custom:true,type:name.startsWith('lamont')?'modern':name.startsWith('wadsworth')?'wood':'stone',
    windows:rectangles.map(([l,t,r,b])=>[l/169,1-b/112,r/169,1-t/112])}
}
const memo=new Map()
export function windowLayout(material){
  if(memo.has(material))return memo.get(material)
  let result=null
  if(material==='../dorms/hollis-east'){
    const windows=[];
    for(const [row,[bottom,top]] of [[.65,2.93],[3.84,6.05],[6.98,9.19],[10.06,11.60]].entries()){
      for(const [column,x] of [.092,.17,.259,.344,.417,.5,.583,.66,.746,.83,.915].entries()){
        if(row===0&&[2,5,8].includes(column))continue;
        const halfWidth=column===5?.0046:.0147;
        for(const u of (column===5?[x-.010,x+.010]:[x]))windows.push([u-halfWidth,(bottom+.12)/12.1,u+halfWidth,(top-.15)/12.1]);
      }
    }
    result={type:'residence',custom:true,windows};
  }else if(material==='../dorms/grays-north'){
    const windows=[];
    for(const [row,[bottom,top]] of [[1,3.60],[4.63,7.37],[8.61,11.20],[12.56,15.06]].entries()){
      for(const center of [1/6,1/2,5/6])for(const offset of [-.108,-.078,0,.078,.108]){
        if((row===0&&!offset)||(row===3&&center!==.5))continue;
        const halfWidth=(offset?.0246:.025)*.38;
        windows.push([center+offset-halfWidth,(bottom+.15)/15.7,center+offset+halfWidth,(top-.30)/15.7]);
      }
    }
    result={type:'residence',custom:true,windows};
  }else if(material==='../dorms/matthews-east'){
    const windows=[],width=692,height=196;
    for(const [index,[top,bottom]] of [[6,39],[50,85],[93,130],[143,182]].entries()){
      for(const u of [99,115,166,181,218,244,265,280,295,320,338]){
        if(index===3&&Math.abs(u-210)<17)continue;
        for(const x of [u,width-u])windows.push([(x-4.2)/width,1-(bottom-4)/height,(x+4.2)/width,1-(top+7)/height]);
      }
    }
    result={type:'residence',custom:true,windows};
  }else if(material.startsWith('../yard-architecture/'))result=institution(material.slice('../yard-architecture/'.length))
  else if(material.startsWith('../dorms/')){
    const name=material.slice('../dorms/'.length),data=dorms[name]
    if(data){
      const [rows,pane,mode]=data,windows=[],height=rows*186+44
      for(let row=0;row<rows;row++)for(let col=0;col<4;col++){
        const w=(name==='straus'&&col%2===0?.70:pane)/4,h=mode==='short'&&row===rows-1?.49:name==='canaday'?.61:.67
        const x=(col+.5)/4,v=(34+(row+.15)*186)/height,top=v+h*186/height
        const spans=mode==='pair'||(mode==='split'&&col%2)?[[0,.46],[.54,1]]:mode==='three'?[[0,.55],[.62,1]]:[[0,1]]
        for(const [a,b] of spans)windows.push([x-w*.5+w*a+.001,v+.002,x-w*.5+w*b-.001,top-.003])
      }
      result={type:'residence',windows,rows}
    }
  } else if(material.startsWith('facade-')||material==='street-shopfront'){
    const modern=/grid|concrete|glass|ribbon/.test(material),ribbon=material.includes('ribbon'),retail=material==='street-shopfront'
    const stone=material.includes('granite')||material.includes('street-stone')
    const wood=material.includes('wood')||material.includes('clapboard')
    const wide=material.includes('wide'),roman=material.includes('roman')
    // Outer sash edges in one 256 px bay of the original 1024 px textures.
    // The street palettes reuse these exact openings. Include the sash but
    // keep the overhanging sill, lintel and shutters on the wall plane.
    const [u,bottom,top]=retail?[.047,.129,.809]:
      (ribbon?[2,98,224]:modern?(material.includes('concrete')?[34,61,198]:[34,42,233]):
        wide?[60,61,229]:roman?[37,74,214]:wood?[81,69,217]:[78,68,216]).map(n=>n/256)
    const rows=retail?1:4,windows=[]
    for(let y=0;y<rows;y++)for(let x=0;x<4;x++){
      for(const [l,r] of roman?[[u,117/256],[139/256,1-u]]:[[u,1-u]])windows.push([(x+l)/4,(y+bottom)/rows,(x+r)/4,(y+top)/rows])
    }
    result={type:retail?'shop':modern?'modern':stone?'stone':wood?'wood':'sash',windows,rows}
  }
  memo.set(material,result)
  return result
}
