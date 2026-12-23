'use strict';
const NPC=(()=>{
 const node=typeof module!=='undefined';
 const model=node?require('./entities'):Entities;
 const rules=node?require('./rules'):Flight;
 const patterns=node?require('./encounters'):Encounters;
 const galaxy=node?require('./galaxy'):{W,H,dist,rand,clamp};
 function spawn(v,z,i,boss,kind,t,id,patrolGoal){
 const {rand}=galaxy;
 const {tier,elite}=model.sectors[z],k=kind??(boss?3:z===4?1+i%2:(i+tier)%Math.min(3,tier+1));
 const [hull,barrier,low,high]=rules.hostileStats[k];
 const hp=Math.round(hull*elite),shield=Math.round(barrier*elite);
 return new model.Ship(k+4,"ai","hostile",{...v,...(z===0?patterns.neutral():{}),k,hp,low,high,sh:shield,maxShield:shield,max:hp,a:rand(0,6.28),cd:rand(.4,2),id,
  goal:patrolGoal(v),vx:0,vy:0,phase:rand(0,6.28),maneuver:0,turn:1,pace:1,joinAt:t+rand(2,7),wing:null}, "combat")
}
function steer(e,heading,speed,side,dt,{en,z,sanctuary,patrolGoal}){
 const {W,H,clamp}=galaxy;
 let vx=Math.cos(heading)*speed-Math.sin(heading)*side,vy=Math.sin(heading)*speed+Math.cos(heading)*side;
 for(const o of en){
  if(o===e||o.dummy)continue;
  const x=e.x-o.x,y=e.y-o.y;if(x*x+y*y>=21316)continue;const d=Math.sqrt(x*x+y*y);
  if(d<146&&d>0){const push=(146-d)*2.65/d;vx+=x*push;vy+=y*push}
 }
 const cap=patterns.maxSpeed(e.k,z),scale=Math.min(1,cap/Math.max(1,Math.hypot(vx,vy)));
 const ease=1-Math.exp(-dt*7);
 e.vx+=(vx*scale-e.vx)*ease;e.vy+=(vy*scale-e.vy)*ease;
 const next=(x,y,f)=>({x:clamp(e.x+x*f,65,W-65),y:clamp(e.y+y*f,65,H-65)});
 // Turn before reaching the exclusion boundary, including the wings and nose.
 const margin=65+e.k*8;
 const area=sanctuary(next(e.vx,e.vy,.48),margin+24);if(area){
  const a=Math.atan2(e.y-area.y,e.x-area.x),dir=e.id%2?1:-1;
  e.vx=cap*(.8*Math.cos(a)-dir*.6*Math.sin(a));e.vy=cap*(.8*Math.sin(a)+dir*.6*Math.cos(a));
  if(!e.alert)e.goal=patrolGoal(e)
 }
 const v=next(e.vx,e.vy,dt);
 if(sanctuary(v,margin)){e.vx=e.vy=0;e.goal=patrolGoal(e);return}
 e.x=v.x;e.y=v.y;
 if(!e.alert)e.a=Math.atan2(e.vy,e.vx)
}

function combat(e,ctx){
 const {dt,z,t,focus,aimVelocity,inMotion,engage,post,fire,patrolGoal}=ctx;
 const {dist,clamp,rand,W,H}=galaxy;
 const d=dist(focus,e),bearing=Math.atan2(focus.y-e.y,focus.x-e.x);
 if(t>=e.maneuver){
  e.turn=Math.random()<.5?-1:1;e.pace=rand(.77,1.22);e.swerve=rand(-.61,.61);
  e.maneuver=t+rand(1.05,3.8)
 }
 const rank=e.wing?e.wing.members.indexOf(e):0;
 const cap=patterns.maxSpeed(e.k,z);
 let heading,speed,side=0;
 if(engage){
  const reach=z===4?[340,440,595,720][e.k]:[250,330,415,520][e.k];
  const range=reach*(e.hp<e.max*.32?.93:.68+.055*rank);
  const flank=rank?(rank%2?1:-1)*e.wing.pattern:e.turn;
  heading=bearing;speed=clamp((d-range)*2.35,-211,325)*e.pace;
  side=flank*[118,186,88,68][e.k]*e.pace+32*Math.sin(t*2.35+e.phase);
  if(rank&&d>reach*1.25){
   const ahead=rank===3?.9:.48;
   heading=Math.atan2(focus.y+aimVelocity.y*ahead-e.y,focus.x+aimVelocity.x*ahead-e.x)
  }
  if(z===4&&e.k===1){
   const tangent=(-Math.sin(bearing)*aimVelocity.x+Math.cos(bearing)*aimVelocity.y);
   const sign=Math.sign(tangent);
   if(e.cutUntil>t){
    heading=e.cutHeading;speed=cap;side=0;
   }else if(Math.abs(tangent)>100&&d<620&&t>=(e.nextCut||0)){
    e.arcTime=(e.arcSign===sign?e.arcTime:0)+dt;e.arcSign=sign;
    if(e.arcTime>=1.2){
     e.cutHeading=Math.atan2(focus.y+aimVelocity.y*.85-e.y,focus.x+aimVelocity.x*.85-e.x);
     e.cutUntil=t+.72;e.nextCut=t+4;e.arcTime=0;
    }
   }else e.arcTime=0;
  }
  // Steering, sensor tracking and weapon range are independent.
  const closeLock=d<=rules.lock;
  const canAim=!inMotion&&d<=rules.range;
  if(closeLock){
   e.locked=true;e.aimTime=0;
  }else if(!canAim){
   e.locked=false;e.aimTime=0;
  }else if(!e.locked){
   e.aimTime=(e.aimTime||0)+dt;
   e.locked=e.aimTime>=.52;
  }
  e.pursuing=d>reach*1.12||d>rules.range||e.cutUntil>t;
  if(e.pursuing&&!(e.cutUntil>t)){
   heading=Math.atan2(focus.y+aimVelocity.y*.25-e.y,focus.x+aimVelocity.x*.25-e.x);
   speed=cap;side*=.16
  }
  e.a=e.locked||canAim?bearing:heading;
  if(e.locked&&e.tryShot(d))fire(e,focus)
 }else{
  e.arcTime=0;e.cutUntil=0;e.locked=false;e.aimTime=0;e.pursuing=false;
  let goal=e.goal;
  const leader=e.wing?.members[0];
  if(e.escort){
   goal=post(e.slot);
   heading=Math.atan2(goal.y-e.y,goal.x-e.x);
   speed=Math.min(cap,dist(e,goal)*3.5)
  }else if(rank>0&&leader?.hp>0&&!leader.alert){
   [heading,speed]=patterns.follow(e,leader,rank,z)
  }else{
   if(dist(e,goal)<160||e.x<=66||e.x>=W-66||e.y<=66||e.y>=H-66)goal=e.goal=patrolGoal(e);
   heading=Math.atan2(goal.y-e.y,goal.x-e.x)+e.swerve*(e.wing ? .53 : 1)+.19*Math.sin(t*1.8+e.phase);
   speed=patterns.patrolSpeed(e,z,t)
  }
 }
 if(e.flee){heading=Math.atan2(e.y-e.flee.y,e.x-e.flee.x);speed=cap;side=0;e.a=heading;e.flee=null}
 steer(e,heading,speed,side,dt,ctx)
}
function step(e,ctx){
 if(e.dummy||e.hp<=0||rules.frozen(e,ctx.dt))return;
 e.cd=Math.max(0,e.cd-ctx.dt);
 const update=e.behavior==='combat'?combat:ctx.actions[e.behavior];
 update(e,ctx)
}
return {step,spawn,steer}
})();
if(typeof module!=='undefined')module.exports=NPC;
