'use strict';
const rules=require('../client/encounters');
module.exports=function createConvoy(definition,units,spawn){
 let next=rules.delay(),start=null,arrival=0,cycle=0,result='';
 function reset(now,outcome){start=null;result=outcome;next=now+rules.delay()}
 return {
  post(slot,t){return rules.post(slot,t-start)},
  trigger(){if(!definition.feriumEvent||start!==null)return false;next=0;return true},
  status(){return {cycle,result}},
  removed(e,t){if(e.escort&&!units.some(u=>u.escort))reset(t,'complete')},
  step(t){
   if(!definition.feriumEvent)return;
   if(start===null){
    if(t<next)return;
    start=t;arrival=t+rules.warp;return
   }
   if(arrival&&t>=arrival){
    cycle++;result='';units.push(...rules.create(spawn));arrival=0
   }
   if(t<start+rules.warp+rules.duration||units.some(e=>e.escort&&e.aggressor))return;
   for(let j=units.length-1;j>=0;j--)if(units[j].escort)units.splice(j,1);
   reset(t,'departed')
  }
 }
}
