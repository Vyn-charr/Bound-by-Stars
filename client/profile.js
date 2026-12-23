'use strict';
function cruiser(i=data.ship){return i===4||i===6}
const fresh=()=>({cash:80,ship:3,owned:[0,3],racks:{},armor:0,ore:0,cores:[0,0,0],stage:0,count:0,missiles:8,kills:0});
// All pilot slots share the orbital supply. Daily boundary at 00:00 UTC.
function oreDay(){return Math.floor(Date.now()/86400000)}
let supplyDay=oreDay(),depleted=new Set();
function loadSupply(snapshot){
 supplyDay=oreDay();
 // During migration preserve the old local day's harvest until the next UTC reset.
 const current=snapshot?.day===supplyDay||(!snapshot?.utc&&snapshot?.day===supplyDay+1);
 depleted=new Set(current&&Array.isArray(snapshot.nodes)?snapshot.nodes:[])
}
const rosterKey='ashharr.frontier.roster.v2',slotCount=24;
let slots=Array(slotCount).fill(null),activeSlot=0,pendingSlot=null,data=fresh();
if(!net.enabled)try{
 const roster=JSON.parse(localStorage.getItem(rosterKey));
 if(roster&&Array.isArray(roster.slots)){
  loadSupply(roster.supply);
  slots=slots.map((_,i)=>roster.slots[i]?.pilot?roster.slots[i]:null);
  activeSlot=slots[roster.active]?roster.active:Math.max(0,slots.findIndex(Boolean));
  data=slots[activeSlot]||fresh()
 }else{
  const old=JSON.parse(localStorage.getItem('ashharr.frontier.v1'));
  if(old?.pilot&&Array.isArray(old.owned)){data=Object.assign(fresh(),old);slots[0]=data}
 }
}catch{}
function save(){
 if(net.enabled)return;
 if(!data.pilot)return;
 slots[activeSlot]=data;
 try{localStorage.setItem(rosterKey,JSON.stringify({active:activeSlot,slots,supply:{utc:true,day:supplyDay,nodes:[...depleted]}}))}catch{msg('Could not save your pilots. Check your browser storage.')}
}
let z=0,p=Entities.Ship.pilot(data.ship,{...start,a:-.7,hp:0,sh:0}),target=null,auto=false,dest=null,en=[],drops=[],shots=[],fx=[],rocks=[],keys={},t=0,shotcd=0,drive={energy:1,on:false},rktcd=0,lastHit=-10,quiet=0,mode='',cw,ch,cam={x:0,y:0};
