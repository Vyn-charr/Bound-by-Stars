'use strict';
const developer=(()=>{
 const button=$('devButton');
 let active=false,pointSpawn=null;
 const offlineCode=null; // Filled only in the local bundle
 function set(on){
  if(active===on)return;
  active=on;pointSpawn=null;
  button.classList.toggle('on',on);
  button.setAttribute('aria-pressed',String(on));
  button.title=on?'Developer mode active · F9':'Developer mode · F9';
  if(!on){
   desiredZoom=Math.max(minFlightZoom,desiredZoom);
   flightZoom=Math.max(minFlightZoom,flightZoom)
  }
  if(dlg.open&&mode==='developer')panel()
 }
 function send(op,arg){
  if(!active&&op!=='devAuth')return;
  if(net.enabled){net.action(op,arg);net.flush?.();return}
  if(op==='devAuth'){
   if(offlineCode&&arg===offlineCode)set(true);else note('Incorrect password')
  }else if(op==='devOff')set(false);
  else if(op==='devMove'){
   if(arg.z!==z)sector(arg.z,-1,arg);
   Object.assign(p,{...Flight.exterior(arg.z,arg.x,arg.y,p),wake:[],moving:false,speedFX:0});exposure=0
  }else if(op==='devConvoy')startConvoy();
  else if(op==='devSpawn'){
   const count=Encounters.testGroup(arg,en,sanctuary,spawn,W,H);
   msg(count?'Spawned '+count+' test ships':'Choose open space outside safe zones · Limit 48')
  }else if(op==='devClear'){
   for(const e of en)if(e.testShip){e.hp=0;detachShip(e);if(target===e)clearLock()}
   en=currentSector.en=en.filter(e=>!e.testShip)
  }
 }
 function note(text){
  if(dlg.open&&mode==='developer'&&$('devNote'))$('devNote').textContent=text;
  else msg(text)
 }
 function travelTo(zone,x,y){
  if(!active||transit||data.death)return;
  cancelExtraction();clearLock();arrival=steering=dest=null;keys={};pointSpawn=null;
  drive.on=false;net.goal=null;net.motion=[0,0,0];
  send('devMove',{z:zone,x,y})
 }
 function radar(x,y){
  if(!active)return false;
  if(pointSpawn){
   send('devSpawn',{...pointSpawn,x,y});pointSpawn=null
  }else travelTo(z,x,y);
  return true
 }
 function event(){
  if(!active){panel();return}
  if(z!==0)return msg('Ferium convoy · Switch to 2-1');
  send('devConvoy')
 }
 function panel(){
  if(data.death||!data.pilot||transit||bore)return;
  pointSpawn=null;
  if(!active){
   show('Developer mode','<form id="devForm" class="devPane"><label for="devKey">Session password</label><input id="devKey" type="password" maxlength="128" autocomplete="off" required><button type="submit">Unlock</button><small id="devNote" role="status"></small></form>','developer');
   $('devForm').onsubmit=e=>{
    e.preventDefault();const code=$('devKey').value;$('devKey').value='';
    send('devAuth',code)
   };
   $('devKey').focus();return
  }
  show('Developer mode','<div class="devPane"><small class="teal">ACTIVE · '+ids[z]+' · '+(net.enabled?'ONLINE':'OFFLINE')+'</small><div>Click the minimap to teleport. Scroll to zoom out.</div><div class="devRow"><select id="devSector" aria-label="Destination">'+zones.map((n,i)=>'<option value="'+i+'" '+(z===i?'selected':'')+'>'+ids[i]+' · '+n+'</option>').join('')+'</select><button id="devGo">Travel</button></div><div class="devRow"><button id="devFit">View sector</button><button id="devReset">Reset zoom</button></div><div class="devRow"><select id="devType" aria-label="Ship">'+hostileNames.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select><select id="devCount" aria-label="Count">'+[1,2,3,4,6,8].map(n=>'<option>'+n+'</option>').join('')+'</select><button id="devPlace">Spawn on map</button></div><div class="devRow"><button id="devClear">Clear test ships</button><button id="devEvent" '+(z?'disabled':'')+'>Convoy · F8</button></div><small id="devNote">Close this window to fly. F9 opens it again.</small><button id="devLock">Disable developer mode</button></div>','developer');
  $('devLock').onclick=()=>{send('devOff');set(false);dlg.close()};
  $('devGo').onclick=()=>{const i=+$('devSector').value;dlg.close();travelTo(i,W/2,H/2)};
  $('devFit').onclick=()=>{desiredZoom=Math.min(innerWidth*.47/Math.max(p.x,W-p.x),innerHeight*.43/Math.max(p.y,H-p.y));dlg.close()};
  $('devReset').onclick=()=>{desiredZoom=minFlightZoom;dlg.close()};
  $('devPlace').onclick=()=>{pointSpawn={k:+$('devType').value,n:+$('devCount').value};dlg.close();if(panels.m.hidden)toggleBox('m',true);msg('Click the minimap to place ships · Esc cancels')};
  $('devClear').onclick=()=>{send('devClear');dlg.close()};
  $('devEvent').onclick=()=>{dlg.close();event()}
 }
 button.onclick=panel;
 window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&pointSpawn){pointSpawn=null;msg('Spawn cancelled')}
  if(e.code!=='F9'||e.repeat||dlg.open&&mode!=='developer')return;
  e.preventDefault();if(dlg.open)dlg.close();else panel()
 });
 return {get active(){return active},set,event,radar,note}
})();
