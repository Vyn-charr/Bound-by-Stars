'use strict';
const blendCanvas=document.createElement('canvas');
blendCanvas.width=blendCanvas.height=224;
const mix=blendCanvas.getContext('2d');
const nozzles=[[.46,[-.095,.095]],[.39,[-.345,.345]],[.46,[-.067,.067]],[.402,[-.020,.020]],[.36,[-.105,.105]],[.185,[0]],[.42,[-.16,0,.16]],[.35,[-.19,-.08,.08,.19]]];
const devEngineY=-.719*53/1200;
nozzles.push([.333,[-.0275,.0275]],[.489,[-.088,-.015,.015,.088]],[.482,[-.076,0,.076]]);
function engineDepth(id,aft,y){return id===10&&y?.471:id===9&&Math.abs(y)>.05?.435:aft}
const shipLengths=[82,100,99,110,66,72,83,133,156,110,234];
function projectedAngle(heading){return Math.atan2(Math.sin(heading)/.695,Math.cos(heading))}
const sharpCanvas=document.createElement('canvas');sharpCanvas.width=sharpCanvas.height=448;
const sharpMix=sharpCanvas.getContext('2d');
function hullFrame(im,a,sz,point=null){
 const scale=im.naturalWidth/1536,mix=scale===2?sharpMix:blendCanvas.getContext('2d');
 const phase=a*24/Math.PI+60,lo=Math.floor(phase),u=phase-lo;
 mix.setTransform(1,0,0,1,0,0);mix.clearRect(0,0,224*scale,224*scale);
 mix.globalCompositeOperation='lighter';

 for(let n=0;n<2;n++){
  const k=((lo+n)%48+48)%48;
  mix.globalAlpha=n?u:1-u;
  mix.setTransform(scale,0,0,scale,112*scale,109*scale);
  mix.scale(1,.695);mix.rotate((u-n)*Math.PI/24);mix.scale(1,1/.695);
  mix.drawImage(im,k%8*192*scale,Math.floor(k/8)*192*scale,192*scale,192*scale,-96,-93,192,192)
 }
 const extent=sz*224/192;
 if(point){
  const px=Math.floor((point.x/extent+.5)*224*scale),py=Math.floor((point.y/extent+.5)*224*scale);
  return px>=0&&py>=0&&px<224*scale&&py<224*scale&&mix.getImageData(px,py,1,1).data[3]>45
 }
 g.drawImage(mix.canvas,-extent/2,-extent/2,extent,extent)
}
const cargoId=shipLengths.length,cargoLength=560/1.125;
shipLengths.push(cargoLength);
nozzles.push([224/cargoLength,[-52/cargoLength,52/cargoLength]]);
function nozzleY(id){return id===cargoId?-4*.719/cargoLength:id===8?devEngineY:(id===3||id===9||id===10)?0:.023/.69}
const wakeLife=.49;
function flightFX(e,id,dt,oldX,oldY){
 if(dt<=0)return;
 const h=Number.isFinite(e.visual)?e.visual:e.a,err=Math.atan2(Math.sin(e.a-h),Math.cos(e.a-h));

 const limit=id===7?8:15,rate=id===7?17:28;
 const correction=clamp(err*(1-Math.exp(-rate*dt)),-limit*dt,limit*dt);
 e.visual=Math.abs(err)<.0002?e.a:Math.atan2(Math.sin(h+correction),Math.cos(h+correction));
 const speed=Math.hypot(e.x-oldX,e.y-oldY)/dt;
 e.speedFX=speed;
 if(id===3||id===8||id===9||id===10){
  const atRest=speed<1&&!(target&&auto);
  e.hover=(e.hover||0)+((atRest?1:0)-(e.hover||0))*(1-Math.exp(-dt*(atRest?2:10)));
  e.lift=e.hover*1.25*Math.sin(t*1.55);
  e.tilt=e.hover*.010*Math.sin(t*1.55+.95);
 }else e.hover=e.lift=e.tilt=0;
 const samples=e.wake??=[];
 while(samples.length&&t-samples[0].at>wakeLife)samples.shift();
 if(speed<1)return;
 const a=projectedAngle(e.visual)+((id===3||id===8||id===9||id===10)?e.tilt||0:0),L=shipLengths[id],cos=Math.cos(a),sin=Math.sin(a);
 const [aft,ports]=nozzles[id];
 const v={at:t,speed,points:ports.map(y=>{const depth=engineDepth(id,aft,y);return [e.x-L*(cos*depth+sin*y),e.y+(e.lift||0)+L*(nozzleY(id)+.695*(cos*y-sin*depth))]})};
 if(samples.length&&t-samples[samples.length-1].at>.065)samples.length=0;
 samples.push(v)
}
function trail(e,own,local=false){
 const samples=e.wake;if(!samples||samples.length<2||t-samples[samples.length-1].at>wakeLife)return;
 if(!local&&(e.x<cam.x-470||e.x>cam.x+cw+470||e.y<cam.y-470||e.y>cam.y+ch+470))return;
 const opacity=g.globalAlpha;g.save();g.globalCompositeOperation='lighter';
 for(let j=0;j<samples[0].points.length;j++){
  const points=samples.map(s=>s.points[j]);
  const normals=points.map((q,i)=>{
   const l=points[Math.max(0,i-1)],r=points[Math.min(points.length-1,i+1)],x=r[0]-l[0],y=r[1]-l[1],d=Math.hypot(x,y)||1;
   return [-y/d,x/d]
  });
  for(const [width,alpha] of [[6,.14],[2.65,.42],[.94,.88]]){
   for(let i=1;i<samples.length;i++){
    const s=samples[i],fade=clamp(1-(t-s.at)/wakeLife,0,1),v=clamp(s.speed/290,.12,1.35);
    const w=width*(.36+.64*fade)*Math.sqrt(v);
    g.globalAlpha=opacity*Math.min(1,alpha*fade**1.45*v);
    g.fillStyle=width<1?(own?'#b4fcff':'#ffce87'):(own?s.speed>360?'#328fff':'#16ceed':'#ff5322');
    g.beginPath();
    for(const k of [i-1,i])g.lineTo(points[k][0]+normals[k][0]*w,points[k][1]+normals[k][1]*w);
    for(const k of [i,i-1])g.lineTo(points[k][0]-normals[k][0]*w,points[k][1]-normals[k][1]*w);
    g.closePath();g.fill()
   }
  }
 }
 g.restore()
}
function dockContrast(e){
 let strength=0;
 for(const dock of visibleDocks){
  const dx=Math.abs(e.x-dock.x)-dock.w*.50,dy=Math.abs(e.y-dock.y)-dock.h*.50;
  const distance=Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(0,Math.max(dx,dy));
  const u=clamp((390-distance)/540,0,1);
  strength=Math.max(strength,u*u*u*(10-15*u+6*u*u));
 }
 return strength
}
function drawShip(e,player,departure=false){
 const kind=player?(e.ship??data.ship):e.k,id=player?playerHull(kind):4+kind,im=player?shipArt(kind):vessels[id],length=shipLengths[id];
 if(!im.naturalWidth)return;
 const a=projectedAngle(e.visual??e.a)+((id===3||id===8||id===9||id===10)?e.tilt||0:0),sz=length/.69;
 g.save();
 if(e===p){g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none'}
 g.translate(e.x,e.y+((id===3||id===8||id===9||id===10)?e.lift||0:0));
 const contrast=departure?0:dockContrast(e);
 if(contrast>0){
  g.save();g.scale(1,.695);g.rotate(a);g.scale(1,.57);
  g.globalAlpha*=contrast;
  const radius=length*.94,fade=g.createRadialGradient(0,6,0,0,6,radius);
  for(const [u,alpha] of [[0,.92],[.2,.8],[.45,.47],[.7,.13],[.9,.015],[1,0]])
   fade.addColorStop(u,'rgba(0,6,23,'+alpha+')');
  g.fillStyle=fade;g.fillRect(-radius,6-radius,2*radius,2*radius);g.restore()
 }
 if(!e.disabled&&!e.landing)drawEngines(e,id,a,player);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
 if(departure)g.globalAlpha*=.89;
 if(id===8||id===9||id===10)atlasHull(g,a,length,im);else hullFrame(im,a,sz);g.restore();drawCannons(e,id);
 if(e===p&&flash>0){ring(e.x,e.y,43+(1-flash)*6,'rgba(114,223,255,'+flash*.7+')',2);glow(e.x,e.y,49,'rgba(37,156,219,'+flash*.35+')')}
}

function drawEngines(e,id,a,player){
 const length=shipLengths[id];
 const thrust=.20+(player&&(e===p?drive.on:e.boost)&&!e.moving?.125:0)+Math.min(1.6,(e.speedFX||0)/340);
 const [aft,ports]=nozzles[id];
 g.save();g.translate(0,length*nozzleY(id));g.scale(1,.695);g.rotate(a);
 g.globalCompositeOperation='lighter';
 for(const port of ports){
 const x=-length*engineDepth(id,aft,port),y=length*port,L=length*(.12+.32*thrust)*(1+.05*Math.sin(t*35+port*20)),w=length*(id===cargoId?.024:id===10?.03:id===9?.016:id===8?.022:.039);
 const grad=g.createLinearGradient(x-L,y,x,y),color=player?'#29dbff':'#ff712e';
 grad.addColorStop(0,'transparent');grad.addColorStop(.64,color+'bb');grad.addColorStop(1,'#ffffff');
 poly([[x,y-w],[x-L,y],[x,y+w]],grad);
 glow(id===cargoId||id===8||id===9||id===10?x:x-w,y,w*2.7,color+'bd');
 }
 g.restore();
}
