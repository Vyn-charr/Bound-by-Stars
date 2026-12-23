'use strict';
const batteries=[
 {name:'Red',power:1,color:'#ff293b'},
 {name:'Piercer',range:285,power:1.95,color:'#ffad56'},
 {name:'Siphon',range:375,power:1.25,color:'#85aaff'},
 {name:'White ×4',power:4,color:'#f2cea0'}
];
function battery(){return batteries[data.battery===3?3:0]}

// Identical firing envelope for both sides, including near clamped sector edges.
function inLaserRange(other,fraction=.828){
 return dist(p,other)<=(fraction===.5?Flight.lock:Flight.range)
}
function emitPair(source,victim,id,ammo){
 pulseSound(source,ammo);
 const mode=batteries[ammo],duration=.17+dist(source,victim)*.00031;
 if(id===8||id===10)source.wingPair=((source.wingPair??-1)+1)%devPairs.length;
 else if(id===3||id===9)source.wingPair=source.wingPair===0?1:0;
 source.flareColor=mode.color;source.flareAt=t;
 fx.push({ports:cannons(source,id).map(q=>q.end),victim,ex:victim.x,ey:victim.y,
  life:duration,duration,color:mode.color,white:ammo===3});
}
function beginVolley(source,victim,id,ammo){
 emitPair(source,victim,id,ammo);
 // Remaining pairs are visual only. Never schedule damage or resource use here.
 if(victim.hp>0&&source.hp>0&&!data.death)
  bursts.push({source,victim,id,ammo,started:t,next:1})
}
function advanceBursts(){
 for(let i=bursts.length-1;i>=0;i--){
  const b=bursts[i],{source,victim,id,ammo}=b;
  if(data.death||transit||(source.raid&&source.raidFocus!==victim)||source.hp<=0||victim.hp<=0||
    (source===p?(!auto||target!==victim||!validLock(victim)||playerHull(data.ship)!==id):(source.ship!=null?!net.others.includes(source):(!validLock(source)||victim===p&&sanctuary(p)||victim.role==='Freighter'&&(dist(source,victim)>Flight.lock||!fleetView.allies.includes(victim)))))){
   bursts.splice(i,1);continue
  }
  if(t-b.started+1e-8<pairTimes[b.next])continue;
  emitPair(source,victim,id,ammo);
  if(++b.next===pairTimes.length)bursts.splice(i,1)
 }
}
function laserClock(left,dt){return left>0?left-dt:0}
function fireVolley(e){
 if(!p.canShoot(dist(p,e),shotcd))return;
 const power=laserFor(data.ship,true,Math.random)*battery().power;if(!power){auto=false;return}drain(2,1);
 shotcd=volleyInterval+Math.min(0,shotcd);
 const ammo=data.battery===3?3:0;
 beginVolley(p,e,playerHull(data.ship),ammo);
 hit(e,power);
 if(e.hp<=0)cancelPlayerBurst()
}
function hostileVolley(e){
 beginVolley(e,p,e.k+4,e.build.ammo);
 const damage=Flight.volleyDamage(e);
 flash=1;lastHit=t;
 applyDamage(p,damage);
 if(p.hp<=0)killed(e)
}
const applyDamage=Flight.applyDamage;

