const common=`#version 300 es
precision highp float;
uniform vec2 res;
uniform vec4 cam,fx;
#define T cam.w
#define pulse fx.x
#define stage fx.z
#define horizon .34
#define focal .88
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
vec3 fogColor(){return mix(vec3(1.,.51,.44),vec3(.39,.74,.98),stage);}
float dust(){return (hash(gl_FragCoord.xy)-.5)*.043;}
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
 float px=min(.219*ar,.49)+fx.w+.027*sin(T*.05);
 float py=ar<.95?.404:.246;
 float r=min(.233,ar*.252)*(1.+.014*pulse);
 vec2 center=vec2(px,py);
 vec2 q=(p-center)/r;
 float d=length(q);
 vec3 light=fogColor();
 vec3 color;
 if(p.y<0.){
  float y=-p.y;
  vec2 ground=vec2(p.x*cam.y/y+cam.x,cam.y*focal/y+cam.z);
  float wave=noise(ground*vec2(1.1,4.)+T*.6)*.65+noise(ground*vec2(2.,11.)-T*.8)*.35;
  float strip=abs(p.x-px+(wave-.5)*(.22+y*2.7));
  float refl=exp(-strip*6.);
  color=mix(vec3(.045,.037,.14),light,exp(-y*20.)*.95);
  color+=vec3(.29,.11,.34)*wave*(1.-y*2.)+refl*(vec3(.54,.18,.16)+light*smoothstep(.57,.72,wave)*1.3)*(1.-y*2.);
  color+=light*pow(wave,9.)*2.;
 }else{
  vec2 skyP=p+vec2(-fx.w,T*.001);
  float mist=fb(skyP*vec2(2.2,4.5)+vec2(T*.002,0));
  color=mix(vec3(.024,.022,.092),vec3(.23,.115,.39),exp(-p.y*4.));
  color+=vec3(.27,.115,.36)*pow(mist,2.)*(.6+.5*sin(p.x*4.+p.y*7.));
  color=mix(color,light,exp(-p.y*6.));
  color+=vec3(.63,.31,.16)*exp(-length((p-vec2(px,.0))*vec2(2.,6.)));
  color+=vec3(.85,.84,1.)*(stars(skyP,43.)+stars(skyP,98.)*.88)*(1.+fx.y)*smoothstep(.06,.32,p.y);
  vec2 m=mat2(.954,-.3,.3,.954)*q;
  float ring=length(m*vec2(1.,5.3));
  vec3 warm=mix(vec3(1.,.42,.21),vec3(.35,.8,1.),stage);
  color+=warm*(.26+.2*pulse)*exp(-max(0.,d-1.)*3.);
  if(d<1.){
   float z=sqrt(1.-d*d);
   vec3 norm=vec3(m,z);
   float lum=dot(norm,normalize(vec3(-.84,.49,-.13+.28*sin(T*.04))));
   float bands=m.y+.13*z+.023*fb(m*5.+T*.014);
   float flow=fb(vec2(m.x*2.+T*.024,bands*18.));
   vec3 night=mix(vec3(.115,.046,.2),vec3(.58,.186,.32),.58-.41*m.y);
   vec3 day=mix(warm,vec3(1.,.94,.76),smoothstep(.0,.95,lum));
   color=mix(night,day,smoothstep(-.43,.67,lum));
   color+=(flow-.45)*vec3(.25,.135,.11)+.02*sin(bands*137.);
   color+=vec3(1.,.65,.44)*pow(1.-z,3.)*(.47+lum*.5);
   color=mix(color,light,.55*exp(-p.y*7.));
  }
  color+=warm*.43*exp(-abs(d-1.)*100.);
  if(d>1.||m.y<0.){
   float f=smoothstep(1.12,1.28,ring)*(1.-smoothstep(1.76,1.85,ring));
   float bands=.52+.28*noise(vec2(ring*99.,.5))+.16*sin(ring*106.);
   f*=bands*(.21+.79*smoothstep(.006,.026,abs(ring-1.6)));
   f+=.68*exp(-abs(ring-1.935)*115.)+.8*exp(-abs(ring-1.29)*125.);
   color=mix(color,mix(vec3(1.,.61,.39),vec3(1.,.96,.79),smoothstep(-1.5,1.5,-m.x)),min(1.,f));
   color+=warm*.21*exp(-abs(ring-1.49)*3.);
  }
  // Fine horizontal cloud streaks above the mountain silhouettes.
  float cloud=fb(vec2(p.x*3.+T*.013,p.y*62.));
  color+=light*.44*smoothstep(.53,.81,cloud)*(1.-smoothstep(.015,.205,p.y));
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
 vec3 col=vec3(.028,.016,.083)+vec3(.25,.105,.27)*l*l;
 col+=vec3(.19,.084,.19)*smoothstep(3.,11.,world.y)*l;
 vec3 haze=mix(vec3(.45,.235,.51),fogColor(),smoothstep(34.,105.,z));
 col=mix(col,haze,1.-exp(-z*.022));
 col+=fogColor()*.23*exp(-world.y*16.);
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
 const mesh=gl.createVertexArray();gl.bindVertexArray(mesh);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(w.memory.buffer,w.terrain(),w.size()),gl.STATIC_DRAW);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(w.memory.buffer,w.faces(),w.count()),gl.STATIC_DRAW);
 let x=0,y=0,tx=0,ty=0;
 addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=.5-e.clientY/innerHeight});
 return (t,bass,high)=>{
  const scale=Math.min(devicePixelRatio,Math.sqrt(2350000/(innerWidth*innerHeight)));
  const width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(gl.canvas.width!==width||gl.canvas.height!==height){
   gl.canvas.width=width;gl.canvas.height=height;gl.viewport(0,0,width,height);
  }
  if(t===0){x=y=0}else{x+=.055*(tx-x);y+=.055*(ty-y)}
  const a=new Float32Array(w.memory.buffer,w.scene(t,bass,high,x,y),8);
  function use(p){
   gl.useProgram(p);
   gl.uniform2f(gl.getUniformLocation(p,'res'),width,height);
   for(const [k,i] of [['cam',0],['fx',4]])gl.uniform4fv(gl.getUniformLocation(p,k),a,i,4);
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
  gl.depthMask(true);gl.disable(gl.BLEND);
 };
}
