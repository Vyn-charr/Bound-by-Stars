'use strict';
const refuge={x:3700,y:H-3700,radius:3230},rangeZone={x:W-4030,y:H-4030,radius:3550};
function inBubble(v,area,margin=0){return dist(v,area)<=area.radius+margin+1e-6}
function rimPoint(area,a,offset=0){
 const d=area.radius+offset;
 return {x:area.x+d*Math.cos(a),y:area.y-d*Math.sin(a)}
}
function markerRing(area,count){return Array.from({length:count},(_,i)=>rimPoint(area,2*Math.PI*i/count))}

// Each station has its own slow, bounded idle orbit; navigation anchors stay fixed.
function stationMotion(id,amplitude){
 const phase=id*2.39996,u=t*(.22+.013*id)+phase;
 g.translate(amplitude*(.8*Math.sin(u)+.2*Math.cos(u*1.41)),amplitude*(.68*Math.cos(u*1.19)+.23*Math.sin(u*.71+phase)));
 g.rotate(.004*Math.sin(u*.86+phase))
}
const satellites=[
 {name:'Arbor Biosphere',x:1460,y:H-4890,size:780,sy:45,sh:494,width:612,beacon:[155,75]},
 {name:'Helios Array',x:4140,y:H-6320,size:930,sy:65,sh:430,width:637,beacon:[940,96]},
 {name:'Aster Medical',x:2910,y:H-1220,size:640,sy:619,sh:583,width:612,beacon:[331,653]},
 {name:'Freight Terminal',x:6410,y:H-2890,size:780,sy:679,sh:518,width:637,beacon:[778,709]}
];

