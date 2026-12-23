'use strict';
const Flight=require('../client/rules');
const {W,H}=require('../client/galaxy');
module.exports=function createDeveloper(maps,dropLock){
 const password=process.env.BBS_DEV_PASSWORD;
 const grants=new WeakSet(),retry=new WeakMap();
 function command(p,op,arg,time){
  const note=text=>p.events.push({kind:'devNote',text});
  if(op==='devOff'){grants.delete(p);return}
  if(op==='devAuth'){
   if(time<(retry.get(p)||0))return note('Please wait before retrying');
   if(!password||typeof arg!=='string'||arg!==password){
    retry.set(p,time+2);return note('Incorrect password')
   }
   grants.add(p);return
  }
  if(!grants.has(p))return;
  const map=maps[p.z];
  if(op==='devClear')return map.clearTests();
  if(op==='devConvoy'){
   if(p.z||!map.convoy.trigger())note('Convoy unavailable');
   return
  }
  if(!arg||!Number.isFinite(arg.x)||!Number.isFinite(arg.y)||arg.x<0||arg.x>W||arg.y<0||arg.y>H)return;
  if(op==='devMove'&&Number.isInteger(arg.z)&&arg.z>=0&&arg.z<maps.length){
   dropLock(p);p.drive.on=false;
   Object.assign(p,{...Flight.exterior(arg.z,arg.x,arg.y,p),z:arg.z,moving:false,velocity:{x:0,y:0},radiation:0,goal:null,motion:[0,0,0]});
   p.warpSerial=(p.warpSerial||0)+1
  }
  if(op==='devSpawn'){
   const n=map.spawnTests(arg);
   note(n?'Spawned '+n+' test ships':'Choose open space outside safe zones · Limit 48')
  }
 }
 return {command,active:p=>grants.has(p),revoke:p=>grants.delete(p)}
}