function launchArc(to,origin=p){
 const a=Math.atan2(to.y-origin.y,to.x-origin.x),length=dist(origin,to);
 const arcSide=Math.random()<.5?-1:1;
 const bow=Math.min(rand(.14,.48),rand(225,495)/Math.max(1,length));
 const half=2*Math.atan(2*bow);
 return {x:origin.x,y:origin.y,fromX:origin.x,fromY:origin.y,age:0,to,ttl:12,damage:rocketPower(),
  side:arcSide,ease:rand(2.2,2.85),half,heading:a+arcSide*half,progress:0,span:Math.max(.14,length/470)}
}
function animateArc(b,dt){
 const ox=b.x,oy=b.y;
 b.age+=dt;
 const u=Math.min(1,b.age/b.span);
 const lead=b.blue?b.lead:.34,v=b.progress=lead*u+(1-lead)*u**b.ease;
 if(b.blue){
  // Keep the first bend fixed in space and let the last bend follow the target.
  const w=1-v,endX=b.to.x,endY=b.to.y;
  b.x=w*w*w*b.fromX+3*w*w*v*b.cx+3*w*v*v*(endX+b.offsetX)+v*v*v*endX;
  b.y=w*w*w*b.fromY+3*w*w*v*b.cy+3*w*v*v*(endY+b.offsetY)+v*v*v*endY
 }else{
  const phase=(2*v-1)*b.half,diam=2*Math.sin(b.half);
  const along=.5+Math.sin(phase)/diam,across=b.side*(Math.cos(phase)-Math.cos(b.half))/diam;
  const dx=b.to.x-b.fromX,dy=b.to.y-b.fromY;
  b.x=b.fromX+dx*along-dy*across;
  b.y=b.fromY+dy*along+dx*across
 }
 b.heading=Math.atan2(b.y-oy,b.x-ox);
 if(b.blue){
  b.trail.push({x:ox,y:oy,at:b.age});while(b.trail.length&&b.trail[0].at<b.age-.16)b.trail.shift()
 }
 puffTrack(b,ox,oy,dt);
 if(u===1){
  rings.push({x:b.to.x,y:b.to.y,age:0,size:.32});hit(b.to,b.damage);b.ttl=0
 }
}
const unlimitedRocketSupply=true;
function reserveOf(pool,key){return unlimitedRocketSupply?Infinity:pool[key]}
function takeRocket(pool,key){
 if(!(reserveOf(pool,key)>0))return false;
 if(!unlimitedRocketSupply)pool[key]--;
 return true
}
function launcherState(){
 const m=data.launcher??={count:0,stock:25,loading:false,elapsed:0,cd:0};
 if(!Flight.dual(data.ship,travel()))m.second=0;
 m.second??=0;return m
}
function launcherReadout(){
 const m=launcherState();
 return Flight.dual(data.ship,travel())?m.count+'/5 + '+m.second+'/5':m.count+'/5'
}
function tickLauncher(dt){
 const m=launcherState();m.cd=Math.max(0,m.cd-dt);if(m.cd<1e-8)m.cd=0;
 if(net.enabled||!m.loading)return;
 m.elapsed+=dt;
 while(m.elapsed>=1-1e-8&&m.count<5&&takeRocket(m,"stock")){
  m.elapsed=Math.max(0,m.elapsed-1);m.count++;if(Flight.dual(data.ship,travel())&&takeRocket(m,"stock"))m.second++;
  
  if(!reserveOf(m,"stock")||m.count===5){m.loading=false;m.elapsed=0}
  save()
 }
}
function salvoCurves(count,range,a,origin=p,dual=Flight.dual(data.ship,travel())){
 const dx=Math.cos(a),dy=Math.sin(a),flip=Math.random()<.5?-1:1;
 const width=clamp(range*.66,68,480),span=.49+range/860;
 const curves=[],timing=Array.from({length:count},(_,i)=>i);
 // Random arrival order with enough separation for individual blue trails.
 for(let i=0;i<count;i++){
  const side=(i%2?-1:1)*flip;
  const k=Math.floor(i/2),n=Math.ceil((count-i%2)/2);
  const depth=(k+rand(.12,.95))/n;
  const offset=side*(dual?rand(23,32):rand(5,15)),x=origin.x-dy*offset,y=origin.y+dx*offset;
  const out=range*rand(-.18,.47),bend=side*width*(.17+depth*1.04);
  const back=range*rand(-.16,.49),wrap=side*width*(.13+depth*rand(.65,1.25));
  const order=timing.splice(Math.floor(Math.random()*timing.length),1)[0];
  curves.push({x,y,fromX:x,fromY:y,cx:x+dx*out-dy*bend,cy:y+dy*out+dx*bend,
   offsetX:-dx*back-dy*wrap,offsetY:-dy*back+dx*wrap,
   heading:a+Math.atan2(bend,out),lead:rand(.41,.88),ease:rand(1.48,2.85),
   span:span*(.79+.42*(order+rand(.1,.9))/count)})
 }
 return curves
}
function useLauncher(){
 if(!p.has("launcher"))return;
 if(data.death||transit||dlg.open)return;
 const m=launcherState();
 if(m.cd>0)return msg('Launcher cooldown · '+m.cd.toFixed(1)+' s');
 if(!m.count){
  if(!reserveOf(m,"stock"))return msg('Out of blue rockets · Restock at the hangar');
  if(!m.loading){if(net.enabled)net.action('load');m.loading=true;m.elapsed=0;save();msg('Loading blue rockets')}
  return
 }
 if(!validLock(target))return msg('Lock on to a target first');
 if(!canAttack(target))return protectedMessage();
 const range=dist(p,target);if(range>Flight.range)return msg('Out of range · Maximum range 1,150 m');
 const count=m.count+m.second,a=Math.atan2(target.y-p.y,target.x-p.x);
 if(net.enabled){net.action('salvo');return}m.loading=false;m.elapsed=0;m.count=m.second=0;m.cd=4;
 const curves=salvoCurves(count,range,a);
 for(const curve of curves){
  shots.push({...curve,age:0,to:target,ttl:12,blue:true,trail:[],progress:0,damage:Math.round(2000*factor(3))});
  drain(3,1)
 }
 save();syncTray()
}
function missile(){if(!p.has("rocket"))return;if(!validLock(target))return msg('Lock on to a target first');if(!canAttack(target))return protectedMessage();if(dist(p,target)>Flight.range)return msg('Out of range · Maximum range 1,150 m');if(rktcd>0)return msg('Reloading');if(!takeRocket(data,"missiles"))return msg('Out of missiles · Restock at the hangar');if(net.enabled){net.action('rocket');return}rktcd=2.6;shots.push(launchArc(target));drain(3,1);save()}
