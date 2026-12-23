'use strict';
const fleetRules=typeof module!=='undefined'?require('./rules'):Flight;
const dockDepth=.68,watchOffset=2330,portShift=310;
const oldW=14400,oldH=9600,W=2*oldW,H=2*oldH,base={x:3780,y:H-3670},start={x:base.x+267,y:base.y+95},clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rand=(a,b)=>a+Math.random()*(b-a);
// Stable order is part of the save and network formats.
const mapData=[
 {id:'2-1',name:'Alpha Centauri B',tier:0,homeFleet:true,academy:true,foundry:true,feriumEvent:true},
 {id:'2-2',name:'Debris Belt',tier:1},
 {id:'2-3',name:'Nebula Rim',tier:2},
 {id:'2-4',name:'The Rift',tier:3,flagship:true},
 {id:'4-4',name:'Pillars of Creation',tier:4,flagship:true,elite:1.85},
 {id:'4-2',name:'Crossroads',tier:1}
].map(m=>Object.freeze({width:W,height:H,patrols:48,elite:1,flagship:false,homeFleet:false,...m}));
const zones=mapData.map(m=>m.name);
// Keep save indices stable. Coordinates in chart space match the portal endpoints.
const ids=[...mapData.map(m=>m.id),'1-1','1-2','1-3','1-4','4-1','4-3','3-1','3-2','3-3','3-4'];
const chartRects=[[40,496],[201,496],[201,391],[363,496],[493,265],[363,391],[40,43],[201,43],[201,141],[363,43],[363,141],[643,265],[948,265],[792,265],[792,141],[792,391]];
const lanes=[
 [0,1,[[169,503],[201,503]]],
 [1,3,[[330,535],[363,535]]],
 [1,2,[[322,496],[322,468]]],
 [2,3,[[330,400],[347,400],[347,504],[363,504]]],
 [2,5,[[330,429],[363,429]]],
 [3,5,[[427,496],[427,468]]],
 [5,4,[[480,391],[480,332],[493,332]]],
 [5,10,[[374,391],[374,218]]],
 [5,11,[[492,457],[654,457],[654,342]]],
 [4,10,[[493,275],[480,275],[480,218]]],
 [4,11,[[622,303],[643,303]]],
 [10,11,[[492,151],[654,151],[654,265]]],
 [6,7,[[169,110],[201,110]]],
 [7,8,[[322,120],[322,141]]],
 [7,9,[[330,54],[363,54]]],
 [8,9,[[330,208],[347,208],[347,110],[363,110]]],
 [8,10,[[330,179],[363,179]]],
 [9,10,[[427,120],[427,141]]],
 [11,14,[[760,265],[760,179],[792,179]]],
 [11,15,[[760,342],[760,429],[792,429]]],
 [12,13,[[948,332],[921,332]]],
 [13,14,[[806,265],[806,218]]],
 [13,15,[[806,342],[806,391]]],
 [14,15,[[921,210],[936,210],[936,400],[921,400]]]
];
const chartGates=ids.map(()=>[]);
function connectGate(from,to,point){
 const [x,y]=chartRects[from];
 const side=(u,limit,pad)=>u<.25?pad:u>.75?limit-pad:limit/2;
 chartGates[from].push({to,x:side((point[0]-x)/129,W,950),y:side((point[1]-y)/77,H,800)})
}
for(const [a,b,path] of lanes){connectGate(a,b,path[0]);connectGate(b,a,path[path.length-1])}
const routes=chartGates.map(list=>list.map(v=>v.to));
const unavailable=i=>i<0||i>=zones.length;
const denied='Access denied: Unknown destination';
const models=['Swift','Leopard','Snow Leopard','Panthera','Devourer','Raven','Bastion'],stats=fleetRules.fleet.map(row=>row.slice()),prices=[0,650,900,1650,2400],freeFleet=true;
stats.push(stats[3],stats[4]);prices.push(prices[3],prices[4]);
const laserTypes=[
 {name:'Empty',damage:0,color:'#70859b'},
 {name:'L-1',damage:65,color:'#7dcfbc'},
 {name:'L-1M',damage:140,color:'#63bdff'},
 {name:'L-3',damage:175,npc:15,color:'#be9afa'},
 {name:'L-4M',damage:200,color:'#ffc675'}
];
if(typeof module!=='undefined')module.exports={mapData,ids,dockDepth,watchOffset,portShift,W,H,base,start,clamp,dist,rand,zones,chartGates,models,stats,laserTypes};
