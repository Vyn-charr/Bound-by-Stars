'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const Flight=require('../client/rules'),world=require('../server/world');
const {start,chartGates}=require('../server/sectors');
test('full tank, no idle drain, automatic cutoff, stationary and moving recharge',()=>{
 for(const id of [3,4,5,6]){
  let state={on:true,energy:1};
  const cap=id===4||id===6?5:3;
  assert.equal(Flight.step(state,id,4,480,0),0);
  assert.equal(state.energy,1);
  assert.equal(Flight.step(state,id,cap,480,Infinity),960*cap);
  assert.equal(state.on,false);assert.equal(state.energy,0);
  Flight.step(state,id,3.5,480,Infinity);assert.equal(state.energy,.5);
  state.on=true;Flight.step(state,id,3.5,480,0);assert.equal(state.energy,1);
  assert.equal(Flight.step(state,id,.05,480,9),9)
 }
});
function scene(){
 const w=world(),a=w.join('Alpha'),b=w.join('Beta'),e=w.maps[0].en[0];
 Object.assign(e,{x:start.x+800,y:start.y,hp:50000,sh:0});
 return {a,b,e,w}
}
test('two sessions share health, client damage and equipment overrides cannot bypass server',()=>{
 const {a,b,e,w}=scene();
 const cmd={target:e.id,fire:true,damage:9999999,hp:9999999,x:200,ship:3,guns:Array(99).fill(4),speed:1e9,laser:0};
 w.input(a,cmd);w.step(.025);
 assert.equal(a.hp,137500);assert.equal(a.x,start.x);assert.equal(a.guns.length,10);
 assert.ok(e.hp>=47125&&e.hp<=47875);const hp=e.hp;
 for(let i=0;i<20;i++){w.input(a,cmd);w.step(.025)}
 assert.equal(e.hp,hp);
 assert.equal(w.snapshot(b).enemies.find(v=>v.id===e.id).hp,hp);
 w.input(b,{target:e.id,fire:true,white:true});w.step(.025);
 assert.ok(hp-e.hp>=8500&&hp-e.hp<=11500);
 assert.equal(w.snapshot(a).others[0].id,b.id)
});
test('distance, unavailable jumps, fitted laser count and cruiser cooldown',()=>{
 const {a,e,w}=scene();
 e.x=start.x+1152;
 w.input(a,{target:e.id,fire:true,actions:[['jump',1]],ship:6,guns:Array(15).fill(4),engines:15});w.step(.025);
 assert.equal(a.z,0);assert.equal(e.hp,50000);
 e.x=start.x+500;w.input(a,{actions:[['mode'],['mode']],target:e.id,fire:true});w.step(.025);
 assert.equal(a.travel,true);assert.equal(a.shield,0);assert.ok(e.hp>=48562&&e.hp<=48938);
 Object.assign(a,chartGates[0][0]);w.input(a,{actions:[['jump',1]]});assert.equal(a.z,1)
});
test('server controls missiles and interval, movement bounds and NPC patrols',()=>{
 const {w,a,e}=scene();
 w.input(a,{target:e.id,actions:[['rocket'],['rocket'],['salvo']],motion:[1000,0,100000]});
 assert.equal(a.motion[0],0);assert.equal(w.snapshot(a).events.length,1);
 for(let i=0;i<100;i++)w.step(.025);
 assert.equal(e.hp,45625);
 for(const [z,m] of w.maps.entries()){
  const npc=m.en[0];Object.assign(a,{x:npc.x,y:npc.y,z});
  for(let i=0;i<100;i++)w.step(.025);
  assert.ok(m.en.every(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)))
 }
});

