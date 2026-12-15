// Downmix and decimate in the audio thread. No sound is sent to the speakers.
class Capture extends AudioWorkletProcessor{
 constructor(){
  super();this.phase=0;this.sum=0;this.count=0;this.pos=0;this.data=new Float32Array(640);
 }
 process(inputs){
  const input=inputs[0];if(!input.length)return true;
  for(let i=0;i<input[0].length;i++){
   for(const channel of input)this.sum+=channel[i];
   this.count+=input.length;this.phase+=8000;
   if(this.phase>=sampleRate){
    this.phase-=sampleRate;this.data[this.pos++]=this.sum/this.count;
    this.sum=this.count=0;
    if(this.pos===640){this.port.postMessage({samples:this.data,time:currentTime+i/sampleRate});this.pos=0}
   }
  }
  return true;
 }
}
registerProcessor('capture',Capture);
