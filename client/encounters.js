'use strict';
// The same encounter definitions run in local simulation and on the host.
const npcSpeeds=(typeof module!=='undefined'?require('./rules'):Flight).hostileSpeeds;
const Encounters=Object.freeze({
 // Home sector NPCs require a confirmed damaging hit, even at point-blank range.
 neutral(){return {provoked:false,aggressor:null,focus:null,alert:false,contact:false,locked:false,pursuing:false,aimTime:0,arcTime:0,cutUntil:0}},
 assist:4600,pursuit:6900,guards:6,duration:600,warp:1.15,
 delay(){return 720+Math.random()*600},
 field:Object.freeze([1350,1350]),
 maxSpeed(kind,zone){
  return Math.round(npcSpeeds[kind]*(zone===4?1.19:1))
 },
 patrolSpeed(e,z,t){
  // One throttle cycle per formation. Leave enough room for mixed wings to stay together.
  const group=e.wing||e;
  if(group.slowAt==null||t>=group.resumeAt){
   group.slowAt=t+9+Math.random()*7;
   group.resumeAt=group.slowAt+1.2+Math.random();
   group.throttle=.32+Math.random()*.16
  }
  const cap=e.wing?Math.min(...group.members.map(o=>this.maxSpeed(o.k,z))):this.maxSpeed(e.k,z);
  return t>=group.slowAt?Math.round(cap*group.throttle):cap
 },
 follow(e,leader,rank,z){
  const a=Math.atan2(leader.vy,leader.vx),trail=rank===3?282:155,spread=rank===3?0:(rank===1?138:-138);
  // Match the leader's velocity at the assigned post, speeding up only to close a gap.
  const vx=leader.vx+2.45*(leader.x-trail*Math.cos(a)-spread*Math.sin(a)-e.x);
  const vy=leader.vy+2.45*(leader.y-trail*Math.sin(a)+spread*Math.cos(a)-e.y);
  return [Math.atan2(vy,vx),Math.min(this.maxSpeed(e.k,z),Math.hypot(vx,vy))]
 },
 post(slot,time){
  const [x,y]=this.field,r=slot?560:205;
  const a=(slot-1)*Math.PI/3+time*this.maxSpeed(slot?1:3,0)/r;
  return {x:x+r*Math.cos(a),y:y+r*Math.sin(a)}
 },
 create(spawn){
  return Array.from({length:this.guards+1},(_,slot)=>{
   const e=spawn(0,!slot,this.post(slot,0),slot?1:3);
   if(!slot)for(const key of ['hp','max','sh','maxShield','low','high'])e[key]*=.5;
   return Object.assign(e,{slot,escort:true,joinAt:Infinity,a:.72,visual:.72})
  })
 },
 testGroup({x,y,k,n},units,safe,spawn,w,h){
  if(!Number.isInteger(k)||k<0||k>3||!Number.isInteger(n)||n<1||n>8||!Number.isFinite(x)||!Number.isFinite(y))return 0;
  if(units.filter(e=>e.testShip).length+n>48)return 0;
  const points=Array.from({length:n},(_,j)=>{
   const a=j*Math.PI*2/n,r=n===1?0:Math.max(120,n*34);
   return {x:x+r*Math.cos(a),y:y+r*Math.sin(a)}
  });
  if(points.some(q=>q.x<110||q.y<110||q.x>w-110||q.y>h-110||safe(q,120)))return 0;
  for(const q of points)units.push(Object.assign(spawn(0,k===3,q,k),{testShip:true}));
  return n
 },
 witnesses(ships,victim,pilot){
  if(victim.raid)return [];return ships.filter(e=>!e.raid&&!e.dummy&&e.hp>0&&(e===victim||Math.hypot(e.x-pilot.x,e.y-pilot.y)<=this.assist))
 }
});
if(typeof module!=='undefined')module.exports=Encounters;
