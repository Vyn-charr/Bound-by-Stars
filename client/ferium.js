'use strict';
let currentSector=new Entities.Sector(0);
// Encounter clock runs in active flight. Restoring a sector keeps surviving guards.
const pursuitRange=Encounters.pursuit;
const convoy={members:[],arrival:0,next:0,depart:0,start:0};
function scheduleConvoy(){
 convoy.members=[];convoy.arrival=0;convoy.next=t+Encounters.delay()
}
function standDown(e){
 e.provoked=e.alert=e.locked=e.contact=e.pursuing=false;
 e.aimTime=e.arcTime=e.cutUntil=0;
}
function provoke(victim){
 if(victim.dummy||data.death||sanctuary(p))return;
 if(victim.raid){victim.retaliate=p;return}
 // Only the pilot's hit calls witnesses. No chain propagation between wings.
 for(const e of Encounters.witnesses(en,victim,p)){
  if(!e.provoked)detachShip(e);
  e.provoked=true
 }
}
function convoyPost(slot){return Encounters.post(slot,t-convoy.start)}
function returnConvoy(){
 if(net.enabled)return;
 if(!currentSector.definition.feriumEvent)return;
 for(const e of convoy.members){
  standDown(e);e.stun=0;e.vx=e.vy=0;e.wake=[];
  Object.assign(e,convoyPost(e.slot));
  if(!convoy.arrival)en.push(e)
 }
}
function startConvoy(){
 if(net.enabled)return;
 if(!currentSector.definition.feriumEvent){broadcast('Event · Switch to 2-1');return}
 if(convoy.members.length){broadcast('Event · Already in sector 2-1');return}
 convoy.start=t;convoy.arrival=t+Encounters.warp;convoy.depart=convoy.arrival+Encounters.duration;
 convoy.members=Encounters.create(spawn);
 convoy.identified=false;broadcast('New event nearby')
}
function updateConvoy(){
 if(!convoy.members.length){
  if(currentSector.definition.feriumEvent&&t>=convoy.next)startConvoy();
  return
 }
 if(convoy.arrival&&t>=convoy.arrival&&currentSector.definition.feriumEvent){
  convoy.arrival=0;
  for(const e of convoy.members){e.arrived=t;en.push(e)}
 }
 if(t>=convoy.depart&&!convoy.members.some(e=>e.provoked)){
  if(currentSector.definition.feriumEvent){
   if(target?.escort)clearLock();
   en=currentSector.en=en.filter(e=>!e.escort);convoy.outcome='Signal lost';convoy.until=t+6;broadcast('Event ended')
  }
  scheduleConvoy()
 }
}
function removeGuard(e){
 convoy.members=convoy.members.filter(o=>o!==e);
 if(!convoy.members.length){convoy.outcome='Objectives complete';convoy.until=t+8;broadcast('Event complete');scheduleConvoy()}
 else if(e.k===3)broadcast('Ferium flagship destroyed · '+convoy.members.length+' escorts left')
}


function receiveConvoy(status){
 const active=en.filter(e=>e.escort);
 if(currentSector.definition.feriumEvent&&active.length&&convoy.cycle!==status?.cycle){
  convoy.identified=false;broadcast('New event nearby')
 }
 if(currentSector.definition.feriumEvent&&convoy.members.length&&!active.length&&status?.result){
  const done=status.result==='complete';
  convoy.outcome=done?'Objectives complete':'Signal lost';convoy.until=t+7;
  broadcast(done?'Event complete':'Event ended')
 }
 convoy.members=active;convoy.cycle=currentSector.definition.feriumEvent?status?.cycle:null
}
