// Freestanding C++17. The mesh loops in depth so all camera positions are seekable.
extern "C" float sinf(float);
struct Vec { float x,y,z; };
constexpr int W=256,D=256;
static Vec vertices[(W+1)*(D+1)];
static unsigned indices[W*D*6];
static float state[10];
float mix(float a,float b,float t){return a+(b-a)*t;}
float ease(float t){return t*t*(3-2*t);}
float hash(int x,int y){
 unsigned v=(unsigned(x)*789221u+unsigned(y)*237973u)*0x9e3779b9u;
 v=(v^(v>>16))*0x21f0aaad; v=(v^(v>>15))*0x735a2d97;
 return float(v^(v>>15))/4294967296.f;
}
float noise(float x,float z,int period){
 int i=__builtin_floorf(x),j=int(z),k=(j+1)%period;
 float u=ease(x-i),v=ease(z-j);j%=period;
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,k),hash(i+1,k),u),v);
}
extern "C" Vec* terrain(){
 unsigned n=0;
 for(int j=0;j<=D;j++) for(int i=0;i<=W;i++){
  int id=j*(W+1)+i;
  float x=(i-W/2)*.75f,z=j*.5f;
  float coast=5+9*noise(17,z/16,8);
  float a=__builtin_fabsf(x+3*sinf(z*.09817477f))-coast;
  float h=-1.9f;
  for(int s=1;s<=32;s*=2) h+=(noise(x*s/19,z*s/32,4*s)-.37f)*14/s;
  vertices[id]={x,__builtin_fminf(a*.52f+h*.42f,h+__builtin_fabsf(x)*.15f),z};
  if(i<W&&j<D){
   for(int t=0;t<6;t++) indices[n++]=id+(t==0?0:t==1||t==3?1:t==5?W+2:W+1);
  }
 }
 return vertices;
}
extern "C" unsigned* faces(){return indices;}
extern "C" int count(){return W*D*6;}
extern "C" int size(){return sizeof vertices;}
float ramp(float v){return ease(__builtin_fmaxf(0,__builtin_fminf(1,v)));}
extern "C" float* scene(float t,float idle,float bass,float treble,float pointerX,float pointerY,float mode){
 // Smooth travel between sections of the studio recording. Integrate speed analytically.
 float beats=(t-(mode?0:112.0f))*(mode==1?2.f:113.f/60.f);
 float pulse=__builtin_exp2f(-8*(beats-__builtin_floorf(beats)));
 float drive=mode?1:ramp((t-105)/10)*(1-.9f*ramp((t-308)/12)+.9f*ramp((t-338)/30))*(1-ramp((t-537)/22));
 float time=t+idle*.08f;
 state[0]=1.7f*sinf(time*.127f)+pointerX*.9f;
 state[1]=3.4f+1.25f*sinf(time*.09f)+pointerY*.65f+4*ramp((t-380)/60);
 state[2]=t*1.2f+1.25f*__builtin_fmaxf(t-110,0)+.9f*__builtin_fmaxf(t-360,0);
 state[3]=t+idle*.24f;
 state[4]=pulse*drive*.46f+bass*.7f;
 state[5]=treble;
 state[6]=.5f-.5f*sinf(1.570796f+t*.037f);
 state[7]=pointerX*.03f;
 return state;
}
