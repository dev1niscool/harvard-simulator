// MQTT 3.1.1, clean session, QoS 0, no retained messages. The public broker
// permits community applications. It only receives ciphertext on a derived topic.
const broker = 'wss://test.mosquitto.org:8081/mqtt';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const packetLimit = 8192;
const peerId = /^[a-f0-9]{24}$/;
const signing = {name:'ECDSA',namedCurve:'P-256'};
const signature = {name:'ECDSA',hash:'SHA-256'};
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const from64 = str => Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));
export const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b=>b.toString(16).padStart(2,'0')).join('');
export const validId = id => typeof id==='string' && peerId.test(id);
export function roomInvitation(hash){
  const value = new URLSearchParams(hash.slice(1)).get('room')||'';
  return /^[\w-]{43}\.[\w-]{87}$/.test(value) ? value : null;
}
export async function roomCipher(invitation){
  const keys = !invitation && await crypto.subtle.generateKey(signing,true,['sign','verify']);
  const publicBytes = keys ? new Uint8Array(await crypto.subtle.exportKey('raw',keys.publicKey)) : from64(invitation.split('.')[1]);
  const secret = keys ? crypto.getRandomValues(new Uint8Array(32)) : from64(invitation.split('.')[0]);
  const verifyKey = keys ? keys.publicKey : await crypto.subtle.importKey('raw',publicBytes,signing,false,['verify']);
  const key = await crypto.subtle.importKey('raw',secret,{name:'AES-GCM'},false,['encrypt','decrypt']);
  const digest = await crypto.subtle.digest('SHA-256',new Uint8Array([...encoder.encode('harvardwalk-topic-v1'),...secret,...publicBytes]));
  const topic = 'harvardwalk/v1/'+b64(digest);
  return {
    invitation:invitation||b64(secret)+'.'+b64(publicBytes), topic,
    hostPeer:'hvd-'+Array.from(new Uint8Array(digest).slice(0,16),b=>b.toString(16).padStart(2,'0')).join(''),
    async seal(message){
      const data=encoder.encode(JSON.stringify(message));
      const proof=keys ? new Uint8Array(await crypto.subtle.sign(signature,keys.privateKey,data)) : new Uint8Array();
      const body=new Uint8Array([proof.length,...proof,...data]);
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,body);
      return new Uint8Array([...iv,...new Uint8Array(bytes)]);
    },
    async open(bytes){
      if(bytes.length<30||bytes.length>packetLimit)return null;
      const clear=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12)));
      const n=clear[0];if(n!==0&&n!==64)return null;
      const data=clear.subarray(n+1);
      if(n && !await crypto.subtle.verify(signature,verifyKey,clear.subarray(1,n+1),data))return null;
      return {host:n===64,value:JSON.parse(decoder.decode(data))};
    }
  };
}
function mqttString(str){
  const value=encoder.encode(str);
  return [value.length>>8,value.length&255,...value];
}
function mqttFrame(type,body){
  let length=body.length;
  const header=[type];
  do{const digit=length%128;length=Math.floor(length/128);header.push(digit+(length?128:0))}while(length);
  return new Uint8Array([...header,...body]);
}
function mqttRelay(topic,receive,changed){
  const name=mqttString(topic);
  let socket=null,retry,deadline,ping,attempt=0,closed=false,active=false;
  function connect(){
    if(closed)return;
    let ws;
    try{ws=new WebSocket(broker,'mqtt')}catch{
      retry=setTimeout(connect,Math.min(30000,1200*2**attempt++));return;
    }
    socket=ws;ws.binaryType='arraybuffer';
    let remainder=new Uint8Array(),lastPacket=Date.now(),lastPing=Date.now();
    function lost(){
      if(socket!==ws)return;
      socket=null;active=false;clearInterval(ping);clearTimeout(deadline);
      ws.onmessage=ws.onopen=ws.onclose=ws.onerror=null;
      try{ws.close()}catch{}
      if(!closed){retry=setTimeout(connect,Math.min(30000,1200*2**attempt++));changed()}
    }
    deadline=setTimeout(lost,8000);
    ping=setInterval(()=>{
      const now=Date.now();
      if(ws.readyState>1||(active&&now-lastPacket>14500)){lost();return}
      if(active&&now-lastPing>=7500){lastPing=now;ws.send(new Uint8Array([192,0]))}
    },1000);
    ws.onopen=()=>ws.send(mqttFrame(16,[0,4,77,81,84,84,4,2,0,40,...mqttString('hw'+randomId().slice(0,20))]));
    ws.onmessage=({data})=>{
      if(closed||socket!==ws||!(data instanceof ArrayBuffer))return;
      lastPacket=Date.now();
      if(data.byteLength+remainder.length>65536){ws.close();return}
      const frame=new Uint8Array(data),bytes=remainder.length?new Uint8Array([...remainder,...frame]):frame;
      remainder=new Uint8Array();
      for(let i=0;i<bytes.length;){
        const start=i,command=bytes[i++];let n=0,mul=1,b;
        do{
          if(i===bytes.length){remainder=bytes.slice(start);return}
          if(mul>2097152){ws.close();return}
          b=bytes[i++];n+=(b&127)*mul;mul*=128;
        }while(b&128);
        if(n>65536){ws.close();return}
        if(i+n>bytes.length){remainder=bytes.slice(start);return}
        const body=bytes.subarray(i,i+n);i+=n;
        if(command===32){
          if(body.length!==2||body[1]!==0){ws.close();return}
          ws.send(mqttFrame(130,[0,1,...name,0]));
        }else if(command===144&&body[2]===0){
          clearTimeout(deadline);attempt=0;active=true;changed();
        }else if(command===48&&active&&body.length>name.length&&body.length<=packetLimit+name.length&&name.every((v,j)=>body[j]===v)){
          receive(body.subarray(name.length),'relay');
        }
      }
    };
    ws.onerror=ws.onclose=lost;
  }
  connect();
  return {ready:()=>active&&socket?.readyState===1,send(bytes){if(active&&socket?.readyState===1&&socket.bufferedAmount<32768)socket.send(mqttFrame(48,[...name,...bytes]))},
    close(){closed=true;clearTimeout(retry);clearTimeout(deadline);clearInterval(ping);if(socket?.readyState===1)socket.send(new Uint8Array([224,0]));socket?.close()}};
}
let peerLoader;
function peerLibrary(){
  if(window.Peer)return Promise.resolve(window.Peer);
  if(!peerLoader)peerLoader=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=new URL('../vendor/peerjs.min.js',import.meta.url);
    script.onload=()=>resolve(window.Peer);script.onerror=()=>{peerLoader=null;reject(Error('PeerJS unavailable'))};document.head.append(script);
  });
  return peerLoader;
}
export function roomTransport(cipher,host,self,receive,changed){
  let local=null,closed=false,peer=null,signaled=false,starting=false,lastAttempt=0;
  const links=new Map();
  const relay=mqttRelay(cipher.topic,receive,changed);
  try{
    local=new BroadcastChannel(cipher.topic);
    local.onmessage=e=>{if(e.data instanceof Uint8Array&&e.data.length<=packetLimit)receive(e.data,'local')};
  }catch{}
  function attach(link){
    if(links.size>=6||links.has(link.peer)||(!host&&link.peer!==cipher.hostPeer)){link.close();return}
    links.set(link.peer,link);
    let handshake=setTimeout(()=>{if(!link.open)drop()},10000);
    function drop(){clearTimeout(handshake);if(links.get(link.peer)===link)links.delete(link.peer);try{link.close()}catch{}}
    link.on('open',()=>{clearTimeout(handshake);changed()});
    link.on('data',buffer=>{if(buffer instanceof ArrayBuffer&&buffer.byteLength<=packetLimit)receive(new Uint8Array(buffer),'peer:'+link.peer)});
    link.on('close',()=>{clearTimeout(handshake);if(links.get(link.peer)===link)links.delete(link.peer);changed()});link.on('error',drop);
  }
  async function direct(){
    if(closed||starting||Date.now()-lastAttempt<15000)return;
    if(peer&&!peer.destroyed){
      if(!host&&signaled&&!links.has(cipher.hostPeer))attach(peer.connect(cipher.hostPeer,{serialization:'raw',reliable:true}));return;
    }
    starting=true;lastAttempt=Date.now();
    try{
      const Peer=await peerLibrary();if(closed)return;
      const p=new Peer(host?cipher.hostPeer:('hvg-'+self),{secure:true,debug:0});peer=p;
      p.on('open',()=>{if(closed)return;signaled=true;changed();if(!host)attach(p.connect(cipher.hostPeer,{serialization:'raw',reliable:true}))});
      p.on('connection',link=>{if(!closed&&host)attach(link);else link.close()});
      p.on('disconnected',()=>{signaled=false;changed();if(!closed&&!p.destroyed)try{p.reconnect()}catch{}});
      p.on('error',()=>{if(!signaled){p.destroy();if(peer===p)peer=null}changed()});
    }catch{}finally{starting=false}
  }
  if(host)direct();
  return {
    ready:()=>relay.ready()||signaled,
    direct,
    routes(){return [...(local?['local']:[]),...(relay.ready()?['relay']:[]),...[...links].filter(([,v])=>v.open).map(([k])=>'peer:'+k)]},
    send(route,bytes){
      if(closed)return;
      if(route==='local')local?.postMessage(bytes);
      else if(route==='relay')relay.send(bytes);
      else {const link=links.get(route.slice(5));if(link?.open&&link.dataChannel?.bufferedAmount<32768)link.send(bytes.buffer)}
    },
    close(){closed=true;local?.close();relay.close();for(const l of links.values())l.close();links.clear();peer?.destroy()}
  };
}
