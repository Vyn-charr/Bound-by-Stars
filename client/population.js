'use strict';
scheduleConvoy();
const hasFlagship=()=>currentSector.definition.flagship;
let serial=0,wingClock=0;
function patrolGoal(e,lo=1100,hi=3700){
 for(let trial=0;trial<18;trial++){
  const a=rand(0,Math.PI*2),d=rand(lo,hi),v={x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d};
  if(v.x>280&&v.x<W-280&&v.y>280&&v.y<H-280&&!sanctuary(v,340))return v
 }
 return {x:W/2,y:H/2}
}
const minFlightZoom=.55/(.90*.90);let flightZoom=minFlightZoom;
function spawn(i,boss=false,point=null,kind=null){
 const v=point||warpPoint();
 if(!v)return null;
 return NPC.spawn(v,z,i,boss,kind,t,serial++,patrolGoal)
}
function joinWing(list){
 const wing={members:list,until:t+rand(16,35),pattern:Math.random()<.5?1:-1};
 for(const e of list)e.wing=wing
}