const rangeHub={x:W-2780,y:H-4400};
const academy={x:W-5690,y:H-3380};
const pads=[[-850,-510],[0,-820],[850,-510],[-580,610],[580,610]].map(([x,y],i)=>({x:rangeHub.x+x,y:rangeHub.y+y,number:i+1}));
// The training field shares the pilot's existing mineral hold.
const pit={x:W-4020,y:H-2120};
const seam=Flight.drillField(W,H);
const foundry=Flight.foundry(W,H);
const forgeArt=bitmap('assets/foundry.webp');
function paintFoundry(){
 const {x,y,w,h}=foundry;
 visibleDocks.push(foundry);
 g.save();g.translate(x,y);
 g.drawImage(forgeArt,-w/2,-h/2,w,h);
 if(!bore?.active)label(0,-1560,'A S H H A R R    /    O R B I T A L   F O U N D R Y','#aceaff');
 g.globalCompositeOperation='lighter';
 glow(0,-511,136,'#16cdeb55');
 g.globalCompositeOperation='source-over';
 g.restore()
}
function containment(v){
 g.save();g.globalCompositeOperation='lighter';
 for(let j=0;j<2;j++){
  g.save();g.rotate(Math.PI*j);
  const arm=v.i===0?398*foundry.scale:354*foundry.scale;
  const pulse=t*2.8+j*1.17+v.id;
  const flux=.78+.14*Math.sin(pulse);
  g.globalAlpha=flux;glow(arm,0,48,'#12bfffda');glow(arm,0,15,'#d4ffff');
  const ray=g.createLinearGradient(arm,0,0,0);
  ray.addColorStop(0,'#c4ffff');ray.addColorStop(.32,'#4edefb');ray.addColorStop(.62,'#6d75ef96');ray.addColorStop(1,'#343bfb00');
  g.strokeStyle=ray;
  for(let strand=-1;strand<=1;strand++){
   g.beginPath();g.moveTo(arm,strand*14);
   for(let k=1;k<=21;k++){
    const u=k/21;
    g.lineTo(arm*(1-u),(1-u)*(strand*14*Math.cos(11*u+pulse)+Math.sin(u*33+pulse*2)*4))
   }
   for(const [w,alpha] of [[18,.09],[7,.21],[strand?1.35:2.8,.94]]){
    g.globalAlpha=flux*alpha;g.lineWidth=w;g.stroke()
   }
  }
  g.restore()
 }
 g.restore()
}
let drillFocus=0,bore=null,drillSerial=0;
function drillBeam(ship,v){
 const ink=crystals[v.i][1],x=v.x,y=v.y,angle=Math.atan2(y-ship.y,x-ship.x);
 const len=dist(ship,v),power=.92+.08*Math.sin(t*16);
 g.save();g.translate(x,y);g.rotate(angle);g.globalCompositeOperation='lighter';
 const gradient=g.createLinearGradient(0,-8,0,8);
 for(const [k,c] of [[0,'00'],[.4,'88'],[.5,'ff'],[.6,'88'],[1,'00']])gradient.addColorStop(k,ink+c);
 g.globalAlpha=power;g.fillStyle=gradient;g.fillRect(-len,-8,len,16);
 g.fillStyle='#e7faff';g.fillRect(-len,-.86,len,1.72);
 glow(0,0,30*power,ink);glow(0,0,13,'#f3feff');
 g.rotate(t*3);for(let j=0;j<3;j++)ring(0,0,12,ink,1.6,j*2.094,j*2.094+1.35);
 for(let j=0;j<14;j++){
  const u=(t*1.85+j*.618)%1;
  g.rotate(2.4);g.globalAlpha=(1-u)**2;g.fillStyle=j%3?ink:'#fff';
  g.fillRect(6+u*(29+j),0,4-u*3,1.6)
 }
 g.restore()
}
function paintDrillField(){
 if(z)return;
 const yard=visibleBase(foundry.x,foundry.y,3250),training=visibleBase(pit.x,pit.y,940);
 if(!yard&&!training)return;
 if(yard)paintFoundry();
 if(training)label(pit.x,pit.y-536,'B A S T I O N    /    D R I L L   R A N G E','#9dcafa');
 for(const v of seam){
  if(!visibleBase(v.x,v.y,v.clamped?475:140))continue;
  const color=crystals[v.i][1],off=t<v.cool;
  g.save();g.translate(v.x,v.y);
  if(!off)glow(0,0,v.r*1.62,color+'38');
  if(v.clamped)containment(v);
  g.save();
  if(bore?.active&&bore.v===v){const k=1+drillFocus*.72;g.scale(k,k)}
  rotatingRock(v,off);g.restore();
  if(!bore?.active&&bore?.v===v)ring(0,0,v.r+7,color+'ac',1.3);
  if(!bore?.active){label(0,v.r+20,off?'Depleted · '+Math.ceil(v.cool-t)+' s':crystals[v.i][0]+'  /  '+v.rank,off?'#95a4af':color);}
  g.restore()
 }
 if(net.enabled)for(const o of net.others)if(seam[o.drill]&&visibleBase(o.x,o.y,260))drillBeam(o,seam[o.drill]);
 if(bore?.active)drillBeam(p,bore.v)
}
const drillUI=document.createElement('section');
drillUI.id='drillPanel';drillUI.hidden=true;
drillUI.innerHTML=`<canvas id="coreAim" width="440" height="440"></canvas><div class="drillRead"><strong id="oreClass"></strong><div id="yieldText"></div><div class="meter"><i id="yieldBar"></i></div><div id="stressText"></div><div class="meter"><i id="stressBar"></i></div><small>Keep the cross inside · Space to collect</small><button id="endBore">Collect · Esc</button></div>`;
document.body.append(drillUI);
const boreCanvas=$('coreAim'),bc=boreCanvas.getContext('2d');
// Mouse movement counters drill drift. No initial jump from the docking click.
function steerBore(e){
 if(!bore?.active)return;
 const last=bore.pointer;
 bore.pointer={x:e.clientX,y:e.clientY};
 if(!last||e.type==='pointerdown')return;
 const k=237/Math.max(1,boreCanvas.getBoundingClientRect().width);
 const x=bore.x+(e.clientX-last.x)*k,y=bore.y+(e.clientY-last.y)*k;
 const f=Math.min(1,100/Math.max(.001,Math.hypot(x,y)));
 bore.x=x*f;bore.y=y*f
}
window.addEventListener('pointermove',steerBore);
boreCanvas.onpointerdown=e=>{boreCanvas.setPointerCapture(e.pointerId);steerBore(e)};
$('endBore').onclick=()=>endBore(false);
function beginBore(v){
 if(t<v.cool)return msg('Deposit depleted');
 if(net.enabled&&net.others.some(o=>o.drill===v.id))return msg('Drill in use');
 if(cruiser()&&data.ore>=1500)return msg('Cargo hold full');
 cancelExtraction();clearLock();steering=null;
 bore=Flight.newDrill(v,++drillSerial);dest=bore.route;
 msg('Approaching '+crystals[v.i][0]+' · Class '+v.rank)
}
function closeDrill(){
 if(bore&&dest===bore.route)dest=null;
 bore=null;drillUI.hidden=true;document.body.classList.remove('drilling')
}
function applyDrillResult(result){
 if(bore?.key===result.key)closeDrill();
 if(result.denied)return msg('Drill unavailable');
 if(result.broken)return msg('Drilling failed · All ore lost');
 const name=crystals[result.i][0];
 if(result.core)coreHold()[result.i]++;
 const kept=result.amount?collectMineral(result.i,result.amount):0;
 if(result.core){
  save();
  msg(name+' +'+kept+' t   ·   '+name+' Core +1')
 }else if(!kept)msg('No ore collected')
}
function syncDrills(s){
 for(const v of seam)v.cool=0;
 for(const [id,seconds] of s.depleted||[])seam[id].cool=t+seconds;
 const state=s.self.boreState;
 if(bore&&state&&state[0]===bore.key){
  bore.age=state[1]+net.rtt/2000;bore.depth=state[2];bore.heat=state[3]
 }
}
function endBore(interrupted=true){
 if(!bore)return;
 const b=bore;closeDrill();
 if(!b.active)return;
 if(net.enabled){if(!interrupted)net.collectKey=b.key;net.flush?.();return}
 const result=Flight.drillYield(b,interrupted);
 if(result.amount||result.broken)b.v.cool=t+60;
 applyDrillResult(result)
}
function drillTick(dt){
 if(!bore)return;
 const b=bore,v=b.v;
 if(z||data.death||transit||dlg.open||document.hidden||steering||(dest&&dest!==b.route)){endBore();return}
 if(!b.active){
  if(t<v.cool){closeDrill();return msg('Deposit depleted')}
  if(dist(p,b.route)>2||net.enabled&&!net.arrived(b.route)){if(!dest)endBore();return}
  b.active=true;dest=null;drillUI.hidden=false;keys={};document.body.classList.add('drilling');
  $('oreClass').textContent=crystals[v.i][0]+'  /  '+v.rank;
  drillUI.style.setProperty('--ore',crystals[v.i][1])
 }
 if(dist(p,b.route)>42){endBore();return}
 p.a=Math.atan2(v.y-p.y,v.x-p.x);
 if(net.enabled)b.age+=dt;
 else if(Flight.drillStep(b,dt)){endBore(false);return}
 renderDrill(b)
}
function renderDrill(b){
 const v=b.v,u=Flight.drillTarget(v,b.age),layer=Flight.drillLayer(b);
 const dx=b.x-u.x,dy=b.y-u.y,d=Math.hypot(dx,dy),r=layer.radius;
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const danger=smooth((d-r+2)/8);
 const tint=(alpha)=>'rgba('+Math.round(144+111*danger)+','+Math.round(222-85*danger)+','+Math.round(248-145*danger)+','+alpha+')';
 bc.setTransform(1.86,0,0,1.86,220,220);bc.clearRect(-119,-119,238,238);
 bc.save();
 bc.globalAlpha=smooth(b.age/.22)*(1-smooth((b.depth-.98)/.02));
 function circle(radius,fill,line,width=1){
  bc.beginPath();bc.arc(0,0,radius,0,2*Math.PI);
  if(fill){bc.fillStyle=fill;bc.fill()}
  if(line){bc.strokeStyle=line;bc.lineWidth=width;bc.stroke()}
 }
 // Stationary inner divisions. Only the part of the active band still left is drawn.
 circle(r,'#030d18dc');
 for(let i=layer.index;i<layer.count;i++){
  const outer=Math.min(100-i*13,r),inner=i===layer.count-1?0:87-i*13;
  const band=bc.createRadialGradient(0,0,inner,0,0,Math.max(inner+.001,outer));
  band.addColorStop(0,'#07152273');
  band.addColorStop(1,i%2?'#29536b77':'#0e273868');
  bc.beginPath();bc.arc(0,0,outer,0,Math.PI*2);
  if(inner>0)bc.arc(0,0,inner,0,Math.PI*2,true);
  bc.fillStyle=band;bc.fill('evenodd');
  if(i>layer.index)circle(outer,null,tint(.32*smooth((r-outer)/5)),.88);
 }
 circle(r,null,tint(.12),3);
 circle(r,null,tint(.78),1.05);
 const light=bc.createRadialGradient(0,0,.4,0,0,15);
 light.addColorStop(0,'#fff');light.addColorStop(.17,'#c4eeff');light.addColorStop(.48,'#50bfff80');light.addColorStop(1,'#188dff00');
 circle(15,light);circle(7,null,'#a5dfff8c',.7);
 // The four glass inserts rotate within the stationary bezel.
 const k=Math.min(1,102/Math.max(1,d));
 bc.translate(dx*k,dy*k);
 circle(13.2,'#041725b8','#020b14ce',2);
 circle(13.2,null,tint(.72),.85);
 bc.rotate(Flight.drillSpin(b.age,Flight.drillDuration(v)));
 bc.lineCap='round';
 for(let i=0;i<4;i++){
  bc.beginPath();bc.moveTo(0,6.4);bc.lineTo(0,11.3);
  bc.strokeStyle='#00121f';bc.lineWidth=5.1;bc.stroke();
  bc.strokeStyle=tint(.98);bc.lineWidth=3.65;bc.stroke();
  bc.strokeStyle='#19445b';bc.lineWidth=1.65;bc.stroke();
  bc.rotate(Math.PI/2)
 }
 circle(2.8,'#041624e6','#061320',2.6);
 circle(2.8,null,'#dafaff',1.1);
 bc.restore();
 $('yieldText').textContent=Math.floor(b.depth*v.units)+' / '+v.units+' t'+(v.grade===3&&layer.index===6?'  ·  CORE':'');
 $('yieldBar').style.width=b.depth*100+'%';$('stressBar').style.width=(1-b.heat)*100+'%';
 $('stressText').textContent='Layer '+(layer.index+1)+' / '+layer.count+'   ·   Integrity '+Math.ceil((1-b.heat)*100)+'%';
}
function atAcademy(v,margin=0){
 return Math.hypot((v.x-academy.x)/(855+margin),(v.y-academy.y-180)/(535+margin))<=1
}
function inRangeZone(v,margin=0){
 return inBubble(v,rangeZone,margin)
}
const rangeBuoys=markerRing(rangeZone,44);
function drawAcademy(){
 battleStation();
 rangeBuoys.forEach((v,i)=>{if(visibleBase(v.x,v.y,80))safeBuoy(v,i)});
 for(const pad of pads){
  if(!visibleBase(pad.x,pad.y,350))continue;
  g.save();g.translate(pad.x,pad.y);
  for(let i=0;i<8;i++){
   g.rotate(Math.PI/4);ring(0,0,255,'#efbc614a',1.5,-.21,.21);
   g.fillStyle='#ffcb75b0';g.fillRect(249,-1,12,2);glow(255,0,9,'#ffbc5f83')
  }
  g.restore()
 }
 if(visibleBase(rangeHub.x,rangeHub.y,300))label(rangeHub.x,rangeHub.y,'B A S T I O N    /    FLIGHT RANGE','#ffcf81')
}
let protectedAreas=[],portalRings=[],watchPost=null;
function transitAnchor(gate){return {x:gate.x-watchOffset,y:gate.y+190,radius:900}}
function setupProtection(){
 portalRings=gates.map(gate=>({x:gate.x,y:gate.y,radius:1250}));
 watchPost=null;
 if(z===0){
  watchPost=transitAnchor(gates[0]);
  portalRings.push(watchPost)
 }
 protectedAreas=z===0?[refuge,rangeZone,Flight.foundry(),...portalRings]:portalRings
}
function sanctuary(v,margin=0){
 for(const area of protectedAreas){
  const dx=v.x-area.x,dy=v.y-area.y,r=area.radius+margin;
  if(dx*dx+dy*dy<=r*r+.00001)return area
 }
 return null
}
const buoys=markerRing(refuge,40);
function practiceTargets(){return pads.map(v=>({...v,dummy:true,k:0,sh:0,hp:Infinity,max:Infinity,impacts:[]}))}
function visibleBase(x,y,r){return x+r>cam.x&&x-r<cam.x+cw&&y+r>cam.y&&y-r<cam.y+ch}
function safeBuoy(v,i){
 const phase=i*.59,wave=(.5+.5*Math.cos(t*2.7-phase))**3;
 g.save();g.translate(v.x,v.y+1.6*Math.sin(t*.72+phase));g.rotate(.038*Math.sin(t*.55+phase));
 paintLayers(7,v.x,v.y);
 g.globalCompositeOperation='lighter';
 glow(0,-15,15+19*wave,'rgba(28,255,215,'+(.14+.39*wave)+')');
 glow(0,-15,4+8*wave,'#90fff6a6');
 g.restore();if(i%4===0)label(v.x,v.y+48,'SAFE ZONE','#78e6d1')
}

