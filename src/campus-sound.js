import {inside,localPoint} from './navigation.js';

const towerSounds = [
  {id:'memorial', name:'Memorial Church bell', file:'memorial-bell', x:74.731, y:35, z:-421.567, inner:35, outer:365},
  {id:'lowell', name:'Lowell House bells', file:'lowell-peal', x:-100.588, y:31, z:-14.311, inner:32, outer:300}
];

function recorded(file,lon,lat,inner,outer,level) {
  const [x,z] = localPoint({lon,lat});
  return {id:file,file,x,y:3,z,inner,outer,level};
}

const square = recorded('harvard-square',-71.1191046238,42.373486418,22,132,.74);
const wildlife = [
  recorded('yard-robin',-71.1170572486,42.3742073042,18,95,.50),
  recorded('blue-jay',-71.1107894923,42.3748516361,13,73,.42),
  recorded('killdeer',-71.12766137,42.36488352,22,90,.42),
  {...recorded('snowy-tree-cricket',-71.1181571776,42.3706636139,12,80,.40),night:true}
];
const cambridgeClock = new Intl.DateTimeFormat('en-US',{
  timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
});
const settingKey = 'harvard-campus-sound';
const audioDirectory = new URL('../assets/sound/',import.meta.url);

export function audibleGain(distance,near,far) {
  const t = Math.max(0,Math.min(1,(distance-near)/(far-near)));
  return 1-t*t*(3-2*t);
}
export function stereoPan(dx,dz,heading) {
  const length = Math.hypot(dx,dz);
  return length ? (dx*Math.cos(heading)+dz*Math.sin(heading))/length : 0;
}
export function nearbyBell(x,y,z) {
  let closest = null, distance = 215;
  for(const tower of towerSounds) {
    const separation = Math.hypot(x-tower.x,y-tower.y,z-tower.z);
    if(separation<distance) {closest=tower;distance=separation}
  }
  return closest;
}
export function scheduledBell(date) {
  const {weekday,hour,minute,second} = Object.fromEntries(cambridgeClock.formatToParts(date).map(p=>[p.type,p.value]));
  if(Number(minute)!==0 || Number(second)>5) return null;
  if(weekday==='Sun' && Number(hour)===13) return 'lowell';
  if(weekday!=='Sat' && weekday!=='Sun' && Number(hour)>=9 && Number(hour)<=16) return 'memorial';
  return null;
}

function closestOnLines(lines,x,z) {
  let best = Infinity, px = 0, pz = 0;
  for(const line of lines) for(let i=1;i<line.length;i++) {
    const [ax,az]=line[i-1],[bx,bz]=line[i];
    const dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
    const cx=ax+t*dx,cz=az+t*dz,d=(cx-x)**2+(cz-z)**2;
    if(d<best) {best=d;px=cx;pz=cz}
  }
  return {x:px,y:0,z:pz};
}

// Footfalls sample the same municipal sidewalk polygons as the renderer.
function surfaceLookup(surfaces) {
  const cells=new Map(),cell=42;
  for(const surface of surfaces) {
    if(!surface.ring.length) continue;
    const xs=surface.ring.map(point=>point[0]),zs=surface.ring.map(point=>point[1]);
    for(let x=Math.floor(Math.min(...xs)/cell);x<=Math.floor(Math.max(...xs)/cell);x++) {
      for(let z=Math.floor(Math.min(...zs)/cell);z<=Math.floor(Math.max(...zs)/cell);z++) {
        const key=x+','+z;
        if(!cells.has(key)) cells.set(key,[]);
        cells.get(key).push(surface);
      }
    }
  }
  return (x,z)=>{
    const items=cells.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[];
    for(const s of items) if(inside(x,z,s.ring)) {
      if(s.material==='soil') return 'earth';
      if(s.material==='brick' || s.material==='gravel') return s.material;
      return 'stone';
    }
    return 'earth';
  };
}

