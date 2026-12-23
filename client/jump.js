'use strict';
const jumpUI=document.createElement('button');
jumpUI.id='jumpUI';jumpUI.hidden=true;
jumpUI.style.cssText='position:fixed;z-index:4;transform:translate(-50%,-50%);padding:7px 12px;color:#dcf6ff;background:#061b32ef;border:1px solid #65caff;border-radius:5px;box-shadow:0 0 15px #108fff55,inset 0 0 12px #218dff44;cursor:pointer;font:600 12px Segoe UI,sans-serif;letter-spacing:1px;white-space:nowrap;touch-action:manipulation';
document.body.appendChild(jumpUI);

function closeGate(){return gates.find(v=>dist(v,p)<145)}
function beginJump(){
 if(data.death||dlg.open||transit||arrival)return;
 const gate=closeGate();
 if(!gate)return msg('Move closer to a gate');
 if(unavailable(gate.to)){dest=steering=null;msg(denied);return}
 cancelExtraction();stopAim();transit={gate,age:0};dest=steering=null;auto=false;target=null;p.moving=false;
 jumpUI.hidden=true;
}
jumpUI.onclick=beginJump;
function interact(){if(closeGate())return beginJump();if(!z&&nearPort(p))return hangar();msg('Move closer to a gate or station')}
function jumpStep(dt){
 if(arrival&&(arrival.age+=dt)>.65)arrival=null;
 if(!transit)return false;
 t+=dt;transit.age+=dt;
 if(transit.age>=.84){
  const old=z,to=transit.gate.to;
  if(net.enabled){net.goal=null;net.motion=[0,0,0];net.action('jump',to)}if(dlg.open)dlg.close();sector(to,old);arrival={age:0,gate:gates.find(v=>v.to===old)};
  recordFlight();save();$('msg').replaceChildren()
 }
 return true
}
function jumpPanel(){
 const v=closeGate();
 jumpUI.hidden=!!(dlg.open||data.death||transit||arrival||!v);
 if(jumpUI.hidden)return;
 const txt='»  JUMP   '+ids[v.to]+'   [J]';
 if(jumpUI.textContent!==txt)jumpUI.textContent=txt;
 jumpUI.style.left=clamp((v.x-cam.x+shakeX)*flightZoom,79,innerWidth-79)+'px';
 jumpUI.style.top=clamp((v.y-cam.y+shakeY-271)*flightZoom-17,54,innerHeight-32)+'px';
}
function jumpFlare(){
 const ev=transit||arrival;if(!ev||data.death)return;
 const q=transit?ev.age/.84:1-ev.age/.65;
 g.save();g.translate(p.x,p.y);g.globalCompositeOperation='lighter';g.globalAlpha=q*q;
 glow(0,0,370,'#258eff');glow(0,0,135,'#d5ffff');
 for(let i=0;i<42;i++){
  g.rotate(2.4);const x=(i*41+q*210)%245;
  g.fillStyle='#98dcffa0';g.fillRect(x,0,9+q*28,1.2)
 }
 g.scale(1,.08);glow(0,0,490,'#99eeff');g.restore()
}

