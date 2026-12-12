import {houseVisit} from './kirkland-visit.js';
import {addKirklandEntries} from './kirkland-entries.js';
import {createTrip,kirklandStop,addStopSolid} from './sec-shuttle.js';
import {createSecPlan} from './sec-plan.js';
import {addSquareLanes} from './square-lanes.js';
import {addSquareArts} from './square-arts.js';
import {addSquareRiver} from './square-river.js';
import {addSquareChurches} from './square-churches.js';
import {addSquareHub} from './square-hub.js';
import {addSquareWest} from './square-west.js';
import {jefesCeiling,jefesLocal,jefesSurfaceHeight} from './jefes-layout.js';
import {loadMasonryRelief,setMasonryRelief} from './masonry-relief.js';
import {addRoofEquipment} from './roof-equipment.js';
import {addRoofCaps} from './architectural-roofs.js';
import {applyArchitecturalLight} from './architectural-light.js';
import {contactLighting} from './contact-light.js';
import {measureRenderer,surveyFurniture} from './render-budget.js';
import {campusLife} from './campus-life.js';
import {cambridgeSun} from './cambridge-light.js';
import {createEveningLights} from './lamps.js';
import {createCampusSound} from './campus-sound.js';
import {createPlayer} from './player.js';
import {addSquareLandmarks} from './square-landmarks.js';
import {createGroundMotion,standingHeight} from './ground-motion.js';
import * as THREE from '../vendor/three.module.min.js';
import {createSwing,createFlight} from './swing.js';
import {createCampusCollision,EYE_HEIGHT} from './collision.js';
import {addBuildings} from './buildings.js';
import {addRiverEastFronts} from './river-east-fronts.js';
import {addRiverWestFronts} from './river-west-fronts.js';
import {addYardPerimeter} from './yard-perimeter.js';
import {addTannerFountain} from './tanner-fountain.js';
import {addLamontBronze} from './lamont-bronze.js';
import {addSmithInscriptions} from './smith-inscriptions.js';
import {addHouseWestRefinements} from './house-west-refinements.js';
import {addHouseUpgrades} from './house-upgrades.js';
import {addCorridorLandmarks} from './corridor-landmarks.js';
import {addClubhouses} from './club-streets.js';
import {addYardMonuments} from './yard-monuments.js';
import {addStreetscape} from './streetscape.js';
import {addEnvironment} from './environment.js';
import {trackSun} from './sun-shadow.js';
import {localPoint,makeNavigator} from './navigation.js';
import {addLampoonDoor} from './lampoon-door.js';
import {castleVisit} from './lampoon-room.js';
import {addPusey,puseyGround,puseyOpen} from './pusey.js';

