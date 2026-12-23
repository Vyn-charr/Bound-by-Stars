'use strict';
function poly(points,fill,edge){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1;g.stroke()}}
function ring(x,y,rad,col,width=1,a=0,b=2*Math.PI){g.beginPath();g.arc(x,y,rad,a,b);g.strokeStyle=col;g.lineWidth=width;g.stroke()}
function glow(x,y,size,col){let v=g.createRadialGradient(x,y,0,x,y,size);v.addColorStop(0,col);v.addColorStop(1,'transparent');g.fillStyle=v;g.fillRect(x-size,y-size,size*2,size*2)}
function label(x,y,s,col='#b1cad8'){g.fillStyle=col;g.textAlign='center';g.font='11px monospace';g.fillText(s,x,y)}
function pilotTag(){
 if(bore?.active)return;
 const w=62;
 g.save();g.translate(p.x,p.y);g.scale(1/flightZoom,1/flightZoom);
 const below=ch-(p.y-cam.y)>(data.ship===6?99:58)+39/flightZoom;
 const clearance=(extraction?.elapsed?extraction.route.gap+21:data.ship===6?99:cruiser()?77:53)*flightZoom;const dy=below?clearance+6:-clearance-22;
 g.translate(0,dy);
 g.shadowColor='#01050a';g.shadowBlur=3;
 g.font='600 12px "Segoe UI",sans-serif';g.textAlign='center';g.fillStyle='#d2fffa';
 g.fillText(data.pilot?.name||'Ashharr',0,0,132);
 if(!z&&nearPort(p)&&(p.hp<hpMax()||atAcademy(p))){
  g.fillStyle='#78ffbc';g.font='600 10px "Segoe UI",sans-serif';
  g.fillText(p.hp<hpMax()?'+ REPAIRING':'[H] HANGAR',0,below?33:-14);
 }
 g.shadowBlur=0;g.fillStyle='#020916df';g.fillRect(-w/2-1,4,w+2,16);
 for(const [y,n,max,color] of [[5,p.hp,hpMax(),'#69e59c'],[10,p.sh,shMax(),'#50c7ff'],[15,drive.energy,1,drive.on?'#ffad43':'#ffda72']]){
  g.fillStyle='#243341';g.fillRect(-w/2,y,w,4);
  g.fillStyle=color;g.fillRect(-w/2,y,w*clamp(n/(max||1),0,1),4)
 }
 g.restore()
}
function nearPort(v,margin=0){
 if(atAcademy(v,margin))return true;
 return Flight.inPort((v.x-base.x-portShift)*dockDepth,(v.y-base.y)*dockDepth,margin*dockDepth)
}
let nextHud=0;
function draw(){cw=innerWidth;ch=innerHeight;let dpr=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(cw*dpr)||c.height!==Math.round(ch*dpr)){c.width=Math.round(cw*dpr);c.height=Math.round(ch*dpr)}g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.filter="none";
 cw/=flightZoom;ch/=flightZoom;g.scale(flightZoom,flightZoom);
 const zoomCaption='SECTOR '+ids[z]+' · '+Math.round(flightZoom*100)+'%';
 if($('zone').textContent!==zoomCaption)$('zone').textContent=zoomCaption;
 cam.x=p.x-cw*.5;cam.y=p.y-ch*(.53+.21*drillFocus);g.fillStyle='#080f1a';g.fillRect(0,0,cw,ch);if(flightZoom<.12&&z!==1){
  g.drawImage(sectorSkies[z],0,0,cw,ch);
  g.fillStyle='#020b17ad';g.fillRect(0,0,cw,ch)
 }else skyLayers();
 g.save();if(data.death){const q=wreckView(),u=clamp((deathAge-.3)/3.6,0,1),ease=u*u*(3-2*u),zoom=1+ease*(clamp(Math.min(innerWidth,innerHeight)*.38/6,23,60)/flightZoom-1);
 g.translate(cw*.5,ch*.43);g.scale(zoom,zoom);g.translate(-cw*.5-ease*(q.x-cam.x-cw*.5),-ch*.43-ease*(q.y-cam.y-ch*.43))}
 shakeX=Math.sin(t*97)*shake;shakeY=Math.cos(t*113)*shake;g.translate(-cam.x+shakeX,-cam.y+shakeY);
