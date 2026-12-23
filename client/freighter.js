'use strict';
// Shared simulation. The online client only receives ship poses and confirmed volleys.
function homeFleet({base,gate,spawn,safe,gates,scheduleRandom=Math.random}){
 const node=typeof module!=='undefined';
 const {Ship,playerHull,hulls}=node?require('./entities'):Entities;
 const brain=node?require('./npc'):NPC;
 const rules=node?require('./rules'):Flight;
 const works=rules.foundry();
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const at=(v,f,s=0,a=v.a)=>({x:v.x+f*Math.cos(a)-s*Math.sin(a),y:v.y+f*Math.sin(a)+s*Math.cos(a)});
 const cruise=hulls[11].speed,descent=1.5,berth={x:works.x-600,y:works.y+300};
 const length=d(base,berth),initial=angle(base,berth);
 function sample(s){
  const f=s/length;
  return {x:base.x+(berth.x-base.x)*f,y:base.y+(berth.y-base.y)*f,a:initial}
 }
 const pairs=[0,1,2].map((id)=>({id,rest:2+id*12}));
 let clock=0,next=18,run=null,serial=0;
 const unit=(role,ship,behavior)=>new Ship(ship===null?11:playerHull(ship),
  'ai',behavior,{id:++serial,role,ship,x:base.x,y:base.y,a:initial,fade:1},behavior);
 function approach(v,goal,speed,dt){
  const r=d(v,goal),step=Math.min(speed*dt,r);
  if(r>.01){v.a=angle(v,goal);Object.assign(v,at(v,step))}
 }
 function turn(v,desired,rate,dt){
  v.a=wrap(v.a+Math.max(-rate*dt,Math.min(rate*dt,wrap(desired-v.a))))
 }
 function launch(){
  const hull=unit('Freighter',null,'cargo');
  Object.assign(hull,{hp:1,moving:true,velocity:{x:cruise*Math.cos(initial),y:cruise*Math.sin(initial)}});
  hull.guns=[114,0,-114].map((offset,i)=>({offset,a:initial+(i===2?Math.PI:0),cd:0,kick:0}));
  const count=3+Math.floor(Math.random()*2);
  // Jitter one encounter per route segment, away from the two safe zones.
  const span=(length-7400)/count;
  const ambush=Array.from({length:count},(_,i)=>3600+span*(i+.13+.74*Math.random()));
  const wing=[unit('Raven',5,'escort'),unit('Raven',5,'escort')];
  wing.forEach((s,i)=>Object.assign(s,at(hull,-100,i?220:-220)));
  run={hull,wing,travel:0,elapsed:0,ambush,attendance:new Map()}
 }
 const actions={
  guard(s,{dt,i,group,v,landing,home,near,obstacle,shoot}){
    const spread=86+9*Math.sin(group.age*.66);
    Object.assign(s,at(v,i?-42:0,(i?1:-1)*spread));
    s.fade=Math.min(1,group.age/2.2,landing?Math.max(0,(home-165)/1020):1);
    const victim=near.find(e=>e.hp>0&&d(e,s)<s.build.range);
    turn(s,victim&&!obstacle?angle(s,victim):v.a,4,dt);
    if(victim&&!obstacle&&Math.abs(wrap(s.a-angle(s,victim)))<.22)shoot(s,victim)
  },
  escort(s,{dt,i,h,heading,raids,shoot}){
   const side=i?1:-1,phase=clock*.56+i*2.7;
   s.fade=h.fade;
   const targets=raids.filter(e=>e.hp>0&&d(s,e)<=s.build.range);
   const priority=e=>d(s,e)+(Math.sin(angle(h,e)-heading)*side<0?380:0);
   const v=targets.sort((a,b)=>priority(a)-priority(b))[0];
   const forward=v?290+220*Math.cos(phase*1.4):45+225*Math.sin(phase);
   const lateral=side*(v?415+155*Math.sin(phase*1.4):290+78*Math.cos(phase*.8));
   const docking=Math.max(0,1-(length-run.travel)/1650);
   const dest=at(h,forward*(1-docking)-245*docking,lateral*(1-docking)+side*152*docking);
   const vx=h.velocity.x+1.8*(dest.x-s.x),vy=h.velocity.y+1.8*(dest.y-s.y);
   const speed=Math.min(576,Math.hypot(vx,vy));
   const path=Math.atan2(vy,vx);
   Object.assign(s,at(s,speed*dt,0,path));
   turn(s,v?angle(s,v):path,4,dt);
   if(v&&Math.abs(wrap(angle(s,v)-s.a))<.18)shoot(s,v)
  },
  cargo(h,{dt,heading,raids,shoot}){
  // Reserve valid locks first so a newly aligned gun cannot steal a target mid-cooldown.
  const reserved=new Map();
  for(const g of h.guns){
   const e=raids.find(r=>r.id===g.target&&r.hp>0&&d(at(h,g.offset),r)<=h.build.range);
   if(e)reserved.set(e,g)
  }
  const assigned=new Set();
  for(const gun of h.guns){
   gun.cd=Math.max(0,gun.cd-dt);gun.kick=Math.max(0,(gun.kick||0)-dt);
   const o=at(h,gun.offset),pool=raids.filter(e=>e.hp>0&&!assigned.has(e)&&(!reserved.has(e)||reserved.get(e)===gun)&&d(o,e)<=h.build.range);
   const victim=pool.find(e=>e.id===gun.target)||pool.sort((a,b)=>d(o,a)-d(o,b))[0];
   gun.target=victim?.id;
   if(victim)assigned.add(victim);
   const aim=victim?angle(o,victim):heading+(gun.offset<0?Math.PI:0);
   gun.a+=Math.max(-dt*4,Math.min(dt*4,wrap(aim-gun.a)));
   if(victim&&Math.abs(wrap(aim-gun.a))<.07)shoot(h,victim,gun,at(o,36,0,gun.a),o)
  }

  }
 };
 function step(dt,en,players,emit,kill,reward,background=false){
  clock+=dt;
  const live=players.filter(p=>p.hp>0);
  function shoot(ship,v,gun=ship,o=ship,origin=o){
   if(v.hp<=0||!ship.tryShot(d(origin,v),gun))return;
   gun.kick=.16;
   emit({kind:'friendly',role:ship.role,ammo:ship.build.ammo,x:o.x,y:o.y,a:gun.a,mount:gun.offset,to:v.id,ex:v.x,ey:v.y});
   rules.applyDamage(v,ship.build.damage);
   if(v.hp<=0)kill(v)
  }
  if(!run&&clock>=next){launch();emit({kind:'departure'})}
  const hazards=en.filter(e=>e.escort);
  hazards.push(works);
  if(run)hazards.push(run.hull);
  if(!background)for(const group of pairs){
   if(!group.ships){
    if((group.rest-=dt)>0)continue;
    group.ships=[unit('Panthera',3,'guard'),unit('Panthera',3,'guard')];
    group.age=0;group.avoid=null;group.prey=null;
    group.route=Array.from({length:4},(_,i)=>({x:3900+Math.random()*17500,y:3300+Math.random()*8150})).concat(base);
    group.guide={...base,a:angle(base,group.route[0])}
   }
   const v=group.guide,goal=group.route[0];group.age+=dt;
   const returning=group.route.length===1&&d(v,base)<3300;
   if(group.avoid&&(!hazards.includes(group.avoid)||d(v,group.avoid)>4300))group.avoid=null;
   if(!group.avoid&&!returning&&group.age>4){
    group.avoid=hazards.find(q=>d(q,v)<(q===works?3650:2700)&&Math.cos(angle(v,q)-v.a)>0);
    if(group.avoid)group.side=wrap(v.a-angle(v,group.avoid))>=0?1:-1
   }
   const obstacle=group.avoid;
   const near=en.filter(e=>!e.k&&!safe(e)&&!e.escort&&!e.dummy&&!e.raid&&!e.testShip&&d(e,v)<1680&&!hazards.some(q=>d(q,e)<2200));
   for(const e of near)if(!e.stun&&e.id%5!==0)e.flee=v;
   if(group.until<clock||!near.includes(group.prey))group.prey=null;
   if(!group.prey&&clock>=(group.retry||0)&&near.length&&!obstacle&&!returning){
    group.prey=near[0];group.until=clock+1.6;group.retry=clock+6
   }
   // Integrate a flight arc at constant forward speed. Formation slots follow
   // its normal, so neither wingman has to stop at a moving destination.
   let course=angle(v,group.prey||goal);
   if(obstacle)course=angle(v,obstacle)+group.side*1.97;
   turn(v,course,1.45,dt);
   Object.assign(v,at(v,480*dt));
   const home=d(v,base),landing=group.route.length===1;
   for(const [i,s] of group.ships.entries()){
    brain.step(s,{dt,actions,i,group,v,landing,home,near,obstacle,shoot})
   }
   if((landing?home<170:d(v,goal)<560)||group.age>180&&!landing)group.route.shift();
   if(!group.route.length){group.ships=null;group.rest=9+Math.random()*12}
  }
  if(!run)return;
  const {hull:h,wing,attendance}=run;
  run.elapsed+=dt;
  run.travel=Math.min(length,run.elapsed*cruise);
  Object.assign(h,sample(run.travel));
  const heading=h.a,land=Math.max(0,(run.elapsed-length/cruise)/descent);
  h.landing=Math.min(1,land);h.moving=land===0;
  h.velocity={x:h.moving?cruise*Math.cos(heading):0,y:h.moving?cruise*Math.sin(heading):0};
  h.distance=run.travel;h.fade=Math.min(1,run.travel/430);
  h.eta=Math.ceil(Math.max(0,length/cruise+descent-run.elapsed));
  for(const escort of wing)escort.landing=h.landing;
  const inside=live.filter(p=>d(p,h)<=1500&&!safe(p));
  for(const p of live)if(d(p,h)<=1500)attendance.set(p,(attendance.get(p)||0)+dt);
  if(land>=1){
   for(const p of live)if(attendance.get(p)>=10)reward(p);
   for(const e of en.filter(e=>e.raid)){e.hp=0;kill(e,true)}
   run=null;
   next=clock+300+Math.floor(scheduleRandom()*121);
   return
  }
  if(d(h,works)<works.radius){
   for(const e of en.filter(e=>e.raid)){e.hp=0;kill(e,true)}
  }
  if(run.travel>=run.ambush[0]){
   run.ambush.shift();
   if(!players.length)return;
   const n=Math.min(6,Math.max(1,inside.length)*2);
   const flank=Math.random()<.5?1:-1;
   for(let i=0;i<n;i++){
    const spot=at(h,1000+Math.random()*350,flank*(200+(i/(n-1)-.5)*1480));
    if(safe(spot))Object.assign(spot,at(h,-350,flank*(350+100*i)));
    const e=spawn(i,false,spot,0);Object.assign(e,{raid:true,joinAt:Infinity,a:heading+Math.PI,age:0});en.push(e)
   }
  }
  const raids=en.filter(e=>e.raid);
  // Only target selection is event-specific. Regular AI owns all movement and fire.
  for(const e of raids){
   if(!inside.includes(e.retaliate))e.retaliate=null;
   const focus=e.retaliate||h;
   if(e.raidFocus!==focus){e.locked=false;e.aimTime=0}
   e.raidFocus=focus;e.age+=dt
  }
  brain.step(h,{dt,actions,heading,raids,shoot});
  for(const [i,s] of wing.entries()){
   brain.step(s,{dt,actions,i,h,heading,raids,shoot})
  }
 }
 function snapshot(p,zone=0){
  if(zone!==0)return {allies:[]};
  const allies=pairs.flatMap(q=>q.ships||[]);
  if(run)allies.push(run.hull,...run.wing);
  return {allies,seconds:Math.floor(run?.attendance.get(p)||0)}
 }
 return {step,snapshot,length,cruise,descent}
}
if(typeof module!=='undefined')module.exports=homeFleet;
