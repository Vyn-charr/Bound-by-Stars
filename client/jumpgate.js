'use strict';
// A pair of cached, counter-rotating plasma layers. No per-frame pixel processing.
function gatePlasma(size,seed){
 const c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(size,size);
 const tab=new Float32Array(65536);
 for(let i=0;i<tab.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tab[i]=seed/4294967296}
 function value(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),k=(i+j*256)&65535;
  return (tab[k]*(1-u)+tab[(k+1)&65535]*u)*(1-v)+(tab[(k+256)&65535]*(1-u)+tab[(k+257)&65535]*u)*v
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=2*i/size-1,y=2*j/size-1,r=Math.sqrt(x*x+y*y);
  if(r>=1)continue;
  const a=Math.atan2(y,x)+r*4.7+.42*Math.sin(5*r)+.45*value(3*x,3*y);
  let u=3*Math.cos(a),v=3*Math.sin(a),z=21*r+2*value(u,v),cloud=0,amp=.56;
  for(let h=0;h<6;h++){
   cloud+=amp*value(u+z,v-z);amp*=.52;u*=2.03;v*=2.03;z*=2.03
  }
  const flame=Math.pow(Math.max(0,cloud-.23),2)*3.5;
  const edge=Math.exp(-Math.pow((r-.926)/.043,2));
  const q=(.2+.88*r)*flame+.35*edge;
  const m=4*(i+size*j);
  pixels.data[m]=12*q+72*q*q*q;
  pixels.data[m+1]=122*q+42*q*q;
  pixels.data[m+2]=290*q+15;
  pixels.data[m+3]=255*Math.min(1,(1-r)*13,r*6)
 }
 ctx.putImageData(pixels,0,0);return c
}
const gateFlux=[gatePlasma(768,214),gatePlasma(512,742)];
function orbitGate(v){
 if(!visibleBase(v.x,v.y,370))return;
 const near=dist(v,p)<145,open=!unavailable(v.to);
 const k=clamp(transit?.gate===v?transit.age/.84:arrival?.gate===v?1-arrival.age/.65:0,0,1);
 const dx=Math.tanh((v.x-p.x)/780),dy=Math.tanh((v.y-p.y)/780);
 const proximity=clamp(1-dist(p,v)/630,0,1);
 g.save();g.translate(v.x,v.y);g.transform(1+.035*dx,0,.045*dx,1+.043*dy,0,0);
 g.save();g.translate(9-5*dx,-4-5*dy);g.rotate(-.401);g.scale(.796,1);
 g.fillStyle='#02081b';g.beginPath();g.arc(0,0,164,0,2*Math.PI);g.fill();
 if(open){
  g.globalCompositeOperation='lighter';
  for(let j=0;j<2;j++){
   g.save();g.rotate((j?-.12:.21)*t+k*1.6);
   g.globalAlpha=(j?.38:.68)*(.84+.19*proximity+.075*Math.sin(t*1.9+j));
   g.drawImage(gateFlux[j],-171,-171,342,342);g.restore()
  }
  for(let j=0;j<174;j++){
   const f=(j*.618034+t*(.09+.022*(j%5))+k*.74)%1,a=j*2.4+t*.28+f*1.6;
   const d=153*(1-f),x=d*Math.cos(a),y=d*Math.sin(a);
   g.globalAlpha=Math.sin(f*Math.PI)*(.75+k*.24);
   g.strokeStyle=j%5?'#8beaff':'#fff';g.lineWidth=.35+(j%4)*.23;
   g.beginPath();g.moveTo(x,y);g.lineTo(x+(1+k*5)*Math.cos(a+.8),y+(1+k*5)*Math.sin(a+.8));g.stroke()
  }
  g.globalAlpha=.84;glow(0,0,42+6*Math.sin(t*2),'#164cf8');
  glow(0,0,11+4*proximity,'#72edff');
  if(k)glow(0,0,30+k*163,'#b6faff')
 }
 g.restore();g.imageSmoothingQuality='high';g.drawImage(navArt[8],-300,-300,600,600);
 if(open){
  g.save();g.translate(9,-4);g.rotate(-.401);g.scale(.796,1);g.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+t*.37;
   glow(150*Math.cos(a),150*Math.sin(a),34+10*proximity+36*k,'#288cff86')
  }
  g.restore()
 }
 g.restore();
 if(!near&&!k)label(v.x,v.y+278,'GATE → '+ids[v.to],open?'#b0e2ff':'#ffcd93');
 if(!open)label(v.x,v.y+(near?278:297),'Coming soon','#ffcd93')
}