function duel(){
 const w=world(),a=w.join('Alpha'),b=w.join('Beta');
 for(const m of w.maps)m.step=()=>{};
 Object.assign(a,{x:7600,y:9000});Object.assign(b,{x:7900,y:9000});
 return {w,a,b,attack:{pilotTarget:true,target:b.id,fire:true}}
}
test('PvP laser uses pilot namespace, shield, range and server cooldown',()=>{
 const {w,a,b,attack}=duel(),npc=w.maps[0].en.find(v=>v.id===b.id);
 Object.assign(npc,{x:b.x,y:b.y});const hp=npc.hp,sh=npc.sh;
 w.input(a,{...attack,damage:1e8,white:true});w.step(.025);
 const loss=137500-b.sh-b.hp;
 assert.ok(loss>=8500&&loss<=11500);assert.equal(b.shield,0);assert.equal(b.sh,0);assert.equal(loss,b.capacity-b.hp);
 assert.equal(npc.hp,hp);assert.equal(npc.sh,sh);
 assert.ok(w.snapshot(a).events.some(e=>e.kind==='pilotHit'&&e.id===b.id&&e.amount===Math.round(loss)));
 assert.ok(w.snapshot(b).events.some(e=>e.kind==='laser'&&e.pvp&&e.to===b.id));
 w.input(a,attack);w.step(.025);assert.equal(137500-b.sh-b.hp,loss);
 b.x=a.x+1151;a.laser=0;w.input(a,attack);w.step(.025);assert.equal(137500-b.sh-b.hp,loss)
});
test('PvP respects both sides of a sanctuary, session and sector boundaries',()=>{
 const {w,a,b,attack}=duel();
 for(const state of ['self','other sector','protected shooter','protected target','left']){
  Object.assign(a,{x:7600,y:9000});Object.assign(b,{x:7900,y:9000,z:0});
  if(state==='other sector')b.z=1;
  if(state.startsWith('protected')){
   Object.assign(a,{x:6900,y:15500});Object.assign(b,{x:7000,y:15500});
   if(state==='protected target'){a.x=7000;b.x=6900}
  }
  if(state==='left')w.leave(b);
  w.input(a,{...attack,target:state==='self'?a.id:b.id,actions:[['rocket']]});w.step(.025);
  assert.equal(a.rocket,0);assert.equal(a.laser,0);assert.equal(b.hp,b.capacity);assert.equal(a.hp,a.capacity)
 }
});
test('PvP rockets, launcher, protection on impact, death and respawn',()=>{
 const {w,a,b,attack}=duel();a.loaded=5;
 w.input(a,{...attack,fire:false,actions:[['rocket'],['salvo']]});
 for(let i=0;i<40;i++)w.step(.025);
 assert.equal(137500-b.hp-b.sh,16875);
 a.rocket=0;w.input(a,{...attack,fire:false,actions:[['rocket']]});Object.assign(b,{x:6900,y:15500});
 for(let i=0;i<40;i++)w.step(.025);
 assert.equal(137500-b.hp-b.sh,16875);
 Object.assign(b,{x:7900,y:9000,hp:1,sh:0});
 w.input(a,{...attack,epoch:w.snapshot(a).self.epoch});w.step(.025);
 assert.equal(b.hp,0);assert.equal(b.killer,'Alpha');assert.equal(a.score,1);
 assert.equal(w.snapshot(a).events.filter(e=>e.kind==='pilotKill').length,1);
 for(let i=0;i<165;i++)w.step(.025);
 w.input(b,{actions:[['revive']]});assert.equal(b.hp,b.capacity);assert.ok(w.maps[0].sanctuary(b))
});
test('NPC volley values are shared across sectors including 4-4',()=>{
 const seen=new Set();
 for(const map of world().maps)for(const e of map.en)if(!e.dummy){
  seen.add(e.k);
  const [min,max]=[[2000,4000],[8000,8000],[10000,10000],[20000,20000]][e.k];
  assert.deepEqual([e.low,e.high],[min,max]);
  const damage=Flight.volleyDamage(e);assert.ok(damage>=min&&damage<=max)
 }
 assert.equal(seen.size,4)
});
test('fighters have no shield on spawn, refit or recharge',()=>{
 const w=world(),p=w.join('Pilot');
 assert.equal(p.sh,0);assert.equal(p.shield,0);
 for(const [ship,slots] of [[4,15],[2,8],[3,10],[5,10]]){
  w.input(p,{ship,guns:Array(slots).fill(1),engines:0});
  assert.equal(p.ship,ship);
  if(ship===4){assert.ok(p.sh>0);continue}
  assert.equal(p.shield,0);assert.equal(p.sh,0)
 }
 for(let i=0;i<300;i++)w.step(.025);
 assert.equal(p.sh,0);assert.equal(p.hp,137500)
});
test('shields intercept half of damage and spill excess to hull',()=>{
 for(const [sh,expectedShield,expectedHP] of [[8000,6000,8000],[2000,0,8000],[500,0,6500],[0,0,6000]]){
  const ship={hp:10000,sh};Flight.applyDamage(ship,4000);
  assert.deepEqual(ship,{hp:expectedHP,sh:expectedShield})
 }
});
test('server splits both laser and missile hits equally against a shielded cruiser',()=>{
 const {w,a,b,attack}=duel();
 Object.assign(b,start);
 w.input(b,{ship:4,guns:Array(15).fill(1),engines:15});
 Object.assign(b,{x:7900,y:9000});
 w.input(a,{...attack,actions:[['rocket']]});w.step(.025);
 const loss=b.capacity-b.hp;assert.ok(loss>0);assert.ok(Math.abs(b.shield-b.sh-loss)<1e-6);
 w.input(a,{fire:false});for(let i=0;i<40;i++)w.step(.025);
 assert.ok(Math.abs(b.capacity-b.hp-loss-2187.5)<1e-6);
 assert.ok(Math.abs(b.shield-b.sh-loss-2187.5)<1e-6)
});

