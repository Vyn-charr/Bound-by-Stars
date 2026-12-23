'use strict';
const reinforcements=[];
let patrolCheck=0;
function checkPopulation(dt){
 if((patrolCheck-=dt)>0)return;
 patrolCheck=.6;
 const ships=en.filter(o=>!o.raid&&!o.dummy&&!o.escort&&!o.testShip);
 const missing=currentSector.definition.patrols-ships.length-reinforcements.length;
 for(let i=0;i<missing;i++)reinforcements.push({wait:rand(.4,1.8),boss:hasFlagship()&&!ships.some(o=>o.k===3)&&!reinforcements.some(q=>q.boss)});
}
function warpClear(v){
 const dx=v.x-p.x,dy=v.y-p.y;
 return (Math.abs(dx)>innerWidth*.5/Math.max(minFlightZoom,flightZoom)+72||Math.abs(dy)>innerHeight*(dy<0?.53:.47)/Math.max(minFlightZoom,flightZoom)+72)
  &&dist(v,p)>650&&v.x>320&&v.x<W-320&&v.y>320&&v.y<H-320
  &&!sanctuary(v,400)&&gates.every(q=>dist(v,q)>580)
  &&en.every(o=>dist(o,v)>230)&&reinforcements.every(q=>!q.ship||dist(q.ship,v)>260)
}
function warpPoint(){
 for(let n=0;n<128;n++){
  const spot={x:rand(340,W-340),y:rand(340,H-340)};
  if(warpClear(spot))return spot
 }
 return null
}
function advanceWarps(dt){
 for(let i=reinforcements.length-1;i>=0;i--){
  const q=reinforcements[i];
  if((q.wait-=dt)>0)continue;
  if(!q.ship){
   const e=q.ship=spawn(serial+3,q.boss);if(!e)continue;
   q.age=0;e.a=e.visual=Math.atan2(e.goal.y-e.y,e.goal.x-e.x);
  }
  q.age+=dt;
  if(q.age<1.15)continue;
  const e=q.ship;
  e.vx=190*Math.cos(e.a);e.vy=190*Math.sin(e.a);e.joinAt=t+4;e.cd=Math.max(e.cd,.8);
  e.arrived=t;en.push(e);reinforcements.splice(i,1)
 }
}
// One low-contrast engine haze per transition, drawn from a shared texture.
// Source-over limits peak brightness even where several ships overlap.
const arrivalHaze=(()=>{
 const c=document.createElement('canvas');c.width=c.height=192;
 const q=c.getContext('2d'),grad=q.createRadialGradient(96,96,0,96,96,96);
 for(const [r,col] of [[0,'#90d5ff9c'],[.22,'#4fafff70'],[.5,'#327de535'],[.8,'#234c9b0c'],[1,'#162c6900']])grad.addColorStop(r,col);
 q.fillStyle=grad;q.fillRect(0,0,192,192);return c
})();
function transitionLight(x,y,a,u,size=100){
 if(!(u>0&&u<1))return;
 g.save();g.globalCompositeOperation='source-over';g.globalAlpha=.46*Math.sin(Math.PI*u)**2;
 g.translate(x,y);g.rotate(a);g.drawImage(arrivalHaze,-1.4*size,-.58*size,2*size,1.16*size);g.restore()
}
function warpLight(e,age){
 if(age>=2.35||age<=0||e.k==null)return;
 const u=Math.min(1,age/1.15),offset=350*(1-u)**2;
 const x=e.x-offset*Math.cos(e.a),y=e.y-offset*Math.sin(e.a);
 if(Math.abs(x-cam.x-cw/2)>cw/2+180||Math.abs(y-cam.y-ch/2)>ch/2+180)return;
 transitionLight(x,y,e.a,age/2.35);
 if(u<1){
  g.save();g.globalAlpha=u*u*(3-2*u);drawShip({...e,x,y},false);g.restore()
 }
}
function drawWarps(){
 if(z===0&&convoy.arrival&&t-convoy.arrival<1.2)for(const e of convoy.members)warpLight(e,1.15+t-convoy.arrival);
 for(const q of reinforcements)if(q.ship)warpLight(q.ship,q.age);
 for(const e of en)if(e.arrived!=null&&t-e.arrived<1.2)warpLight(e,1.15+t-e.arrived)
}
function populate(){
 en=currentSector.en;en.length=0;wingClock=0;reinforcements.length=0;
 const limit=currentSector.definition.patrols-Number(hasFlagship());
 patrolCheck=.5;
 for(let i=0;i<currentSector.definition.patrols;i++){
  const boss=i===limit,e=spawn(i,boss);
  if(e)en.push(e);else reinforcements.push({wait:.25,boss})
 }
}
function detachShip(e){
 if(!e.wing)return;
 const w=e.wing;
 w.members=w.members.filter(o=>o!==e);
 e.wing=null;
 if(w.members.length===1)leaveWing(w.members[0])
}
function leaveWing(e){
 e.wing=null;e.joinAt=t+rand(6,14);e.goal=patrolGoal(e,1650,3400)
}
function wingOrders(dt,safe){
 wingClock-=dt;
 if(wingClock<=0){
  wingClock=.65;
  const wings=new Set(en.map(e=>e.wing).filter(Boolean));
  for(const w of wings){
   w.members=w.members.filter(e=>e.hp>0);
   if(w.members.length<2||t>=w.until){
    for(const e of w.members)leaveWing(e);
    continue
   }
   for(const e of w.members.slice(1))if(dist(e,w.members[0])>2000){leaveWing(e);w.members.splice(w.members.indexOf(e),1)}
   if(w.members.length===1)leaveWing(w.members[0]);
  }
  for(const e of en){
   if(e.wing||e.dummy||e.provoked||t<e.joinAt)continue;
   let nearest=null,best=1850;
   for(const o of en){
    if(o===e||o.dummy||o.provoked||t<o.joinAt||o.wing?.members.length>=4)continue;
    const d=dist(e,o);if(d<best){nearest=o;best=d}
   }
   if(!nearest)continue;
   if(nearest.wing){e.wing=nearest.wing;e.wing.members.push(e)}
   else joinWing([nearest,e])
  }
 }
 for(const e of en){
  if(e.dummy)continue;
  if(e.provoked&&(safe||p.hp<=0||dist(e,p)>pursuitRange))standDown(e);
  e.contact=e.alert=!!e.provoked&&!e.stun&&!safe
 }
}
function steerEnemy(e,heading,speed,side,dt){
 NPC.steer(e,heading,speed,side,dt,{en,z,sanctuary,patrolGoal})
}
