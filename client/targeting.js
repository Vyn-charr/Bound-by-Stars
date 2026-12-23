'use strict';
let steering=null;
let gates=[],transit=null,arrival=null;

const graceSeconds=5;let exposure=0;
let mapEntered=-100;
function mapCaption(){
 const age=t-mapEntered;
 if(age<0||age>=3.2||data.death||dlg.open)return;
 const fade=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const intro=fade(age/.52),out=fade((age-2.16)/1.04);
 g.save();g.scale(1/flightZoom,1/flightZoom);
 const size=clamp(innerWidth*.03,22,42);
 g.translate(innerWidth*.5,Math.max(88,innerHeight*.215)+12*(1-intro)-7*out);
 g.globalAlpha=intro*(1-out);g.textAlign='center';g.textBaseline='middle';
 g.font='600 '+size+'px "Segoe UI",sans-serif';
 g.shadowColor='#239cff';g.shadowBlur=14;g.fillStyle='#eef9ff';
 const title=ids[z]+' MAP';
 g.fillText(title,0,0);
 const edge=g.measureText(title).width/2+14;
 for(const sign of [-1,1]){
  const end=edge+size*2.15*intro;
  const line=g.createLinearGradient(sign*edge,0,sign*end+sign*.01,0);
  line.addColorStop(0,'#96dbff');line.addColorStop(1,'#58aaff00');
  g.fillStyle=line;g.fillRect(sign*edge,0,sign*(end-edge),1)
 }
 g.restore()
}
const bursts=[],pairTimes=[0,.11,.38,.64],volleyInterval=1;
function cancelPlayerBurst(){
 for(let i=bursts.length-1;i>=0;i--)if(bursts[i].source===p)bursts.splice(i,1)
}
function sector(n,from=-1,position=null){failures.length=0;for(const e of convoy.members)standDown(e);cancelExtraction();oreFlight=null;bursts.length=0;mapEntered=from>=0?t:-100;transit=arrival=null;exposure=0;if(data.battery!==3)data.battery=0;p.hover=p.lift=p.tilt=0;p.wingPair=null;p.flareAt=null;p.wake=[];p.visual=p.a;p.speedFX=0;steering=null;z=n;departingShips.length=0;fleetView=net.enabled?{allies:[]}:localFleet.snapshot(p,z);currentSector=new Entities.Sector(z);gates=currentSector.gates;setupProtection();Object.assign(p,position?{x:position.x,y:position.y}:from<0?start:{x:gates.find(v=>v.to===from).x+92,y:gates.find(v=>v.to===from).y+50});populate();returnConvoy();
 if(z===0)en.push(...practiceTargets());drops=[];shots=[];fx=[];smokeDots.length=0;target=null;auto=false;dest=null;quiet=2;rocks=sectorRocks(z);$('zone').textContent='SECTOR '+ids[z];$('name').textContent=zones[z];$('danger').textContent=['FLEET TERRITORY','MINING BELT','PATROL ZONE','ENEMY TERRITORY','EXTREME DANGER','TRANSIT SECTOR'][z]}