test('repeated waypoint commands stop at the same position without reversing heading',()=>{
 const {w,a}=duel(),goal=[a.x+147,a.y+86],angle=Math.atan2(86,147);
 for(let i=0;i<120;i++){
  w.input(a,{goal,motion:[-1,0,200]});w.step(.025);
  assert.ok(Math.abs(angle-a.a)<1e-7)
 }
 assert.ok(Math.hypot(a.x-goal[0],a.y-goal[1])<.001);
 assert.equal(a.moving,false)
});
for(const ship of [4,6])test('Cruiser '+ship+' parallel launchers and travel unloading',()=>{
 const w=world(),a=w.join('Pilot'),e=w.maps[0].en.find(o=>o.dummy);
 w.input(a,{ship,guns:Array(15).fill(4),engines:15,actions:[['load']]});
 const tick=n=>{for(let i=0;i<n*40+1;i++)w.step(.025)};
 tick(5);assert.deepEqual([a.loaded,a.second],[5,5]);
 Object.assign(a,{x:e.x-140,y:e.y});w.input(a,{target:e.id,actions:[['salvo']]});
 assert.equal(w.snapshot(a).events.find(v=>v.kind==='salvo').count,10);
 tick(4);w.input(a,{actions:[['load']]});tick(2);assert.equal(a.second,2);
 w.input(a,{actions:[['mode']]});assert.deepEqual([a.loaded,a.second],[2,0]);
 tick(10);assert.deepEqual([a.loaded,a.second],[5,0]);
 w.input(a,{actions:[['mode']]});assert.equal(a.second,0);
 w.input(a,{target:e.id,actions:[['salvo']]});
 assert.equal(w.snapshot(a).events.find(v=>v.kind==='salvo').count,5)
});

test('Port docking follows all three projected launch decks',()=>{
 const {nearPort,start}=require('../server/sectors');
 const at=(x,y)=>nearPort({x:start.x+43+x/.68,y:start.y-95+y/.68});
 assert.ok(nearPort(start));
 assert.equal(Flight.lanes.length,3);
 for(const [x,y,u,v] of Flight.lanes){
  assert.ok(at(x,y)&&at((x+u)/2,(y+v)/2)&&at(u,v));
  const length=Math.hypot(u-x,v-y);
  assert.ok(!at(u+600*(u-x)/length,v+600*(v-y)/length))
 }
});

test('All fleet hulls are halved and player enrichment survives refits',()=>{
 const w=world(),p=w.join('Pilot');
 const hull=[75000,177500,107500,137500,178000,137500,178000];
 const shields=[75000,181250,0,0,187500,0,187500];
 const {stats}=require('../server/sectors');
 for(const [ship,hp] of hull.entries()){
  w.input(p,{ship,engines:15,guns:Array(stats[ship][3]).fill(4)});
  assert.equal(p.capacity,hp);assert.equal(p.hp,hp);assert.equal(p.shield,shields[ship]);
 }
 assert.deepEqual(Flight.hostileStats.map(row=>row[0]),[3250,11000,27000,155000]);
 assert.equal(Flight.speed(480,false),576);
 assert.equal(Flight.speed(315,true),482)
});