function portDistrict(){
 satellites.forEach(satelliteView);
 drawAcademy();
 buoys.forEach((v,i)=>{if(visibleBase(v.x,v.y,80))safeBuoy(v,i)})
}
function districtRadar(r,sx,sy){
 // Downsample each actual station texture once, preserving its aspect ratio.
 function stamp(img,x,y,w,h){
  let source=img;
  while(source.width>w*4&&source.height>h*4){
   const half=document.createElement('canvas');
   half.width=Math.ceil(source.width/2);half.height=Math.ceil(source.height/2);
   half.getContext('2d').drawImage(source,0,0,half.width,half.height);
   source=half
  }
  r.save();
  r.drawImage(source,x-w/2,y-h/2,w,h);
  r.shadowBlur=0;r.globalCompositeOperation='screen';r.globalAlpha=.85;
  r.drawImage(source,x-w/2,y-h/2,w,h);
  r.restore()
 }
 r.save();r.shadowBlur=3;r.shadowColor='#000a';
 
 if(forgeArt.naturalWidth){
  stamp(forgeArt,foundry.x*sx,foundry.y*sy,foundry.w*sx,foundry.h*sy);
  r.save();r.shadowBlur=0;r.globalAlpha=1;r.globalCompositeOperation='source-over';
  r.fillStyle='#9fa7b1';r.strokeStyle='#d5dbe1';r.lineWidth=.45;
  for(const wall of Flight.walls){
   r.beginPath();for(const e of wall)r.lineTo(e.x*sx,e.y*sy);
   r.closePath();r.fill();r.stroke()
  }
  r.restore();
  for(const v of seam)if(v.clamped){r.fillStyle=crystals[v.i][1];r.beginPath();r.arc(v.x*sx,v.y*sy,1.65,0,Math.PI*2);r.fill()}
 }
 const anchors=[{x:base.x+portShift,y:base.y},transitAnchor(chartGates[0][0]),academy,...satellites];
 anchors.forEach((a,i)=>{
  const im=navArt[i],sheet=scenery[i];
  if(im.naturalWidth)stamp(im,a.x*sx,a.y*sy,sheet.w*sx/dockDepth,sheet.h*sy/dockDepth)
 });
 r.restore();
 r.save();r.strokeStyle='#ffc36d';r.lineWidth=1.5;
 r.save();r.translate(pit.x*sx,pit.y*sy);r.rotate(.785);r.fillStyle="#87dcff";r.fillRect(-2.4,-2.4,4.8,4.8);r.restore();
 for(const v of pads){r.beginPath();r.arc(v.x*sx,v.y*sy,2.7,0,Math.PI*2);r.stroke()}
 r.restore()
}
