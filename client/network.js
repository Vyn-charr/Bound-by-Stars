'use strict';
// Each connection controls one guest. Only inputs and equipment choices leave this page.
const net={
 enabled:location.protocol!=='file:'&&!location.search.includes('solo'),
 epoch:0,rtt:0,key:'',others:[],motion:[0,0,0],goal:null,actions:[],offset:[0,0],history:[],seq:0,
 arrived(goal){return this.lastSelf&&this.lastSelf.z===z&&dist(this.lastSelf,goal)<1},
 action(kind,arg){this.actions.push([kind,arg]);if(kind==="emp")this.flush?.()},
 start(){
  const badge=document.createElement('div');
  badge.style.cssText='position:fixed;right:12px;top:8px;font:600 11px Segoe UI,sans-serif;color:#87d8ed;pointer-events:none';
  document.body.append(badge);badge.textContent='ONLINE · GUEST';
  const url=new URL('/sync',location.href);
  url.protocol=location.protocol==='https:'?'wss:':'ws:';
  let ws,retry=0,ended=false,lastPacket=0;
  const connect=()=>{
   const socket=ws=new WebSocket(url);
   lastPacket=performance.now();badge.textContent='CONNECTING…';
   socket.onopen=()=>{if(socket===ws)send()};
   socket.onclose=e=>{
    if(socket!==ws)return;
    if(bore)closeDrill();
    developer.set(false);ws=null;this.history=[];this.offset=[0,0];this.actions.length=0;
    if(e.code===1006&&location.protocol==='https:'){
     fetch('/rules.js',{method:'GET',cache:'no-store'}).then(r=>{if(!ws&&r.status===403)location.reload()}).catch(()=>{})
    }
    if(e.code===4001){ended=true;badge.textContent='SESSION ENDED · RELOAD';return}
    retry=performance.now()+1000;
    badge.textContent=e.code===4002?'SECTOR FULL · RETRYING':'RECONNECTING…'
   };
   socket.onmessage=event=>{
    if(ws!==socket)return;
    lastPacket=performance.now();
    const s=JSON.parse(event.data);
    if(s.key)this.key=s.key;
    for(const ev of s.events)if(ev.kind==="drillResult")applyDrillResult(ev);
    developer.set(!!s.self.dev);
    for(const ev of s.events)if(ev.kind==='devNote')developer.note(ev.text);
    if(s.units)s.enemies=s.units.map(Flight.unpack);
    const i=this.history.findIndex(c=>c.seq===s.ack);
    if(i<0)return;
    this.history.splice(0,i);
    const cmd=this.history[0];
    const sample=Math.max(0,lastPacket-cmd.sent-s.age*1000);
    this.rtt=this.rtt?this.rtt*.85+sample*.15:sample;
    if(s.self.epoch!==this.epoch){
     this.epoch=s.self.epoch;clearLock();
     this.actions=this.actions.filter(a=>a[0]!=='rocket'&&a[0]!=='salvo');
     if(this.lastSelf?.warpSerial===s.self.warpSerial)msg('Target lock lost')
    }
    badge.textContent='ONLINE  ·  '+Math.round(this.rtt)+' ms  ·  '+(1+s.others.length)+' IN SECTOR  ·  '+s.self.score+' KILLS';
    if(cmd.ship!==data.ship||this.actions.some(a=>a[0]==='jump'||a[0]==='revive')||
       this.history.slice(1).some(v=>v.actions.some(a=>a[0]==='jump'||a[0]==='revive')))return;
    this.receive(s,cmd)
   }
  };
  const send=()=>{
   if(!data.pilot||ended)return;
   const now=performance.now();
   if(!ws){if(now>=retry)connect();return}
   if(now-lastPacket>6000){ws.close();return}
   if(ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>8192)return;
   const idle=document.hidden||transit||data.death;
   const armed=canAttack(target);
   const cmd={collectKey:idle?null:this.collectKey,drill:!idle&&bore?.active?[bore.v.id,bore.key,bore.x,bore.y]:null,compact:true,epoch:this.epoch,seq:++this.seq,name:data.pilot.name,ship:data.ship,guns:loadout(data.ship),
    engines:cruiser()?driveSlots().filter(Boolean).length:0,white:data.battery===3,boost:drive.on,
    goal:idle?null:this.goal,motion:idle?[0,0,0]:this.motion,fire:armed&&auto&&!transit,
    target:armed?target.id:null,pilotTarget:armed&&target.ship!=null,actions:this.actions.splice(0,8)};
   ws.send(JSON.stringify(this.history.length?cmd:{...cmd,key:this.key}));
   this.collectKey=null;cmd.sent=now;this.history.push(cmd);
   if(this.history.length>250)this.history.shift()
  };
  this.timer=setInterval(send,25);
  this.flush=send;
  document.addEventListener('visibilitychange',send)
 },
 // Replay input newer than the server's acknowledged simulation tick.
 reconcile(s,cmd){
  const me=s.self,now=performance.now(),driveCopy={energy:me.energy,on:me.boost};
  let x=me.x,y=me.y;
  const time0=Math.max(cmd.sent+s.age*1000,now-300);
  for(let i=0;i<this.history.length;i++){
   const v=this.history[i],end=this.history[i+1]?.sent??now;
   const dt=(end-Math.max(time0,v.sent))/1000;
   if(dt<=0)continue;
   const [dx,dy,d]=Flight.course(me.z,x,y,v.goal,v.motion);
   driveCopy.on=v.boost&&driveCopy.energy>0;
   const [mx,my]=Flight.move(me.z,x,y,dx,dy,driveCopy,me.ship,dt,cruise(),dx||dy?d:0,!!v.goal);
   x+=mx;y+=my;const pos={x,y};Flight.constrain(me.z,pos);x=pos.x;y=pos.y
  }
  if(cmd.boost===drive.on){drive.energy=driveCopy.energy;drive.on=driveCopy.on}
  if(!this.lastSelf||this.lastSelf.warpSerial!==me.warpSerial||this.lastSelf.z!==me.z||Math.hypot(x-p.x,y-p.y)>180){
   p.x=x;p.y=y;p.wake=[]
  }
  this.lastSelf=me;
  this.offset=[x-p.x,y-p.y]
 },
 receive(s,command){
  const me=s.self;
  const received=performance.now(),clock=s.tick*.025+this.rtt/2000;
  const predicted=this.portClock+(received-this.portStamp)/1000;
  this.portClock=this.portSeed===s.portSeed&&Math.abs(predicted-clock)<.5?predicted+(clock-predicted)*.08:clock;
  this.portStamp=received;this.portSeed=s.portSeed;
  if(me.z!==z)sector(me.z,-1,me);
  if(!me.z)syncDrills(s);
  if(me.hp<=0){if(!data.death)killed({name:me.killer,drift:me.drift});return}
  if(data.death)return;
  if(me.ship!==data.ship){data.ship=me.ship;p.mount(me.ship);p.wake=[];msg('Dock to change ships')}
  if(me.z!==this.zone){this.zone=me.z;this.others=[];en=currentSector.en=[];reinforcements.length=0}
  if(cruiser())data[data.ship===6?'bastionTravel':'devTravel']=me.travel;
  data.switchCD=me.modeCD;
  this.reconcile(s,command);
  if(!this.actions.some(a=>a[0]==='emp')&&!this.history.slice(1).some(c=>c.actions.some(a=>a[0]==='emp')))empCD=me.emp||0;
  p.hp=me.hp;p.sh=me.sh;exposure=me.radiation;
  Object.assign(launcherState(),{count:me.loaded,second:me.second,loading:me.loading,cd:me.ready,elapsed:0});rktcd=me.rocket;

  const stamp=performance.now();
  const merge=(old,list)=>list.map(v=>{
   const e=old.find(o=>o.id===v.id);
   if(!e)return Object.assign(Entities.Ship.remote(v),{tx:v.x,ty:v.y,tick:s.tick,visual:v.a,wake:[],impacts:[]});
   if(e.ship!==v.ship){e.mount(v.ship);e.wake=[];e.wingPair=null}
   const span=Math.max(.025,(s.tick-(e.tick??s.tick))*.025);
   const dx=v.x-e.tx,dy=v.y-e.ty,lag=Math.min(.14,this.rtt/2000+.045);
   const k=span>.2||v.stun||Math.hypot(dx,dy)>1250*span?0:1/span;
   return Object.assign(e,v,{tx:v.x,ty:v.y,tick:s.tick,stamp,lag,vx:k*dx,vy:k*dy,x:e.x,y:e.y})
  });
  const old=en,oldPilots=this.others;en=currentSector.en=merge(en,s.enemies);this.others=merge(this.others,s.others);
  if(old.length)for(const e of en)if(!e.dummy&&e.stamp==null)e.appeared=t;
  receiveConvoy(s.convoy);fleetView={seconds:s.fleet?.seconds,allies:merge(fleetView.allies,s.fleet?.allies||[])};
  const enemy=id=>en.find(e=>e.id===id)||old.find(e=>e.id===id);
  const pilot=id=>id===me.id?p:this.others.find(e=>e.id===id)||oldPilots.find(e=>e.id===id);
  for(const ev of s.events){
   if(ev.kind==="drillResult")continue;
   if(ev.kind==='cargoVolley'){
    const source=enemy(ev.from),h=fleetView.allies.find(o=>o.role==='Freighter');
    if(source&&h&&dist(source,p)<2300)beginVolley(source,h,4,0);
    continue
   }
   if(fleetEvent(ev))continue;
   if(ev.kind==='emp'){showPulse(ev);continue}
   if(ev.kind==='pilotHit'){
    const e=pilot(ev.id);
    if(e&&e!==p){e.impacts.push({at:t,damage:ev.amount});e.impacts=e.impacts.slice(-5)}
    continue
   }
   if(ev.kind==='dummy'){
    const e=enemy(ev.id);if(e){e.impacts.push({at:t,damage:Math.round(ev.amount)});e.impacts=e.impacts.slice(-5)}continue
   }
   if(ev.kind==='pilotKill'){
    const victim=pilot(ev.id);
    if(ev.id!==me.id&&(victim||ev.drift)){if(victim)victim.hp=0;downShip({...victim,...ev.drift})}
    if(ev.from===me.id)msg(ev.name+' destroyed');
    continue
   }
   if(ev.kind==='kill'){
    const e=enemy(ev.id)||ev.drift;if(e){e.hp=0;downShip({...e,...ev.drift});if(!ev.testShip&&ev.from===me.id){data.kills++;data.cash+=24+18*e.k;progress('kill',e.k===3);msg('Target destroyed')}}continue
   }
   const hostile=ev.kind==='enemy',from=hostile?enemy(ev.from):pilot(ev.from),to=(hostile||ev.pvp)?pilot(ev.to):enemy(ev.to);
   if(!from||!to||dist(from,p)>2300)continue;
   if(hostile||ev.kind==='laser'){
    if(to===p)flash=1;
    beginVolley(from,to,hostile?4+from.k:playerHull(from===p?data.ship:from.ship),ev.ammo||0)
   }else{
    const blue=ev.kind==='salvo';
    const arcs=blue?salvoCurves(ev.count,dist(from,to),Math.atan2(to.y-from.y,to.x-from.x),from,ev.dual):[launchArc(to,from)];
    for(const b of arcs)shots.push({...b,to,age:0,ttl:12,blue,trail:[],progress:0})
   }
  }
  if(target&&!validLock(target))clearLock()
 },
 update(dt,px,py){
  const a=1-Math.exp(-dt*(Math.hypot(...this.offset)>55?16:9));
  const dx=this.offset[0]*a,dy=this.offset[1]*a;
  p.x+=dx;p.y+=dy;this.offset[0]-=dx;this.offset[1]-=dy;
  Flight.constrain(z,p);
  if(target&&!validLock(target))clearLock();else if(auto&&!canAttack(target))ceaseFire();
  if(target)p.a=Math.atan2(target.y-p.y,target.x-p.x);
  flightFX(p,playerHull(data.ship),dt,px+dx,py+dy);
  const now=performance.now(),blend=1-Math.exp(-dt*22);
  for(const e of [...en,...this.others,...fleetView.allies]){
   if(e.dummy||e.tx==null)continue;
   const x=e.x,y=e.y;
   // Predict between snapshots, but stop extrapolating when packets stall.
   const lead=e.stamp?e.lag+Math.min(.10,(now-e.stamp)/1000):0;
   e.x+=(e.tx+(e.vx||0)*lead-x)*blend;e.y+=(e.ty+(e.vy||0)*lead-y)*blend;
   if(!visibleBase(e.x,e.y,510))continue;flightFX(e,e.role==='Freighter'?cargoId:e.ship==null?e.k+4:playerHull(e.ship),dt,x,y)
  }
  for(const b of shots){b.ttl-=dt;if(b.to===p||en.includes(b.to)||this.others.includes(b.to))animateArc(b,dt);else b.ttl=0}
  shots=shots.filter(b=>b.ttl>0);advanceBursts();
  for(const f of fx){if(f.life>f.duration*(1-1/1.64)){f.ex=f.victim.x;f.ey=f.victim.y}f.life-=dt}
  fx=fx.filter(f=>f.life>0);gatherOrbit(dt)
 },
 draw(){
  for(const e of this.others){
   if(dist(p,e)>Math.hypot(cw,ch))continue;
   trail(e,true);drawShip(e,true);
   if(target===e)for(let i=0;i<4;i++)ring(e.x,e.y,shipLengths[playerHull(e.ship)]*.54,'#ffad81',2,i*Math.PI/2,i*Math.PI/2+.8);
   g.save();g.translate(e.x,e.y);g.scale(1/flightZoom,1/flightZoom);
   const y=shipLengths[playerHull(e.ship)]*.46*flightZoom+16;
   label(0,y,e.name,target===e?'#ffad81':'#a6eeff');
   e.impacts=e.impacts.filter(v=>t-v.at<1);
   for(const [i,v] of e.impacts.entries()){
    g.globalAlpha=Math.min(1,(1-t+v.at)*3);
    label(0,-y-12*(e.impacts.length-i)-25*(t-v.at),'−'+v.damage,'#ffbd91')
   }
   g.globalAlpha=1;
   for(const [j,ratio,color] of [[0,e.hp/e.capacity,'#69e59c'],[1,e.sh/(e.shield||1),'#50c7ff'],[2,e.energy,'#ffda72']]){
    g.fillStyle='#03101f';g.fillRect(-30,y+5+j*5,60,4);g.fillStyle=color;g.fillRect(-30,y+5+j*5,60*ratio,4)
   }
   g.restore()
  }
 }
};