test('Side view keeps the three dock ends reachable and excludes open space',()=>{
 assert.equal(Flight.inPort(940,336),true); // Beyond the short runway, still on the long deck
 for(const [x,y] of [[1090,330],[890,-250],[-1100,0],[0,540]])assert.equal(Flight.inPort(x,y),false);
});
test('EMP interrupts nearby PvP, rejects stale packets, allows new locks, respects cooldown',()=>{
 const {w,a,b,attack}=duel(),c=w.join('far');
 Object.assign(c,{x:b.x+1151,y:b.y});
 w.input(c,attack);w.input(a,attack);
 w.input(b,{actions:[['emp'],['emp']],pilotTarget:true,target:a.id});
 assert.equal(c.target,b.id);assert.equal(a.target,null);assert.equal(a.fire,false);assert.equal(b.target,a.id);
 assert.equal(w.snapshot(b).self.emp,10);
 w.input(a,attack);assert.equal(a.target,null);
 w.input(a,{...attack,epoch:w.snapshot(a).self.epoch});assert.equal(a.target,b.id);
 w.input(b,{actions:[['emp']]});assert.equal(a.target,b.id);
 for(let i=0;i<400;i++)w.step(.025);
 w.input(b,{actions:[['emp']]});assert.equal(a.target,null);
});
test('EMP stun freezes AI and fire for 80 ticks; radius and dummy exemption',()=>{
 const w=world(),p=w.join('one'),m=w.maps[0];
 Object.assign(p,{x:7600,y:9000});
 const [e,f]=m.en.filter(e=>!e.dummy);
 Object.assign(e,{x:p.x+100,y:p.y,cd:0});Object.assign(f,{x:p.x+1151,y:p.y});
 w.input(p,{actions:[['emp']]});assert.equal(e.stun,2);assert.ok(!f.stun);
 assert.ok(!m.en.some(x=>x.dummy&&x.stun));
 for(let i=0;i<80;i++)w.step(.025);
 assert.equal(e.x,p.x+100);assert.equal(e.y,p.y);assert.equal(e.stun,0);
 assert.ok(!w.snapshot(p).events.some(o=>o.kind==='enemy'&&o.from===e.id));
 w.step(.025);assert.ok(!e.locked)
});
test('range boundary, stale lock after escape and return',()=>{
 const {w,a,b,attack}=duel();a.loaded=5;
 b.x=a.x+1151;const cmd={...attack,actions:[['rocket'],['salvo']]};
 w.input(a,cmd);assert.equal(a.rocket,0);assert.equal(a.loaded,5);
 b.x--;w.input(a,cmd);assert.ok(a.rocket>0);assert.equal(a.loaded,0);
 b.x=a.x+2999;w.step(.025);assert.equal(a.target,b.id);
 b.x++;w.step(.025);assert.equal(a.target,null);assert.equal(a.fire,false);
 b.x=a.x+300;w.input(a,attack);assert.equal(a.target,null)
});
test('compact snapshots preserve identity, stun and combat state',()=>{
 const {a,w,e}=scene();Flight.stun(e);
 for(const o of w.snapshot(a).enemies){
  const v=Flight.unpack(JSON.parse(JSON.stringify(Flight.pack(o))));
  assert.ok(Math.hypot(v.x-o.x,v.y-o.y)<.08);
  for(const field of ['id','hp','sh','k','max','maxShield','stun','number'])assert.equal(v[field],o[field]||0);
  for(const field of ['locked','alert','dummy'])assert.equal(v[field],!!o[field])
 }
});
test('0.1 cruiser speed, bare and fully fitted',()=>{
 assert.equal(Flight.speed(210,true,1),268);
 assert.equal(Flight.speed(210,true),321);
 assert.equal(Flight.speed(315,true),482);
 assert.equal(Flight.speed(315,false),378);
 assert.equal(Flight.step({on:true,energy:1},4,1,Flight.speed(315,true),Infinity),964)
});
test('neutral patrols and witnesses only chase the attacker',()=>{
 const w=world(),a=w.join('One'),b=w.join('Two'),map=w.maps[0];
 for(const m of w.maps)assert.equal(m.en.filter(e=>!e.dummy).length,48);
 Object.assign(a,{x:10500,y:8000});Object.assign(b,{x:10601,y:8000});
 const [e,f,g]=map.en;
 for(const [ship,d] of [[e,100],[f,4590],[g,4610]])Object.assign(ship,{x:a.x+d,y:a.y,cd:0,hp:50000});
 w.step(.025);assert.ok(!map.en.some(o=>o.alert));
 w.input(a,{target:e.id,fire:true});w.step(.025);
 assert.equal(e.focus,a);assert.equal(f.focus,a);assert.ok(!g.focus);
 w.input(a,{fire:false});a.x=e.x+6800;w.step(.025);assert.equal(e.focus,a);
 a.x=e.x+7000;w.step(.025);assert.ok(!e.focus)
});
test('Ferium group is extra, serialized, half strength and not refilled',()=>{
 const w=world(),a=w.join('Guest'),m=w.maps[0];
 m.convoy.step(1321);m.convoy.step(1323);
 const team=m.en.filter(e=>e.escort);assert.equal(team.length,7);
 const e=team[0];assert.deepEqual([e.max,e.maxShield,e.low,e.high],[77500,92500,10000,10000]);
 assert.equal(w.snapshot(a).enemies.map(Flight.pack).map(Flight.unpack).filter(e=>e.escort&&e.k===1).length,6);
 for(const ship of team)m.remove(ship);
 assert.equal(m.convoy.status().result,'complete');
 assert.equal(m.en.filter(o=>!o.dummy).length,48)
});
test('Ship speed is rounded once after bonuses, before boost',()=>{
 for(const ship of [4,6])for(let n=0;n<=15;n++)for(const travel of [false,true]){
  for(const percent of [100,105,110,115,120]){
   const base=210+7*n;
   const v=Flight.speed(base,travel,percent/100);
   assert.equal(v,Math.round(base*percent*(travel?1275:1000)/100000));
   assert.equal(Flight.step({on:true,energy:1},ship,1,v,Infinity),v*2);
  }
 }
});
test('Developer rights are per pilot, checked on the host, revoked on disconnect',()=>{
 process.env.BBS_DEV_PASSWORD='test-only';
 const w=world(),p=w.join('One'),q=w.join('Two'),go={x:12500,y:9000,z:1};
 const send=(pilot,op,arg)=>w.input(pilot,{actions:[[op,arg]]});
 send(p,'devAuth','wrong');send(p,'devMove',go);assert.equal(p.z,0);
 for(let i=0;i<85;i++)w.step(.025);
 send(p,'devAuth',process.env.BBS_DEV_PASSWORD);
 assert.equal(w.snapshot(p).self.dev,true);assert.equal(w.snapshot(q).self.dev,false);
 send(q,'devMove',go);assert.equal(q.z,0);
 send(p,'devMove',{...go,x:Infinity});assert.equal(p.z,0);
 send(p,'devMove',go);assert.equal(p.z,1);assert.equal(p.x,go.x);
 const m=w.maps[1],group={x:12500,y:8900,k:1,n:6};
 send(p,'devSpawn',{...group,n:9000});assert.equal(m.en.length,48);
 send(p,'devSpawn',group);assert.equal(m.en.length,54);
 send(q,'devClear');assert.equal(m.en.length,54);
 send(p,'devClear');assert.equal(m.en.length,48);
 send(p,'devMove',{...go,z:0});send(p,'devConvoy');for(let i=0;i<50;i++)w.step(.025);
 assert.equal(w.snapshot(q).enemies.filter(e=>e.escort).length,7);
 w.revoke(p);send(p,'devMove',go);assert.equal(p.z,0);
});
test('2-1: no aggression at close range, on targeting, or on return to an empty sector',()=>{
 const w=world(),p=w.join('Scout'),m=w.maps[0];
 Object.assign(p,{x:8100,y:9200});
 m.spawnTests({x:p.x+80,y:p.y,n:1,k:1});
 const e=m.en.at(-1);
 w.input(p,{target:e.id,fire:false});
 for(let i=0;i<100;i++)w.step(.025);
 assert.ok(!m.en.some(n=>n.alert||n.locked||n.pursuing));
 assert.ok(!w.snapshot(p).events.some(o=>o.kind==='enemy'));
 Object.assign(e,{x:p.x+100,y:p.y});
 w.input(p,{target:e.id,fire:true});w.step(.025);assert.equal(e.aggressor,p);
 p.z=1;w.step(.025);p.z=0;w.step(.025);
 assert.ok(!m.en.some(n=>n.alert||n.locked||n.pursuing||n.aggressor))
});
test('patrol throttle and formation speed respect hull limits',()=>{
 const rules=require('../client/encounters');
 for(const z of [0,4])for(let k=0;k<4;k++){
  const e={k},cap=rules.maxSpeed(k,z);
  assert.equal(rules.patrolSpeed(e,z,0),cap);
  assert.ok(e.slowAt>=9&&e.slowAt<16);
  const slow=rules.patrolSpeed(e,z,e.slowAt);
  assert.ok(slow<cap*.5&&slow>cap*.3);
  assert.equal(rules.patrolSpeed(e,z,e.resumeAt),cap);
  assert.ok(Number.isInteger(cap))
 }
 const leader={k:0,x:155,y:-138,vx:294,vy:0},f={k:1,x:0,y:0};
 leader.wing=f.wing={members:[leader,f]};
 assert.equal(rules.patrolSpeed(leader,0,0),294);
 assert.equal(rules.follow(f,leader,1,0)[1],294);
 f.x=-400;assert.equal(rules.follow(f,leader,1,0)[1],382)
});

