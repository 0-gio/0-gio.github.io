// Fixed 8 kHz input. A frame describes changes in spectral contrast, not volume.
class Fingerprinter {
 constructor(){
  this.buffer=new Float32Array(512);
  this.real=new Float32Array(512);this.imag=new Float32Array(512);
  this.rev=new Uint16Array(512);this.window=new Float32Array(512);
  this.cos=new Float32Array(256);this.sin=new Float32Array(256);
  for(let i=0;i<512;i++){
   this.rev[i]=(this.rev[i>>1]>>1)|((i&1)<<8);
   this.window[i]=.5-.5*Math.cos(i*Math.PI/256);
   if(i<256){this.cos[i]=Math.cos(i*Math.PI/256);this.sin[i]=-Math.sin(i*Math.PI/256)}
  }
  this.history=[new Float32Array(33),new Float32Array(33),new Float32Array(33)];
  this.index=0;this.fill=0;
 }
 frame(){
  const {real:r,imag:m,rev,buffer,cos,sin}=this;
  m.fill(0);
  for(let i=0;i<512;i++)r[rev[i]]=buffer[i]*this.window[i];
  for(let n=1;n<512;n*=2){
   for(let i=0;i<512;i+=2*n)for(let k=0;k<n;k++){
    const a=i+k,b=a+n,j=k*256/n;
    const u=r[b]*cos[j]-m[b]*sin[j],v=r[b]*sin[j]+m[b]*cos[j];
    r[b]=r[a]-u;m[b]=m[a]-v;r[a]+=u;m[a]+=v;
   }
  }
  const prev=this.history[this.index%3];
  let word=0,delta=0,start=7;
  for(let i=0;i<33;i++){
   const end=start+2+Math.floor(i*.25);
   let energy=1e-12;
   for(let j=start;j<end;j++)energy+=r[j]*r[j]+m[j]*m[j];
   const band=Math.log(energy);
   const change=band-prev[i];
   if(i>0)word=(word<<1)|Number(change>delta);
   prev[i]=band;delta=change;start=end;
  }
  this.index++;
  return word>>>0;
 }
 feed(samples,emit){
  for(const sample of samples){
   this.buffer[this.fill++]=sample;
   if(this.fill===512){
    emit(this.frame());this.buffer.copyWithin(0,320);this.fill=192;
   }
  }
 }
}
function bits(v){
 v-=(v>>>1)&0x55555555;
 v=(v&0x33333333)+((v>>>2)&0x33333333);
 return (((v+(v>>>4))&0x0f0f0f0f)*0x01010101)>>>24;
}
// Match a rolling 3.2 s window, ignoring adjacent offsets in the runner-up score.
function match(reference,live){
 const n=80;
 if(live.length<n+3||reference.length<n+3)return null;
 let best=Infinity,runner=Infinity,at=-1;
 for(let end=n+3;end<=reference.length;end++){
  let score=0;
  for(let j=1;j<=n;j++)score+=bits(reference[end-j]^live[live.length-j]);
  if(score<best){
   if(end-at>4)runner=best;
   at=end;best=score;
  }else if(end-at>4)runner=Math.min(runner,score);
 }
 const similarity=1-best/(32*n);
 return similarity>.573 && runner-best>32?{at,similarity}:null;
}
if(typeof module!=='undefined')module.exports={Fingerprinter,match};
