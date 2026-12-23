'use strict';
function plasmaTexture(){
 const c=document.createElement('canvas'),n=144;c.width=c.height=n;
 const ctx=c.getContext('2d'),im=ctx.createImageData(n,n);
 function layer(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  return (1-v)*((1-u)*noise(i,j,7)+u*noise(i+1,j,7))+v*((1-u)*noise(i,j+1,7)+u*noise(i+1,j+1,7))
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x),r=Math.hypot(x-72,y-72)/72;
  const h=1-r+.55*(layer(x/24,y/24)-.5)+.28*(layer(x/9,y/9)-.5)+.17*(layer(x/3,y/3)-.5);
  im.data[i]=110+290*h;im.data[i+1]=420*h-66;im.data[i+2]=510*h-230;
  im.data[i+3]=255*clamp((h-.13)*2,0,1)*clamp((1-r)*6,0,1)
 }
 ctx.putImageData(im,0,0);return c
}
let fireCloud;
// One shared turbulent opacity map. Each puff travels independently of the camera.
let sootMap;
function soot(ctx,x,y,r,angle,opacity){
 if(opacity<=0)return;
 if(!sootMap){
  const c=document.createElement('canvas');c.width=c.height=112;
  const a=c.getContext('2d'),im=a.createImageData(112,112);
  function field(x,y){
   const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;
   u*=u*(3-2*u);v*=v*(3-2*v);
   return (1-v)*((1-u)*noise(i,j,12)+u*noise(i+1,j,12))+v*((1-u)*noise(i,j+1,12)+u*noise(i+1,j+1,12))
  }
  for(let y=0;y<112;y++)for(let x=0;x<112;x++){
   const i=(y*112+x)*4,d=Math.hypot(x-56,y-56)/56;
   const h=.53*field(x/17,y/17)+.29*field(x/7,y/7)+.13*field(x/3,y/3)+.05*field(x,y);
   const l=clamp(23+180*(h-.27)+20*d,26,153);
   im.data[i]=l;im.data[i+1]=l+5;im.data[i+2]=l+13;
   im.data[i+3]=255*clamp((1-d)*4,0,1)*clamp((.5+h-d)*1.6,0,1)
  }
  a.putImageData(im,0,0);sootMap=c
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=opacity;
 ctx.drawImage(sootMap,-r,-r,r*2,r*2);ctx.restore()
}
function burnTrail(q,after=0){
 const l=q.length,t=q.age+after,speed=Math.hypot(q.vx,q.vy);
 const rate=clamp(Math.ceil(speed/(l*.095)),15,52),life=1.92;
 const seed=q.initial+q.turn*19;
 for(let i=Math.max(0,Math.ceil((t-life)*rate));i<=q.age*rate;i++){
  const at=i/rate,d=t-at,u=d/life,angle=projectedAngle(q.initial+failureAngle(q,at/Flight.burnTime))+q.tilt;
  const c=Math.cos(angle),s=Math.sin(angle),w=i*2.4+seed;
  const behind=l*(.22+.25*(1-Math.exp(-d*3)));
  const sway=l*(.024+.11*u)*Math.sin(w+d*.7);
  const x=q.x-q.vx*(q.age-at)+q.vx*.14*d-c*behind-s*sway;
  const y=q.y+q.lift-q.vy*(q.age-at)+q.vy*.14*d-.695*s*behind+c*sway-l*.06*u;
  const r=(.088+.26*Math.sqrt(u))*l*(1+.19*Math.sin(w*1.45));
  soot(g,x,y,r,w+.5*d*Math.sin(w),.68*(1-u*u)**2*Math.min(1,d*20));
  if(d<.34)glow(x,y,r*1.24,'rgba(255,98,22,'+(.44*(1-d/.34))+')')
 }
}
function blast(q){
 fireCloud??=plasmaTexture();
 const a=q.age,s=q.size,d=(1-Math.exp(-1.1*a))/1.1;
 burnTrail(q.origin,a);
 g.save();g.translate(q.x+q.vx*d,q.y+q.vy*d);g.scale(s,s);
 const wave=1-Math.exp(-4*a);
 for(const b of q.plumes){
  const u=(a-b.delay)/b.life;if(u<=0||u>=1.55)continue;
  const r=b.r*(.46+.84*u),offset=b.d*(1-Math.exp(-5*u));
  soot(g,Math.cos(b.angle)*offset,Math.sin(b.angle)*offset*.86,r,b.angle+b.spin*u,.47*Math.sin(Math.PI*u/1.55)**2)
 }
 g.globalCompositeOperation='lighter';
 if(a<.68){
  const R=12+wave*181;
  g.save();g.scale(1,.72);g.globalAlpha=.53*(1-a/.68)**2;
  const halo=g.createRadialGradient(0,0,R*.62,0,0,R*1.13);
  for(const [p,c] of [[0,'#e7480000'],[.53,'#fe863843'],[.73,'#ffdb8fc2'],[.81,'#ffaf644c'],[1,'#ff762100']])halo.addColorStop(p,c);
  g.fillStyle=halo;g.fillRect(-R*1.14,-R*1.14,2.28*R,2.28*R);g.restore()
 }
 g.globalAlpha=.87*Math.exp(-a*2.6);glow(0,0,235,'#ff5c13');
 for(const b of q.plumes){
  const u=(a-b.delay)/b.life;if(u<0||u>=1)continue;
  const r=b.r*(.24+Math.sqrt(u)),offset=b.d*(1-Math.exp(-5*u));
  g.save();g.translate(Math.cos(b.angle)*offset,Math.sin(b.angle)*offset*.86);g.rotate(b.angle+b.spin*u);
  g.globalAlpha=Math.min(1,u*21)*(1-u)**1.36;
  g.drawImage(fireCloud,-r,-r,2*r,2*r);g.restore()
 }
 g.globalAlpha=Math.exp(-a*7);glow(0,0,147,'#ffbb58');glow(0,0,86,'#fffbe2');
 g.globalAlpha=.95*Math.exp(-a*11);g.scale(1,.062);glow(0,0,310,'#fff6dd');g.restore()
}
function detonate(e,big=false){
 const size=e.cargo?3.65:clamp(.48+e.length/130,.9,2);
 shake=Math.max(shake,(big?6:3)*clamp(1-dist(p,e)/800,0,1));
 const plumes=Array.from({length:23},(_,i)=>({angle:i*2.4+rand(-.3,.3),delay:i<6?0:i<17?rand(.035,.18):rand(.26,.5),life:rand(.65,1.1),r:rand(34,71),d:i<6?rand(8,29):rand(38,88),spin:rand(-1.6,1.6)}));
 rings.push({x:e.x,y:e.y+e.lift,vx:e.vx,vy:e.vy,age:0,size,plumes,origin:e});
 for(let i=0;i<Math.round(40*size);i++){
  const a=rand(0,6.28),v=rand(96,447)*size,kind=[0,2,3,4][i%4];
  particles.push({x:e.x+rand(-7,7),y:e.y+e.lift+rand(-7,7),vx:e.vx+Math.cos(a)*v,vy:e.vy+Math.sin(a)*v,kind,age:0,duration:rand(.45,kind===0?1.9:1.18),s:rand(2,kind===0?13:6)*size})
 }
}
function stepEffects(dt){shake=Math.max(0,shake-dt*8);flash=Math.max(0,flash-dt*3);
 for(const q of particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.exp(-.95*dt);q.vy*=Math.exp(-.95*dt);q.age+=dt}particles=particles.filter(q=>q.age<q.duration);
 for(const q of rings)q.age+=dt;rings=rings.filter(q=>q.age<(q.plumes?2.18:1.12));stepFailures(dt)}
function explosions(){
 for(const q of rings){if(q.plumes){blast(q);continue}let u=q.age/1.12;g.save();g.globalAlpha=1-u;ring(q.x,q.y,(4+u*90)*q.size,'#ffc98a',3*(1-u)+.4);if(u<.5){glow(q.x,q.y,(12+48*(1-u*2))*q.size,'#ffd478');glow(q.x,q.y,(5+19*(1-u*2))*q.size,'#fff7c8')}g.restore()}
 for(const q of particles){let u=q.age/q.duration;g.save();g.globalAlpha=1-u;if(q.kind===0){g.globalAlpha*=.52*clamp((q.age-.22)/ .48,0,1);glow(q.x,q.y,q.s*(1+2*u),'#78696ddd')}else{g.globalCompositeOperation='lighter';const tail=.098*(1-u);glow(q.x,q.y,q.s*1.7,'#ff6a1977');stroke(q.x-q.vx*tail,q.y-q.vy*tail,q.x,q.y,q.kind===2?'#fff5c3':'#ffab4a',Math.max(.5,q.s*.29*(1-u)))}g.restore()}
}
function stroke(x,y,ex,ey,color,width){g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
const mounts=[[0.126866,-0.097015,-0.024365],[0.141667,0.171667,0.013195],[0.130631,-0.019520,-0.000893],[.073,.055,.014],[0.123288,0.107306,0.003211],[0.176316,0.047368,0.011000],[0.267773,0.104265,0.004720],[0.158491,0.169811,0.009749],];
// Lens centres on the 07A plan, measured from its rotation pivot.
mounts.push([.05,.46,0],[.074,.132,-.02],[.066,.429,0]);
const wingPairs=[[[329,-66],[-326,-56]],[[212,58],[-200,62]]];
// Position in the rotated Devourer model: lateral, forward, elevation.
const devPairs=[[68,614,9],[329,330,19],[164,-119,56.125]];
function cannons(e,id){
 const a=projectedAngle(e.visual??e.a)+((id===3||id===8||id===9||id===10)?e.tilt||0:0),co=Math.cos(a),si=Math.sin(a),l=shipLengths[id], [side,fwd,offset]=mounts[id];
 if(id===10){
  const [side,forward,h]=[[.066,.429,0],[.103,.226,.018],[.067,-.106,.053]][e.wingPair??0];
  return [-side,side].map(y=>({end:{x:e.x+l*(co*forward-si*y),y:e.y+(e.lift||0)+l*(.695*(si*forward+co*y)-.719*h)}}))
 }
 if(id===9){
  const [side,forward,h]=e.wingPair===1?[.034,.322,.020]:[.074,.132,.027];
  return [-side,side].map(y=>({end:{x:e.x+l*(co*forward-si*y),y:e.y+(e.lift||0)+l*(.695*(si*forward+co*y)-.719*h)}}))
 }
 if(id===8){
  const [offset,forward,h]=devPairs[e.wingPair??0],k=l/1200;
  return [-offset,offset].map(y=>({end:{x:e.x+k*(co*forward-si*y),y:e.y+(e.lift||0)+k*(.695*(si*forward+co*y)-.719*h)}}))
 }
 if(id===3)return wingPairs[e.wingPair??0].map(([lateral,forward])=>{
  const k=l/1014;
  return {end:{x:e.x+k*(co*forward-si*lateral),y:e.y+(e.lift||0)+k*(.695*(si*forward+co*lateral)+18.7)}}
 });
 return [-1,1].map(n=>{
 const x=fwd,y=side*n;
 return {end:{x:e.x+l*(co*x-si*y),y:e.y+l*(.695*(si*x+co*y)+offset)}}
 })
}
function drawCannons(e,id){
 const size=shipLengths[id]/95,hot=e.flareAt!=null?Math.max(0,1-(t-e.flareAt)*10):0;
 if(!hot)return;
 g.save();
 for(const [i,{end}] of cannons(e,id).entries()){
 const col=(id<4||id===8||id===9||id===10)?(e.flareColor||battery().color):batteries[0].color;
 if(hot){g.globalAlpha=hot;glow(end.x,end.y,9*size,col);glow(end.x,end.y,4,'#ffffee');g.globalAlpha=1}
 }
 g.restore()
}
function interfaceSettings(fromBar=false){
 show('Settings','<label class="volume">Interface <input type="range" min="60" max="140" id="uiscale"><output id="uiscaleOut"></output></label><button id="layoutReset">Reset layout</button><button id="backHang">Back to Hangar</button>','settings');
 layoutControls();
 $('backHang').hidden=fromBar;$('backHang').onclick=hangar;
}
const laserSkins=new Map();
function boltSkin(col,heavy){
 const key=col+heavy;if(laserSkins.has(key))return laserSkins.get(key);
 const cv=document.createElement('canvas');cv.width=320;cv.height=112;
 const a=cv.getContext('2d'),im=a.createImageData(320,112),d=im.data;
 const tint=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));
 for(let j=0;j<112;j++)for(let i=0;i<320;i++){
  const x=(i+.5-48)/224,y=(j+.5-56)/4;
  const edge=Math.max(-x*58,(x-1)*65,0),r=y*y+edge*edge;
  const core=Math.exp(-r/.68),inner=Math.exp(-r/4.2),outer=Math.exp(-r/33);
  const energy=.6+.4*Math.min(1,Math.max(0,x*2.7));
  const l=(j*320+i)*4;
  for(let k=0;k<3;k++)d[l+k]=tint[k]+(255-tint[k])*core*(heavy?.57:.48);
  d[l+3]=255*energy*(.45*core+.46*inner+.19*outer);
 }
 a.putImageData(im,0,0);laserSkins.set(key,cv);return cv
}
function streak(x,y,X,Y,col,white=false){
 const len=Math.hypot(X-x,Y-y);if(len<.1)return;
 const pad=white?14:11,h=white?33:26;
 g.save();g.translate(x,y);g.rotate(Math.atan2(Y-y,X-x));
 g.globalAlpha*=Math.min(1,len/6);g.imageSmoothingEnabled=true;
 const skin=boltSkin(col,white);
 g.drawImage(skin,0,0,48,112,-pad,-h/2,pad,h);
 g.drawImage(skin,48,0,224,112,0,-h/2,len,h);
 g.drawImage(skin,272,0,48,112,len,-h/2,pad,h);
 g.restore()
}
const dartTail=10.6;
const smokeDots=[];
const smokeSprites=Array.from({length:6},(_,n)=>{
 const c=document.createElement('canvas');c.width=c.height=64;
 const a=c.getContext('2d');
 for(let i=0;i<16;i++){
  const h=2.4*i+n*.89,r=i?Math.sqrt(i)*4:0,x=32+r*Math.cos(h),y=32+r*Math.sin(h),s=i?9+6*Math.sin(h*3.1)**2:29;
  const f=a.createRadialGradient(x,y,0,x,y,s);
  f.addColorStop(0,i?'rgba(255,255,255,.55)':'rgba(250,252,255,.9)');
  f.addColorStop(.46,'rgba(235,243,255,.19)');f.addColorStop(1,'rgba(228,236,255,0)');
  a.fillStyle=f;a.fillRect(0,0,64,64)
 }
 return c
});
function puffTrack(b,x,y,dt){
 const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);if(!d)return;
 const a=projectedAngle(Math.atan2(dy,dx)),tx=dartTail*Math.cos(a),ty=dartTail*.695*Math.sin(a);
 let u=b.puffSkip??0;
 for(;u<d;u+=2.6){
  const k=b.puffIndex=(b.puffIndex||0)+1,h=k*2.39996+t*.42;
  smokeDots.push({x:x+dx*u/d-tx,y:y+dy*u/d-ty,born:t-dt*(1-u/d),life:8.2+.45*Math.sin(h*4),vx:.64*Math.sin(h),vy:.64*Math.cos(h),s:1+.2*Math.cos(h*1.73),i:k%6})
 }
 b.puffSkip=u-d
}
function drawSmoke(){
 if(!smokeDots.length)return;
 g.save();let keep=0;
 for(const v of smokeDots){
  const age=t-v.born,u=age/v.life;if(u>=1)continue;
  smokeDots[keep++]=v;
  const r=(4.4+10.2*Math.sqrt(u))*v.s;
  const x=v.x+age*v.vx,y=v.y+age*v.vy;
  if(!visibleBase(x,y,r))continue;
  g.globalAlpha=(.195-.10*Math.sqrt(u))*(1-u)**1.18;
  g.drawImage(smokeSprites[v.i],x-r,y-r,2*r,2*r)
 }
 smokeDots.length=keep;g.restore()
}
function drawDart(b){
 if(b.blue){
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let j=0;j<b.trail.length;j++){
   const pt=b.trail[j],next=b.trail[j+1]||b;
   g.globalAlpha=.78*(1-(b.age-pt.at)/.17);
   g.beginPath();g.moveTo(pt.x,pt.y);g.lineTo(next.x,next.y);
   g.strokeStyle='#176aff77';g.lineWidth=6;g.stroke();g.strokeStyle='#64ccff';g.lineWidth=1.6;g.stroke()
  }
  g.globalAlpha=1;glow(b.x,b.y,22,'#1860ff94');g.restore()
 }
 const a=projectedAngle(b.heading),spark=Math.exp(-10*b.age);
 g.save();g.translate(b.x,b.y);g.scale(1,.695);g.rotate(a);
 const plume=6+8*b.progress+1.1*Math.sin(t*56);
 g.save();g.globalCompositeOperation='lighter';
 glow(-dartTail-2,0,9+spark*16,b.blue?'#267affff':'#ff4325ed');
 poly([[-10,-1.7],[-dartTail-plume,0],[-10,1.7]],b.blue?'#338affef':'#ff6036bb');
 poly([[-10,-1.05],[-dartTail-plume*.69,0],[-10,1.05]],b.blue?'#d6fbff':'#fff3dc');
 g.restore();
 const steel=g.createLinearGradient(0,-1.6,0,1.6);
 for(const [u,col] of [[0,'#a8c6df'],[.19,'#384352'],[.4,'#10151d'],[.72,'#020409'],[1,'#38455c']])steel.addColorStop(u,col);
 g.lineJoin='round';
 for(const side of [-1,1]){
  g.save();g.scale(1,side);
  for(const fin of [[[-10,1],[-12,5.1],[-10,5.1],[-5,1]],[[3.2,1],[2,3.8],[3.3,3.5],[6.7,1]]]){
   poly(fin,'#080c14');g.lineWidth=.55;g.strokeStyle='#92a6be';g.stroke()
  }
  g.restore()
 }
 poly([[-10.6,-1.45],[7,-1.45],[10,-.95],[12.6,0],[10,.95],[7,1.45],[-10.6,1.45]],steel);
 g.strokeStyle='#acbed194';g.lineWidth=.45;g.stroke();
 g.fillStyle='#8094a6';g.fillRect(-10.6,-1.4,.8,2.8);
 g.fillStyle='#3c8bce';g.fillRect(-5,-.83,2.5,.65);
 g.fillStyle=b.blue?'#56caff':'#e65e4c';g.fillRect(7,-1.16,.65,2.32);
 glow(11,0,4,b.blue?'#40acffdf':'#ff301a77');g.restore()
}
function beams(){
 g.save();
 for(const f of fx){
 if(f.victim===p&&!!sanctuary(p))continue;
 const u=clamp(1-f.life/f.duration,0,1),head=Math.min(1,u*1.64);
 for(const q of f.ports){
 const dx=f.ex-q.x,dy=f.ey-q.y;
 const tail=clamp(u*1.64-Math.min(.55,(f.white?78:60)/Math.max(1,Math.hypot(dx,dy))),0,1);
 if(tail<head)streak(q.x+dx*tail,q.y+dy*tail,q.x+dx*head,q.y+dy*head,f.color,f.white)
 }
 if(head===1){g.globalAlpha=(1-u)*2.3;glow(f.ex,f.ey,f.white?25:16,f.color);g.globalAlpha=1}
 }
 for(const b of shots)drawDart(b);
 g.restore()
}