for(const n of [0,1,2,3,5])test('Freighter · route, formation and waves with '+n+' escorts',()=>{
 const factory=require('../client/freighter'),base={x:3780,y:15530},gate=chartGates[0][0];
 let serial=0,rewards=0,started=0,elapsed=0,lastPos,previous=new Map(),peaks=0;
 const ships=[],players=Array.from({length:n},()=>({hp:1})),far={hp:1,x:0,y:0},waves=[];
 const f=factory({base,gate,safe:()=>false,spawn:(i,b,v)=>({...v,k:0,id:serial++,hp:3250,sh:3200,cd:0})});
 for(let j=0;j<4320;j++){
  const q=f.snapshot(far),h=q.allies.find(s=>s.role==='Freighter');
  for(const v of q.allies.filter(s=>s.role==='Panthera')){
   const old=previous.get(v.id);
   if(old){
    const speed=Math.hypot(v.x-old.x,v.y-old.y)/.05;
    assert.ok(speed>300&&speed<660)
   }
   previous.set(v.id,{...v})
  }
  if(h){
   if(lastPos&&!h.landing)assert.ok(Math.abs(Math.hypot(h.x-lastPos.x,h.y-lastPos.y)-7.5)<.01);
   lastPos={x:h.x,y:h.y};
   assert.equal(q.allies.filter(s=>s.role==='Raven').length,2);
   const targets=h.guns.map(g=>g.target).filter(x=>x!=null);
   // Later waves can overlap with survivors. Measure isolated turret capacity on wave one.
   if(waves.length===1)peaks=Math.max(peaks,targets.length);
   assert.ok(targets.length<=3);
   assert.equal(targets.length,new Set(targets).size);
   for(const p of players){p.x=h.x;p.y=h.y}
   for(const e of ships){e.x=h.x+300;e.y=h.y+200}
  }else lastPos=null;
  elapsed+=.05;
  const before=serial;
  f.step(.05,ships,[...players,far],ev=>{if(ev.kind==='departure')started++},
   e=>ships.splice(ships.indexOf(e),1),v=>{assert.notEqual(v,far);rewards++});
  if(serial>before)waves.push(serial-before)
 }
 assert.ok(waves.length===3||waves.length===4);
 assert.ok(waves.every(v=>v===Math.min(6,Math.max(1,n)*2)));
 assert.equal(peaks,n>=2?3:2);assert.equal(rewards,n);assert.equal(started,1)
});
test('Freighter · ordinary raiders lock moving cargo only within 480, return after retaliation',()=>{
 const w=world(),a=w.join('Test'),m=w.maps[0];let e;
 for(let i=0;i<3000&&!e;i++){w.step(.025);e=m.en.find(u=>u.raid)}
 assert.ok(e);const h=e.raidFocus;assert.equal(h.role,'Freighter');
 a.x=h.x;a.y=h.y;
 const point=(distance)=>{e.x=h.x+distance;e.y=h.y;e.cd=0;w.step(.025);return w.snapshot(a).events};
 assert.ok(!point(800).some(v=>v.kind==='cargoVolley'&&v.from===e.id));assert.equal(e.locked,false);
 assert.ok(point(400).some(v=>v.kind==='cargoVolley'&&v.from===e.id));
 m.provoke(e,a);point(350);assert.equal(e.raidFocus,a);
 a.x=h.x+1550;point(400);assert.equal(e.raidFocus,h);
});
test('Home fleet isolates event NPCs and patrols remove ordinary raiders in a single volley',()=>{
 const worldFleet=require('../client/freighter'),base={x:4000,y:15000};
 const fleet=worldFleet({base,gate:{x:27000,y:800},safe:()=>false});
 const en=[{...base,k:0,hp:3250,sh:3200,id:1},{...base,k:0,hp:3250,sh:3200,id:2,escort:true}];
 let hits=0;
 for(let i=0;i<94;i++)fleet.step(.025,en,[],e=>{if(e.kind==='friendly')hits++},e=>en.splice(en.indexOf(e),1));
 assert.equal(hits,0);
 en.pop();
 for(let i=0;i<44;i++)fleet.step(.025,en,[],()=>hits++,e=>en.splice(en.indexOf(e),1));
 assert.equal(hits,1);assert.equal(en.length,0)
});

