const $=id=>document.getElementById(id);
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const message=s=>{if($('notice').textContent!==s)$('notice').textContent=s};
const key='orbital.giorgio.fp1';
const excerpt=new Uint32Array(Uint8Array.from(atob(signature),c=>c.charCodeAt(0)).buffer);
let ref=excerpt,session=null,draw,dirty=true;
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved?.length>13000&&saved.length<14000)ref=Uint32Array.from(saved);
}catch{}
function idle(){
 $('learn').title=ref===excerpt?'Learn full track':'Full track saved';
 $('forget').hidden=ref===excerpt;
 message(ref===excerpt?'Play Giorgio by Moroder on speakers. Mic audio stays on this device.':'Play Giorgio by Moroder on speakers. Full track learned on this device.');
}
idle();
function save(words){
 ref=Uint32Array.from(words);
 idle();
 try{localStorage.setItem(key,JSON.stringify(words));message('Full fingerprint saved. Enable the mic to listen.')}
 catch{message('Storage unavailable. Full fingerprint ready for this session only.')}
}
function level(v){
 let path='';
 for(let i=0;i<50;i++){
  const h=1+Math.round(22*(v?.[100+i]||0)*Math.sin(i*Math.PI/50));
  path+='M'+3*i+' '+(27-h)+'h1.4v'+2*h+'h-1.4Z';
 }
 $('bars').setAttribute('d',path);
}
level();
function stop(reason){
 const s=session;session=null;
 if(s){
  s.stream?.getTracks().forEach(track=>track.stop());
  s.node?.disconnect();s.input?.disconnect();s.ctx?.close();
 }
 document.body.classList.remove('locked','on');$('status').textContent='';$('action').textContent='Tap to listen';wake();
 $('learn').hidden=false;$('time').textContent='';level();idle();
 if(reason)message(reason);
 dirty=true;
}
function release(s){
 s.lock=false;s.follow=false;s.candidate=null;
 document.body.classList.remove('locked');
 $('status').textContent=s.teach?'Learning':'Listening';
 if(!s.teach)$('time').textContent='';
 message(s.teach?'Keep the song playing uninterrupted.':ref===excerpt?'Listening for a 90-second passage. To learn the whole song, stop and open settings.':'Waiting for Giorgio by Moroder…');
 dirty=true;
}
function analyze(s,{samples,time}){
 if(session!==s)return;
 let power=0;
 for(const x of samples)power+=x*x;
 const rms=Math.sqrt(power/samples.length);
 s.levels.copyWithin(0,1);s.levels[149]=Math.min(1,Math.sqrt(rms)*3);level(s.levels);
 if(rms>.00045)s.sound=time;
 if(s.teach&&!s.started){
  if(rms>.006||time-s.begin>10)s.started=true;
  else return;
 }
 s.print.feed(samples,word=>s.words.push(word));
 const n=s.words.length;
 if(s.teach){
  if(rms>.00045)s.audible++;
  $('time').textContent=fmt(n/25)+' / 9:05';
  if(n>=13625){
   stop();
   if(s.confirmed&&s.audible>6000)save(s.words);
   else message('No stable match. Try again with the studio recording closer to the mic.');
   return;
  }
 }
 if(time-s.sound>.8){
  if(s.lock)release(s);
  s.candidate=null;
  return;
 }
 if(n<84||n-s.checked<10)return;
 s.checked=n;
 const library=s.teach?excerpt:ref;
 const hit=match(library,s.words);
 if(hit){
  const offset=hit.at-n;
  if(s.candidate!==null&&Math.abs(offset-s.candidate)<3){
   if(!s.confirmedAt)s.confirmedAt=n;
   if(n-s.confirmedAt>=100)s.confirmed=true;
   if(!s.lock){s.start=time;s.lock=true;document.activeElement?.blur();wake()}
   s.lock=true;s.follow=false;s.last=time;
   s.anchor=(s.teach?n:hit.at)*.04+.024;
   document.body.classList.add('locked');
   $('status').textContent=s.teach?'Learning · Synced':'Synced';
   message(s.teach?'Track recognized. Keep playing until learning finishes.':'Giorgio by Moroder detected · Following the music');
  }
  s.candidate=offset;
 }else s.candidate=null;
 if(s.lock&&time-s.last>2){
  // Outside the preview the mic can follow energy but cannot verify identity.
  if((library===excerpt&&(s.teach||s.anchor>=87))&&s.anchor+time-s.last<545){
   s.follow=true;$('status').textContent=s.teach?'Learning':'Following audio';
   message('Following the live sound beyond the reference excerpt.');
  }else release(s);
 }
}
async function start(teach=false){
 if(session)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode){
  message('Microphone access requires HTTPS and a browser with AudioWorklet.');return;
 }
 const s=session={teach,checked:0,audible:0,words:[],print:new Fingerprinter(),candidate:null,levels:new Float32Array(150),sound:-10};
 $('action').textContent='Cancel';$('learn').hidden=true;message('Allow microphone access to start listening.');
 try{
  const ctx=s.ctx=new AudioContext();
  await ctx.resume();
  if(session!==s)return;
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});
  if(session!==s){stream.getTracks().forEach(t=>t.stop());return}
  s.stream=stream;
  stream.getAudioTracks()[0].onended=()=>{if(session===s)stop('Microphone disconnected.')};

  await ctx.audioWorklet.addModule('capture.js');
  if(session!==s)return;
  s.input=ctx.createMediaStreamSource(stream);
  s.node=new AudioWorkletNode(ctx,'capture',{numberOfOutputs:0});
  s.meter=ctx.createAnalyser();s.meter.fftSize=1024;s.meter.smoothingTimeConstant=.48;
  s.spectrum=new Uint8Array(s.meter.frequencyBinCount);
  s.node.port.onmessage=e=>analyze(s,e.data);
  s.node.onprocessorerror=()=>{if(session===s)stop('Audio analysis stopped. Enable the mic to retry.')};
  s.input.connect(s.meter);s.input.connect(s.node);
  s.begin=ctx.currentTime;
  document.body.classList.add('on');release(s);
  $('action').textContent=teach?'Cancel learning':'Stop mic';
  if(teach)message('Play the studio track from the start now. Keep this page open.');
 }catch(e){
  if(session===s)stop(e.name==='NotAllowedError'?'Mic access denied. Allow microphone access in browser settings and retry.':'Could not start the mic. Check your input device and try again.');
 }
}
$('listen').onclick=()=>session?stop():start();
$('learn').onclick=()=>$('settings').showModal();
$('cancel').onclick=()=>$('settings').close();
$('teach').onclick=()=>{$('settings').close();start(true)};
$('forget').onclick=()=>{
 try{localStorage.removeItem(key)}catch{}
 ref=excerpt;$('settings').close();idle();
};
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';$('settings').close();
 $('listen').disabled=$('learn').disabled=true;
 message('Checking the local recording…');
 try{
  const ctx=new OfflineAudioContext(1,1,8000);
  const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
  if(Math.abs(buffer.duration-544.6)>10)throw Error();
  const words=[],mono=buffer.getChannelData(0);
  if(buffer.numberOfChannels>1){
   const right=buffer.getChannelData(1);
   for(let i=0;i<mono.length;i++)mono[i]=(mono[i]+right[i])*.5;
  }
  new Fingerprinter().feed(mono,w=>words.push(w));
  const votes=new Map();
  for(let i=100;i<excerpt.length;i+=100){
   const hit=match(words,excerpt.subarray(i-90,i));
   if(hit){const k=Math.round((hit.at-i)/5);votes.set(k,1+(votes.get(k)||0))}
  }
  if(Math.max(0,...votes.values())<3)throw Error();
  save(words);
 }catch{message('Could not match this file. Choose the 9:05 studio version of Giorgio by Moroder.')}
 finally{$('listen').disabled=$('learn').disabled=false}
};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{message('Fullscreen is unavailable in this browser.')}
};
addEventListener('pagehide',()=>stop());
addEventListener('resize',()=>dirty=true);
let hide;
function wake(){
 document.body.classList.add('awake');clearTimeout(hide);
 if(session?.lock)hide=setTimeout(()=>document.body.classList.remove('awake'),2750);
}
for(const name of ['pointermove','pointerdown','keydown'])addEventListener(name,wake);
addEventListener('keydown',e=>{
 if($('settings').open||e.repeat)return;
 if(e.key.toLowerCase()==='f')$('full').click();
 if(e.key==='Escape'&&session)stop();
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('listen').click()}
});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let last=0,idleTime=0,strength=0,flight=0,position=0,low=0,high=0;
const bands=new Float32Array(32);
function frame(ms){
 requestAnimationFrame(frame);
 const s=session;
 if(ms-last<(s?.lock?15:38)&&!dirty)return;
 const dt=Math.min(.12,(ms-last)/1000);last=ms;
 if(!reduced.matches)idleTime+=dt;
 if(s?.lock){
  document.querySelector('canvas').style.opacity=1;
  const t=s.anchor+Math.max(0,s.ctx.currentTime-s.last);
  if(!s.teach)$('time').textContent=(ref===excerpt?'+':'')+fmt(t);
  s.meter.getByteFrequencyData(s.spectrum);
  const band=(l,h)=>{
   let sum=0;
   for(let i=l;i<h;i++)sum+=s.spectrum[i];
   return sum/(255*(h-l));
  };
  for(let i=0;i<32;i++){const j=Math.floor(1.17**i);bands[i]=band(j,j+3)}
  const bass=band(1,5);
  s.floor=(s.floor??bass)*.94+bass*.06;
  low=Math.min(1,bass*.4+3*Math.max(0,bass-s.floor));high=band(32,140)*1.8;
  position=t;flight=Math.max(0,s.ctx.currentTime-s.start);
  strength=Math.min(1,strength+dt*.6);
 }else{
  // Return through a fade, avoiding a rapid backwards flight when the lock drops.
  if(strength>0){
   strength=Math.max(0,strength-dt*.8);
   document.querySelector('canvas').style.opacity=Math.pow(Math.abs(2*strength-1),.6);
   if(strength<.5)flight=position=0;
  }
  low*=.85;high*=.85;
  if(strength===0){flight=position=0;low=high=0}
 }
 const depart=Math.min(1,flight/3)*strength;
 shore(idleTime,reduced.matches?0:depart*depart*(3-2*depart));
 if(reduced.matches)draw(0,0,low*.32,high*.35,0,0,bands);
 else draw(position,flight,low*strength,high*strength,idleTime,strength,bands);
 dirty=false;
}
startWorld().then(d=>{draw=d;requestAnimationFrame(frame)}).catch(e=>{console.error(e);message('Enable WebGL 2 to see the world.')}).finally(()=>document.body.classList.add('ready'));
