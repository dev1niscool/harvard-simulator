import * as THREE from '../vendor/three.module.min.js';
import {addBuildings} from './buildings.js';
import {addStreetscape} from './streetscape.js';
import {addEnvironment} from './environment.js';
import {localPoint,makeNavigator} from './navigation.js';
import {addPusey,puseyGround,puseyOpen} from './pusey.js';

export async function createWalk(view,world,places,onPosition,onProgress) {
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio));
  renderer.setClearColor(0xb4d5e8);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  view.replaceChildren(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(69,1,.12,2000);
  camera.rotation.order='YXZ';
  scene.fog=new THREE.FogExp2(0xbfced0,.00112);
  scene.add(new THREE.HemisphereLight(0xfff9e5,0x8a9684,1.64));
  const sun=new THREE.DirectionalLight(0xffe2b9,2.05);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-118,right:118,top:118,bottom:-118,near:1,far:490});
  sun.shadow.normalBias=.045;sun.shadow.bias=-.00016;
  scene.add(sun,sun.target);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(vec3(.69,.80,.82),vec3(.19,.46,.71),pow(h,.54));vec2 p=d.xz/max(.10,h)*2.;float n=.47*noise(p)+.26*noise(p*2.1)+.15*noise(p*4.2)+.08*noise(p*8.3)+.04*noise(p*17.);float cloud=smoothstep(.50,.75,n)*smoothstep(.04,.26,h);c=mix(c,vec3(.93,.93,.87),cloud*.53);gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(sky);
  onProgress('Laying out streets and paths…');
  await new Promise(r=>setTimeout(r,40));
  await addEnvironment(THREE,scene,world);
  addPusey(THREE,scene);
  onProgress('Placing buildings and landmarks…');
  await new Promise(r=>setTimeout(r,40));
  await Promise.all([addBuildings(THREE,scene,world),addStreetscape(THREE,scene,world)]);
  const navigation=makeNavigator(world),keys=new Set();
  let active=false,paused=false,yaw=0,pitch=0,previous=0,lastStatus=0,shadowX=Infinity,shadowZ=Infinity,frame=0,pointer=null,lastX,lastY;
  const destinations=places.map(p=>({place:p,point:localPoint(p)}));
  const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  function key(e,down){
    if(!active||paused||!movement.has(e.code))return;
    e.preventDefault();if(down)keys.add(e.code);else keys.delete(e.code);
  }
  window.addEventListener('keydown',e=>key(e,true));
  window.addEventListener('keyup',e=>key(e,false));
  window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>keys.clear());
  const look=(dx,dy)=>{yaw-=dx*.0031;pitch=THREE.MathUtils.clamp(pitch-dy*.0031,-1.42,1.42);};
  view.addEventListener('pointerdown',e=>{if(!active||paused||e.button!==0)return;pointer=e.pointerId;view.setPointerCapture(pointer);lastX=e.clientX;lastY=e.clientY;view.focus({preventScroll:true})});
  view.addEventListener('pointermove',e=>{if(!active||paused||pointer!==e.pointerId)return;look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY});
  view.addEventListener('lostpointercapture',()=>pointer=null);
  document.querySelectorAll('[data-move]').forEach(b=>{
    b.onpointerdown=e=>{if(paused)return;e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.move)};
    b.onlostpointercapture=()=>keys.delete(b.dataset.move);
  });
  let dirty=true,lastDraw=null;
  THREE.DefaultLoadingManager.onLoad=()=>{dirty=true;renderer.shadowMap.needsUpdate=true};
  function resize(){dirty=true;if(!view.clientWidth)return;renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();}
  window.addEventListener('resize',resize);
  function tick(t){
    if(!active)return;
    const dt=Math.max(0,Math.min(.65,(t-previous)/1000));previous=t;
    if(!paused){
      const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
      const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*1.65*dt;
      const step=(keys.has('ShiftLeft')||keys.has('ShiftRight')?8.4:3.1)*dt/(Math.hypot(forward,side)||1);
      const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*step,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*step;
      let {x,z}=camera.position;
      // Short collision probes preserve walking speed even when rendering slowly.
      const steps=Math.ceil(Math.hypot(dx,dz)/.22);
      for(let i=0;i<steps;i++){
        const sx=dx/steps,sz=dz/steps;
        if(sx&&navigation.open(x+sx+Math.sign(sx)*.28,z)&&puseyOpen(x+sx,z))x+=sx;
        if(sz&&navigation.open(x,z+sz+Math.sign(sz)*.28)&&puseyOpen(x,z+sz))z+=sz;
      }
      camera.position.set(x,1.76+puseyGround(x,z),z);camera.rotation.set(pitch,yaw,0,'YXZ');
      if(Math.hypot(x-shadowX,z-shadowZ)>45){
        shadowX=x;shadowZ=z;sun.target.position.set(x,0,z);sun.position.set(x-100,185,z+115);
        renderer.shadowMap.needsUpdate=true;
      }
      sky.position.copy(camera.position);
      if(t-lastStatus>250||lastStatus===0){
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
      if(dirty||!lastDraw||x!==lastDraw.x||z!==lastDraw.z||yaw!==lastDraw.yaw||pitch!==lastDraw.pitch){
        renderer.render(scene,camera);
        lastDraw={x,z,yaw,pitch};dirty=false;
      }
    }
    frame=requestAnimationFrame(tick);
  }
  return {
    enter(place){
      const [x,z]=navigation.spawn(place);
      camera.position.set(x,1.76+puseyGround(x,z),z);yaw=-place.heading*Math.PI/180;pitch=(place.pitch??2.3)*Math.PI/180;lastStatus=0;
      camera.rotation.set(pitch,yaw,0,'YXZ');keys.clear();previous=performance.now();paused=false;
      resize();if(!active){active=true;frame=requestAnimationFrame(tick);}
      view.focus({preventScroll:true});
    },
    pause(value){paused=value;keys.clear()},
    leave(){active=false;keys.clear();cancelAnimationFrame(frame)},
    position(){return [camera.position.x,camera.position.z]}
  };
}