test('Freighter lands at the central foundry, even with nobody watching',()=>{
 const w=world(),f=w.maps[0].fleet,h=Flight.foundry();
 assert.deepEqual([h.x,h.y],[14400,9600]);
 const cargo=z=>f.snapshot(null,z).allies.find(s=>s.role==='Freighter');
 let landing=0,travel=0;
 for(let i=0;i<8000;i++){
  w.step(.025);
  const v=cargo(0);
  if(v){
   travel+=.025;
   if(v.landing){landing+=.025;assert.equal(v.fade,1);assert.equal(v.x,h.x-600);assert.equal(v.y,h.y+300)}
  }
  assert.equal(cargo(1),undefined);assert.equal(cargo(3),undefined)
 }
 assert.ok(Math.abs(landing-f.descent)<.04);assert.ok(Math.abs(travel-f.length/f.cruise-f.descent)<.1);
});
test('Hostile fire stops beyond 1035 while tracking and player weapons retain 1150',()=>{
 const w=world(),p=w.join('Pilot'),m=w.maps[0];
 Object.assign(p,{x:7600,y:9000});
 const e=m.en.find(n=>!n.dummy&&!n.raid);
 Object.assign(e,{x:p.x+1036,y:p.y,cd:0});
 m.provoke(e,p);
 for(let i=0;i<24;i++){
  e.x=p.x+1036;e.y=p.y;w.step(.025);
  assert.equal(e.cd,0);
 }
 assert.ok(e.locked);
 e.x=p.x+1035;e.y=p.y;w.step(.025);
 assert.ok(w.snapshot(p).events.some(v=>v.kind==='enemy'&&v.from===e.id));
 assert.equal(Flight.range,1150);
});
test('Freighter draws a new 5–7 minute delay at each 2-1 completion, including empty sectors',()=>{
 const draws=[0,.5,.999999];
 const f=require('../client/freighter')({base:{x:3780,y:15530},gate:chartGates[0][0],gates:chartGates,safe:()=>false,scheduleRandom:()=>draws.shift()});
 let tick=0,departures=0;
 const cargo=()=>f.snapshot(null,0).allies.find(v=>v.role==='Freighter');
 function step(n){
  for(let i=0;i<n;i++){
   tick++;f.step(.25,[],[],e=>{if(e.kind==='departure')departures++},()=>{},()=>{},true)
  }
 }
 step(71);assert.equal(departures,0);step(1);assert.equal(departures,1);
 for(const [i,delay] of [300,360,420].entries()){
  const id=cargo().id;
  while(cargo()&&tick<10000)step(1);
  assert.equal(draws.length,2-i);
  step(delay*4-1);assert.equal(cargo(),undefined);assert.equal(departures,i+1);
  step(1);assert.equal(departures,i+2);assert.notEqual(cargo().id,id);
 }
});
test('Shared drill: distance, exclusion, observer beam, server yield, cooldown, reactivation',()=>{
 const w=world(),a=w.join('a'),b=w.join('b'),v=Flight.drillField(28800,19200)[0];
 const use=(p,key)=>w.input(p,{drill:[0,key,0,0]});
 use(a,1);assert.ok(w.snapshot(a).events.some(e=>e.denied));
 Object.assign(a,Flight.approach(v));Object.assign(b,Flight.approach(v));
 use(a,2);use(b,1);
 const view=w.snapshot(b);assert.equal(view.others[0].drill,0);assert.ok(view.events.some(e=>e.denied));
 for(let i=0;i<645;i++){
  const u=Flight.drillTarget(v,(i+1)*.025);
  w.input(a,{drill:[0,2,u.x,u.y]});w.step(.025)
 }
 assert.equal(w.snapshot(a).events.filter(e=>e.kind==='drillResult'&&e.amount===8).length,1);
 const end=w.snapshot(b);assert.equal(end.others[0].drill,null);assert.equal(end.depleted[0][0],0);
 use(b,2);assert.ok(w.snapshot(b).events.some(e=>e.denied));
 for(let i=0;i<2401;i++)w.step(.025);
 use(b,3);assert.equal(w.snapshot(a).others[0].drill,0);
 w.input(b,{});assert.equal(w.snapshot(a).others[0].drill,null)
});
test('Orbital Foundry: three independent A cores, shared cooldowns and rewards',()=>{
 const w=world(),field=Flight.drillField(28800,19200),sites=field.filter(v=>v.clamped);
 assert.equal(field.length,15);
 assert.deepEqual(sites.map(v=>[v.i,v.rank]),[[0,'A'],[1,'A'],[2,'A']]);
 const crew=sites.map(v=>Object.assign(w.join('Miner'+v.id),Flight.approach(v)));
 for(let n=1;n<=1124;n++){
  sites.forEach((v,i)=>{
   const u=Flight.drillTarget(v,n*.025);
   w.input(crew[i],{drill:[v.id,1,u.x,u.y]})
  });
  w.step(.025)
 }
 crew.forEach((p,i)=>{
  const s=w.snapshot(p),payout=s.events.filter(e=>e.kind==='drillResult');
  assert.deepEqual(s.depleted.map(e=>e[0]),[12,13,14]);
  assert.deepEqual(payout.map(e=>[e.i,e.amount,e.core]),[[i,62,1]])
 })
});
test('Foundry · server routes around walls, excludes manual movement, protects open berths',()=>{
 const h=Flight.foundry(),w=world(),a=w.join('A'),b=w.join('B'),goal=[h.x+2800,h.y];
 Object.assign(a,{x:h.x-2800,y:h.y});const radius=()=>Math.hypot(a.x-h.x,a.y-h.y);
 for(let i=0;i<1900;i++){
  w.input(a,{goal,boost:true});w.step(.025);assert.ok(Math.hypot(a.x-h.x,a.y-h.y+180)>570);
  if(a.x===goal[0]&&a.y===goal[1])break
 }
 assert.ok(Math.hypot(a.x-goal[0],a.y-goal[1])<1);
 Object.assign(a,{x:h.x,y:h.y+610});
 for(let i=0;i<50;i++){w.input(a,{motion:[0,-1,100]});w.step(.025);assert.ok(radius()>=460*h.scale+24-.01)}
 Object.assign(b,{x:a.x+90,y:a.y});
 w.input(b,{target:a.id,pilotTarget:true,fire:true});assert.equal(b.target,null);
 for(const v of Flight.drillField(28800,19200).slice(12)){
  const p=Flight.approach(v);assert.ok(w.maps[0].sanctuary(p));assert.ok(!w.maps[1].sanctuary(p));
  assert.deepEqual(Flight.exterior(0,p.x,p.y),p)
 }
});
test('Drill shrinks by one division per layer, spin accelerates and fracture forfeits ore',()=>{
 const v=Flight.drillField(28800,19200)[12],b=Flight.newDrill(v,1);
 for(let i=0;i<7;i++){b.depth=(i+.1)/7;assert.equal(Flight.drillLayer(b).radius,100-i*13)}
 assert.ok(Flight.drillSpin(6)-Flight.drillSpin(5)>Flight.drillSpin(2)-Flight.drillSpin(1));
 assert.equal(Flight.drillYield(b).amount,Math.floor(b.depth*v.units));
 const depth=b.depth;
 for(let n=0;n<200&&b.heat<1;n++){
  const u=Flight.drillTarget(v,b.age+.025);b.x=u.x>0?-94:94;Flight.drillStep(b,.025)
 }
 assert.equal(b.depth,depth);assert.equal(b.heat,1);assert.equal(Flight.drillYield(b).amount,0);assert.equal(Flight.drillYield(b).core,0)
});
test('Foundry slows down under thrust and allows immediate retreat',()=>{
 const drive={on:true,energy:1},y=9600+460*.85+24;
 const move=(gap,dy)=>Flight.move(0,14400,y+gap,0,dy,drive,3,.025,480,1000)[1]*dy;
 const a=move(350,-1),b=move(60,-1),c=move(6,-1);
 assert.ok(a>b&&b>0&&c<0);assert.ok(move(0,-1)<0);assert.ok(move(0,1)>20);
});
test('Only complete A deposits yield a core, interruptions lose both items',()=>{
 for(const v of Flight.drillField(28800,19200)){
  for(const [depth,heat,abort] of [[1,0,false],[1,1,false],[.99,0,false],[.99,0,true],[.99,1,false]]){
   const r=Flight.drillYield({v,depth,heat},abort);
   assert.equal(r.amount,abort||heat?0:Math.floor(depth*v.units));
   assert.equal(r.core,!abort&&!heat&&depth===1&&v.grade===3?1:0)
  }
 }
});
test('Foundry · drift outward, slide under thrust and retreat in one tick',()=>{
 const drive={on:true,energy:1},edge=9600+460*.85+24;
 let x=14400,y=edge;
 function step(u,v){
  const [dx,dy]=Flight.move(0,x,y,u,v,drive,3,.025,480,10000);
  x+=dx;y+=dy;assert.ok(y>=edge);return [dx,dy]
 }
 for(let i=0;i<80;i++)step(0,-1);
 assert.ok(y-edge>7.9&&y-edge<=8);
 for(let i=0;i<3;i++)assert.ok(step(.6,-.8)[0]>14);
 assert.ok(step(0,1)[1]>23);
 const stop=Flight.exterior(0,14400,9600,{x:14400,y:edge+600});
 assert.ok(Math.abs(stop.y-edge-8)<.001)
});
test('Foundry · every wall joint has a stable exit',()=>{
 for(const poly of Flight.walls)for(const e of poly){
  const p={x:e.x-e.u*32,y:e.y-e.v*32};
  Flight.constrain(0,p);
  const q={...p};Flight.constrain(0,q);assert.deepEqual(p,q);
  for(const wall of Flight.walls)assert.ok(wall.some(a=>(p.x-a.x)*a.u+(p.y-a.y)*a.v>=-1e-5))
 }
});
test('Foundry · open wall ends and short braking zone',()=>{
 const y=9600+460*.85,drive={on:true,energy:1};
 const step=gap=>Flight.move(0,14400,y+gap,0,-1,drive,3,.025,480,1000)[1];
 assert.equal(step(160),-24);
 assert.ok(step(80)>-24&&step(80)<0);
 assert.equal(step(32),0);
 for(const sign of [-1,1]){
  const x=14400+sign*98*8.5;
  const goal=Flight.exterior(0,x,9600-106*8.5,{x:14400,y:9600-106*8.5});
  assert.equal(goal.x,x);
 }
});
test('Drill edge moves continuously across divisions for every grade',()=>{
 for(const v of Flight.drillField(28800,19200)){
  const b=Flight.newDrill(v,1);let prev=100;
  for(let i=0;i<=1100;i++){
   b.depth=i/1100;
   const {radius}=Flight.drillLayer(b);
   assert.ok(radius<=prev+1e-8&&prev-radius<.15);
   prev=radius
  }
  assert.equal(prev,100-13*(3+v.grade))
 }
});
test('Four seconds per layer, stable spin cap and exact full yield across frame rates',()=>{
 for(const v of Flight.drillField(28800,19200).slice(0,4)){
  const seconds=[16,20,24,28][v.grade];
  for(const fps of [30,40,60,144]){
   const b=Flight.newDrill(v,1);
   for(let n=1;n<=seconds*fps;n++){
    Object.assign(b,Flight.drillTarget(v,n/fps));
    assert.equal(Flight.drillStep(b,1/fps),n===seconds*fps)
   }
   assert.equal(Flight.drillYield(b).amount,v.units)
  }
  assert.ok(Math.abs((Flight.drillSpin(seconds+1,seconds)-Flight.drillSpin(seconds,seconds))/(2*Math.PI)-.45)<1e-9)
 }
});
