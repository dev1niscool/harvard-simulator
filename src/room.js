import {cleanProfile} from './preferences.js';
import {randomId,roomCipher,roomInvitation,roomTransport,validId} from './room-transport.js';

const guestLimit=6;
const heartbeat=4500;
const expiry=18000;
const relayInterval=320;
const priority=route=>route==='local'?3:route?.startsWith('peer:')?2:1;
const round=v=>Math.round(v*100)/100;
function cleanPose(v){
  if(!v||![v.x,v.y,v.z,v.heading].every(Number.isFinite)||Math.abs(v.x)>2000||Math.abs(v.z)>2500||v.y< -30||v.y>350)return null;
  const {tag,coat,hair,pants,skin}=cleanProfile(v);
  return {x:round(v.x),y:round(v.y),z:round(v.z),heading:round(v.heading%360),mode:['fly','web','walk','run'].includes(v.mode)?v.mode:'walk',tag,coat,hair,pants,skin};
}
export function createRoom(readPosition,readProfile,display,tour=false){
  const invitation=roomInvitation(location.hash);
  let session=null,panelBody=null,play=null,status='';
  function say(msg){status=msg;if(panelBody?.querySelector('#room-status'))render()}
  function snapshot(){const p=readPosition();return p&&cleanPose({...readProfile(),...p})}
  function displayGuests(s){
    display([...s.members].filter(([,guest])=>guest.pose).map(([key,guest])=>({key,...guest.pose})));
  }
  function roster(s){
    const world=[...s.members].filter(([,v])=>v.pose).map(([key,v])=>({key,...v.pose}));
    const me=snapshot();if(me)world.push({key:s.self,...me});
    return {type:'state',guests:[...s.members.keys()],world};
  }
  function transmit(s,data,routes){
    if(!s.net||!routes.length)return Promise.resolve();
    const packet={...data,from:s.self,sequence:++s.sequence,time:Date.now()};
    return s.cipher.seal(packet).then(bytes=>{for(const route of routes)s.net.send(route,bytes)}).catch(()=>{});
  }
  function tick(s,force=false){
    if(session!==s||!s.net)return;
    const now=Date.now();
    if(s.host){
      if(!s.net.ready())s.net.direct();
      let removed=false;
      for(const [id,guest] of s.members)if(now-guest.seen>expiry){s.members.delete(id);removed=true}
      if(removed){displayGuests(s);say('')}
      if(!s.members.size)return;
      const world=roster(s),text=JSON.stringify(world);
      if(force||((text!==s.lastPose||now-s.lastSent>=heartbeat)&&now-s.lastSent>=relayInterval)){
        s.lastSent=now;s.lastPose=text;transmit(s,world,[...new Set([...s.members.values()].map(g=>g.route))]);
      }
    }else{
      const age=now-s.started;
      if((!s.connected&&age>4500)||(s.connected&&now-s.seen>8000))s.net.direct();
      if((!s.connected&&age>28000)||(s.connected&&now-s.seen>expiry)){leave('The host is unavailable. Ask for a new invitation or try again.');return}
      const current=snapshot(),text=JSON.stringify(current);
      const routes=s.net.routes();
      if(!routes.length)return;
      const refresh=!s.connected||now-s.seen>8000||!routes.includes(s.route);
      if(force||(refresh?now-s.lastSent>=1100:((text!==s.lastPose||now-s.lastSent>=heartbeat)&&now-s.lastSent>=relayInterval))){
        s.lastSent=now;s.lastPose=text;
        transmit(s,{type:'pose',pose:current},refresh?routes:[s.route]);
      }
    }
  }
  function leave(message=''){
    const s=session;session=null;
    if(s){
      clearInterval(s.ticker);clearTimeout(s.localDeadline);
      if(s.net){const routes=s.host?[...new Set([...s.members.values()].map(g=>g.route))]:s.net.routes();
        transmit(s,{type:'bye'},routes).finally(()=>s.net.close())}
    }
    display([]);say(message);
  }
  async function connect(host){
    leave();
    const s={host,self:randomId(),members:new Map(),busy:true,started:Date.now(),connected:false,seen:0,
      sequence:0,lastHostSequence:0,lastPose:'',lastSent:0,incoming:0};
    session=s;say(host?'Opening your room…':'Connecting to the host…');
    try{
      s.cipher=await roomCipher(host?null:invitation);if(session!==s)return;
      function transportChanged(){
        if(session!==s||!s.net)return;
        if(host&&s.net.ready()&&(s.busy||status.startsWith('Remote transport is unavailable'))){s.busy=false;say('')}
        tick(s,true);
      }
      async function receive(bytes,route){
        if(session!==s||s.incoming>=12)return;
        s.incoming++;
        try{
          const decoded=await s.cipher.open(bytes);
          if(!decoded||session!==s||decoded.host===host)return;
          const m=decoded.value,now=Date.now();
          if(!m||m.from===s.self||!validId(m.from)||!Number.isSafeInteger(m.sequence)||m.sequence<1||!Number.isFinite(m.time)||Math.abs(now-m.time)>120000)return;
          if(host){
            let guest=s.members.get(m.from);
            if(m.type==='bye'){
              if(guest&&m.sequence>guest.sequence){s.members.delete(m.from);say('');displayGuests(s);tick(s,true)}
              return;
            }
            if(m.type!=='pose')return;
            if(!guest){
              if(s.members.size>=guestLimit){transmit(s,{type:'full',to:m.from},[route]);return}
              guest={route,seen:now,sequence:0,pose:null};s.members.set(m.from,guest);say('');
            }
            // One message may arrive through two transports during discovery.
            if(m.sequence<guest.sequence)return;
            const better=priority(route)>priority(guest.route);
            if(m.sequence===guest.sequence&&!better)return;
            if(better||m.sequence>guest.sequence)guest.route=route;
            const first=!guest.sequence;guest.seen=now;guest.sequence=m.sequence;guest.pose=cleanPose(m.pose);displayGuests(s);
            if(first||better)tick(s,true);
          }else{
            if(m.sequence<s.lastHostSequence)return;
            if(m.type==='full'&&m.to===s.self){leave('This room has six guests. Please try again later.');return}
            if(m.type==='bye'){leave('The host left the room.');return}
            if(m.type!=='state'||!Array.isArray(m.guests)||m.guests.length>guestLimit||!m.guests.includes(s.self)||!Array.isArray(m.world)||m.world.length>guestLimit+1)return;
            if(m.sequence<s.lastHostSequence||(m.sequence===s.lastHostSequence&&priority(route)<=priority(s.route)))return;
            const first=!s.connected;
            s.lastHostSequence=m.sequence;s.connected=true;s.busy=false;s.seen=now;s.route=route;
            const users=[];
            for(const value of m.world){const pose=cleanPose(value);if(pose&&validId(value.key)&&value.key!==s.self)users.push({key:value.key,...pose})}
            display(users);if(first)say('');
          }
        }catch{}finally{s.incoming--}
      }
      s.net=roomTransport(s.cipher,host,s.self,receive,transportChanged);
      s.ticker=setInterval(()=>tick(s),150);
      // Local tabs can still meet while a network does not permit either remote transport.
      if(host)s.localDeadline=setTimeout(()=>{if(session===s&&s.busy){s.busy=false;say('Remote transport is unavailable. You can try this link in another tab.')}},9000);
      transportChanged();
    }catch{if(session===s)leave('Could not open the room. Try again in a secure browser tab.')}
  }
  function render(){
    const body=panelBody;if(!body)return;
    body.innerHTML='<p>Creating or joining shares your tag, outfit and in-game position with up to six guests and the host. Anyone with the invitation can join. Rooms use an encrypted community relay or a direct connection while the host is here.</p><div id="room-status" role="status"></div><div class="option-row" id="room-actions"></div>';
    const state=body.querySelector('#room-status'),actions=body.querySelector('#room-actions'),s=session;
    state.textContent=status||(!s?'':s.host?`${s.members.size} guest${s.members.size===1?'':'s'} connected`:'Connected to the host');
    const button=(text,action)=>{const b=document.createElement('button');b.textContent=text;b.onclick=action;actions.append(b)};
    if(s){
      if(!s.busy&&s.host){
        const url=new URL(location.pathname,location.origin),fragment=new URLSearchParams({room:s.cipher.invitation});
        const position=readPosition();if(position)fragment.set('spot',[position.x,position.z,position.heading,position.pitch].map((n,i)=>n.toFixed(tour&&i<2?6:1)).join(','));
        if(tour)url.searchParams.set('tour','freewalk');
        url.hash=fragment;
        const link=document.createElement('input');link.className='room-link';link.readOnly=true;link.setAttribute('aria-label','Room invitation link');link.value=url.href;state.after(link);
        button('Copy invitation',async()=>{try{await navigator.clipboard.writeText(link.value);state.textContent='Invitation copied.'}catch{link.select()}});
      }
      if(!s.busy&&play)button('Enter campus',play);
      button(s.busy?'Cancel':'Leave room',()=>leave('You left the room.'));
    }else{if(invitation)button('Join invited room',()=>connect(false));button('Create a room',()=>connect(true))}
  }
  window.addEventListener('pagehide',()=>leave());
  return {invitation,leave,panel(node,go){panelBody=node;play=go;render()}};
}
