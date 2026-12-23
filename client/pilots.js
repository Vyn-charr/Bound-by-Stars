'use strict';
function pilotHud(){const who=data.pilot;if(!who)return;$('pilotname').textContent=who.name;$('face').style.backgroundImage='url('+assets.portraits[who.look]+')';$('face').setAttribute('aria-label','Pilot Profile '+who.name)}
function listPilots(){if(net.enabled)return msg('Reload to change your online pilot');
 pendingSlot=null;show('Pilots','<div class="slots" id="slots"></div>','roster');
 slots.forEach((slot,i)=>{
  const btn=document.createElement('button'),label=document.createElement('span');
  if(slot){const img=new Image();img.src=assets.portraits[slot.pilot.look];img.alt='';btn.append(img)}
  label.textContent=slot?slot.pilot.name+(i===activeSlot?' · selected':'')+' · '+(slot.death?'dead':'active'):'＋ New pilot · '+(i+1);
  btn.append(label);$('slots').append(btn);btn.onclick=()=>{if(!slot){pendingSlot=i;creator();return}if(i===activeSlot){dlg.close();return}
   recordFlight();save();activeSlot=i;data=slots[i];restorePilot();save();dlg.close()}
 })
}
function expandPosition(v){
 if(!v||v.mapWidth===W)return;
 if(!v.zone&&!v.stationSouth&&Math.hypot(v.x-1330,v.y-970)<=320)v.y+=oldH-1940;
 // Keep distances to stations and gates exact, stretching only open space.
 function relocate(n,limit,edge){
  if(!Number.isFinite(n)||n<=edge)return n;
  if(n>=limit-edge)return n+limit;
  return edge+(n-edge)*(2*limit-2*edge)/(limit-2*edge)
 }
 v.x=relocate(v.x,oldW,2600);v.y=relocate(v.y,oldH,2300);
 v.stationSouth=true;v.mapWidth=W
}
function restorePilot(){
 p.mount(data.ship);p.build=new Entities.Build("pilot");
 expandPosition(data.flight);expandPosition(data.death);
 if(data.death?.kind==='hero'){data.death=null;delete data.flight}
 keys={};particles=[];rings=[];shake=flash=0;drive={energy:1,on:false};rktcd=shotcd=0;
 $('ending').classList.remove('visible');document.body.classList.remove('lost');
 const flight=data.flight;
 if(flight){
 if(!data.death&&!flight.zone&&!flight.stationSouth&&Math.hypot(flight.x-1330,flight.y-970)<=320){
  flight.y+=H-1940;flight.stationSouth=true;
 }
 }
 if(flight&&!data.death&&!flight.zone&&!flight.ringLayout&&!outside(flight)){
  const dx=flight.x,dy=H-flight.y;
  if(Math.hypot(dx/5900,dy/4450)<=1){
   flight.x+=base.x-1330;flight.y+=base.y-(H-970);
   if(!inBubble(flight,refuge,-120))Object.assign(flight,start)
  }else if(Math.hypot((W-dx)/7100,dy/5400)<=1){
   if(Math.hypot((dx-W+4610)/900,(1045-dy)/600)<=1){
    flight.x+=academy.x-(W-4610);flight.y+=academy.y-(H-1210)
   }else{
    flight.x+=rangeHub.x-(W-2110);flight.y+=rangeHub.y-(H-1970)
   }
   if(!inRangeZone(flight,-120))Object.assign(flight,rangeHub)
  }
 }
 sector(data.death?.zone??flight?.zone??0,-1,flight);heal();
 if(flight){
 // Legacy saves use the original fleet scale. Restore fractions only once.
 const oldHull=flight.maxHull??([220,325,245,260][data.ship]+data.armor*28);
 const oldShield=flight.maxShield??Math.round(([115,175,155,195][data.ship]+data.armor*20)*factor(1));
 drive.energy=clamp(flight.energy??1,0,1);p.x=flight.x;p.y=flight.y;exposure=outside(p)?clamp(flight.exposure||0,0,graceSeconds):0;
 p.hp=clamp(flight.hp/oldHull*hpMax(),1,hpMax());
 p.sh=shMax()>0&&oldShield>0?clamp(flight.sh/oldShield*shMax(),0,shMax()):0;
 recordFlight()}
 deathAge=0;pilotHud();
 if(data.death){p.x=data.death.x??p.x;p.y=data.death.y??p.y;deathAge=4.5;document.body.classList.add('lost');deathScreen()}
}
function recordFlight(){if(data.pilot&&!data.death){data.flight={energy:drive.energy,exposure,maxHull:hpMax(),maxShield:shMax(),mapWidth:W,stationSouth:true,ringLayout:true,zone:z,x:p.x,y:p.y,hp:p.hp,sh:p.sh}}}
$('pilots').onclick=()=>{recordFlight();save();listPilots()};$('lostpilots').onclick=listPilots;
window.addEventListener('pagehide',()=>{recordFlight();save()});
function creator(edit=false){
 let idx=edit&&data.pilot?data.pilot.look:0;
 const thumbs=sex=>assets.portraits.map((src,i)=>((i===femaleLook)===(sex==="f"))?'<button type="button" role="radio" aria-label="Portrait '+(i+1)+'" data-look="'+i+'" style="background-image:url('+src+')"></button>':'').join('');
 show(edit?'Pilot Profile':'Create Pilot','<form id="registry" novalidate><div class="register"><img id="modelview" alt="Full-length Ashharr portrait"><div class="record"><small class="teal">SPECIES</small><h3>Ashharr</h3><p>Home system<br><b>Alpha Centauri B</b></p><label for="sex">Gender</label><select id="sex"><option value="m">Male</option><option value="f">Female</option></select><label for="callsign">Pilot name</label><input id="callsign" maxlength="28" autocomplete="off" required placeholder="Enter your name"><div class="choices" role="radiogroup" aria-label="Ashharr portraits"></div><button class="launch">'+(edit?'Save':'Launch')+'</button></div></div></form>',edit?'dossier':'create');
 const chooseLook=i=>{idx=i;$('modelview').src=assets.portraits[i];for(const b of $('registry').querySelectorAll('[data-look]'))b.setAttribute('aria-checked',String(+b.dataset.look===i))};
 if(pendingSlot!==null){const back=document.createElement('button');back.type='button';back.id='slotback';back.textContent='Back to pilots';back.onclick=listPilots;$('registry').querySelector('.launch').after(back)}
 const sex=$('sex'),choices=$('registry').querySelector('.choices');
 sex.value=edit?data.pilot.sex:'m';
 function displayLooks(){choices.innerHTML=thumbs(sex.value);chooseLook(idx)}
 sex.onchange=()=>{idx=sex.value==='f'?femaleLook:0;displayLooks()};
 displayLooks();$('callsign').value=edit?data.pilot.name:'';
 $('registry').onclick=e=>{if(e.target.dataset.look!==undefined)chooseLook(+e.target.dataset.look)};
 $('callsign').oninput=()=>$('callsign').setCustomValidity('');
 $('registry').onsubmit=e=>{e.preventDefault();const name=$('callsign').value.trim();if(!name){$('callsign').setCustomValidity('Enter a pilot name');$('callsign').reportValidity();return}
 if(pendingSlot!==null){recordFlight();save();activeSlot=pendingSlot;pendingSlot=null;data=fresh();p.mount(data.ship);p.build=new Entities.Build("pilot");$('ending').classList.remove('visible');document.body.classList.remove('lost');}
 data.pilot={name,look:idx,sex:$('sex').value};if(!edit){data.death=null;deathAge=0;particles=[];rings=[];shake=0;flash=0;drive={energy:1,on:false};rktcd=shotcd=0;sector(0);heal()}save();pilotHud();dlg.close();msg(edit?'Profile updated':'Cleared for launch · '+name)}
}
const floating=bitmap('assets/art-51.webp');
const driftSprites=[bitmap('assets/art-52.webp'),bitmap('assets/art-53.webp'),floating,bitmap('assets/art-54.webp'),bitmap('assets/art-55.webp')];
driftSprites.push(bitmap("assets/art-56.webp"),bitmap("assets/art-57.webp"),bitmap("assets/art-58.webp"));
driftSprites[femaleLook]=bitmap('assets/art-59.webp');
const driftVariants = {5: ["assets/art-60.webp", "assets/art-61.webp", "assets/art-62.webp"].map(bitmap)};
driftSprites[newMaleLook]=bitmap("assets/art-63.webp");
driftVariants[newMaleLook] = [
 driftSprites[newMaleLook],
 bitmap("assets/art-64.webp"),
 bitmap("assets/art-65.webp")
];
function driftImage(look, pose) {
 const variants = driftVariants[look];
 return variants?.[pose] || driftSprites[look] || floating;
}

