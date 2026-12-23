'use strict';
let last=performance.now();
function simulate(dt){
 stepEffects(dt);drillTick(dt);
 if(data.pilot&&!data.death){update(dt);return}
 if(net.enabled&&data.death){t+=dt;deathAge+=dt;if(deathAge>=4.1&&!$("ending").classList.contains("visible"))deathScreen();return}
 t+=dt;
 if(data.death&&!net.enabled)advanceTransit(dt);
 if(data.death){
  deathAge+=dt;
  if(deathAge>=4.1&&!$('ending').classList.contains('visible'))deathScreen()
 }
 advanceWarps(dt);
 wingOrders(dt,true);
 for(const e of en)if(!e.dummy){
  if(dist(e,e.goal)<155){
   e.goal=patrolGoal(e)
  }
  steerEnemy(e,Math.atan2(e.goal.y-e.y,e.goal.x-e.x),165,0,dt)
 }
}
function tickWorld(background=document.hidden){
 const now=performance.now(),elapsed=Math.max(0,now-last)/1000;
 last=now;
 let remaining=Math.min(elapsed,background?2:.15);
 while(remaining>1e-7){const dt=Math.min(.05,remaining);simulate(dt);remaining-=dt}
}
function loop(){requestAnimationFrame(loop);if(document.hidden)return;tickWorld();draw()}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){keys={};steering=null;stopAim();aim.cursor=null;tickWorld(true);recordFlight();save()}
 else{last=performance.now();}
});
setInterval(()=>{if(document.hidden)tickWorld()},200);
function beginFlight(){
 last=performance.now();
 if(net.enabled)net.start();
 requestAnimationFrame(loop)
}

// Trigger first-use shader/texture work before removing the loading screen.
function warmFlight(){
 lightShell();litArc();stellarSurface(0);
 const cache=document.createElement('canvas');cache.width=cache.height=256;
 const ctx=cache.getContext('2d');
 for(const art of [vessels[3],vessels[4],ravenArt,bastionArt,devArt,cargoArt,cargoGuns]){
  ctx.drawImage(art,0,0,256,256)
 }
 draw()
}
