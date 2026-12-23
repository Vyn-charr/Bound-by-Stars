'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Ship,Sector,hulls,sectors}=require('../client/entities');
const world=require('../server/world');
test('One Panthera hull, separate controllers, racks and skills',()=>{
 const w=world(),a=w.join('Pilot'),b=w.join('Other');
 w.maps[0].fleet.step(2,[],[],()=>{},()=>{},()=>{});
 const guard=w.maps[0].fleet.snapshot(a).allies[0];
 for(const ship of [a,b,guard,...w.maps[0].en.filter(e=>!e.dummy)])assert.ok(ship instanceof Ship);
 assert.equal(a.hull,guard.hull);assert.ok(Object.isFrozen(a.hull));
 assert.equal(a.controller,'player');assert.equal(guard.controller,'ai');
 assert.equal(guard.build.ammo,3);assert.ok(!guard.has('emp'));
 a.build.skills.length=0;a.guns[0]=0;
 assert.ok(b.has('emp'));assert.equal(b.guns[0],4);assert.ok(!a.canShoot(10,0));
 assert.ok(guard.tryShot(800));assert.ok(!guard.tryShot(800))
});
test('Server cannot be given extra slots or skills in a packet',()=>{
 const w=world(),p=w.join('Pilot');
 w.input(p,{ship:3,guns:Array(11).fill(1),skills:['mode'],slots:11,damage:99999});
 assert.equal(p.slots,10);assert.equal(p.guns.length,10);assert.equal(p.guns[0],4);assert.ok(!p.has('mode'));
 w.input(p,{ship:6,engines:0,guns:Array(15).fill(3)});
 assert.equal(p.hull,hulls[10]);assert.ok(p.has('mode'));assert.equal(p.activeGuns().length,15);
 assert.equal(p.build.racks.get(3).length,10)
});
test('One definition per map, local mutable state and reciprocal active gates',()=>{
 for(const def of sectors){
  const a=new Sector(def.index),b=new Sector(def.index);
  assert.ok(Object.isFrozen(def));assert.equal(a.definition,b.definition);
  a.queue.push(1);a.en.push(2);a.gates[0].x=-1;
  assert.equal(b.queue.length+b.en.length,0);assert.ok(b.gates[0].x>0);
  for(const gate of b.gates)if(sectors[gate.to])assert.ok(sectors[gate.to].gates.some(g=>g.to===def.index))
 }
 assert.throws(()=>new Sector(99))
});
