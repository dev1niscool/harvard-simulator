// Same daytime settings, first-person camera and 69 degree vertical field
// of view for each pair. The earlier captures are from revision 06d2ae2.
const views = [
  ['weeks','Weeks Footbridge',[-133,245,129,-3,4.5,'fly'],
   'Follow the curved parapet over the three brick arches. Cambridge’s survey sets the pier locations and the rise of the walkway. The arches reflect in the Charles.'],
  ['kirk-portal','Kirkland House',[-302,11.15,123,17,1.76,'walk'],
   'Look above the passage in Smith Halls. The balcony projects over the arch, the dormer windows face the court and the two ends of the passage have distinct surrounds.'],
  ['widener-stairs','Widener Library',[52.5966224421,-319.8894484581,193,15,4.5,'fly'],
   'At the top of the granite steps, look between the columns for the paired bronze doors and lanterns. The windows sit 24 centimetres behind the face of the brickwork.'],
  ['spire','Memorial Church',[64.2,-397,23.75,7,33,'fly'],
   'The narrow spire follows the profile in Cambridge’s 3D survey. Look through the open arches to see the bell, the far railing and a sliver of sky.'],
  ['yard','Tercentenary Theatre',[56.53406,-341.3085984,10,12,1.76,'walk'],
   'The path runs between brick edges and low ropes. Look for the change in grass along the border and the broken shadows cast by the trees.'],
  ['river-to-yard','Above the Charles',[-413,396,31,-26,245,'fly'],
   'From above the River Houses, follow the river to the edge of the campus model. Spring 2025 Massachusetts aerial photography extends the view into the surrounding city.']
];

const byId=id=>document.getElementById(id);
const divider=byId('divider');
function split(){
  const percent=divider.valueAsNumber;
  byId('frame').style.setProperty('--split',percent+'%');
  byId('old').hidden=percent<20;
  byId('new').hidden=percent>80;
  divider.setAttribute('aria-valuetext',percent+'% before, '+(100-percent)+'% after');
}
divider.addEventListener('input',split);
const links=views.map(([id,title])=>{
  const a=document.createElement('a');
  a.href='#'+id;
  a.textContent=title;
  byId('locations').append(a);
  return a;
});
let index=0;
function show(){
  index=Math.max(0,views.findIndex(v=>v[0]===location.hash.slice(1)));
  const [id,title,spot,caption]=views[index];
  links.forEach((link,i)=>{
    if(i===index)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  byId('title').textContent=title;
  byId('count').textContent=(index+1)+' / '+views.length;
  byId('detail').textContent=caption;
  byId('launch').href='../?play=1&camera=first&light=day&spot='+spot.join(',');
  for(const side of ['before','current']){
    const img=byId(side);
    img.src='changes/'+id+'-'+side+'.webp';
    img.alt=title+(side==='before'?' in the previous simulator':' in the updated simulator');
  }
  divider.value=34;
  split();
}
byId('prev').onclick=()=>location.hash=views[(index+views.length-1)%views.length][0];
byId('next').onclick=()=>location.hash=views[(index+1)%views.length][0];
window.addEventListener('hashchange',show);
show();
