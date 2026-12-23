'use strict';
const NPC=require('../client/npc'),{Sector}=require('../client/entities');
const Flight=require('../client/rules');
const {dockDepth,watchOffset,portShift,W,H,base,start,clamp,dist,rand,zones,chartGates,models,stats,laserTypes}=require('../client/galaxy');
const Encounters=require('../client/encounters');
const refuge={x:3700,y:H-3700,radius:3230},rangeZone={x:W-4030,y:H-4030,radius:3550};
const rangeHub={x:W-2780,y:H-4400};
const academy={x:W-5690,y:H-3380};
const pads=[[-850,-510],[0,-820],[850,-510],[-580,610],[580,610]].map(([x,y],i)=>({x:rangeHub.x+x,y:rangeHub.y+y,number:i+1}));
function atAcademy(v,margin=0){
 return Math.hypot((v.x-academy.x)/(855+margin),(v.y-academy.y-180)/(535+margin))<=1
}
function nearPort(v,margin=0){
 if(atAcademy(v,margin))return true;
 return Flight.inPort((v.x-base.x-portShift)*dockDepth,(v.y-base.y)*dockDepth,margin*dockDepth)
}
const applyDamage=Flight.applyDamage;

function sectorAI(z){
 let t=0, serial=1,wingClock=0;
 const sector=new Sector(z),{en,gates,queue,definition}=sector;
let protectedAreas=[],portalRings=[],watchPost=null;
function transitAnchor(gate){return {x:gate.x-watchOffset,y:gate.y+190,radius:900}}
function setupProtection(){
 portalRings=gates.map(gate=>({x:gate.x,y:gate.y,radius:1250}));
 watchPost=null;
 if(definition.homeFleet){
  watchPost=transitAnchor(gates[0]);
  portalRings.push(watchPost)
 }
 protectedAreas=definition.foundry?[refuge,rangeZone,Flight.foundry(),...portalRings]:portalRings
}
function sanctuary(v,margin=0){
 for(const area of protectedAreas){
  const dx=v.x-area.x,dy=v.y-area.y,r=area.radius+margin;
  if(dx*dx+dy*dy<=r*r+.00001)return area
 }
 return null
}
function patrolGoal(e,lo=1100,hi=3700){
 for(let trial=0;trial<18;trial++){
  const a=rand(0,Math.PI*2),d=rand(lo,hi),v={x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d};
  if(v.x>280&&v.x<W-280&&v.y>280&&v.y<H-280&&!sanctuary(v,340))return v
 }
 return {x:W/2,y:H/2}
}
function spawn(i,boss=false,point=null,kind=null){
 const v=point||warpPoint();
 if(!v)return null;
 return NPC.spawn(v,z,i,boss,kind,t,serial++,patrolGoal)
}
function joinWing(list){
 const wing={members:list,until:t+rand(16,35),pattern:Math.random()<.5?1:-1};
 for(const e of list)e.wing=wing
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
   if(e.aggressor||e.wing||e.dummy||t<e.joinAt)continue;
   let nearest=null,best=1850;
   for(const o of en){
    if(o.aggressor||o===e||o.dummy||t<o.joinAt||o.wing?.members.length>=4)continue;
    const d=dist(e,o);if(d<best){nearest=o;best=d}
   }
   if(!nearest)continue;
   if(nearest.wing){e.wing=nearest.wing;e.wing.members.push(e)}
   else joinWing([nearest,e])
  }
 }
}
 setupProtection()

 function add(i,boss,players){
  for(let n=0;n<100;n++){
   const point={x:rand(360,W-360),y:rand(360,H-360)}
   if(sanctuary(point,400)||players.some(v=>dist(v,point)<1700)||en.some(e=>dist(e,point)<260))continue;
   en.push(spawn(i,boss,point));return true
  }
 }
 for(let i=0;i<definition.patrols;i++)add(i,i===0&&definition.flagship,[])
 if(definition.academy)for(const v of pads)en.push({...v,dummy:true,hp:1,max:1,k:0,id:-v.number,sh:0,maxShield:0,a:0});
 const fleet=definition.homeFleet?require('../client/freighter')({base,gates:chartGates,gate:chartGates[0][0],spawn,safe:sanctuary}):null;
 const convoy=require('./convoy')(definition,en,spawn);
 function provoke(victim,p){
  if(p.hp<=0||p.z!==z||sanctuary(p)||victim.dummy)return;
  if(victim.raid){victim.retaliate=p;return}
  for(const e of Encounters.witnesses(en,victim,p)){
   if(e.wing){e.wing.members=e.wing.members.filter(o=>o!==e);leaveWing(e)}
   e.aggressor=p
  }
 }
 function remove(e){en.splice(en.indexOf(e),1);
  if(e.raid||e.testShip)return;
  if(e.escort){convoy.removed(e,t);return}
  queue.push({at:t+rand(5,10),boss:e.k===3})}
 function step(dt,players,attack,emit=()=>{}){
  t+=dt;convoy.step(t);
  fleet?.step(dt,en,players,emit,(e,quiet)=>{
   remove(e);if(!quiet)emit({kind:'allyKill',...Flight.drift(e)})
  },p=>{p.deliveries=(p.deliveries||0)+1;p.events.push({kind:'delivery',amount:350})});
  for(let i=queue.length-1;i>=0;i--)if(t>=queue[i].at&&add(serial,queue[i].boss,players))queue.splice(i,1)
  wingOrders(dt,true)
  const available=players.filter(v=>!sanctuary(v)&&v.hp>0)
  for(const e of en){
   if(e.dummy)continue;
   if(e.raid){e.focus=e.raidFocus;e.contact=true;continue}
   const attacker=e.aggressor;
   if(attacker&&(!available.includes(attacker)||dist(e,attacker)>Encounters.pursuit))e.aggressor=null;
   e.focus=e.aggressor||null;
   e.contact=!!e.focus;
  }
  for(const e of en){
   const p=e.focus||start;
   if(e.last!==p.id){e.locked=false;e.aimTime=0;e.last=p.id}
   e.alert=!!e.focus;
   NPC.step(e,{dt,t,z,en,focus:p,patrolGoal,sanctuary,aimVelocity:p.velocity||{x:0,y:0},
    inMotion:!!p.moving,engage:e.alert&&(e.raid||z!==0||e.aggressor===p),
    post:slot=>convoy.post(slot,t+.48),
    fire(o,v){if(v.role==='Freighter')emit({kind:'cargoVolley',from:o.id});else attack(o,v)}
   })
  }
 }
 function clearHomeAggro(){
  if(z!==0)return;
  for(const e of en)if(!e.dummy&&(e.aggressor||e.alert||e.locked))Object.assign(e,Encounters.neutral(),{last:null})
 }
 return Object.assign(sector,{fleet,en,step,sanctuary,remove,provoke,convoy,clearHomeAggro,
  spawnTests:arg=>Encounters.testGroup(arg,en,sanctuary,spawn,W,H),
  clearTests(){for(const e of [...en])if(e.testShip){e.hp=0;remove(e)}}
 })
}
module.exports={sectorAI,stats,laserTypes,chartGates,nearPort,applyDamage,dist,clamp,start,W,H,zones}