sector(0);
function combatTargets(){
 const list=z?en.slice():[...departingShips,...fleetView.allies,...en];
 return net.enabled?list.concat(net.others):list
}
function friendlyShip(e){
 return !!e&&!z&&(fleetView.allies.includes(e)||departingShips.includes(e))
}
function validLock(e){
 if(!e||!Number.isFinite(e.x)||!Number.isFinite(e.y)||dist(p,e)>=Flight.lockLimit)return false;
 if(friendlyShip(e))return e.fade>0&&(e.landing||0)<.81;
 return e.hp>0&&(en.includes(e)||(net.enabled&&net.others.includes(e)))
}
function canAttack(e){
 if(!validLock(e)||friendlyShip(e)||(!z&&Flight.inWorks(p)))return false;
 return en.includes(e)||(!sanctuary(p)&&!sanctuary(e))
}
function protectedMessage(){return msg(friendlyShip(target)?'Friendly ship · Weapons locked':'Demilitarized zone')}
function contactMarker(s,r){
 if(target!==s)return;
 for(let i=0;i<4;i++)ring(s.x,s.y,r,'#70d8ff',2/flightZoom,i*Math.PI/2+.38,i*Math.PI/2+1.19)
}
const aim={cursor:null,r:76,held:'',pick:null};
function stopAim(){aim.held='';aim.pick=null}
function ceaseFire(){cancelPlayerBurst();auto=false;stopAim()}
function clearLock(){ceaseFire();target=null}
let empCD=0;
const pulses=[];
function showPulse({x,y}){
 pulses.push({x,y,zone:z,start:t});
 for(let i=bursts.length-1;i>=0;i--){
  const source=bursts[i].source;
  if(source.stun>0)bursts.splice(i,1)
 }
}
function useEMP(){
 if(!p.has("emp"))return;
 if(empCD>0||transit||data.death||!data.pilot)return;
 empCD=Flight.empCooldown;
 if(net.enabled)net.action('emp');
 else{
  for(const e of en)if(!e.dummy&&dist(p,e)<=Flight.empRadius)Flight.stun(e);
  showPulse(p)
 }
 syncTray()
}
function paintPulse(){
 g.save();g.globalCompositeOperation='lighter';
 for(let i=pulses.length-1;i>=0;i--){
  const {x,y,zone,start}=pulses[i],u=(t-start)/.7;
  if(zone!==z||u>=1){pulses.splice(i,1);continue}
  const rad=Flight.empRadius*(1-(1-u)**2);
  g.globalAlpha=(1-u)**1.3;
  const fill=g.createRadialGradient(x,y,0,x,y,rad+1);
  for(const [at,c] of [[0,'#326bff0b'],[.8,'#3854ff12'],[.966,'#338aff55'],[.985,'#92faffcc'],[1,'#558aff00']])fill.addColorStop(at,c);
  g.fillStyle=fill;g.fillRect(x-rad,y-rad,2*rad,2*rad)
 }
 g.restore()
}
function startFire(){
 if(!validLock(target))return;
 if(!canAttack(target))return protectedMessage();
 if(!laserFor(data.ship))return msg('No lasers installed · Visit the hangar');
 auto=true
}
function quickFire(){
 if(auto){ceaseFire();return}
 stopAim();
 if(validLock(target)){startFire();return}
 target=null;aim.held='Space';scanAim(true)
}
function scanAim(first=false){
 if(!aim.held||!aim.cursor)return;
 const center=flightPoint(aim.cursor),radius=aim.r*cw/c.getBoundingClientRect().width;
 const list=combatTargets().filter(e=>(aim.held==='Space'?canAttack(e):validLock(e))&&dist(e,center)<=radius&&e.x>=cam.x-shakeX&&e.x<=cam.x+cw-shakeX&&e.y>=cam.y-shakeY&&e.y<=cam.y+ch-shakeY);
 if(!list.length){
  aim.pick=null;
  if(first&&aim.held==='Tab'){auto=false;target=null}
  return
 }
 if(!first&&list.includes(aim.pick))return;
 const prev=list.indexOf(target);
 aim.pick=prev<0?list[Math.floor(Math.random()*list.length)]:list[(prev+(first?1:0))%list.length];
 if(aim.held==='Space'){
  choose(aim.pick,true);stopAim()
 }else if(aim.pick!==target)choose(aim.pick)
}
function aimOverlay(){
 if(!aim.held||!aim.cursor||dlg.open||transit||data.death)return;
 scanAim();
 const a=flightPoint(aim.cursor),u=cw/c.getBoundingClientRect().width;
 g.save();g.translate(a.x,a.y);g.scale(u,u);
 const col=aim.pick?'#ffbf81':'#85e2ff';
 const halo=g.createRadialGradient(0,0,0,0,0,aim.r);
 halo.addColorStop(0,col+'05');halo.addColorStop(.82,col+'13');halo.addColorStop(1,col+'36');
 g.fillStyle=halo;g.beginPath();g.arc(0,0,aim.r,0,Math.PI*2);g.fill();
 ring(0,0,aim.r,col+'b0',1.25);
 for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillStyle=col;g.fillRect(aim.r-7,-1,10,2);g.fillRect(4,-.7,6,1.4)}
 g.restore()
}
c.addEventListener('pointerleave',()=>{aim.cursor=null;aim.pick=null});
function rememberCursor(e){aim.cursor={clientX:e.clientX,clientY:e.clientY}}
function choose(e,fire=false){
 if(!validLock(e))return;
 if(e!==target)auto=false;
 target=e;
 if(!canAttack(e)){auto=false;cancelPlayerBurst();return msg(friendlyShip(e)?'Target locked · '+e.role+' · Friendly':'Target locked · Demilitarized zone')}
 if(fire)startFire();
 if(!fire||auto)msg(auto?'Target locked · Firing':'Target locked · Space to fire · Ctrl for rocket')
}
function laser(){
 if(auto){ceaseFire();return}
 if(!validLock(target))return msg('Click a target or hold Space to aim and fire');
 startFire()
}
function boost(){
 if(!p.has("boost"))return;
 if(data.death||transit)return;
 drive.on=!drive.on;syncTray()
}
function hit(e,amt){if(net.enabled)return;if(!en.includes(e))return;
 if(e.dummy){e.impacts.push({at:t,damage:Math.round(amt)});e.impacts=e.impacts.slice(-5);return}
 if(amt>0)provoke(e);
 applyDamage(e,amt);if(e.hp<=0){detachShip(e);en.splice(en.indexOf(e),1);downShip(e);if(e.raid){if(target===e)clearLock();data.kills++;progress("kill",false);return}if(e.testShip){if(target===e)clearLock();return}data.cash+=24+e.k*18+(z===5?1:z)*6;data.kills++;msg('Target destroyed');progress('kill',e.k===3);if(target===e){target=null;auto=false}if(e.escort){removeGuard(e);return}reinforcements.push({wait:rand(5,10),boss:e.k===3});if(en.filter(o=>!o.dummy).length<4)for(const q of reinforcements.slice(0,4))q.wait=Math.min(q.wait,.3)}}