export async function createWalk(view,world,places,onPosition,onProgress) {
  const compact=(matchMedia('(pointer: coarse)').matches&&innerWidth<850)||(navigator.deviceMemory&&navigator.deviceMemory<=4);
  if(compact){
    const assets=new URL('../assets/',import.meta.url).href;
    THREE.DefaultLoadingManager.setURLModifier(url=>{
      if(!url.startsWith(assets))return url;
      const path=url.slice(assets.length);
      if(/^roofs\/campus-\d+\.webp$/.test(path)||path==='roofs/context.webp'||path==='ground.jpg'||path==='environment/terrain.webp'||/^environment\/canopy-(bark|boughs|distance)\.webp$/.test(path)||/^textures\/facade-street-[a-z-]+\.webp$/.test(path)){
        return assets+'compact/'+path.replace(/\.jpg$/,'.webp');
      }
      return url;
    });
  }
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  const maxRatio=Math.min(compact?1.25:1.5,window.devicePixelRatio);
  renderer.setPixelRatio(maxRatio);
  const timing=measureRenderer(renderer,maxRatio),budget=timing.budget;
  const renderCampus=contactLighting(THREE,renderer,compact);
  renderer.setClearColor(0xb4d5e8);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  view.replaceChildren(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(69,1,.12,2000);
  camera.rotation.order='YXZ';
  scene.fog=new THREE.FogExp2(0xbfcfdc,.00094);
  const ambient=new THREE.HemisphereLight(0xddeaff,0xc7ab94,1.62);scene.add(ambient);
  const sun=new THREE.DirectionalLight(0xffebd2,3.28);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  const updateSun=trackSun(THREE,sun);
  scene.add(sun,sun.target);
  const skyPhotograph=new THREE.TextureLoader().load(new URL('../assets/environment/radcliffe-sky.webp',import.meta.url).href);
  skyPhotograph.wrapS=THREE.RepeatWrapping;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{dusk:{value:0},night:{value:0},clouds:{value:skyPhotograph},azimuth:{value:Math.atan2(-100,-115)},sunHeight:{value:.88}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v; uniform float dusk; uniform float night; uniform sampler2D clouds; uniform float azimuth; uniform float sunHeight;
    void main(){
      vec3 d=normalize(v); float h=max(d.y,0.); float angle=asin(clamp(h,0.,1.));
      float sun=clamp(sunHeight,.18,1.32), original=1.02;
      float sampleAngle=angle<sun?original*angle/sun:original+(angle-sun)*(1.570796-original)/(1.570796-sun);
      // Let the sampler wrap the sky. A discontinuity in a wrapped longitude
      // otherwise selects the coarsest mip, leaving a vertical seam in flight.
      vec2 uv=vec2(.185+(atan(d.x,-d.z)-azimuth)/6.283185,clamp(sampleAngle/1.570796,0.,1.));
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=floor(dx.x+.5);
      dy.x-=floor(dy.x+.5);
      vec3 day=textureGrad(clouds,uv,dx,dy).rgb;
      // The lower third of the photographic sky is a vertically stretched
      // fill left by removing rooflines. Fade into the real cloud band above it.
      vec3 haze=mix(vec3(.748,.812,.863),vec3(.38,.61,.85),smoothstep(0.,.40,uv.y));
      day=mix(haze,day,smoothstep(.30,.46,uv.y));
      // Forward scattering along the solar bearing, including when the
      // day preset is replaced by the current Cambridge solar position.
      vec3 solar=vec3(sin(azimuth)*cos(sun),sin(sun),-cos(azimuth)*cos(sun));
      float alignment=max(dot(d,solar),0.);
      day=mix(day,vec3(1.,.975,.915),.36*pow(alignment,9.)+.54*pow(alignment,140.));
      float cloud=clamp((day.r-day.b*.82)*4.,0.,1.);
      vec3 evening=mix(vec3(.80,.53,.43),vec3(.092,.125,.26),pow(h,.43))+vec3(.06,.035,.05)*cloud;
      evening+=vec3(.34,.19,.095)*pow(alignment,11.);
      vec3 midnight=mix(vec3(.19,.205,.27),vec3(.034,.054,.115),pow(h,.36));
      gl_FragColor=sRGBTransferEOTF(vec4(mix(mix(day,evening,dusk),midnight,night),1.));
      #include <colorspace_fragment>
    }`
  }));
  scene.add(sky);
  const updateFountain = addTannerFountain(THREE, scene);
  const materials=THREE.DefaultLoadingManager;
  const loadingBatch='campus-scene';
  const surfaceStudy=loadMasonryRelief(THREE);
  let requestedAll=false;
  const ready=new Promise(resolve=>{materials.onLoad=resolve});
  materials.itemStart(loadingBatch);
  materials.onProgress=(_url,loaded,total)=>{
    if(requestedAll)onProgress('Loading architectural finishes…',75+Math.round(24*loaded/total));
  };
  try{
    onProgress('Laying out streets and paths…',37);
    await new Promise(requestAnimationFrame);
    await addEnvironment(THREE,scene,world,compact);
    addPusey(THREE,scene);
    addLampoonDoor(THREE,scene);
    addYardPerimeter(THREE,scene);
    const landscape=new Set(scene.children);
    onProgress('Placing buildings and landmarks…',57);
    await new Promise(requestAnimationFrame);
    await Promise.all([addBuildings(THREE,scene,world),addStreetscape(THREE,scene,world)]);
    await Promise.all([addLamontBronze(THREE,scene),addRoofCaps(THREE,scene),addHouseUpgrades(THREE,scene,world),addYardMonuments(THREE,scene,world),addClubhouses(THREE,scene,world),addSquareLandmarks(THREE,scene,world),addCorridorLandmarks(THREE,scene,world)]);
    await addSquareWest(THREE,scene,world);
    await addSquareHub(THREE,scene,world);
    await addSquareChurches(THREE,scene,world);
    await addSquareRiver(THREE,scene,world);
    await addSquareArts(THREE,scene,world);
    await addSquareLanes(THREE,scene,world);
    addSmithInscriptions(THREE,scene,world);
    addRiverWestFronts(THREE,scene);
    addKirklandEntries(THREE,scene);
    addHouseWestRefinements(THREE,scene,world);
    addRiverEastFronts(THREE,scene,world);
    addRoofEquipment(THREE,scene,world);
    for(const object of scene.children)if(!landscape.has(object))object.userData.webAnchor=true;
    applyArchitecturalLight(THREE,scene);
    requestedAll=true;
  }finally{
    materials.itemEnd(loadingBatch);
  }
  await ready;
  setMasonryRelief(scene,surfaceStudy);
  materials.onProgress=undefined;
  const navigation=makeNavigator(world),keys=new Set(),sound=createCampusSound(world);
  const section=document.querySelector('#walk'),hint=document.querySelector('#hint'),modeLabel=document.querySelector('#mode-label');
  addStopSolid(THREE,scene);
  const collision=createCampusCollision(THREE,scene,world,puseyGround);
  const player=createPlayer(THREE,scene,camera,collision),peers=new Map(),lamps=createEveningLights(THREE,scene);
  const pedestrians=campusLife(THREE,scene,world,navigation,collision);
  const visibleFurniture=surveyFurniture(THREE,scene);
  let showPeople=true,liveTime=false,lightMinute=-1;
  const sunlight=new THREE.Vector3(-122,143,103);
  const swing=createSwing(THREE,scene,world,null,message=>{hint.textContent=message},collision);
  const flight=createFlight(THREE,collision);
  const land=makeNavigator({...world,buildings:[]});
  const grounded=createGroundMotion(THREE,collision,land);
  const moveDelta=new THREE.Vector3(),probe=new THREE.Vector3();
  const modes=['walk','run','fly','web'];
  const modeLabels={walk:'WALK',run:'RUN',fly:'FLY',web:'WEB SWING'};
  const hints={walk:'WASD to walk · Drag to look',run:'WASD to run · Drag to look',fly:'WASD to fly · Space to rise · Q to descend',web:'Aim at a building · Hold Space to swing · Release to coast'};
  let mode='walk',groundMode='walk',safeGround=[0,0],speed=1,sensitivity=1;
  let stickSide=0,stickForward=0,stickUp=0;
  let active=false,paused=false,yaw=0,pitch=0,previous=0,lastStatus=0,frame=0,pointer=null,lastX,lastY;
  const destinations=places.map(p=>({place:p,point:localPoint(p)}));
  const secPlan=createSecPlan(section);
  const shuttle=createTrip(THREE,scene,section,skyPhotograph,compact,(x,y,z,heading,tilt)=>{
    setMode('walk');
    placePlayer(x,y,z,heading,tilt,true);
    view.focus({preventScroll:true});
    lastDraw=null;previous=performance.now();budget.resetTiming();
    hint.textContent=shuttle.atSec?'Enter straight ahead · Return to Western Avenue for the shuttle':hints.walk;
  });
  const castle=castleVisit(THREE,section,(p,heading,tilt)=>{
    setMode('walk');
    placePlayer(p.x,p.y,p.z,heading,tilt,true);
    view.focus({preventScroll:true});
    lastDraw=null;previous=performance.now();budget.resetTiming();
    hint.textContent=castle.inside?'Follow the stairs to the Great Hall · Return to either door to leave':hints.walk;
  });
  const house=houseVisit(THREE,section,(x,z,heading,tilt)=>{
    setMode('walk');
    placePlayer(x,EYE_HEIGHT,z,heading,tilt,true);
    view.focus({preventScroll:true});
    lastDraw=null;previous=performance.now();budget.resetTiming();
    hint.textContent=!house.inside?hints.walk:house.room.library?
      'Turn by the staircase for the JFK door · Find the garden exit in the glazed passage':
      'Dining hall ahead · Common rooms behind · Red doors lead back to the courtyard';
  });
  function clearInput(){house.cancel();castle.cancel();shuttle.cancel();keys.clear();stickSide=stickForward=stickUp=0;swing.release()}
  function setMode(next){
    if(!modes.includes(next)||shuttle.riding)return false;
    if(shuttle.atSec&&next!=='walk'&&next!=='run'){
      hint.textContent='Walk or run at the SEC · Take the shuttle back to fly or swing';return false;
    }
    if((castle.inside||house.inside)&&next!=='walk'&&next!=='run'){
      hint.textContent='Step outside to fly or swing';return false;
    }
    clearInput();swing.reset();flight.reset();
    mode=next;if(mode==='walk'||mode==='run')groundMode=mode;
    grounded.reset();
    section.dataset.mode=mode;section.classList.toggle('web-mode',mode==='web');
    if(modeLabel)modeLabel.textContent=modeLabels[mode];hint.textContent=hints[mode];
    section.dispatchEvent(new CustomEvent('movementmodechange',{detail:{mode},bubbles:true}));
    dirty=true;lastStatus=0;return true;
  }
  function setWebHeld(held){
    if(!active||paused||mode!=='web')return false;
    dirty=true;if(held)return swing.fire(camera);
    swing.release();return true;
  }
  function look(dx,dy){
    if(!active||paused)return;
    yaw-=dx*.0031*sensitivity;pitch=THREE.MathUtils.clamp(pitch-dy*.0031*sensitivity,-1.42,1.42);
  }
  const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyQ','KeyE','ControlLeft','ControlRight']);
  function key(e,down){
    if(!active||paused||e.altKey||e.metaKey||e.target?.closest?.('input, textarea, select, [contenteditable=true], dialog[open]'))return;
    if(e.ctrlKey&&mode!=='fly')return;
    if(e.code==='KeyE'&&(house.key(down,e.repeat)||shuttle.key(down,e.repeat)||castle.key(down,e.repeat))){e.preventDefault();return}
    const shortcut={Digit1:'walk',Digit2:'run',Digit3:'fly',Digit4:'web',KeyF:mode==='web'?groundMode:'web',KeyV:mode==='fly'?groundMode:'fly'}[e.code];
    if(shortcut){e.preventDefault();if(down&&!e.repeat)setMode(shortcut);return}
    if(mode==='web'&&e.code==='Space'){e.preventDefault();if(!down||!e.repeat)setWebHeld(down);return}
    if(!movement.has(e.code))return;
    e.preventDefault();if(down)keys.add(e.code);else keys.delete(e.code);
  }
  window.addEventListener('keydown',e=>key(e,true));
  window.addEventListener('keyup',e=>key(e,false));
  window.addEventListener('blur',()=>{clearInput();pointer=null;dirty=true});
  document.addEventListener('visibilitychange',()=>{budget.resetTiming();previous=performance.now();if(document.hidden)clearInput()});
  view.addEventListener('contextmenu',e=>e.preventDefault());
  view.addEventListener('pointerdown',e=>{
    if(!active||paused||e.pointerType==='touch')return;
    if(e.button===2){if(mode==='web'){view.setPointerCapture(e.pointerId);setWebHeld(true)}return}
    if(e.button!==0)return;
    pointer=e.pointerId;view.setPointerCapture(pointer);lastX=e.clientX;lastY=e.clientY;view.focus({preventScroll:true});
  });
  view.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY});
  view.addEventListener('lostpointercapture',e=>{if(pointer===e.pointerId)pointer=null});
  window.addEventListener('pointerup',e=>{if(e.button===2)setWebHeld(false)});
  const upDirection=new THREE.Vector3(0,1,0),exitDirection=new THREE.Vector3(),exitProbe=new THREE.Vector3();
  function openToOutside(pos,onFoot){
    // A point can miss all triangles while sitting inside a closed annex.
    // Beneath a roof, require a body-width exit into daylight. This also
    // admits the documented open arcades and covered campus passages.
    if(!collision.raycast(pos,upDirection,140))return true;
    // This verified through-shop turns between its two exits, so a straight
    // cardinal daylight ray cannot validate a seat in the middle of the room.
    const floor=jefesSurfaceHeight(pos.x,pos.z);
    if(floor!==null&&pos.y>=floor+EYE_HEIGHT-.03&&pos.y<jefesCeiling(jefesLocal(pos.x,pos.z)[1]))return true;
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6;exitDirection.set(Math.cos(angle),0,Math.sin(angle));
      const wall=collision.raycast(pos,exitDirection,28);
      for(const distance of [2,5,11,24]){
        if(wall&&wall.distance<distance+.33)break;
        exitProbe.copy(pos).addScaledVector(exitDirection,distance);
        if(collision.raycast(exitProbe,upDirection,140))continue;
        const x=exitProbe.x,z=exitProbe.z;
        exitProbe.copy(pos);
        const sweep=onFoot?collision.moveOnFoot:collision.move;
        sweep(exitProbe,moveDelta.copy(exitDirection).multiplyScalar(distance));
        if(Math.hypot(exitProbe.x-x,exitProbe.z-z)<.04)return true;
      }
    }
    return false;
  }
  function placePlayer(x,y,z,heading,tilt,onGround){
    clearInput();swing.reset();flight.reset();grounded.reset(onGround);
    camera.position.set(x,y,z);
    if(Number.isFinite(heading))yaw=-(heading%360)*Math.PI/180;
    if(Number.isFinite(tilt))pitch=THREE.MathUtils.clamp(tilt*Math.PI/180,-1.42,1.42);
    camera.rotation.set(pitch,yaw,0,'YXZ');lastStatus=0;dirty=true;
    const campus=shuttle.atSec?kirklandStop:house.inside?house.spot:null;
    sound.update(campus?.x??x,y,campus?.z??z,-yaw,mode,!!scene.userData.dusk);
    return [x,z];
  }
  function teleportPoint(x,z,heading,tilt,arrivalMode=mode){
    if(!Number.isFinite(x)||!Number.isFinite(z))return null;
    const onFoot=arrivalMode==='walk'||arrivalMode==='run';
    const valid=(xx,zz)=>{
      if(!navigation.open(xx,zz)||!puseyOpen(xx,zz))return false;
      probe.set(xx,standingHeight(xx,zz)+.008,zz);return collision.clear(probe,onFoot)&&openToOutside(probe,onFoot);
    };
    const [west,north,east,south]=world.meta.bounds;
    if(x<west||x>east||z<north||z>south)return null;
    if(!valid(x,z)){
      let found=false;
      for(let r=.5;r<100&&!found;r+=1)for(let j=0;j<32;j++){
        const a=j*Math.PI/16,xx=x+r*Math.cos(a),zz=z+r*Math.sin(a);
        if(valid(xx,zz)){x=xx;z=zz;found=true;break}
      }
      if(!found)return null;
    }
    castle.reset();shuttle.reset();house.reset();
    safeGround=[x,z];
    return placePlayer(x,standingHeight(x,z),z,heading,tilt,true);
  }
  function restoreView(spot){
    if(!spot||!Number.isFinite(spot.x)||!Number.isFinite(spot.z))return null;
    const {x,z,y,heading,pitch:tilt}=spot,[west,north,east,south]=world.meta.bounds;
    if(x<west+1||z<north+1||x>east-1||z>south-1)return null;
    const knownMode=modes.includes(spot.mode),onFoot=spot.mode==='walk'||spot.mode==='run';
    const minimum=puseyGround(x,z)+EYE_HEIGHT;
    // Reject unrepresentable extreme heights before they enter camera math.
    if(knownMode&&Number.isFinite(y)&&y>=minimum-.03&&Math.abs(y)<1e6){
      for(const clearance of [0,.04]){
        const eye=Math.max(minimum,y)+clearance;probe.set(x,eye,z);
        if(!collision.clear(probe,onFoot)||!openToOutside(probe,onFoot))continue;
        if(eye<=minimum+.10&&!land.open(x,z)&&spot.mode!=='fly')continue;
        castle.reset();shuttle.reset();house.reset();setMode(spot.mode);
        if(navigation.open(x,z)&&puseyOpen(x,z))safeGround=[x,z];
        return placePlayer(x,eye,z,heading,tilt,false);
      }
    }
    const fallbackMode=knownMode&&y==null?spot.mode:'walk';
    const fallback=teleportPoint(x,z,heading,tilt,fallbackMode);
    if(fallback)setMode(fallbackMode);
    return fallback;
  }
  let dirty=true,lastDraw=null,lastCompactCrowns=false;
  const lightTint=new THREE.Color();
  function lighting(twilight,night,windows){
    if(scene.userData.dusk!==windows){
      scene.userData.dusk=windows;scene.userData.setWindowDusk?.(windows);lamps.set(windows);
    }
    sky.material.uniforms.azimuth.value=Math.atan2(sunlight.x,-sunlight.z);
    sky.material.uniforms.sunHeight.value=Math.asin(sunlight.y/sunlight.length());
    sky.material.uniforms.dusk.value=twilight;sky.material.uniforms.night.value=night;
    function mix(color,day,dusk,dark){color.set(day).lerp(lightTint.set(dusk),twilight).lerp(lightTint.set(dark),night)}
    mix(ambient.color,0xddeaff,0xa6b6e1,0x99afe0);mix(ambient.groundColor,0xc7ab94,0x685755,0x514a51);
    mix(sun.color,0xffebd2,0xffb47b,0xaebce0);mix(scene.fog.color,0xbfcfdc,0x8f818e,0x414b61);
    ambient.intensity=(1.62-.90*twilight)*(1-.24*night);
    sun.intensity=(3.28-2.15*twilight)*(1-.76*night);
    dirty=true;renderer.shadowMap.needsUpdate=true;
  }
  function liveLighting(){
    const now=new Date(),minute=Math.floor(now.valueOf()/60000);if(minute===lightMinute)return;
    lightMinute=minute;const solar=cambridgeSun(now);
    const twilight=1-THREE.MathUtils.smoothstep(solar.altitude,-2,18);
    const night=1-THREE.MathUtils.smoothstep(solar.altitude,-14,-2);
    if(solar.up>0)sunlight.set(solar.east,Math.max(.13,solar.up),solar.south).normalize().multiplyScalar(250);
    else sunlight.set(-98,80,115);
    lighting(twilight,night,solar.altitude<4);
  }
  THREE.DefaultLoadingManager.onLoad=()=>{dirty=true;renderer.shadowMap.needsUpdate=true};
  function resize(){dirty=true;if(!view.clientWidth)return;renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();}
  window.addEventListener('resize',resize);
  function renderTrip(shot,t){
    const eye=shot.camera,{x,y,z}=eye.position;
    // Keep the whole bus in frame on phones without rendering the city at
    // full walking resolution while travelling the length of JFK Street.
    const ratio=Math.min(1,budget.setting(t,true).ratio);
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    if(shot.allston)shuttle.area.updateCamera(eye);
    else{
      sky.position.copy(eye.position);
      if(updateSun(x,y,z,sunlight))renderer.shadowMap.needsUpdate=true;
      scene.userData.updateCanopy?.(x,y,z,!!scene.userData.dusk,true,eye);
      scene.userData.updateRiver?.(t,eye,sky.material.uniforms,budget.peopleInterval);
    }
    timing.begin();renderCampus(shot.allston?shuttle.area.scene:scene,eye,true);timing.end(t);
  }
  function visitInterior(t,dt,forward,side,boost,area){
    const step=(mode==='run'||boost?6.6:3.1)*speed*dt*(house.inside ? .74 : 1);
    const pos=camera.position;
    area.motion.update(pos,(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*step,(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*step,dt);
    const {x,y,z}=pos;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    const moved=!lastDraw||x!==lastDraw.x||z!==lastDraw.z||y!==lastDraw.y||yaw!==lastDraw.yaw||pitch!==lastDraw.pitch;
    const quality=budget.setting(t,moved);
    if(renderer.getPixelRatio()!==quality.ratio){renderer.setPixelRatio(quality.ratio);dirty=true}
    if(t-lastStatus>180||!lastStatus){
      const anchor=house.inside?house.spot:kirklandStop;
      let current;
      if(house.inside)current=area.label(pos);
      else{
        const label=z<4?'Western Avenue':z>44?'Engineering Yard':y<0?'Lower Level':y>6&&x>96&&z>28?'Susan Wojcicki Library':
          x>101&&z<28?'East Atrium':x>95&&z>27?'SEC Café':x>57?'Main Atrium':x>32&&z>25?'Auditorium':'Learning spaces';
        if(z>4&&hint.textContent.startsWith('Enter straight'))hint.textContent='Return to the shuttle on Western Avenue · Look for the bus on the map';
        secPlan(pos,yaw,shuttle.near);
        current='SEC · '+label;
      }
      onPosition(current,['N','NE','E','SE','S','SW','W','NW'][((Math.round(-yaw/(Math.PI/4))%8)+8)%8],anchor.x,anchor.z,-yaw);
      lastStatus=t;
    }
    if(moved||dirty){
      area.updateCamera?.(camera);
      timing.begin();renderCampus(area.scene,camera,quality.compactCrowns);timing.end(t);
      lastDraw={x,y,z,yaw,pitch};dirty=false;
    }
  }
  function tick(t){
    if(!active)return;
    const elapsed=Math.max(0,(t-previous)/1000),dt=Math.min(.65,elapsed);previous=t;
    if(!paused&&!document.hidden){
      timing.frame(t);
      let forward=stickForward+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
      let side=stickSide+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
      const magnitude=Math.hypot(side,forward);if(magnitude>1){side/=magnitude;forward/=magnitude}
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*1.65*dt;
      const boost=keys.has('ShiftLeft')||keys.has('ShiftRight');
      house.update(camera.position,t,!castle.inside&&!shuttle.atSec&&!shuttle.riding&&(mode==='walk'||mode==='run'));
      if(house.inside){
        visitInterior(t,dt,forward,side,boost,house.room);
        frame=requestAnimationFrame(tick);return;
      }
      const shot=shuttle.update(camera.position,t,elapsed,!castle.inside&&(mode==='walk'||mode==='run'),camera.aspect);
      if(shot||shuttle.atSec){
        if(shot)renderTrip(shot,t);
        else visitInterior(t,dt,forward,side,boost,shuttle.area);
        frame=requestAnimationFrame(tick);return;
      }
      castle.update(camera.position,t,mode==='walk'||mode==='run');
      if(castle.inside){
        const stride=(mode==='run'||boost?4.1:2.46)*speed*dt;
        camera.position.copy(castle.room.step((-Math.sin(yaw)*forward+Math.cos(yaw)*side)*stride,(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*stride,dt));
      }else if(mode==='web')swing.update(camera.position,yaw,forward,side,dt,speed);
      else if(mode==='fly'){
        const up=stickUp+Number(keys.has('Space')||keys.has('KeyE'))-Number(keys.has('KeyQ')||keys.has('ControlLeft')||keys.has('ControlRight'));
        flight.update(camera.position,yaw,forward,side,Math.max(-1,Math.min(1,up)),boost,dt,speed);
      }else{
        const step=(mode==='run'||boost?8.4:3.1)*speed*dt;
        grounded.update(camera.position,(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*step,(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*step,dt);
      }
      let {x,z}=camera.position;
      if(!castle.inside&&camera.position.y<=EYE_HEIGHT+.1&&!land.open(x,z)&&mode!=='fly'){
        teleportPoint(...safeGround);x=camera.position.x;z=camera.position.z;
      }else if(!castle.inside&&navigation.open(x,z)&&puseyOpen(x,z))safeGround=[x,z];
      camera.rotation.set(pitch,yaw,0,'YXZ');swing.draw(camera);
      if(liveTime)liveLighting();
      if(updateSun(x,camera.position.y,z,sunlight))renderer.shadowMap.needsUpdate=true;
      sky.position.copy(camera.position);
      if(t-lastStatus>250||lastStatus===0){
        if(modeLabel&&(mode==='fly'||mode==='web'))modeLabel.textContent=modeLabels[mode]+' · '+Math.round(camera.position.y-EYE_HEIGHT)+' M';
        let best=Infinity,label='';
        for(const {place,point} of destinations){const dist=Math.hypot(x-point[0],z-point[1]);if(dist<best){best=dist;label=place.name}}
        if(best>70){
          let nearest=75**2;
          for(const road of world.roads){if(!road.name)continue;
            for(let i=1;i<road.line.length;i++){const [ax,az]=road.line[i-1],[bx,bz]=road.line[i];
              const vx=bx-ax,vz=bz-az,k=THREE.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1),0,1);
              const sq=(ax+k*vx-x)**2+(az+k*vz-z)**2;if(sq<nearest){nearest=sq;label=road.name;}}
          }
        }
        if(jefesSurfaceHeight(x,z)!==null&&camera.position.y<jefesCeiling(jefesLocal(x,z)[1]))label='El Jefe’s Taqueria';
        label=castle.label(camera.position)||label;
        sound.update(x,camera.position.y,z,-yaw,mode,!!scene.userData.dusk);
        onPosition(label,['N','NE','E','SE','S','SW','W','NW'][((Math.round(-yaw/(Math.PI/4))%8)+8)%8],x,z,-yaw);lastStatus=t;
      }
      if(castle.inside&&castle.room.scene.userData.updateCastle(x,camera.position.y,z,t,budget.peopleInterval))dirty=true;
      if(scene.userData.updateElJefesDoors?.(x,z,dt,camera.position.y))dirty=true;
      const moved=lastDraw&&(camera.position.y!==lastDraw.y||x!==lastDraw.x||z!==lastDraw.z||yaw!==lastDraw.yaw||pitch!==lastDraw.pitch);
      const quality=budget.setting(t,moved);
      if(renderer.getPixelRatio()!==quality.ratio){renderer.setPixelRatio(quality.ratio);dirty=true}
      if(lastCompactCrowns!==quality.compactCrowns){
        lastCompactCrowns=quality.compactCrowns;dirty=true;
      }
      if(updateFountain(t,x,z))dirty=true;
      if(scene.userData.updateRiver?.(t,camera,sky.material.uniforms,budget.peopleInterval))dirty=true;
      if(pedestrians.update(t,x,camera.position.y,z,showPeople,budget.peopleInterval))dirty=true;
      for(const avatar of peers.values())if(avatar.interpolate(t))dirty=true;
      if(castle.inside){
        if(dirty||!lastDraw||moved){
          timing.begin();renderCampus(castle.room.scene,castle.room.view(camera),quality.compactCrowns);timing.end(t);
          lastDraw={x,y:camera.position.y,z,yaw,pitch};dirty=false;
        }
      }else if(dirty||!lastDraw||moved){
        const renderCamera=player.getCamera(mode,t);
        scene.userData.updateCanopy?.(x,camera.position.y,z,!!scene.userData.dusk,quality.compactCrowns,renderCamera);
        scene.userData.updateHouseDetail?.(x,camera.position.y,z,compact);
        scene.userData.updateWindowDetail?.(x,camera.position.y,z);lamps.update(x,camera.position.y,z,view.clientHeight);
        scene.userData.updateYardDetail?.(renderCamera,renderer.domElement.height);
        visibleFurniture(renderCamera,quality.compactCrowns);
        timing.begin();renderCampus(scene,renderCamera,quality.compactCrowns);timing.end(t);
        lastDraw={x,y:camera.position.y,z,yaw,pitch};dirty=false;
      }
    }
    frame=requestAnimationFrame(tick);
  }
  return {
    enter(place){
      castle.reset();shuttle.reset();house.reset();
      if(!destinations.some(d=>d.place.id===place.id))destinations.push({place,point:localPoint(place)});
      const [x,z]=navigation.spawn(place);
      setMode('walk');
      const spawn=teleportPoint(x,z,place.heading,place.pitch??2.3);
      if(!spawn)throw Error('No safe starting point near '+place.name);
      previous=performance.now();paused=false;lastDraw=null;budget.resetTiming();
      sound.setActive(true);
      resize();if(!active){active=true;frame=requestAnimationFrame(tick);}
      view.focus({preventScroll:true});
    },
    sound,
    setPeers(roster){
      if(!roster.length&&!peers.size)return;
      const present=new Set(roster.map(p=>p.key));
      for(const [key,avatar] of peers)if(!present.has(key)){avatar.dispose();peers.delete(key);dirty=true}
      for(const p of roster){
        let avatar=peers.get(p.key);
        if(!avatar){avatar=createPlayer(THREE,scene,camera,collision);peers.set(p.key,avatar)}
        const style=[p.tag,p.coat,p.skin,p.hair,p.pants].join('|');
        if(avatar.style!==style){avatar.setProfile({...p,camera:'third'});avatar.style=style;dirty=true}
        if(avatar.remoteTarget(p,performance.now()))dirty=true;
      }
    },
    setPlayer(profile){
      player.setProfile(profile);dirty=true;showPeople=profile.people!==false;
      const wasLive=liveTime;liveTime=profile.liveTime===true;
      if(liveTime){if(!wasLive)lightMinute=-1;liveLighting();return}
      if(!wasLive&&scene.userData.dusk===profile.dusk)return;
      sunlight.set(-122,profile.dusk?51:143,103);lighting(profile.dusk?1:0,0,profile.dusk);
    },
    toggle(){if(active&&!paused)setMode(mode==='web'?groundMode:'web')},
    atShuttle:()=>shuttle.near||shuttle.riding||shuttle.atSec,inAllston:()=>shuttle.atSec,
    atHouse:()=>house.near||house.inside,insideHouse:()=>house.inside,
    atCastleDoor:()=>castle.near,insideCastle:()=>castle.inside,
    setMode,getMode:()=>mode,teleportPoint,restoreView,look,setWebHeld,
    setSensitivity(value){if(Number.isFinite(value))sensitivity=THREE.MathUtils.clamp(value,.3,3);return sensitivity},
    setFov(value){
      if(Number.isFinite(value)){camera.fov=THREE.MathUtils.clamp(value,45,110);camera.updateProjectionMatrix();dirty=true}
      return camera.fov;
    },
    setSpeed(multiplier){if(Number.isFinite(multiplier))speed=THREE.MathUtils.clamp(multiplier,.5,3);return speed},
    setMove(side,forward){if(!active||paused)return;stickSide=THREE.MathUtils.clamp(Number(side)||0,-1,1);stickForward=THREE.MathUtils.clamp(Number(forward)||0,-1,1)},
    setVertical(value){if(active&&!paused)stickUp=THREE.MathUtils.clamp(Number(value)||0,-1,1)},
    raycast:(origin,direction,range)=>collision.raycast(origin,direction,range),
    viewState(){if(house.inside)return {...house.spot,speed};if(shuttle.atSec||shuttle.riding)return {...kirklandStop,speed};return {x:camera.position.x,y:camera.position.y,z:camera.position.z,heading:(-yaw*180/Math.PI%360+360)%360,pitch:pitch*180/Math.PI,mode,speed}},
    pause(value){paused=value;budget.resetTiming();previous=performance.now();sound.setActive(active&&!value);clearInput();dirty=true},
    leave(){castle.reset();shuttle.reset();house.reset();swing.reset();flight.reset();active=false;sound.setActive(false);clearInput();cancelAnimationFrame(frame)},
    position(){if(house.inside)return [house.spot.x,house.spot.z];if(shuttle.atSec||shuttle.riding)return [kirklandStop.x,kirklandStop.z];return [camera.position.x,camera.position.z]}
  };
}
