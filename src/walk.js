import {createEveningLights} from './lamps.js';
import {createPlayer} from './player.js';
import {addSquareLandmarks} from './square-landmarks.js';
import {createGroundMotion,standingHeight} from './ground-motion.js';
import * as THREE from '../vendor/three.module.min.js';
import {createSwing,createFlight} from './swing.js';
import {createCampusCollision,EYE_HEIGHT} from './collision.js';
import {addBuildings} from './buildings.js';
import {addHouseUpgrades} from './house-upgrades.js';
import {addCorridorLandmarks} from './corridor-landmarks.js';
import {addClubhouses} from './club-streets.js';
import {addYardMonuments} from './yard-monuments.js';
import {addStreetscape} from './streetscape.js';
import {addEnvironment} from './environment.js';
import {localPoint,makeNavigator} from './navigation.js';
import {addPusey,puseyGround,puseyOpen} from './pusey.js';

export async function createWalk(view,world,places,onPosition,onProgress) {
  const compact=(matchMedia('(pointer: coarse)').matches&&innerWidth<850)||(navigator.deviceMemory&&navigator.deviceMemory<=4);
  if(compact){
    const assets=new URL('../assets/',import.meta.url).href;
    THREE.DefaultLoadingManager.setURLModifier(url=>{
      if(!url.startsWith(assets))return url;
      const path=url.slice(assets.length);
      if(path==='ground.jpg'||path==='environment/terrain.webp'||/^textures\/facade-street-[a-z-]+\.webp$/.test(path)){
        return assets+'compact/'+path.replace(/\.jpg$/,'.webp');
      }
      return url;
    });
  }
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(compact?1.25:1.5,window.devicePixelRatio));
  renderer.setClearColor(0xb4d5e8);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  view.replaceChildren(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(69,1,.12,2000);
  camera.rotation.order='YXZ';
  scene.fog=new THREE.FogExp2(0xbfced0,.00112);
  const ambient=new THREE.HemisphereLight(0xf4f8ff,0x899486,1.78);scene.add(ambient);
  const sun=new THREE.DirectionalLight(0xffefdb,2.1);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-118,right:118,top:118,bottom:-118,near:1,far:490});
  sun.shadow.normalBias=.045;sun.shadow.bias=-.00016;
  scene.add(sun,sun.target);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v; uniform float dusk;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(vec3(.69,.80,.82),vec3(.19,.46,.71),pow(h,.54));vec2 p=d.xz/max(.10,h)*2.;float n=.47*noise(p)+.26*noise(p*2.1)+.15*noise(p*4.2)+.08*noise(p*8.3)+.04*noise(p*17.);float cloud=smoothstep(.50,.75,n)*smoothstep(.04,.26,h);c=mix(c,vec3(.93,.93,.87),cloud*.53);vec3 evening=mix(vec3(.80,.53,.43),vec3(.092,.125,.26),pow(h,.43)); evening=mix(evening,vec3(.46,.37,.47),cloud*.42); gl_FragColor=vec4(mix(c,evening,dusk),1.);}`
  }));
  scene.add(sky);
  const materials=THREE.DefaultLoadingManager;
  const loadingBatch='campus-scene';
  let requestedAll=false;
  const ready=new Promise(resolve=>{materials.onLoad=resolve});
  materials.itemStart(loadingBatch);
  materials.onProgress=(_url,loaded,total)=>{
    if(requestedAll)onProgress('Loading architectural finishes…',75+Math.round(24*loaded/total));
  };
  try{
    onProgress('Laying out streets and paths…',37);
    await new Promise(requestAnimationFrame);
    await addEnvironment(THREE,scene,world);
    addPusey(THREE,scene);
    const landscape=new Set(scene.children);
    onProgress('Placing buildings and landmarks…',57);
    await new Promise(requestAnimationFrame);
    await Promise.all([addBuildings(THREE,scene,world),addStreetscape(THREE,scene,world)]);
    await Promise.all([addHouseUpgrades(THREE,scene,world),addYardMonuments(THREE,scene,world),addClubhouses(THREE,scene,world),addSquareLandmarks(THREE,scene,world),addCorridorLandmarks(THREE,scene,world)]);
    for(const object of scene.children)if(!landscape.has(object))object.userData.webAnchor=true;
    requestedAll=true;
  }finally{
    materials.itemEnd(loadingBatch);
  }
  await ready;
  materials.onProgress=undefined;
  const navigation=makeNavigator(world),keys=new Set();
  const section=document.querySelector('#walk'),hint=document.querySelector('#hint'),modeLabel=document.querySelector('#mode-label');
  const collision=createCampusCollision(THREE,scene,world,puseyGround);
  const player=createPlayer(THREE,scene,camera,collision),peers=new Map(),lamps=createEveningLights(THREE,scene);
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
  let active=false,paused=false,yaw=0,pitch=0,previous=0,lastStatus=0,shadowX=Infinity,shadowZ=Infinity,frame=0,pointer=null,lastX,lastY;
  const destinations=places.map(p=>({place:p,point:localPoint(p)}));
  function clearInput(){keys.clear();stickSide=stickForward=stickUp=0;swing.release()}
  function setMode(next){
    if(!modes.includes(next))return false;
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
    const shortcut={Digit1:'walk',Digit2:'run',Digit3:'fly',Digit4:'web',KeyF:mode==='web'?groundMode:'web',KeyV:mode==='fly'?groundMode:'fly'}[e.code];
    if(shortcut){e.preventDefault();if(down&&!e.repeat)setMode(shortcut);return}
    if(mode==='web'&&e.code==='Space'){e.preventDefault();if(!down||!e.repeat)setWebHeld(down);return}
    if(!movement.has(e.code))return;
    e.preventDefault();if(down)keys.add(e.code);else keys.delete(e.code);
  }
  window.addEventListener('keydown',e=>key(e,true));
  window.addEventListener('keyup',e=>key(e,false));
  window.addEventListener('blur',()=>{clearInput();pointer=null;dirty=true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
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
  function openToOutside(pos){
    // A point can miss all triangles while sitting inside a closed annex.
    // Beneath a roof, require a body-width exit into daylight. This also
    // admits the documented open arcades and covered campus passages.
    if(!collision.raycast(pos,upDirection,140))return true;
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6;exitDirection.set(Math.cos(angle),0,Math.sin(angle));
      const wall=collision.raycast(pos,exitDirection,28);
      for(const distance of [2,5,11,24]){
        if(wall&&wall.distance<distance+.33)break;
        exitProbe.copy(pos).addScaledVector(exitDirection,distance);
        if(collision.raycast(exitProbe,upDirection,140))continue;
        const x=exitProbe.x,z=exitProbe.z;
        exitProbe.copy(pos);collision.move(exitProbe,moveDelta.copy(exitDirection).multiplyScalar(distance));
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
    return [x,z];
  }
  function teleportPoint(x,z,heading,tilt){
    if(!Number.isFinite(x)||!Number.isFinite(z))return null;
    const valid=(xx,zz)=>{
      if(!navigation.open(xx,zz)||!puseyOpen(xx,zz))return false;
      probe.set(xx,standingHeight(xx,zz)+.008,zz);return collision.clear(probe)&&openToOutside(probe);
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
    safeGround=[x,z];
    return placePlayer(x,standingHeight(x,z),z,heading,tilt,true);
  }
  function restoreView(spot){
    if(!spot||!Number.isFinite(spot.x)||!Number.isFinite(spot.z))return null;
    const {x,z,y,heading,pitch:tilt}=spot,[west,north,east,south]=world.meta.bounds;
    if(x<west+1||z<north+1||x>east-1||z>south-1)return null;
    const knownMode=modes.includes(spot.mode);
    const minimum=puseyGround(x,z)+EYE_HEIGHT;
    // Reject unrepresentable extreme heights before they enter camera math.
    if(knownMode&&Number.isFinite(y)&&y>=minimum-.03&&Math.abs(y)<1e6){
      for(const clearance of [0,.04]){
        const eye=Math.max(minimum,y)+clearance;probe.set(x,eye,z);
        if(!collision.clear(probe)||!openToOutside(probe))continue;
        if(eye<=minimum+.10&&!land.open(x,z)&&spot.mode!=='fly')continue;
        setMode(spot.mode);
        if(navigation.open(x,z)&&puseyOpen(x,z))safeGround=[x,z];
        return placePlayer(x,eye,z,heading,tilt,false);
      }
    }
    const fallback=teleportPoint(x,z,heading,tilt);
    if(fallback)setMode(knownMode&&y==null?spot.mode:'walk');
    return fallback;
  }
  let dirty=true,lastDraw=null;
  THREE.DefaultLoadingManager.onLoad=()=>{dirty=true;renderer.shadowMap.needsUpdate=true};
  function resize(){dirty=true;if(!view.clientWidth)return;renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();}
  window.addEventListener('resize',resize);
  function tick(t){
    if(!active)return;
    const dt=Math.max(0,Math.min(.65,(t-previous)/1000));previous=t;
    if(!paused){
      let forward=stickForward+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
      let side=stickSide+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
      const magnitude=Math.hypot(side,forward);if(magnitude>1){side/=magnitude;forward/=magnitude}
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*1.65*dt;
      const boost=keys.has('ShiftLeft')||keys.has('ShiftRight');
      if(mode==='web')swing.update(camera.position,yaw,forward,side,dt,speed);
      else if(mode==='fly'){
        const up=stickUp+Number(keys.has('Space')||keys.has('KeyE'))-Number(keys.has('KeyQ')||keys.has('ControlLeft')||keys.has('ControlRight'));
        flight.update(camera.position,yaw,forward,side,Math.max(-1,Math.min(1,up)),boost,dt,speed);
      }else{
        const step=(mode==='run'||boost?8.4:3.1)*speed*dt;
        grounded.update(camera.position,(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*step,(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*step,dt);
      }
      let {x,z}=camera.position;
      if(camera.position.y<=EYE_HEIGHT+.1&&!land.open(x,z)&&mode!=='fly'){
        teleportPoint(...safeGround);x=camera.position.x;z=camera.position.z;
      }else if(navigation.open(x,z)&&puseyOpen(x,z))safeGround=[x,z];
      camera.rotation.set(pitch,yaw,0,'YXZ');swing.draw(camera);
      if(Math.hypot(x-shadowX,z-shadowZ)>45){
        shadowX=x;shadowZ=z;sun.target.position.set(x,0,z);sun.position.set(x-100,scene.userData.dusk?49:185,z+115);
        renderer.shadowMap.needsUpdate=true;
      }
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
        onPosition(label,['N','NE','E','SE','S','SW','W','NW'][((Math.round(-yaw/(Math.PI/4))%8)+8)%8],x,z,-yaw);lastStatus=t;
      }
      for(const avatar of peers.values())if(avatar.interpolate(t))dirty=true;
      if(dirty||!lastDraw||camera.position.y!==lastDraw.y||x!==lastDraw.x||z!==lastDraw.z||yaw!==lastDraw.yaw||pitch!==lastDraw.pitch){
        scene.userData.updateWindowDetail?.(x,camera.position.y,z);lamps.update(x,camera.position.y,z,view.clientHeight);
        renderer.render(scene,player.getCamera(mode,t));
        lastDraw={x,y:camera.position.y,z,yaw,pitch};dirty=false;
      }
    }
    frame=requestAnimationFrame(tick);
  }
  return {
    enter(place){
      if(!destinations.some(d=>d.place.id===place.id))destinations.push({place,point:localPoint(place)});
      const [x,z]=navigation.spawn(place);
      setMode('walk');
      const spawn=teleportPoint(x,z,place.heading,place.pitch??2.3);
      if(!spawn)throw Error('No safe starting point near '+place.name);
      previous=performance.now();paused=false;
      resize();if(!active){active=true;frame=requestAnimationFrame(tick);}
      view.focus({preventScroll:true});
    },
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
      player.setProfile(profile);dirty=true;
      if(scene.userData.dusk===profile.dusk)return;
      scene.userData.dusk=profile.dusk;scene.userData.setWindowDusk?.(profile.dusk);lamps.set(profile.dusk);
      const dusk=profile.dusk;sky.material.uniforms.dusk.value=dusk?1:0;
      ambient.color.set(dusk?0xa6b6e1:0xf4f8ff);ambient.groundColor.set(dusk?0x685755:0x899486);ambient.intensity=dusk?.72:1.78;
      sun.color.set(dusk?0xffb47b:0xffefdb);sun.intensity=dusk?1.06:2.1;scene.fog.color.set(dusk?0x8f818e:0xbfced0);
      shadowX=Infinity;renderer.shadowMap.needsUpdate=true;
    },
    toggle(){if(active&&!paused)setMode(mode==='web'?groundMode:'web')},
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
    viewState(){return {x:camera.position.x,y:camera.position.y,z:camera.position.z,heading:(-yaw*180/Math.PI%360+360)%360,pitch:pitch*180/Math.PI,mode,speed}},
    pause(value){paused=value;clearInput();dirty=true},
    leave(){swing.reset();flight.reset();active=false;clearInput();cancelAnimationFrame(frame)},
    position(){return [camera.position.x,camera.position.z]}
  };
}
