// Same daytime settings, first-person camera and 69 degree vertical field
// of view for each pair. Views 1–6 start at 06d2ae2 and 7–14 at 148dc4c.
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
   'From above the River Houses, follow the river to the edge of the campus model. Spring 2025 Massachusetts aerial photography extends the view into the surrounding city.'],
  ['smith-center','Smith Campus Center',[-106.85935,-254.48036,202.5,17,1.76,'walk'],
   'Look across the plaza to the red panels and lettering above the entrance. The glass pavilion at left has upright fins that cast narrow shadows along its edge.'],
  ['malkin','Malkin Athletic Center',[-158.2472,-24.16664,284,11,1.76,'walk'],
   'Follow the railings up the steps. Each of the five entrances has its own triangular stone pediment. Above each doorway, thin bars radiate across a fanlight.'],
  ['northwest','Northwest Building',[88.1,-916,15,23,1.76,'walk'],
   'Look through the glass above the entrance for the diagonal stairs. The atrium rises past several floors, each marked by a line of metal framing.'],
  ['hillel','Harvard Hillel',[-39.8,-61.6,167.15,16,1.76,'walk'],
   'The open tower over the doors of Rosovsky Hall frames a steel lattice under a glass dome. Follow either brick wing around to the circular courtyard.'],
  ['stone','Old Quincy · Stone Hall',[-7.6,60.98,294,12,1.76,'walk'],
   'Look for the separate panes and projecting sills on either side of the arch. The red doors sit back in the brick, and the dormers follow the pitch of the roof.'],
  ['new-quincy','New Quincy',[-15.9,57.38,69,12,1.76,'walk'],
   'Two rows of wide windows interrupt the narrow pairs along the courtyard. Look for the dark guardrails and vents, then follow the balconies toward the dining wing.'],
  ['beren-hall','Beren Hall',[-64,82,243,22,1.76,'walk'],
   'At Mill and Plympton streets, white window frames wrap the ground floor of Winthrop House. A crimson sign projects over the sidewalk beside the green corner door.'],
  ['grille','Winthrop Grille',[-71.26,93.19,293,-4,1.76,'walk'],
   'Look through the ground-floor windows of Beren Hall. The tables stand between the seating along the wall and the windows facing the street around the corner.']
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
    img.alt=title+(side==='before'?' in revision '+(index<6?'06d2ae2':'148dc4c'):' in the updated simulator');
  }
  divider.value=34;
  split();
}
byId('prev').onclick=()=>location.hash=views[(index+views.length-1)%views.length][0];
byId('next').onclick=()=>location.hash=views[(index+1)%views.length][0];
window.addEventListener('hashchange',show);
show();
