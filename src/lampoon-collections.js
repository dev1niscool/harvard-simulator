// Hand-built Narthex fittings visible in the 2018 CBS visit and Boston
// stream. "f" is a local tangent frame on the circular run of bookcases.
const oak=0x885236, walnut=0x603622, shadow=0x291b19, brass=0xd6a556, ivory=0xeee0bb
const gilt=0xffcc52, patina=0x9c6416, ruby=0x73182f
const pi=Math.PI

// Just right of the three windows, ten plan drawers, a turned wood tray
// and a pale square print in the recess above the chest.
export function mapChest(B,f){
  const {box,face,rod,p,solid}=f
  box(0,1.14,1.972,.81,2.28,.052,0xe4dcc4,'plaster')
  solid(0,.517,1.83,.67,1.034,.36)
  solid(0,1.62,1.967,.70,1.19,.065)
  box(0,.512,1.826,.692,.994,.343,shadow)
  box(0,.051,1.807,.68,.10,.364,walnut)
  box(0,1.013,1.8,.705,.052,.422,oak)
  for(const s of [-1,1]){
    box(s*.33,.545,1.831,.033,.912,.37,walnut)
    box(s*.334,1.638,1.842,.035,1.21,.31,shadow)
    box(s*.332,1.638,1.686,.015,1.21,.015,oak)
  }
  for(let i=0;i<10;i++){
    const y=.143+.089*i, r=i===6?1.552:1.641
    box(0,y,r+.064,.62,.082,.128,i%3===0?0x754732:walnut)
    face(0,y,r-.002,.597,.066,oak,'wood')
    face(0,y,r-.004,.588,.057,walnut,'wood')
    face(0,y,r-.008,.088,.027,brass,'metal')
    face(0,y,r-.009,.074,.018,ivory)
    if(i===6)box(0,y+.034,1.613,.544,.019,.087,ivory,'plain')
    for(const s of [-1,1]){
      const x=s*.201
      for(const d of [-1,1])rod([x+d*.036,y,r],[x+d*.033,y-.011,r-.022],.007,brass,'metal')
      rod([x-.033,y-.011,r-.022],[x+.033,y-.011,r-.022],.006,brass,'metal')
    }
  }
  for(const [z,size,tone] of [[1.893,.284,walnut],[1.878,.275,oak],[1.862,.263,shadow],[1.851,.248,walnut],[1.84,.208,0x543126]]){
    rod([.017,1.316,z+.013],[.017,1.316,z],size,tone,'wood',size,36)
  }
  B.ball(...p(-.181,1.097,1.719),.111,.062,.083,0xb82c38,'rug')
  box(-.126,1.055,1.644,.152,.011,.112,0xa32230,'rug')
  face(0,1.882,1.942,.48,.46,ivory)
  for(let row=-2;row<=2;row++)for(let c=-2;c<=2;c++){
    const x=c*.088,y=1.882+.086*row
    for(const s of [-1,1]){
      rod([x,y+.028,1.934],[x+s*.027,y,1.934],.0026,0x6f6a6a,'plain')
      rod([x+s*.027,y,1.934],[x,y-.028,1.934],.0026,0x6f6a6a,'plain')
    }
    face(x,y,1.936,.011,.013,(row+c)%2?ruby:0x274063)
  }
}

// An irregular bay for oversize editions. The coloured bull's-eyes in
// the door are individual pieces of glass surrounded by came.
export function folios(B,f){
  const {box,face,rod,p}=f
  for(let i=0;i<4;i++)box(-.276+.104*i,1.538,1.832,.014,.827,.274,oak)
  for(let i=0;i<3;i++){
    const x=-.265+i*.104
    for(let j=0;j<3;j++){
      const h=[.47,.695,.377,.58][(i+2*j)%4]
      const u=x+.021*j, lean=.025*(j===2?1:0)
      const q=(d,t,r)=>p(u+d+lean*t,1.131+t*h,r)
      B.quad(q(0,0,1.712),q(.019,0,1.712),q(.019,1,1.712),q(0,1,1.712),[0x463743,0xc68852,0x783334,0xbbae89,0x324866][(3*i+j)%5])
      B.quad(q(.019,0,1.712),q(.019,0,1.871),q(.019,1,1.871),q(.019,1,1.712),0x472433)
      face(u+.01,1.205,1.709,.013,.027,ivory)
    }
  }
  box(.179,1.538,1.754,.271,.824,.121,walnut)
  for(const u of [.117,.239]){
    face(u,1.537,1.686,.108,.759,brass,'metal')
    face(u,1.537,1.685,.10,.755,0x4b0820,'glass')
    for(let i=0;i<8;i++){
      const y=1.21+i*.093
      rod([u,y,1.685],[u,y,1.681],.046,0xddba8d,'metal',.046,16)
      rod([u,y,1.68],[u,y,1.674],.043,ruby,'glass',.038,16)
      face(u-.018,y+.024,1.672,.011,.008,0xe3b7a7)
    }
  }
  B.ball(...p(.06,1.537,1.675),.011,.011,.012,brass,'metal')
}