export function createCampusSound(world) {
  const water=world.water;
  const drives=world.roads.filter(r=>r.name==='Memorial Dr').map(r=>r.line);
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  const buffers=new Map(),channels=new Map(),loops=new Map(),voices=new Set(),nextCall=new Map();
  let ctx,master,enabled=false,active=false,pose,lookup,steps=0,lastStep=-10,minuteSeen=-1,pendingBell;
  let generation=0,audioAction=0;
  try{enabled=!!Context && localStorage.getItem(settingKey)==='on'}catch{}
  const audible=()=>enabled && active && !document.hidden;
  function ensureContext() {
    if(ctx || !Context) return;
    ctx=new Context();
    master=ctx.createGain();master.gain.value=.82;master.connect(ctx.destination);
  }
  function sync(gesture=false) {
    const revision=++audioAction,first=!ctx;
    if(enabled && (active || gesture)) {
      try{ensureContext()}catch{enabled=false;return}
    }
    if(!ctx)return;
    if(audible()) {
      // Enqueue resume even if an older suspend request has not settled yet.
      ctx.resume().then(()=>{
        if(revision===audioAction && audible())playPendingBell();
      }).catch(()=>{});
    } else if(first && enabled && gesture) {
      ctx.resume().then(()=>{
        if(revision===audioAction && !audible())ctx.suspend().catch(()=>{});
      }).catch(()=>{});
    } else {
      ctx.suspend().catch(()=>{});
    }
  }
  function silence() {
    generation++;
    for(const node of voices) {try{node.stop()}catch{}}
    loops.clear();
    steps=0;
    nextCall.clear();
  }
  function enable(value) {
    enabled=!!Context && !!value;
    if(!enabled){pendingBell=null;silence()}
    sync(true);
    try{localStorage.setItem(settingKey,enabled?'on':'off')}catch{}
    return enabled;
  }
  function setActive(value) {
    if(active!==value) {
      active=value;
      if(!active) silence();
      sync();
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();sync()});
  // A returning iOS visitor may need one interaction after the async scene load.
  const unlock=()=>{if(audible() && ctx?.state!=='running')sync(true)};
  document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
  document.addEventListener('keydown',unlock,{capture:true});

  function channel(id) {
    let bus=channels.get(id);
    if(bus) return bus;
    const volume=ctx.createGain(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner?.();
    filter.type='lowpass';filter.Q.value=.45;filter.frequency.value=12500;
    volume.gain.value=0;filter.connect(volume);
    if(pan){volume.connect(pan);pan.connect(master)}else volume.connect(master);
    bus={input:filter,volume:volume.gain,pan:pan?.pan,cutoff:filter.frequency};channels.set(id,bus);
    return bus;
  }
  function place(source) {
    const dx=source.x-pose.x,dz=source.z-pose.z;
    const gain=audibleGain(Math.hypot(dx,source.y-pose.y,dz),source.inner,source.outer);
    if(gain===0 && !channels.has(source.id)) return 0;
    const bus=channel(source.id),now=ctx.currentTime;
    bus.volume.setTargetAtTime(gain*(source.level??.84),now,.13);
    bus.cutoff.setTargetAtTime(1250+gain*11500,now,.16);
    bus.pan?.setTargetAtTime(stereoPan(dx,dz,pose.heading)*.80,now,.14);
    return gain;
  }
  function buffer(name) {
    if(!buffers.has(name)) buffers.set(name,fetch(new URL(name+'.mp3',audioDirectory))
      .then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer()})
      .then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null));
    return buffers.get(name);
  }
  async function play(name,bus,loopRequest=null,rate=1) {
    const token=generation,clip=await buffer(name);
    if(!clip || token!==generation || !audible() || ctx.state!=='running' || (loopRequest && loopRequest!==loops.get(name))) {
      if(loopRequest && loopRequest===loops.get(name))loops.delete(name);
      return;
    }
    const node=ctx.createBufferSource();
    node.buffer=clip;node.loop=!!loopRequest;node.playbackRate.value=rate;node.connect(bus.input);
    voices.add(node);
    if(loopRequest)loopRequest.node=node;
    node.onended=()=>{voices.delete(node);node.disconnect()};
    node.start(0,loopRequest?ctx.currentTime%clip.duration:0);
  }
  function playPendingBell() {
    if(!pendingBell || !pose || !audible() || ctx?.state!=='running')return;
    const bell=pendingBell;pendingBell=null;
    if(place(bell)>0) play(bell.file,channel(bell.id));
  }
  function loop(source) {
    const gain=place(source),file=source.file;
    if(gain>.002 && !loops.has(file)) {
      const request={node:null};loops.set(file,request);play(file,channel(source.id),request);
    }
    if(gain===0 && loops.has(file)) {loops.get(file).node?.stop();loops.delete(file)}
  }
  function update(x,y,z,heading,mode,dusk) {
    const previous=pose;
    pose={x,y,z,heading};
    if(!audible() || ctx?.state!=='running')return;

    loop(square);
    loop({...closestOnLines(water,x,z),id:'river',file:'river-lap',inner:3,outer:28,level:.29});
    loop({...closestOnLines(drives,x,z),id:'drive',file:'memorial-drive',inner:7,outer:70,level:.38});
    const t=ctx.currentTime;
    for(const bird of wildlife) {
      const gain=place(bird);
      if(!gain || !!bird.night!==dusk) {
        nextCall.delete(bird.id);
        if(gain)channel(bird.id).volume.setTargetAtTime(0,t,.14);
        continue;
      }
      if(!nextCall.has(bird.id))nextCall.set(bird.id,t+1.25+Math.random()*1.75);
      if(t>=nextCall.get(bird.id)) {
        play(bird.file,channel(bird.id));
        nextCall.set(bird.id,t+(bird.night?12:19)+Math.random()*(bird.night?12:22));
      }
    }
    const now=Date.now(),minute=Math.floor(now/60000);
    if(minute!==minuteSeen) {
      minuteSeen=minute;
      const id=scheduledBell(new Date(now));
      if(id && !dusk)pendingBell=towerSounds.find(b=>b.id===id);
    }
    for(const tower of towerSounds)place(tower);
    playPendingBell();
    if(!previous || (mode!=='walk' && mode!=='run')){steps=0;return}
    const traveled=Math.hypot(x-previous.x,z-previous.z);
    if(traveled<.025 || traveled>9){steps=0;return}
    steps+=traveled;
    if(steps<(mode==='run'?2.1:1.25) || t-lastStep<.26)return;
    steps=0;lastStep=t;lookup??=surfaceLookup(world.surfaces);
    const bus=channel('feet');
    bus.volume.value=.34;
    if(bus.pan)bus.pan.value=Math.random()*.14-.07;
    play('step-'+lookup(x,z),bus,null,.92+Math.random()*.13);
  }
  return {
    get enabled(){return enabled},
    get available(){return !!Context},
    nearby:()=>pose&&nearbyBell(pose.x,pose.y,pose.z),
    listen(){
      const bell=pose&&nearbyBell(pose.x,pose.y,pose.z);
      if(!bell || !enable(true))return false;
      pendingBell=bell;
      // Fetch during the gesture; the resuming audio context can start immediately.
      buffer(bell.file);
      playPendingBell();
      return true;
    },
    enable,setActive,update
  };
}