function killed(info){cancelExtraction();oreFlight=null;data.switchTime=0;data.heldShield=1;steering=null;
 if(data.death)return;
 
 if(dlg.open)dlg.close();pendingSlot=null;
 p.hp=0;loseCargo();drive.on=false;
 if(info.drift)p.velocity={x:info.drift.vx,y:info.drift.vy};
 const q=downShip(p,true,info.drift?.spinSeed);
 data.death={mapWidth:W,kind:'ship',killer:info.name||hostileNames[info.k],foe:info.k,zone:z,x:q.x+q.vx*Flight.burnTime,y:q.y+q.vy*Flight.burnTime};
 const variants = driftVariants[data.pilot?.look];
 if (variants?.length) data.death.pose = Math.floor(Math.random() * variants.length);
 save();
 bursts.length=0;stopAim();deathAge=-Flight.burnTime;steering=null;dest=null;target=null;auto=false;keys={};shots=[];fx=[];
 document.body.classList.add('lost');
 p.wake=[]
}
function deathScreen(){
 const d=data.death;
 const killer=d.killer==='radiation'?'radiation':(['a Raider','an Interceptor','a Gunship','the Flagship'][d.foe]||d.killer||'an unknown enemy');
 $('epitaph').textContent='You are dead';
 $('cause').textContent='You were killed by '+killer+'.';
 $('ending').classList.add('visible');$('revive').focus()
}
$('revive').onclick=()=>{if(!data.death||deathAge<0)return;if(net.enabled)net.action('revive');data.death=null;delete data.flight;deathAge=0;particles=[];rings=[];shake=flash=0;drive={energy:1,on:false};rktcd=shotcd=0;
 document.body.classList.remove('lost');$('ending').classList.remove('visible');sector(0);heal();pilotHud();save();msg('Respawned at station')};
function wreckView(){if(deathAge<0)return p;const d=data.death,age=deathAge,slide=1-Math.exp(-age*.09);
 return {x:(d.x??p.x)+slide*13,y:(d.y??p.y)-slide*9,angle:age*.12}}
function wreckage(){const q=wreckView(),d=data.death;
 const im=driftImage(data.pilot?.look,d.pose);const scale=6/Math.max(1,im.naturalWidth,im.naturalHeight);sprite(im,q.x,q.y,im.naturalWidth*scale,im.naturalHeight*scale,q.angle)}
dlg.addEventListener('cancel',e=>{if(mode==='create'||mode==='dead')e.preventDefault()});
$('face').onclick=()=>{if(data.pilot&&!data.death)creator(true)};
