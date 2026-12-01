import {windowLayout} from './window-layouts.js'

// Light openings measured on the rectified exterior photographs. Coordinates in
// this table start at the upper left of each source image. No facing brickwork,
// shut wall vents, open belfries or spandrel panels are treated as glass.
const group=(xs,ys)=>ys.flatMap(([t,b])=>xs.map(([l,r])=>[l,t,r,b]))
const pixel=(w,h,boxes)=>boxes.map(([l,t,r,b])=>[l/w,1-b/h,r/w,1-t/h])
const fractional=boxes=>pixel(1,1,boxes)
const columns=(centres,half)=>centres.map(x=>[x-half,x+half])
const mather=[]
for(let y=0;y<4;y++)for(const [i,[l,r]] of [[5,58],[72,125],[138,191],[204,257],[269,321],[333,384],[396,447]].entries()){
  const left=l+2.7,right=r-5.3,top=y*66.25+9.1+i*1.55,base=y*66.25+50.4+i*.72
  const mid=left+(right-left)*(i%2?.48:i%4===0?.26:.70),half=i%2?9.2:1.8
  mather.push([left,top,mid-half,base],[mid+half,top,right,base])
}
const leverettRow1=[[.003,.056],[.098,.215],[.269,.324],[.34,.398],[.488,.621],[.662,.705],[.735,.798],[.851,.928],[.952,.992]]
const leverettRow2=[[.003,.056],[.117,.202],[.274,.332],[.372,.405],[.477,.621],[.67,.712],[.754,.807],[.852,.926],[.958,.994]]
function houseAtlas(entries){
  return fractional(entries.flatMap(([slot,rects])=>rects.map(([l,t,r,b])=>[
    (slot%4+l)/4,(Math.floor(slot/4)+t)/2,(slot%4+r)/4,(Math.floor(slot/4)+b)/2
  ])))
}
const fullPane=[[.06,.048,.94,.952]],archPane=[[.102,.234,.90,.959],[.175,.143,.825,.231],[.292,.074,.708,.141]]
const narrowPane=[[.22,.14,.79,.87]]
const panels={
  // The Holmes inscription fills cell four. The blue door slab in cell two
  // keeps its photographed finish while its transom and sidelights receive light.
  'residential-joinery':houseAtlas([
    [0,[[.07,.04,.94,.46],[.08,.55,.94,.94]]],
    [1,[[.055,.04,.94,.43],[.08,.51,.94,.94]]],
    [2,[[.065,.29,.13,.81],[.875,.29,.94,.81],[.17,.065,.79,.17]]],
    [3,[[.23,.23,.77,.77]]],[5,[[.05,.03,.88,.96]]],
    [6,[[.05,.04,.93,.44],[.06,.51,.93,.92]]],[7,[[.06,.53,.94,.95]]]
  ]),
  'dunster':houseAtlas([[0,archPane],[1,fullPane],[2,fullPane],[5,fullPane]]),
  'eliot':houseAtlas([[0,archPane],[1,archPane],[2,archPane],[3,narrowPane],[4,narrowPane]]),
  'kirkland':houseAtlas([[0,archPane],[1,archPane],[3,fullPane]]),
  'gore':houseAtlas([[0,fullPane],[1,narrowPane],[5,narrowPane],[6,narrowPane]]),
  'kirk-window':fractional([[.193,.095,.849,.485],[.185,.538,.848,.875]]),
  'harvard-sash':fractional([[.162,.25,.945,.966],[.268,.16,.833,.25],[.393,.097,.716,.16]]),
  'university-sash':fractional([[.014,.009,.986,.986]]),
  'widener-sash':fractional(group([[.035,.244],[.27,.451],[.478,.686],[.713,.924]],[[.018,.14],[.166,.309],[.342,.482],[.514,.652],[.682,.824],[.85,.986]])),
  'church-nave-glass':fractional([[.018,.23,.982,.984],[.075,.137,.925,.23],[.179,.073,.821,.137],[.315,.029,.682,.073]]),
  'church-sash':fractional(group([[.003,.316],[.391,.732],[.806,.995]],[[.008,.109],[.171,.331],[.384,.559],[.616,.789],[.849,.995]])),
  'arched-window':fractional([[.08,.31,.92,.95],[.106,.232,.894,.31],[.171,.157,.829,.232],[.274,.099,.726,.157],[.402,.069,.598,.099]]),
  'eliot-sash':fractional([[.319,.648,.793,.992],[.328,.0,.787,.064]]),
  'concrete-bands':pixel(450,265,mather),
  'concrete-end':fractional([.125,.228,.342,.457,.576,.689,.807,.921].map(t=>[.56,t,.707,t+.052])),
  'leverett-grid':fractional([...group(leverettRow1,[[.035,.305]]),...group(leverettRow2,[[.465,.787]])]),
  'quincy-windows':fractional([...group([[.02,.27],[.519,.765]],[[.294,.561]]),...group([[.393,.46],[.887,.966]],[[.002,.231]]),...group([[.106,.179],[.341,.422],[.619,.696],[.856,.93]],[[.645,.91]])]),
  'claverly-front':fractional([...group(columns([.096,.23,.321,.402,.51,.579,.681,.773,.851,.971],.016),[[.087,.152]]),...group(columns([.096,.23,.321,.402,.51,.579,.681,.773,.851,.971],.018),[[.259,.335],[.442,.521]]),...group(columns([.096,.23,.321,.401,.681,.773,.852,.971],.018),[[.639,.70]]),...group(columns([.068,.224,.318,.410,.697,.79,.883],.013),[[.887,.954]])]),
  'westmorly-plympton':fractional(group([[.173,.244],[.412,.482],[.665,.738]],[[.269,.456],[.706,.944]])),
  'westmorly-wing':fractional([[.022,.384,.444,.91],[.091,.275,.363,.384]]),
  'westmorly-arches':fractional([[.184,.375,.363,.884],[.221,.236,.327,.375],[.526,.344,.662,.87],[.553,.224,.63,.344],[.787,.297,.886,.812],[.804,.222,.869,.297]]),
  'cabot-sash':fractional([[.373,.265,.694,.673]]),
  'moors-sash':fractional([[.331,.248,.681,.701]]),
  'moors-sunroom':fractional(group([[.064,.21],[.272,.412],[.477,.62],[.668,.811]],[[.21,.373],[.453,.636],[.705,.87]])),
  'currier-bay':fractional([[.038,.218,.097,.694],[.169,.26,.211,.68],[.435,.352,.486,.779],[.538,.313,.695,.365],[.729,.284,.89,.339]]),
  'currier-glass':fractional([[.014,.025,.248,.718],[.014,.731,.248,.844]]),
  'lowell-lunette':fractional([[.193,.537,.869,.751],[.245,.467,.80,.537],[.330,.396,.726,.467],[.423,.353,.636,.396]]),
  'moors-front':fractional(group([[.195,.274],[.438,.575],[.721,.801]],[[.06,.17],[.298,.438],[.565,.703]])),
  'cabot-bow':fractional(group([[.244,.365],[.389,.584],[.685,.798]],[[.078,.169],[.293,.378],[.512,.607]])),
  'cabot-attic':fractional([[.761,.284,.971,.574]]),
  'new-quincy-gallery':fractional([[.007,.012,.993,.989]]),
  'holden-bay':fractional([[.183,.702,.43,.962]]),
  'emerson-front':fractional([...group(columns([.11,.18,.26,.33,.40,.60,.67,.74,.82,.89],.009),[[.108,.17]]),...group(columns([.059,.162,.216,.355,.423,.492,.577,.645,.784,.838,.941],.012),[[.404,.506]]),...group(columns([.071,.157,.225,.355,.645,.775,.843,.929],.011),[[.734,.866]])]),
  'lehman-front':fractional([...group(columns([.048,.11,.178,.246,.35,.417,.58,.65,.754,.822,.89,.952],.011),[[.327,.39]]),...group(columns([.05,.113,.178,.246,.35,.417,.58,.65,.754,.822,.889,.95],.011),[[.54,.625]]),...group(columns([.05,.109,.176,.242,.35,.417,.58,.65,.758,.824,.891,.95],.011),[[.76,.85]])]),
  'robinson-front':fractional([...group([[.093,.145],[.20,.259],[.308,.362],[.463,.531],[.634,.691],[.745,.80],[.855,.91]],[[.219,.381]]),...group([[.091,.14],[.202,.251],[.307,.357],[.633,.691],[.749,.8],[.856,.908]],[[.61,.759]])])
}
// These two rectified principal elevations have photographed rows set back
// individually in river-east-fronts.js. Keep their masonry at the original UV.
const elevationRect=(x,y,w,h)=>[Math.max(0,x-w*.44),y-h*.41,Math.min(1,x+w*.44),y+h*.41]
panels.claverly=fractional([.12,.305,.485,.675,.862].flatMap((y,row)=>
  [.080,.200,.324,.465,.570,.715,.831,.951].flatMap((x,col)=>
    row>=3&&(col===3||col===4)?[]:[elevationRect(x,y,row===4?.046:.053,row===4?.064:.091)])))
