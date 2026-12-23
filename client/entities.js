'use strict';
// Shared by the authoritative server and the offline simulation.
const Entities=(()=>{
 const node=typeof module!=='undefined';
 const rules=node?require('./rules'):Flight;
 const catalog=node?require('./galaxy'):{stats,models,mapData,chartGates};
 const playerHull=i=>[0,1,2,3,8,9,10][i];
 class Hull {
  constructor(id,name,[hp,shield,speed,lasers],drives=0){
   Object.assign(this,{id,name,hp,shield,speed,lasers,drives});
   Object.freeze(this)
  }
 }
 const hulls=[];
 catalog.stats.forEach((row,i)=>hulls[playerHull(i)]=new Hull(playerHull(i),catalog.models[i],row,i===4||i===6?15:0));
 rules.hostileStats.forEach(([hp,sh],k)=>hulls[4+k]=new Hull(4+k,['Raider','Interceptor','Gunship','Flagship'][k],[hp,sh,rules.hostileSpeeds[k],1]));
 hulls[11]=new Hull(11,'Freighter',[1,0,150,3]);
 Object.freeze(hulls);
 const profiles={
  pilot:{skills:['laser','rocket','launcher','boost','emp','drill','mode'],range:rules.range},
  guard:{skills:['laser'],ammo:3,damage:8000,range:1050},
  escort:{skills:['laser'],ammo:0,damage:420,range:1150},
  cargo:{skills:['turret'],ammo:0,damage:300,range:1150},
  hostile:{skills:['laser'],ammo:0,range:rules.enemyRange}
 };
 class Build {
  constructor(profile,skills=profiles[profile].skills){
   const spec=profiles[profile];
   Object.assign(this,{profile,skills:[...new Set(skills)],range:spec.range,ammo:spec.ammo,damage:spec.damage});
   this.racks=new Map()
  }
  // Future class modifiers belong here. The current build uses the unmodified hull.
  value(hull,key){return hull[key]}
  allows(skill){return this.skills.includes(skill)}
 }
 class Ship {
  constructor(hullId,controller,profile,state={},behavior=null){
   const hull=hulls[hullId];
   Object.assign(this,{x:0,y:0,a:0,vx:0,vy:0,cd:0,hp:hull.hp,sh:hull.sh,max:hull.hp,maxShield:hull.shield},state);
   this.hullId=hullId;this.controller=controller;this.behavior=behavior;
   this.build=new Build(profile)
  }
  // Remote ships use the same type. Snapshots never carry executable AI or a player's build.
  static remote(v){
   if(v.role)return new Ship(v.hullId,'ai',v.behavior,v,v.behavior);
   if(v.ship!=null)return Ship.pilot(v.ship,v);
   return new Ship(v.k+4,'ai','hostile',v,'combat')
  }
  static pilot(i,state){return new Ship(playerHull(i),'player','pilot',{...state,ship:i})}
  get hull(){return hulls[this.hullId]}
  get slots(){return this.build.value(this.hull,'lasers')}
  mount(i){
   this.ship=i;this.hullId=playerHull(i)
  }
  has(skill){
   return this.build.allows(skill)&&(skill!=='mode'||this.hull.drives>0)&&
    (skill!=='laser'||this.slots>0)
  }
  equip(guns){
   const n=this.slots;
   if(!Array.isArray(guns)||guns.length!==n||!guns.every(x=>Number.isInteger(x)&&x>=0&&x<=4))return false;
   const rack=this.build.racks.get(this.hullId)||[];
   rack.splice(0,n,...guns);this.build.racks.set(this.hullId,rack);this.guns=rack;
   return true
  }
  activeGuns(){return this.guns.slice(0,this.slots).filter(Boolean).slice(0,this.travel?5:this.slots)}
  canShoot(distance,remaining,skill='laser'){
   return this.hp>0&&!(this.stun>0)&&remaining<=1e-8&&distance<=this.build.range&&this.has(skill)
  }
  tryShot(distance,mount=this){
   if(!this.canShoot(distance,mount.cd,mount===this?'laser':'turret'))return false;
   mount.cd=1+Math.min(0,mount.cd);return true
  }
 }
 const sectors=Object.freeze(catalog.mapData.map((definition,index)=>Object.freeze({
  ...definition,index,gates:Object.freeze(catalog.chartGates[index].map(g=>Object.freeze({...g})))
 })));
 class Sector {
  constructor(index){
   this.definition=sectors[index];
   if(!this.definition)throw RangeError('Unknown destination');
   this.gates=this.definition.gates.map(g=>({...g}));
   this.en=[];this.queue=[]
  }
 }
 return {Ship,Build,Hull,Sector,hulls,sectors,playerHull}
})();
if(typeof module!=='undefined')module.exports=Entities;
