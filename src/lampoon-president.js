// The stacked portraits, wood panelling, leaded light and round clock draw
// on Architecture (15 April 1910), p.59. The small writing recess retains
// its original footprint. The clock moves from the mantel to the desktop.
export function addPresidentDetail(B,portrait){
  const oak=0x854c2b,walnut=0x562d20,trim=0x38221a,gold=0xd1984a,ink=0x221e20,cream=0xf4dca9
  const pi=Math.PI
  function wall(x,z,w,a){
    const c=Math.cos(a),s=Math.sin(a)
    const at=(u,h,v)=>[x+u*c+v*s,h,z-u*s+v*c]
    const box=(u,h,v,l,t,d,col,finish='wood')=>B.box(...at(u,h,v),l,t,d,col,finish,a)
    box(0,1.876,.008,w,.895,.026,trim)
    const n=Math.round(w/.4)
    for(let i=0;i<n;i++){
      const u=(i+.5)*w/n-w/2
      box(u,1.873,.026,w/n-.015,.714,.031,oak)
      box(u,1.873,.043,w/n-.059,.663,.009,trim)
      box(u,1.873,.049,w/n-.078,.647,.009,walnut)
    }
    for(const [h,t,d,col] of [[1.492,.107,.049,trim],[2.249,.053,.056,oak],[2.301,.062,.082,walnut],
      [2.341,.021,.091,oak],[4.261,.059,.057,oak],[4.327,.089,.109,walnut],[4.394,.053,.164,trim]])
      box(0,h,d*.5,w,t,d,col)
    return {box,at}
  }
  wall(5.865,1.329,2.645,-pi/2)
  wall(4.164,1.275,2.474,pi/2)
  const {box,at}=wall(5.01,2.552,1.72,pi-Math.atan(.25/2.37))
  // Deep timber reveal, pairs of casements and brass fasteners.
  box(0,3.174,.048,1.168,1.595,.075,walnut)
  box(0,3.172,.088,1.038,1.469,.021,0xc5d6df,'glass')
  for(const s of [-1,1]){
    box(.553*s,3.172,.122,.074,1.556,.143,oak)
    box(.505*s,3.172,.13,.034,1.457,.085,trim)
    box(.024*s,3.172,.114,.043,1.46,.063,walnut)
    box(.036*s,3.056,.156,.022,.126,.023,gold,'metal')
    for(const offset of [.19,.335])box(offset*s,3.172,.111,.012,1.451,.018,ink,'metal')
  }
  for(let i=-4;i<=4;i++)box(0,3.172+i*.154,.111,1.012,.012,.019,ink,'metal')
  box(0,2.403,.105,1.274,.076,.218,oak)
  box(0,3.944,.116,1.245,.095,.211,walnut)
  B.light(...at(0,3.281,.39),2.66,.91,0xbad9ff)

  for(const [z,y,w,i] of [[.371,3.398,.49,8],[.994,3.147,.636,1],[1.717,3.535,.615,0],
    [1.66,2.871,.297,5],[2.277,3.102,.376,4],[2.291,3.69,.316,2]])
    portrait(5.84,y,z,-pi/2,w,i)
  for(const [z,y,w,i] of [[.48,3.145,.677,3],[1.101,3.422,.409,4],[1.124,2.802,.366,8],
    [1.809,3.184,.789,2]])portrait(4.187,y,z,pi/2,w,i)

  // Gallery carpet inside a double border.
  for(const [i,col] of [0x492829,0xc88f4b,0x713431,0xb88551,0x82302c].entries()){
    const inset=[0,.028,.045,.118,.131][i]
    B.box(4.698,1.403+i*.002,1.28,.836-2*inset,.004,2.119-2*inset,col,'rug')
  }
  for(let i=-4;i<=4;i++)for(const s of [-1,1])
    B.box(4.698+.334*s,1.413,1.28+i*.209,.061,.004,.061,cream,'rug',pi/4)

  // Brass drawer pulls, a leather blotter with gilt corners and an inkpot.
  for(const z of [.35,2.04])for(let i=0;i<3;i++){
    B.box(5.205,1.57+i*.28,z,.013,.048,.086,gold,'metal')
    B.ball(5.182,1.57+i*.28,z,.023,.022,.022,gold,'metal')
  }
  B.box(5.403,2.333,1.143,.429,.008,.576,0x224439)
  for(const s of [-1,1])for(const t of [-1,1])
    B.box(5.403+s*.192,2.339,1.143+t*.268,.044,.005,.04,gold,'metal')
  B.box(5.405,2.34,1.106,.298,.005,.339,cream)
  for(let j=0;j<7;j++)B.box(5.484-j*.029,2.344,1.111,.005,.002,.184+.064*Math.sin(j*9),0x6f5039)
  B.rod([5.3,2.354,1.307],[5.55,2.354,1.362],.009,ink)
  B.rod([5.55,2.354,1.362],[5.58,2.354,1.369],.01,gold,'metal',.001)
  B.rod([5.699,2.33,1.337],[5.699,2.413,1.337],.065,0x172535,'plain',.042)
  B.rod([5.699,2.41,1.337],[5.699,2.435,1.337],.042,gold,'metal')
  B.rod([5.51,2.329,1.74],[5.51,2.381,1.74],.116,gold,'metal',.047)

  // Domed mantel clock in a stepped case, seen from the entrance.
  const x=5.733,y=2.622,z=.375
  for(const [h,w,d,t,col] of [[2.35,.199,.428,.04,trim],[2.38,.19,.403,.022,oak],
    [2.505,.163,.352,.236,walnut],[2.429,.172,.367,.019,gold]])
    B.box(x,h,z,w,t,d,col,'wood')
  const disc=(a,b,r,col,kind='metal')=>B.rod([x-a,y,z],[x-b,y,z],r,col,kind,r,32)
  disc(-.081,.081,.176,walnut,'wood')
  disc(.081,.096,.151,gold)
  disc(.096,.101,.139,ink)
  disc(.101,.106,.13,cream,'plain')
  for(let j=0;j<12;j++){
    const p=r=>[x-.109,y+Math.cos(j*pi/6)*r,z+Math.sin(j*pi/6)*r]
    B.beam(p(j%3?.102:.093),p(.122),.008,.009,ink,'plain')
  }
  for(const [h,u] of [[.035,.067],[.068,-.081]])B.beam([x-.116,y,z],[x-.116,y+h,z+u],.009,.009,ink,'plain')
  disc(.112,.126,.013,gold)
}