// The visitor's cup is displayed as a memento of the visit. Its plinth,
// flared bowl and upturned wire handles are separate turned profiles.
export function cup(B,f,u,h,r){
  const {box,rod,face,p}=f
  box(u,h+.054,r,.212,.108,.199,0x985825)
  box(u,h+.011,r,.224,.022,.213,shadow)
  box(u,h+.108,r,.218,.012,.206,patina,'metal')
  face(u,h+.061,r-.102,.153,.05,brass,'metal')
  for(const y of [.053,.067])face(u,h+y,r-.105,.085,.005,shadow)
  const feet=[[.114,.075],[.129,.078],[.14,.047],[.158,.028],[.211,.014],[.225,.023],[.249,.019],[.275,.04],[.32,.072],[.445,.099],[.465,.106],[.471,.115],[.48,.115]]
  for(let i=1;i<feet.length;i++){
    const [a,w]=feet[i-1],[b,v]=feet[i]
    rod([u,h+a,r],[u,h+b,r],w,i%3?gilt:patina,'metal',v,20)
  }
  rod([u,h+.48,r],[u,h+.481,r],.106,patina,'metal',.106,20)
  for(const s of [-1,1]){
    const pts=[[.04,.276],[.093,.294],[.142,.361],[.162,.429],[.155,.458],[.131,.465],[.104,.446]]
    for(let i=1;i<pts.length;i++){
      const pt=([x,y])=>[u+s*x,h+y,r]
      rod(pt(pts[i-1]),pt(pts[i]),.008,gilt,'metal')
    }
    B.ball(...p(u+s*.161,h+.432,r),.011,.011,.011,brass,'metal')
  }
}

export function shelfToy(B,f){
  const {p,rod}=f,green=0x679d32
  B.ball(...p(.143,2.394,1.634),.063,.113,.071,green,'rug')
  B.ball(...p(.143,2.522,1.608),.105,.064,.102,green,'rug')
  for(const s of [-1,1]){
    B.ball(...p(.143+s*.042,2.569,1.556),.031,.037,.031,ivory)
    B.ball(...p(.143+s*.042,2.569,1.527),.014,.015,.012,shadow)
    for(const leg of [false,true]){
      const offset=leg?.078:.145,y=leg?2.124:2.289
      rod([.143+s*.041,leg?2.335:2.433,1.604],[.143+s*offset,y+.099,1.543],.018,green,'rug')
      rod([.143+s*offset,y+.099,1.543],[.143+s*offset,y,1.544],.016,green,'rug')
      B.ball(...p(.143+s*offset,y,1.532),.031,.015,.033,green,'rug')
    }
  }
}

// Red-striped oval keepsake propped on the lit shelf.
export function oval(B,f){
  const {rod,p}=f
  const at=(k,s,z)=>p(s*.309*Math.sin(pi*k/18),2.49+.14*Math.cos(pi*k/18),z)
  for(let i=0;i<18;i++){
    B.quad(at(i,-1,1.806),at(i,1,1.806),at(i+1,1,1.806),at(i+1,-1,1.806),i%2?0x951f1f:0xeb6536)
    for(const s of [-1,1])
      B.quad(at(i,s,1.806),at(i+1,s,1.806),at(i+1,s,1.869),at(i,s,1.869),0x781d20)
  }
  for(const x of [-.15,.15])rod([x,2.302,1.839],[x,2.427,1.81],.009,brass,'metal')
}