if(developer.active&&flightZoom<.28){
  g.save();g.strokeStyle='#6cbfe387';g.lineWidth=1/flightZoom;g.strokeRect(0,0,W,H);
  g.fillStyle='#ff9c71';for(const enemy of en)if(!enemy.dummy){
   g.beginPath();g.arc(enemy.x,enemy.y,2/flightZoom,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
visibleDocks.length=0;paintVeins();
for(const a of rocks)if(visibleBase(a.x,a.y,45))sprite(bodies[3],a.x,a.y,a.size*2.9,a.size*2.3,a.a+t*.025);
if(!z){portDistrict();station();observation();departures();paintDrillField()}
for(const v of gates)orbitGate(v);
paintOrbit();
for(let d of drops){glow(d.x,d.y,16,'#f4bf5177');poly([[d.x,d.y-7],[d.x+8,d.y],[d.x,d.y+7],[d.x-8,d.y]],'#c9a663','#ffdc8f')}
drawSmoke();if(fleetView.allies.length)paintFleet();if(!data.death){drawWarps();for(const e of en)trail(e,false);trail(p,true)}
for(let e of en){if(e.x<cam.x-70||e.x>cam.x+cw+70||e.y<cam.y-70||e.y>cam.y+ch+70)continue;
 if(e.dummy){
  g.save();g.translate(e.x,e.y);
  g.fillStyle='#111b28';g.beginPath();g.arc(0,0,26,0,Math.PI*2);g.fill();
  for(let n of [6,15,24])ring(0,0,n,'#ff996a',n===6?6:2);
  for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillStyle='#ffcf91';g.fillRect(-1,-31,2,11)}
  if(target===e)ring(0,0,36,'#98eaff',1.5);
  label(0,49,'Target 0'+e.number+' · ∞ HP','#ffdcb8');
  e.impacts.forEach((v,i)=>{const age=t-v.at;if(age<.75){g.globalAlpha=Math.min(1,(.75-age)*3);label((i%2?1:-1)*10,-40-age*40,'−'+v.damage,'#fff4d9')}});
  g.restore();continue
 }
 const fadeAge=e.appeared!=null?t-e.appeared:e.raid?e.age:1;
 if(fadeAge<1){
  transitionLight(e.x,e.y,e.a,fadeAge,72);
  g.save();g.globalAlpha=fadeAge*fadeAge*(3-2*fadeAge);
 }
 drawShip(e,false);
 if(e.stun>0){
  for(let i=0;i<3;i++){const a=t*4+i*2.094;ring(e.x,e.y,42,'#8bdeff',2,a,a+1.3)}
 }
 if(e.alert&&e.locked&&e.cd<.36&&dist(p,e)<=Flight.enemyRange){const charge=clamp(1-e.cd/.36,0,1);
 for(const q of cannons(e,4+e.k))glow(q.end.x,q.end.y,3+6*charge,'#ff693e99')}
 label(e.x,e.y+49+e.k*8,e.escort?(e.slot?'Ferium Escort':'Ferium Flagship'):hostileNames[e.k],e.alert?'#ff9984':e.escort?'#ffdb90':'#b3c9dc');if(e===target){for(let i=0;i<4;i++)ring(e.x,e.y,41+e.k*8,'#ffad81',2,i*1.57,i*1.57+.8);g.fillStyle='#32232b';g.fillRect(e.x-22,e.y-51-e.k*8,44,3);g.fillStyle='#f39879';g.fillRect(e.x-22,e.y-51-e.k*8,44*e.hp/e.max,3);g.fillStyle='#69c8ff';g.fillRect(e.x-22,e.y-56-e.k*8,44*e.sh/e.maxShield,2);
 label(e.x,e.y-68-e.k*8,'HP '+num(e.hp)+'   SH '+num(e.sh),'#d9edff')}
 if(fadeAge<1)g.restore()
}
drawFailures();paintPulse();if(net.enabled)net.draw();if(!data.death){intakeFX();drawShip(p,true);pilotTag();radiationGuide()}else if(deathAge>=0)wreckage();beams();explosions();jumpFlare();aimOverlay();g.restore();jumpPanel();if(z>1&&!data.death)driftRocks(1.36,7,53,.85);
mapCaption();
 // Keep effects at display refresh rate without rebuilding the DOM every frame.
 const hudNow=performance.now();
 if(hudNow<nextHud)return;
 nextHud=hudNow+50;drawMinimap();

$('credits').textContent='⬡ '+data.cash;modeUI();$('craft').textContent=models[data.ship]+(travel()?' · Travel':'')+' · '+Math.round(p.speedFX||0)+' m/s';for(let [id,val,max,bar] of [['shield',p.sh,shMax(),'shbar'],['hull',p.hp,hpMax(),'hpbar']]){$(id).textContent=max?num(val)+' / '+num(max):'Offline';$(bar).style.width=(max?100*val/max:0)+'%'}let m=mission();$('qname').textContent=m[0];$('qtext').textContent=m[1]+' '+data.count+'/'+m[2]+' · '+m[3]+' cr';$('qbar').style.width=100*data.count/m[2]+'%';syncTray();$('hint').textContent=target?.dummy?'Target · ∞ HP  /  '+battery().name+'  /  '+(!inLaserRange(target)?'Out of range':auto?'Space to stop':'Space to fire'):gates.some(v=>dist(v,p)<145)?'E · Jump to next sector':!!sanctuary(p)?'H · Hangar   /   Click an enemy to lock on':target?battery().name+' · '+Math.round(dist(p,target))+' m · '+(!auto?'Space to fire':!inLaserRange(target)?'out of range':data.battery===2&&target.sh<=0?'shield depleted · 2 to switch mode':'firing'):'Click to fly   /   Hold Tab to aim'}
