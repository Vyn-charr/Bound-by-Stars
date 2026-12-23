'use strict';
const quickSlots=Array.from(document.querySelectorAll('#quick button'));

quickSlots.forEach((b,i)=>{b.dataset.key=(i+1)%10;b.querySelector('kbd')?.remove()});
window.addEventListener('keydown',e=>{
 if(bore&&(e.code==='Escape'||bore.active)){
  if(e.code==='Escape'||e.code==='Space')endBore(false);
  e.preventDefault();return
 }
 if(dlg.open||data.death||e.metaKey||e.altKey)return;
 const digit=/^(Digit|Numpad)([0-9])$/.exec(e.code);
 if(digit||['Space','ArrowDown','ArrowUp','Tab','ControlLeft','ControlRight'].includes(e.code))e.preventDefault();
 keys[e.code]=true;if(e.repeat||transit)return;
 if(e.code==='F8'){e.preventDefault();developer.event();return}
 if(digit){quickSlots[(Number(digit[2])+9)%10].click();return}
 if(e.code==='ShiftLeft'||e.code==='ShiftRight'){clearLock();return}
 if(e.code==='Tab'){stopAim();aim.held='Tab';scanAim(true);return}
 ;({Space:quickFire,ControlLeft:missile,ControlRight:missile,KeyV:useLauncher,KeyC:()=>requestMode(true),KeyJ:beginJump,KeyE:interact,KeyR:enrichment,KeyH:hangar,KeyM:atlas}[e.code])?.()
});
window.onkeyup=e=>{keys[e.code]=false;if(e.code===aim.held)stopAim()};
onblur=()=>{keys={};steering=null;stopAim();aim.cursor=null};
function clickMove(x,y){cancelExtraction();dest=Flight.exterior(z,x,y,p)}
let desiredZoom=minFlightZoom,shakeX=0,shakeY=0;
c.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||dlg.open||data.death)return;
 e.preventDefault();
 const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?500:1);
 desiredZoom=clamp(desiredZoom*Math.exp(-clamp(pixels,-150,150)*.0013),developer.active?1e-8:minFlightZoom,1.65);
},{passive:false});
c.addEventListener('mousedown',e=>{
 if(e.button===1&&!dlg.open&&!data.death){e.preventDefault();desiredZoom=minFlightZoom}
});
function flightPoint(e){
 const box=c.getBoundingClientRect();
 return {x:cam.x-shakeX+(e.clientX-box.left)*cw/box.width,y:cam.y-shakeY+(e.clientY-box.top)*ch/box.height};
}
function enemyAt(point){
 const pool=combatTargets();
 for(let i=pool.length-1;i>=0;i--){
  const e=pool[i];if(!validLock(e))continue;
  const pose=dockPose(e.landing||0),size=pose.size*(e.portScale||1);
  const x=(point.x-e.x)/size,y=(point.y-e.y-pose.drop)/size;
  if(e.role==='Freighter'){
   if(Math.hypot(x,y)<280&&atlasHull(g,projectedAngle(e.a),cargoLength,cargoArt,{x,y}))return e;
   continue
  }
  if(e.dummy){if(Math.hypot(x,y)<=26||(Math.max(Math.abs(x),Math.abs(y))<=31&&Math.min(Math.abs(x),Math.abs(y))<=1))return e;continue}
  if(e.ship!=null){
   const id=playerHull(e.ship),length=shipLengths[id],im=shipArt(e.ship);
   if(!im.naturalWidth||Math.hypot(x,y)>length*1.1)continue;
   const angle=projectedAngle(e.visual??e.a)+(id===3||id>=8?e.tilt||0:0);
   const point={x,y:y-(id===3||id>=8?e.lift||0:0)};
   if(id>=8?atlasHull(g,angle,length,im,point):hullFrame(im,angle,length/.69,point))return e;
   continue
  }
  const id=4+e.k,im=vessels[id],sz=shipLengths[id]/.69;
  if(im.naturalWidth&&Math.max(Math.abs(x),Math.abs(y))<sz*.59&&hullFrame(im,projectedAngle(e.visual??e.a),sz,{x,y}))return e
 }
 return null
}
c.ondblclick=e=>{
 if(data.death||dlg.open||e.button!==0)return;
 const foe=enemyAt(flightPoint(e));
 if(foe&&foe===target)laser();
};
c.onpointerdown=e=>{
 if(transit||data.death||dlg.open||e.button!==0||!e.isPrimary)return;
 if(bore?.active){endBore();return}
 rememberCursor(e);const point=flightPoint(e);
 const foe=enemyAt(point);
 if(foe){const fire=aim.held==='Space';stopAim();choose(foe,fire);return}
 if(!z){const v=seam.find(a=>dist(a,point)<=a.r);if(v){beginBore(v);return}}
 const stone=oreAt(point);if(stone){mine(stone);return}
 clickMove(point.x,point.y);
 steering={id:e.pointerId,x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,start:performance.now(),active:false};
 c.setPointerCapture(e.pointerId);
};
c.onpointermove=e=>{
 rememberCursor(e);if(aim.held==='Space'&&!dlg.open&&!data.death&&!transit)scanAim();if(steering?.id!==e.pointerId)return;
 if(Math.hypot(e.clientX-steering.originX,e.clientY-steering.originY)>3)steering.active=true;
 steering.x=e.clientX;steering.y=e.clientY;
};
c.onpointerup=e=>{
 if(steering?.id!==e.pointerId)return;
 if(steering.active){const point=flightPoint(e);clickMove(point.x,point.y)}
 steering=null;
};
c.onpointercancel=c.onlostpointercapture=e=>{if(steering?.id===e.pointerId)steering=null};
$('radar').onpointerdown=e=>{if(data.death||dlg.open||e.button!==0)return;steering=null;let b=e.currentTarget.getBoundingClientRect();const x=clamp((e.clientX-b.left)/b.width,0,1)*W,y=clamp((e.clientY-b.top)/b.height,0,1)*H;
 if(!developer.radar(x,y))clickMove(x,y)};
