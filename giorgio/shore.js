// Stratified basalt foreground. Generate once, then move it with the near plane.
let seed=17;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
function shoreline(){
 const svg=document.getElementById('shore');
 const w=innerWidth/innerHeight*1000;
 svg.setAttribute('viewBox',[-w/2,-700,w,1000].join(' '));
}
shoreline();addEventListener('resize',shoreline);
let rock='';
for(let row=0;row<5;row++){
 let edge='',faces='';
 let x=-2200,y=0;
 while(x<2200){
  const u=x+4+rnd()*24;
  const h=row*38+Math.min(1,Math.abs(u)/325)*(68+Math.sin(u*.035+row)*13)+rnd()*(row?19:7)-8;
  edge+=' L'+u+' '+h;
  const dx=(rnd()-.55)*52;
  faces+='<path d="M'+x+' '+y+' L'+u+' '+h+' l'+dx+' 70Z" fill="'+(rnd()<.65?'#030712':'#45606b')+'" opacity="'+(.04+rnd()*.16)+'"/>';
  x=u;y=h;
 }
 rock+='<path fill="url(#stone)" d="M-2200 0'+edge+'V600H-2200Z"/>'+faces+'<path d="M-2200 0'+edge+'" fill="none" stroke="url(#lip)" opacity="'+(.76/(1+row*2))+'"/>';
}
document.getElementById('ledge').innerHTML=rock;
function shore(idle,travel){
 const svg=document.getElementById('shore');
 svg.style.opacity=Math.max(0,1-travel*1.35);
 svg.style.transform='translateY('+travel*41+'vh) scale('+(1+travel*1.7)+')';
 if(travel<.76){
  let d='M-5-67',back='';
  for(let i=1;i<=35;i++){
   const x=-5-i*2.7,y=-67+i*.17+Math.sin(i*.22-idle*2.4)*i*.25+Math.sin(i*.48-idle*3)*i*.065;
   d+='L'+x+' '+y;back='L'+x+' '+(y+6-i*.16)+back;
  }
  document.getElementById('scarf').setAttribute('d',d+back+'L-5-61Z');
 }
}
