'use strict';
function broadcast(text){
 if(prefs.radio?.open===false)return;
 msg(text);
 for(const line of $('msg').children)if(line.textContent===text)line.dataset.radio='1'
}
function eventFeed(sx,sy){
 const active=z===0&&convoy.members.length>0;
 let label='Listening…',note='No active events',state='idle';
 if(active){
  const point=convoy.members.find(e=>!e.slot)||convoy.members.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
  const d=Math.round(dist(point,p));
  r.save();r.translate(point.x*sx,point.y*sy);
  r.strokeStyle='#ffe260';r.lineWidth=2.3;r.shadowColor='#ffb400';r.shadowBlur=5;
  r.globalAlpha=.65+.24*Math.sin(t*3);r.beginPath();r.arc(0,0,8+Math.sin(t*3),0,2*Math.PI);r.stroke();
  r.globalAlpha=1;r.fillStyle='#ffdf39';r.strokeStyle='#392507';r.beginPath();r.arc(0,0,4.6,0,2*Math.PI);r.fill();r.stroke();r.restore();
  if(convoy.members.some(e=>dist(e,p)<=1400))convoy.identified=true;
  state='active';label='New event nearby';note='Follow the yellow signal';
  if(convoy.identified){
   label='Ferium convoy';
   note='Destroy flagship   '+Number(point.slot!==0)+'/1\nDestroy interceptors   '+(6-convoy.members.filter(e=>e.slot).length)+'/6';
  }
  $('band').textContent=ids[z]+'   /   '+d.toLocaleString('en-US')+' m'
 }else{
  $('band').textContent=ids[z]+'   /   LIVE';
  if(z===0&&t<convoy.until){label=convoy.outcome;note='Ferium convoy';state='end'}
 }
 const transport=fleetView.allies.find(s=>s.role==='Freighter');
 if(transport){
  const range=dist(transport,p);
  r.save();r.fillStyle='#ffdc49';r.strokeStyle='#2a2116';r.lineWidth=1.5;
  r.beginPath();r.arc(transport.x*sx,transport.y*sy,5,0,Math.PI*2);r.fill();r.stroke();r.restore();
  if(!active||range<=1500){
   state='active';label=transport.landing?'Freighter · Docking':'Freighter · Foundry';
   note='Stay within 1,500 m · '+Math.min(10,fleetView.seconds||0)+'/10 s\n350 cr · ETA '+Math.floor(transport.eta/60)+':'+String(transport.eta%60).padStart(2,'0')+'';
   $('band').textContent='2-1 / '+Math.round(range)+' m'
  }else note+='\nFreighter · '+Math.round(range)+' m'
 }
 const box=panels.radio;
 if(box.hidden)return;
 if($('signal').textContent!==label){$('signal').textContent=label;box.dataset.state=state}
 if($('orders').textContent!==note)$('orders').textContent=note
}
