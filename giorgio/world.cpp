// Freestanding C++17. The mesh loops in depth so all camera positions are seekable.
extern "C" float sinf(float);
struct Vec { float x,y,z; };
constexpr int W=256,D=256;
static Vec vertices[(W+1)*(D+1)];
static unsigned indices[W*D*6];
static float state[16];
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
  float coast=6+8*noise(17,z/16,8);
  float a=__builtin_fabsf(x+3*sinf(z*.09817477f))-coast;
  float h=-1.5f;
  for(int s=1;s<=32;s*=2) h+=(noise(x*s/19,z*s/32,4*s)-.34f)*18/s;
  vertices[id]={x,__builtin_fminf(a*.79f+h*.39f+noise(x*.22f,z*.25f,32)*2-1,h+__builtin_fabsf(x)*.24f),z};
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
// The approach is measured from recognition. The score follows the recording
// clock so joining mid-song still leads into the correct movement.
float distanceAt(float t){
 float d=.92f*t;
 d+=1.15f*__builtin_fmaxf(0,t-114);
 d-=1.5f*__builtin_fmaxf(0,t-307);
 d+=2.6f*__builtin_fmaxf(0,t-344);
 d+=2.2f*__builtin_fmaxf(0,t-439);
 d-=4.9f*__builtin_fmaxf(0,t-517);
 return d;
}
extern "C" float* scene(float t,float elapsed,float bass,float treble,float pointerX,float pointerY,float idle,float strength){
 float depart=ramp(elapsed/6)*strength;
 float crossing=ramp((elapsed-3)/10)*strength;
 float strings=ramp((t-205)/28)*(1-ramp((t-306)/14));
 float breakDown=ramp((t-296)/18)*(1-ramp((t-335)/20));
 float finale=ramp((t-360)/80)*(1-ramp((t-515)/24));
 float dawn=ramp((t-521)/23);
 float motion=depart*(1-.83f*breakDown);
 state[0]=motion*2.6f*sinf(t*.137f)+pointerX*.9f;
 state[1]=3.4f+pointerY*.7f+depart*(-1.3f+1.1f*sinf(t*.113f)+4*strings+11*finale+16*dawn);
 state[2]=(distanceAt(t)-distanceAt(t-elapsed))*ramp(elapsed/6);
 state[3]=idle*.21f+elapsed;
 state[4]=bass;
 state[5]=treble;
 state[6]=(strings*.78f+breakDown+finale*.65f)*crossing;
 state[7]=pointerX*.033f;
 state[8]=crossing;
 state[9]=depart;
 state[10]=dawn*crossing;
 state[11]=idle;
 state[12]=ramp((t-95)/25)*crossing*(1-breakDown)*(1-dawn);
 state[13]=finale*crossing;
 state[14]=breakDown*crossing;
 state[15]=strength;
 return state;
}