panels['lowell-court']=fractional([.122,.344,.588,.836].flatMap((y,row)=>
  [.199,.508,.808].flatMap((x,col)=>row===3&&col===1?[]:[elevationRect(x,y,.088,[.083,.107,.129,.131][row])])))
const quincyRows=[[.069,.160,.261,.371,.484,.605,.715,.831,.923],[.052,.144,.251,.363,.482,.605,.720,.831,.929],
  [.038,.131,.239,.353,.480,.605,.727,.839,.936],[.012,.111,.230,.348,.499,.605,.724,.845,.944]]
panels['stone-court']=fractional(quincyRows.flatMap((xs,row)=>xs.flatMap((x,col)=>
  row===3&&[1,4,7].includes(col)?[]:[elevationRect(x,[.14,.35,.56,.815][row],[2,4,6].includes(col)?.077:.041,[.084,.114,.13,.143][row])])))
const memo=new Map()
export function glazingLayout(key){
  if(memo.has(key))return memo.get(key)
  const name=key.split('/').at(-1)
  const survey=windowLayout(key),windows=panels[name]||survey?.windows
  let layout=null
  if(windows?.length){
    const type=survey?.type||(/concrete|leverett|quincy|currier/.test(name)?'modern':'sash')
    const civic=key.includes('yard-architecture')||/church|widener|university-sash|harvard-sash/.test(name)
    const lightChance=/church/.test(name)?.06:civic?.14:type==='shop'?.43:.245
    const preserve=name==='kirkland'?.53:/concrete-bands|leverett-grid|quincy-windows/.test(name)?.58:.22
    // Separate individual lights of one sash share the same room, shadow, and lamp.
    let rooms=windows
    if(['widener-sash','church-sash','church-nave-glass','arched-window','harvard-sash','kirk-window','moors-sunroom','lowell-lunette'].includes(name)){
      rooms=windows.map(()=>[0,0,1,1])
    }else if(name==='concrete-bands'){
      rooms=windows.map((rect,i)=>[windows[i-i%2][0],rect[1],windows[i-i%2+1][2],rect[3]])
    }else if(name==='westmorly-arches'||name==='westmorly-wing'){
      rooms=windows.map((rect,i)=>[windows[i-i%2][0],windows[i-i%2][1],windows[i-i%2][2],windows[i-i%2+1][3]])
    }
    if(['dunster','eliot','kirkland','gore','residential-joinery'].includes(name)){
      rooms=windows.map(([l,b,r,t])=>{
        const x=Math.floor((l+r)*2)/4,y=Math.floor((b+t))/2
        return [x,y,x+.25,y+.5]
      })
    }
    layout={windows,rooms,type,lightChance,preserve,civic}
  }
  memo.set(key,layout)
  return layout
}
