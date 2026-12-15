const $=id=>document.getElementById(id);
const title=document.querySelector('h1'),initial=title.innerHTML;
let source='spotify',running=false,position=0,stamp=0,duration=565,controller,api,loading=false;
let audio=new Audio(),context,meter,bins,url,waiting,draw,requested=false;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function status(msg){$('notice').textContent=msg}
function state(play){
 running=play;
 $('action').textContent=play?'Pause':source==='spotify'?'Play track':'Play';
 $('icon').setAttribute('d',play?'M3 1H7V15H3ZM10 1H14V15H10Z':'M3 1L15 8 3 15Z');
}
function clock(){
 if(source!=='spotify')return audio.currentTime;
 return Math.min(duration,position+(running?(performance.now()-stamp)*.001:0));
}
function changeLength(seconds){
 duration=seconds;$('end').textContent=fmt(seconds);$('seek').max=seconds;
}
function scrub(t){
 if(source==='spotify'){
  position=t;stamp=performance.now();controller?.seek(t);
 }else audio.currentTime=t;
}
$('seek').oninput=e=>scrub(+e.target.value);
let path='';
for(let i=0;i<300;i++){
 const h=2+Math.floor((4+9*Math.sin(i*.106)**2+5*Math.sin(i*.37)**2)*(Math.sin(i*143.77)*.42+.58));
 path+='M'+(4*i)+' '+(26-h)+'h2v'+(h*2)+'h-2Z';
}
$('bars').setAttribute('d',path);
function update(){
 const t=clock();
 $('now').textContent=fmt(t);$('seek').value=t;
 for(const id of ['so','eo'])$(id).setAttribute('offset',t/duration);
}
function unavailable(){
 if(source==='spotify'&&!running)status('Spotify unavailable. Load a local audio file or try the synth demo.');
}
function attach(){
 if(source!=='spotify'||controller||!requested)return;
 const box=document.createElement('div');$('player').replaceChildren(box);
 api.createController(box,{uri:'spotify:track:0oks4FnzhNp5QPTZtoet7c',width:'100%',height:80},c=>{
  if(source!=='spotify'||!requested){c.destroy();return}
  controller=c;
  document.body.classList.add('streaming');
  c.addListener('ready',()=>{
   if(c!==controller)return;
   clearTimeout(waiting);
   status('Press play in Spotify if needed. Playback may be a preview.');
   c.play();
  });
  c.addListener('playback_update',({data:d})=>{
   if(c!==controller||source!=='spotify')return;
   if(d.duration>0)changeLength(d.duration/1000);
   position=d.position/1000||0;stamp=performance.now();
   state(!d.isPaused&&!d.isBuffering);
   if(running){clearTimeout(waiting);status(duration<100?'Spotify preview · Load audio for a full local track.':'')}
   else if(d.isBuffering)status('Buffering…');
  });
 });
}
window.onSpotifyIframeApiReady=instance=>{api=instance;attach()};
function stream(){
 if(controller){if(running)controller.pause();else controller.resume();return}
 if(requested)return;
 requested=true;status('Connecting to Spotify…');
 waiting=setTimeout(()=>{if(!controller)requested=false;unavailable()},12000);
 if(api){attach();return}
 if(loading)return;
 loading=true;
 const script=document.createElement('script');
 script.src='https://open.spotify.com/embed/iframe-api/v1';
 script.onerror=()=>{loading=requested=false;clearTimeout(waiting);unavailable()};
 document.head.append(script);
}
function reset(){
 requested=false;clearTimeout(waiting);
 if(controller){const old=controller;controller=null;old.destroy()}
 $('player').replaceChildren();audio.pause();audio.removeAttribute('src');audio.load();
 if(url){URL.revokeObjectURL(url);url=null}
 document.body.className='';status('');position=0;state(false);
}
function toggle(){
 if(source==='spotify'){stream();return}
 if(!audio.paused){audio.pause();return}
 context.resume();
 audio.play().catch(e=>{if(e.name!=='AbortError')status('Could not play this file. Try MP3 or WAV.')});
}
$('listen').onclick=toggle;
$('track').onclick=()=>{
 reset();source='spotify';state(false);changeLength(565);title.innerHTML=initial;$('artist').textContent='Daft Punk';
};
audio.onplaying=()=>{state(true);status('')};
audio.onpause=()=>{if(source!=='spotify')state(false)};
audio.onloadedmetadata=()=>{if(isFinite(audio.duration))changeLength(audio.duration)};
function local(blob,name,demo=false){
 reset();
 if(!context){
  context=new AudioContext();meter=context.createAnalyser();meter.fftSize=1024;
  bins=new Uint8Array(meter.frequencyBinCount);
  context.createMediaElementSource(audio).connect(meter).connect(context.destination);
 }
 source=demo?'demo':'file';
 document.body.className='loaded'+(demo?'':' local');
 $('artist').textContent=demo?'Orbital · Synth demo':'Local audio';
 if(demo)title.innerHTML='Solar<br><i>Transit</i>';else title.textContent=name;
 url=URL.createObjectURL(blob);audio.src=url;toggle();
}
$('file').onchange=e=>{
 const file=e.target.files[0];if(file)local(file,file.name.replace(/\.[^.]+$/,''));e.target.value='';
};
// Original, 120 BPM instrumental. Render to PCM once for sample-accurate seeking.
function synth(){
 const sr=24000,n=sr*64,b=new ArrayBuffer(44+n*2),v=new DataView(b);
 const str=(i,s)=>[...s].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)));
 const u=(i,x)=>v.setUint32(i,x,true),short=(i,x)=>v.setInt16(i,x,true);
 str(0,'RIFF');u(4,36+n*2);str(8,'WAVEfmt ');u(16,16);short(20,1);short(22,1);
 u(24,sr);u(28,sr*2);short(32,2);short(34,16);str(36,'data');u(40,n*2);
 const {sin,exp,PI}=Math,tau=PI*2;
 const chords=[[0,3,7,10],[-5,0,3,7],[-2,2,5,9],[-7,-2,2,5]];
 const hz=m=>55*2**(m/12)*tau;
 const delay=new Float32Array(n);
 for(let i=0;i<n;i++){
  const t=i/sr,beat=t%.5,k=Math.floor(t*8),s=t%.125;
  const c=chords[Math.floor(t/4)%4],root=hz(c[0]),ar=hz(c[[0,2,1,3,2,1,2,3][k%8]]+24+(k%16===12?12:0));
  const lead=(sin(ar*s+.46*sin(ar*2*s))+sin(ar*1.004*s))*.082*exp(-s*19)*Math.min(1,s*320,(.125-s)*300);
  delay[i]=lead+(i>=9000?delay[i-9000]*.43:0);
  const a=t%.25;
  const bass=.2*(sin(root*a)+.3*sin(2*root*a))*exp(-a*7)*Math.min(1,a*180,(.25-a)*170);
  const pad=.06*(sin(hz(c[1])*4*t)+sin(hz(c[2])*4.01*t)+sin(hz(c[3])*4*t))*Math.min(1,(t%4)*2,(4-t%4)*2);
  const kick=.45*sin(tau*(49*beat+2.34*(1-exp(-beat*48))))*exp(-beat*12);
  const hat=(Math.random()-.5)*.16*exp(-a*56)*(beat>.25?1:.25);
  short(44+2*i,31000*Math.tanh((kick+bass+pad+delay[i]+hat)*Math.min(1,t*3,64-t)));
 }
 return new Blob([b],{type:'audio/wav'});
}
$('demo').onclick=()=>local(synth(),'',true);
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{status('Fullscreen is unavailable in this browser.')}
};
addEventListener('keydown',e=>{
 if(e.target.matches('button,input'))return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')scrub(Math.max(0,Math.min(duration,clock()+(e.key==='ArrowRight'?5:-5))));
});
let last=0,idle=0;
function frame(ms){
 requestAnimationFrame(frame);
 if(ms-last<16)return;
 if(!running&&source==='spotify'&&!requested&&position===0)idle+=Math.min(.1,(ms-last)/1000);
 last=ms;update();
 let low=0,high=0;
 if(meter&&source!=='spotify'&&running){
  meter.getByteFrequencyData(bins);
  for(let i=1;i<6;i++)low+=bins[i]/1275;
  for(let i=80;i<180;i++)high+=bins[i]/12750;
 }
 draw?.(clock(),idle,low,high,source==='demo'?1:(source==='spotify'&&duration<100?2:0));
}
startWorld().then(d=>draw=d).catch(e=>{console.error(e);status('Enable WebGL 2 to see the animated world.')});
requestAnimationFrame(frame);
