'use strict';
function outside(o){return o.x<0||o.y<0||o.x>W||o.y>H}
function returnVector(o){
 return {x:o.x<0?100-o.x:o.x>W?W-100-o.x:0,y:o.y<0?100-o.y:o.y>H?H-100-o.y:0}
}
function radiationGuide(){
 if(data.death||!outside(p))return;
 const dir=returnVector(p),a=Math.atan2(dir.y,dir.x),pulse=.5+.5*Math.sin(t*5);
 g.save();g.translate(p.x,p.y);g.scale(1/flightZoom,1/flightZoom);
 const gap=62*flightZoom+46;
 g.save();g.rotate(a);g.lineWidth=3.6;g.lineJoin='round';g.lineCap='round';
 g.shadowColor='#ff5600';g.shadowBlur=8;
 for(let j=0;j<3;j++){
  const f=(t*1.25+j/3)%1,x=gap+f*62;
  g.globalAlpha=Math.sin(f*Math.PI);g.strokeStyle=j===0?'#fff5cf':'#ffb25f';
  g.beginPath();g.moveTo(x-9,-10);g.lineTo(x,0);g.lineTo(x-9,10);g.stroke()
 }
 g.restore();g.font='bold 12px "Segoe UI",sans-serif';g.textAlign='center';
 g.shadowColor='#100701';g.shadowBlur=4;g.fillStyle=pulse>.5?'#ffae60':'#ffdfae';
 const left=Math.max(0,graceSeconds-exposure);
 g.fillText(left>0?'RADIATION  •  DAMAGE IN '+left.toFixed(1)+' s':'RADIATION  •  RETURN TO SECTOR',0,dir.y<0?gap+25:-gap+10);
 g.restore()
}
function update(dt){if(jumpStep(dt)){if(!net.enabled)advanceTransit(dt);return}
 if(data.switchTime>1e-8&&data.switchTime<dt-1e-8&&cruiser()){
  const first=data.switchTime;update(first);if(!data.death)update(dt-first);return
 }
 updateFlight(dt);if(!data.death)switchTick(dt)
}
function updateFlight(dt){
 empCD=Math.max(0,empCD-dt);
 drillFocus+=((bore?.active?1:0)-drillFocus)*(1-Math.exp(-dt*13));
 const cameraZoom=bore?.active?innerHeight*.30/(bore.v.r+108):desiredZoom;
 if(flightZoom!==cameraZoom){
  flightZoom+=(cameraZoom-flightZoom)*(1-Math.exp(-dt*13));
  if(Math.abs(flightZoom-cameraZoom)<.0001)flightZoom=cameraZoom;
 }
 const px=p.x,py=p.y;t+=dt;driftOre();tickLauncher(dt);shotcd=laserClock(shotcd,dt);rktcd-=dt;const speedNow=cruise();
 drain(0,dt);drain(1,dt);quiet-=dt;let dx=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),dy=+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);let remaining=Infinity;if(dx||dy){cancelExtraction();dest=null}else{let go;
 if(steering&&(steering.active||performance.now()-steering.start>=140)){
  steering.active=true;dest=null;go=flightPoint({clientX:steering.x,clientY:steering.y});
 }else go=dest;if(go){[dx,dy,remaining]=steering?.active?Flight.direction(p.x,p.y,[go.x,go.y]):Flight.course(z,p.x,p.y,[go.x,go.y]);if(remaining<.001||(net.enabled&&remaining<1&&dist(p,go)<1)){dx=dy=0;if(!net.enabled||!dest||net.arrived(dest))dest=null}}}let l=Math.hypot(dx,dy);
 const [mx,my,travel]=Flight.move(z,p.x,p.y,l?dx/l:0,l?dy/l:0,drive,data.ship,dt,speedNow,l?remaining:0,!!dest);
 if(net.enabled){
  net.goal=dest&&Number.isFinite(remaining)?[dest.x,dest.y]:null;
  net.motion=l?[dx/l,dy/l,Math.min(remaining,100000)]:[0,0,0]
 }
 p.x+=mx;p.y+=my;if(l){if(!net.enabled||remaining>3)p.a=Math.atan2(dy,dx)}Flight.constrain(z,p);p.moving=travel>.0001;p.velocity={x:mx/dt,y:my/dt};
if(net.enabled){
  net.update(dt,px,py);return
 }
if(outside(p)){
 const remaining=Math.max(0,graceSeconds-exposure);
 exposure=Math.min(graceSeconds,exposure+dt);
 if(graceSeconds-exposure<1e-8)exposure=graceSeconds;
 const harmful=Math.max(0,dt-remaining);
 if(harmful>1e-8){
  lastHit=t;p.hp=Math.max(0,p.hp-hpMax()*harmful/5);
  if(p.hp<1e-6){killed({name:'radiation'});return}
 }
}else exposure=0;
if(target&&!validLock(target))clearLock();else if(auto&&!canAttack(target))ceaseFire();
if(target)p.a=Math.atan2(target.y-p.y,target.x-p.x);
flightFX(p,playerHull(data.ship),dt,px,py);
if(target&&auto&&inLaserRange(target)&&shotcd<=1e-8)fireVolley(target);
const velocity={x:(p.x-px)/Math.max(dt,.00001),y:(p.y-py)/Math.max(dt,.00001)};
const movingTarget=p.x!==px||p.y!==py;
const safe=!!sanctuary(p);
if(safe)stationRepair(dt);
updateConvoy();advanceFleet(dt);if(data.death)return;checkPopulation(dt);wingOrders(dt,safe);
for(const e of en){
 const oldX=e.x,oldY=e.y,focus=e.raid?e.raidFocus:p;
 if(e.raid)e.alert=e.contact=true;
 NPC.step(e,{dt,t,z,focus,en,patrolGoal,sanctuary,aimVelocity:focus===p?velocity:focus.velocity,
  inMotion:focus===p?movingTarget:focus.moving,engage:e.alert&&(e.raid||z!==0||e.provoked===true),
  post:slot=>Encounters.post(slot,t-convoy.start+.48),
  fire(o,v){if(v===p)hostileVolley(o);else if(dist(o,p)<2300)beginVolley(o,v,4,0)}
 });
 if(data.death)return;
 if(visibleBase(e.x,e.y,500))flightFX(e,e.k+4,dt,oldX,oldY)
}
for(const b of shots){
 b.ttl-=dt;
 if(!en.includes(b.to)){b.ttl=0;continue}
 animateArc(b,dt)
}
shots=shots.filter(b=>b.ttl>0);
advanceBursts();
for(const f of fx){
 if(f.victim===p&&safe){f.life=0;continue}
 if(f.life>f.duration*(1-1/1.64)){f.ex=f.victim.x;f.ey=f.victim.y}
 f.life-=dt
}
fx=fx.filter(f=>f.life>0);
gatherOrbit(dt);
for(const d of drops)if(dist(p,d)<65){d.amt-=collectMineral(0,d.amt);d.gone=d.amt===0}
drops=drops.filter(d=>!d.gone);if(t-lastHit>6)p.sh=Math.min(shMax(),p.sh+dt*shMax()*.04);if(data.death)return;advanceWarps(dt);

}
