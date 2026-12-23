'use strict';
const {Ship,hulls,playerHull}=require('../client/entities');
const Flight=require('../client/rules');
const {sectorAI,stats,laserTypes,chartGates,nearPort,applyDamage,dist,clamp,start,W,H,zones}=require('./sectors');
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function world(){
 const maps=zones.map((_,i)=>sectorAI(i)),pilots=new Set(),pending=[];
 const dev=require("./developer")(maps,dropLock);
 let serial=0,time=0;
 const field=Flight.drillField(W,H);
 function finishDrill(p,interrupted=true){
  const b=p.boring;if(!b)return;
  p.boring=null;
  const result=Flight.drillYield(b,interrupted);
  if(result.amount||result.broken)b.v.cool=time+60;
  p.events.push({kind:'drillResult',...result})
 }
 function drillInput(p,a){
  if(!Array.isArray(a)||a.length!==4||!integer(a[0],0,field.length-1)||!Number.isSafeInteger(a[1])||
     !Number.isFinite(a[2])||!Number.isFinite(a[3])||Math.hypot(a[2],a[3])>101){finishDrill(p);return}
  const [id,key,x,y]=a,v=field[id];
  if(p.boring&&(p.boring.key!==key||p.boring.v!==v))finishDrill(p);
  if(!p.boring){
   if(key===p.lastDrill)return;
   p.lastDrill=key;
   if(p.z||v.cool>time||dist(p,Flight.approach(v))>42||[...pilots].some(q=>q.boring?.v===v)){
    p.events.push({kind:'drillResult',key,denied:true});return
   }
   p.boring=Flight.newDrill(v,key)
  }
  Object.assign(p.boring,{x,y})
 }
 function join(name){
  const p=Ship.pilot(3,{id:++serial,name:String(name||'Pilot').replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,18)||'Pilot',events:[],epoch:0,empReady:0,ship:3,modeCD:0,laser:0,rocket:0,ready:0,loaded:0,second:0,
   modes:{},guns:Array(10).fill(4),engines:0,travel:false,capacity:stats[3][0],shield:stats[3][1],score:0});
  p.equip(p.guns);
  reset(p);
  // Separate berths keep newly connected guests visible at the port.
  const berths=[[0,0],[0,-300],[-300,0],[-300,-300],[240,0],[240,-300],[-610,0],[-610,-300]];
  for(const [dx,dy] of berths){
   const v={x:start.x+dx,y:start.y+dy};
   if(nearPort(v)&&![...pilots].some(o=>!o.z&&dist(o,v)<170)){Object.assign(p,v);break}
  }
  pilots.add(p);return p
 }
 function reset(p){
  Object.assign(p,start,{z:0,a:-.7,hp:p.capacity,sh:p.shield,ratio:1,drive:{energy:1,on:false},goal:null,motion:[0,0,0],radiation:0,fire:false,velocity:{x:0,y:0},lastHit:time,target:null,dead:null})
 }
 function event(z,v){for(const p of pilots)if(p.z===z&&p.events.length<128)p.events.push(v)}
 function fit(p,input){
  const i=input.ship;
  if(!integer(i,0,stats.length-1)||!Array.isArray(input.guns)||input.guns.length!==p.build.value(hulls[playerHull(i)],'lasers')||!input.guns.every(x=>integer(x,0,4)))return;
  const heavy=hulls[playerHull(i)].drives>0;
  if(heavy&&!integer(input.engines,0,15))return;
  const hp=p.hp/p.capacity,ratio=p.shield?p.sh/p.shield:p.ratio;
  p.mount(i);p.equip(input.guns);p.engines=heavy?input.engines:0;p.travel=!!p.modes[i];
  if(!Flight.dual(i,p.travel))p.second=0;
  p.capacity=p.max=p.hull.hp;p.hp=hp*p.capacity;p.ratio=ratio;
  p.shield=p.maxShield=p.travel?0:Math.round((p.hull.shield+(heavy?15-p.engines:0)*10000)*Flight.bonus(1));p.sh=p.shield*ratio
 }
 function canDuel(p,e,z){
  return p!==e&&pilots.has(p)&&pilots.has(e)&&p.z===z&&e.z===z&&p.hp>0&&e.hp>0
   &&!maps[z].sanctuary(p)&&!maps[z].sanctuary(e)
 }
 function resolveTarget(p){
  if(!p.z&&Flight.inWorks(p))return;
  if(!p.pvp)return maps[p.z].en.find(o=>o.id===p.target);
  for(const other of pilots)if(other.id===p.target&&canDuel(p,other,p.z))return other
 }
 function dropLock(p){
  p.target=null;p.fire=p.pvp=false;p.epoch++
 }
 function checkedTarget(p){
  if(p.target==null)return;
  const e=resolveTarget(p);
  if(e&&dist(p,e)<Flight.lockLimit)return e;
  dropLock(p)
 }
 function pulse(p){
  if(time+1e-8<p.empReady)return;
  p.empReady=time+Flight.empCooldown;
  for(const other of pilots){
   if(canDuel(p,other,p.z)&&dist(p,other)<=Flight.empRadius)dropLock(other)
  }
  for(const e of maps[p.z].en){
   if(!e.dummy&&dist(p,e)<=Flight.empRadius)Flight.stun(e)
  }
  event(p.z,{kind:'emp',from:p.id,x:p.x,y:p.y})
 }
 function input(p,v){
  if(!v||typeof v!=='object')return;
  const commands=Array.isArray(v.actions)?v.actions.slice(0,8):[];
  if(p.hp<=0){
   if(time-p.dead>=4&&commands.some(a=>a?.[0]==='revive'))reset(p);
   return
  }
  if(!p.z&&nearPort(p))fit(p,v);
  if(p.boring&&v.drill===null&&v.collectKey===p.boring.key&&p.hp>0&&!p.z&&dist(p,p.boring.route)<=42)finishDrill(p,false);
  drillInput(p,p.has('drill')?v.drill:null);
  const m=v.motion;
  p.goal=Array.isArray(v.goal)&&v.goal.length===2&&v.goal.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)?v.goal.slice():null;
  if(p.goal&&!p.z){const q=Flight.exterior(0,...p.goal,p);p.goal=[q.x,q.y]}
  if(Array.isArray(m)&&m.length===3&&m.every(Number.isFinite)&&Math.hypot(m[0],m[1])<=1.000001&&m[2]>=0)p.motion=[m[0],m[1],Math.min(m[2],100000)];
  p.last=time;p.drive.on=p.has("boost")&&v.boost===true&&p.drive.energy>0;
  // Old in-flight commands must not restore a broken lock.
  if((v.epoch??0)===p.epoch){
   p.pvp=v.pilotTarget===true;p.target=Number.isSafeInteger(v.target)?v.target:null;p.fire=v.fire===true;p.ammo=v.white===true?3:0;
   checkedTarget(p)
  }
  for(const a of commands){
   if(!Array.isArray(a))continue;
   const [kind,arg]=a;
   if(typeof kind==='string'&&kind.startsWith('dev')){dev.command(p,kind,arg,time);continue}
   if(kind==='emp'&&p.has('emp'))pulse(p);
   if(kind==='mode'&&p.has('mode')&&time>=p.modeCD){
    p.modes[p.ship]=!p.travel;p.modeCD=time+10;fit(p,p)
   }
   if(kind==='jump'&&integer(arg,0,maps.length-1)&&time>=(p.jumpCD||0)){
    const gate=maps[p.z].gates.find(g=>g.to===arg&&dist(g,p)<145);
    if(!gate)continue;
    const back=maps[arg].gates.find(g=>g.to===p.z);
    Object.assign(p,{x:back.x+92,y:back.y+50,z:arg,jumpCD:time+1.49,fire:false,target:null,goal:null,motion:[0,0,0],events:[]});break
   }
   if((kind==='load'||kind==='salvo')&&!p.has('launcher')||kind==='rocket'&&!p.has('rocket'))continue;
   if(kind==='load'&&time>=p.ready&&!p.loaded&&!p.loading)p.loading=time+1;
   if(kind!=='rocket'&&kind!=='salvo')continue;
   const e=resolveTarget(p);
   if(!e||dist(p,e)>Flight.range)continue;
   const salvo=kind==='salvo',count=salvo?p.loaded+p.second:1;
   if(salvo){if(!count||p.ready>time)continue;p.loaded=p.second=p.loading=0;p.ready=time+4}
   else{if(p.rocket>time)continue;p.rocket=time+2.6}
   event(p.z,{kind,from:p.id,to:e.id,pvp:p.pvp,count,dual:salvo&&Flight.dual(p.ship,p.travel)});
   for(let i=0;i<count;i++)pending.push({p,e,z:p.z,at:time+Math.max(.14,dist(p,e)/(salvo?690:470))+.055*i,amount:Math.round((salvo?2000:3500)*Flight.bonus(3))})
  }
 }
 function killPilot(e,killer,from){
  e.hp=0;e.dead=time;e.killer=killer;e.fire=false;e.drift=Flight.drift(e);
  event(e.z,{kind:'pilotKill',from,id:e.id,name:e.name,drift:e.drift})
 }
 function hit(p,e,z,amount){
  if(!z&&Flight.inWorks(p))return;
  const map=maps[z];
  if(pilots.has(e)){
   if(!canDuel(p,e,z))return;
   const before=e.hp+e.sh;
   e.lastHit=time;applyDamage(e,amount);
   p.events.push({kind:'pilotHit',id:e.id,amount:Math.round(before-Math.max(0,e.hp)-e.sh)});
   if(e.hp<=0){
    killPilot(e,p.name,p.id);p.score++;
   }
   return
  }
  if(!map.en.includes(e))return;
  if(e.dummy){event(z,{kind:'dummy',id:e.id,amount});return}
  if(amount>0)map.provoke(e,p);
  applyDamage(e,amount);
  if(e.hp<=0){map.remove(e);if(!e.testShip)p.score++;event(z,{kind:'kill',from:p.id,id:e.id,testShip:e.testShip,drift:Flight.drift(e)})}
 }
 function step(dt){
  time+=dt;
  for(const p of pilots){
   if(p.boring&&(p.hp<=0||p.z||time-p.last>.75))finishDrill(p);
   if(p.hp<=0)continue;
   if(time-p.last>.45){p.goal=null;p.motion=[0,0,0];p.fire=false;p.drive.on=false}
   const [x,y,d]=Flight.course(p.z,p.x,p.y,p.goal,p.motion),speed=Flight.speed(p.build.value(p.hull,'speed')+p.engines*7,p.travel);
   const [mx,my,r]=Flight.move(p.z,p.x,p.y,x,y,p.drive,p.ship,dt,speed,x||y?d:0,!!p.goal);
   p.x+=mx;p.y+=my;Flight.constrain(p.z,p);p.motion[2]=Math.max(0,d-r);p.moving=r>0;p.velocity={x:mx/dt,y:my/dt};
   if(p.boring){
    p.a=Math.atan2(p.boring.v.y-p.y,p.boring.v.x-p.x);
    if(r||dist(p,p.boring.route)>42)finishDrill(p);
    else if(Flight.drillStep(p.boring,dt))finishDrill(p,false)
   }
   if(r&&(!p.goal||d>3))p.a=Math.atan2(y,x);
   if(p.loading&&time>=p.loading){p.loaded++;if(Flight.dual(p.ship,p.travel))p.second++;p.loading=p.loaded===5?0:p.loading+1}
   if(p.x<0||p.y<0||p.x>W||p.y>H){p.radiation+=dt;if(p.radiation>5){p.hp-=p.capacity*dt/5;if(p.hp<=0){killPilot(p,'radiation');continue}}}else p.radiation=0;
   if(!p.z&&nearPort(p))p.hp=Math.min(p.capacity,p.hp+p.capacity*.05*dt);
   if(time-p.lastHit>6)p.sh=Math.min(p.shield,p.sh+p.shield*.04*dt);
   const e=checkedTarget(p);
   if(!e)continue;
   p.a=Math.atan2(e.y-p.y,e.x-p.x);
   if(!p.fire||!p.canShoot(dist(p,e),p.laser-time))continue;
   let amount=0;
   for(const k of p.activeGuns()){
    const gun=laserTypes[k];amount+=(gun.damage+(p.pvp?0:gun.npc||0))*(.85+.30*Math.random())
   }
   if(!amount)continue;
   p.laser=time+1;
   event(p.z,{kind:'laser',from:p.id,to:e.id,pvp:p.pvp,ammo:p.ammo});
   hit(p,e,p.z,Math.round(amount*Flight.bonus(2))*(p.ammo===3?4:1))
  }
  for(let i=pending.length-1;i>=0;i--){
   const b=pending[i];if(time<b.at)continue;
   pending.splice(i,1);hit(b.p,b.e,b.z,b.amount)
  }
  for(const [z,map] of maps.entries()){
   const here=[...pilots].filter(p=>p.z===z&&p.hp>0);
   if(z===0&&!here.length){
    map.clearHomeAggro();
    map.fleet.step(dt,map.en,[],()=>{},e=>map.remove(e),()=>{},true)
   }
   if(here.length)map.step(dt,here,(e,p)=>{
    if(p.hp<=0)return;
    event(z,{kind:'enemy',from:e.id,to:p.id,ammo:e.build.ammo});p.lastHit=time;
    applyDamage(p,Flight.volleyDamage(e));
    if(p.hp<=0&&p.dead==null){killPilot(p,e.hull.name)}
   },ev=>event(z,ev))
  }
 }
 const pilot=({id,x,y,z,hp,sh,a,name,ship,moving,drive,capacity,shield,travel,score,boring})=>({drill:boring?.v.id??null,id,x,y,z,hp,sh,a,name,ship,moving,boost:drive.on,energy:drive.energy,capacity,shield,travel,score});
 function snapshot(p){
  return {depleted:p.z?[]:field.filter(v=>v.cool>time).map(v=>[v.id,v.cool-time]),self:{drift:p.hp<=0?p.drift:undefined,boreState:p.boring?[p.boring.key,p.boring.age,p.boring.depth,p.boring.heat]:null,...pilot(p),dev:dev.active(p),warpSerial:p.warpSerial||0,epoch:p.epoch,emp:Math.max(0,p.empReady-time),radiation:p.radiation,killer:p.killer,loaded:p.loaded,second:p.second,loading:!!p.loading,ready:Math.max(0,p.ready-time),rocket:Math.max(0,p.rocket-time),modeCD:Math.max(0,p.modeCD-time)},
   others:[...pilots].filter(o=>o!==p&&o.z===p.z&&o.hp>0).map(pilot),events:p.events.splice(0),
   fleet:maps[p.z].fleet?.snapshot(p,p.z)??{allies:[]},convoy:maps[p.z].convoy.status(),
   enemies:maps[p.z].en.map(({id,x,y,hp,sh,k,a,max,maxShield,dummy,number,locked,alert,cd,stun,escort,slot})=>({id,x,y,hp,sh,k,a,max,maxShield,dummy,number,locked,alert,cd,stun,escort,slot}))}
 }
 return {join,revoke:dev.revoke,leave:p=>{finishDrill(p);return pilots.delete(p)},input,step,snapshot,maps}
}
module.exports=world;
