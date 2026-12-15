const common=`#version 300 es
precision highp float;
uniform vec2 res;
uniform vec4 cam,fx,act,score;
#define T cam.w
#define pulse fx.x
#define stage fx.z
#define horizon (.425-.13*act.y+.22*score.y)
#define focal (.88-.18*act.y)
`;
const helpers=`
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);
}
float fb(vec2 p){
 float h=0.,s=.53;
 for(int i=0;i<5;i++){h+=s*noise(p);p=mat2(1.7,-1.15,1.15,1.7)*p;s*=.5;}
 return h;
}
vec3 fogColor(){return mix(mix(vec3(.32,.68,.71),vec3(.69,.37,.70),stage),vec3(1.,.65,.43),act.z);}
vec3 fire(){return mix(vec3(1.,.50,.155),vec3(.55,.95,1.),stage);}
float dust(){return (hash(gl_FragCoord.xy)-.5)*.042;}
`;
const sky=`
out vec4 outColor;
float stars(vec2 p,float k){
 vec2 cell=floor(p*k);float h=hash(cell);
 vec2 d=fract(p*k)-.18-.64*vec2(hash(cell+15.),hash(cell-18.));
 return step(.76,h)*pow(h,6.)*(.7+.3*sin(4.*T+1234.*h))*
 (exp(-length(d)*28.)+step(.988,h)*.42*exp(-min(abs(d.x),abs(d.y))*150.-length(d)*7.));
}
void main(){
 float ar=res.x/res.y;
 vec2 p=gl_FragCoord.xy/res.y-vec2(ar*.5,horizon);
 float radius=min(.177,ar*.277);
 float cy=.236+.06*act.y;
 vec2 c=vec2(fx.w,cy);
 vec2 q=p-c;
 float l=length(q);
 vec3 light=fogColor(),gold=fire();
 vec3 color;
 float cloudTime=act.w*.006+cam.z*.0007;
 if(p.y<0.){
  float y=max(.00001,-p.y);
  vec2 ground=vec2(p.x*cam.y/y+cam.x,cam.y*focal/y+cam.z);
  float wave=noise(ground*vec2(1.45,5.)+T*.8)*.58+noise(ground*vec2(3.2,15.)-T*.8)*.27+noise(ground*vec2(7.,32.)+T*.6)*.15;
  float strip=abs(p.x-c.x+(wave-.5)*(.17+y*1.65));
  float refl=exp(-strip*(9.+.8/(y+.04)));
  color=mix(vec3(.003,.012,.032),light,exp(-y*14.)*.78);
  color+=light*(wave-.24)*(.38+act.y*.2);
  color+=refl*(gold*(.27+smoothstep(.46,.79,wave)*1.7+pulse*.46)+vec3(.55)*smoothstep(.58,.8,wave));
  float ripple=abs(fract(length(ground-vec2(0,cam.z+14.))*.28-act.w*.45)-.5);
  color+=gold*exp(-ripple*32.)*pulse*exp(-abs(p.x)*4.);
  color+=light*pow(wave,8.)*2.;
  color*=1.-.6*smoothstep(.15,.43,y);
 }else{
  vec2 sp=p+vec2(-fx.w,T*.0007);
  float mist=fb(sp*vec2(3.,4.5)+vec2(cloudTime,0));
  float plume=fb(sp*vec2(5.,9.)+mist*1.7-vec2(cloudTime*.3,0));
  float nebula=pow(max(0.,mist+plume*.42-.36),2.);
  color=mix(vec3(.006,.013,.044),light,pow(.002,p.y)*.9);
  color+=light*nebula*.91*(.65+.35*sin(p.x*5.-p.y*7.));
  color+=vec3(.72,.88,1.)*(stars(sp,38.)+stars(sp,97.)*.84+stars(sp,184.)*.6)*(1.+fx.y)*smoothstep(.025,.35,p.y);
  float curtain=.34+sin(p.x*5.+T*.12)*.08+.1*mist;
  color+=light*act.x*exp(-abs(p.y-curtain)*7.)*(.25+.28*noise(vec2(p.x*153.,T*.24)))*(.4+stage);
  float cloud=fb(vec2(p.x*3.+cloudTime,p.y*47.)+mist);
  color+=light*.4*smoothstep(.49,.8,cloud)*(1.-smoothstep(.015,.205,p.y));
  // The eclipse becomes a gateway. Thin curved filaments pick up live transients.
  float a=atan(q.y,q.x);
  float r=radius*(1.+act.x*act.x*9.);
  float d=l/r;
  float ray=fb(vec2(cos(a),sin(a))*10.+vec2(0.,d*3.-T*.32));
  vec3 halo=mix(gold,vec3(1.,.89,.62),.13+.62*pow(abs(sin(a+.38)),6.));
  color+=gold*exp(-abs(d-1.)*2.95)*(.53+.37*ray+pulse*.22);
  color+=halo*exp(-abs(d-1.)*11.)*(.38+.96*ray);
  vec3 inside=vec3(.005,.011,.033)+light*.052*mist;
  inside+=light*(.13+.14*plume)*pow(min(d,1.),5.)*(.6+.4*sin(a-.55));
  inside+=vec3(.6,.81,1.)*stars(sp,58.)*.43;
  color=mix(color,inside,(1.-smoothstep(.992,1.,d))*(1.-smoothstep(.025,.36,act.x)));
  float thread=abs(d-1.+.009*(ray-.5));
  color+=halo*(.62*exp(-thread*32.)+1.75*exp(-thread*208.));
  color+=vec3(1.,.92,.74)*exp(-thread*400.)*2.;
  for(int j=0;j<4;j++){
   float k=float(j);
   float path=1.09+k*.094+.075*sin(a*2.+k*1.1+T*.042);
   float arc=pow(.5+.5*cos(a*3.+k*2.-T*.08),3.);
   color+=halo*arc*.67*exp(-abs(d-path)*426.);
  }
  vec2 flare=q-vec2(.707,.707)*r;
  color+=vec3(1.,.86,.55)*(1.-smoothstep(.04,.25,act.x))*(1.9*exp(-length(flare)*69.)+.69*exp(-abs(flare.y)*620.-abs(flare.x)*16.));
  float shaft=abs(p.x-c.x);
  color+=gold*(1.-smoothstep(0.,cy-radius+.02,p.y))*(.62*exp(-shaft*470.)+.42*exp(-shaft*25.));
  color+=gold*exp(-length((p-vec2(0,0))*vec2(5.,8.)))*(.92+act.z);
  vec2 sun=p-vec2(.05*sin(T*.028),.095+.085*sin(T*.045));
  color+=act.x*gold*(exp(-length(sun)*6.)*.56+1.4*(1.-smoothstep(.025,.026,length(sun))));
 }
 outColor=vec4(color+dust(),1.);
}`;
const mountains=`
layout(location=0) in vec3 pos;
uniform float offset;
out vec3 world;
void main(){
 world=pos+vec3(0,0,offset);
 vec3 v=world-cam.xyz;
 gl_Position=vec4(v.x*2.*focal*res.y/res.x,v.y*2.*focal+(2.*horizon-1.)*v.z,v.z*.998-.2,v.z);
}`;
const stone=`
in vec3 world;
out vec4 outColor;
void main(){
 if(world.y<0.) discard;
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 if(n.y<0.)n=-n;
 float z=world.z-cam.z;
 float l=max(0.,dot(n,normalize(vec3(.85,.22,.52))));
 vec3 col=vec3(.004,.012,.026)+fogColor()*.13*l*l;
 col+=fogColor()*.12*smoothstep(3.,11.,world.y)*l;
 col+=fogColor()*.13*fb(world.xz*.19+world.y*.31)*l;
 vec3 haze=mix(fogColor()*.57,fogColor(),smoothstep(34.,105.,z));
 col=mix(col,haze,1.-exp(-max(0.,z-5.)*.022));
 col+=fogColor()*.08*exp(-world.y*16.);
 outColor=vec4(col+dust(),1.);
}`;
const sparks=`
out float bright;
float rand(float n){return fract(sin(n*45.711)*8263.42);}
void main(){
 float id=float(gl_VertexID)+1.;
 float z=mod(rand(id)*84.-cam.z-T*.32,84.);
 float x=26.*(rand(id+73.)-.5)+.6*sin(T*.44+id)-cam.x;
 float y=.15+rand(id+25.)*7.+.34*cos(T*.71+id)-cam.y;
 gl_Position=vec4(x*2.*focal*res.y/res.x,y*2.*focal+(2.*horizon-1.)*z,z*.998-.2,z);
 gl_PointSize=clamp(155./z,3.,26.)*(1.+pulse*.6);
 bright=smoothstep(.2,3.,z)*(1.-smoothstep(20.,78.,z))*(.6+.4*sin(T*2.+id));
}`;
const glow=`
in float bright;
out vec4 outColor;
void main(){
 float d=distance(gl_PointCoord,vec2(.5));
 outColor=vec4(vec3(1.,.55,.26)*(exp(-d*7.)+.6*exp(-d*20.))*bright*(.72+pulse),1.);
}`;
// Each arch is a tilted hoop of luminous filaments at a fixed point in the valley.
// It passes behind the camera and is recycled far beyond the visible fog.
const arches=`
out vec3 tint;
out float edge;
out float path;
void main(){
 float layer=float(gl_InstanceID);
 float z=mod(layer*13.-cam.z,156.);
 float index=floor((cam.z+z+.1)/13.);
 float v=float(gl_VertexID/2)/256.;
 float angle=v*6.283185;
 float width=float(gl_VertexID%2)*2.-1.;
 float speed=act.w*.33+index*.47;
 float coil=sin(angle*5.+speed);
 float amp=1.6*score.x+3.*score.y;
 float base=8.+sin(index*.8)*1.5;
 float radius=base+amp*coil*.48+width*(.32+.24*pulse);
 float twist=angle+speed*.28;
 vec3 rel=vec3(cos(twist)*radius-cam.x,sin(twist)*radius+3.5+score.y*10.-cam.y,z+sin(twist+index*.73)*2.);
 gl_Position=vec4(rel.x*2.*focal*res.y/res.x,rel.y*2.*focal+(2.*horizon-1.)*rel.z,rel.z*.998-.2,rel.z);
 float appear=smoothstep(.22,.85,act.x)*(1.-score.z)*(1.-act.z);
 float fade=smoothstep(1.,10.,z)*(1.-smoothstep(42.,130.,z));
 float partial=smoothstep(-.7,.1,sin(angle*3.+speed))*smoothstep(-.8,.2,sin(angle*2.-speed*.4));
 tint=mix(vec3(1.,.51,.13),vec3(.23,.94,1.),.5+.5*cos(index*1.6+stage*4.))*appear*fade*(.1+.9*partial)*(.65+.9*pulse+fx.y);
 path=v;edge=width;
}`;
const filament=`
in vec3 tint;
in float edge;
in float path;
out vec4 outColor;
void main(){
 float beam=exp(-abs(edge)*4.)*.45+exp(-abs(edge)*25.)*1.9;
 float dash=pow(.5+.5*cos(path*6.283185*64.+T),8.);
 outColor=vec4(tint*(beam+dash*.83*exp(-abs(edge-.56)*16.)),1.);
}`;
// Sharp bands of live sound rise on opposite banks, like organ pipes.
const reeds=`
uniform float bins[32];
out vec2 uv;
out vec3 tone;
void main(){
 float lane=gl_InstanceID%2==0?1.:-1.;
 float z=mod(float(gl_InstanceID/2)*1.5-cam.z,96.);
 int id=int(mod(floor((cam.z+z+.1)/1.5),32.));
 float val=bins[id];
 float top=gl_VertexID>1?1.:0.;
 float side=gl_VertexID%2==0?1.:-1.;
 float x=lane*(5.+2.*sin((z+cam.z)*.22))+side*(.06+.34*val);
 float y=top*(1.+val*(6.+10.*score.x)+pulse*3.);
 vec3 rel=vec3(x-cam.x,y-cam.y,z);
 gl_Position=vec4(rel.x*2.*focal*res.y/res.x,rel.y*2.*focal+(2.*horizon-1.)*z,z*.998-.2,z);
 uv=vec2(side,top);
 tone=mix(vec3(1.,.32,.11),vec3(.18,.75,1.),val)*smoothstep(1.,10.,z)*(1.-smoothstep(30.,84.,z))*act.x*(1.-act.z)*(.25+.75*score.x)*val;
}`;
const reedGlow=`
in vec2 uv;
in vec3 tone;
out vec4 outColor;
void main(){
 float v=exp(-abs(uv.x)*4.);
 outColor=vec4(tone*(v*(1.-uv.y*.8)+3.*v*pow(uv.y,40.)),1.);
}`;
async function startWorld(){
 const gl=document.querySelector('canvas').getContext('webgl2',{antialias:false});
 if(!gl)throw Error('WebGL 2 is unavailable');
 const {instance:{exports:w}}=await WebAssembly.instantiate(Uint8Array.from(atob(wasm),c=>c.charCodeAt(0)));
 function program(v,f){
  const prog=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,helpers+f]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,common+src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(prog,shader);
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  return prog;
 }
 const bg=program('void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}',sky);
 const land=program(mountains,stone),lights=program(sparks,glow);
 const hoops=program(arches,filament),pipes=program(reeds,reedGlow);
 const mesh=gl.createVertexArray();gl.bindVertexArray(mesh);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(w.memory.buffer,w.terrain(),w.size()),gl.STATIC_DRAW);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(w.memory.buffer,w.faces(),w.count()),gl.STATIC_DRAW);
 let x=0,y=0,tx=0,ty=0;
 addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=.5-e.clientY/innerHeight});
 return (t,elapsed,bass,high,idle,strength,bands)=>{
  const scale=Math.min(devicePixelRatio,Math.sqrt(1650000/(innerWidth*innerHeight)));
  const width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(gl.canvas.width!==width||gl.canvas.height!==height){
   gl.canvas.width=width;gl.canvas.height=height;gl.viewport(0,0,width,height);
  }
  x+=.04*(tx-x);y+=.04*(ty-y)
  const a=new Float32Array(w.memory.buffer,w.scene(t,elapsed,bass,high,x,y,idle,strength),16);
  function use(p){
   gl.useProgram(p);
   gl.uniform2f(gl.getUniformLocation(p,'res'),width,height);
   for(const [k,i] of [['cam',0],["fx",4],["act",8],["score",12]])gl.uniform4fv(gl.getUniformLocation(p,k),a,i,4);
  }
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
  use(bg);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindVertexArray(mesh);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);use(land);
  for(let i=0;i<2;i++){
   gl.uniform1f(gl.getUniformLocation(land,'offset'),128*(Math.floor(a[2]/128)+i));
   gl.drawElements(gl.TRIANGLES,w.count(),gl.UNSIGNED_INT,0);
  }
  use(lights);gl.bindVertexArray(null);gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
  gl.drawArrays(gl.POINTS,0,410);
  if(a[8]>.001){
   use(hoops);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,514,12);
   use(pipes);gl.uniform1fv(gl.getUniformLocation(pipes,'bins[0]'),bands);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,128);
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
 };
}
